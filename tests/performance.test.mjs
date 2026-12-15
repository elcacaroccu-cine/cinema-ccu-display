import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import test from 'node:test';
import assert from 'node:assert/strict';
import {previewEnvironment} from '../scripts/ops/preview-fixture.mjs';
import {startSandbox} from '../scripts/ops/sandbox.mjs';
import {api} from '../worker/api.js';
import {loadCatalog,publicSnapshot,PUBLIC_API} from "../dist/app/catalog.js";

const base='https://test.invalid/app/';
const seed={movies:[],candy:[],upcoming:[]};
const state=(env,query='')=>api(new Request(new URL('/api/state'+query,base)),env,seed);

test('only an exact, unique positive revision may omit the public catalog',async t=>{
 const {env}=previewEnvironment();t.after(()=>env.sql.close());
 const full=await (await state(env)).json();
 for(const query of ['?since=2','?since=01','?since=1&since=1','?since=0','?since=1e0','?since=-1','?since=9007199254740992','?since=abc','?since=']){
  const response=await state(env,query);
  assert.equal(response.status,200,query);
  assert.deepEqual(await response.json(),full);
 }
 const unchanged=await state(env,'?since=1');
 assert.equal(unchanged.status,204);assert.equal(unchanged.body,null);
 assert.equal(unchanged.headers.get('Cache-Control'),'no-store');
 env.sql.exec('DELETE FROM catalog');
 for(const query of ['?since=1','?since=0']){
  const response=await state(env,query);
  assert.equal(response.status,200);assert.equal((await response.json()).revision,0);
 }
});

test('a match reads one row without returning payload to the Worker',async t=>{
 const {env}=previewEnvironment();t.after(()=>env.sql.close());
 const rows=[],prepare=env.DB.prepare;
 env.DB.prepare=query=>{
  const statement=prepare(query),first=statement.first;
  statement.first=async()=>{const row=await first();rows.push(row);return row};
  return statement;
 };
 assert.equal((await state(env,'?since=1')).status,204);
 assert.equal(rows.length,1);assert.equal(rows[0].payload,null);
});

test('HTTP sandbox carries revision and returns a filtered update immediately after editing',async t=>{
 const server=await startSandbox({fixture:true,fixtureAdmin:true});t.after(()=>server.close());
 const url=server.url+'/api/state',first=await (await fetch(url)).json();
 assert.equal((await fetch(url+'?since=1')).status,204);
 const r=await fetch(server.url+'/api/record',{method:'POST',headers:{Origin:server.url,'Content-Type':'application/json'},
  body:JSON.stringify({table:'candy',row:{...first.data.candy[0],active:false},revision:1})});
 assert.equal(r.status,200);
 const next=await (await fetch(url+'?since=1')).json();
 assert.equal(next.data.candy.length,0);assert.equal(next.revision,2);
 assert.equal((await fetch(url+'?since=2')).status,204);
 assert.equal((await fetch(server.url+'/api/admin-state?since=2')).status,200);
});

test('PWA revalidates anonymously without decoding, recaching or losing the date of the copy',async()=>{
 let opens=0,puts=0;
 const storage={open:async()=>{opens++;return {put:async()=>{puts++}}}};
 const first=await loadCatalog({base,storage,now:()=>101,fetcher:async()=>Response.json({data:seed,revision:7})});
 const next=await loadCatalog({base,storage,previous:first,now:()=>202,fetcher:async(url,opts)=>{
  assert.equal(url,PUBLIC_API+'?since=7');assert.equal(opts.credentials,'omit');assert.equal(opts.cache,'no-store');
  return {status:204,json:()=>assert.fail('no body')};
 }});
 assert.equal(next.offline,false);assert.equal(first.data,next.data);
 assert.equal(next.checkedAt,202);assert.equal(next.savedAt,101);
 assert.deepEqual([opens,puts],[1,1]);
});

