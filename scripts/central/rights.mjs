// Local-only, no authority to validate a contract or grant actual exhibition rights.
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {screeningDate,validateExhibition,exhibitionDates} from '../../dist/scripts/screenings.js';
import {sha256} from '../ops/recovery.mjs';
import {atomic,check,enableKeys,id} from './store.mjs';
import {clean} from './venues.mjs';
import {localDay} from './pages.mjs';

const fields={
 issue:['offer','venue','film','room','edition','start','end','admission','quota','holder','reference','confirm'],
 revoke:['grant','reason','confirm'],
 schedule:['grant','start','end','times','price']
};
const grantSql=`INSERT INTO exhibition_grants
 (grant_id,venue_id,offer_id,film_id,film_revision,edition_id,room_id,starts,ends,admission,quota,holder,reference)
 VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`;
const debitSql=`INSERT INTO rights_debits
 SELECT ?,s.venue_id,s.screening_id,s.program_id,s.local_day,s.local_time,p.price_cents
 FROM screenings s JOIN programs p USING(venue_id,program_id)
 WHERE s.venue_id=? AND s.program_id=? AND s.cancelled=0`;
const accepted=`SELECT d.offer_id offer,d.venue_id venue,i.film_id film,i.film_revision version,
 f.title,f.year,v.name,v.zone,p.alias,o.cycle FROM deliveries d JOIN offers o USING(offer_id)
 JOIN offer_films i USING(offer_id) JOIN film_revisions f USING(film_id,film_revision)
 JOIN venues v USING(venue_id) JOIN venue_profiles p USING(venue_id)
 WHERE d.decision='accept' AND d.withdrawn=0`;

// Explicit fixtures only in the freshly created in-memory demo. Never infer rights on import.
export function seedExampleRights(db){
 check(db.prepare('PRAGMA database_list').get().file==='','Solo para la base temporal.');
 atomic(db,()=>{
  for(const [site,program,edition,room,start,end,mode,n] of [
   ['demo-a','p1','sub','r1','2027-01-17','2027-01-19','paid',6],
   ['demo-a','p2','dub','r2','2027-01-18','2027-01-20','free',2],
   ['demo-b','p1','sub','r1','2027-01-18','2027-01-18','paid',2]
  ]){
   const key='fixture-'+site+'-'+program;
   db.prepare(grantSql).run(key,site,null,'film-01',1,edition,room,start,end,mode,n,'Ensayo',key);
   check(db.prepare(debitSql).run(key,site,program).changes===n,'Ejemplo inesperado.');
  }
 });
}

