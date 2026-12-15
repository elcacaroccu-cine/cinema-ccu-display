// Restored data remain read-only on loopback. Opt-in shared preview uses fresh fixtures only.
import {createServer} from 'node:http';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {api} from '../../worker/api.js';
import {projectRoot} from './recovery.mjs';
import {previewEnvironment} from './preview-fixture.mjs';

const production='https://cinema-ccu-display.diosdelcine.chatgpt.site';
const policy="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; frame-src 'none'; worker-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
export async function startSandbox({restoredDirectory,port=0,fixture=false,fixtureAdmin=false,host='127.0.0.1'}={}){
 if(fixture&&restoredDirectory||fixtureAdmin&&!fixture||host!=='127.0.0.1'&&!fixture)throw Error('El modo compartido solo admite datos ficticios en memoria.');
 let sql,env;
 if(fixture){({env}=previewEnvironment());sql=env.sql;}
 else{
 const state=resolve(restoredDirectory),report=JSON.parse(readFileSync(resolve(state,'restore-report.json'),'utf8'));
 if(report.format!=='cinema-ccu-local-restore-v1'||report.integrity!=='ok')throw Error('Falta una restauración local verificada.');
 sql=new DatabaseSync(resolve(state,'catalog.sqlite'),{readOnly:true});
 const DB={prepare(q){let args=[];return {bind(...a){args=a;return this},async first(){return sql.prepare(q).get(...args)||null}}}};
 env={DB};
 }
 const root=realpathSync(resolve(projectRoot,'dist'));let origin;
 const server=createServer(async(req,res)=>{
  const headers={'Content-Security-Policy':fixture?policy.replace("frame-src 'none'","frame-src 'self'").replace("frame-ancestors 'none'","frame-ancestors 'self'"):policy,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':fixture?'SAMEORIGIN':'DENY','Referrer-Policy':'no-referrer'};
  const send=(status,body,type='text/plain; charset=utf-8')=>{res.writeHead(status,{...headers,'Content-Type':type});res.end(body)};
  try{
   const requestHost=req.headers.host||'';
   if(!/^[a-zA-Z0-9.:-]+$/.test(requestHost))return send(403,'Host inválido.');
   // Proxy origin is supported only for newly generated fixtures in memory.
   let requestOrigin=origin;
   if(fixture){requestOrigin='http://'+requestHost;for(const value of [req.headers.referer,req.headers.origin]){try{const u=new URL(value);if(u.host===requestHost)requestOrigin=u.origin}catch{}}}
   if(!fixture&&requestHost!==new URL(origin).host||req.headers.origin&&req.headers.origin!==requestOrigin)return send(403,'Origen local requerido.');
   if(req.method!=='GET'&&req.method!=='HEAD'&&!(fixtureAdmin&&req.method==='POST'))return send(405,'Entorno local: solo lectura.');
   const raw=decodeURIComponent(req.url.split('?')[0]);if(raw.split('/').some(x=>x==='..'||x==='.')||raw.includes('\\'))return send(404,'Ruta inválida.');
   const url=new URL(req.url,requestOrigin);
   if(fixture&&url.pathname==='/__qa'){
    const widths=[320,375,768,1280,1920],w=Number(url.searchParams.get('width')||1280),h=Number(url.searchParams.get('height')||720),view=url.searchParams.get('view')||'lobby';
    if(!widths.includes(w)||![568,667,720,1024,1080].includes(h)||!['lobby','app','admin'].includes(view))return send(400,'Medida de ensayo inválida.');
    const src=view==='lobby'?'/':'/'+view+'/';
    return send(200,'<!doctype html><html lang="es"><meta charset="utf-8"><title>Comprobación adaptable · Cinema CCU</title><body style="margin:0;font:16px sans-serif"><h1>Ensayo ficticio · '+w+' × '+h+'</h1><nav>'+widths.map(width=>'<a style="margin:8px" href="/__qa?view='+view+'&width='+width+'&height='+h+'">'+width+' px</a>').join('')+'</nav><iframe title="Vista de prueba" style="display:block;border:0" width="'+w+'" height="'+h+'" src="'+src+'"></iframe></body></html>','text/html; charset=utf-8');
   }
   if(url.pathname.startsWith('/api/')){
    if(!fixtureAdmin&&!['/api/state','/api/me'].includes(url.pathname))return send(403,'Administración y medios privados deshabilitados en esta vista.');
    if(req.method==='POST'&&!req.headers.origin)return send(403,'Origen requerido.');
    const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>1024*1024)return send(413,'Ensayo limitado a 1 MiB.');chunks.push(chunk)}
    const requestHeaders={};if(req.headers['content-type'])requestHeaders['Content-Type']=req.headers['content-type'];
    if(req.headers.origin)requestHeaders.Origin=requestOrigin;
    if(fixtureAdmin){requestHeaders['oai-authenticated-user-id']='synthetic-preview';requestHeaders['oai-authenticated-user-email']=env.OWNER_EMAIL;}
    const response=await api(new Request(requestOrigin+url.pathname+url.search,{method:req.method,headers:requestHeaders,...(req.method==='POST'?{body:Buffer.concat(chunks)}:{})}),env,{movies:[],candy:[],upcoming:[]},fixtureAdmin?requestOrigin:null);
    return send(response.status,req.method==='HEAD'?'':Buffer.from(await response.arrayBuffer()),response.headers.get('Content-Type')||'application/octet-stream');
   }
   if(url.pathname.startsWith('/signin')||url.pathname.startsWith('/signout')||!fixtureAdmin&&url.pathname.startsWith('/admin'))return send(200,'ENTORNO LOCAL · Administración deshabilitada. Las escrituras se prueban mediante fixtures y tests locales.');
   if(['/admin','/app'].includes(url.pathname)){res.writeHead(308,{...headers,Location:url.pathname+'/'});res.end();return;}
   if(url.pathname.startsWith('/server/')||url.pathname.includes('/.'))return send(404,'No encontrado');
   const path=realpathSync(resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':'')));
   if(!path.startsWith(root+sep)||path.startsWith(root+sep+'server'+sep))return send(404,'No encontrado');
   let body=readFileSync(path);const extension=extname(path);
   if(['.js','.html','.json','.webmanifest'].includes(extension))body=Buffer.from(body.toString().replaceAll(production,requestOrigin).replace('; upgrade-insecure-requests',''));
   if(extension==='.html')body=Buffer.from(body.toString().replace(/<body([^>]*)>/i,'<body$1><aside role="status" style="position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:10000;background:#fff;color:#900;padding:2px 6px;font:11px sans-serif;white-space:nowrap">ENTORNO LOCAL · '+(fixture?'DATOS FICTICIOS · Identidad simulada':'SOLO LECTURA')+' · Medios y servicios externos bloqueados</aside>'));
   send(200,req.method==='HEAD'?'':body,mime[extension]||'application/octet-stream');
  }catch{send(404,'No encontrado');}
 });
 await new Promise((accept,reject)=>{server.once('error',reject);server.listen(port,host,accept)});
 origin='http://127.0.0.1:'+server.address().port;
 return {url:origin,close:()=>new Promise((accept,reject)=>{server.close(e=>{sql.close();e?reject(e):accept()});server.closeAllConnections();})};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args.length<1||args.length>2){console.error('Uso: node scripts/ops/sandbox.mjs carpeta-restaurada [puerto]');process.exitCode=1;}
 else{const sandbox=await startSandbox({restoredDirectory:args[0],port:Number(args[1]||4173)});console.log('SOLO LECTURA '+sandbox.url+' · PWA '+sandbox.url+'/app/');process.on('SIGINT',async()=>{await sandbox.close();process.exit(0)});}
}
