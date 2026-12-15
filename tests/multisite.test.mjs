// Stage 08 design rehearsal only. Each context is a disposable simulation of the
// current single-venue API. There is no router or database migration in production.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {previewEnvironment} from '../scripts/ops/preview-fixture.mjs';
import {columns,createBackup,restoreLocal} from '../scripts/ops/recovery.mjs';
import {api,validate} from '../worker/api.js';
import {groupScreenings,screeningsFor} from '../dist/scripts/screenings.js';
import {agendaCards} from '../dist/app/screenings.js';
import {loadCatalog} from '../dist/app/catalog.js';

const example=JSON.parse(readFileSync(new URL('../docs/examples/multisite.json',import.meta.url),'utf8'));
const [a,b]=example.venues;
const day='2027-01-18';
const actor='operador@example.invalid';
const origin='https://test.invalid';
const eventKey='11111111-1111-4111-8111-111111111111';

// Project only the fields in the existing contract. Do not infer film identity from a title.
function moviesFor({rooms,programs},films=example.films){
 return programs.map(p=>{
  const matches=films.filter(f=>f.filmId===p.filmId&&f.filmRevision===p.filmRevision);
  assert.equal(matches.length,1,'versión de obra ambigua o ausente');
  const room=rooms.find(r=>r.roomId===p.roomId)?.name;
  assert.ok(room,'sala fuera de sede');
  assert.notEqual(!!p.period,!!p.individual,'elegir periodo o funciones');
  const {title,year}=matches[0];
  return {id:p.programId,title,year,price:p.priceMxnCents/100,free:p.priceMxnCents===0,active:true,
   ...(p.period?{exhibition:{...structuredClone(p.period),room}}:
    {screenings:p.individual.map(s=>({...s,room}))})};
 });
}

function context(t,venue){
 const {env,catalog}=previewEnvironment();
 t.after(()=>env.sql.close());
 env.OWNER_EMAIL=venue.venueId+'@example.invalid';
 catalog.movies=moviesFor(venue);
 catalog.presentation.qrLabel=venue.name;
 catalog.candy[0].title='Producto '+venue.venueId;
 validate(catalog);
 env.sql.prepare('UPDATE catalog SET payload=? WHERE id=1').run(JSON.stringify(catalog));
 // Reset only synthetic initialization history to measure subsequent operations.
 env.sql.exec('DELETE FROM catalog_history; DELETE FROM audit_log');
 const call=(path,email,body)=>api(new Request(origin+'/api/'+path,{
  method:body?'POST':'GET',
  headers:{Origin:origin,'Content-Type':'application/json',...(email?{
   'oai-authenticated-user-email':email,'oai-authenticated-user-id':'fixture-'+email}:{})},
  body:body?JSON.stringify(body):undefined
 }),env,catalog,origin);
 const admin=(path,body)=>call(path,env.OWNER_EMAIL,body);
 const grant=role=>admin('members',{name:actor,active:true,role});
 const state=async()=> (await call('state')).json();
 return {env,admin,grant,state,call};
}

test('08 · One pinned film, three local programs and ten screenings grouped by venue and room',()=>{
 assert.equal(example.films.length,1);
 assert.equal(new Set(example.venues.map(v=>v.venueId)).size,2);
 const [ma,mb]=example.venues.map(v=>moviesFor(v));
 assert.deepEqual([...ma,...mb].map(m=>screeningsFor(m).length),[6,2,2]);
 assert.equal(groupScreenings(ma,'2027-01-19').length,1);
 const view=cards=>cards.map(c=>[c.room,c.times,c.price,c.free]);
 for(const [movies,expected] of [
  [ma,[['Sala 2',['16:00'],0,true],['Sala 1',['17:00','19:30'],50,false]]],
  [mb,[['Sala 1',['18:00','20:00'],25,false]]]
 ]){
  assert.deepEqual(view(groupScreenings(movies,day)),expected);
  assert.deepEqual(view(agendaCards(movies,[day])).sort(),[...expected].sort());
 }
});

test('08 · A later catalog revision or homonym cannot silently change a local program',()=>{
 const film=example.films[0],later={...film,filmRevision:2,title:'Título corregido'};
 const versions=[later,{...film,filmId:'otra',year:1991},film];
 assert.deepEqual(moviesFor(a,versions),moviesFor(a));
 assert.throws(()=>moviesFor(a,[later]),/obra/);
 assert.throws(()=>moviesFor(a,[film,film]),/ambigua/);
 assert.throws(()=>moviesFor({...a,rooms:b.rooms}),/sala/);
});

