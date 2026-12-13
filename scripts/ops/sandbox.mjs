// Read-only loopback preview. Production files are never rewritten on disk.
import {createServer} from 'node:http';
import {readFileSync,realpathSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {api} from '../../worker/api.js';
import {projectRoot} from './recovery.mjs';

const production='https://cinema-ccu-display.diosdelcine.chatgpt.site';
const policy="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:; frame-src 'none'; worker-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
export async function startSandbox({restoredDirectory,port=0}={}){
 const state=resolve(restoredDirectory),report=JSON.parse(readFileSync(resolve(state,'restore-report.json'),'utf8'));
 if(report.format!=='cinema-ccu-local-restore-v1'||report.integrity!=='ok')throw Error('Falta una restauración local verificada.');
 const sql=new DatabaseSync(resolve(state,'catalog.sqlite'),{readOnly:true});
 const DB={prepare(q){let args=[];return {bind(...a){args=a;return this},async first(){return sql.prepare(q).get(...args)||null}}}};
 const root=realpathSync(resolve(projectRoot,'dist'));let origin;
 const server=createServer(async(req,res)=>{
  const headers={'Content-Security-Policy':policy,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'};
  const send=(status,body,type='text/plain; charset=utf-8')=>{res.writeHead(status,{...headers,'Content-Type':type});res.end(body)};
  try{
   if(req.headers.host!==new URL(origin).host||req.headers.origin&&req.headers.origin!==origin)return send(403,'Origen local requerido.');
   if(req.method!=='GET'&&req.method!=='HEAD')return send(405,'Entorno local: solo lectura.');
   const raw=decodeURIComponent(req.url.split('?')[0]);if(raw.split('/').some(x=>x==='..'||x==='.')||raw.includes('\\'))return send(404,'Ruta inválida.');
   const url=new URL(req.url,origin);
   if(url.pathname.startsWith('/api/')){
    if(!['/api/state','/api/me'].includes(url.pathname))return send(403,'Administración y medios privados deshabilitados en esta vista.');
    const response=await api(new Request(origin+url.pathname),{DB},{movies:[],candy:[],upcoming:[]});
    return send(response.status,req.method==='HEAD'?'':await response.text(),'application/json');
   }
   if(url.pathname.startsWith('/signin')||url.pathname.startsWith('/signout')||url.pathname.startsWith('/admin'))return send(200,'ENTORNO LOCAL · Administración deshabilitada. Las escrituras se prueban mediante fixtures y tests locales.');
   if(url.pathname.startsWith('/server/')||url.pathname.includes('/.'))return send(404,'No encontrado');
   const path=realpathSync(resolve(root,'.'+url.pathname+(url.pathname.endsWith('/')?'index.html':'')));
   if(!path.startsWith(root+sep)||path.startsWith(root+sep+'server'+sep))return send(404,'No encontrado');
   let body=readFileSync(path);const extension=extname(path);
   if(['.js','.html','.json','.webmanifest'].includes(extension))body=Buffer.from(body.toString().replaceAll(production,origin));
   if(extension==='.html')body=Buffer.from(body.toString().replace(/<body([^>]*)>/i,'<body$1><aside role="status" style="position:relative;z-index:10000;background:#fff;color:#900;padding:8px;font:16px sans-serif">ENTORNO LOCAL · SOLO LECTURA · Medios y servicios externos bloqueados</aside>'));
   send(200,req.method==='HEAD'?'':body,mime[extension]||'application/octet-stream');
  }catch{send(404,'No encontrado');}
 });
 await new Promise((accept,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',accept)});
 origin='http://127.0.0.1:'+server.address().port;
 return {url:origin,close:()=>new Promise((accept,reject)=>{server.close(e=>{sql.close();e?reject(e):accept()});server.closeAllConnections();})};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args.length<1||args.length>2){console.error('Uso: node scripts/ops/sandbox.mjs carpeta-restaurada [puerto]');process.exitCode=1;}
 else{const sandbox=await startSandbox({restoredDirectory:args[0],port:Number(args[1]||4173)});console.log('SOLO LECTURA '+sandbox.url+' · PWA '+sandbox.url+'/app/');process.on('SIGINT',async()=>{await sandbox.close();process.exit(0)});}
}
