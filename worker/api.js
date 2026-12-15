import {uploadImage,readImage,checkImages,validateBranding} from './branding.js';
import {imageKey,pueblaDay} from '../dist/app/branding.js';
import {eventYoutubeId} from '../dist/scripts/event-youtube.js';
import {imageTypes,InputError,MAX_BODY,plain,pick,recordFields,validate,validateRecord,imageValue,mediaSignature,boundedBytes,publicCatalog} from './security.js';
export {validate} from './security.js';
const defaultPresentation={bannerEnabled:true,bannerImage:'https://cinema-ccu-display.diosdelcine.chatgpt.site/assets/ciclo-cuerpos.png',bannerAlt:'Cuerpos políticamente revolucionarios · 9 al 15 de noviembre de 2026',qrEnabled:true,qrImage:'https://cinema-ccu-display.diosdelcine.chatgpt.site/assets/facebook-qr.png',qrUrl:'https://www.facebook.com/salasdecinedearte/',qrLabel:'Síguenos en Facebook'};
export function validatePresentation(p){
 if(!plain(p))throw new InputError('Presentación inválida.');
 for(const k of ['bannerImage','qrImage']){if(typeof p[k]!=='string')throw new InputError('Imagen inválida.');imageValue(p[k])}
 for(const k of ['bannerEnabled','qrEnabled'])if(typeof p[k]!=='boolean')throw new InputError('Visibilidad inválida.');
 if(typeof p.bannerAlt!=='string'||p.bannerAlt.length>200||typeof p.qrLabel!=='string'||p.qrLabel.length>100)throw new InputError('Texto demasiado largo.');
 if(typeof p.qrUrl!=='string'||p.qrUrl.length>2048)throw new InputError('Enlace inválido.');
 if(p.qrUrl){try{const u=new URL(p.qrUrl);if(u.protocol!=='https:'||u.username||u.password)throw Error()}catch{throw new InputError('El enlace debe comenzar con https://');}}
 return pick(p,Object.keys(defaultPresentation));
}
const roles=['Administrador','Programación','Dulcería','Consulta'];
const tables=Object.keys(recordFields);
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export function can(role,table){return role==='Administrador'||role==='Programación'&&['movies','upcoming'].includes(table)||role==='Dulcería'&&table==='candy'}
// Only the provider can authenticate these headers. A matching origin is
// necessary, never a replacement for the provider's identity checks.
const siteOrigin='https://cinema-ccu-display.diosdelcine.chatgpt.site';
function memberEmail(value){
 if(typeof value!=='string')return '';
 const email=value.trim().toLowerCase();
 return email.length<=254&&/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)?email:'';
}
export async function identity(req,env,trustedOrigin=siteOrigin){
 const origin=req.headers.get('Origin'),source=req.headers.get('Sec-Fetch-Site');
 if(new URL(req.url).origin!==trustedOrigin||origin!==null&&origin!==trustedOrigin||
    source!==null&&!['same-origin','none'].includes(source))return null;
 const id=req.headers.get('oai-authenticated-user-id')?.trim();
 const email=memberEmail(req.headers.get('oai-authenticated-user-email'));
 if(!id||id.length>512||id.includes(',')||!email)return null;
 if(email===memberEmail(env.OWNER_EMAIL))return {id:email,name:email,role:'Administrador',active:true,owner:true};
 const m=await env.DB.prepare('SELECT email,role,active FROM members WHERE email=?').bind(email).first();
 return m?.active===1&&roles.includes(m.role)?{id:email,name:email,role:m.role,active:true}:null;
}
function adminView(db,role){
 if(role==='Administrador')return {...db,presentation:db.presentation||defaultPresentation};
 // Keep the arrays expected by the panel even when a section is unavailable.
 const result=Object.fromEntries(tables.map(t=>[t,role==='Consulta'||can(role,t)?db[t]:[]]));
 if(role==='Programación')result.presentation=db.presentation||defaultPresentation;
 return result;
}
async function changeMember(env,user,b){
 const email=memberEmail(b.name??b.id);
 if(!email||email===memberEmail(env.OWNER_EMAIL))throw new InputError('Indica un correo válido distinto de la cuenta propietaria.');
 if(b.id!==undefined&&memberEmail(b.id)!==email)throw new InputError('Para cambiar un correo, elimina el acceso anterior y agrega el nuevo.');
 if(!b.remove&&(!roles.includes(b.role)||typeof b.active!=='boolean'))throw new InputError('Rol o estado inválido.');
 const create=!b.remove&&b.id===undefined;
 const change=b.remove?env.DB.prepare('DELETE FROM members WHERE email=?').bind(email)
  :create?env.DB.prepare('INSERT INTO members(email,role,active) VALUES(?,?,?) ON CONFLICT(email) DO NOTHING').bind(email,b.role,b.active?1:0)
  :env.DB.prepare('UPDATE members SET role=?,active=? WHERE email=?').bind(b.role,b.active?1:0,email);
 const action=b.remove?'Retirar acceso':'Acceso: '+b.role+' · '+(b.active?'activo':'inactivo');
 // Both statements evaluate the same condition inside one atomic batch.
 const log=env.DB.prepare('INSERT INTO audit_log(actor,action,target) SELECT ?,?,? WHERE '+
  (create?'NOT EXISTS':'EXISTS')+' (SELECT 1 FROM members WHERE email=?)').bind(user.id,action,email,email);
 const [,result]=await env.DB.batch([log,change]);
 if(!result.meta.changes)throw new InputError(create?'El correo ya existe. Actualiza la lista y usa Editar.':'El acceso ya no existe. Actualiza la lista.',409);
 return json({ok:true});
}
async function catalog(env,seed,since){
 // One consistent read. Keep the payload inside SQLite on an exact match.
 const row=since
  ?await env.DB.prepare('SELECT revision, CASE WHEN revision=? THEN NULL ELSE payload END AS payload FROM catalog WHERE id=1').bind(since).first()
  :await env.DB.prepare('SELECT payload,revision FROM catalog WHERE id=1').first();
 if(since&&row?.revision===since)return null;
 return {row,db:row?JSON.parse(row.payload):structuredClone(seed),revision:row?.revision||0};
}
const eventTypes=[...imageTypes,'video/mp4','video/webm'];
const eventKey=value=>typeof value==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value);
async function checkedEvent(b,env){
 if(!plain(b)||typeof b.active!=='boolean')throw new InputError('Estado de evento inválido.');
 if(!b.active)return {active:false};
 if(typeof b.title!=='string'||b.title.length>120)throw new InputError('Título de evento inválido.');
 if(b.source==='youtube'){
  const id=eventYoutubeId(b.youtubeUrl);if(!id)throw new InputError('Pega un enlace válido a un video de YouTube.');
  return {active:true,source:'youtube',youtubeId:id,youtubeUrl:'https://www.youtube.com/watch?v='+id,title:b.title};
 }
 if(!eventKey(b.key))throw new InputError('Primero sube un archivo.');
 const media=await env.BUCKET.head('events/'+b.key);if(!eventTypes.includes(media?.httpMetadata?.contentType))throw new InputError('El archivo del evento ya no está disponible.');
 return {active:true,key:b.key,type:media.httpMetadata.contentType,title:b.title};
}
const jsonLimits=new Map([
   ['/api/members',4096],['/api/event',16384],['/api/branding',128*1024],
   ['/api/record',MAX_BODY],['/api/presentation',MAX_BODY],['/api/restore',MAX_BODY]
  ]);
