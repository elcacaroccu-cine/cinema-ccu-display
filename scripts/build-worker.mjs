import fs from 'node:fs';
import path from 'node:path';
const assets={};
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){if(['server','.openai'].includes(e.name))continue;const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else assets['/'+p.slice(5)]={b:fs.readFileSync(p).toString('base64'),type:({'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png'})[path.extname(p)]||'application/octet-stream'}}}
walk('dist');
const seed=fs.readFileSync('dist/data/cartelera.json','utf8');
const api=['dist/scripts/screenings.js','dist/scripts/event-youtube.js','dist/app/branding.js','dist/scripts/media-signature.js','worker/security.js','worker/branding.js','worker/headers.js','worker/api.js'].map(p=>fs.readFileSync(p,'utf8').replace(/^import .*;\n/gm,'').replace(/^export \{.*\} from .*;\n/gm,'').replaceAll('export ','')).join('\n');
const code=api+'\nconst assets='+JSON.stringify(assets)+';\nconst seed='+seed+';\n'+`
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(url.pathname.startsWith('/api/')){
  if(req.method==='OPTIONS'){
   const allowed=url.pathname==='/api/state'&&req.headers.get('Access-Control-Request-Method')==='GET';
   return secureResponse(new Response(null,{status:allowed?204:403,headers:allowed?
    {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS','Cache-Control':'no-store'}:{'Cache-Control':'no-store'}}));
  }
  const response=await api(req,env,seed);
  if(req.method==='GET'&&url.pathname==='/api/state')response.headers.set('Access-Control-Allow-Origin','*');
  if(url.pathname!=='/api/state'&&!url.pathname.startsWith('/api/images/')&&!url.pathname.startsWith('/api/event-media/')){
   response.headers.set('Cross-Origin-Resource-Policy','same-origin');
  }
  return secureResponse(response);
 }
 if(url.pathname==='/admin')return secureResponse(Response.redirect(url.origin+'/admin/',308));
 if(url.pathname==='/app')return secureResponse(Response.redirect(url.origin+'/app/',308));
 const item=assets[url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname];
 if(!item)return secureResponse(new Response('No encontrado',{status:404}));
 return secureResponse(new Response(Uint8Array.from(atob(item.b),c=>c.charCodeAt(0)),{headers:{'Content-Type':item.type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}}));
}};
`;
fs.mkdirSync('dist/server',{recursive:true});fs.writeFileSync('dist/server/index.js',code);
