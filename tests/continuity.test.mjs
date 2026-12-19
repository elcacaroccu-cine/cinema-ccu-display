import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,rmSync,readdirSync,readFileSync,writeFileSync,symlinkSync,existsSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {daily,watch,recoverCopy} from '../scripts/ops/continuity.mjs';
import {populate,day} from '../scripts/central/rehearse.mjs';
import {centralStore} from '../scripts/central/store.mjs';
import {accessStore} from '../scripts/central/access.mjs';
import {directory} from '../scripts/central/users.mjs';
import {projectRoot,sha256} from '../scripts/ops/recovery.mjs';
import {pueblaDay} from '../dist/app/branding.js';

function sandbox(t){
 const dir=mkdtempSync(join(tmpdir(),'ccu112-'));
 const folder=name=>{const p=join(dir,name);mkdirSync(p,{mode:0o700});return p};
 const opts={kind:'central',root:folder('copies'),media:folder('objects'),database:join(dir,'source.sqlite')};
 const db=new DatabaseSync(opts.database);
 t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})});
 const store=populate(db,opts.media),access=accessStore(db,directory);
 const place=join(opts.root,'central-'+pueblaDay()),restore=join(dir,'recovered');
 return {opts,db,store,access,place,restore,dir};
}
const icon=readFileSync(new URL('../dist/app/cinema-icon-180.png',import.meta.url));
const a='demo-a',b='demo-b',operator='operador';
function add(store,venueId,revision){
 store.addImage({venueId,principal:'admin-'+venueId,requestId:'add',revision},'poster','image/png',icon);
}

