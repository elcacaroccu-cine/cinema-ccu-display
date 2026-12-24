import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {accessStore} from '../scripts/central/access.mjs';
import {venueStore} from '../scripts/central/venues.mjs';
import {populate,day,scenario} from '../scripts/central/rehearse.mjs';
import {directory,startUsers} from '../scripts/central/users.mjs';
import {venuePages,symbol} from '../scripts/central/pages.mjs';
import {sample} from '../scripts/central/pages-sample.mjs';

const a='demo-a',b='demo-b',actor='admin-demo-a',central='coordinacion';
const now=()=>new Date(day+'T18:00:00Z');
const request=path=>new Request('http://localhost'+path);
const ctx=revision=>({venueId:a,principal:actor,requestId:'test-'+revision,revision});
function fixture(t,clock=now){
 const db=new DatabaseSync(':memory:'),dir=mkdtempSync(join(tmpdir(),'ccu12-'));
 t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})});
 const program=populate(db,dir),access=accessStore(db,directory),settings=venueStore(db,directory);
 return {program,settings,access,...venuePages(db,program,access,{now:clock})};
}

test('12 · One film across rooms, editions, excluded dates and different prices',t=>{
 const {read}=fixture(t);
 const page=read(actor,a);
 assert.deepEqual(page.days,[day,'2027-01-19','2027-01-20']);
 assert.deepEqual(page.cards.map(c=>[c.room,c.version,c.price,c.times]),[
  ['Sala 2','Doblada',0,['16:00']],['Sala 1','Subtitulada',50,['17:00','19:30']]]);
 assert.deepEqual(read(actor,a,page.days[1]).cards.map(c=>c.room),['Sala 1']);
 assert.deepEqual(read(actor,a,page.days[2]).cards.map(c=>c.room),['Sala 2']);
 const second=read(central,b);
 assert.deepEqual(second.cards.map(c=>[c.price,c.times]),[[25,['18:00','20:00']]]);
 assert.equal(read(central,b,'2027-01-17').next,day);
 assert.equal(read(central,b,'2027-01-19').next,null);
});
test('12 · Local midnight and rollover follow each site',t=>{
 let time='2027-01-18T06:30:00Z';
 const {read}=fixture(t,()=>new Date(time));
 assert.equal(read(central,a).today,day);
 assert.equal(read(central,b).today,'2027-01-17');
 time='2027-01-18T07:00:00Z';
 assert.equal(read(central,b).today,day);
 time='2027-12-31T20:00:00Z';
 assert.deepEqual(read(central,a).days,['2027-12-31','2028-01-01','2028-01-02']);
});
test('12 · Two new venues in one club receive independent pages before and after scheduling',t=>{
 const {settings:s,program,read}=fixture(t);
 const data={action:'create',idKind:'worker',idValue:'000DEMO',revision:0,requestId:'one',club:'',newClub:'Nube',alias:'nube-sur',
  name:'Sede Sur',address:'Patio',manager:'apoyo',room:'1',capacity:'60',zone:'America/Mexico_City'};
 const {key}=s.change(central,'',data);
 const club=s.view(central).clubs.find(c=>c.name==='Nube').club_id;
 s.change(central,'',{...data,club,newClub:'',alias:'nube-dos',name:'Norte',revision:1,requestId:'two',manager:'visitante'});
 assert.equal(read('apoyo','nube-sur').cards.length,0);
 const roomId=s.view('apoyo',key).rooms[0].room_id;
 program.createProgram({venueId:key,principal:'apoyo',revision:0,requestId:'new'},{...scenario().entries[0].program,roomId});
 assert.equal(read('apoyo','nube-sur').cards.length,1);
 assert.equal(read('visitante','nube-dos').cards.length,0);
 assert.throws(()=>read('apoyo','nube-dos'),{status:404});
});
test('12 · Scoped posters expire on cancellation and never cross roles, dates or sites',async t=>{
 const {program,read,handle}=fixture(t);
 program.addImage(ctx(2),'poster','image/png',symbol);
 program.createProgram(ctx(3),{...scenario().entries[2].program,assetId:'poster',programId:'withart',individual:[{date:day,time:'10:00'}]});
 const path=read(actor,a).cards.find(c=>c.poster).poster;
 const response=handle('operador',request(path));
 assert.equal(response.headers.get('content-type'),'image/png');
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),symbol);
 assert.equal(read(central,a).cards.some(c=>c.poster),false);
 for(const [name,p] of [[actor,path.replace(day,'2027-01-19')],[central,path],[actor,path.replace(a,b)],['admin-demo-b',path.replace(a,b)]]){
  assert.throws(()=>handle(name,request(p)),{status:404});
 }
 const slot=program.state(a,day).movies.find(m=>m.id==='withart').screenings[0].screeningId;
 program.changeScreening(ctx(4),slot,null);
 assert.throws(()=>handle(actor,request(path)),{status:404});
});
test('12 · Unchanged reply, edit, reschedule, cancellation, revocation and private data',async t=>{
 const {handle,settings,program,access}=fixture(t);
 const get=(path='')=>handle('operador',request('/cartelera/demo-a/'+path));
 const original=await get().text();
 assert.doesNotMatch(original,/admin-demo|operador|screeningId|principal|requestId/);
 const version='?version='+original.match(/data-version="([a-f0-9]+)"/)[1];
 assert.equal(get(version).status,204);
 assert.equal(get('lobby/'+version).status,200);
 settings.change(actor,a,{action:'profile',name:'Sala & Arte',address:'Patio & Jardín',revision:0,requestId:'address'});
 assert.match(await get(version).text(),/Patio &amp; Jardín/);
 const slot=program.state(a,day).movies.find(m=>m.id==='p1').screenings[0].screeningId;
 program.changeScreening(ctx(2),slot,{date:day,time:'21:00'});
 assert.match(await get('lobby/').text(),/21:00/);
 program.changeScreening(ctx(3),slot,null);
 assert.doesNotMatch(await get().text(),/21:00/);
 access.change(a,actor,{target:'operador',action:'suspend',revision:0,requestId:'suspend'});
 assert.throws(()=>get(version),{status:404});
 assert.throws(()=>get('lobby/'),{status:404});
});
test('12 · Loopback server enforces read-only, authentication, scoped routing and restrictive headers',async t=>{
 const {url,accounts,close}=await startUsers({now});
 t.after(close);
 const path=url+'/cartelera/demo-a/';
 const headers={authorization:accounts.find(x=>x.name===actor).authorization};
 assert.equal((await fetch(path)).status,401);
 const response=await fetch(path,{headers});
 assert.equal(response.status,200);
 assert.equal(response.headers.get('cache-control'),'no-store');
 assert.match(response.headers.get('content-security-policy'),/default-src 'none'/);
 assert.match(await response.text(),/19:30/);
 for(const part of ['?fecha=2027-02-29','?fecha=','?fecha='+day+'&fecha='+day,'?actor=coordinacion','?version=1']){
  assert.equal((await fetch(path+part,{headers})).status,400,part);
 }
 for(const alias of [b,'no-existe','a%2Fb'])assert.equal((await fetch(url+'/cartelera/'+alias+'/',{headers})).status,404);
 assert.equal((await fetch(path,{headers:{...headers,origin:url},method:'POST',body:new URLSearchParams()})).status,405);
});
test('12 · Offline review is reproducible, self-contained and excludes administrative data',()=>{
 const html=sample();
 assert.equal(html,sample());
 assert.equal(html.match(/<template data-page=/g).length,12);
 assert.equal(html.match(/data:image/g).length,1);
 assert.doesNotMatch(html,/https?:|admin-demo|coordinacion|principal|password|<form/);
 assert.match(html,/default-src 'none'/);
});
