function sendLab(body,type='text/html',status=200){
 return new Response(body,{status,headers:{
  'Content-Type':type+(type.startsWith('image/')?'':'; charset=utf-8'),'Cache-Control':'private, no-store',
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'self'; img-src 'self' https: blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
 }});
}
const jsonLab=(data,status=200)=>sendLab(JSON.stringify(data),'application/json',status);
async function digestLab(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
// No role, owner or membership is taken from a form or URL.
async function labIdentity(user,config){
 const identity=await digestLab(user);
 if(config===undefined)return {owner:identity,assigned:''};
 const {owner,operators}=JSON.parse(config);
 requireLab(typeof owner==='string'&&/^[a-f0-9]{64}$/.test(owner),'Configuración inválida.',403);
 if(identity===owner)return {owner,assigned:''};
 const assigned=operators&&Object.hasOwn(operators,identity)&&operators[identity];
 requireLab(typeof assigned==='string'&&/^[a-z0-9-]{1,50}$/.test(assigned)&&!['central','all'].includes(assigned),'Sin sede asignada.',403);
 return {owner,assigned};
}
function reportQuery(q,p,today,sampleEnd){
 const {start,end}=obsPeriod(q,today,sampleEnd);
 const scope=q.get('scope')||(q.get('perfil')==='sede'?q.get('sede')||'horizonte':'all');
 if(!p)return {site:scope==='all'?'':scope,start,end};
 requireLab(p.alias&&p.id?.split('|')[0]===p.alias&&(scope==='all'||scope===p.alias)
  &&(q.get('perfil')!=='sede'||p.alias===(q.get('sede')||'horizonte')),'Fuera del reporte seleccionado.',403);
 const date=p.id.split('|')[2];
 requireLab(screeningDate(date)&&date>=start&&date<=end,'Fuera del reporte seleccionado.',403);
 return {site:p.alias,start:date,end:date};
}
async function handleLab(req,env){
 const u=new URL(req.url),path=u.pathname,q=u.searchParams,user=req.headers.get('oai-authenticated-user-id');
 requireLab(user,'Inicia sesión en el laboratorio privado.',401);
 const write=req.method==='POST'&&path==='/guardar';
 requireLab(write||req.method==='GET','Método no permitido.',405);
 const limit=720000;
 if(write){
  requireLab(req.headers.get('origin')===u.origin&&req.headers.get('X-CCU')==='ensayo','Solicitud de otro origen.',403);
  requireLab(req.headers.get('content-type')?.split(';')[0]==='application/x-www-form-urlencoded','Formato no válido.',415);
  requireLab(Number(req.headers.get('content-length'))<=limit,'El formulario es demasiado grande.',413);
 }
 const {owner:space,assigned}=await labIdentity(user,env.LAB_ACCESS);
 const resource=path==='/cartelera/ccu.png'?'/red/ccu.png':path;
 if(Object.hasOwn(assets,resource)){
  const [body,type]=assets[resource];
  if(resource==='/red/'){
   const html=body.replace('rel="manifest"','rel="manifest" crossorigin="use-credentials"')
    .replace('</head>',appHead()+'</head>').replace('<main>', '<main>'+installTools);
   return sendLab(q.get('app')==='1'?html:labPage(html,u,assigned,assigned));
  }
  return sendLab(type==='image/png'?Uint8Array.from(atob(body),c=>c.charCodeAt(0)):body,type);
 }
 const app=path.match(/^\/aplicacion\/([a-z0-9-]{1,50})\/(app\.webmanifest|icon-(?:192|512)\.png|portada\.jpg|sw\.js)?$/);
 const match=app||path.match(/^\/cartelera\/([a-z0-9-]{1,50})\/(lobby\/)?$/);
 requireLab(write||match||['/','/red/agenda.json','/red/cultura.json'].includes(path),'Página no disponible.',404);
 const observing=q.get('vista')==='observatorio'&&(write||path==='/');
 const sample=observing&&q.get('muestra')==='1',now=new Date();
 const today=localDay('America/Mexico_City',now);
 const owner=(sample?'example17:':'')+space,db=env.DB;
 if(assigned){
  requireLab(!sample&&(!match||match[1]===assigned)&&(!q.has('sede')||q.get('sede')===assigned)
   &&(!q.has('perfil')||q.get('perfil')==='sede')&&(!q.has('scope')||q.get('scope')===assigned),
   'Esta cuenta solo administra su sede.',403);
  q.set('sede',assigned);q.set('perfil','sede');
 }
 let p;
 if(write){
  const raw=await req.text(),length=new TextEncoder().encode(raw).length;
  requireLab(length<=limit,'Formulario demasiado largo.',413);
  const parsed=new URLSearchParams(raw);
  const hasMedia=parsed.has('icon192')||parsed.has('icon512')||parsed.has('cover');
  if(!parsed.has('cover'))requireLab(length<=340000,'Formulario demasiado largo.',413);
  requireLab(hasMedia||length<=65536,'El formulario supera 64 KiB.',413);
  for(const key of ['icon192','icon512','idKind','idValue','cover','removeCover','appName','intro','arrival','accessInfo','coverAlt'])requireLab(parsed.getAll(key).length<=1,'No repitas campos del formulario.');
  p=Object.fromEntries(parsed);
  if(hasMedia)requireLab(!assigned&&p.role==='central'&&['createVenue','venue'].includes(p.op),'Imagen no permitida.',403);
  if(p.op==='catalog'&&p.kind==='people')requireLab(Object.keys(p).every(k=>
   ['op','role','alias','id','rev','tab','kind','name','duty','note','idKind','idValue'].includes(k)),'Campo inesperado.');
  for(const key of ['targets','weekdays'])if(parsed.has(key))p[key]=parsed.getAll(key).filter(Boolean).join(',');
  if(assigned)requireLab(p.alias===assigned&&p.role===assigned&&['show','remove','accept','decline','attendance'].includes(p.op),
    'Acción no permitida en esta sede.',403);
 }
 const alias=match?.[1]||assigned||'',selected=q.get('fecha')??today,lobby=!app&&!!match?.[2];
 const clock=await labClock(db,owner,alias,today,sample);
 if(match||assigned)requireLab(clock.published!=null,'Sede desconocida.',404);
 const audience=!write&&path!=='/';
 const versionFor=c=>digestLab(JSON.stringify(['18.3',owner,assigned,path,today,selected,q.get('dia'),
   ...(match?[c.shared,c.published]:[c.feed])]));
 if(audience&&!app?.[2]&&q.has('version')&&q.get('version')===await versionFor(clock))return sendLab(null,'text/plain',204);
 const run=write?(p.op==='show'&&p.id):((q.get('vista')||'agenda')==='agenda'&&q.get('editar'));
 const reports=observing?reportQuery(q,p,today,clock.sampleEnd):!audience&&run&&run!=='nuevo'?
  {site:write?p.alias:q.get('sede')||'horizonte',run}:null;
 const local=write&&localActions.has(p.op);
 const {rev,s,changed,clock:current}=await readLab(db,owner,{alias:alias||(local?p.alias:''),reports});
 const venue=match&&s.sites.find(v=>v.alias===match[1]);
 requireLab(!match||(venue&&!venue.paused),'Sede desconocida.',404);
 if(assigned){
  requireLab(s.sites.length===1&&!s.sites[0].paused,'Sede no disponible.',403);
  s.texts=s.texts.filter(t=>t.live&&(!t.live.alias||t.live.alias===assigned));
 }
 if(write){
  requireLab(/^[1-9]\d*$/.test(p.rev)&&Number(p.rev)<=rev&&Number(p.rev)>=(local?changed:rev),labStale,409);
  let record;
  if(observing){
   requireLab(p.tab==='observatorio'&&p.op==='attendance');
   const selection=new URLSearchParams(q);
   selection.set('sede',p.alias);
   const view=obsView(s,selection,today,obsClock(now));
   requireLab(p.role===(view.central?'central':view.site)&&matchReport(view.selected,p.id),'Fuera del reporte seleccionado.',403);
   record=obsSave(s,p,today,obsClock(now));
  }else{
   requireLab(['agenda','venues','licenses','offers','culture','catalog','rooms'].includes(p.tab)&&(p.op!=='show'||typeof p.times==='string'));
   if(p.op==='show')requireLab(s.grants.some(g=>g.id===p.grant),'Permiso de otra sede.',403);
   const savedAlias=saveLab(s,p,today);
   if(p.op==='createVenue'){p.alias=savedAlias;p.tab='venues'}
  }
  await commitLab(db,owner,s,p,record);
  if(observing){
   q.set('guardado','1');q.delete('captura');q.delete('csv');
   return jsonLab({url:'/?'+q.toString()});
  }
  const dest=new URLSearchParams({sede:p.alias,perfil:p.role==='central'?'central':'sede',vista:p.tab,guardado:'1'});
  if(p.tab==='catalog'&&Object.hasOwn(catalogs,p.kind))dest.set('tipo',p.kind);
  return jsonLab({url:'/?'+dest});
 }
 if(app?.[2])return await appResource(db,owner,venue,app[2]);
 if(observing&&q.get('csv')==='1')return obsCsv(obsView(s,q,today,obsClock(now)));
 if(path==='/')return sendLab(labPage(adminLab(s,rev,today,q,obsClock(now),assigned),u,q.get('sede'),assigned));
 requireLab(screeningDate(selected)&&selected>='1900-01-01'&&selected<='2199-12-31','Fecha no válida.');
 const model=match?projection(s,venue,today,selected):
  audienceLab(s,today,path==='/red/cultura.json'?'cultura':q.get('dia')??'0');
 const version=await versionFor(current);
 if(q.get('version')===version)return sendLab(null,'text/plain',204);
 if(app)return sendLab(appDocument(model,venue,version));
 return match?sendLab(labPage(documentFor(model,lobby,version,true),u,venue.alias,assigned)):jsonLab({...model,version});
}
export default {async fetch(req,env){
 try{return await handleLab(req,env)}catch(error){
  const status=Number.isInteger(error.status)?error.status:500;
  const msg=status===500?'No se pudo cargar el laboratorio. Vuelve a intentarlo.':error.message;
  if(req.method==='GET'&&!new URL(req.url).pathname.startsWith('/aplicacion/')&&status!==401&&req.headers.get('accept')?.includes('text/html')){
   const html='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cinema CCU</title><link rel="stylesheet" href="/lab.css"></head><body><header><b>Cinema CCU</b></header><main><h1>'+esc(msg)+'</h1></main></body></html>';
   let assigned='';
   try{assigned=(await labIdentity(req.headers.get('oai-authenticated-user-id'),env.LAB_ACCESS)).assigned}catch{}
   return sendLab(labPage(html,new URL('/',req.url),assigned,assigned),'text/html',status);
  }
  return req.method==='POST'?jsonLab({error:msg},status):sendLab(msg,'text/plain',status);
 }
}};
