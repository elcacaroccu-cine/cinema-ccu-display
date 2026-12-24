// Local, server-rendered rehearsal only. Nothing in dist/ serves this application.
import {idFields} from './identification.js';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {esc,roles} from '../../dist/scripts/util.js';
import {InputError} from '../../worker/security.js';
import {serveLocal} from '../ops/local-access.mjs';
import {accessStore} from './access.mjs';
import {populate,scenario} from './rehearse.mjs';
import {venueStore} from './venues.mjs';
import {venuePanel} from './venues-view.mjs';
import {venuePages,pageLinks} from './pages.mjs';
import {distributionStore} from './distribution.mjs';
import {distributionPanel} from './distribution-view.mjs';
import {rightsStore,seedExampleRights} from './rights.mjs';
import {rightsPanel} from './rights-view.mjs';
import {cultureStore} from './culture.mjs';
import {culturePanel} from './culture-view.mjs';
import {networkApp} from './network.mjs';
import {check} from './store.mjs';

export const directory={
 principals:[...new Set(scenario().seed.venues.flatMap(v=>v.members.map(m=>m.principal))),'coordinacion','apoyo','visitante'],
 coordinators:['coordinacion']
};
const names={add:'Alta',role:'Cambio de rol',enable:'Reactivación',suspend:'Suspensión',remove:'Baja'};
const idClient=readFileSync(new URL('./identification-client.js',import.meta.url),'utf8');
const css=readFileSync(new URL('./users.css',import.meta.url),'utf8');
const html=(body,status=200)=>new Response(`<!doctype html><html lang="es"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>Gestión de sedes y usuarios · Cinema CCU</title><link rel="stylesheet" href="/users.css"><script defer src="/identification.js"></script></head>
 <body><header><strong>Cinema CCU</strong><span>Ensayo local · Datos ficticios</span></header><main>${body}</main></body></html>`,
 {status,headers:{'content-type':'text/html; charset=utf-8'}});
const targetInput='<label>Identificador de prueba<input required name="target" maxlength="150" pattern="[A-Za-z0-9_\\-]+" autocomplete="off" placeholder="Ej. apoyo"></label>';
const selectRole=selected=>`<label>Rol<select name="role">${roles.map(role=>`<option${role===selected?' selected':''}>${esc(role)}</option>`).join('')}</select></label>`;
function forms(path,view){
 return (label,inner)=>`<form method="post" action="${path}" aria-label="${esc(label)}">
  <input type="hidden" name="revision" value="${view.revision}">
  <input type="hidden" name="requestId" value="${randomUUID()}">${inner}</form>`;
}
function panel(view,actor,form){
 const remove='<label class="confirm"><input required type="checkbox" name="confirm" value="yes"> Confirmo la baja en esta sede</label><button class="danger" name="action" value="remove">Retirar acceso</button>';
 if(!view.local)return `<h2>Responsables de sede</h2><p>Indica la identidad de prueba. Coordinación no puede consultar el padrón local.</p>
  ${form('Designar responsable',targetInput+idFields(true)+'<input type="hidden" name="role" value="Administrador"><button name="action" value="add">Designar responsable</button>')}
  ${form('Retirar responsable',targetInput+remove)}`;
 const rows=view.members.map(m=>{
  const who=esc(m.principal),target=`<input type="hidden" name="target" value="${who}">`;
  return `<article><h3>${who} ${actor===m.principal?'· Tú':''}</h3><p>${esc(m.role)} · ${m.active?'Activo':'Suspendido'}</p>
   ${actor===m.principal?'<small>Otra persona autorizada debe modificar tu acceso.</small>':
    form('Rol de '+who,target+selectRole(m.role)+'<button name="action" value="role">Guardar rol</button>')+
    form('Estado de '+who,target+`<button class="secondary" name="action" value="${m.active?'suspend':'enable'}">${m.active?'Suspender':'Reactivar'}</button>`)+
    '<details><summary>Retirar acceso</summary>'+form('Baja de '+who,target+remove)+'</details>'}</article>`;
 }).join('');
 return `<h2>Dar acceso</h2><p>Usa <b>apoyo</b> o <b>visitante</b> para practicar. Elige el permiso mínimo necesario.</p>
  ${form('Alta de acceso',targetInput+idFields(true)+selectRole('Consulta')+'<button name="action" value="add">Dar acceso</button>')}
  <h2>Equipo de la sede</h2><div class="team">${rows}</div>
  <h2>Actividad reciente</h2><ol>${view.log.map(e=>`<li>${esc(e.created_at)} UTC · ${esc(e.actor)} · ${names[e.action]} de ${esc(e.target)} ${e.role?'· '+esc(e.role):''}</li>`).join('')||'<li>Sin cambios registrados.</li>'}</ol>`;
}

