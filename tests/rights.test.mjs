import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {populate,day} from '../scripts/central/rehearse.mjs';
import {accessStore} from '../scripts/central/access.mjs';
import {venueStore} from '../scripts/central/venues.mjs';
import {distributionStore} from '../scripts/central/distribution.mjs';
import {directory,startUsers} from '../scripts/central/users.mjs';
import {venuePages} from '../scripts/central/pages.mjs';
import {rightsStore,seedExampleRights} from '../scripts/central/rights.mjs';

const net='coordinacion',a='demo-a',b='demo-b',op='operador',admin='admin-demo-a',other='admin-demo-b';
const film='film-01',date='2027-01-24';
const booking={action:'schedule',start:date,end:date,times:'17:00, 19:30',price:'50'};
function setup(t,{accept=true,site=a}={}){
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 let time=day+'T18:00:00Z';
 const now=()=>new Date(time);
 const program=populate(db,null),access=accessStore(db,directory);
 venueStore(db,directory);
 const distribution=distributionStore(db,directory);
 const rights=rightsStore(db,distribution,program,{now});
 const pages=venuePages(db,program,access,{now});
 const update=(s,actor,key,c)=>s.change(actor,key,{requestId:randomUUID(),revision:s.view(actor,key).revision,...c});
 const send=c=>update(distribution,net,'',c);
 send({action:'register',title:'Verano azul',year:'2026'});
 const second=distribution.view(net,'').catalog.find(f=>f.film!==film).film;
 send({action:'send',cycle:'Climas',films:[film,second],venues:[a,b]});
 const offer=distribution.view(net,'').offers[0].offer;
 const decide=(key,action)=>update(distribution,'admin-'+key,key,{action,offer});
 if(accept)decide(site,'accept');
 const issue={action:'issue',offer,venue:site,film,room:'r1',edition:'Subtitulada',start:date,end:'2027-01-26',
  admission:'paid',quota:'2',reference:'R-019',holder:'Entidad ficticia',confirm:'yes'};
 const change=c=>update(rights,net,'',c);
 const book=(grant,c={})=>update(rights,'admin-'+site,site,{...booking,grant,...c});
 const grant=(c={})=>{
  change({...issue,...c});
  return rights.view(net,'').grants.find(g=>g.reference===(c.reference??issue.reference)).grant;
 };
 return {program,db,access,rights,pages,change,issue,book,grant,decide,second,send,offer,set:d=>{time=d}};
}
test('14 · Only accepted destinations and the chosen cycle title, revision, room and edition are covered',t=>{
 const {pages,decide,grant,book,second,rights,program}=setup(t,{accept:false});
 assert.throws(()=>grant(),{status:409});
 decide(a,'accept');decide(b,'decline');
 assert.throws(()=>grant({venue:b}),{status:409});
 assert.throws(()=>grant({film:'foreign'}),{status:409});
 assert.throws(()=>grant({room:'foreign'}),{status:400});
 const key=grant({film:second,room:'r2',edition:'Versión original'});
 assert.deepEqual(pages.read(op,a,date).cards,[]);
 book(key);
 const {cards}=pages.read(op,a,date);
 assert.equal(cards.length,1);
 assert.equal(cards[0].title,'Verano azul');
 assert.equal(cards[0].room,'Sala 2');
 assert.equal(cards[0].version,'Versión original');
 assert.deepEqual(cards[0].times,['17:00','19:30']);
 assert.equal(program.state(a,date).movies[0].filmId,second);
 assert.equal(rights.view(op,a).grants[0].state,'Cupo agotado');
 assert.deepEqual(pages.read(other,b,date).cards,[]);
});
test('14 · Dates, admission, holder, quota, duplicate references and atomic rollback',t=>{
 const {db,rights,grant,book,program}=setup(t);
 for(const c of [{end:'2027-02-29'},{start:'2027-01-28'},{holder:''},{reference:''},{confirm:'no'},
  {quota:''},{quota:'0'},{quota:'10001'},{admission:'unknown'}])assert.throws(()=>grant(c),{status:400});
 const key=grant(),before=program.state(a,date);
 assert.throws(()=>grant({reference:'r-019',edition:'Otra versión'}),{status:409});
 assert.equal(db.prepare("SELECT count(*) n FROM editions WHERE label='Otra versión'").get().n,0);
 for(const c of [{start:day},{end:'2027-01-27'},{times:'25:00'},{times:'12:00,12:00'},{price:'0'},
  {price:'12.005'},{times:'10:00,11:00,12:00,13:00,14:00,15:00'}])assert.throws(()=>book(key,c),{status:400});
 assert.throws(()=>book(key,{end:'2027-01-25'}),{status:409});
 assert.deepEqual(program.state(a,date),before);
 assert.equal(rights.view(op,a).grants[0].used,0);
 book(key,{times:'10:00'});
 assert.throws(()=>book(key,{times:'10:00'}),{status:409});
 assert.equal(rights.view(op,a).grants[0].used,1);
 book(key,{times:'16:00'});
 assert.throws(()=>book(key,{times:'18:00'}),{status:409});
 assert.equal(db.prepare('SELECT count(*) n FROM rights_debits').get().n,2);
});
test('14 · Free admission, inclusive endpoints, unlimited quota and no automatic consumption rollback',t=>{
 const {grant,book,pages,rights,program}=setup(t);
 const key=grant({admission:'free',quota:'unlimited'});
 assert.throws(()=>book(key),{status:400});
 book(key,{end:'2027-01-26',price:'0'});
 assert.equal(rights.view(op,a).grants[0].used,6);
 assert.equal(pages.read(op,a,'2027-01-26').cards[0].price,0);
 const state=program.state(a,date),slots=state.movies[0].screenings;
 const ctx={venueId:a,principal:op,revision:state.revision,requestId:'move'};
 program.changeScreening(ctx,slots[0].screeningId,{date:'2027-01-28',time:'21:00'});
 program.changeScreening({...ctx,revision:state.revision+1,requestId:'cancel'},slots[1].screeningId,null);
 assert.deepEqual(pages.read(op,a,'2027-01-28').cards,[]);
 assert.deepEqual(pages.read(op,a,date).cards,[]);
 assert.equal(rights.view(op,a).grants[0].used,6);
});
test('14 · Revocation blocks next-date hints and both screens, including after restoring the local schedule',t=>{
 const {program,grant,book,change,rights,pages}=setup(t);
 const key=grant({quota:'5'});book(key);
 const backup=program.backup(a,admin);
 assert.equal(pages.read(op,a,day).next,date);
 assert.throws(()=>change({action:'revoke',grant:key,reason:'',confirm:'yes'}),{status:400});
 change({action:'revoke',grant:key,reason:'Retiro del titular',confirm:'yes'});
 assert.equal(rights.view(op,a).grants[0].state,'Revocada');
 assert.throws(()=>book(key),{status:409});
 program.restore({venueId:a,principal:admin,revision:backup.manifest.revision,requestId:'back'},backup);
 assert.equal(pages.read(op,a,day).next,null);
 assert.deepEqual(pages.read(op,a,date).cards,[]);
 assert.ok(program.state(a,date).movies.length);
 assert.equal(rights.view(net,'').log.length,3);
});
test('14 · Withdrawal invalidates the accepted offer and arbitrary unlicensed programs stay private',t=>{
 const {send,offer,grant,book,rights,pages,program}=setup(t);
 const key=grant({quota:'unlimited'});book(key);
 send({action:'withdraw',offer,venue:a,confirm:'yes'});
 assert.equal(rights.view(op,a).grants[0].state,'Propuesta retirada');
 assert.throws(()=>book(key),{status:409});
 assert.deepEqual(pages.read(op,a,date).cards,[]);
 assert.ok(program.state(a,day).movies.length);
 assert.deepEqual(pages.read(op,a,day).cards,[]);
});
test('14 · Same instant in Puebla and Hermosillo, expiration at local midnight',t=>{
 const {set,grant,book,rights,pages}=setup(t,{site:b});
 const key=grant({quota:'unlimited',end:date});
 book(key);
 set('2027-01-25T06:30:00Z');
 assert.equal(rights.view(other,b).grants[0].state,'Vigente');
 assert.equal(pages.read(other,b,date).cards.length,1);
 set('2027-01-25T07:00:00Z');
 assert.equal(rights.view(other,b).grants[0].state,'Vencida');
 assert.deepEqual(pages.read(other,b,date).cards,[]);
 assert.throws(()=>book(key),{status:409});
});
test('14 · Idempotent reservations, stale forms, revoked access and no disclosure across sites',t=>{
 const {grant,rights,issue,access}=setup(t);
 const key=grant({quota:'unlimited'});
 const c={...booking,grant:key,requestId:'reserve',revision:rights.view(op,a).revision};
 assert.throws(()=>rights.change(op,a,{...issue,requestId:'fake',revision:1}),{status:403});
 assert.throws(()=>rights.change(net,'',c),{status:403});
 assert.throws(()=>rights.view(op,b),{status:403});
 assert.throws(()=>rights.change(other,b,{...c,revision:0}),{status:404});
 assert.throws(()=>rights.change(op,a,{...c,room:'r2'}),{status:400});
 assert.deepEqual(rights.change(op,a,c),rights.change(op,a,c));
 assert.throws(()=>rights.change(op,a,{...c,price:'99'}),{status:409});
 assert.throws(()=>rights.change(admin,a,{...c,requestId:'other'}),{status:409});
 assert.doesNotMatch(JSON.stringify(rights.view(op,a)),/R-019|Entidad ficticia|demo-b/);
 access.change(a,admin,{action:'suspend',target:op,requestId:'stop',revision:0});
 assert.throws(()=>rights.change(op,a,c),{status:403});
});
test('14 · HTTP access and private routes do not expose grant metadata',async t=>{
 const s=await startUsers({now:()=>new Date(day+'T18:00:00Z')});t.after(s.close);
 const get=(actor,path)=>fetch(s.url+path,{headers:actor?{authorization:s.accounts.find(x=>x.name===actor).authorization}:{}});
 assert.equal((await get(null,'/derechos')).status,401);
 assert.equal((await get(admin,'/derechos')).status,403);
 assert.equal((await get(op,'/derechos/demo-b')).status,403);
 assert.equal((await get(net,'/derechos/demo-a')).status,403);
 const page=await get(op,'/derechos/demo-a');
 assert.equal(page.headers.get('cache-control'),'no-store');
 assert.doesNotMatch(await page.text(),/Titular o distribuidora|Folio y partida/);
 const lobby=await (await get(op,'/cartelera/demo-a/lobby/')).text();
 assert.match(lobby,/19:30/);
 assert.doesNotMatch(lobby,/fixture-|derechos|folio/i);
});
test('14 · Seed rights are strictly in-memory and unrelated to later reservations',t=>{
 const {db,pages}=setup(t);seedExampleRights(db);
 assert.equal(pages.read(op,a,day).cards.length,2);
 assert.equal(pages.read(other,b,day).cards.length,1);
 assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);
});

