// Local stage 18 rehearsal. Never dispatch a request outside the imported Worker.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import code from './build.mjs';
import {localD1} from './fixture.mjs';
import {nextDay,localDay} from '../central/pages.mjs';
import {scenario,day} from '../central/rehearse.mjs';
import {initialize,centralStore,dayQuery} from '../central/store.mjs';

const lab=await import('data:text/javascript;base64,'+Buffer.from(code+
 '\nexport {initial,prepareCatalogs,obsRows,obsKey,digestLab};').toString('base64'));
const size=x=>Buffer.byteLength(JSON.stringify(x));
const now=()=>performance.now();
function stats(samples){
 const sorted=[...samples].sort((a,b)=>a-b);
 const rank=p=>Number(sorted[Math.ceil(sorted.length*p)-1].toFixed(3));
 return {samples:samples.length,p50ms:rank(.5),p95ms:rank(.95)};
}
function schedule(n,today,days=30){
 const template=lab.initial(today),start=nextDay(today,-days),end=nextDay(today,29);
 const state={...template,sites:[],offers:[],grants:[],shows:[],attendance:[]};
 for(let i=0;i<n;i++){
  const alias=i?'sede-'+String(i).padStart(4,'0'):'horizonte';
  state.sites.push({...template.sites[0],alias,name:'Cineclub '+alias});
  for(let j=0;j<2;j++){
   const offer=randomUUID(),grant=randomUUID();
   state.offers.push({...template.offers[j],id:offer,alias});
   state.grants.push({...template.grants[j],id:grant,offer,start,end,quota:Math.max(300,2*(days+30))});
   state.shows.push({...template.shows[j],id:randomUUID(),grant,start,end,
    times:j?['16:00','18:00']:['17:00','19:30']});
  }
 }
 return lab.prepareCatalogs(state);
}

async function sandbox(){
 const db=localD1(),origin='https://ensayo.invalid',user='demo-18',owner=await lab.digestLab(user);
 let reads=0;
 const DB={prepare(sql){
  if(sql.startsWith('SELECT rev, payload'))reads++;
  return db.prepare(sql);
 }};
 async function request(path,form){
  const headers={'oai-authenticated-user-id':user,origin,'X-CCU':'ensayo'};
  const response=await lab.default.fetch(new Request(origin+path,{headers,
   ...(form&&{method:'POST',body:new URLSearchParams(form)})}),{DB});
  return {status:response.status,body:await response.text()};
 }
 async function get(path,status=200){
  const res=await request(path);
  assert.equal(res.status,status,path);
  if(status===204)assert.equal(res.body,'');
  return res.body;
 }
 await get('/');
 return {get,request,reads:()=>reads,
  current:()=>db.prepare('SELECT rev,payload FROM lab_v1 WHERE owner=?').bind(owner).first(),
  seed:state=>db.prepare('UPDATE lab_v1 SET payload=?,rev=1 WHERE owner=?').bind(JSON.stringify(state),owner).run()};
}

async function attendance(box,state,today,days=30){
 const slots=lab.obsRows(state,'',nextDay(today,-days),nextDay(today,-1),today,0).reverse();
 assert.equal(slots.length,state.sites.length*4*days);
 const records=slots.map(r=>({...r,status:'held',count:45,capacity:100,revision:1}));
 const requiredBytes=size({...state,attendance:records});
 // Prefill to one slot before the predicted boundary, then use the real write path.
 let bytes=size(state),fit=0;
 for(const record of records){
  const delta=size(record)+(fit?1:0);
  if(bytes+delta>400000)break;
  bytes+=delta;
  fit++;
 }
 assert.ok(fit>0);
 await box.seed({...state,attendance:records.slice(0,fit-1)});
 function submit(r,rev){
  const query=new URLSearchParams({vista:'observatorio',perfil:'central',sede:r.alias,
   scope:r.alias,desde:r.date,hasta:r.date});
  return box.request('/guardar?'+query,{alias:r.alias,role:'central',rev,tab:'observatorio',
   op:'attendance',id:lab.obsKey(r),status:'held',capacity:100,count:45});
 }
 assert.equal((await submit(records[fit-1],1)).status,200);
 const last=await box.current();
 assert.equal(last.rev,2);
 assert.equal(Buffer.byteLength(last.payload),bytes);
 assert.deepEqual(JSON.parse(last.payload).attendance,records.slice(0,fit));
 let nextStatus=null;
 if(fit<records.length){
  const rejected=await submit(records[fit],2);
  assert.match(rejected.body,/capacidad/);
  assert.equal(rejected.status,413);
  nextStatus=rejected.status;
  assert.deepEqual(await box.current(),last);
 }
 return {requiredBytes,required:slots.length,fit,bytes,wholeDays:Math.floor(fit/(state.sites.length*4)),nextStatus};
}

