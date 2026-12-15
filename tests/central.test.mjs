import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {centralStore,initialize,dayQuery} from '../scripts/central/store.mjs';
import {scenario,populate,day} from '../scripts/central/rehearse.mjs';
import {groupScreenings} from '../dist/scripts/screenings.js';
import {agendaCards} from '../dist/app/screenings.js';

const a='demo-a',b='demo-b',admin=v=>'admin-'+v;
const ctx=(venueId,revision,requestId='write',principal=admin(venueId))=>({venueId,revision,principal,requestId});
const icon=n=>readFileSync(new URL('../dist/app/cinema-icon-'+n+'.png',import.meta.url));
const program=(changes={})=>({...scenario().entries[2].program,programId:'extra',individual:[{date:day,time:'10:00'}],...changes});
function fixture(t,customize){
 const dir=mkdtempSync(join(tmpdir(),'ccu09-test-'));
 const file=join(dir,'shared.sqlite');
 const db=new DatabaseSync(file);
 t.after(()=>{db.close();rmSync(dir,{force:true,recursive:true})});
 if(!customize)return {db,dir,file,s:populate(db,dir)};
 const {seed}=scenario();
 customize(seed);
 initialize(db,seed);
 return {db,dir,file,s:centralStore(db,dir)};
}
function memory(t){
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 return db;
}

test('09 · Shared tables keep one film, distinct local schedules and indexed day views',t=>{
 const {db,s}=fixture(t);
 assert.equal(db.prepare('SELECT count(*) n FROM films').get().n,1);
 assert.equal(db.prepare('SELECT count(*) n FROM screenings').get().n,10);
 assert.equal(db.prepare('SELECT count(*) n FROM programs WHERE program_id=?').get('p1').n,2);
 const plan=db.prepare('EXPLAIN QUERY PLAN '+dayQuery).all(a,day).map(r=>r.detail);
 assert.ok(plan.some(x=>x.includes('USING INDEX schedule')));
 assert.ok(!plan.some(x=>x.includes('TEMP B-TREE')));
 for(const [site,expected] of [
  [a,[['Sala 2',['16:00'],0,true,'Doblada'],['Sala 1',['17:00','19:30'],50,false,'Subtitulada']]],
  [b,[['Sala 1',['18:00','20:00'],25,false,'Subtitulada']]]
 ]){
  const {movies}=s.state(site,day);
  assert.ok(movies.every(m=>m.filmId==='film-01'&&m.needsDurationReview&&m.active));
  for(const view of [groupScreenings(movies,day),agendaCards(movies,[day])]){
   assert.deepEqual(view.map(m=>[m.room,m.times,m.price,m.free,m.version]),expected);
  }
 }
 assert.equal(s.state(a,'2027-01-19').movies.length,1);
 assert.equal(s.state(a,'2027-01-20').movies[0].id,'p2');
 assert.equal(s.state(a,day).movies[1].screenings[0].startsUtc,day+'T23:00:00.000Z');
 assert.equal(s.state(b,day).movies[0].screenings[0].startsUtc,'2027-01-19T01:00:00.000Z');
 assert.throws(()=>s.state('missing',day),{status:404});
 assert.throws(()=>s.state(a,'2027-02-29'),{status:400});
});

test('09 · Bootstrap refuses occupied storage and rolls back duplicate external references',t=>{
 const db=memory(t),{seed}=scenario();
 seed.films[0].externalRef=' Local:88 ';
 seed.films.push({...seed.films[0],filmId:'film-02',externalRef:'local:88'});
 assert.throws(()=>initialize(db,seed),{status:409});
 assert.equal(db.prepare('SELECT count(*) n FROM sqlite_master').get().n,0);
 seed.films[1].externalRef=null;
 initialize(db,seed);
 assert.throws(()=>initialize(db,seed),/vacía/);
 assert.equal(db.prepare('SELECT count(*) n FROM films').get().n,2);
});

