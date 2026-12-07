// Local visual preview. Production API calls remain on the shared Site.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {contentPolicy} from '../worker/headers.js';
const root=resolve('dist'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
createServer(async(req,res)=>{
 try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));if(!file.startsWith(root+'/')||file.startsWith(root+'/server/')){res.writeHead(404);res.end();return}const data=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store','Content-Security-Policy':contentPolicy.replace('; upgrade-insecure-requests','')});res.end(data)}catch{res.writeHead(404);res.end('No encontrado')}
}).listen(Number((process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:process.env.PORT)||3000),'0.0.0.0');