const lobby=alias=>'/cartelera/'+alias+'/lobby/';
const version=body=>body.match(/data-version="(\w+)"/)[1];
const agenda='/red/agenda.json';
async function sample(fn,count){
 let body;
 const times=[];
 for(let i=-3;i<count;i++){
  const t=now();
  body=await fn();
  if(i>=0)times.push(now()-t);
 }
 return {...stats(times),bytes:Buffer.byteLength(body)};
}
async function audience(box,state,count){
 const {get}=box,n=state.sites.length;
 const network=JSON.parse(await get(agenda));
 assert.equal(network.sites.length,n);
 for(const site of network.sites){
  assert.equal(site.cards.length,2);
  assert.ok(site.cards.every(c=>c.times.length===2));
 }
 const checks=[];
 let sum=0;
 for(const {alias} of state.sites){
  const url=lobby(alias),html=await get(url);
  sum+=Buffer.byteLength(html);
  checks.push(url+'?version='+version(html));
 }
 const metrics={
  lobby:await sample(()=>get(lobby('horizonte')),count),
  unchanged:await sample(()=>get(checks[0],204),count),
  network:await sample(()=>get(agenda),count),
  networkUnchanged:await sample(()=>get(agenda+'?version='+network.version,204),count)
 };
 const before=box.reads(),burst=[];
 for(let i=0;i<5;i++){
  const start=now();
  await Promise.all([...checks,...checks].map(path=>get(path,204)));
  burst.push(now()-start);
 }
 const reads=box.reads()-before;
 assert.equal(reads,n*10);
 const polls=n*86400;
 return {...metrics,burst:{...stats(burst),clients:n*2,readsPerBurst:reads/5},
  projectedMonth:{polls,fullResponseBytes:sum*180,documentBytesRead:size(state)*polls}};
}

async function editing(box,state,count){
 function write(alias,j,rev,price){
  const {id,grant,start,end,times}=state.shows[2*j];
  return box.request('/guardar',{role:alias,alias,tab:'agenda',op:'show',id,grant,
   start,end,times:times.join(','),price,rev});
 }
 const path=lobby('horizonte'),neighbor=state.sites[1]?.alias;
 const other=neighbor&&lobby(neighbor)+'?version='+version(await box.get(lobby(neighbor)));
 let old=version(await box.get(path));
 const times=[];
 for(let i=1;i<=count;i++){
  const price=30+i%2,t=now();
  const res=await write('horizonte',0,i,price);
  assert.equal(res.status,200,res.body);
  const html=await box.get(path+'?version='+old);
  times.push(now()-t);
  const updated=version(html);
  assert.notEqual(updated,old);
  assert.ok(html.includes('$'+price));
  old=updated;
  if(other)await box.get(other,204);
 }
 const edits=state.sites.length>1?state.sites:[...state.sites,...state.sites];
 const results=await Promise.all(edits.map(({alias},i)=>write(alias,i%state.sites.length,count+1,40+i%2)));
 const winner=results.findIndex(x=>x.status===200);
 assert.ok(winner>=0);
 results.forEach((r,i)=>assert.equal(r.status,i===winner?200:409));
 const stored=await box.current();
 assert.equal(stored.rev,count+2);
 const shows=JSON.parse(stored.payload).shows;
 state.sites.forEach((_,i)=>{
  assert.equal(shows[i*2].price,i===winner%state.sites.length?40+winner%2:i===0?30+count%2:0);
  assert.deepEqual(shows[i*2+1],state.shows[i*2+1]);
 });
 return {writeThenRead:stats(times),sameRevision:results.length,conflicts:results.length-1};
}