test('09 · A new revision has no implicit effect on either venue or previously pinned editions',t=>{
 const {db,s}=fixture(t),prior=s.state(b,day);
 db.exec("INSERT INTO film_revisions VALUES('film-01',2,'Nueva ficha',2027)");
 assert.throws(()=>db.exec("UPDATE film_revisions SET title='Otro'"),/immutable/);
 assert.throws(()=>db.exec("DELETE FROM film_revisions"),/retained/);
 assert.throws(()=>db.exec("UPDATE editions SET label='Otra'"),/immutable/);
 s.createProgram(ctx(a,2),program({filmRevision:2,individual:[{date:'2027-01-25',time:'12:00'}]}));
 assert.equal(s.state(a,'2027-01-25').movies[0].title,'Nueva ficha');
 assert.ok(s.state(a,day).movies.every(m=>m.filmRevision===1));
 assert.deepEqual(s.state(b,day),prior);
});

test('09 · A local room, edition, revision or poster cannot be borrowed from a different scope',t=>{
 const {s,db}=fixture(t);
 s.addImage(ctx(a,2),'poster','image/png',icon(180));
 for(const diff of [{venueId:a},{filmRevision:2},{editionId:'otro'},{roomId:'r2'},{assetId:'poster'},{priceMxnCents:-1}]){
  assert.throws(()=>s.createProgram(ctx(b,1),program(diff)),{status:400});
 }
 assert.throws(()=>db.exec("UPDATE programs SET room_id='r2' WHERE venue_id='demo-b'"),/FOREIGN KEY/);
 assert.throws(()=>db.exec("UPDATE screenings SET program_id='p2' WHERE venue_id='demo-b'"),/FOREIGN KEY/);
 assert.equal(s.state(b,day).revision,1);
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
});

test('09 · An operator with two roles can schedule only in the authorized venue, including on retry',t=>{
 const {s,db}=fixture(t),request=ctx(a,2,'same','operador');
 s.createProgram(request,program());
 assert.throws(()=>s.createProgram(ctx(b,1,'same','operador'),program()),{status:403});
 assert.throws(()=>s.history(a,'operador'),{status:403});
 assert.throws(()=>s.backup(a,'operador'),{status:403});
 assert.throws(()=>s.backup(a,admin(b)),{status:403});
 db.exec("UPDATE memberships SET active=0 WHERE principal='operador' AND venue_id='demo-a'");
 assert.throws(()=>s.createProgram(request,program()),{status:403});
 assert.deepEqual(s.history(a,admin(a)).map(x=>x.revision),[1,2,3]);
});

test('09 · Two connections reject stale writes, replay an exact retry and detect changed payloads',t=>{
 const {s,dir,file}=fixture(t),second=new DatabaseSync(file);
 t.after(()=>second.close());
 second.exec('PRAGMA foreign_keys=OFF');
 const other=centralStore(second,dir);
 assert.equal(second.prepare('PRAGMA foreign_keys').get().foreign_keys,1);
 const before=other.state(a,day),request=ctx(a,before.revision);
 const first=s.createProgram(request,program());
 assert.deepEqual(other.createProgram(request,program()),first);
 assert.throws(()=>other.createProgram(request,program({priceMxnCents:1})),{status:409});
 assert.throws(()=>other.createProgram(ctx(a,2,'later'),program()),{status:409});
 assert.equal(other.state(a,day).movies.length,before.movies.length+1);
 assert.equal(other.history(a,admin(a)).length,3);
});

test('09 · A conflict in the last showtime rolls back the entire program and its revision',t=>{
 const {s,db}=fixture(t),before=s.state(a,day);
 const individual=['09:00','17:00'].map(time=>({date:day,time}));
 assert.throws(()=>s.createProgram(ctx(a,2),program({individual})),{status:409});
 assert.deepEqual(s.state(a,day),before);
 assert.equal(db.prepare('SELECT count(*) n FROM screenings').get().n,10);
 assert.equal(s.createProgram(ctx(a,2),program({roomId:'r2',individual})).screeningCount,2);
});

test('09 · Day, view and venue participate in the revision cursor even at equal revision numbers',t=>{
 const {s}=fixture(t);
 s.createProgram(ctx(b,1),program());
 const current=s.state(a,day);
 assert.equal(current.revision,s.state(b,day).revision);
 assert.equal(s.state(a,day,current),null);
 assert.ok(s.state(b,day,current));
 assert.ok(s.state(a,'2027-01-19',current));
 assert.ok(s.state(a,day,{...current,viewVersion:0}));
});

