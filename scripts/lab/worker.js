function sendLab(body,type='text/html',status=200){
 return new Response(body,{status,headers:{
  'Content-Type':type+(type.startsWith('image/')?'':'; charset=utf-8'),'Cache-Control':'private, no-store',
  'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
 }});
}
const jsonLab=(data,status=200)=>sendLab(JSON.stringify(data),'application/json',status);
async function digestLab(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
 return [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
async function readLab(db,owner,today){
 const read=()=>db.prepare('SELECT rev, payload FROM lab_v1 WHERE owner=?').bind(owner).first();
 let row;
 try{row=await read()}catch(error){
  if(!String(error).includes('no such table'))throw error;
  await db.prepare('CREATE TABLE IF NOT EXISTS lab_v1 (owner TEXT PRIMARY KEY,rev INTEGER NOT NULL,payload TEXT NOT NULL)').run();
 }
 if(!row){
  await db.prepare('INSERT OR IGNORE INTO lab_v1(owner,rev,payload) VALUES (?,1,?)').bind(owner,JSON.stringify(initial(today))).run();
  row=await read();
 }
 return {rev:row.rev,s:JSON.parse(row.payload)};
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
  return sendLab(type==='image/png'?Uint8Array.from(atob(body),c=>c.charCodeAt(0)):body,type);
 }
 const match=path.match(/^\/cartelera\/(horizonte|valle)\/(lobby\/)?$/);
 requireLab(write||match||['/','/red/agenda.json','/red/cultura.json'].includes(path),'Página no disponible.',404);
 const owner=await digestLab(user),today=localDay('America/Mexico_City',new Date());
 const {rev,s}=await readLab(env.DB,owner,today);
 if(write){
  const raw=await req.text();
  requireLab(raw.length<=65536,'Formulario demasiado largo.',413);
  const p=Object.fromEntries(new URLSearchParams(raw));
  const stale='La cartelera cambió desde otra ventana. Actualiza la página antes de volver a editar.';
  requireLab(String(rev)===p.rev,stale,409);
  requireLab(['agenda','venues','licenses','offers','culture'].includes(p.tab)&&(p.op!=='show'||typeof p.times==='string'));
  saveLab(s,p,today);
  const payload=JSON.stringify(s);
  requireLab(new TextEncoder().encode(payload).length<=400000,'Se alcanzó la capacidad de este ensayo.',413);
  const result=await env.DB.prepare('UPDATE lab_v1 SET rev=rev+1,payload=? WHERE owner=? AND rev=?').bind(payload,owner,rev).run();
  requireLab(result.meta.changes===1,stale,409);
  return jsonLab({url:'/?'+new URLSearchParams({sede:p.alias,perfil:p.role==='central'?'central':'sede',vista:p.tab,guardado:'1'})});
 }
 if(path==='/')return sendLab(adminLab(s,rev,today,q));
 const selected=q.get('fecha')??today;
 requireLab(screeningDate(selected)&&selected>='1900-01-01'&&selected<='2199-12-31','Fecha no válida.');
 const lobby=!!match?.[2];
 const model=match?projection(s,s.sites.find(v=>v.alias===match[1]),today,selected):
  audienceLab(s,today,path==='/red/cultura.json'?'cultura':q.get('dia')??'0');
 const version=await digestLab(JSON.stringify([lobby,model]));
 if(q.get('version')===version)return sendLab(null,'text/plain',204);
 return match?sendLab(documentFor(model,lobby,version,true)):jsonLab({...model,version});
}
export default {async fetch(req,env){
 try{return await handleLab(req,env)}catch(error){
  const status=Number.isInteger(error.status)?error.status:500;
  const msg=status===500?'No se pudo cargar el laboratorio. Vuelve a intentarlo.':error.message;
  return req.method==='POST'?jsonLab({error:msg},status):sendLab(msg,'text/plain',status);
 }
}};
