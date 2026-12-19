import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {screeningDate} from '../../dist/scripts/screenings.js';
import {sha256} from '../ops/recovery.mjs';
import {atomic,check,enableKeys,id} from './store.mjs';
import {localDay} from './pages.mjs';
import {clean} from './venues.mjs';

export const formats=['Texto curatorial','Ensayo','Perfil de dirección','Historia del cine','Entrevista','Material didáctico','Actividad formativa'];
export const limits={title:130,author:100,credits:240,sources:500,tags:160,body:5000};
const inputs=['kind',...Object.keys(limits),'starts','ends','venue','offer','film'];
const optional=new Set(['credits','sources','tags']);
function normalize(field,value){
 const limit=limits[field];
 if(value===''&&optional.has(field))return '';
 if(field!=='body')return clean(value,limit);
 check(typeof value==='string','Falta el texto.');
 const body=value.replace(/\r\n?/g,'\n').normalize('NFC').trim();
 check(body.length>0&&body.length<=limit&&!/[\p{Cc}\p{Cf}]/u.test(body.replaceAll('\n','')),'Revisa la longitud y los caracteres del texto.');
 return body;
}

export function cultureStore(db,distribution,{now=()=>new Date()}={}){
 enableKeys(db);
 if(!db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='culture_texts'").get())
  atomic(db,()=>db.exec(readFileSync(new URL('./culture.sql',import.meta.url),'utf8')));
 const revision=()=>db.prepare('SELECT coalesce(max(seq),0) n FROM culture_log').get().n;
 const entries=`SELECT t.*,live.edition published,v.name venue,f.title film,o.cycle
 FROM culture_texts t LEFT JOIN culture_live live USING(entry)
 LEFT JOIN venues v ON v.venue_id=t.venue_id
 LEFT JOIN film_revisions f ON f.film_id=t.film_id AND f.film_revision=t.film_revision
 LEFT JOIN offers o ON o.offer_id=t.offer_id
 WHERE t.edition=(SELECT max(edition) FROM culture_texts WHERE entry=t.entry)`;
 function authorize(actor,scope){
  check(scope==='','Solo Coordinación puede editar.',403);
  distribution.authorize(actor,scope);
 }
 function view(actor,scope){
  authorize(actor,scope);
  return atomic(db,()=>({
   revision:revision(),formats,
   venues:db.prepare('SELECT venue_id,name FROM venues JOIN venue_profiles USING(venue_id) ORDER BY name').all(),
   films:db.prepare('SELECT film_id,film_revision,title,year FROM film_revisions ORDER BY title,film_revision DESC').all(),
   cycles:db.prepare('SELECT offer_id,cycle FROM offers WHERE cycle IS NOT NULL ORDER BY cycle').all(),
   items:db.prepare(entries+' ORDER BY t.edition DESC').all()
  }),false);
 }
 const accepted=db.prepare(`SELECT 1 FROM deliveries WHERE offer_id=? AND decision='accept' AND withdrawn=0
   AND (? IS NULL OR venue_id=?) LIMIT 1`);
 function save(entry,c){
  check(formats.includes(c.kind),'Formato no válido.');
  check(screeningDate(c.starts)&&screeningDate(c.ends)&&c.starts<=c.ends,'Revisa la vigencia editorial.');
  const values=Object.keys(limits).map(field=>normalize(field,c[field]));
  const venue=c.venue===''?null:id(c.venue),offer=c.offer===''?null:id(c.offer);
  if(venue)check(db.prepare('SELECT 1 FROM venue_profiles WHERE venue_id=?').get(venue),'Sede no disponible.');
  if(offer)check(db.prepare('SELECT 1 FROM offers WHERE offer_id=? AND cycle IS NOT NULL').get(offer),'Ciclo no disponible.');
  let film=null,version=null;
  if(c.film!==''){
   const match=typeof c.film==='string'&&/^([\w-]+):([1-9]\d*)$/.exec(c.film);
   check(match,'Ficha no válida.');
   film=id(match[1]);version=Number(match[2]);
   check(Number.isSafeInteger(version)&&db.prepare('SELECT 1 FROM film_revisions WHERE film_id=? AND film_revision=?').get(film,version),'Ficha no disponible.');
   if(offer)check(db.prepare('SELECT 1 FROM offer_films WHERE offer_id=? AND film_id=? AND film_revision=?').get(offer,film,version),
    'La película y su revisión deben pertenecer al ciclo.');
  }
  return db.prepare(`INSERT INTO culture_texts(entry,kind,title,author,credits,sources,tags,body,starts,ends,venue_id,offer_id,film_id,film_revision)
   VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(entry,c.kind,...values,c.starts,c.ends,venue,offer,film,version).lastInsertRowid;
 }
 function change(actor,scope,c){
  authorize(actor,scope);
  return atomic(db,()=>{
   const {action,requestId}=c;
   check(['save','publish','withdraw'].includes(action),'Acción editorial desconocida.');
   const fields=['revision','requestId','action','entry',...(action==='save'?inputs:['confirm'])];
   check(Object.keys(c).length===fields.length&&fields.every(k=>Object.hasOwn(c,k)),'Campos editoriales no válidos.');
   const fingerprint=sha256(JSON.stringify(fields.map(k=>c[k])));
   const prior=db.prepare('SELECT seq,fingerprint FROM culture_log WHERE actor=? AND request_id=?').get(actor,id(requestId));
   if(prior){
    check(prior.fingerprint===fingerprint,'Solicitud repetida con cambios.',409);
    return {revision:prior.seq};
   }
   check(revision()===c.revision,'Cambió el contenido. Revisa la versión actual antes de guardar.',409);
   const creating=action==='save'&&c.entry==='';
   const entry=creating?randomUUID():id(c.entry);
   const item=!creating&&db.prepare(entries+' AND t.entry=?').get(entry);
   check(creating||item,'Texto inexistente.',404);
   let edition;
   if(action==='save')edition=save(entry,c);
   else{
    check(c.confirm==='yes','Confirma la operación editorial.');
    if(action==='publish'){
     check(item.published!==item.edition,'La versión ya está publicada.',409);
     check(!item.offer_id||accepted.get(item.offer_id,item.venue_id,item.venue_id),'El ciclo no está aceptado en el destino.',409);
     edition=item.edition;
    }else{
     check(item.published,'No hay versión publicada.',409);
     edition=item.published;
    }
   }
   const log=db.prepare('INSERT INTO culture_log(entry,edition,actor,request_id,fingerprint,action) VALUES(?,?,?,?,?,?)');
   return {revision:log.run(entry,edition,actor,requestId,fingerprint,action).lastInsertRowid};
  });
 }

 // Only server-approved sites can be supplied by the network application.
 const visible=db.prepare(`SELECT edition,kind,title,author,credits,sources,tags,body,film,year,cycle,starts,ends
  FROM culture_live l WHERE (l.venue_id IS NULL OR l.venue_id=?) AND ? BETWEEN starts AND ends
  AND (l.offer_id IS NULL OR EXISTS(SELECT 1 FROM deliveries d WHERE d.offer_id=l.offer_id
  AND d.venue_id=? AND d.decision='accept' AND d.withdrawn=0)) ORDER BY l.seq DESC`);
 function audience(allowed){
  return atomic(db,()=>{
   const instant=now(),sites=[],texts=new Map();
   for(const key of allowed){
    const site=db.prepare('SELECT alias,name,zone FROM venue_profiles JOIN venues USING(venue_id) WHERE venue_id=?').get(key);
    if(!site)continue;
    sites.push({alias:site.alias,name:site.name});
    for(const {edition,...reading} of visible.all(key,localDay(site.zone,instant),key)){
     if(!texts.has(edition))texts.set(edition,{...reading,sites:[]});
     texts.get(edition).sites.push(site.alias);
    }
   }
   return {when:'cultura',sites,readings:[...texts.values()]};
  },false);
 }
 return {change,view,audience};
}
