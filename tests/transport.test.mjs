import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync,writeFileSync,readFileSync,readdirSync,renameSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {environment} from './support.mjs';
import {makeArchive} from '../scripts/ops/export/archive.mjs';
import {recoveryRequest} from '../scripts/ops/export/service.mjs';
import {syntheticRestore} from '../scripts/ops/export/fixture.mjs';
import {exportAndCheck} from '../scripts/ops/export/reader.mjs';
import {unpack} from '../scripts/ops/export/unpack.mjs';

import {daily,recoverCopy,inbox,watch} from '../scripts/ops/continuity.mjs';
import {sha256} from '../scripts/ops/recovery.mjs';

const origin='https://example.invalid',root=origin+'/admin/resguardo/';
function harness(t){
 const env=environment(),data=new Map();
 t.after(()=>env.sql.close());
 env.BUCKET={
  head:async k=>data.get(k),
  put:async (key,body,opts)=>data.set(key,{...opts,key,body,size:body.length,etag:'a',version:'v1',arrayBuffer:async()=>body.buffer}),
  get:async k=>data.get(k),
  list:async ({cursor})=>{
   const start=Number(cursor||0);
   return {objects:[...data.values()].slice(start,start+1),truncated:start+1<data.size,cursor:String(start+1)};
  }
 };
 const config={origin,deadline:Date.now()+60000,page:'private',script:'script',privateFixture:null};
 const call=(section,params={},headers={},cfg=config)=>recoveryRequest(new Request(root+section,{method:'POST',
  headers:{'oai-authenticated-user-email':env.OWNER_EMAIL,'oai-authenticated-user-id':'test','Sec-Fetch-Site':'same-origin',
   Origin:origin,'Content-Type':'application/json','X-CCU-Recovery':'1',...headers},body:JSON.stringify(params)}),env,cfg);
 const post=async (section,params)=>{
  const r=await call(section,params);assert.equal(r.status,200);
  return section==='object'?new Uint8Array(await r.arrayBuffer()):r.json();
 };
 return {env,post,call,config,data};
}
const temporary=async fn=>{
 const map=new Map();
 await fn({write:(k,v)=>map.set(k,v),read:k=>map.get(k)});
};
const silent=()=>{};
test('02 · No credential, different principal, foreign origin or expired build cannot read the transport',async t=>{
 const {call,config,env}=harness(t);
 for(const headers of [{'oai-authenticated-user-id':''},{'oai-authenticated-user-email':'demo@example.invalid'},
  {Origin:'https://elsewhere.invalid'},{'Sec-Fetch-Site':'cross-site'},{'X-CCU-Recovery':'0'}]){
  assert.equal((await call('index',{},headers)).status,403);
 }
 assert.equal((await call('index',{},{},{...config,deadline:0})).status,403);
 assert.equal((await call('ensayo')).status,403);
 assert.equal(env.sql.prepare('SELECT count(*) n FROM catalog').get().n,0);
 const response=await call('index');
 assert.equal(response.headers.get('Cache-Control'),'private, no-store');
 assert.equal(response.headers.has('access-control-allow-origin'),false);
});
test('02 · Complete transport restores four SQLite tables, media metadata and an unreferenced object',async t=>{
 const {env,post}=harness(t);
 await syntheticRestore(env);
 await env.BUCKET.put('events/11111111-1111-4111-8111-111111111111',new Uint8Array([1,2,3]),{httpMetadata:{contentType:'image/png'}});
 const dir=mkdtempSync(join(tmpdir(),'ccu-check-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const input=join(dir,'input');
 for(const folder of [input,join(input,'media'),join(input,'datos')])mkdirSync(folder);
 const pack=async records=>{
  const result=await makeArchive(records);
  for(const [i,{name}] of records.entries())writeFileSync(join(input,name),await result.read(i));
  return result;
 };
 const out=await exportAndCheck(post,pack,temporary,silent,'ensayo');
 const destination=join(dir,'out');
 assert.equal(out.verified,7);
 assert.throws(()=>unpack(input,'0'.repeat(64),destination));
 const r=unpack(input,out.sha256,destination);
 assert.equal(r.integrity,'ok');assert.equal(r.media,2);
 assert.deepEqual(r.counts,{catalog:1,members:1,catalog_history:1,audit_log:1});
 assert.equal(JSON.parse(readFileSync(join(destination,'recuperado','media-inventory.json')))[0].customMetadata.scope,'synthetic');
 writeFileSync(join(input,'datos','members.json'),'[]');
 assert.throws(()=>unpack(input,out.sha256,join(dir,'other')));
});
test('02 · Changed inventory or absent referenced object prevents a verified copy',async t=>{
 const {env,data,post}=harness(t);await syntheticRestore(env);
 let calls=0;
 await assert.rejects(exportAndCheck(async(key,p)=>{
  if(key==='index'&&++calls===2)env.sql.exec('UPDATE members SET active=0');
  return post(key,p);
 },makeArchive,temporary,silent,'ensayo'),/Hubo cambios/);
 data.clear();
 await assert.rejects(exportAndCheck(post,makeArchive,temporary,silent,'ensayo'),/Faltan archivos/);
});
test('02 · Corruption after ZIP construction is caught during independent reread',async t=>{
 const {env,post}=harness(t);await syntheticRestore(env);
 const broken=async fn=>fn({write:()=>{},read:()=>new Uint8Array([1])});
 await assert.rejects(exportAndCheck(post,makeArchive,broken,silent,'ensayo'),/no coincide/);
});



async function offline(t){
 const setup=harness(t);
 await syntheticRestore(setup.env);
 const root=mkdtempSync(join(tmpdir(),'ccu112-transport-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 return {...setup,root,opts:{root,kind:'ensayo',post:setup.post}};
}
test('11.2 · Daily D1/R2 simulation verifies actual rows, media, object metadata and prior exports',async t=>{
 const {opts,root,env}=await offline(t);
 const key='images/candy/00000000-0000-4000-8000-000000000004';
 await env.BUCKET.put(key,new Uint8Array([1,2,3]),{httpMetadata:{contentType:'image/png'}});
 const receipt=await daily(opts);
 assert.equal(receipt.report.media,2);
 assert.equal(receipt.report.revision,2);
 assert.deepEqual(receipt.report.counts,{catalog:1,members:1,catalog_history:1,audit_log:1});
 const saved=join(root,'ensayo-'+receipt.day);
 const input=join(saved,'data');
 const copy=await daily({root,input,kind:'transport',expected:receipt.sha256});
 assert.deepEqual(receipt.report,copy.report);
 const target=join(root,'restore');
 recoverCopy(join(root,'transport-'+receipt.day),receipt.sha256,target);
 const files=JSON.parse(readFileSync(join(target,'recuperado','media-inventory.json')));
 assert.deepEqual(files.map(f=>f.key).includes(key),true);
 assert.equal(JSON.stringify(receipt).includes('@'),false);
});
test('11.2 · Missing candy, background or sponsor media prevents a complete copy',async t=>{
 const {env,opts,root}=await offline(t);
 const url=kind=>'/api/images/'+kind+'/00000000-0000-4000-8000-000000000003';
 const payload={movies:[],candy:[],upcoming:[]};
 for(const part of [{candy:[{poster:url('candy')}]},{branding:{background:{image:url('background')}}},{branding:{sponsors:[{logo:url('logo')}]}}]){
  env.sql.prepare('UPDATE catalog_history SET payload=?').run(JSON.stringify({...payload,...part}));
  await assert.rejects(daily(opts),/imagen referenciada/);
  assert.deepEqual(readdirSync(root),[]);
 }
});
test('11.2 · Inventory change aborts staging and allows a clean retry',async t=>{
 const {env,opts,post,root}=await offline(t);
 let calls=0;
 await assert.rejects(daily({...opts,post:(op,p)=>{
  if(op==='index'&&++calls===2)env.sql.exec('UPDATE members SET active=0');
  return post(op,p);
 }}),/Hubo cambios/);
 assert.deepEqual(readdirSync(root),[]);
 assert.ok((await daily(opts)).created);
});
test('11.2 · An expired transport, unrelated digest or damaged media is never a new daily recovery',async t=>{
 const {opts,root}=await offline(t);
 const receipt=await daily(opts),input=join(root,'ensayo-'+receipt.day,'data');
 const file=join(input,'inventario.json'),meta=JSON.parse(readFileSync(file));
 const attempt=expected=>daily({root,input,kind:'transport',expected});
 await assert.rejects(attempt('0'.repeat(64)),/Huella/);
 const expired=JSON.stringify({...meta,capturedAt:'2020-12-01T12:00:00.000Z'});
 writeFileSync(file,expired);
 await assert.rejects(attempt(sha256(expired)),/del día/);
 writeFileSync(file,JSON.stringify(meta));
 writeFileSync(join(input,meta.media[0].file),'torn');
 await assert.rejects(attempt(receipt.sha256),/Inventario/);
 assert.deepEqual(readdirSync(root),['ensayo-'+receipt.day]);
});

test('11.2 · The unattended inbox waits for independent proof, restores once, and leaves inputs intact',async t=>{
 const {root,opts}=await offline(t),r=await daily(opts);
 const from=join(root,'incoming'),proofs=join(root,'proofs');
 for(const dir of [from,proofs])mkdirSync(dir,{mode:0o700});
 renameSync(join(root,'ensayo-'+r.day,'data'),join(from,r.day));
 const source=inbox(from,proofs,root);
 assert.throws(()=>inbox(from,from,root)(r.day),/Separa/);
 let next;const events=[];
 const stop=watch(source,e=>events.push(e),{timer:fn=>{next=fn},clear:()=>{}});
 assert.equal(events[0].ok,false);
 writeFileSync(join(proofs,r.day+'.sha256'),r.sha256+'\n');
 await next();await next();stop();
 assert.equal(events.length,2);
 assert.equal(events[1].receipt.sha256,r.sha256);
 assert.equal(sha256(readFileSync(join(from,r.day,'inventario.json'))),r.sha256);
});

test('11.2 · Both transport generations rebuild identical data but a forged history fails',async t=>{
 const {root,opts}=await offline(t),r=await daily(opts);
 const src=join(root,'ensayo-'+r.day,'data'),manifest=join(src,'inventario.json');
 const meta=JSON.parse(readFileSync(manifest));
 const check=(source,name)=>{
  const body=JSON.stringify({...meta,source});
  writeFileSync(manifest,body);
  return unpack(src,sha256(body),join(root,name),{direct:true});
 };
 for(const version of ['sites-24','sites-29']){
  const report=check(version,version);
  assert.equal(report.integrity,'ok');
  assert.equal(report.source.kind,version);
  assert.deepEqual(report.counts,r.report.counts);
 }
 assert.throws(()=>check('unknown','outside'));
 meta.history.push(meta.history[0]);
 assert.throws(()=>check('sites-29','repeated'));
});
