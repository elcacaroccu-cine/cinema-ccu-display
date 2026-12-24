import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {populate,day,scenario} from '../scripts/central/rehearse.mjs';
import {accessStore} from '../scripts/central/access.mjs';
import {directory,startUsers} from '../scripts/central/users.mjs';
import {roles} from '../dist/scripts/util.js';

const a='demo-a',b='demo-b',admin='admin-demo-a',other='admin-demo-b',staff='apoyo',network='coordinacion';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'access-')),file=join(dir,'test.db');
 const db=new DatabaseSync(file),s=populate(db,dir),access=accessStore(db,directory);
 t.after(()=>{db.close();rmSync(dir,{recursive:true,force:true})});
 return {db,s,access,file,dir};
}
function cmd(revision,action='add',role,target=staff){
 return {target,revision,action,...action==='add'&&{idKind:'student',idValue:'000DEMO'},...role&&{role},requestId:'request-'+revision};
}

test('10 · Membership lifecycle, audit and immediate loss of programming privileges',t=>{
 const {s,access}=fixture(t),before=s.state(a,day),foreign=s.state(b,day);
 const op=command=>access.change(a,admin,command);
 op(cmd(0,'add','Consulta'));
 const ctx={venueId:a,principal:staff,revision:2,requestId:'schedule'};
 const item={...scenario().entries[2].program,programId:'new',individual:[{date:day,time:'11:00'}]};
 assert.throws(()=>s.createProgram(ctx,item),{status:403});
 op(cmd(1,'role','Programación'));
 assert.deepEqual(s.state(a,day),before);
 s.createProgram(ctx,item);
 op(cmd(2,'suspend'));
 assert.throws(()=>s.createProgram(ctx,item),{status:403});
 assert.deepEqual(access.places(staff),[]);
 op(cmd(3,'role','Dulcería'));
 assert.deepEqual(access.places(staff),[]);
 op(cmd(4,'enable'));
 assert.equal(access.places(staff)[0].role,'Dulcería');
 assert.throws(()=>s.createProgram(ctx,item),{status:403});
 op(cmd(5,'remove'));
 assert.deepEqual(access.places(staff),[]);
 const {members,revision,log}=access.list(a,admin);
 assert.equal(revision,6);
 assert.equal(members.length,2);
 assert.deepEqual(log.map(r=>r.action),['remove','enable','role','suspend','role','add']);
 assert.ok(log.every(r=>r.actor===admin&&r.target===staff));
 assert.equal(log[0].previous_role,'Dulcería');
 assert.deepEqual(s.state(b,day),foreign);
 assert.equal(access.list(b,other).revision,0);
});

test('10 · Site admins cannot cross venues, edit themselves, assign network rights or forge an actor',t=>{
 const {access}=fixture(t);
 assert.throws(()=>access.list(b,admin),{status:403});
 assert.throws(()=>access.change(b,admin,cmd(0,'add','Consulta')),{status:403});
 for(const action of ['remove','suspend','role']){
  assert.throws(()=>access.change(a,admin,cmd(0,action,action==='role'?'Consulta':null,admin)),{status:403});
 }
 for(const props of [{role:'Coordinación'},{principal:other},{venueId:b},{target:'no-registrado'},{active:1},{revision:'0'}]){
  assert.throws(()=>access.change(a,admin,{...cmd(0,'add','Consulta'),...props}),{status:400});
 }
 assert.equal(access.list(a,admin).log.length,0);
});

test('10 · A single identity has independent assignments and audit trails',t=>{
 const {access}=fixture(t);
 access.change(a,admin,cmd(0,'add','Programación'));
 access.change(b,other,cmd(0,'add','Administrador'));
 assert.deepEqual(access.places(staff).map(p=>p.role),['Programación','Administrador']);
 assert.throws(()=>access.list(a,staff),{status:403});
 access.change(a,admin,cmd(1,'suspend'));
 assert.equal(access.list(b,staff).members.length,3);
 assert.deepEqual(access.places(staff).map(p=>p.venueId),[b]);
});