test('11.2 · One daily cut captures both venues, images, roles, logs and suspensions',async t=>{
 const {opts,store,access,place,restore}=sandbox(t);
 add(store,a,2);add(store,b,1);
 access.change(a,'admin-demo-a',{action:'suspend',revision:0,target:operator,requestId:'suspend'});
 const copy=await daily(opts);
 assert.deepEqual(copy.report,{venues:2,media:2});
 assert.equal(copy.created,true);
 assert.deepEqual(await daily(opts),{...copy,created:false});
 assert.equal(readdirSync(opts.root).length,1);
 assert.throws(()=>recoverCopy(place,'0'.repeat(64),restore));
 assert.equal(existsSync(restore),false);
 const {created,...stored}=copy;assert.deepEqual(recoverCopy(place,copy.sha256,restore),stored);
 assert.throws(()=>recoverCopy(place,copy.sha256,restore));
 const db=new DatabaseSync(join(restore,'central.sqlite'));
 try{
  const recovered=centralStore(db,join(restore,'media')),users=accessStore(db,directory);
  for(const venue of [a,b]){
   assert.deepEqual(recovered.state(venue,day),store.state(venue,day));
   assert.deepEqual(recovered.image(venue,'admin-'+venue,'poster'),icon);
  }
  assert.deepEqual(users.list(a,'admin-demo-a'),access.list(a,'admin-demo-a'));
  assert.deepEqual(users.places(operator).map(v=>v.venueId),[b]);
  assert.throws(()=>recovered.image(a,operator,'poster'),{status:403});
  assert.throws(()=>recovered.image(b,'admin-demo-a','poster'),{status:403});
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 }finally{db.close()}
});
test('11.2 · Missing administrator, unrecognized schema or FK drift cannot pass recovery',async t=>{
 const {db,opts}=sandbox(t);
 db.exec("UPDATE memberships SET active=0 WHERE role='Administrador'");
 await assert.rejects(daily(opts),/administrador/);
 db.exec("UPDATE memberships SET active=1 WHERE role='Administrador'; CREATE TABLE surprise(x)");
 await assert.rejects(daily(opts),/Esquema/);
 db.exec("DROP TABLE surprise; PRAGMA foreign_keys=OFF; UPDATE rooms SET venue_id='wrong' WHERE venue_id='demo-a'");
 await assert.rejects(daily(opts),/Integridad/);
 assert.deepEqual(readdirSync(opts.root),[]);
});
test('11.2 · Bad bytes, links and missing images leave no successful cut',async t=>{
 const {store,opts}=sandbox(t);add(store,a,2);
 const path=join(opts.media,readdirSync(opts.media)[0]);
 writeFileSync(path,'bad');await assert.rejects(daily(opts),/dañada/);
 rmSync(path);await assert.rejects(daily(opts),/ENOENT/);
 symlinkSync(opts.database,path);await assert.rejects(daily(opts),/enlaces/);
 assert.deepEqual(readdirSync(opts.root),[]);
});
test('11.2 · Damaged archive is never silently reused or overwritten',async t=>{
 const {opts,place,restore}=sandbox(t);
 const copy=await daily(opts),file=join(place,'data','central.sqlite');
 writeFileSync(file,'damage');
 await assert.rejects(daily(opts),/Huella/);
 assert.throws(()=>recoverCopy(place,copy.sha256,restore),/Huella/);
 assert.equal(readFileSync(file,'utf8'),'damage');
 assert.equal(readdirSync(opts.root).length,1);
});
test('11.2 · Output must stay outside Git, private and link-free',async t=>{
 const {opts,dir}=sandbox(t);
 await assert.rejects(daily({...opts,root:projectRoot}),/repositorio/);
 const link=join(dir,'link');symlinkSync(opts.root,link,'dir');
 await assert.rejects(daily({...opts,root:link}),/enlaces/);
 if(process.platform!=='win32'){
  chmodSync(opts.root,0o755);await assert.rejects(daily(opts),/0700/);
 }
});
test('11.2 · Simultaneous runs produce only one complete backup',async t=>{
 const {opts,place,restore}=sandbox(t);
 const results=await Promise.allSettled([daily(opts),daily(opts)]);
 assert.equal(results.filter(r=>r.value?.created).length,1);
 assert.equal(readdirSync(opts.root).length,1);
 const receipt=results.find(r=>r.value?.created).value;
 assert.equal(recoverCopy(place,receipt.sha256,restore).report.venues,2);
});
test('11.2 · Scheduler retries a failed cut, stops, and does not overwrite a success',async t=>{
 const {opts,store}=sandbox(t);add(store,a,2);
 const image=join(opts.media,readdirSync(opts.media)[0]);rmSync(image);
 let next,first,cleared=false;
 const called=new Promise(resolve=>{first=resolve}),events=[];
 const stop=watch(opts,event=>{events.push(event);first()},{
  timer:(fn,ms)=>{assert.equal(ms,900000);next=fn;return 1},clear:key=>{cleared=key===1}
 });
 await called;
 assert.equal(events[0].ok,false);
 assert.equal(JSON.stringify(events[0]).includes(opts.root),false);
 writeFileSync(image,icon);
 await next();await next();
 assert.deepEqual(events.map(e=>e.ok),[false,true]);stop();assert.ok(cleared);
});
test('11.2 · Day rolls over at Puebla midnight, not UTC midnight',()=>{
 assert.equal(pueblaDay(new Date('2026-12-18T05:59:59Z')),'2026-12-17');
 assert.equal(pueblaDay(new Date('2026-12-18T06:00:00Z')),'2026-12-18');
});
test('11.2 · CLI avoids private names on failure and reopens the stored database',t=>{
 const {opts,place,restore}=sandbox(t);
 const cli=(...args)=>spawnSync(process.execPath,['scripts/ops/continuity.mjs',...args],{cwd:projectRoot,encoding:'utf8'});
 const r=cli('central',opts.database,opts.media,opts.root);
 assert.equal(r.status,0);const {sha256:hash}=JSON.parse(r.stdout);
 assert.equal(hash,sha256(readFileSync(join(place,'data','central.sqlite'))));
 assert.equal(cli('restore',place,hash,restore).status,0);
 const bad=cli('restore',place,hash,restore);
 assert.equal(bad.status,1);assert.equal(bad.stderr.includes(restore),false);
});

test('13 · A network backup restores proposals and responses and rejects a partial schema',async t=>{
 const {db,opts,place,restore}=sandbox(t);
 const {venueStore}=await import('../scripts/central/venues.mjs');
 const {distributionStore}=await import('../scripts/central/distribution.mjs');
 venueStore(db,directory);
 const s=distributionStore(db,directory);
 s.change('coordinacion','',{revision:0,requestId:'f',action:'register',title:'Niebla',year:'2026'});
 const key=s.view('coordinacion','').catalog.find(c=>c.title==='Niebla').film;
 s.change('coordinacion','',{revision:1,requestId:'o',action:'send',cycle:'Agua',films:[key,'film-01'],venues:[a,b]});
 const offer=s.view(operator,a).offers[0].offer;
 s.change(operator,a,{revision:1,requestId:'accept',action:'accept',offer});
 const copy=await daily(opts);
 recoverCopy(place,copy.sha256,restore);
 const recovered=new DatabaseSync(join(restore,'central.sqlite'));
 try{
  const back=distributionStore(recovered,directory);
  assert.deepEqual(back.view(operator,a),s.view(operator,a));
  assert.deepEqual(back.view('coordinacion',''),s.view('coordinacion',''));
  assert.deepEqual(recovered.prepare('SELECT * FROM distribution_log ORDER BY seq').all(),
   db.prepare('SELECT * FROM distribution_log ORDER BY seq').all());
 }finally{recovered.close()}
 db.exec('DROP INDEX deliveries_by_venue');
 const root=join(opts.root,'partial');
 mkdirSync(root,{mode:0o700});
 await assert.rejects(daily({...opts,root}),/incompatible/);
});

