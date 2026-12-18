// Local repository, not an HTTP endpoint. A principal must come from a trusted caller.
import {randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {screeningDate,screeningsFor,validateScreenings,validateExhibition} from '../../dist/scripts/screenings.js';
import {imageTypes,mediaSignature,InputError} from '../../worker/security.js';
import {maxImageBytes} from '../../dist/app/branding.js';
import {sha256} from '../ops/recovery.mjs';

export function check(ok,message,status=400){
 if(!ok)throw new InputError(message,status);
}
export function id(value){
 check(typeof value==='string'&&/^[a-zA-Z0-9_-]{1,150}$/.test(value),'Identificador inválido.');
 return value;
}
export function atomic(db,fn,write=true){
 const nested=db.isTransaction;
 db.exec(nested?'SAVEPOINT ccu_inner':write?'BEGIN IMMEDIATE':'BEGIN');
 try{
  const result=fn();
  db.exec(nested?'RELEASE ccu_inner':'COMMIT');
  return result;
 }catch(error){
  db.exec(nested?'ROLLBACK TO ccu_inner; RELEASE ccu_inner':'ROLLBACK');
  if(error.errcode===2067||error.errcode===1555)throw new InputError('Registro u horario duplicado.',409);
  if(error.errcode===787)throw new InputError('Referencia ajena o inexistente.',400);
  throw error;
 }
}
export function enableKeys(db){
 db.exec('PRAGMA foreign_keys=ON');
 check(db.prepare('PRAGMA foreign_keys').get().foreign_keys===1,'Claves externas inactivas.');
}

// A period is resolved in the venue zone, independently of the host time zone.
// Derive the candidate offsets on both sides of the day and require a unique round trip.
function clock(zone){
 const format=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const wall=ms=>{
  const v=Object.fromEntries(format.formatToParts(ms).map(({type,value})=>[type,value]));
  return v.year+'-'+v.month+'-'+v.day+'T'+v.hour+':'+v.minute;
 };
 return (day,time)=>{
  const stamp=day+'T'+time,ms=Date.parse(stamp+'Z');
  const offsets=new Set([ms-86400000,ms,ms+86400000].map(t=>Date.parse(wall(t)+'Z')-t));
  const matches=[...offsets].map(offset=>ms-offset).filter(t=>wall(t)===stamp);
  check(matches.length===1,'Hora local inexistente o ambigua.');
  return new Date(matches[0]).toISOString();
 };
}

// Check the final materialized schedule, including the previous day across midnight.
function validateRoom(db,venue,room,dates){
 // Editions are capped at 24 hours. Bound the scan to the affected interval plus a day on each side.
 const moments=dates.map(Date.parse);
 const lower=new Date(Math.min(...moments)-86400000).toISOString();
 const upper=new Date(Math.max(...moments)+86400000).toISOString();
 const slots=db.prepare(`SELECT s.starts_utc,e.minutes FROM screenings s
  JOIN programs p USING(venue_id,program_id,room_id) JOIN editions e USING(film_id,edition_id)
  WHERE s.venue_id=? AND s.room_id=? AND s.cancelled=0 AND s.starts_utc BETWEEN ? AND ?
  ORDER BY s.starts_utc`).iterate(venue,room,lower,upper);
 let until=-Infinity;
 for(const slot of slots){
  const start=Date.parse(slot.starts_utc);
  check(start>=until,'Cruce de funciones en la sala.',409);
  if(slot.minutes!==null)until=start+60000*slot.minutes;
 }
}

function insertProgram(db,site,p){
 const venue=site.venue_id;
 check(p&&typeof p==='object'&&(p.venueId===undefined||p.venueId===venue),'Programa de otra sede.');
 const room=db.prepare('SELECT name FROM rooms WHERE venue_id=? AND room_id=? AND enabled=1').get(venue,id(p.roomId));
 check(room,'Sala ajena o inexistente, o fuera de servicio.');
 check(Number.isSafeInteger(p.priceMxnCents)&&p.priceMxnCents>=0&&p.priceMxnCents<=1e10,'Precio inválido.');
 check(Number.isSafeInteger(p.filmRevision)&&p.filmRevision>0,'Revisión editorial inválida.');
 check((p.period!==undefined)!==(p.individual!==undefined),'Elige periodo o funciones individuales.');
 let rule;
 if(p.period!==undefined){
  rule={exhibition:{...p.period,room:room.name}};
  validateExhibition(rule.exhibition);
 }else{
  check(Array.isArray(p.individual)&&p.individual.length<=5&&p.individual.every(s=>typeof s?.time==='string'),'Funciones inválidas.');
  rule={screenings:p.individual.map(({date,time})=>({date,time,room:room.name}))};
  validateScreenings(rule.screenings);
 }
 db.prepare('INSERT INTO programs VALUES(?,?,?,?,?,?,?,?,?)').run(venue,id(p.programId),p.roomId,
  id(p.filmId),p.filmRevision,id(p.editionId),p.priceMxnCents,JSON.stringify(rule),
  p.assetId==null?null:id(p.assetId));
 const insert=db.prepare('INSERT INTO screenings(venue_id,screening_id,program_id,room_id,local_day,local_time,starts_utc) VALUES(?,?,?,?,?,?,?)');
 const utc=clock(site.zone),slots=screeningsFor(rule);
 const dates=slots.map(({date,time})=>{
  const start=utc(date,time);
  insert.run(venue,randomUUID(),p.programId,p.roomId,date,time,start);
  return start;
 });
 validateRoom(db,venue,p.roomId,dates);
 return {programId:p.programId,screeningCount:slots.length};
}

// Bootstrap only a new, empty database. No access-management surface is exposed.
export function initialize(db,{films,editions,venues}){
 enableKeys(db);
 return atomic(db,()=>{
  check(!db.prepare("SELECT 1 FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' LIMIT 1").get(),'Se requiere una base vacía.');
  db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
  for(const film of films){
   const ref=film.externalRef?.trim().toLowerCase()||null;
   db.prepare('INSERT INTO films VALUES(?,?)').run(id(film.filmId),ref);
   for(const v of film.revisions)db.prepare('INSERT INTO film_revisions VALUES(?,?,?,?)')
    .run(film.filmId,v.filmRevision,v.title,v.year??null);
  }
  for(const e of editions)db.prepare('INSERT INTO editions VALUES(?,?,?,?)').run(id(e.filmId),id(e.editionId),e.label,e.minutes??null);
  for(const v of venues){
   const key=id(v.venueId);
   check(typeof v.timeZone==='string'&&v.timeZone.length>0,'Falta zona horaria.');
   clock(v.timeZone);
   db.prepare('INSERT INTO venues(venue_id,name,zone) VALUES(?,?,?)').run(key,v.name,v.timeZone);
   for(const r of v.rooms)db.prepare('INSERT INTO rooms(venue_id,room_id,name) VALUES(?,?,?)').run(key,id(r.roomId),r.name);
   for(const m of v.members)db.prepare('INSERT INTO memberships VALUES(?,?,?,?)').run(key,id(m.principal),m.role,m.active===true?1:0);
  }
 });
}

export const dayQuery=`SELECT p.program_id AS id,p.film_id AS filmId,p.film_revision AS filmRevision,
 f.title,f.year,e.label AS version,e.minutes,p.price_cents AS cents,r.name AS room,
 s.screening_id AS screeningId,s.local_day AS date,s.local_time AS time,s.starts_utc AS startsUtc,p.asset_id AS assetId
 FROM screenings s JOIN programs p USING(venue_id,program_id,room_id)
 JOIN rooms r USING(venue_id,room_id)
 JOIN film_revisions f USING(film_id,film_revision)
 JOIN editions e USING(film_id,edition_id)
 WHERE s.venue_id=? AND s.local_day=? AND s.cancelled=0 ORDER BY s.local_time,s.program_id`;

// Local mutable data only. The editorial catalog, grants and audit trail are not rolled back.
const content=['assets','programs','screenings'];
const entryHash=value=>sha256(JSON.stringify(value));

export function localRole(db,venue,actor){
 return db.prepare('SELECT role FROM memberships WHERE venue_id=? AND principal=? AND active=1')
  .get(id(venue),id(actor))?.role;
}

export function mediaFile(venue,digest){
 check(/^[a-f0-9]{64}$/.test(digest),'Huella de imagen inválida.');
 return sha256(venue)+'-'+digest;
}
export function centralStore(db,mediaRoot){
 enableKeys(db);
 check(db.prepare('SELECT version FROM central_meta').get()?.version===1,'Esquema incompatible.');
 const site=venue=>{
  const value=db.prepare('SELECT * FROM venues WHERE venue_id=?').get(id(venue));
  check(value,'Sede inexistente.',404);
  return value;
 };
 function permit(venue,actor,programming=false){
  const role=localRole(db,venue,actor);
  check(role==='Administrador'||programming&&role==='Programación','Sin permiso local.',403);
 }
 function edit(ctx,action,body,operation){
  const {venueId,principal,revision,requestId}=ctx;
  return atomic(db,()=>{
   permit(venueId,principal,action!=='restore');
   const local=site(venueId);
   const fingerprint=entryHash([action,revision,body]);
   const prior=db.prepare('SELECT fingerprint,result FROM changes WHERE venue_id=? AND principal=? AND request_id=?')
    .get(venueId,principal,id(requestId));
   if(prior){
    check(prior.fingerprint===fingerprint,'Solicitud reutilizada con datos distintos.',409);
    return JSON.parse(prior.result);
   }
   check(revision===local.revision,'Revisión local vencida.',409);
   const result={venueId,revision:revision+1,...operation(local)};
   const update=db.prepare('UPDATE venues SET revision=revision+1 WHERE venue_id=? AND revision=?').run(venueId,revision);
   check(update.changes===1,'Conflicto de revisión.',409);
   db.prepare('INSERT INTO changes(venue_id,revision,principal,request_id,fingerprint,action,result) VALUES(?,?,?,?,?,?,?)')
    .run(venueId,result.revision,principal,requestId,fingerprint,action,JSON.stringify(result));
   return result;
  });
 }
 function state(venueId,day,cursor){
  check(screeningDate(day),'Fecha inválida.');
  return atomic(db,()=>{
   const local=site(venueId);
   if(cursor?.viewVersion===1&&cursor.venueId===venueId&&cursor.day===day&&cursor.revision===local.revision)return null;
   const movies=new Map();
   for(const row of db.prepare(dayQuery).all(venueId,day)){
    const {id,filmId,filmRevision,title,year,version,minutes,cents,assetId,screeningId,room,date,time,startsUtc}=row;
    if(!movies.has(id))movies.set(id,{id,active:true,filmId,filmRevision,title,year,version,minutes,needsDurationReview:minutes===null,price:cents/100,free:cents===0,assetId,screenings:[]});
    movies.get(id).screenings.push({screeningId,room,date,time,startsUtc});
   }
   return {venueId,day,viewVersion:1,revision:local.revision,timeZone:local.zone,movies:[...movies.values()]};
  },false);
 }
 function acceptRevision(ctx,programId,filmRevision){
  return edit(ctx,'acceptRevision',{programId,filmRevision},local=>{
   const key=local.venue_id;
   const old=db.prepare('SELECT film_id,film_revision FROM programs WHERE venue_id=? AND program_id=?').get(key,id(programId));
   check(old,'Programa desconocido.',404);
   check(Number.isSafeInteger(filmRevision)&&filmRevision>old.film_revision,'Se requiere una revisión posterior.');
   db.prepare('UPDATE programs SET film_revision=? WHERE venue_id=? AND program_id=?').run(filmRevision,key,programId);
   return {programId,filmId:old.film_id,previousRevision:old.film_revision,filmRevision};
  });
 }
 function changeScreening(ctx,screeningId,slot){
  return edit(ctx,slot===null?'cancel':'reschedule',{screeningId,slot},local=>{
   const key=local.venue_id;
   const old=db.prepare('SELECT * FROM screenings WHERE venue_id=? AND screening_id=? AND cancelled=0').get(key,id(screeningId));
   check(old,'Función no disponible.',404);
   if(slot===null){
    db.prepare('UPDATE screenings SET cancelled=1 WHERE venue_id=? AND screening_id=?').run(key,screeningId);
    return {screeningId,cancelled:true};
   }
   check(typeof slot?.time==='string','Horario inválido.');
   const {date,time}=slot;
   validateScreenings([{date,time,room:old.room_id}]);
   const count=db.prepare('SELECT count(*) AS n FROM screenings WHERE venue_id=? AND program_id=? AND local_day=? AND cancelled=0 AND screening_id<>?')
    .get(key,old.program_id,date,screeningId);
   check(count.n<5,'Máximo cinco funciones del programa por día.');
   const startsUtc=clock(local.zone)(date,time);
   db.prepare('UPDATE screenings SET local_day=?,local_time=?,starts_utc=? WHERE venue_id=? AND screening_id=?')
    .run(date,time,startsUtc,key,screeningId);
   validateRoom(db,key,old.room_id,[startsUtc]);
   return {screeningId,date,time,startsUtc};
  });
 }
 function history(venueId,principal){
  return atomic(db,()=>{
   permit(venueId,principal);
   return db.prepare('SELECT revision,action,principal,result,created_at FROM changes WHERE venue_id=? ORDER BY revision').all(venueId);
  },false);
 }
 const path=(venue,digest)=>join(mediaRoot,mediaFile(venue,digest));
 function readObject(venue,asset){
  const bytes=readFileSync(path(venue,asset.digest));
  check(bytes.length===asset.size&&sha256(bytes)===asset.digest,'Medio incompleto.');
  return bytes;
 }
 function writeObject(venue,asset,bytes){
  try{writeFileSync(path(venue,asset.digest),bytes,{flag:'wx',mode:0o600})}
  catch(e){if(e.code!=='EEXIST')throw e;readObject(venue,asset)}
 }
 function addImage(ctx,assetId,mime,bytes){
  check(bytes instanceof Uint8Array,'Imagen inválida.');
  check(bytes.length<=maxImageBytes,'Imagen demasiado grande.',413);
  check(imageTypes.includes(mime)&&mediaSignature(bytes,mime),'Formato inválido.',415);
  const digest=sha256(bytes);
  return edit(ctx,'image',{assetId,mime,digest},local=>{
   db.prepare('INSERT INTO assets VALUES(?,?,?,?,?)').run(local.venue_id,id(assetId),digest,mime,bytes.length);
   writeObject(local.venue_id,{digest,size:bytes.length},bytes);
   return {assetId};
  });
 }
 function image(venueId,principal,assetId){
  return atomic(db,()=>{
   permit(venueId,principal,true);
   const asset=db.prepare('SELECT * FROM assets WHERE venue_id=? AND asset_id=?').get(venueId,id(assetId));
   check(asset,'Medio desconocido.',404);
   return readObject(venueId,asset);
  },false);
 }
 function backup(venueId,principal){
  return atomic(db,()=>{
   permit(venueId,principal);
   const {revision,zone}=site(venueId),backupId=randomUUID();
   const rows=Object.fromEntries(content.map(table=>[table,db.prepare(`SELECT * FROM ${table} WHERE venue_id=? ORDER BY rowid`).all(venueId)]));
   const manifest={version:1,venueId,zone,backupId,revision,rows};
   const media=new Map(rows.assets.map(asset=>[asset.digest,readObject(venueId,asset)]));
   db.prepare('INSERT INTO snapshots VALUES(?,?,?,?,?)').run(venueId,backupId,revision,entryHash(manifest),principal);
   return {manifest,media};
  });
 }
 function restore(ctx,{manifest,media}){
  return edit(ctx,'restore',entryHash(manifest),local=>{
   const key=local.venue_id;
   check(manifest.venueId===key&&manifest.zone===local.zone,'Copia de otra sede.',403);
   const registered=db.prepare('SELECT digest FROM snapshots WHERE venue_id=? AND backup_id=?').get(key,id(manifest.backupId));
   check(registered?.digest===entryHash(manifest),'Copia no registrada o alterada.');
   const enabled=db.prepare("SELECT 1 FROM rooms WHERE venue_id=? AND room_id=? AND enabled=1");
   for(const row of manifest.rows.screenings)if(!row.cancelled)check(enabled.get(key,row.room_id),"Reactiva la sala antes de restaurar sus funciones.",409);
   for(const asset of manifest.rows.assets){
    const bytes=media.get(asset.digest);
    check(bytes?.length===asset.size&&sha256(bytes)===asset.digest,'Copia de medios incompleta.');
    writeObject(key,asset,bytes);
   }
   for(const table of [...content].reverse())db.prepare(`DELETE FROM ${table} WHERE venue_id=?`).run(key);
   for(const table of content){
    const fields=db.prepare(`PRAGMA table_info(${table})`).all().map(c=>c.name);
    const insert=db.prepare(`INSERT INTO ${table} VALUES(${fields.map(()=>'?').join(',')})`);
    for(const row of manifest.rows[table]){
     check(row.venue_id===key,'Fila de otra sede.',403);
     insert.run(...fields.map(f=>row[f]));
    }
   }
   return {backupId:manifest.backupId,reset:true};
  });
 }
 return {state,history,addImage,image,backup,restore,changeScreening,acceptRevision,
  createProgram:(ctx,program)=>edit(ctx,'create',program,local=>insertProgram(db,local,program))};
}
