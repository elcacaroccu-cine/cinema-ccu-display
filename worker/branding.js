import {InputError,calendarDate,plain,mediaSignature,boundedBytes} from './security.js';
import {themes,placements,maxLinks,httpsLink,imageKey,imageKeys,maxImageBytes,currentBranding} from '../dist/app/branding.js';

function requireBrand(valid,message){
 if(!valid)throw new InputError(message);
}
function shape(value,fields){
 requireBrand(plain(value)&&Object.keys(value).every(k=>fields.includes(k)),'Configuración de imagen o enlaces inválida.');
}
function checkPeriod({start,end}){
 requireBrand((!start||calendarDate(start))&&(!end||calendarDate(end))&&(!start||!end||start<=end)&&
  [start,end].every(v=>v===undefined||typeof v==='string'),'Revisa las fechas de vigencia.');
}
export function validateBranding(value){
 shape(value,['background','socials','sponsors']);
 const bg=value.background;
 shape(bg,['theme','image','start','end']);
 checkPeriod(bg);
 requireBrand(typeof bg.theme==='string'&&Object.hasOwn(themes,bg.theme),'Fondo desconocido.');
 if(bg.theme==='custom'||bg.image!==undefined&&bg.image!=='')requireBrand(imageKey(bg.image,'background'),'Selecciona una imagen de fondo.');
 const ids=new Set();
 for(const type of ['socials','sponsors']){
  const entries=value[type];
  requireBrand(Array.isArray(entries)&&entries.length<=maxLinks,'Se admiten hasta '+maxLinks+' elementos por lista.');
  for(const row of entries){
   const fields=['id','name','url','visible','order'];
   if(type==='sponsors')fields.push('placement','logo','start','end');
   shape(row,fields);
   requireBrand(typeof row.id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(row.id)&&!ids.has(row.id),'Identificador incorrecto o repetido.');
   ids.add(row.id);
   requireBrand(typeof row.name==='string'&&row.name.trim()&&row.name.length<=60,'Escribe un nombre de hasta 60 caracteres.');
   requireBrand(typeof row.url==='string'&&httpsLink(row.url),'Usa enlaces HTTPS sin credenciales.');
   requireBrand(typeof row.visible==='boolean'&&Number.isInteger(row.order)&&row.order>=0&&row.order<=999,'Revisa visibilidad y orden.');
   if(type==='sponsors'){
    checkPeriod(row);
    requireBrand(typeof row.placement==='string'&&Object.hasOwn(placements,row.placement),'Ubicación inválida.');
    requireBrand(imageKey(row.logo,'logo'),'Carga el logo del patrocinador.');
   }
  }
 }
 return value;
}
export async function checkImages(env,db){
 for(const key of imageKeys(db)){
  if(!await env.BUCKET.head(key))throw new InputError('Falta una imagen del catálogo. Revisa el respaldo de medios.');
 }
}
export async function uploadImage(req,env,kind,role){
 requireBrand(['candy','background','logo'].includes(kind),'Tipo de imagen desconocido.');
 if(role!=='Administrador'&&!(role==='Dulcería'&&kind==='candy'))throw new InputError('Sin permiso para subir esta imagen.',403);
 const type=req.headers.get('Content-Type');
 const bytes=await boundedBytes(req,maxImageBytes);
 if(!['image/jpeg','image/png','image/webp'].includes(type)||!mediaSignature(bytes,type))throw new InputError('Formato o firma de imagen inválidos.',415);
 const path='/api/images/'+kind+'/'+crypto.randomUUID();
 await env.BUCKET.put(imageKey(path),bytes,{httpMetadata:{contentType:type}});
 return path;
}
export async function readImage(req,env,path,user){
 const key=imageKey(path);
 const missing=()=>new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
 if(!key)return missing();
 // Do not send the film catalog to the Worker for each image request.
 const product=!!imageKey(path,'candy');
 const editable=user?.role==='Administrador'||(user?.role==='Dulcería'&&product);
 if(product){
  const linked=await env.DB.prepare(
   "SELECT 1 AS linked FROM catalog, json_each(catalog.payload,'$.candy') AS item "+
   "WHERE catalog.id=1 AND json_extract(item.value,'$.poster')=? "+
   "AND (?=1 OR COALESCE(json_extract(item.value,'$.active'),1)<>0) LIMIT 1"
  ).bind(path,editable?1:0).first();
  if(!linked)return missing();
 }else{
  const row=await env.DB.prepare("SELECT json_extract(payload,'$.branding') AS config FROM catalog WHERE id=1").first();
  if(!row?.config)return missing();
  const config=JSON.parse(row.config);
  if(!imageKeys({branding:editable?config:currentBranding(config)}).has(key))return missing();
 }
 const object=await env.BUCKET[req.method==='HEAD'?'head':'get'](key);
 if(!object||!['image/jpeg','image/png','image/webp'].includes(object.httpMetadata?.contentType))return missing();
 return new Response(req.method==='HEAD'?null:object.body,{headers:{
  'Content-Type':object.httpMetadata.contentType,'Content-Length':String(object.size),
  'Cache-Control':editable?'private, no-store':'private, max-age=60','X-Content-Type-Options':'nosniff'
 }});
}
