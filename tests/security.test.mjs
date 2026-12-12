import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {api,validate} from '../worker/api.js';
import {mediaSignature,boundedBytes,validateRecord,publicCatalog} from '../worker/security.js';
import {secureResponse} from '../worker/headers.js';
import {environment} from './support.mjs';
const origin='https://cinema-ccu-display.diosdelcine.chatgpt.site',owner='owner@example.com';
const seed=JSON.parse(readFileSync(new URL('../dist/data/cartelera.json',import.meta.url)));
const req=(path,body,email=owner,site=origin)=>new Request(origin+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json',Origin:site}:{}),...(email?{'oai-authenticated-user-id':'test-'+email,'oai-authenticated-user-email':email}:{})},body:body?JSON.stringify(body):undefined});
const state=async(env,path='/api/admin-state',email=owner)=>(await api(req(path,undefined,email),env,seed)).json();
const change=(env,title,revision)=>api(req('/api/record',{table:'movies',row:{...seed.movies[0],title},revision}),env,seed);
test('history archives exact pre-change state; restore is authorized, audited, reversible and conflict-safe',async()=>{
 const env=environment();
 assert.equal((await change(env,'Primera edición',0)).status,200);
 assert.equal((await change(env,'Segunda edición',1)).status,200);
 const history=await state(env,'/api/history');assert.deepEqual(history.versions.map(x=>x.revision),[1,0]);assert.equal(history.versions[0].actor,owner);
 assert.equal((await api(req('/api/restore',{version:0,revision:1}),env,seed)).status,409);
 assert.equal((await api(req('/api/restore',{version:0,revision:2},null),env,seed)).status,403);
 await api(req('/api/members',{name:'editor@example.com',role:'Programación',active:true}),env,seed);
 assert.equal((await api(req('/api/history',undefined,'editor@example.com'),env,seed)).status,403);
 assert.equal((await api(req('/api/restore',{version:0,revision:2},'editor@example.com'),env,seed)).status,403);
 assert.equal((await api(req('/api/restore',{version:0,revision:2}),env,seed)).status,200);
 assert.deepEqual((await state(env)).data.movies,seed.movies);
 assert.equal((await api(req('/api/restore',{version:2,revision:3}),env,seed)).status,200);
 assert.equal((await state(env)).data.movies[0].title,'Segunda edición');
 assert.equal((await state(env,'/api/history')).audit.some(x=>x.action==='Restaurar versión 2'),true);
});
test('JSON backup restore validates before writing and does not replace members',async()=>{
 const env=environment();await change(env,'Actual',0);
 await api(req('/api/members',{name:'staff@example.com',role:'Dulcería',active:true}),env,seed);
 const bad=structuredClone(seed);bad.upcoming[0].date='2026-99-99';
 assert.equal((await api(req('/api/restore',{data:bad,revision:1}),env,seed)).status,400);
 assert.equal((await state(env)).revision,1);
 assert.equal((await api(req('/api/restore',{data:seed,revision:1}),env,seed)).status,200);
 assert.equal(env.sql.prepare('SELECT count(*) n FROM members').get().n,1);
 assert.equal(env.sql.prepare('SELECT count(*) n FROM catalog_history').get().n,2);
});
test('private catalog, history and membership are inaccessible anonymously; inactive content is absent publicly',async()=>{
 const env=environment(),db=structuredClone(seed);db.movies[0].active=false;db.candy[0].active=false;db.upcoming[0].active=false;db.movies[1].internalNote='private';db.specialEvent={active:false,key:'hidden-file',title:'Draft'};
 env.sql.prepare('INSERT INTO catalog(id,payload,revision) VALUES(1,?,1)').run(JSON.stringify(db));
 for(const path of ['/api/admin-state','/api/history'])assert.equal((await api(req(path,undefined,null),env,seed)).status,403);
 const pub=(await state(env,'/api/state',null)).data;
 assert.equal(pub.movies.length,db.movies.length-1);assert.equal(pub.candy.length,db.candy.length-1);assert.equal(pub.upcoming.length,db.upcoming.length-1);
 assert.equal(JSON.stringify(pub).includes('internalNote'),false);assert.deepEqual(pub.specialEvent,{active:false});
 assert.equal((await state(env)).data.movies.length,db.movies.length);
 assert.deepEqual((await state(env,'/api/me',null)),{user:null,members:[]});
});
test('server rejects malformed dates, arbitrary fields, bad types, duplicate screenings and unsafe URLs',()=>{
 const m=structuredClone(seed.movies[0]);validateRecord('movies',m);
 const cases=[{title:{}},{internalNote:'no'},{price:-10},{poster:'javascript:alert(1)'},{active:'true'},{trailer:'https://evil.example/watch?v=M7lc1UVf-VE'},{screenings:[{date:'2026-02-30',time:'17:00',room:'2'}]},{screenings:[{date:'2026-12-06',time:'25:00',room:'2'}]},{screenings:Array(2).fill({date:'2026-12-06',time:'17:00',room:'2'})}];
 for(const invalid of cases)assert.throws(()=>validateRecord('movies',{...m,...invalid}));
 assert.throws(()=>validateRecord('upcoming',{...seed.upcoming[0],date:{}}));
 assert.throws(()=>validate({...seed,movies:[m,m]}));
});
test('forged media type and encoded fake image rejected without storing or changing catalog',async()=>{
 const env=environment();let uploads=0;env.BUCKET={put(){uploads++}};
 for(const type of ['image/png','image/jpeg','video/mp4','video/webm']){
 const r=await api(new Request(origin+'/api/event-upload',{method:'POST',headers:{Origin:origin,'Content-Type':type,'oai-authenticated-user-id':'owner','oai-authenticated-user-email':owner},body:'<html>not media</html>'}),env,seed);assert.equal(r.status,415);
 }
 assert.equal(uploads,0);
 assert.equal((await api(req('/api/record',{table:'movies',row:{...seed.movies[0],poster:'data:image/png;base64,YWJj'},revision:0}),env,seed)).status,400);
 assert.equal((await state(env)).revision,0);
});
test('body byte limit applies even without Content-Length',async()=>{
 const request=new Request(origin,{method:'POST',body:new Uint8Array(20)});
 await assert.rejects(boundedBytes(request,10),e=>e.status===413);
 assert.equal((await boundedBytes(new Request(origin,{method:'POST',body:'123'}),10)).length,3);
});
test('unpublished event file is denied publicly; currently published file is served',async()=>{
 const env=environment(),key='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';let reads=0;
 env.BUCKET={async get(){reads++;return {body:new Uint8Array([1]),size:1,httpMetadata:{contentType:'image/png'}}}};
 assert.equal((await api(req('/api/event-media/'+key,undefined,null),env,seed)).status,404);assert.equal(reads,0);
 env.sql.prepare('INSERT INTO catalog(id,payload,revision) VALUES(1,?,1)').run(JSON.stringify({...seed,specialEvent:{active:true,key}}));
 const r=await api(req('/api/event-media/'+key,undefined,null),env,seed);assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');
});
test('security headers prohibit framing, inline scripts and objects without blocking supported media',()=>{
 const r=secureResponse(new Response('ok'));const csp=r.headers.get('Content-Security-Policy');
 assert.match(csp,/script-src 'self';/);assert.match(csp,/frame-ancestors 'none'/);assert.match(csp,/youtube-nocookie/);assert.equal(r.headers.get('X-Frame-Options'),'DENY');assert.equal(r.headers.get('X-Content-Type-Options'),'nosniff');
});
test('public interface omits admin and fullscreen; panel loads only via explicit admin URL',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');assert.doesNotMatch(html,/id="(?:admin|fullscreen)"/);
 const main=readFileSync(new URL('../dist/scripts/main.js',import.meta.url),'utf8'),entry=readFileSync(new URL('../dist/scripts/entry.js',import.meta.url),'utf8');assert.match(entry,/get\('admin'\)===\s*'1'/);assert.doesNotMatch(main,/panel\.js/);
 const event=readFileSync(new URL('../dist/scripts/special-event.js',import.meta.url),'utf8');assert.doesNotMatch(event,/Administrar|eventAdmin/);
});
test('history retention and audit pruning keep bounded recoverable versions',async()=>{
 const env=environment();for(let i=0;i<103;i++)assert.equal((await change(env,'Cambio '+i,i)).status,200);
 const rows=(await state(env,'/api/history')).versions;assert.equal(rows.length,100);assert.equal(rows[0].revision,102);assert.equal(rows.at(-1).revision,3);
});
test('catalog update and history snapshot are atomic if archival storage fails',async()=>{
 const env=environment();await change(env,'Conservar',0);
 env.sql.exec("CREATE TRIGGER fail_archive BEFORE INSERT ON catalog_history BEGIN SELECT RAISE(ABORT,'test storage failure'); END;");
 const r=await change(env,'No debe publicarse',1);assert.equal(r.status,500);
 assert.equal((await state(env)).data.movies[0].title,'Conservar');assert.equal((await state(env)).revision,1);
});
test('legacy IMDb references and Vimeo trailers remain editable without unsafe destinations',()=>{
 validateRecord('movies',{...seed.movies[0],tmdb:'https://www.imdb.com/es/title/tt17278206/',trailer:'https://vimeo.com/1178306116'});
 assert.throws(()=>validateRecord('movies',{...seed.movies[0],tmdb:'https://evil.example/'}));
});
test('D1 trigger-inclusive change counts report successful saves and concurrent lost writes correctly',async()=>{
 const env=environment();
 assert.equal((await change(env,'Guardado con respaldo',0)).status,200);
 assert.equal((await change(env,'Segundo guardado con respaldo',1)).status,200);
 assert.equal((await state(env)).revision,2);
 assert.equal((await state(env,'/api/history')).versions.length,2);
 const prepare=env.DB.prepare;
 let raced=false;
 env.DB.prepare=query=>{
  const stmt=prepare(query);
  if(query.startsWith('UPDATE catalog SET payload=')){
   const run=stmt.run;stmt.run=async()=>{if(!raced){raced=true;env.sql.exec('UPDATE catalog SET revision=revision+1 WHERE id=1')}return run()};
  }
  return stmt;
 };
 assert.equal((await change(env,'No sobrescribir',2)).status,409);
 assert.equal((await state(env)).data.movies[0].title,'Segundo guardado con respaldo');
});
