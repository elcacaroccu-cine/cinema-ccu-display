import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {populate,day} from '../scripts/central/rehearse.mjs';
import {venueStore} from '../scripts/central/venues.mjs';
import {accessStore} from '../scripts/central/access.mjs';
import {directory,startUsers} from '../scripts/central/users.mjs';
import {distributionStore} from '../scripts/central/distribution.mjs';
import {venuePages} from '../scripts/central/pages.mjs';

const net='coordinacion',a='demo-a',b='demo-b',op='operador',admin='admin-demo-a',other='admin-demo-b';
const film='film-01';
const send={action:'send',films:[film],cycle:'',venues:[a,b]};
function fixture(t){
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 const program=populate(db,null),access=accessStore(db,directory),venues=venueStore(db,directory);
 const {change,view}=distributionStore(db,directory);
 const changeAt=(actor,scope,c)=>change(actor,scope,{revision:view(actor,scope).revision,requestId:randomUUID(),...c});
 const central=c=>changeAt(net,'',c);
 const center=()=>view(net,'');
 const pages=venuePages(db,program,access);
 return {db,access,venues,program,pages,change,view,changeAt,central,center};
}
test('13 · A cycle pins ordered revisions, independent destinations and unchanged screens',t=>{
 const {db,central,center,changeAt,view,pages,program}=fixture(t);
 const before=[pages.read(admin,a,day),pages.read(other,b,day),program.state(a,day)];
 central({action:'register',title:'Horizonte de sal',year:'2026'});
 const second=center().catalog.find(c=>c.film!==film).film;
 central({...send,cycle:'Dos paisajes',films:[second,film]});
 const offer=center().offers[0].offer;
 central({action:'revise',title:'Horizonte de sal II',film:second,year:'2026'});
 central({...send,venues:[b],films:[second]});
 const inbox=view(op,a);
 assert.equal(inbox.offers.length,1);
 assert.deepEqual(inbox.offers[0].films.map(f=>f.title),['Horizonte de sal','El río de papel']);
 assert.equal(view(other,b).offers[0].films[0].version,2);
 assert.equal(inbox.offers[0].destinations.length,1);
 assert.doesNotMatch(JSON.stringify(inbox),/demo-b|Horizonte de sal II|coordinacion|admin-demo/);
 changeAt(op,a,{action:'accept',offer});
 changeAt(other,b,{action:'decline',offer});
 const bySite=()=>Object.fromEntries(center().offers[1].destinations.map(d=>[d.venue,[d.decision,d.withdrawn]]));
 assert.deepEqual(bySite(),{[a]:['accept',0],[b]:['decline',0]});
 central({action:'withdraw',offer,venue:a,confirm:'yes'});
 assert.deepEqual(bySite(),{[a]:['accept',1],[b]:['decline',0]});
 assert.deepEqual([pages.read(admin,a,day),pages.read(other,b,day),program.state(a,day)],before);
 assert.equal(db.prepare('SELECT count(*) n FROM distribution_log').get().n,7);
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
});
test('13 · A second site of the same club receives only explicitly addressed offers',t=>{
 const {central,center,changeAt,view,venues}=fixture(t);
 const key=venues.change(net,'',{action:'create',idKind:'worker',idValue:'000DEMO',revision:0,requestId:'new',club:a,newClub:'',
  alias:'otra',name:'Otra sala',address:'Patio',manager:'apoyo',room:'1',capacity:'60',zone:'America/Mexico_City'}).key;
 central({...send,venues:[key]});
 const offer=center().offers[0].offer;
 assert.equal(view(admin,a).offers.length,0);
 assert.throws(()=>changeAt(admin,a,{action:'accept',offer}),{status:404});
 assert.equal(view('apoyo',key).offers.length,1);
 changeAt('apoyo',key,{action:'accept',offer});
 assert.equal(center().offers[0].destinations[0].decision,'accept');
});
test('13 · Validate membership, ownership, forbidden roles and suspension even on replay',t=>{
 const {access,central,center,view,change}=fixture(t);
 central(send);
 const offer=center().offers[0].offer;
 for(const [actor,scope] of [[op,b],[net,a],[admin,b],[op,''],[admin,''],['desconocido','']]){
  assert.throws(()=>view(actor,scope),{status:403});
 }
 const c={action:'accept',offer,requestId:'x',revision:1};
 assert.throws(()=>change(net,'',c),{status:403});
 assert.throws(()=>change(op,a,{...send,requestId:'y',revision:1}),{status:403});
 assert.throws(()=>change(op,a,{...c,venue:b}),{status:400});
 change(op,a,c);
 access.change(a,admin,{action:'suspend',target:op,requestId:'stop',revision:0});
 assert.throws(()=>change(op,a,c),{status:403});
 assert.throws(()=>view(op,a),{status:403});
 access.change(a,admin,{action:'add',idKind:'worker',idValue:'000DEMO',target:'apoyo',requestId:'viewer',role:'Consulta',revision:1});
 assert.throws(()=>view('apoyo',a),{status:403});
});
test('13 · Atomic rollback for missing, repeated or oversized destinations and titles',t=>{
 const {central,db,center}=fixture(t);
 for(const item of [{films:[film,film],cycle:'Repetida'},{films:[film,'missing'],cycle:'Parcial'},
  {venues:[a,'unknown']},{venues:[a,a]},{films:[]},{venues:[]},{cycle:'Solo una'},
  {venues:Array.from({length:21},(_,i)=>'venue'+i)},{films:Array.from({length:11},(_,i)=>'film'+i)},
  {role:'Administrador'},{action:'toString'}]){
  assert.throws(()=>central({...send,...item}));
 }
 assert.throws(()=>central({action:'register',title:' el río de PAPEL ',year:'2026'}),{status:409});
 assert.throws(()=>central({action:'register',title:'',year:'2026'}),{status:400});
 assert.throws(()=>central({action:'revise',film,title:'Otro',year:'2026x'}),{status:400});
 assert.equal(center().revision,0);
 for(const table of ['offers','offer_films','deliveries','distribution_log']){
  assert.equal(db.prepare('SELECT count(*) n FROM '+table).get().n,0);
 }
});
test('13 · Repeated submissions, concurrent responses and withdrawal cannot overwrite history',t=>{
 const {central,center,change,changeAt,view}=fixture(t);
 const cmd={...send,revision:0,requestId:'retry'};
 assert.deepEqual(central(cmd),central(cmd));
 assert.throws(()=>central({...cmd,venues:[b]}),{status:409});
 const offer=center().offers[0].offer;
 const accept={action:'accept',revision:1,requestId:'same',offer};
 assert.deepEqual(change(op,a,accept),change(op,a,accept));
 assert.throws(()=>change(admin,a,{...accept,action:'decline'}),{status:409});
 assert.throws(()=>changeAt(admin,a,{action:'decline',offer}),{status:409});
 assert.throws(()=>central({action:'withdraw',offer,venue:b,confirm:'no'}),{status:400});
 central({action:'withdraw',offer,venue:b,confirm:'yes'});
 assert.throws(()=>change(other,b,accept),{status:409});
 assert.throws(()=>changeAt(other,b,{action:'accept',offer}),{status:409});
 assert.equal(view(other,b).offers[0].destinations[0].decision,null);
 assert.equal(center().offers.length,1);
});
test('13 · Authenticated forms, cross-origin denial, escaped content and no public metadata',async t=>{
 const {url,accounts,close}=await startUsers();
 t.after(close);
 const http=(actor,path,body,origin=url)=>fetch(url+path,{headers:{...(actor?{authorization:accounts.find(x=>x.name===actor).authorization}:{}),origin},
  method:body?'POST':'GET',body:body?new URLSearchParams(body):undefined,redirect:'manual'});
 const route='/distribucion';
 assert.equal((await http(null,route)).status,401);
 assert.equal((await http(admin,route)).status,403);
 assert.equal((await http(op,route+'/'+b)).status,403);
 const register={action:'register',title:'<script>Ensayo</script>',year:'2026',revision:'0',requestId:'register'};
 assert.equal((await http(net,route,register,'https://example.invalid')).status,403);
 assert.equal((await http(net,route,[...Object.entries(register),['title','otro']])).status,400);
 assert.equal((await http(net,route,register)).status,303);
 const page=await http(net,route);
 assert.equal(page.headers.get('cache-control'),'no-store');
 const html=await page.text();
 assert.match(html,/&lt;script&gt;Ensayo/);
 assert.doesNotMatch(html,/<script>/);
 assert.doesNotMatch(await (await http(admin,'/cartelera/demo-a/?fecha='+day)).text(),/Ensayo&lt;|distribucion/);
});
test('13 · New revisions invalidate unsent forms, accepted offers stay pinned and a ten-title cycle keeps its order',t=>{
 const {central,center,changeAt,view}=fixture(t);
 central(send);
 const old=center().offers[0].offer;
 changeAt(op,a,{action:'accept',offer:old});
 const stale=center().revision;
 central({action:'revise',film,title:'El río de papel restaurado',year:'2026'});
 assert.throws(()=>central({...send,revision:stale}),{status:409});
 assert.equal(view(op,a).offers[0].films[0].title,'El río de papel');
 for(let i=1;i<=9;i++)central({action:'register',title:'Corto '+i,year:'2026'});
 const titles=center().catalog.reverse();
 central({...send,films:titles.map(f=>f.film),cycle:'Miradas'});
 const movies=view(op,a).offers[0].films;
 assert.equal(movies.length,10);
 assert.deepEqual(movies.map(f=>f.title),titles.map(f=>f.title));
});
test('13 · Twenty venues receive the same reference without copying the movie',t=>{
 const {venues,central,center,db}=fixture(t);
 const sites=[a,b];
 for(let i=0;i<18;i++){
  const {key}=venues.change(net,'',{action:'create',idKind:'worker',idValue:'000DEMO',revision:i,requestId:'n'+i,club:a,newClub:'',
   alias:'prueba-'+i,name:'Sede '+i,address:'Patio',manager:'apoyo',room:'1',capacity:'60',zone:'America/Mexico_City'});
  sites.push(key);
 }
 central({...send,venues:sites});
 assert.equal(center().offers[0].destinations.length,20);
 assert.equal(db.prepare('SELECT count(*) n FROM offer_films').get().n,1);
});
