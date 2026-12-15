// Run from the repository root after node scripts/build-worker.mjs.
// No outgoing requests. Use the real public client, built Worker and an in-memory database.
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {runInNewContext} from 'node:vm';
import {previewEnvironment} from './preview-fixture.mjs';
import {loadCatalog,PUBLIC_API} from '../../dist/app/catalog.js';
import worker from '../../dist/server/index.js';

const base='https://test.invalid/app/';
async function sample(change){
 const {env,catalog}=previewEnvironment();
 let previous,full=0,empty=0,bytes=0,puts=0,reads=0;
 const durations=[],prepare=env.DB.prepare;
 env.DB.prepare=query=>{if(/^SELECT .* FROM catalog WHERE/i.test(query))reads++;return prepare(query)};
 const storage={open:async()=>({put:async()=>{puts++}})};
 const fetcher=async(url,options)=>{
  const start=performance.now();
  const res=await worker.fetch(new Request(new URL('/api/state'+new URL(url).search,base),options),env);
  const body=await res.arrayBuffer();
  durations.push(performance.now()-start);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'),'*');
  assert.equal(res.headers.get('Cache-Control'),'no-store');
  if(res.status===204){empty++;assert.equal(body.byteLength,0)}
  else{assert.equal(res.status,200);full++;bytes+=body.byteLength}
  return new Response(res.status===204?null:body,{status:res.status});
 };
 for(let i=0;i<31;i++){
  if(change&&i===15){
   // Both requests go directly to the local module with the same in-memory fixture.
   const origin=new URL(PUBLIC_API).origin;
   const beforeEdit=reads;
   const simulateEdit=site=>worker.fetch(new Request(site+'/api/record',{method:'POST',
    headers:{Origin:site,'Content-Type':'application/json','oai-authenticated-user-id':'test','oai-authenticated-user-email':env.OWNER_EMAIL},
    body:JSON.stringify({table:'candy',row:{...catalog.candy[0],price:35},revision:1})}),env);
   assert.equal((await simulateEdit(new URL(base).origin)).status,403);
   assert.equal((await simulateEdit(origin)).status,200);
   reads=beforeEdit; // measure only public requests
  }
  previous=await loadCatalog({base,fetcher,storage,previous});
  assert.equal(previous.offline,false);
  assert.equal(previous.data.candy[0].price,change&&i>=15?35:25);
 }
 env.sql.close();
 durations.sort((a,b)=>a-b);
 return {requests:durations.length,full,empty,bodyBytes:bytes,cachePuts:puts,publicCatalogSelects:reads,
  medianWorkerMs:+durations[15].toFixed(4),p95WorkerMs:+durations[29].toFixed(4)};
}
const handlers={};
const paths=[];
let install;
runInNewContext(readFileSync('dist/app/sw.js','utf8'),{URL,self:{location:{href:base+'sw.js'},skipWaiting(){},addEventListener:(name,fn)=>handlers[name]=fn},
 caches:{open:async()=>({addAll:async items=>{paths.push(...items)}})}});
handlers.install({waitUntil:p=>install=p});
await install;
const shellBytes=paths.reduce((total,item)=>total+statSync('dist/app/'+(item==='./'?'index.html':item)).size,0);
const bundle=readFileSync('dist/server/index.js');
console.log(JSON.stringify({node:process.version,workerSha256:createHash('sha256').update(bundle).digest('hex'),workerBytes:bundle.length,
 workerGzipBytes:gzipSync(bundle).length,shellRequests:paths.length,shellBytes,
 stable:await sample(false),oneEdit:await sample(true)},null,2));
