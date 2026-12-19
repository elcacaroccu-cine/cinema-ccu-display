import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {day,populate} from '../scripts/central/rehearse.mjs';
import {venueStore} from '../scripts/central/venues.mjs';
import {directory,startUsers} from '../scripts/central/users.mjs';
import {distributionStore} from '../scripts/central/distribution.mjs';
import {cultureStore,formats} from '../scripts/central/culture.mjs';
import {rightsStore,seedExampleRights} from '../scripts/central/rights.mjs';
import {networkApp} from '../scripts/central/network.mjs';
import {networkSample} from '../scripts/central/network-sample.mjs';

const net='coordinacion',a='demo-a',b='demo-b',base={action:'save',entry:'',kind:'Ensayo',title:'La espera',
 author:'Equipo de sala',credits:'Cineclub',sources:'Apuntes de clase',tags:'Tiempo, montaje',body:'Primero.\n\nDespués.',
 starts:day,ends:day,film:'film-01:1',venue:'',offer:''};
function fixture(t){
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 let instant=day+'T18:00:00Z';
 const now=()=>new Date(instant),program=populate(db,null);
 venueStore(db,directory);
 const d=distributionStore(db,directory);
 rightsStore(db,d,program,{now});
 seedExampleRights(db);
 const c=cultureStore(db,d,{now});
 const app=networkApp(db,program,{now,culture:c,published:[a,b]});
 const get=(path='cultura.json')=>app.handle(new Request('http://localhost/red/'+path));
 const update=(store,scope,command)=>{
  const actor=scope?'admin-'+scope:net;
  return store.change(actor,scope,{requestId:randomUUID(),revision:store.view(actor,scope).revision,...command});
 };
 function save(fields={}){
  update(c,'',{...base,...fields});
  return c.view(net,'').items[0].entry;
 }
 const act=(entry,action='publish')=>update(c,'',{entry,action,confirm:'yes'});
 return {db,c,d,get,save,act,editor:data=>update(d,'',data),respond:(scope,offer)=>update(d,scope,{action:'accept',offer}),
  read:()=>c.audience([a,b]).readings,set:value=>{instant=value}};
}
test('16 · Each editorial format supports preview, publication and removal',t=>{
 const {save,act,read}=fixture(t);
 assert.equal(formats.length,7);
 for(const kind of formats){
  const entry=save({kind});
  assert.deepEqual(read(),[]);
  act(entry);
  assert.equal(read()[0].kind,kind);
  assert.equal(read()[0].body,base.body);
  act(entry,'withdraw');
  assert.deepEqual(read(),[]);
 }
});
test('16 · A pending edit leaves the previous publication and audience version intact',async t=>{
 const {save,act,read,get}=fixture(t);
 const entry=save();
 const first=await (await get()).json();
 assert.deepEqual(first.readings,[]);
 act(entry);
 const visible=await (await get()).json(),path='cultura.json?version='+visible.version;
 save({entry,title:'Borrador privado'});
 assert.equal(get(path).status,204);
 assert.equal(read()[0].title,base.title);
 act(entry);
 const result=await get(path).json();
 assert.equal(result.readings[0].title,'Borrador privado');
 assert.doesNotMatch(JSON.stringify(result),/coordinacion|request_id|created_at|film_id|edition|fingerprint|entry/);
 save({entry,title:'Edición futura'});
 act(entry,'withdraw');
 assert.deepEqual(read(),[]);
});
test('16 · Calendar follows each local zone and ignores visitor show dates',t=>{
 const {save,act,set,read,get}=fixture(t);
 act(save());
 set(day+'T06:30:00Z');
 assert.deepEqual(read()[0].sites,[a]);
 set('2027-01-19T06:30:00Z');
 assert.deepEqual(read()[0].sites,[b]);
 set('2027-01-19T07:00:00Z');
 assert.deepEqual(read(),[]);
 assert.throws(()=>get('cultura.json?dia='+day),{status:400});
 assert.throws(()=>get('cultura.json?version=1'),{status:400});
});
test('16 · No cross-site visibility, unknown destinations or draft disclosures',t=>{
 const {save,act,c,read}=fixture(t);
 act(save({venue:b}));
 assert.deepEqual(c.audience([a]).readings,[]);
 assert.deepEqual(read()[0].sites,[b]);
 assert.deepEqual(c.audience([]).sites,[]);
 assert.throws(()=>save({venue:'missing'}),{status:400});
 for(const actor of ['operador','visitante','admin-demo-a','fake']){
  assert.throws(()=>c.view(actor,''),{status:403});
  assert.throws(()=>c.change(actor,'',base),{status:403});
 }
 assert.throws(()=>c.view(net,a),{status:403});
});
test('16 · Cycles require an accepted destination, fixed revision and live delivery',t=>{
 const {save,act,read,editor,respond,d}=fixture(t);
 editor({action:'register',title:'El jardín',year:'2026'});
 const film=d.view(net,'').catalog.find(f=>f.title==='El jardín').film;
 editor({action:'send',films:[film,'film-01'],venues:[a,b],cycle:'Ríos'});
 const offer=d.view(net,'').offers[0].offer;
 const entry=save({offer});
 assert.throws(()=>act(entry),{status:409});
 respond(a,offer);
 act(entry);
 assert.deepEqual(read()[0].sites,[a]);
 assert.equal(read()[0].cycle,'Ríos');
 editor({action:'revise',film:'film-01',title:'Nueva edición',year:'2026'});
 assert.equal(read()[0].film,'El río de papel');
 assert.throws(()=>save({offer,film:'film-01:2'}),{status:400});
 respond(b,offer);
 assert.deepEqual(read()[0].sites,[a,b]);
 editor({action:'withdraw',offer,venue:a,confirm:'yes'});
 assert.deepEqual(read()[0].sites,[b]);
 editor({action:'withdraw',offer,venue:b,confirm:'yes'});
 assert.deepEqual(read(),[]);
});
test('16 · Duplicate requests, stale forms, malformed data and confirmation',t=>{
 const {c,save,read}=fixture(t);
 const cmd={...base,revision:0,requestId:'first'};
 const write=fields=>c.change(net,'',{...cmd,...fields});
 assert.deepEqual(write({}),write({}));
 assert.throws(()=>write({body:'Changed'}),{status:409});
 assert.throws(()=>write({requestId:'stale'}),{status:409});
 const entry=c.view(net,'').items[0].entry;
 assert.throws(()=>c.change(net,'',{entry,action:'publish',confirm:'no',revision:1,requestId:'second'}),{status:400});
 for(const data of [{extra:'x'},{body:'   '},{body:'x'.repeat(5001)},{title:'a\u0001b'},{film:'missing:1'},
  {author:''},{kind:'streaming'},{starts:'2027-02-30'},{ends:'2026-12-01'},{tags:'a'.repeat(161)}])
  assert.throws(()=>save(data),{status:400});
 assert.equal(c.view(net,'').revision,1);
 assert.deepEqual(read(),[]);
});
test('16 · Failed logging rolls back the text and the revision',t=>{
 const {db,c,save}=fixture(t);
 db.exec("CREATE TRIGGER stop BEFORE INSERT ON culture_log BEGIN SELECT RAISE(ABORT,'forced'); END");
 assert.throws(()=>save(),/forced/);
 assert.equal(c.view(net,'').items.length,0);
 assert.equal(c.view(net,'').revision,0);
});
test('16 · Editorial rights never expose a screening and never change the calendar version',async t=>{
 const {save,act,get,read,db}=fixture(t);
 db.exec("UPDATE exhibition_grants SET revoked_reason='Ensayo'");
 const before=await get('agenda.json').json();
 act(save());
 assert.equal(get('agenda.json?version='+before.version).status,204);
 assert.ok(before.sites.every(s=>s.cards.length===0));
 assert.equal(read().length,1);
});
test('16 · HTTP roles, input bounds, local origin and safe plain text',async t=>{
 const s=await startUsers({now:()=>new Date(day+'T18:00:00Z')});
 t.after(()=>s.close());
 function req(actor,path,body,origin=s.url){
  const headers={authorization:s.accounts.find(x=>x.name===actor).authorization};
  if(body)Object.assign(headers,{origin,'content-type':'application/x-www-form-urlencoded'});
  return fetch(s.url+path,{headers,body,method:body?'POST':'GET',redirect:'manual'});
 }
 const payload=new URLSearchParams({...base,revision:'0',requestId:'one',title:'<svg onload=run()>',
  body:'</textarea><script>run()</script>'+'á'.repeat(4600)});
 assert.equal((await req('visitante','/cultura')).status,403);
 assert.equal((await req('operador','/cultura',payload)).status,403);
 assert.equal((await req(net,'/cultura',payload,'https://invalid.test')).status,403);
 assert.equal((await req(net,'/cultura','x'.repeat(65537))).status,413);
 assert.equal((await req(net,'/derechos','x'.repeat(4097))).status,413);
 assert.equal((await req(net,'/cultura',payload)).status,303);
 const html=await (await req(net,'/cultura')).text();
 assert.doesNotMatch(html,/<script>|<svg/);
 assert.match(html,/&lt;svg/);
 assert.deepEqual((await (await req('visitante','/red/cultura.json')).json()).readings,[]);
 assert.equal((await req(net,'/red/cultura.json',payload)).status,413);
});
test('16 · Four deterministic readings and an independent three-day offline schedule',()=>{
 const html=networkSample({culture:true});
 assert.equal(html,networkSample({culture:true}));
 const sample=JSON.parse(html.match(/id="sample">(.*?)<\/script>/)[1]);
 assert.equal(sample.culture.readings.length,4);
 assert.deepEqual(sample.days.map(d=>d.sites.flatMap(s=>s.cards.flatMap(c=>c.times)).length),[6,4,3]);
 assert.doesNotMatch(html,/FICT-15|admin-demo|coordinacion|<iframe|<video|<script src=/);
});