// Separate control. This store manages screenings, not attendance.
function relational(n){
 const db=new DatabaseSync(':memory:');
 try{
  const {seed,entries}=scenario();
  const ctx=(venueId,revision,requestId)=>({venueId,principal:'admin-'+venueId,revision,requestId});
  seed.venues=Array.from({length:n},(_,i)=>{
   const venueId='demo-'+i;
   return {...seed.venues[0],venueId,name:'Cine '+i,
    members:[{principal:'admin-'+venueId,role:'Administrador',active:true}]};
  });
  initialize(db,seed);
  const s=centralStore(db,null);
  for(const {venueId} of seed.venues){
   for(let i=0;i<2;i++){
    const {program}=entries[i];
    s.createProgram(ctx(venueId,i,'alta-'+i),{...program,period:{
     ...program.period,start:day,end:nextDay(day,29),excludedDates:[],
     times:i?['16:00','18:00']:['17:00','19:30']}});
   }
  }
  const id='demo-0',before=s.state(id,day);
  assert.equal(s.state(id,day,before),null);
  const rows=()=>db.prepare('SELECT count(*) AS n FROM screenings').get().n;
  assert.equal(rows(),120*n);
  const plan=db.prepare('EXPLAIN QUERY PLAN '+dayQuery).all(id,day).map(r=>r.detail);
  assert.ok(plan.some(x=>/USING .*INDEX/.test(x)));
  const adjacent=n>1&&s.state('demo-1',day);
  const copy=s.backup(id,'admin-'+id);
  s.changeScreening(ctx(id,2,'cancel'),before.movies[0].screenings[0].screeningId,null);
  assert.notDeepEqual(s.state(id,day).movies,before.movies);
  const t=now();
  s.restore(ctx(id,3,'recover'),copy);
  const restoreMs=Number((now()-t).toFixed(3));
  assert.deepEqual(s.state(id,day),{...before,revision:4});
  assert.equal(rows(),120*n);
  if(adjacent)assert.deepEqual(s.state('demo-1',day),adjacent);
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
  return {screenings:rows(),manifestBytes:size(copy.manifest),restoreMs,
   databaseBytes:db.prepare('PRAGMA page_count').get().page_count*db.prepare('PRAGMA page_size').get().page_size};
 }finally{db.close()}
}

export async function measure(n,count=30){
 const today=localDay('America/Mexico_City',new Date());
 const state=schedule(n,today),box=await sandbox();
 await box.seed(state);
 const views=await audience(box,state,count);
 const edits=await editing(box,state,count);
 const reports=await attendance(box,state,today);
 const url=lobby('horizonte');
 const check=url+'?version='+version(await box.get(url));
 const filled=await sample(()=>box.get(check,204),count);
 const result={sites:n,baseBytes:size(state),views,edits,reports,filled,control:relational(n)};
 if(n===2)result.sixMonths=await attendance(box,schedule(n,today,180),today,180);
 return result;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const results=[];
  for(const n of [1,2,10,25,50])results.push(await measure(n));
  console.log(JSON.stringify({node:process.version,sqlite:process.versions.sqlite,
   workerSha256:createHash('sha256').update(code).digest('hex'),results},null,2));
 }catch(e){
  console.error(e.message.slice(0,300),e.stack.split('\n').filter(l=>l.includes('/scale.mjs:')).join('\n'));
  process.exitCode=1;
 }
}
