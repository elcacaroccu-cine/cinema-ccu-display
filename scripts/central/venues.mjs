// Synthetic in-memory network. Resolve all permissions again inside each transaction.
import {registerId} from './identification-store.mjs';
import {randomUUID} from 'node:crypto';
import {roomLabel} from '../../dist/scripts/screenings.js';
import {sha256} from '../ops/recovery.mjs';
import {atomic,check,enableKeys,id,localRole} from './store.mjs';

const normalized=s=>s.normalize('NFC').toLowerCase();
export function clean(value,limit){
 check(typeof value==='string'&&!/[\p{Cc}\p{Cf}]/u.test(value),'Texto no válido.');
 const text=value.normalize('NFC').trim().replace(/\s+/g,' ');
 check(text.length>0&&text.length<=limit,'Falta un dato o excede el límite.');
 return text;
}
function seats(value){
 check(/^[1-9]\d{0,5}$/.test(String(value))&&Number(value)<=100000,'Indica un aforo entre 1 y 100 000.');
 return Number(value);
}
const fields={
 create:['idKind','idValue','club','newClub','alias','name','address','zone','manager','room','capacity'],
 profile:['name','address'],room:['room','capacity'],capacity:['roomId','capacity'],
 disable:['roomId'],enable:['roomId']
};
export function venueStore(db,{principals,coordinators}){
 enableKeys(db);
 const known=new Set(principals.map(id)),network=new Set(coordinators.map(id));
 atomic(db,()=>{
  // Existing demo venues keep all original identifiers, access and programs.
  const seed=db.prepare('SELECT venue_id,name FROM venues WHERE venue_id NOT IN (SELECT venue_id FROM venue_profiles)').all();
  for(const v of seed){
   db.prepare('INSERT INTO clubs VALUES(?,?,?)').run(v.venue_id,v.name,normalized(v.name));
   db.prepare("INSERT INTO venue_profiles VALUES(?,?,?,'')").run(v.venue_id,v.venue_id,v.venue_id);
  }
 });
 const head=scope=>db.prepare('SELECT coalesce(max(revision),0) n FROM venue_log WHERE scope=?').get(scope).n;
 function permit(actor,scope){
  check(known.has(id(actor))&&(network.has(actor)||(scope&&localRole(db,scope,actor)==='Administrador')),'Sin autorización para esta sede.',403);
  if(scope)check(db.prepare('SELECT 1 FROM venue_profiles WHERE venue_id=?').get(id(scope)),'Sede desconocida.',404);
 }
 function view(actor,scope=''){
  return atomic(db,()=>{
   permit(actor,scope);
   const revision=head(scope);
   if(!scope)return {revision,clubs:db.prepare('SELECT club_id,name FROM clubs ORDER BY name').all(),
    sites:db.prepare(`SELECT venue_id,v.name,c.name club,alias,zone FROM venues v
     JOIN venue_profiles USING(venue_id) JOIN clubs c USING(club_id) ORDER BY c.name,v.name`).all()};
   const venue=db.prepare(`SELECT venue_id,v.name,alias,c.name club,address,zone FROM venues v
    JOIN venue_profiles USING(venue_id) JOIN clubs c USING(club_id) WHERE venue_id=?`).get(scope);
   const rooms=db.prepare('SELECT room_id,name,capacity,enabled FROM rooms WHERE venue_id=? ORDER BY name').all(scope);
   return {revision,venue,rooms};
  },false);
 }
 function addRoom(key,c){
  const name=roomLabel(clean(c.room,60));
  const names=db.prepare('SELECT name FROM rooms WHERE venue_id=?').all(key);
  check(!names.some(r=>normalized(roomLabel(r.name))===normalized(name)),'Esta sala ya existe en la sede.',409);
  db.prepare('INSERT INTO rooms(venue_id,room_id,name,capacity) VALUES(?,?,?,?)').run(key,randomUUID(),name,seats(c.capacity));
 }
 function create(c){
  check(known.has(id(c.manager))&&!network.has(c.manager),'Elige un responsable local del directorio de prueba.');
  const alias=clean(c.alias,50).toLowerCase();
  check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(alias),'Usa letras sin acentos, números y guiones para el identificador.');
  const zone=clean(c.zone,64);
  check(Intl.supportedValuesOf('timeZone').includes(zone),'Zona horaria desconocida.');
  let club=c.club;
  if(!club){
   const name=clean(c.newClub,100);
   club=randomUUID();
   db.prepare('INSERT INTO clubs VALUES(?,?,?)').run(club,name,normalized(name));
  }else{
   check(!c.newClub?.trim()&&db.prepare('SELECT 1 FROM clubs WHERE club_id=?').get(id(club)),'Elige un cineclub existente o escribe uno nuevo.');
  }
  const key=randomUUID();
  db.prepare('INSERT INTO venues(venue_id,name,zone) VALUES(?,?,?)').run(key,clean(c.name,100),zone);
  db.prepare('INSERT INTO venue_profiles VALUES(?,?,?,?)').run(key,club,alias,clean(c.address,200));
  registerId(db,c.manager,c);
  addRoom(key,c);
  db.prepare("INSERT INTO memberships VALUES(?,?,'Administrador',1)").run(key,c.manager);
  return key;
 }
 function update(key,c){
  if(c.action==='profile'){
   db.prepare('UPDATE venues SET name=? WHERE venue_id=?').run(clean(c.name,100),key);
   db.prepare('UPDATE venue_profiles SET address=? WHERE venue_id=?').run(clean(c.address,200),key);
  }else if(c.action==='room')addRoom(key,c);
  else{
   const room=id(c.roomId);
   const current=db.prepare('SELECT enabled FROM rooms WHERE venue_id=? AND room_id=?').get(key,room);
   check(current,'Sala no disponible.',404);
   if(c.action==='capacity'){
    db.prepare('UPDATE rooms SET capacity=? WHERE venue_id=? AND room_id=?').run(seats(c.capacity),key,room);
    return;
   }
   const active=Number(c.action==='enable');
   check(current.enabled!==active,'La sala ya tiene ese estado.',409);
   if(!active){
    check(db.prepare('SELECT 1 FROM rooms WHERE venue_id=? AND room_id<>? AND enabled=1').get(key,room),'Conserva una sala activa.',409);
    check(!db.prepare('SELECT 1 FROM screenings WHERE venue_id=? AND room_id=? AND cancelled=0').get(key,room),
     'La sala tiene funciones sin cancelar.',409);
   }
   db.prepare('UPDATE rooms SET enabled=? WHERE venue_id=? AND room_id=?').run(active,key,room);
  }
 }
 function change(actor,scope,c){
  return atomic(db,()=>{
   permit(actor,scope);
   const {action,requestId,revision}=c;
   check(Object.hasOwn(fields,action)&&(action==='create')===(scope===''),'Acción incorrecta.');
   check(Object.keys(c).every(k=>['action','revision','requestId',...fields[action]].includes(k)),'Campo inesperado.');
   check(Number.isSafeInteger(revision)&&revision>=0,'Revisión inválida.');
   const fingerprint=sha256(JSON.stringify([scope,Object.entries(c).filter(([k])=>k!=='idValue').sort(([a],[b])=>a.localeCompare(b))]));
   const prior=db.prepare('SELECT * FROM venue_log WHERE actor=? AND request_id=?').get(actor,id(requestId));
   if(prior){
    check(prior.fingerprint===fingerprint,'Solicitud reutilizada con otros datos.',409);
    return {key:prior.venue_id,revision:prior.revision};
   }
   check(head(scope)===revision,'La información cambió. Actualiza la vista antes de guardar.',409);
   const key=scope||create(c);
   if(scope)update(scope,c);
   db.prepare(`INSERT INTO venue_log(scope,revision,venue_id,actor,request_id,fingerprint,action)
    VALUES(?,?,?,?,?,?,?)`).run(scope,revision+1,key,actor,requestId,fingerprint,action);
   return {key,revision:revision+1};
  });
 }
 return {view,change};
}
