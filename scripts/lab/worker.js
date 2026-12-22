function sendLab(body,type='text/html',status=200){
 return new Response(body,{status,headers:{
  'Content-Type':type+(type.startsWith('image/')?'':'; charset=utf-8'),'Cache-Control':'private, no-store',
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'self'; img-src 'self' https:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
 }});
}
const jsonLab=(data,status=200)=>sendLab(JSON.stringify(data),'application/json',status);
async function digestLab(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
async function readLab(db,owner,today,sample){
 const read=()=>db.prepare('SELECT rev, payload FROM lab_v1 WHERE owner=?').bind(owner).first();
 let row;
 try{row=await read()}catch(error){
  if(!String(error).includes('no such table'))throw error;
  await db.prepare('CREATE TABLE IF NOT EXISTS lab_v1 (owner TEXT PRIMARY KEY,rev INTEGER NOT NULL,payload TEXT NOT NULL)').run();
 }
 if(!row){
  await db.prepare('INSERT OR IGNORE INTO lab_v1(owner,rev,payload) VALUES (?,1,?)').bind(owner,JSON.stringify(sample?obsExample(today):initial(today))).run();
  row=await read();
 }
 return {rev:row.rev,s:prepareCatalogs(JSON.parse(row.payload))};
}
async function handleLab(req,env){
 const u=new URL(req.url),path=u.pathname,q=u.searchParams,user=req.headers.get('oai-authenticated-user-id');
 requireLab(user,'Inicia sesión en el laboratorio privado.',401);
 const write=req.method==='POST'&&path==='/guardar';
 requireLab(write||req.method==='GET','Método no permitido.',405);
 if(write){
  requireLab(req.headers.get('origin')===u.origin&&req.headers.get('X-CCU')==='ensayo','Solicitud de otro origen.',403);
  requireLab(req.headers.get('content-type')?.split(';')[0]==='application/x-www-form-urlencoded','Formato no válido.',415);
  requireLab(Number(req.headers.get('content-length'))<=65536,'El formulario supera 64 KiB.',413);
 }
 const resource=path==='/cartelera/ccu.png'?'/red/ccu.png':path;
 if(Object.hasOwn(assets,resource)){
  const [body,type]=assets[resource];
  if(resource==='/red/')return sendLab(labPage(body,u));
  return sendLab(type==='image/png'?Uint8Array.from(atob(body),c=>c.charCodeAt(0)):body,type);
 }
 const match=path.match(/^\/cartelera\/([a-z0-9-]{1,50})\/(lobby\/)?$/);
 requireLab(write||match||['/','/red/agenda.json','/red/cultura.json'].includes(path),'Página no disponible.',404);
 const observing=q.get('vista')==='observatorio'&&(write||path==='/');
 const sample=observing&&q.get('muestra')==='1',now=new Date();
 const owner=(sample?'example17:':'')+await digestLab(user),today=localDay('America/Mexico_City',now);
 const {rev,s}=await readLab(env.DB,owner,today,sample);
 const venue=match&&s.sites.find(v=>v.alias===match[1]);
 requireLab(!match||(venue&&!venue.paused),'Sede desconocida.',404);
 if(write){
  const raw=await req.text();
  requireLab(raw.length<=65536,'Formulario demasiado largo.',413);
  const parsed=new URLSearchParams(raw),p=Object.fromEntries(parsed);
  for(const key of ['targets','weekdays'])if(parsed.has(key))p[key]=parsed.getAll(key).filter(Boolean).join(',');
  const stale='La cartelera cambió desde otra ventana. Actualiza la página antes de volver a editar.';
  requireLab(String(rev)===p.rev,stale,409);
  if(observing){
   requireLab(p.tab==='observatorio'&&p.op==='attendance');
   const view=obsView(s,q,today,obsClock(now));
   requireLab(p.role===(view.central?'central':view.site)&&matchReport(view.selected,p.id),'Fuera del reporte seleccionado.',403);
   obsSave(s,p,today,obsClock(now));
  }else{
   requireLab(['agenda','venues','licenses','offers','culture','catalog','rooms'].includes(p.tab)&&(p.op!=='show'||typeof p.times==='string'));
   const savedAlias=saveLab(s,p,today);
   if(p.op==='createVenue'){p.alias=savedAlias;p.tab='venues'}
  }
  const payload=JSON.stringify(s);
  requireLab(new TextEncoder().encode(payload).length<=400000,'Se alcanzó la capacidad de este ensayo.',413);
  const result=await env.DB.prepare('UPDATE lab_v1 SET rev=rev+1,payload=? WHERE owner=? AND rev=?').bind(payload,owner,rev).run();
  requireLab(result.meta.changes===1,stale,409);
  if(observing){
   q.set('guardado','1');q.delete('captura');q.delete('csv');
   return jsonLab({url:'/?'+q.toString()});
  }
  const dest=new URLSearchParams({sede:p.alias,perfil:p.role==='central'?'central':'sede',vista:p.tab,guardado:'1'});
  if(p.tab==='catalog'&&Object.hasOwn(catalogs,p.kind))dest.set('tipo',p.kind);
  return jsonLab({url:'/?'+dest});
 }
 if(observing&&q.get('csv')==='1')return obsCsv(obsView(s,q,today,obsClock(now)));
 if(path==='/')return sendLab(labPage(adminLab(s,rev,today,q,obsClock(now)),u,q.get('sede')));
 const selected=q.get('fecha')??today;
 requireLab(screeningDate(selected)&&selected>='1900-01-01'&&selected<='2199-12-31','Fecha no válida.');
 const lobby=!!match?.[2];
 const model=match?projection(s,venue,today,selected):
  audienceLab(s,today,path==='/red/cultura.json'?'cultura':q.get('dia')??'0');
 const version=await digestLab(JSON.stringify([lobby,model]));
 if(q.get('version')===version)return sendLab(null,'text/plain',204);
 return match?sendLab(labPage(documentFor(model,lobby,version,true),u,venue.alias)):jsonLab({...model,version});
}
export default {async fetch(req,env){
 try{return await handleLab(req,env)}catch(error){
  const status=Number.isInteger(error.status)?error.status:500;
  const msg=status===500?'No se pudo cargar el laboratorio. Vuelve a intentarlo.':error.message;
  if(req.method==='GET'&&status!==401&&req.headers.get('accept')?.includes('text/html')){
   const html='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cinema CCU</title><link rel="stylesheet" href="/lab.css"></head><body><header><b>Cinema CCU</b></header><main><h1>'+esc(msg)+'</h1></main></body></html>';
   return sendLab(labPage(html,new URL('/',req.url)),'text/html',status);
  }
  return req.method==='POST'?jsonLab({error:msg},status):sendLab(msg,'text/plain',status);
 }
}};
