import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {loadCatalog,PUBLIC_API} from '../dist/app/catalog.js';
import {agendaCards} from '../dist/app/screenings.js';
import {esc} from '../dist/app/util.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const data={movies:[],candy:[],upcoming:[]};
function storage(){const values=new Map();return {values,async open(){return {async put(key,value){values.set(key,await value.text())},async match(key){return values.has(key)?new Response(values.get(key)):undefined}}}}}
const base='https://example.com/cinema-ccu-display/app/';
test('PWA manifest installs under Site and GitHub subdirectory with real square icons',()=>{
 const manifest=JSON.parse(read('dist/app/manifest.webmanifest'));assert.equal(manifest.display,'standalone');
 for(const root of ['https://example.com/app/',base])for(const key of ['start_url','scope','id'])assert.equal(new URL(manifest[key],root).href,root);
 for(const icon of manifest.icons){const png=fs.readFileSync(new URL('../dist/app/'+icon.src,import.meta.url));assert.equal(png.toString('ascii',1,4),'PNG');assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes)}
 assert.deepEqual(manifest.icons.map(i=>i.sizes),['192x192','512x512']);
});
test('PWA downloads only public state without credentials and persists its exact timestamp',async()=>{
 const store=storage();const result=await loadCatalog({base,storage:store,now:()=>1234,fetcher:async(url,options)=>{assert.equal(url,PUBLIC_API);assert.equal(options.credentials,'omit');assert.equal(options.cache,'no-store');return Response.json({data,revision:42})}});
 assert.equal(result.offline,false);assert.equal(result.saved,true);assert.equal(result.savedAt,1234);assert.equal(store.values.size,1);
 const offline=await loadCatalog({base,storage:store,fetcher:async()=>{throw Error('offline')}});assert.equal(offline.offline,true);assert.equal(offline.savedAt,1234);assert.equal(offline.revision,42);
});
test('PWA rejects invalid server data without replacing the last public snapshot',async()=>{
 const store=storage();await loadCatalog({base,storage:store,fetcher:async()=>Response.json({data}),now:()=>1234});
 const fallback=await loadCatalog({base,storage:store,fetcher:async()=>Response.json({data:{members:['private']}})});assert.equal(fallback.offline,true);assert.deepEqual(fallback.data,data);assert.equal(fallback.savedAt,1234);
});
test('PWA first offline visit fails honestly; cache quota failure preserves online access',async()=>{
 await assert.rejects(loadCatalog({base,storage:storage(),fetcher:async()=>{throw Error('offline')}}),/offline/);
 const result=await loadCatalog({base,storage:{open(){throw Error('quota')}},fetcher:async()=>Response.json({data})});assert.equal(result.saved,false);assert.equal(result.offline,false);
});
test('PWA newest publication replaces previous offline copy',async()=>{
 const store=storage();for(const revision of [4,5])await loadCatalog({base,storage:store,fetcher:async()=>Response.json({data:{...data,movies:[{title:'Version '+revision}]},revision}),now:()=>revision*100});
 const cached=await loadCatalog({base,storage:store,fetcher:async()=>{throw Error('offline')}});assert.equal(cached.data.movies[0].title,'Version 5');assert.equal(cached.savedAt,500);
});
test('Upcoming view groups multiple dates and times on one poster per movie and room',()=>{
 const movie={id:'a',title:'Diamanti',screenings:[{date:'2026-12-18',time:'17:00',room:'1'},{date:'2026-12-18',time:'19:30',room:'Sala 1'},{date:'2026-12-19',time:'17:00',room:'1'},{date:'2026-12-19',time:'19:30',room:'2'}]};
 const cards=agendaCards([movie],['2026-12-18','2026-12-19']);assert.equal(cards.length,2);assert.equal(cards[0].schedule.length,2);assert.deepEqual(cards[0].schedule[0].times,['17:00','19:30']);assert.equal(cards[0].room,'Sala 1');
});
test('Service worker allowlist excludes APIs, administration, queries, POST, media and third parties',async()=>{
 const handlers={},added=[];const self={location:{href:base+'sw.js'},skipWaiting(){},addEventListener:(name,fn)=>handlers[name]=fn};
 vm.runInNewContext(read('dist/app/sw.js'),{self,URL,setTimeout,clearTimeout,caches:{open:async()=>({addAll:async paths=>added.push(...paths),match:async()=>new Response('shell')})},fetch:async()=>new Response('network')});
 let install;handlers.install({waitUntil:p=>install=p});await install;
 for(const path of added)assert.ok(fs.existsSync(new URL('../dist/app/'+(path==='./'?'index.html':path),import.meta.url)),path);
 for(const url of [PUBLIC_API,base+'../?admin=1',base+'?admin=1',base+'app.js?secret=1',base+'../api/admin-state',base+'../api/event-media/secret','https://other.com/app/app.js']){let intercepted=false;handlers.fetch({request:new Request(url),respondWith:()=>intercepted=true});assert.equal(intercepted,false,url)}
 let shell;handlers.fetch({request:new Request(base),respondWith:p=>shell=p});assert.equal(await(await shell).text(),'shell');
 let posted=false;handlers.fetch({request:new Request(base,{method:'POST'}),respondWith:()=>posted=true});assert.equal(posted,false);
});
test('Non-settling cache open or put cannot block an online catalog', {timeout:1000}, async()=>{
 const never=()=>new Promise(()=>{});
 for(const store of [{open:never},{open:async()=>({put:never})}]){
  let fetched=false;
  const result=await loadCatalog({base,storage:store,cacheTimeout:5,fetcher:async()=>{fetched=true;return Response.json({data})}});
  assert.equal(fetched,true);assert.equal(result.offline,false);assert.equal(result.saved,false);assert.deepEqual(result.data,data);
 }
});
test('Blocked cache reads do not leave an offline request waiting indefinitely',{timeout:1000},async()=>{
 await assert.rejects(loadCatalog({base,cacheTimeout:5,storage:{open:async()=>({match:()=>new Promise(()=>{})})},fetcher:async()=>{throw Error('offline')}}),/offline/);
});
test('Initial service worker activation does not reload or cancel the first catalog request',async()=>{
 const boot=read('dist/app/app.js').slice(read('dist/app/app.js').lastIndexOf('refresh();\ntry'));
 for(const hadController of [false,true]){
  const handlers={};let refreshed=0,reloaded=0;
  const serviceWorker={controller:hadController?{}:null,register:async()=>({addEventListener(){}}),addEventListener:(event,callback)=>handlers[event]=callback};
  vm.runInNewContext(boot,{refresh:()=>refreshed++,navigator:{serviceWorker},$:()=>({addEventListener(){}}),location:{reload:()=>reloaded++}});
  await Promise.resolve();assert.equal(refreshed,1);handlers.controllerchange();handlers.controllerchange();assert.equal(reloaded,hadController?1:0);
 }
});
test('Synchronous failure of service worker registration cannot stop the catalog',()=>{
 const boot=read('dist/app/app.js').slice(read('dist/app/app.js').lastIndexOf('refresh();\ntry'));let refreshed=0;
 vm.runInNewContext(boot,{refresh:()=>refreshed++,navigator:{serviceWorker:{register(){throw Error('storage unavailable')}}},$:()=>({addEventListener(){}})});assert.equal(refreshed,1);
});
test('Service worker cache rejection falls back to the network',async()=>{
 const handlers={};vm.runInNewContext(read('dist/app/sw.js'),{URL,setTimeout,clearTimeout,self:{location:{href:base+'sw.js'},addEventListener:(event,callback)=>handlers[event]=callback},caches:{open:async()=>{throw Error('storage')}},fetch:async()=>new Response('online')});
 let response;handlers.fetch({request:new Request(base),respondWith:p=>response=p});assert.equal(await(await response).text(),'online');
});
test('Public PWA has no admin controls or imports and escapes user-provided text',()=>{
 const html=read('dist/app/index.html'),js=read('dist/app/app.js');assert.doesNotMatch(html,/Administrar|Pantalla completa|panel\.js/);assert.doesNotMatch(js,/panel\.js|admin-state/);
 assert.equal(esc('<img src=x onerror="evil()">'), '&lt;img src=x onerror=&quot;evil()&quot;&gt;');assert.match(js,/esc\(m\.synopsis/);assert.match(js,/esc\(m\.title\)/);assert.match(html,/apple-touch-icon/);
});
test('Built Worker serves PWA directory, redirect, manifest MIME, scripts and icons securely',async()=>{
 execFileSync(process.execPath,['scripts/build-worker.mjs']);const {default:worker}=await import('../dist/server/index.js?pwa-test');
 for(const path of ['/app/','/app/index.html','/app/sw.js','/app/icon-192.png','/app/icon-512.png','/app/cinema-icon-192.png','/app/cinema-icon-512.png','/admin/','/admin/admin.js','/scripts/premiere-form.js']){const res=await worker.fetch(new Request('https://example.com'+path),{});assert.equal(res.status,200,path);assert.ok(res.headers.get('content-security-policy'));assert.ok((await res.arrayBuffer()).byteLength>0)}
 const redirect=await worker.fetch(new Request('https://example.com/app'),{});assert.equal(redirect.status,308);assert.equal(redirect.headers.get('location'),'https://example.com/app/');
 assert.equal(redirect.headers.get('X-Frame-Options'),'DENY');
 const option=(path,method)=>worker.fetch(new Request('https://example.com/api/'+path,{
  method:'OPTIONS',headers:{'Access-Control-Request-Method':method}}),{});
 const publicRead=await option('state','GET');assert.equal(publicRead.status,204);
 assert.equal(publicRead.headers.get('Access-Control-Allow-Origin'),'*');
 for(const [path,method] of [['state','POST'],['admin-state','GET'],['members','POST']]){
  const denied=await option(path,method);assert.equal(denied.status,403);
  assert.equal(denied.headers.has('Access-Control-Allow-Origin'),false);
  assert.equal(denied.headers.get('X-Content-Type-Options'),'nosniff');
 }
 const privateRead=await worker.fetch(new Request('https://example.com/api/me'),{});
 assert.equal(privateRead.headers.get('Cross-Origin-Resource-Policy'),'same-origin');
 assert.equal(privateRead.headers.get('Referrer-Policy'),'no-referrer');
 assert.equal(privateRead.headers.get('Cache-Control'),'no-store');
 const manifest=await worker.fetch(new Request('https://example.com/app/manifest.webmanifest'),{});assert.equal(manifest.headers.get('content-type'),'application/manifest+json');assert.equal((await worker.fetch(new Request('https://example.com/'),{})).status,200);
});