test('09 · Rescheduling retains identity, cancellation frees the slot and does not affect the other venue',t=>{
 const {s}=fixture(t),before=s.state(b,day);
 const {screeningId}=s.state(a,day).movies[1].screenings[0];
 assert.throws(()=>s.changeScreening(ctx(b,1),screeningId,null),{status:404});
 assert.throws(()=>s.changeScreening(ctx(a,2),screeningId,{date:day,time:'19:30'}),{status:409});
 const slot={date:day,time:'18:30'};
 s.changeScreening(ctx(a,2),screeningId,slot);
 assert.equal(s.state(a,day).movies[1].screenings[0].screeningId,screeningId);
 s.changeScreening(ctx(a,3,'cancel'),screeningId,null);
 assert.equal(s.state(a,day).movies[1].screenings.length,1);
 s.createProgram(ctx(a,4,'replace'),program({individual:[slot]}));
 assert.deepEqual(s.state(b,day),before);
 assert.equal(s.state(b,day,before),null);
 assert.deepEqual(s.history(a,admin(a)).slice(2).map(e=>e.action),['reschedule','cancel','create']);
});

test('09 · Confirmed runtime blocks overlap across midnight but permits touching endpoints',t=>{
 const {s}=fixture(t,seed=>{seed.editions[0].minutes=90});
 const at=(date,time,programId)=>program({programId,individual:[{date,time}]});
 s.createProgram(ctx(a,0),at('2027-01-17','23:30','night'));
 assert.throws(()=>s.createProgram(ctx(a,1,'late'),at(day,'00:59','morning')),{status:409});
 s.createProgram(ctx(a,1,'late'),at(day,'01:00','morning'));
 const m=s.state(a,day).movies[0];
 assert.equal(m.needsDurationReview,false);
 assert.throws(()=>s.changeScreening(ctx(a,2,'move'),m.screenings[0].screeningId,{date:day,time:'00:30'}),{status:409});
 assert.equal(s.state(a,day).movies[0].screenings[0].time,'01:00');
});

test('09 · Local time gaps and repeated hours cannot become silent UTC choices',t=>{
 const {s}=fixture(t,seed=>{seed.venues[0].timeZone='America/New_York'});
 for(const [date,time] of [['2027-03-14','02:30'],['2027-11-07','01:30']]){
  assert.throws(()=>s.createProgram(ctx(a,0),program({individual:[{date,time}]})),/ambigua/);
 }
 s.createProgram(ctx(a,0),program({individual:[{date:'2027-03-14',time:'03:30'}]}));
 assert.equal(s.state(a,'2027-03-14').movies[0].screenings[0].startsUtc,'2027-03-14T07:30:00.000Z');
});

test('09 · Five daily slots remain the limit after moving a date in a period',t=>{
 const {s}=fixture(t,()=>{});
 const p=scenario().entries[0].program;
 p.period.times=['10:00','12:00','14:00','16:00','18:00','20:00'];
 assert.throws(()=>s.createProgram(ctx(a,0),p),/horarios/);
 p.period.times.pop();
 assert.equal(s.createProgram(ctx(a,0),p).screeningCount,15);
 const id=s.state(a,'2027-01-17').movies[0].screenings[0].screeningId;
 assert.throws(()=>s.changeScreening(ctx(a,1,'move'),id,{date:day,time:'21:00'}),/cinco/);
 assert.equal(s.state(a,day).movies[0].screenings.length,5);
});

test('09 · Same asset ID resolves different bytes, with role, size and signature checks',t=>{
 const {s,dir}=fixture(t);
 assert.throws(()=>s.addImage(ctx(a,2),'poster','image/png',Buffer.alloc(12)),{status:415});
 assert.throws(()=>s.addImage(ctx(a,2),'poster','image/png',Buffer.alloc(768*1024+1)),{status:413});
 s.addImage(ctx(a,2),'poster','image/png',icon(180));
 s.addImage(ctx(b,1),'poster','image/png',icon(192));
 assert.deepEqual(s.image(a,'operador','poster'),icon(180));
 assert.deepEqual(s.image(b,admin(b),'poster'),icon(192));
 assert.throws(()=>s.image(b,admin(a),'poster'),{status:403});
 assert.equal(readdirSync(dir).filter(x=>!x.endsWith('.sqlite')).length,2);
 const copy=s.backup(a,admin(a));
 assert.ok(!JSON.stringify(copy.manifest).includes('base64'));
 assert.equal(copy.media.size,1);
});