test('10 · Network designates a manager without acquiring local data or overriding the last admin',t=>{
 const {access,s}=fixture(t);
 assert.equal(access.list(a,network).members,undefined);
 assert.equal(access.list(a,network).log,undefined);
 assert.throws(()=>s.backup(a,network),{status:403});
 assert.throws(()=>access.change(a,network,cmd(0,'add','Consulta')),{status:403});
 assert.throws(()=>access.change(a,network,cmd(0,'remove',null,admin)),{status:409});
 assert.equal(access.list(a,admin).revision,0);
 access.change(a,network,cmd(0,'add','Administrador'));
 access.change(a,network,cmd(1,'remove',null,admin));
 assert.throws(()=>access.list(a,admin),{status:403});
 assert.throws(()=>access.change(a,network,cmd(2,'remove',null,staff)),{status:409});
 assert.equal(access.list(a,staff).revision,2);
});

test('10 · Every non-admin role is denied membership list and mutation',t=>{
 const {access}=fixture(t);
 let rev=0;
 for(const role of roles.filter(r=>r!=='Administrador')){
  access.change(a,admin,cmd(rev,rev===0?'add':'role',role));rev++;
  assert.throws(()=>access.list(a,staff),{status:403});
  assert.throws(()=>access.change(a,staff,cmd(rev,'add','Consulta','visitante')),{status:403});
 }
 assert.throws(()=>access.places('not-in-directory'),{status:403});
});

test('10 · A second connection detects stale writes, exact retries, changed retries and duplicates',t=>{
 const {access,file}=fixture(t),db=new DatabaseSync(file);
 t.after(()=>db.close());
 const second=accessStore(db,directory),request=cmd(0,'add','Consulta');
 assert.equal(second.list(a,admin).revision,0);
 const result=access.change(a,admin,request);
 assert.deepEqual(second.change(a,admin,request),result);
 for(const change of [{...request,role:'Administrador'},{...request,requestId:'other'},cmd(1,'add','Consulta')]){
  assert.throws(()=>second.change(a,admin,change),{status:409});
 }
 assert.equal(second.list(a,admin).log.length,1);
});

test('10 · Former admin cannot replay an accepted command after suspension or recover access by restoring a film backup',t=>{
 const {access,s}=fixture(t);
 access.change(a,admin,cmd(0,'add','Administrador'));
 const original=s.backup(a,staff);
 const request=cmd(1,'add','Consulta','visitante');
 access.change(a,staff,request);
 access.change(a,admin,cmd(2,'suspend'));
 assert.throws(()=>access.change(a,staff,request),{status:403});
 s.restore({venueId:a,principal:admin,revision:2,requestId:'restore'},original);
 assert.throws(()=>s.history(a,staff),{status:403});
 assert.equal(access.list(a,admin).revision,3);
});

test('10 · Audit failure rolls back the permission and the access revision',t=>{
 const {access,db}=fixture(t);
 db.exec("CREATE TEMP TRIGGER stop_write BEFORE INSERT ON access_log BEGIN SELECT RAISE(ABORT,'fixture failure'); END");
 assert.throws(()=>access.change(a,admin,cmd(0,'add','Administrador')),/fixture failure/);
 assert.equal(access.list(a,admin).revision,0);
 assert.deepEqual(access.places(staff),[]);
 assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
});