export function rightsStore(db,distribution,program,{now=()=>new Date()}={}){
 enableKeys(db);
 if(!db.prepare("SELECT 1 FROM sqlite_schema WHERE name='exhibition_grants'").get()){
  atomic(db,()=>db.exec(readFileSync(new URL('./rights.sql',import.meta.url),'utf8')));
 }
 const today=zone=>localDay(zone,now());
 const revision=site=>site?db.prepare(`SELECT count(*) n FROM rights_log JOIN exhibition_grants USING(grant_id)
  WHERE venue_id=?`).get(site).n:db.prepare('SELECT count(*) n FROM rights_log').get().n;
 function status(g){
  if(g.revoked_reason)return 'Revocada';
  if(!g.accepted)return 'Propuesta retirada';
  if(!g.enabled)return 'Sala fuera de servicio';
  const date=today(g.zone);
  if(date>g.ends)return 'Vencida';
  if(g.quota!==null&&g.used>=g.quota)return 'Cupo agotado';
  return date<g.starts?'Próxima':'Vigente';
 }
 function view(actor,site){
  return atomic(db,()=>{
   distribution.authorize(actor,site);
   const data={revision:revision(site),site};
   if(!site){
    data.log=db.prepare(`SELECT l.created_at,l.action,l.actor,g.reference,p.alias FROM rights_log l
     JOIN exhibition_grants g USING(grant_id) JOIN venue_profiles p USING(venue_id) ORDER BY seq DESC LIMIT 50`).all();
    data.candidates=db.prepare(accepted+' ORDER BY o.rowid DESC,v.name,i.position').all();
    data.rooms=db.prepare('SELECT venue_id venue,room_id room,name FROM rooms WHERE enabled=1 ORDER BY name').all();
    data.editions=db.prepare('SELECT film_id film,label FROM editions ORDER BY label').all();
   }
   const params=site?[site]:[];
   const list=db.prepare(`SELECT * FROM grant_status WHERE offer_id IS NOT NULL
    ${site?'AND venue_id=?':''} ORDER BY ends,title,venue`).all(...params);
   data.grants=list.map(g=>{
    const state=status(g);
    const item={grant:g.grant_id,title:g.title,version:g.film_revision,edition:g.edition,room:g.room,
     venue:g.venue,alias:g.alias,cycle:g.cycle,start:g.starts,end:g.ends,quota:g.quota,used:g.used,
     admission:g.admission,state,today:today(g.zone)};
    if(!site)Object.assign(item,{reference:g.reference,holder:g.holder,reason:g.revoked_reason});
    return item;
   });
   return data;
  },false);
 }
 function issue(c){
  check(c.confirm==='yes','Confirma que revisaste el respaldo de la autorización.');
  const row=db.prepare(accepted+' AND d.offer_id=? AND d.venue_id=? AND i.film_id=?')
   .get(id(c.offer),id(c.venue),id(c.film));
  check(row,'La sede debe aceptar esta película y mantener activa la propuesta.',409);
  check(db.prepare('SELECT 1 FROM rooms WHERE venue_id=? AND room_id=? AND enabled=1').get(c.venue,id(c.room)),
   'Sala ajena o fuera de servicio.');
  check(screeningDate(c.start)&&screeningDate(c.end)&&c.start<=c.end&&c.end>=today(row.zone)
   &&c.start>='1900-01-01'&&c.end<='2199-12-31','Revisa la vigencia en la fecha local de la sede.');
  check(['free','paid','either'].includes(c.admission),'Modalidad de entrada no válida.');
  check(c.quota==='unlimited'||/^[1-9][0-9]{0,4}$/.test(c.quota)&&Number(c.quota)<=10000,
   'Indica de 1 a 10 000 funciones o selecciona sin límite.');
  const label=clean(c.edition,80),holder=clean(c.holder,120),reference=clean(c.reference,100).toUpperCase();
  const version=db.prepare('SELECT edition_id FROM editions WHERE film_id=? AND label=?').get(c.film,label);
  const edition=version?.edition_id??randomUUID();
  if(!version)db.prepare('INSERT INTO editions(film_id,edition_id,label) VALUES(?,?,?)').run(c.film,edition,label);
  const grant=randomUUID();
  db.prepare(grantSql).run(grant,c.venue,c.offer,c.film,row.version,edition,c.room,c.start,c.end,c.admission,
   c.quota==='unlimited'?null:Number(c.quota),holder,reference);
  return grant;
 }
 function schedule(actor,site,c,g){
  check(['Vigente','Próxima'].includes(status(g)),'Esta autorización no admite más funciones.',409);
  check(typeof c.times==='string'&&c.times.length<=40,'Revisa los horarios.');
  const period={start:c.start,end:c.end,times:c.times.split(',').map(t=>t.trim()),
   weekdays:[0,1,2,3,4,5,6],excludedDates:[]};
  try{validateExhibition({...period,room:g.room})}catch(error){check(false,error.message)}
  check(c.start>=g.starts&&c.end<=g.ends&&c.start>=today(g.zone),'Fechas fuera de la vigencia o anteriores a hoy.');
  const count=exhibitionDates(period).length*period.times.length;
  check(g.quota===null||g.used+count<=g.quota,'Se supera el límite de funciones. No se reservó ninguna.',409);
  check(/^(0|[1-9][0-9]{0,7})([.][0-9]{1,2})?$/.test(c.price),'Precio inválido.');
  const cents=Math.round(Number(c.price)*100);
  check(g.admission==='either'||(g.admission==='free')===(cents===0),'El precio no corresponde al permiso.');
  const venue=db.prepare('SELECT revision FROM venues WHERE venue_id=?').get(site);
  const programId=randomUUID();
  program.createProgram({venueId:site,principal:actor,revision:venue.revision,requestId:randomUUID()},
   {programId,roomId:g.room_id,filmId:g.film_id,filmRevision:g.film_revision,editionId:g.edition_id,priceMxnCents:cents,period});
  check(db.prepare(debitSql).run(g.grant_id,site,programId).changes===count,'No se pudo registrar el cupo.',409);
 }
 function change(actor,site,c){
  return atomic(db,()=>{
   distribution.authorize(actor,site);
   check(c&&typeof c.action==='string'&&Object.hasOwn(fields,c.action),'Acción no válida.');
   const {action,requestId}=c;
   check(Boolean(site)===(action==='schedule'),'Sin permiso para esta acción.',403);
   const keys=['action','revision','requestId',...fields[action]];
   check(keys.length===Object.keys(c).length&&keys.every(k=>Object.hasOwn(c,k)),'Campos de autorización inválidos.');
   const fingerprint=sha256(JSON.stringify([site,...keys.map(k=>c[k])]));
   const prior=db.prepare('SELECT * FROM rights_log WHERE actor=? AND request_id=?').get(actor,id(requestId));
   if(prior){
    check(prior.fingerprint===fingerprint,'Solicitud repetida con cambios.',409);
    return {revision:prior.result_revision};
   }
   check(c.revision===revision(site),'La autorización cambió. Actualiza antes de continuar.',409);
   let grant;
   if(action==='issue')grant=issue(c);
   else{
    grant=id(c.grant);
    const g=db.prepare('SELECT * FROM grant_status WHERE grant_id=? AND offer_id IS NOT NULL').get(grant);
    check(g&&(!site||site===g.venue_id),'Autorización no disponible.',404);
    if(action==='schedule')schedule(actor,site,c,g);
    else{
     check(c.confirm==='yes'&&!g.revoked_reason,'Confirma el retiro de una autorización no revocada.',409);
     db.prepare('UPDATE exhibition_grants SET revoked_reason=? WHERE grant_id=?').run(clean(c.reason,180),grant);
    }
   }
   db.prepare('INSERT INTO rights_log(actor,request_id,fingerprint,grant_id,action,result_revision) VALUES(?,?,?,?,?,?)')
    .run(actor,requestId,fingerprint,grant,action,c.revision+1);
   return {revision:c.revision+1};
  });
 }
 return {view,change};
}