test('08 · A manager in A has no implicit privileges in B, including private files and recovery',async t=>{
 const x=context(t,a),y=context(t,b);
 assert.equal((await x.grant('Administrador')).status,200);
 for(const path of ['admin-state','history']){
  assert.equal((await x.call(path,actor)).status,200);
  assert.equal((await y.call(path,actor)).status,403);
 }
 const before=await y.state();
 for(const [path,body] of [['members',{name:'otro@example.invalid',role:'Administrador',active:true}],
  ['restore',{revision:1,data:(await x.state()).data}],['event',{active:false,revision:1}]]){
  assert.equal((await y.call(path,actor,body)).status,403);
 }
 assert.equal((await y.call('admin-state',x.env.OWNER_EMAIL)).status,403);
 assert.deepEqual(await y.state(),before);
 assert.deepEqual((await (await y.admin('history')).json()).audit,[]);
});

test('08 · The same operator has different local roles, revisions and history for matching IDs',async t=>{
 const x=context(t,a),y=context(t,b);
 await x.grant('Programación');await y.grant('Dulcería');
 const update=(site,table,row)=>site.call('record',actor,{revision:1,table,row});
 const movie={...(await x.state()).data.movies[0],price:60};
 const product={...(await y.state()).data.candy[0],price:37};
 assert.equal((await update(y,'movies',movie)).status,403);
 assert.equal((await update(x,'candy',product)).status,403);
 assert.equal((await update(x,'movies',movie)).status,200);
 assert.equal((await y.call('state?since=1')).status,204);
 assert.equal((await update(y,'candy',product)).status,200);
 assert.equal((await update(x,'movies',movie)).status,409);
 assert.equal((await x.state()).data.candy[0].price,25);
 assert.equal((await y.state()).data.movies[0].price,25);
 assert.equal((await y.state()).data.candy[0].price,37);
 const other=await y.state();
 assert.equal((await x.admin('restore',{version:1,revision:2})).status,200);
 assert.equal((await x.state()).data.movies[0].price,50);
 assert.equal((await x.state()).revision,3);
 assert.deepEqual(await y.state(),other);
 assert.equal((await (await y.admin('history')).json()).versions.length,1);
});

test('08 · Identical event keys in distinct storage contexts return only the selected local bytes',async t=>{
 const x=context(t,a),y=context(t,b);
 const path='event-media/'+eventKey;
 for(const [site,marker] of [[x,1],[y,2]]){
  await site.env.BUCKET.put('events/'+eventKey,new Uint8Array([marker]),{httpMetadata:{contentType:'image/png'}});
 }
 const activate=site=>site.admin('event',{active:true,title:'Ensayo',key:eventKey,revision:1});
 assert.equal((await activate(x)).status,200);
 assert.equal((await y.call(path)).status,404);
 assert.equal((await y.call(path,x.env.OWNER_EMAIL)).status,404);
 assert.equal((await activate(y)).status,200);
 for(const [site,marker] of [[x,1],[y,2]])assert.deepEqual([...new Uint8Array(await (await site.call(path)).arrayBuffer())],[marker]);
 assert.equal((await x.admin('event',{active:false,revision:2})).status,200);
 assert.equal((await x.call(path)).status,404);assert.equal((await y.call(path)).status,200);
});

test('08 · Separate app paths isolate same-revision public offline copies in a shared browser cache',async t=>{
 const rows=new Map(),storage={open:async()=>({
  put:async(k,r)=>rows.set(k,await r.text()),match:async k=>rows.has(k)?new Response(rows.get(k)):undefined
 })};
 const options=v=>({base:origin+'/s/'+v.venueId+'/app/',storage,indexed:null});
 const disconnected=async()=>{throw Error('sin conexión')};
 for(const venue of [a,b]){
  const site=context(t,venue);
  const copy=await loadCatalog({...options(venue),fetcher:()=>site.call('state')});
  assert.equal(copy.saved,true);assert.equal(copy.revision,1);
 }
 assert.equal(rows.size,2);
 for(const venue of [b,a]){
  const copy=await loadCatalog({...options(venue),fetcher:disconnected});
  assert.equal(copy.offline,true);assert.equal(copy.data.presentation.qrLabel,venue.name);
 }
 await assert.rejects(loadCatalog({...options({venueId:'unknown'}),fetcher:disconnected}),/sin conexión/);
});

