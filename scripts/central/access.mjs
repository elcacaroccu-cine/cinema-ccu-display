// Private rehearsal. Actors and the verified directory come from the server.
import {registerId} from './identification-store.mjs';
import {roles} from '../../dist/scripts/util.js';
import {atomic,check,enableKeys,id,localRole} from './store.mjs';

const admin='Administrador';
export function accessStore(db,{principals,coordinators=[]}){
 enableKeys(db);
 check(db.prepare('SELECT version FROM central_meta').get()?.version===1,'Esquema incompatible.');
 const directory=new Set(principals.map(id)),network=new Set(coordinators.map(id));
 check([...network].every(name=>directory.has(name)),'Coordinación desconocida.');
 db.exec(`CREATE TABLE IF NOT EXISTS access_log (
  venue_id TEXT NOT NULL REFERENCES venues, revision INTEGER NOT NULL CHECK(revision>0),
  actor TEXT NOT NULL, request_id TEXT NOT NULL, target TEXT NOT NULL, action TEXT NOT NULL,
  previous_role TEXT, previous_active INTEGER, role TEXT, active INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(venue_id,revision), UNIQUE(venue_id,actor,request_id)
 ) STRICT`);
 const head=venue=>db.prepare('SELECT coalesce(max(revision),0) n FROM access_log WHERE venue_id=?').get(venue).n;
 function authority(venue,actor){
  check(directory.has(id(actor)),'Acceso denegado.',403);
  const local=localRole(db,venue,actor)===admin;
  check(local||network.has(actor),'Se requiere administración de la sede.',403);
  check(db.prepare('SELECT 1 FROM venues WHERE venue_id=?').get(venue),'Sede desconocida.',404);
  return local;
 }
 function places(actor){
  check(directory.has(id(actor)),'Acceso denegado.',403);
  const rows=db.prepare(`SELECT v.venue_id venueId,v.name,m.role
   FROM venues v LEFT JOIN memberships m ON m.venue_id=v.venue_id AND m.principal=? AND m.active=1
   WHERE m.role IS NOT NULL OR ?=1 ORDER BY v.name`).all(actor,Number(network.has(actor)));
  return rows.map(r=>({...r,manage:r.role===admin||network.has(actor)}));
 }
 function list(venue,actor){
  return atomic(db,()=>{
   const local=authority(venue,actor);
   const state={venue,revision:head(venue),local};
   if(!local)return state;
   const members=db.prepare('SELECT principal,role,active FROM memberships WHERE venue_id=? ORDER BY principal').all(venue);
   const log=db.prepare(`SELECT revision,actor,target,action,previous_role,previous_active,role,active,created_at
    FROM access_log WHERE venue_id=? ORDER BY revision DESC LIMIT 50`).all(venue);
   return {...state,members,log};
  },false);
 }
 function change(venue,actor,command){
  return atomic(db,()=>{
   const local=authority(venue,actor);
   check(command&&typeof command==='object'&&Object.keys(command).every(k=>
    ['target','role','action','revision','requestId',...(command.action==='add'?['idKind','idValue']:[])].includes(k)),'Datos inesperados.');
   const {target,role=null,action,revision,requestId}=command;
   check(['add','role','suspend','enable','remove'].includes(action),'Acción inválida.');
   const assigns=action==='add'||action==='role';
   check(assigns?roles.includes(role):role===null,'Rol inválido.');
   check(Number.isSafeInteger(revision)&&revision>=0,'Falta la revisión.');
   check(id(target)!==actor,'Otra persona debe modificar tu acceso.',403);
   const prior=db.prepare('SELECT revision,target,action,role FROM access_log WHERE venue_id=? AND actor=? AND request_id=?')
    .get(venue,actor,id(requestId));
   if(prior){
    check(prior.target===target&&prior.action===action&&prior.revision===revision+1&&(!assigns||prior.role===role),
     'La solicitud ya se utilizó con otros datos.',409);
    return {venue,revision:prior.revision};
   }
   check(head(venue)===revision,'Los permisos cambiaron. Revisa la lista antes de guardar.',409);
   const old=db.prepare('SELECT role,active FROM memberships WHERE venue_id=? AND principal=?').get(venue,target);
   if(!local)check((action==='add'&&role===admin&&!old)||(action==='remove'&&old?.role===admin),
    'Coordinación solo puede designar o retirar responsables.',403);
   if(action==='add'||action==='enable'||action==='role')check(directory.has(target),'La identidad no figura en el directorio de prueba.');
   if(action==='add'){
    check(!old,'Ya existe un acceso para esta identidad.',409);
    registerId(db,target,command);
    db.prepare('INSERT INTO memberships (venue_id,principal,role,active) VALUES(?,?,?,1)').run(venue,target,role);
   }else{
    check(old,'Acceso inexistente.',404);
    if(action==='remove')db.prepare('DELETE FROM memberships WHERE venue_id=? AND principal=?').run(venue,target);
    else{
     const active=action==='role'?old.active:Number(action==='enable');
     check(old.role!==(role??old.role)||active!==old.active,'El acceso ya tiene ese estado.',409);
     db.prepare('UPDATE memberships SET role=?,active=? WHERE venue_id=? AND principal=?').run(role??old.role,active,venue,target);
    }
   }
   const managers=db.prepare("SELECT principal FROM memberships WHERE venue_id=? AND role='Administrador' AND active=1").all(venue);
   check(managers.some(m=>directory.has(m.principal)),'La sede necesita al menos un administrador activo.',409);
   const next=db.prepare('SELECT role,active FROM memberships WHERE venue_id=? AND principal=?').get(venue,target);
   db.prepare(`INSERT INTO access_log(venue_id,revision,actor,request_id,target,action,previous_role,previous_active,role,active)
    VALUES(?,?,?,?,?,?,?,?,?,?)`).run(venue,revision+1,actor,requestId,target,action,old?.role??null,old?.active??null,next?.role??null,next?.active??null);
   return {venue,revision:revision+1};
  });
 }
 function canReadPage(venue,actor){
  return directory.has(actor)&&(network.has(actor)||Boolean(localRole(db,venue,actor)));
 }
 return {places,list,change,canReadPage};
}
