// Local stage 18 rehearsal. Never dispatch a request outside the imported Worker.
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import code from './build.mjs';
import {saveVenueCopy,restoreVenueCopy} from './recovery.mjs';
import {localD1,seedLegacy} from './fixture.mjs';
import {nextDay,localDay} from '../central/pages.mjs';
import {scenario,day} from '../central/rehearse.mjs';
import {initialize,centralStore,dayQuery} from '../central/store.mjs';

const lab=await import('data:text/javascript;base64,'+Buffer.from(code+
 '\nexport {initial,prepareCatalogs,obsRows,obsKey,digestLab,readLab};').toString('base64'));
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

async function sandbox(state){
 let reads=0,bodies=0;
 const origin='https://ensayo.invalid',user='demo-18',owner=await lab.digestLab(user);
 const DB=localD1(sql=>{
  if(sql.startsWith('SELECT h.shared'))reads++;
  if(/^SELECT .*body FROM lab_/.test(sql))bodies++;
 });
 await seedLegacy(DB,owner,state);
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
 return {get,request,db:DB,owner,reads:()=>reads,bodies:()=>bodies,
  current:()=>lab.readLab(DB,owner)};
}

async function attendance(state,today,days=30){
 const box=await sandbox(state);
 try{
 const start=nextDay(today,-days),end=nextDay(today,-1);
 const slots=lab.obsRows(state,'',start,end,today,0).reverse();
 assert.equal(slots.length,state.sites.length*4*days);
 const records=slots.map(r=>({...r,status:'held',count:45,capacity:100,revision:1}));
 const requiredBytes=size({...state,attendance:records});
 function submit(r,rev){
  const query=new URLSearchParams({vista:'observatorio',perfil:'central',sede:r.alias,
   scope:r.alias,desde:r.date,hasta:r.date});
  return box.request('/guardar?'+query,{alias:r.alias,role:'central',rev,tab:'observatorio',
   op:'attendance',id:lab.obsKey(r),status:'held',capacity:100,count:45});
 }
 const {db,owner}=box;
 const t=now();
 for(const [i,row] of records.entries()){
  const res=await submit(row,i+1);
  assert.equal(res.status,200,res.body);
 }
 const insertMs=Number((now()-t).toFixed(2));
 const {s,rev}=await lab.readLab(db,owner,{reports:{start,end}});
 assert.equal(rev,records.length+1);
 const ordered=list=>list.sort((a,b)=>lab.obsKey(a).localeCompare(lab.obsKey(b)));
 assert.deepEqual(ordered(s.attendance),ordered([...records]));
 const csv=await box.get('/?vista=observatorio&csv=1&desde='+start+'&hasta='+end);
 assert.equal(csv.trim().split('\r\n').length,records.length+1);
 const alias=records[0].alias,copy=await saveVenueCopy(db,owner,alias);
 const neighbor=state.sites.find(v=>v.alias!==alias)?.alias;
 const other=neighbor&&await saveVenueCopy(db,owner,neighbor);
 assert.equal((await submit(records[0],rev)).status,200);
 assert.notEqual((await saveVenueCopy(db,owner,alias)).checksum,copy.checksum);
 await restoreVenueCopy(db,owner,alias,rev+1,copy);
 assert.equal((await saveVenueCopy(db,owner,alias)).data,copy.data);
 if(neighbor)assert.equal((await saveVenueCopy(db,owner,neighbor)).data,other.data);
 const url=lobby('horizonte');
 const check=url+'?version='+version(await box.get(url)),before=box.bodies();
 const filled=await sample(()=>box.get(check,204),30);
 assert.equal(box.bodies(),before);
 return {requiredBytes,required:slots.length,fit:s.attendance.length,wholeDays:days,
  insertMs,restoredReports:JSON.parse(copy.data).reports.length,filled};
 }finally{box.db.close()}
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
 const before=box.reads(),docs=box.bodies(),burst=[];
 for(let i=0;i<5;i++){
  const start=now();
  await Promise.all([...checks,...checks].map(path=>get(path,204)));
  burst.push(now()-start);
 }
 const reads=box.reads()-before;
 assert.equal(reads,n*10);
 assert.equal(box.bodies(),docs);
 const polls=n*86400;
 return {...metrics,burst:{...stats(burst),clients:n*2,versionQueries:reads/5,bodyQueries:(box.bodies()-docs)/5},
  projectedMonth:{polls,fullResponseBytes:sum*180,unchangedBodyQueries:0}};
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
 const n=state.sites.length;
 const conflicts=results.filter(r=>r.status===409).length;
 assert.equal(conflicts,n===1?1:0);
 assert.equal(results.filter(r=>r.status===200).length,n);
 const stored=await box.current();
 assert.equal(stored.rev,count+1+n);
 const shows=stored.s.shows;
 state.sites.forEach((_,i)=>{
  assert.equal(shows[i*2].price,40+(n===1?winner:i)%2);
  assert.deepEqual(shows[i*2+1],state.shows[i*2+1]);
 });
 return {writeThenRead:stats(times),sameRevision:results.length,conflicts};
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
 const state=schedule(n,today),box=await sandbox(state);
 try{
  const views=await audience(box,state,count);
  const edits=await editing(box,state,count);
  const reports=await attendance(state,today);
  const result={sites:n,baseBytes:size(state),views,edits,reports,control:relational(n)};
  if(n===2)result.sixMonths=await attendance(schedule(n,today,180),today,180);
  return result;
 }finally{box.db.close()}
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