test('08 · The same UTC instant can require different local dates for sites',()=>{
 const instant=new Date('2027-01-18T06:30:00Z');
 const date=v=>new Intl.DateTimeFormat('sv-SE',{timeZone:v.timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(instant);
 assert.equal(date(a),day);assert.equal(date(b),'2027-01-17');
});

test('08 · Independent synthetic archive recovers programs, roles, history and media without changing B',async t=>{
 const x=context(t,a),y=context(t,b),before=await y.state();
 await x.grant('Programación');
 const png=readFileSync(new URL('../dist/app/cinema-icon-180.png',import.meta.url));
 await x.env.BUCKET.put('events/'+eventKey,png,{httpMetadata:{contentType:'image/png'}});
 assert.equal((await x.admin('event',{active:true,title:'Ejemplo',key:eventKey,revision:1})).status,200);
 const root=mkdtempSync(join(tmpdir(),'ccu-design-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const tables=Object.fromEntries(Object.entries(columns).map(([table,fields])=>
  [table,x.env.sql.prepare('SELECT '+fields.join(',')+' FROM '+table).all()]));
 const snapshot={format:'cinema-ccu-snapshot-v1',source:{kind:'synthetic-fixture',venueId:a.venueId},
  capturedAt:new Date().toISOString(),consistent:true,gaps:[],tables,
  coverage:Object.fromEntries([...Object.keys(columns),'r2'].map(k=>[k,'complete'])),
  media:[{key:'events/'+eventKey,file:'media/event.png',contentType:'image/png'}]};
 const input=join(root,'input'),backup=join(root,'backup'),destination=join(root,'restored');
 mkdirSync(join(input,'media'),{recursive:true});
 writeFileSync(join(input,'snapshot.json'),JSON.stringify(snapshot));
 writeFileSync(join(input,'media/event.png'),(await x.env.BUCKET.get('events/'+eventKey)).body);
 createBackup(input,backup);
 const report=restoreLocal(backup,destination);
 assert.equal(report.source.venueId,a.venueId);
 assert.deepEqual(report.counts,{catalog:1,members:1,catalog_history:1,audit_log:2});
 const db=new DatabaseSync(join(destination,'catalog.sqlite'),{readOnly:true});
 try{
  const recovered=JSON.parse(db.prepare('SELECT payload FROM catalog').get().payload);
  assert.deepEqual(recovered.movies,moviesFor(a));
  assert.equal(db.prepare('SELECT role FROM members').get().role,'Programación');
 }finally{db.close()}
 assert.deepEqual(readFileSync(join(destination,'media/event.png')),png);
 assert.deepEqual(await y.state(),before);
});

test('08 · A reversible legacy mapping retains old IDs, separate rooms, individual slots and periods',t=>{
 const {env,catalog}=previewEnvironment();
 t.after(()=>env.sql.close());
 const original=structuredClone(catalog);
 original.movies.push({...original.movies[2],id:'another-id',screenings:[
  {date:day,time:'13:00',room:'1'},{date:day,time:'15:30',room:'Sala 2'}]});
 validate(original);
 // No confirmed identity match. Keep even homonyms separate until editorial review.
 const works=new Map();
 const rows=original.movies.map(({id,title,year,...rest})=>{
  const filmId=JSON.stringify([a.venueId,'movies',id]);
  works.set(filmId,{title,year});
  return {legacyId:id,filmId,local:structuredClone(rest)};
 });
 assert.equal(works.size,4);
 const recovered={...structuredClone(catalog),movies:rows.map(({legacyId,filmId,local})=>
  ({id:legacyId,...works.get(filmId),...local}))};
 validate(recovered);
 assert.deepEqual(recovered,original);
 assert.deepEqual(recovered.movies.flatMap(screeningsFor),original.movies.flatMap(screeningsFor));
 assert.deepEqual(groupScreenings(recovered.movies,day),groupScreenings(original.movies,day));
 assert.equal(groupScreenings(recovered.movies.filter(m=>m.id==='another-id'),day).length,2);
});