test('09 · Restoring one venue recovers lost bytes, keeps later grants and audit, and leaves the other untouched',t=>{
 const {s,db,dir}=fixture(t);
 s.addImage(ctx(a,2),'poster','image/png',icon(180));
 s.createProgram(ctx(a,3,'program'),program({assetId:'poster'}));
 const before=s.state(a,day),copy=s.backup(a,admin(a)),serialized=JSON.parse(JSON.stringify(copy.manifest));
 s.changeScreening(ctx(a,4,'cancel'),before.movies[0].screenings[0].screeningId,null);
 db.exec("UPDATE memberships SET active=0 WHERE venue_id='demo-a' AND principal='operador'");
 const file=readdirSync(dir).find(f=>!f.endsWith('.sqlite'));
 rmSync(join(dir,file));
 s.addImage(ctx(b,1),'poster','image/png',icon(192));
 const other=s.state(b,day),audit=s.history(b,admin(b));
 const result=s.restore(ctx(a,5,'recover'),{manifest:serialized,media:copy.media});
 assert.equal(result.reset,true);
 assert.deepEqual(s.state(a,day),{...before,revision:6});
 assert.deepEqual(s.image(a,admin(a),'poster'),icon(180));
 assert.throws(()=>s.image(a,'operador','poster'),{status:403});
 assert.equal(s.history(a,admin(a)).length,6);
 assert.deepEqual(s.state(b,day),other);
 assert.deepEqual(s.history(b,admin(b)),audit);
 assert.deepEqual(s.image(b,admin(b),'poster'),icon(192));
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
});

test('09 · Restore refuses a foreign, forged or incomplete snapshot and rolls back injected local insert failure',t=>{
 const {db,s}=fixture(t);
 s.addImage(ctx(a,2),'poster','image/png',icon(180));
 const copy=s.backup(a,admin(a)),prior=s.state(a,day),other=s.state(b,day);
 const request=ctx(a,3,'recovery');
 assert.throws(()=>s.restore(ctx(b,1),copy),{status:403});
 assert.throws(()=>s.restore(ctx(a,3,'recovery','operador'),copy),{status:403});
 const altered=structuredClone(copy);
 altered.manifest.rows.programs[0].price_cents=0;
 assert.throws(()=>s.restore(request,altered),/alterada/);
 assert.throws(()=>s.restore(request,{...copy,media:new Map()}),/incompleta/);
 const damaged=structuredClone(copy);
 damaged.media.values().next().value[0]^=1;
 assert.throws(()=>s.restore(request,damaged),/incompleta/);
 db.exec("CREATE TEMP TRIGGER fail_insert BEFORE INSERT ON screenings BEGIN SELECT RAISE(ABORT,'simulated failure'); END");
 assert.throws(()=>s.restore(request,copy),/simulated failure/);
 assert.deepEqual(s.state(a,day),prior);
 assert.deepEqual(s.state(b,day),other);
 assert.equal(s.history(a,admin(a)).length,3);
});

test('09 · Explicit editorial acceptance changes one local program while preserving its showtime IDs',t=>{
 const {s,db}=fixture(t),prior=s.state(a,day),other=s.state(b,day);
 db.exec("INSERT INTO film_revisions VALUES('film-01',2,'Corrección editorial',2026)");
 assert.throws(()=>s.acceptRevision(ctx(a,2),'p1',3),{status:400});
 assert.throws(()=>s.acceptRevision(ctx(b,1,'accept','operador'),'p1',2),{status:403});
 const result=s.acceptRevision(ctx(a,2),'p1',2);
 assert.equal(result.previousRevision,1);
 assert.deepEqual(s.state(a,day).movies,prior.movies.map(m=>m.id==='p1'?{...m,filmRevision:2,title:'Corrección editorial'}:m));
 assert.equal(s.history(a,admin(a)).at(-1).action,'acceptRevision');
 assert.deepEqual(s.state(b,day),other);
});
