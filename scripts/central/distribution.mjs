// Local editorial proposals. No writes to programs, screenings or rights.
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {sha256} from '../ops/recovery.mjs';
import {atomic,check,enableKeys,id,localRole} from './store.mjs';
import {clean} from './venues.mjs';

export const maxFilms=10,maxVenues=20;
const fields={
 register:['title','year'],revise:['film','title','year'],
 send:['films','venues','cycle'],withdraw:['offer','venue','confirm'],
 accept:['offer'],decline:['offer']
};
const latest=`SELECT r.film_id film,r.film_revision version,r.title,r.year FROM film_revisions r
 WHERE r.film_revision=(SELECT MAX(film_revision) FROM film_revisions WHERE film_id=r.film_id)`;
function distinct(values,limit){
 check(Array.isArray(values)&&values.length>0&&values.length<=limit&&new Set(values).size===values.length,
  'Revisa la cantidad y evita repetir películas o sedes.');
 return values.map(id);
}

export function distributionStore(db,{principals,coordinators=[]}){
 enableKeys(db);
 const accounts=new Set(principals),network=new Set(coordinators);
 if(!db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='offers'").get()){
  atomic(db,()=>db.exec(readFileSync(new URL('./distribution.sql',import.meta.url),'utf8')));
 }
 function authorize(actor,scope){
  check(accounts.has(actor)&&(scope===''?network.has(actor):
   ['Administrador','Programación'].includes(localRole(db,id(scope),actor))),
   'Sin acceso a esta distribución.',403);
 }
 // Local counters reveal only deliveries and transitions for that venue.
 function revision(scope){
  if(!scope)return db.prepare('SELECT coalesce(max(seq),0) n FROM distribution_log').get().n;
  return db.prepare(`SELECT coalesce(sum(1+(decision IS NOT NULL)+withdrawn),0) n
   FROM deliveries WHERE venue_id=?`).get(scope).n;
 }
 function view(actor,scope){
  return atomic(db,()=>{
   authorize(actor,scope);
   const data={revision:revision(scope)},params=scope?[scope]:[];
   if(!scope){
    data.catalog=db.prepare(latest+' ORDER BY title,year,film').all();
    data.venues=db.prepare('SELECT venue_id venue,name,alias FROM venues JOIN venue_profiles USING(venue_id) ORDER BY name,alias').all();
   }else{
    data.site=db.prepare('SELECT name,alias FROM venues JOIN venue_profiles USING(venue_id) WHERE venue_id=?').get(scope);
   }
   const offers=new Map();
   const rows=db.prepare(`SELECT o.offer_id offer,o.cycle,o.created_at created,d.venue_id venue,
    v.name,p.alias,d.decision,d.withdrawn FROM deliveries d JOIN offers o USING(offer_id)
    JOIN venues v USING(venue_id) JOIN venue_profiles p USING(venue_id)
    ${scope?'WHERE d.venue_id=?':''} ORDER BY o.rowid DESC,v.name,p.alias`).all(...params);
   for(const {offer,cycle,created,...delivery} of rows){
    if(!offers.has(offer))offers.set(offer,{offer,cycle,created,films:[],destinations:[]});
    offers.get(offer).destinations.push(delivery);
   }
   const titles=db.prepare(`SELECT i.offer_id offer,r.title,r.year,i.film_revision version
    FROM offer_films i JOIN film_revisions r USING(film_id,film_revision)
    ${scope?'JOIN deliveries d ON i.offer_id=d.offer_id WHERE d.venue_id=?':''}
    ORDER BY i.offer_id,i.position`).all(...params);
   for(const {offer,...title} of titles)offers.get(offer).films.push(title);
   data.offers=[...offers.values()];
   return data;
  },false);
 }
 function catalog(c){
  const title=clean(c.title,300);
  check(/^[0-9]{4}$/.test(c.year)&&Number(c.year)>=1888&&Number(c.year)<=2200,'Revisa el año de la película.');
  const year=Number(c.year);
  const film=c.action==='register'?randomUUID():id(c.film);
  const current=db.prepare(latest+' AND r.film_id=?').get(film);
  if(c.action==='revise')check(current,'Película inexistente.',404);
  check(!db.prepare(latest+' AND r.year=?').all(year).some(r=>r.title.normalize('NFC').toLowerCase()===title.toLowerCase()),
   'Ya existe una ficha con ese título y año. Revisa el catálogo.',409);
  const version=(current?.version??0)+1;
  if(!current)db.prepare('INSERT INTO films(film_id) VALUES(?)').run(film);
  db.prepare('INSERT INTO film_revisions VALUES(?,?,?,?)').run(film,version,title,year);
  return {film,version};
 }
 function send(c){
  const films=distinct(c.films,maxFilms),venues=distinct(c.venues,maxVenues);
  const cycle=films.length>1?clean(c.cycle,120):null;
  check(cycle||c.cycle==='','Un ciclo requiere dos películas como mínimo.');
  const offer=randomUUID();
  db.prepare('INSERT INTO offers(offer_id,cycle) VALUES(?,?)').run(offer,cycle);
  const version=db.prepare(latest+' AND r.film_id=?');
  const item=db.prepare('INSERT INTO offer_films VALUES(?,?,?,?)');
  for(const [i,film] of films.entries()){
   const row=version.get(film);
   check(row,'Película no encontrada.',404);
   item.run(offer,i+1,film,row.version);
  }
  const put=db.prepare('INSERT INTO deliveries(offer_id,venue_id) SELECT ?,venue_id FROM venue_profiles WHERE venue_id=?');
  for(const site of venues)check(put.run(offer,site).changes===1,'Sede no encontrada.',404);
  return {offer};
 }
 function respond(c,scope){
  const offer=id(c.offer),venue=scope||id(c.venue);
  const row=db.prepare('SELECT decision,withdrawn FROM deliveries WHERE offer_id=? AND venue_id=?').get(offer,venue);
  check(row,'Propuesta no disponible.',404);
  check(!row.withdrawn,'La propuesta fue retirada.',409);
  if(!scope){
   check(c.confirm==='yes','Confirma el retiro para la sede indicada.');
   db.prepare('UPDATE deliveries SET withdrawn=1 WHERE offer_id=? AND venue_id=?').run(offer,venue);
  }else{
   check(!row.decision,'La sede ya respondió.',409);
   db.prepare('UPDATE deliveries SET decision=? WHERE offer_id=? AND venue_id=?').run(c.action,offer,venue);
  }
  return {offer,venue};
 }
 function change(actor,scope,c){
  return atomic(db,()=>{
   authorize(actor,scope);
   check(c&&typeof c.action==='string'&&Object.hasOwn(fields,c.action),'Operación no válida.');
   const {action,requestId}=c;
   check(Boolean(scope)===['accept','decline'].includes(action),'Operación fuera de ámbito.',403);
   const keys=['revision','action','requestId',...fields[action]];
   check(keys.length===Object.keys(c).length&&keys.every(k=>Object.hasOwn(c,k)),'Revisa los campos de la propuesta.');
   const fingerprint=sha256(JSON.stringify([scope,...keys.map(k=>c[k])]));
   const prior=db.prepare('SELECT fingerprint,result_revision FROM distribution_log WHERE actor=? AND request_id=?').get(actor,id(requestId));
   if(prior){
    check(prior.fingerprint===fingerprint,'La solicitud ya se usó con otros datos.',409);
    return {revision:prior.result_revision};
   }
   check(c.revision===revision(scope),'Hubo cambios. Vuelve a consultar las propuestas antes de continuar.',409);
   const result=action==='send'?send(c):['register','revise'].includes(action)?catalog(c):respond(c,scope);
   const next=c.revision+1;
   db.prepare(`INSERT INTO distribution_log(actor,request_id,fingerprint,action,offer_id,venue_id,
    film_id,film_revision,result_revision) VALUES(?,?,?,?,?,?,?,?,?)`)
    .run(actor,requestId,fingerprint,action,result.offer??null,result.venue??null,result.film??null,result.version??null,next);
   return {revision:next};
  });
 }
 return {view,change,authorize};
}
