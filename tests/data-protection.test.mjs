import test from 'node:test';
import assert from 'node:assert/strict';
import {api} from '../worker/api.js';
import {boundedBytes,publicCatalog} from '../worker/security.js';
import {previewEnvironment} from '../scripts/ops/preview-fixture.mjs';

// Direct calls only. The test origin and local identities are never used by the built Worker.
const root='https://cinema.example',owner='owner@example.com',staff='staff@example.org';
function setup(t){
 const {env,catalog}=previewEnvironment();
 t.after(()=>env.sql.close());
 const request=(path,{email=owner,body,method=body===undefined?'GET':'POST',headers={},base=root}={})=>
  new Request(base+path,{method,headers:{Origin:base,'Content-Type':'application/json',
   ...(email?{'oai-authenticated-user-id':'local-id','oai-authenticated-user-email':email}:{}),...headers},
   body:typeof body==='string'?body:JSON.stringify(body)});
 const call=(path,options)=>api(request(path,options),env,catalog,root);
 const member=async body=>(await call('/api/members',{body})).status;
 const audit=()=>env.sql.prepare('SELECT count(*) n FROM audit_log').get().n;
 const user=async()=> (await (await call('/api/me',{email:staff})).json()).user;
 return {env,catalog,call,request,member,audit,user};
}
const access={name:staff,role:'Consulta',active:true};

test('07 · Only the configured origin with complete identity can receive a private view',async t=>{
 const {call,request,env,catalog}=setup(t);
 for(const opts of [{email:null},{base:'https://other.example'},{headers:{Origin:'https://other.example'}},
  {headers:{'Sec-Fetch-Site':'cross-site'}},{headers:{'oai-authenticated-user-id':''}},{headers:{'oai-authenticated-user-email':''}}]){
  assert.equal((await call('/api/admin-state',opts)).status,403);
  assert.deepEqual(await (await call('/api/me',opts)).json(),{user:null,members:[]});
  assert.equal((await call('/api/state',opts)).status,200);
 }
 assert.equal((await api(request('/api/admin-state'),env,catalog)).status,403);
 assert.equal((await call('/api/admin-state')).status,200);
});

test('07 · Member activity and recognized roles are rechecked for every request',async t=>{
 const {env,user}=setup(t);
 const put=env.sql.prepare('INSERT OR REPLACE INTO members(email,role,active) VALUES(?,?,?)');
 for(const [role,active] of [['Consulta',0],['Consulta',2],['Desconocido',1]]){
  put.run(staff,role,active);assert.equal(await user(),null);
 }
 put.run(staff,'Programación',1);assert.equal((await user()).role,'Programación');
});

test('07 · The panel receives only data for the sections permitted by the role',async t=>{
 const {call,member,catalog,env}=setup(t);
 catalog.specialEvent={active:false,title:'Evento interno'};
 catalog.branding={socials:[],sponsors:[],background:{theme:'default'}};
 env.sql.prepare('UPDATE catalog SET payload=?,revision=2 WHERE id=1').run(JSON.stringify(catalog));
 assert.equal(await member(access),200);
 for(const [role,expected] of [['Programación',[3,0,1]],['Dulcería',[0,1,0]],['Consulta',[3,1,1]],['Administrador',[3,1,1]]]){
  assert.equal(await member({...access,id:staff,role}),200);
  const res=await call('/api/admin-state',{email:staff});
  assert.equal(res.headers.get('Cache-Control'),'no-store');
  const {data,revision}=await res.json();assert.equal(revision,2);
  assert.deepEqual(['movies','candy','upcoming'].map(k=>data[k].length),expected);
  assert.equal(!!data.presentation,['Programación','Administrador'].includes(role));
  for(const k of ['specialEvent','branding'])assert.equal(k in data,role==='Administrador');
  const {members}=await (await call('/api/me',{email:staff})).json();
  assert.equal(members.length,role==='Administrador'?1:0);
 }
});

test('07 · Duplicate sign-ups, stale edits and repeat removals never change access or audit counts',async t=>{
 const {member,audit,user}=setup(t);
 assert.equal(await member(access),200);
 assert.equal(await member({...access,name:staff.toUpperCase(),role:'Administrador'}),409);
 assert.equal((await user()).role,'Consulta');
 assert.equal(await member({...access,id:staff,active:false}),200);
 assert.equal(await user(),null);
 assert.equal(await member({id:staff,remove:true}),200);
 assert.equal(await member({...access,id:staff}),409);
 assert.equal(await member({id:staff,remove:true}),409);
 assert.equal(await user(),null);assert.equal(audit(),3);
});

test('07 · Invalid member targets and non-boolean removals cannot change a member or a movie',async t=>{
 const {member,audit,user,call,catalog}=setup(t);
 assert.equal(await member(access),200);
 for(const row of [{id:staff,remove:'false'},{...access,name:[staff]},{...access,name:owner.toUpperCase()},
  {...access,id:42},{...access,id:staff,name:'other@example.org'},{id:owner,remove:true}]){
  assert.equal(await member(row),400);
 }
 assert.equal((await call('/api/record',{body:{table:'movies',row:catalog.movies[0],remove:'false',revision:1}})).status,400);
 assert.equal((await user()).role,'Consulta');assert.equal(audit(),1);
 assert.equal((await (await call('/api/state')).json()).revision,1);
});

