import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {networkApp,networkDocument} from '../scripts/central/network.mjs';
import {networkSample} from '../scripts/central/network-sample.mjs';
import {directory,startUsers} from '../scripts/central/users.mjs';
import {populate,day} from '../scripts/central/rehearse.mjs';
import {venueStore} from '../scripts/central/venues.mjs';
import {distributionStore} from '../scripts/central/distribution.mjs';
import {rightsStore,seedExampleRights} from '../scripts/central/rights.mjs';

const a='demo-a',b='demo-b',now=()=>new Date(day+'T18:00:00Z');
function fixture(t,published=[a,b],clock=now){
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 const program=populate(db,null);
 const settings=venueStore(db,directory);
 const d=distributionStore(db,directory);
 const app=()=>networkApp(db,program,{published,now:clock});
 assert.throws(app,{status:503});
 rightsStore(db,d,program,{now:clock});
 seedExampleRights(db);
 const {snapshot,handle}=app();
 const get=(path='')=>handle(new Request('http://localhost/red/agenda.json'+path));
 return {db,snapshot,get,settings};
}

test('15 · Only explicitly listed venues, even on creation in the same club',t=>{
 const {snapshot,settings}=fixture(t,[a,a,'missing']);
 settings.change('coordinacion','',{action:'create',idKind:'worker',idValue:'000DEMO',revision:0,requestId:'one',club:a,newClub:'',alias:'private',
  name:'Sede interna',address:'Patio',manager:'apoyo',room:'1',capacity:'60',zone:'America/Mexico_City'});
 assert.deepEqual(snapshot().sites.map(s=>s.alias),[a]);
 assert.deepEqual(fixture(t,[]).snapshot().sites,[]);
});
test('15 · One film, three cards and five times with independent admissions',t=>{
 const {snapshot}=fixture(t);
 const [x,y]=snapshot().sites;
 assert.deepEqual(x.cards.map(f=>[f.room,f.version,f.price,f.times]),[
  ['Sala 2','Doblada',0,['16:00']],['Sala 1','Subtitulada',50,['17:00','19:30']]]);
 assert.deepEqual(y.cards.map(f=>[f.price,f.times]),[[25,['18:00','20:00']]]);
 assert.equal(snapshot('1').sites[0].cards.length,1);
 assert.equal(snapshot('2').sites[0].cards[0].price,0);
 assert.equal(snapshot('2027-01-16').sites[1].next,day);
});
test('15 · Day boundaries, inclusive expiry and explicit dates',t=>{
 let date=day+'T06:30:00Z';
 const {snapshot}=fixture(t,[a,b],()=>new Date(date));
 assert.deepEqual(snapshot().sites.map(v=>v.date),[day,'2027-01-17']);
 assert.deepEqual(snapshot('1').sites.map(v=>v.date),['2027-01-19',day]);
 date='2027-01-19T06:30:00Z';
 assert.equal(snapshot(day).sites[1].cards.length,1);
 date='2027-01-19T07:00:00Z';
 assert.deepEqual(snapshot(day).sites[1].cards,[]);
 assert.equal(snapshot('2027-01-16').sites[1].next,null);
});
test('15 · Revocation invalidates the cursor and next date without changing venue B',async t=>{
 const {db,get,snapshot}=fixture(t);
 const initial=await get().json();
 const cursor='?version='+initial.version;
 assert.equal(get(cursor).status,204);
 assert.equal(get(cursor+'&dia=1').status,200);
 db.prepare("UPDATE exhibition_grants SET revoked_reason='Privado' WHERE venue_id=?").run(a);
 const value=await get(cursor).json();
 assert.notEqual(value.version,initial.version);
 assert.deepEqual(value.sites[0].cards,[]);
 assert.equal(snapshot('2027-01-16').sites[0].next,null);
 assert.deepEqual(initial.sites[1],value.sites[1]);
});
test('15 · Venue correction, room suspension and cancelled screenings are rechecked',async t=>{
 const {settings,get,db}=fixture(t);
 const v=(await get().json()).version;
 settings.change('admin-demo-a',a,{action:'profile',name:'Sede nueva',address:'Sala de arte',revision:0,requestId:'data'});
 const updated=await get('?version='+v).json();
 assert.equal(updated.sites[0].address,'Sala de arte');
 db.exec("UPDATE rooms SET enabled=0 WHERE room_id='r1'; UPDATE screenings SET cancelled=1 WHERE room_id='r2'");
 assert.ok((await get().json()).sites.every(s=>s.cards.length===0));
});
test('15 · Only allowlisted fields, no poster IDs or private grants',async t=>{
 const {get,db}=fixture(t);
 db.prepare('INSERT INTO assets VALUES(?,?,?,?,?)').run(a,'secret-poster','a'.repeat(64),'image/png',120);
 db.prepare('UPDATE programs SET asset_id=? WHERE venue_id=?').run('secret-poster',a);
 const result=await get().json();
 assert.deepEqual(Object.keys(result.sites[0]),['alias','name','club','address','zone','date','next','cards']);
 assert.deepEqual(Object.keys(result.sites[0].cards[0]),['title','year','minutes','room','version','price','times']);
 assert.doesNotMatch(JSON.stringify(result),/secret-poster|fixture-|principal|admin-demo|holder|reference|asset_id|grant_id|offer_id/);
});
test('15 · Reject unknown, duplicated or malformed parameters',t=>{
 const {get}=fixture(t);
 for(const q of ['dia=2027-02-29','dia=','dia=3','dia=0&dia=0','version=---','venue_id=demo-a','actor=coordinacion','dia=1999-99-99'])
  assert.throws(()=>get('?'+q),{status:400});
 assert.equal(get('?dia=2028-02-29').status,200);
});
test('15 · Authenticated visitor can read the network but not private pages or write',async t=>{
 const server=await startUsers({now});
 t.after(()=>server.close());
 const headers={authorization:server.accounts.find(x=>x.name==='visitante').authorization};
 const get=path=>fetch(server.url+path,{headers});
 assert.equal((await fetch(server.url+'/red/agenda.json')).status,401);
 assert.equal((await get('/cartelera/demo-a/')).status,404);
 assert.equal((await get('/derechos')).status,403);
 const app=await get('/red/');
 assert.match(app.headers.get('content-security-policy'),/manifest-src 'self'/);
 assert.doesNotMatch(await app.text(),/administrar|pantalla completa|derechos|\/sede\//i);
 for(const path of ['/red/','/red/agenda.json','/red/consulta.js','/red/estilo.css','/red/ccu.png']){
  const res=await get(path);
  assert.equal(res.status,200);
  assert.equal(res.headers.get('cache-control'),'no-store');
 }
 assert.equal((await get('/red/secret')).status,404);
 const post=await fetch(server.url+'/red/agenda.json',{method:'POST',headers:{...headers,origin:server.url,
  'content-type':'application/x-www-form-urlencoded'},body:'action=remove'});
 assert.equal(post.status,405);
 assert.equal((await (await get('/red/agenda.json')).json()).sites.length,2);
 const manifest=await (await get('/red/app.webmanifest')).json();
 for(const k of ['id','start_url','scope'])assert.equal(manifest[k],'./');
 for(const icon of manifest.icons){
  assert.match(icon.src,/^cinema-icon-(192|512).png$/);
  const png=Buffer.from(await (await get('/red/'+icon.src)).arrayBuffer());
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes);
 }
});
test('15 · Static example is deterministic, inert and independent of the server',()=>{
 const sample=networkSample();
 assert.equal(sample,networkSample());
 assert.doesNotMatch(sample,/FICT-15|fixture-|admin-demo|localhost|127\.0\.0\.1|<form|<script src=/);
 const data=JSON.parse(sample.match(/id="sample">(.*?)<\/script>/)[1]);
 assert.deepEqual(data.days.map(m=>m.sites.flatMap(v=>v.cards.flatMap(c=>c.times)).length),[6,4,3]);
 assert.ok(!networkDocument({title:'</script><img onerror=run()>'}).includes('</script><img onerror'));
});