test('a failed write and loss of network cannot roll the PWA back to a stale price',async()=>{
 const current={...seed,candy:[{price:42}]};
 const storage={open:async()=>({put:async()=>{throw Error('quota')},match:async()=>Response.json({data:seed,savedAt:1,revision:1})})};
 const previous=await loadCatalog({base,storage,fetcher:async()=>Response.json({data:current,revision:2})});
 assert.equal(previous.saved,false);
 const offline=await loadCatalog({base,storage,previous,fetcher:async()=>{throw Error('offline')}});
 assert.equal(offline.offline,true);assert.equal(offline.data.candy[0].price,42);
 const fresh=await loadCatalog({base,storage,previous:offline,fetcher:async url=>{
  assert.equal(url,PUBLIC_API);return Response.json({data:seed,revision:3});
 }});
 assert.equal(fresh.offline,false);assert.equal(fresh.revision,3);
});

test('missing, offline or invalid snapshots cannot authorize a 204',async()=>{
 for(const previous of [undefined,{data:seed,revision:0},{data:seed,revision:-1},{data:seed,revision:1,offline:true},{revision:1},{data:seed,revision:'1'}]){
  await assert.rejects(publicSnapshot({previous,fetcher:async url=>{
   assert.equal(url,PUBLIC_API);return new Response(null,{status:204});
  }}),/inválida/);
 }
});

test('a legacy 200 without revision keeps the original object until the content changes',async()=>{
 const previous={data:seed};
 const same=await publicSnapshot({previous,fetcher:async()=>Response.json(previous)});
 assert.equal(same,previous);
 const changed=await publicSnapshot({previous,fetcher:async()=>Response.json({data:{...seed,candy:[{price:35}]}})});
 assert.notEqual(changed,previous);assert.equal(changed.data.candy[0].price,35);
});

test('timeout bounds both a stalled fetch and a stalled body, allowing a retry', {timeout:1500},async()=>{
 const stall=()=>new Promise(()=>{});
 for(const fetcher of [stall,async()=>({ok:true,json:stall})]){
  await assert.rejects(publicSnapshot({fetcher,networkTimeout:10}),/agotado/);
 }
 assert.equal((await publicSnapshot({fetcher:async()=>Response.json({data:seed,revision:2})})).revision,2);
});

test('a special event starts and stops across consecutive conditional refreshes',async t=>{
 const server=await startSandbox({fixture:true,fixtureAdmin:true});t.after(()=>server.close());
 const fetcher=(url,opts)=>fetch(server.url+'/api/state'+new URL(url).search,opts);
 let previous=await publicSnapshot({fetcher});
 for(const active of [true,false]){
  const r=await fetch(server.url+'/api/event',{method:'POST',headers:{Origin:server.url,'Content-Type':'application/json'},
   body:JSON.stringify({active,revision:previous.revision,source:'youtube',title:'Prueba',youtubeUrl:'https://youtu.be/abcdefghijk'})});
  assert.equal(r.status,200);
  const next=await publicSnapshot({fetcher,previous});
  assert.equal(next.data.specialEvent.active,active);assert.equal(next.revision,previous.revision+1);
  previous=next;assert.equal(await publicSnapshot({fetcher,previous}),previous);
 }
});

test('lobby coalesces polls, waits in the background and updates the day without a new revision',async()=>{
 const code=readFileSync(new URL('../dist/scripts/main.js',import.meta.url),'utf8');
 const callbacks={},document={hidden:false,addEventListener:(name,callback)=>callbacks[name]=callback};
 let today='2026-12-15',poll,release,calls=0,renders=0;
 const snapshot={data:seed,revision:1};
 const setup={document,dates:()=>[today],dateList:[today],db:seed,$:()=>({}),addEventListener:document.addEventListener,
  setInterval:(fn,ms)=>{if(ms===30000)poll=fn},movie:()=>{renders++},candy(){},renderSpecialEvent(){},
  renderPresentation(){},eventActive:()=>false,trailer(){},
  publicSnapshot:async()=>{if(++calls===1)await new Promise(done=>{release=done});return snapshot}};
 runInNewContext(code.slice(code.indexOf('let snapshot,busy=')),setup);
 await poll();await callbacks.online();assert.equal(calls,1);
 release();await new Promise(resolve=>setImmediate(resolve));assert.equal(renders,1);
 document.hidden=true;await callbacks.visibilitychange();await poll();assert.equal(calls,1);
 document.hidden=false;await callbacks.visibilitychange();assert.equal(calls,2);assert.equal(renders,1);
 today='2026-12-16';await poll();assert.equal(renders,2);assert.equal(setup.dateList[0],today);
});
