import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,rmSync,writeFileSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {environment} from './support.mjs';
import {makeArchive} from '../scripts/ops/export/archive.mjs';
import {recoveryRequest} from '../scripts/ops/export/service.mjs';
import {syntheticRestore} from '../scripts/ops/export/fixture.mjs';
import {exportAndCheck} from '../scripts/ops/export/reader.mjs';
import {unpack} from '../scripts/ops/export/unpack.mjs';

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