test('14 · Revocation also removes the exact poster and prevents the previous version replying 204',async t=>{
 const {db,program,grant,book,change,pages}=setup(t);
 const key=grant();
 book(key);
 const {symbol}=await import('../scripts/central/pages.mjs');
 const {sha256}=await import('../scripts/ops/recovery.mjs');
 const handle=path=>pages.handle(op,new Request('http://localhost'+path));
 // Attach a synthetic poster without changing the public artwork or catalog.
 db.prepare('INSERT INTO assets VALUES(?,?,?,?,?)').run(a,'poster',sha256(symbol),'image/png',symbol.length);
 db.prepare("UPDATE programs SET asset_id='poster' WHERE program_id IN (SELECT program_id FROM rights_debits WHERE grant_id=?)").run(key);
 let reads=0;
 program.image=()=>{reads++;return symbol};
 const path='/cartelera/'+a+'/?fecha='+date;
 const poster=pages.read(op,a,date).cards[0].poster;
 const version=(await handle(path).text()).match(/data-version="([a-f0-9]+)"/)[1];
 assert.equal(handle(poster).status,200);
 assert.equal(handle(path+'&version='+version).status,204);
 change({action:'revoke',grant:key,reason:'Fin',confirm:'yes'});
 assert.equal(handle(path+'&version='+version).status,200);
 assert.throws(()=>handle(poster),{status:404});
 assert.equal(reads,1);
});
test('14 · An editorial revision cannot silently inherit prior rights',t=>{
 const {program,grant,book,pages,send}=setup(t);
 const key=grant();
 book(key);
 send({action:'revise',film,title:'Revisión nueva',year:'2026'});
 const current=program.state(a,date);
 assert.equal(pages.read(op,a,date).cards.length,1);
 program.acceptRevision({venueId:a,principal:admin,revision:current.revision,requestId:'accept2'},current.movies[0].id,2);
 assert.equal(pages.read(op,a,date).cards.length,0);
});

test('14 · A debit failure rolls back the schedule, local revision, capacity and audit together',t=>{
 const {grant,book,db,program,rights}=setup(t);
 const key=grant(),before=program.state(a,date);
 db.exec("CREATE TRIGGER fail_debit BEFORE INSERT ON rights_debits BEGIN SELECT RAISE(ABORT,'simulated debit failure'); END");
 assert.throws(()=>book(key),/simulated debit failure/);
 assert.deepEqual(program.state(a,date),before);
 assert.equal(rights.view(op,a).grants[0].used,0);
 assert.equal(rights.view(net,'').log.length,1);
 db.exec('DROP TRIGGER fail_debit');
 book(key);
 assert.equal(rights.view(op,a).grants[0].used,2);
});
test('14 · Offline walkthrough is reproducible and contains no server keys or forms',async()=>{
 const {rightsSample}=await import('../scripts/central/rights-sample.mjs');
 const html=rightsSample();
 assert.equal(html,rightsSample());
 assert.equal(html.match(/<section id=/g).length,5);
 assert.equal(html.match(/12:00 · 14:30/g).length,2);
 assert.doesNotMatch(html,/https?:|coordinacion|admin-demo|requestId|<form|<script|password|S-14/);
});