export async function startUsers({now}={}){
 const db=new DatabaseSync(':memory:');
 try{
  const program=populate(db,null);
  const access=accessStore(db,directory);
  const settings=venueStore(db,directory);
  const distribution=distributionStore(db,directory);
  const rights=rightsStore(db,distribution,program,{now});
  seedExampleRights(db);
  const pages=venuePages(db,program,access,{now});
  const culture=cultureStore(db,distribution,{now});
  const consultation=networkApp(db,program,{now,culture,published:['demo-a','demo-b']});
  const profile=db.prepare('SELECT alias FROM venue_profiles WHERE venue_id=?');
  const receipts=new Map();
  const server=await serveLocal(directory.principals,async(actor,req)=>{
   const url=new URL(req.url),path=url.pathname;
   if(path==='/identification.js'&&req.method==='GET')return new Response(idClient,{headers:{'content-type':'text/javascript'}});
   if(path==='/users.css'&&req.method==='GET')return new Response(css,{headers:{'content-type':'text/css'}});
   try{
    if(path.startsWith('/red/'))return consultation.handle(req);
    if(path.startsWith('/cartelera/'))return pages.handle(actor,req);
    const venues=access.places(actor);
    const coordinator=directory.coordinators.includes(actor);
    const route=/^\/(distribucion|derechos)(?:\/([a-zA-Z0-9_-]+))?$/.exec(path);
    const isRights=route?.[1]==='derechos';
    const section=path==='/cultura'?culture:route&&(isRights?rights:distribution);
    const network=path==='/sedes'&&coordinator;
    const site=venues.find(v=>path==='/sedes/'+v.venueId&&v.manage);
    const editing=network||Boolean(site),scope=route?.[2]??site?.venueId??'';
    const venue=venues.find(v=>path==='/sede/'+v.venueId&&v.manage);
    check(section||editing||venue||path==='/'&&req.method==='GET','Esta sede no está disponible para tu cuenta.',403);
    if(req.method==='POST'){
     const form=await req.formData();
     const command=Object.fromEntries(form);
     for(const key of new Set(form.keys())){
      if(section===distribution&&command.action==='send'&&['films','venues'].includes(key)){
       command[key]=form.getAll(key).filter(v=>key!=='films'||v!=='');
      }else check(form.getAll(key).length===1,'Campo repetido.');
     }
     if(isRights&&command.action==='issue'&&command.unlimited==='yes'){
      check(command.quota==='','Elige un límite o marca sin límite, no ambos.');
      command.quota='unlimited';
      delete command.unlimited;
     }
     if(!section&&!editing&&command.action==='remove'){
      check(command.confirm==='yes','Confirma la baja antes de continuar.');
      delete command.confirm;
     }
     check(/^(0|[1-9][0-9]*)$/.test(command.revision),'Revisión no válida.');
     command.revision=Number(command.revision);
     const saved=section?section.change(actor,scope,command):editing?settings.change(actor,scope,command):access.change(venue.venueId,actor,command);
     const receipt=randomUUID();
     receipts.set(actor,{path,receipt,revision:saved.revision});
     return new Response(null,{status:303,headers:{Location:path+'?guardado='+receipt}});
    }
    const links=venues.map(v=>{
     const venueLink=v.manage?`<a href="/sede/${v.venueId}" ${v===venue?'aria-current="page"':''}>${esc(v.name)}</a>`:
      `${esc(v.name)} · ${esc(v.role)} ${pageLinks({...v,...profile.get(v.venueId)})}`;
     const inbox=['Administrador','Programación'].includes(v.role)?
      ` <a href="/distribucion/${v.venueId}" aria-label="Propuestas de ${esc(v.name)}">Propuestas</a> <a href="/derechos/${v.venueId}" aria-label="Derechos de ${esc(v.name)}">Derechos</a>`:'';
     return `<span>${venueLink}${inbox}</span>`;
    }).join('');
    const view=section?section.view(actor,scope):editing?settings.view(actor,scope):venue?access.list(venue.venueId,actor):null;
    const last=receipts.get(actor);
    const confirmed=last&&last.path===path&&last.receipt===url.searchParams.get('guardado')&&view?.revision===last.revision;
    if(confirmed)receipts.delete(actor);
    const intro=`<p>Sesión de prueba · ${esc(actor)}</p>`;
    if(section)return html(intro+(confirmed?'<p role="status">Cambio registrado en el ensayo.</p>':'')+
     (section===culture?culturePanel:isRights?rightsPanel:distributionPanel)(view,forms(path,view)));
    if(editing)return html(intro+(confirmed?'<p role="status">Cambios guardados en el ensayo.</p>':'')+
     venuePanel(view,forms(path,view),coordinator));
    return html(intro+`<h1>Usuarios por sede</h1>
     ${coordinator?'<a href="/sedes">Cineclubes y sedes</a> <a href="/distribucion">Distribución cinematográfica</a> <a href="/derechos">Derechos de exhibición</a> <a href="/cultura">Cultura cinematográfica</a>':''}
     <nav aria-label="Sedes">${links||'Sin sedes asignadas.'}</nav>
     <a href="/red/">Consultar la red de cineclubes</a>
     ${view?`<h2>${esc(venue.name)}</h2>${confirmed?'<p role="status">Cambio guardado en esta sede de prueba.</p>':''}<a href="/sedes/${venue.venueId}">Datos de la sede y salas</a>${panel(view,actor,forms(path,view))}`:
      '<p>Solo quienes administran una sede pueden gestionar sus accesos.</p>'}`);
   }catch(error){
    if(!(error instanceof InputError))throw error;
    if(path.startsWith('/red/')||path.startsWith('/cartelera/'))return new Response('Cartelera no disponible.',{status:error.status,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    return html(`<h1>Cambio no disponible</h1><p role="alert">${esc(error.message)}</p><a href="/">Volver a mis sedes</a>`,error.status);
   }
  },{forms:true});
  return {...server,close:async()=>{try{await server.close()}finally{db.close()}}};
 }catch(error){db.close();throw error}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(!process.stdout.isTTY)throw Error('Ejecuta la prueba en una terminal privada e interactiva.');
 const server=await startUsers();
 console.log('Ensayo local y temporal · '+server.url+' · Ctrl+C para cerrar');
 console.table(server.accounts.map(({name,password})=>({usuario:name,claveTemporal:password})));
 process.once('SIGINT',async()=>{await server.close()});
}
