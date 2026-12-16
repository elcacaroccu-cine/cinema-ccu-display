// Attached only to the temporary recovery build. No writes or identity overrides.
export async function recoveryRequest(req,env,config){
 const root='/admin/resguardo/',url=new URL(req.url);
 const send=(value,type='text/plain; charset=utf-8',status=200,extra={})=>new Response(value,{status,headers:{
  'Content-Type':type,'Cache-Control':'private, no-store','Cross-Origin-Resource-Policy':'same-origin',
  'Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'",...extra}});
 const stop=()=>send('No disponible.','text/plain',403);
 if(url.origin!==config.origin||Date.now()>=config.deadline||!url.pathname.startsWith(root)||url.search)return stop();
 const section=url.pathname.slice(root.length),h=req.headers;
 const actor=h.get('oai-authenticated-user-id')?.trim(),mail=h.get('oai-authenticated-user-email')?.trim().toLowerCase();
 const signed=actor&&!actor.includes(',')&&mail&&!mail.includes(',')&&mail.includes('@');
 if(!signed){
  if(!section&&req.method==='GET')return send('<!doctype html><html lang="es"><meta charset="utf-8"><title>Acceso privado</title><p>Se requiere la cuenta propietaria.</p><a target="_top" href="/signin-with-chatgpt?return_to=%2Fadmin%2Fresguardo%2F">Iniciar sesión con ChatGPT</a></html>','text/html; charset=utf-8',401);
  return stop();
 }
 if(!config.privateFixture&&mail!==env.OWNER_EMAIL?.trim().toLowerCase())return stop();
 if(!section&&req.method==='GET')return send(config.page,'text/html; charset=utf-8');
 if(section==='reader.js'&&req.method==='GET')return send(config.script,'text/javascript; charset=utf-8');
 if(req.method!=='POST'||h.get('Origin')!==config.origin||h.get('X-CCU-Recovery')!=='1'||
  h.get('Sec-Fetch-Site')!=='same-origin'||h.get('Content-Type')!=='application/json'||
  Number(h.get('Content-Length'))>8192)return stop();
 const json=v=>send(JSON.stringify(v),'application/json');
 try{
  const params=await req.json();
  const db=env.DB,bucket=env.BUCKET;
  if(section==='ensayo'&&config.privateFixture)return json(await config.privateFixture(env));
  if(section==='index'){
   const rows=async sql=>(await db.prepare(sql).all()).results;
   const current=await rows('SELECT id,revision FROM catalog ORDER BY id');
   const history=await rows('SELECT revision FROM catalog_history ORDER BY revision');
   const members=await rows('SELECT * FROM members ORDER BY email');
   const audit=await rows('SELECT * FROM audit_log ORDER BY id');
   const tables=await rows("SELECT name FROM sqlite_master WHERE type='table' AND name NOT GLOB '_*' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'd1_%' ORDER BY name");
   return json({tables:tables.map(t=>t.name),current,history,members,audit});
  }
  if(section==='catalog'||section==='catalog_history'){
   if(!Number.isSafeInteger(params.revision)||params.revision<0)return stop();
   const sql=section==='catalog'?'SELECT * FROM catalog WHERE id=1 AND revision=?':'SELECT * FROM catalog_history WHERE revision=?';
   const row=await db.prepare(sql).bind(params.revision).first();
   if(!row)return send('Cambio de revisión','text/plain',409);
   return json(row);
  }
  if(section==='objects'){
   if(params.cursor!==null&&typeof params.cursor!=='string')return stop();
   const page=await bucket.list({limit:100,...params.cursor&&{cursor:params.cursor},include:['httpMetadata','customMetadata']});
   if(page.truncated&&!page.cursor)throw Error('cursor');
   return json({objects:page.objects.map(o=>({key:o.key,size:o.size,etag:o.etag,version:o.version,uploaded:o.uploaded,
    httpMetadata:o.httpMetadata||{},customMetadata:o.customMetadata||{},storageClass:o.storageClass,checksums:o.checksums?.toJSON?.()})),
    cursor:page.truncated?page.cursor:null});
  }
  if(section==='object'&&typeof params.key==='string'&&typeof params.etag==='string'){
   const item=await bucket.get(params.key,{onlyIf:{etagMatches:params.etag}});
   if(!item?.body||item.etag!==params.etag||item.version!==params.version)return send('Cambio de archivo','text/plain',409);
   return send(item.body,'application/octet-stream',200,{'Content-Disposition':'attachment'});
  }
  return stop();
 }catch{return send('Lectura interrumpida.','text/plain',503)}
}