async function web(t){
 const server=await startUsers();
 t.after(()=>server.close());
 return (actor,path,body,headers={})=>fetch(server.url+path,{method:body?'POST':'GET',redirect:'manual',
  headers:{...actor&&{Authorization:server.accounts.find(u=>u.name===actor).authorization},...body&&{Origin:server.url},...headers},
  body:body?new URLSearchParams(body):undefined});
}
const route='/sede/demo-a';
test('10 · Local panel requires authentication and renders forms restricted to the current venue',async t=>{
 const get=await web(t);
 assert.equal((await get(null,'/')).status,401);
 assert.equal((await get(admin,'/sede/demo-b')).status,403);
 assert.equal((await get('operador',route)).status,403);
 const page=await get(admin,route);
 assert.equal(page.headers.get('cache-control'),'no-store');
 assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);
 const markup=await page.text();
 assert.match(markup,/lang="es"/);
 assert.match(markup,/aria-label="Alta de acceso"/);
 assert.match(markup,/<label>Rol<select name="role">/);
 const script='<script defer src="/identification.js"></script>';
 assert.ok(markup.includes(script));
 assert.doesNotMatch(markup.replace(script,''),/admin-demo-b|claveTemporal|<script/i);
 const net=await (await get(network,route)).text();
 assert.match(net,/Designar responsable/);
 assert.doesNotMatch(net,/admin-demo-a|operador|Actividad reciente/);
 assert.match(await (await get(admin,'/users.css')).text(),/:focus-visible/);
});

test('10 · Form flow adds, changes, suspends, enables and withdraws a local grant with confirmation',async t=>{
 const get=await web(t);
 const page=await (await get(admin,route)).text();
 const requestId=page.match(/name="requestId" value="([^"]+)"/)[1];
 const first={...cmd(0,'add','Consulta'),requestId};
 const result=await get(admin,route,first);
 assert.equal(result.status,303);
 const location=new URL(result.headers.get('location'));
 assert.doesNotMatch(await (await get(admin,route+'?guardado=1')).text(),/Cambio guardado/);
 assert.match(await (await get(admin,location.pathname+location.search)).text(),/Cambio guardado/);
 assert.doesNotMatch(await (await get(admin,location.pathname+location.search)).text(),/Cambio guardado/);
 assert.match(await (await get(staff,'/')).text(),/Consulta/);
 assert.equal((await get(admin,route,cmd(1,'role','Administrador'))).status,303);
 assert.equal((await get(staff,route)).status,200);
 assert.equal((await get(admin,route,cmd(2,'suspend'))).status,303);
 assert.equal((await get(staff,route)).status,403);
 assert.equal((await get(admin,route,cmd(3,'enable'))).status,303);
 assert.equal((await get(admin,route,cmd(4,'remove'))).status,400);
 assert.equal((await get(admin,route,{...cmd(4,'remove'),confirm:'yes'})).status,303);
 assert.equal((await get(staff,route)).status,403);
});

test('10 · Invalid origins, foreign headers, wrong type, oversized and repeated fields are rejected',async t=>{
 const get=await web(t),body=cmd(0,'add','Consulta');
 assert.equal((await get(admin,route,body,{Origin:'https://example.invalid'})).status,403);
 assert.equal((await get(staff,route,body,{'oai-authenticated-user-id':admin})).status,403);
 assert.equal((await get(admin,route,body,{'Content-Type':'text/plain'})).status,415);
 assert.equal((await get(admin,route,{...body,target:'a'.repeat(4200)})).status,413);
 assert.equal((await get(admin,route,[...Object.entries(body),['target','visitante']])).status,400);
 assert.equal((await get(admin,route,body)).status,303);
});

test('18.2 · ID-01 rechaza altas vacías y solo conserva la clase en el directorio de ensayo',t=>{
 const {db,access}=fixture(t);
 const grant=cmd(0,'add','Consulta');
 for(const fields of [{idValue:'  '},{idKind:'otro'},{idKind:'curp'},{idKind:'known',idValue:''},{curp:'segundo'}]){
  assert.throws(()=>access.change(a,admin,{...grant,...fields}),{status:400});
 }
 access.change(a,admin,grant);
 access.change(b,other,{...grant,idKind:'known',idValue:''});
 assert.equal(db.prepare('SELECT count(*) n FROM rehearsal_id').get().n,1);
 assert.doesNotMatch(JSON.stringify(access.list(a,admin)),/000DEMO|idValue|student/);
 assert.throws(()=>access.places('000DEMO'),{status:403});
});