test('14 · Network recovery preserves a revoked grant, reserved quota and private history',async t=>{
 const {db,opts,place,store,restore}=sandbox(t);
 const {venueStore}=await import('../scripts/central/venues.mjs');
 const {distributionStore}=await import('../scripts/central/distribution.mjs');
 const {rightsStore}=await import('../scripts/central/rights.mjs');
 const {venuePages}=await import('../scripts/central/pages.mjs');
 const now=()=>new Date(day+'T18:00:00Z'),net='coordinacion';
 venueStore(db,directory);
 const d=distributionStore(db,directory),r=rightsStore(db,d,store,{now});
 d.change(net,'',{action:'send',films:['film-01'],cycle:'',venues:[a],revision:0,requestId:'s'});
 const offer=d.view(operator,a).offers[0].offer;
 d.change(operator,a,{action:'accept',offer,revision:1,requestId:'a'});
 r.change(net,'',{action:'issue',venue:a,offer,film:'film-01',room:'r1',edition:'Subtitulada',start:day,end:day,
  admission:'free',quota:'2',holder:'Prueba',reference:'E-14',confirm:'yes',revision:0,requestId:'grant'});
 const grant=r.view(operator,a).grants[0].grant;
 r.change(operator,a,{action:'schedule',grant,start:day,end:day,times:'11:00',price:'0',revision:1,requestId:'reserve'});
 r.change(net,'',{action:'revoke',grant,reason:'Ensayo',confirm:'yes',revision:2,requestId:'revoke'});
 const copy=await daily(opts);
 recoverCopy(place,copy.sha256,restore);
 const restored=new DatabaseSync(join(restore,'central.sqlite'));
 try{
  const p=centralStore(restored,join(restore,'media'));
  const back=rightsStore(restored,distributionStore(restored,directory),p,{now});
  assert.deepEqual(back.view(net,''),r.view(net,''));
  assert.equal(back.view(operator,a).grants[0].used,1);
  assert.equal(back.view(operator,a).grants[0].state,'Revocada');
  assert.deepEqual(venuePages(restored,p,accessStore(restored,directory),{now}).read(operator,a,day).cards,[]);
 }finally{restored.close()}
 db.exec('DROP VIEW licensed_slots');
 const root=join(opts.root,'partial14');
 mkdirSync(root,{mode:0o700});
 await assert.rejects(daily({...opts,root}),/incompatible/);
});

test('16 · Full recovery retains publication, private draft and removal without changing older backups',async t=>{
 const {db,opts,place,restore}=sandbox(t);
 const {venueStore}=await import('../scripts/central/venues.mjs');
 const {distributionStore}=await import('../scripts/central/distribution.mjs');
 const {cultureStore}=await import('../scripts/central/culture.mjs');
 const now=()=>new Date(day+'T18:00:00Z'),net='coordinacion';
 venueStore(db,directory);
 const open=database=>cultureStore(database,distributionStore(database,directory),{now});
 const editor=open(db);
 const send=cmd=>{
  const revision=editor.view(net,'').revision;
  editor.change(net,'',{revision,requestId:'t'+revision,...cmd});
  return editor.view(net,'').items[0].entry;
 };
 const text={action:'save',entry:'',kind:'Entrevista',title:'Encuentro',author:'Equipo',credits:'',sources:'',
  tags:'',body:'Texto de prueba',starts:day,ends:day,venue:a,film:'',offer:''};
 const first=send(text);
 send({action:'publish',entry:first,confirm:'yes'});
 send({...text,entry:first,body:'Borrador pendiente'});
 const second=send({...text,title:'Retirado'});
 send({action:'publish',entry:second,confirm:'yes'});
 send({action:'withdraw',entry:second,confirm:'yes'});
 const copy=await daily(opts);
 recoverCopy(place,copy.sha256,restore);
 const restored=new DatabaseSync(join(restore,'central.sqlite'));
 try{
  const back=open(restored);
  assert.deepEqual(back.view(net,''),editor.view(net,''));
  assert.deepEqual(back.audience([a]).readings.map(r=>r.body),['Texto de prueba']);
  assert.deepEqual(back.audience([b]).readings,[]);
 }finally{restored.close()}
 db.exec('DROP VIEW culture_live');
 const root=join(opts.root,'partial16');
 mkdirSync(root,{mode:0o700});
 await assert.rejects(daily({...opts,root}),/incompatible/);
});