test('07 · Access change and its audit record roll back together on storage failure',async t=>{
 const {env,member,audit,user}=setup(t);
 env.sql.exec("CREATE TRIGGER stop_change BEFORE INSERT ON members BEGIN SELECT RAISE(ABORT,'simulated'); END;");
 t.mock.method(console,'error',()=>{});
 assert.equal(await member(access),500);
 assert.equal(await user(),null);assert.equal(audit(),0);
});

test('07 · Membership, event and branding size limits, strict JSON type and UTF-8',async t=>{
 const {request,call,env,catalog,audit}=setup(t);
 for(const [path,size] of [['members',4096],['event',16384],['branding',131072]]){
  const res=await call('/api/'+path,{body:' '.repeat(size+1)});assert.equal(res.status,413);
 }
 assert.equal((await call('/api/members',{body:access,headers:{'Content-Type':'application/json-extra'}})).status,415);
 const req=new Request(root+'/api/members',{method:'POST',headers:request('/api/me').headers,body:new Uint8Array([255])});
 assert.equal((await api(req,env,catalog,root)).status,400);assert.equal(audit(),0);
 assert.equal((await call('/api/members',{body:access,headers:{'Content-Type':'Application/JSON; charset=UTF-8'}})).status,200);
});

test('07 · A read-only user is rejected before the server reads restricted operations',async t=>{
 const {request,member,env,catalog}=setup(t);
 assert.equal(await member(access),200);
 for(const action of ['restore','members','record','event','presentation','branding','event-upload','image-upload/candy']){
  const req=request('/api/'+action,{email:staff,body:{}});
  assert.equal((await api(req,env,catalog,root)).status,403);
  assert.equal(req.bodyUsed,false);
 }
});

test('07 · Public output keeps nested showtimes, periods and links without internal annotations',t=>{
 const {catalog}=setup(t);
 const internal='private-annotation';
 const show={date:'2026-12-15',time:'18:00',room:'2'};
 catalog.movies[2].screenings=[{...show,internal}];catalog.movies[0].exhibition.internal=internal;
 const link={id:'a',name:'Ejemplo',url:'https://example.org',order:0,visible:true,internal};
 catalog.branding={background:{theme:'navidad',internal},socials:[link],sponsors:[{...link,id:'b',placement:'both'}]};
 const result=publicCatalog(catalog,{});
 assert.ok(!JSON.stringify(result).includes(internal));assert.ok(JSON.stringify(catalog).includes(internal));
 assert.deepEqual(result.movies[2].screenings,[show]);
 assert.deepEqual(result.movies[0].exhibition.times,catalog.movies[0].exhibition.times);
 assert.equal(result.branding.sponsors[0].placement,'both');
});

test('07 · Bounded chunked reads honor declared and streamed lengths and release the reader',async()=>{
 function input(length){
  const body=new ReadableStream({start(c){for(const chunk of [[1,2],[3,4]])c.enqueue(new Uint8Array(chunk));c.close()}});
  return new Request(root,{body,method:'POST',duplex:'half',headers:length?{'Content-Length':length}:{}});
 }
 for(const size of [undefined,'4'])assert.deepEqual([...await boundedBytes(input(size),4)],[1,2,3,4]);
 for(const [size,status] of [['3',400],['5',400],['7',413],['invalid',400],[undefined,413]]){
  const req=input(size);await assert.rejects(boundedBytes(req,size?6:3),e=>e.status===status);
  assert.equal(req.body.locked,false);
 }
});

test('07 · Only published media allow public reading, HEAD avoids the body and byte ranges work',async t=>{
 const {call,env}=setup(t);
 const key='00000000-0000-4000-8000-000000000001',path='/api/event-media/'+key;
 let gets=0;
 const meta={size:6,httpMetadata:{contentType:'video/mp4'}};
 env.BUCKET={head:async()=>meta,get:async()=>{gets++;return {...meta,body:new Uint8Array([1,2]),range:{offset:2,length:2}}}};
 assert.equal((await call(path,{email:null})).status,404);
 const preview=await call(path,{method:'HEAD'});
 assert.equal(preview.headers.get('Cross-Origin-Resource-Policy'),'same-origin');
 assert.equal(preview.headers.has('Access-Control-Allow-Origin'),false);assert.equal(gets,0);
 assert.equal((await call('/api/event',{body:{active:true,key,revision:1}})).status,200);
 const head=await call(path,{method:'HEAD',email:null});assert.equal(head.status,200);
 assert.equal(head.body,null);assert.equal(gets,0);
 const video=await call(path,{email:null,headers:{Range:'bytes=2-3'}});
 assert.equal(video.status,206);assert.equal(video.headers.get('Content-Range'),'bytes 2-3/6');
 assert.equal(video.headers.get('Access-Control-Allow-Origin'),'*');assert.equal(gets,1);
 assert.equal((await call('/api/event',{body:{active:false,revision:2}})).status,200);
 assert.equal((await call(path,{email:null})).status,404);assert.equal(gets,1);
 meta.httpMetadata.contentType='application/octet-stream';
 assert.equal((await call(path,{method:'HEAD'})).status,404);
 assert.equal((await call('/api/event',{body:{active:true,key,revision:3}})).status,400);
});