export async function api(req,env,seed,trustedOrigin=siteOrigin){
 const url=new URL(req.url),path=url.pathname;
 try{
  if(path==='/api/state'&&req.method==='GET'){
   const values=url.searchParams.getAll('since');
   const since=values.length===1&&/^[1-9][0-9]{0,15}$/.test(values[0])?Number(values[0]):0;
   const day=url.searchParams.get('day');
   const state=await catalog(env,seed,Number.isSafeInteger(since)&&(day===null||day===pueblaDay())?since:0);
   if(!state)return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
   return json({data:publicCatalog(state.db,defaultPresentation),revision:state.revision});
  }
  const user=await identity(req,env,trustedOrigin);
  if(path.startsWith('/api/images/')&&['GET','HEAD'].includes(req.method)){
   if(!imageKey(path))return json({error:'Imagen no encontrada.'},404);
   return await readImage(req,env,path,user);
  }
  if(path.startsWith('/api/event-media/')&&['GET','HEAD'].includes(req.method)){
   const key=path.slice('/api/event-media/'.length);
   const missing=()=>json({error:'Archivo no encontrado.'},404);
   if(!eventKey(key))return missing();
   // Read only the event selection, never the full movie catalog for a byte range.
   const selection=await env.DB.prepare("SELECT json_extract(payload,'$.specialEvent') AS event FROM catalog WHERE id=1").first();
   const event=selection?(selection.event?JSON.parse(selection.event):null):seed.specialEvent;
   const published=event?.active===true&&event.source!=='youtube'&&event.key===key;
   if(!published&&user?.role!=='Administrador')return missing();
   const object=req.method==='HEAD'?await env.BUCKET.head('events/'+key):await env.BUCKET.get('events/'+key,{range:req.headers});
   if(!eventTypes.includes(object?.httpMetadata?.contentType))return missing();
   const headers=new Headers({'Content-Type':object.httpMetadata.contentType,'Cache-Control':'no-store','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'});
   if(published)headers.set('Access-Control-Allow-Origin','*');
   else headers.set('Cross-Origin-Resource-Policy','same-origin');
   const range=object.range;let status=200;
   if(range){const offset=range.offset??Math.max(0,object.size-range.suffix),length=range.length??object.size-offset;headers.set('Content-Range',`bytes ${offset}-${offset+length-1}/${object.size}`);headers.set('Content-Length',String(length));status=206}else headers.set('Content-Length',String(object.size));
   return new Response(req.method==='HEAD'?null:object.body,{status,headers});
  }
  if(path==='/api/me'&&req.method==='GET'){
   const members=user?.role==='Administrador'?(await env.DB.prepare('SELECT email,role,active FROM members').all()).results.map(m=>({id:m.email,name:m.email,role:m.role,active:!!m.active})):[];
   return json({user,members});
  }
  if(!user)return json({error:'Inicia sesión con una cuenta autorizada.'},403);
  if(path==='/api/admin-state'&&req.method==='GET'){
   const {db,revision}=await catalog(env,seed);
   return json({data:adminView(db,user.role),revision});
  }
  if(path==='/api/history'&&req.method==='GET'){
   if(user.role!=='Administrador')return json({error:'Solo administradores.'},403);
   const versions=(await env.DB.prepare('SELECT revision,archived_at,actor,action FROM catalog_history ORDER BY revision DESC LIMIT 100').all()).results;
   const audit=(await env.DB.prepare('SELECT id,created_at,actor,action,target FROM audit_log ORDER BY id DESC LIMIT 1000').all()).results;
   return json({versions,audit});
  }
  if(req.method!=='POST')return json({error:'Método no permitido.'},405);
  if(req.headers.get('Origin')!==url.origin)return json({error:'Origen no autorizado.'},403);
  if(path.startsWith('/api/image-upload/')){
   const ref=await uploadImage(req,env,path.slice('/api/image-upload/'.length),user.role);
   return json({ref});
  }
  if(path==='/api/event-upload'){
   if(user.role!=='Administrador')return json({error:'Solo administradores.'},403);
   const type=req.headers.get('Content-Type');
   if(!eventTypes.includes(type))return json({error:'Usa JPG, PNG, WebP, MP4 o WebM.'},415);
   const bytes=await boundedBytes(req,50*1024*1024);
   if(!mediaSignature(bytes,type))throw new InputError('El contenido del archivo no corresponde con su formato.',415);
   const key=crypto.randomUUID();await env.BUCKET.put('events/'+key,bytes,{httpMetadata:{contentType:type}});
   return json({key,type});
  }
  if(!jsonLimits.has(path))return json({error:'Ruta no encontrada.'},404);
  const allowed=path==='/api/record'?tables.some(t=>can(user.role,t)):
   path==='/api/presentation'?['Administrador','Programación'].includes(user.role):user.role==='Administrador';
  if(!allowed)return json({error:'No tienes permiso para esta sección.'},403);
  if(!/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(req.headers.get('Content-Type')||''))return json({error:'Formato no permitido.'},415);
  let b;try{b=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await boundedBytes(req,jsonLimits.get(path))))}catch(e){if(e instanceof InputError)throw e;throw new InputError('JSON inválido.')}
  if(!plain(b)||b.remove!==undefined&&typeof b.remove!=='boolean')throw new InputError('Solicitud inválida.');
  if(path==='/api/members')return await changeMember(env,user,b);
  if(path==='/api/record'&&(!tables.includes(b.table)||!can(user.role,b.table)))return json({error:'No tienes permiso para esta sección.'},403);
  const {row:old,db:previous,revision}=await catalog(env,seed);
  if(!Number.isSafeInteger(b.revision)||b.revision!==revision)return json({error:'Otra persona actualizó la cartelera. Vuelve a abrir Administrar antes de guardar.'},409);
  let db=structuredClone(previous),action;
  if(path==='/api/restore'){
   let restored;
   if(Number.isSafeInteger(b.version)){
    const snapshot=await env.DB.prepare('SELECT payload FROM catalog_history WHERE revision=?').bind(b.version).first();
    if(!snapshot)throw new InputError('La versión solicitada ya no está en el historial.',404);
    restored=JSON.parse(snapshot.payload);
   }else restored=b.data;
   validate(restored);
   db=Object.fromEntries(tables.map(t=>[t,restored[t]]));
   if(restored.branding!==undefined)db.branding=validateBranding(restored.branding);
   for(const item of db.candy)if(item.poster?.startsWith('/api/images/')&&!imageKey(item.poster,'candy'))throw new InputError('Referencia de dulcería no válida.');
   await checkImages(env,db);
   db.presentation=validatePresentation(restored.presentation||previous.presentation||defaultPresentation);
   db.specialEvent=await checkedEvent(restored.specialEvent||{active:false},env);
   action=Number.isSafeInteger(b.version)?'Restaurar versión '+b.version:'Importar respaldo JSON';
  }else if(path==='/api/event'){
   if(b.active===false)db.specialEvent={...(db.specialEvent||{}),active:false};
   else db.specialEvent=await checkedEvent({...b,title:b.title||'Evento especial'},env);
   action=b.active?'Iniciar evento: '+db.specialEvent.title:'Finalizar evento';
  }else if(path==='/api/branding'){
   db.branding=validateBranding(b.branding);
   await checkImages(env,{branding:db.branding});
   action='Actualizar fondos, redes y patrocinadores';
  }else if(path==='/api/presentation'){
   db.presentation=validatePresentation(b.presentation);action='Actualizar cabecera y QR';
  }else{
   if(!plain(b.row))throw new InputError('Ficha inválida.');
   const list=db[b.table],i=list.findIndex(r=>r.id===b.row.id);
   if(b.row.id&&i<0)throw new InputError('La ficha ya no existe.');
   if(b.remove){if(i<0)throw new InputError('Ficha inexistente.');action='Eliminar '+b.table+': '+String(list[i].title).slice(0,200);list.splice(i,1)}
   else{if(i<0&&list.length>=1500)throw new InputError('Máximo 1500 fichas por sección.');const record={...b.row,id:b.row.id||crypto.randomUUID()};validateRecord(b.table,record);
    if(b.table==='candy'&&record.poster&&record.poster!==list[i]?.poster){
     if(record.poster.startsWith('/api/images/')){
      if(!imageKey(record.poster,'candy'))throw new InputError('Imagen de producto inválida.');
      await checkImages(env,{candy:[record]});
     }else if(!/^https:\/\//i.test(record.poster)&&!/^\/?assets\//.test(record.poster))throw new InputError('Usa una URL HTTPS o sube la imagen de producto.');
    }
    if(i>=0)list[i]=record;else list.push(record);action=(i>=0?'Editar ':'Agregar ')+b.table+': '+record.title.slice(0,200)}
  }
  // Validate the changed record above; legacy records are not rewritten by unrelated edits.
  const payload=JSON.stringify(db);if(new TextEncoder().encode(payload).length>MAX_BODY)throw new InputError('El catálogo supera el límite permitido.',413);
  let result;
  if(old)result=await env.DB.prepare('UPDATE catalog SET payload=?,revision=revision+1,updated_by=?,change_action=? WHERE id=1 AND revision=?').bind(payload,user.id,action,revision).run();
  else{
   // Seed and first update form one transaction. The trigger archives the initial state.
   const results=await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO catalog(id,payload,revision) VALUES(1,?,0)').bind(JSON.stringify(previous)),
    env.DB.prepare('UPDATE catalog SET payload=?,revision=revision+1,updated_by=?,change_action=? WHERE id=1 AND revision=0').bind(payload,user.id,action)
   ]);result=results[1];
  }
  // D1 counts trigger writes too; a successful update can change several rows.
  // The revision predicate still guarantees zero changes when another writer wins.
  if(!(result.meta.changes>0))return json({error:'Otra persona guardó primero. Actualiza antes de volver a guardar.'},409);
  return json({ok:true,revision:revision+1});
 }catch(e){if(e instanceof InputError)return json({error:e.message},e.status);console.error('CCU API error',e.name);return json({error:'No se pudo completar la operación. Intenta de nuevo.'},500)}
}
