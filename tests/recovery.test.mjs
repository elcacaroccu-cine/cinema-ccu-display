import {createHash} from 'node:crypto';
import {recoveryStaging} from '../scripts/ops/recovery-staging.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync,symlinkSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {request as httpRequest} from 'node:http';
import {createBackup,verifyBackup,restoreLocal,projectRoot} from '../scripts/ops/recovery.mjs';
import {writeFixture} from '../scripts/ops/fixture.mjs';
import {startSandbox} from '../scripts/ops/sandbox.mjs';
function setup(t){const root=mkdtempSync(join(tmpdir(),'ccu-recovery-'));t.after(()=>rmSync(root,{recursive:true,force:true}));const input=join(root,'input'),backup=join(root,'backup'),restored=join(root,'restored');writeFixture(input);return {root,input,backup,restored}}
function mutate(path,fn){const s=JSON.parse(readFileSync(path));fn(s);writeFileSync(path,JSON.stringify(s))}

test('offline backup preserves all four tables, revision, history, members and media bytes',t=>{
 const p=setup(t);const b=createBackup(p.input,p.backup);assert.equal(b.summary.complete,true);
 const report=restoreLocal(p.backup,p.restored);assert.equal(report.integrity,'ok');assert.deepEqual(report.counts,{catalog:1,members:2,catalog_history:1,audit_log:1});
 const db=new DatabaseSync(join(p.restored,'catalog.sqlite'),{readOnly:true});assert.equal(db.prepare('SELECT revision FROM catalog').get().revision,9);assert.equal(db.prepare('SELECT active FROM members WHERE email=?').get('consulta@example.invalid').active,0);db.close();
 assert.deepEqual(readFileSync(join(p.input,'media/fixture.png')),readFileSync(join(p.restored,'media/fixture.png')));
});
test('corrupt backup is rejected before creating any restore directory',t=>{
 const p=setup(t);createBackup(p.input,p.backup);writeFileSync(join(p.backup,'media/fixture.png'),'corrupt');assert.throws(()=>restoreLocal(p.backup,p.restored),/Integridad/);assert.equal(existsSync(p.restored),false);
});
test('partial backup is labelled partial and restore requires explicit opt-in',t=>{
 const p=setup(t);mutate(join(p.input,'snapshot.json'),s=>{s.coverage.r2='not-inventoried';s.gaps=['R2 incompleto'];s.consistent=false});const result=createBackup(p.input,p.backup);assert.equal(result.summary.complete,false);assert.throws(()=>restoreLocal(p.backup,p.restored),/parcial/);assert.equal(existsSync(p.restored),false);assert.equal(restoreLocal(p.backup,p.restored,{allowPartial:true}).complete,false);
});
test('existing backup and restore directories are never overwritten',t=>{
 const p=setup(t);createBackup(p.input,p.backup);assert.throws(()=>createBackup(p.input,p.backup),/existe/);mkdirSync(p.restored);writeFileSync(join(p.restored,'keep'),'important');assert.throws(()=>restoreLocal(p.backup,p.restored),/nuevo/);assert.equal(readFileSync(join(p.restored,'keep'),'utf8'),'important');
});
test('path traversal, extra files, missing inventory and symlinks are rejected',t=>{
 const p=setup(t);createBackup(p.input,p.backup);const manifest=join(p.backup,'manifest.json'),original=readFileSync(manifest);
 mutate(manifest,m=>m.files[0].path='../outside');assert.throws(()=>verifyBackup(p.backup),/Ruta/);writeFileSync(manifest,original);
 writeFileSync(join(p.backup,'unlisted'),'x');assert.throws(()=>verifyBackup(p.backup),/inventariados/);rmSync(join(p.backup,'unlisted'));
 rmSync(join(p.backup,'media/fixture.png'));symlinkSync(join(p.input,'media/fixture.png'),join(p.backup,'media/fixture.png'));assert.throws(()=>verifyBackup(p.backup),/simbólicos/);
});
test('backup output inside repository is refused to prevent committing private data',t=>{
 const p=setup(t);assert.throws(()=>createBackup(p.input,join(projectRoot,'private-backup-test')),/fuera del repositorio/);
});
test('schema drift blocks restoration and missing media blocks a complete claim',t=>{
 const p=setup(t);createBackup(p.input,p.backup);mutate(join(p.backup,'manifest.json'),m=>m.schema[0].sha256='0'.repeat(64));assert.throws(()=>restoreLocal(p.backup,p.restored),/esquema/);
 mutate(join(p.input,'snapshot.json'),s=>s.media=[]);assert.throws(()=>createBackup(p.input,join(p.root,'other')),/Faltan bytes/);
});
test('truncated JSON payload is not accepted as a backup',t=>{
 const p=setup(t);mutate(join(p.input,'snapshot.json'),s=>s.tables.catalog[0].payload='{"movies": [');assert.throws(()=>createBackup(p.input,p.backup));assert.equal(existsSync(p.backup),false);
});
test('duplicate primary keys fail restore without claiming success',t=>{
 const p=setup(t);mutate(join(p.input,'snapshot.json'),s=>s.tables.members.push({...s.tables.members[0]}));createBackup(p.input,p.backup);assert.throws(()=>restoreLocal(p.backup,p.restored));assert.equal(existsSync(join(p.restored,'restore-report.json')),false);const db=new DatabaseSync(join(p.restored,'catalog.sqlite'));assert.equal(db.prepare('SELECT COUNT(*) n FROM catalog').get().n,0);db.close();
});
test('sandbox serves restored catalog read-only, blocks origins and never forwards authentication',async t=>{
 const p=setup(t);createBackup(p.input,p.backup);restoreLocal(p.backup,p.restored);const server=await startSandbox({restoredDirectory:p.restored});t.after(()=>server.close());
 const state=await fetch(server.url+'/api/state');assert.equal(state.status,200);assert.equal((await state.json()).revision,9);
 assert.equal((await fetch(server.url+'/api/record',{method:'POST',headers:{Origin:server.url},body:'{}'})).status,405);
 const me=await (await fetch(server.url+'/api/me',{headers:{'oai-authenticated-user-id':'pretend','oai-authenticated-user-email':'owner@example.com'}})).json();assert.equal(me.user,null);
 assert.equal((await fetch(server.url+'/api/admin-state')).status,403);
 assert.equal((await fetch(server.url+'/',{headers:{Origin:'https://example.invalid'}})).status,403);
 const hostStatus=await new Promise((accept,reject)=>{const req=httpRequest(server.url+'/',{headers:{Host:'example.invalid'}},res=>{res.resume();res.on('end',()=>accept(res.statusCode))});req.on('error',reject);req.end()});assert.equal(hostStatus,403);
 assert.equal((await fetch(server.url+'/server/index.js')).status,404);
 const js=await fetch(server.url+'/scripts/shared-store.js');assert.ok(!(await js.text()).includes('https://cinema-ccu-display.diosdelcine.chatgpt.site'));assert.match(js.headers.get('Content-Security-Policy'),/connect-src 'self'/);assert.match(js.headers.get('Content-Security-Policy'),/frame-src 'none'/);
 const html=await (await fetch(server.url+'/')).text();assert.match(html,/ENTORNO LOCAL/);
 const db=new DatabaseSync(join(p.restored,'catalog.sqlite'),{readOnly:true});assert.equal(db.prepare('SELECT revision FROM catalog').get().revision,9);db.close();
});

test('02 · Inventory preserves declared object metadata and rejects wrong size or hash before packing',t=>{
 const p=setup(t),path=join(p.input,'snapshot.json'),file=readFileSync(join(p.input,'media/fixture.png'));
 const hash=createHash('sha256').update(file).digest('hex');
 mutate(path,s=>Object.assign(s.media[0],{sha256:hash,size:file.length+1,customMetadata:{source:'synthetic'}}));
 assert.throws(()=>createBackup(p.input,p.backup),/inventario de origen/);
 mutate(path,s=>Object.assign(s.media[0],{size:file.length,sha256:'0'.repeat(64)}));
 assert.throws(()=>createBackup(p.input,p.backup),/inventario de origen/);
 mutate(path,s=>s.media[0].sha256=hash);
 createBackup(p.input,p.backup);
 const report=restoreLocal(p.backup,p.restored);
 const bytes=readFileSync(join(p.restored,'media-inventory.json'));
 assert.equal(report.inventorySha256,createHash('sha256').update(bytes).digest('hex'));
 assert.deepEqual(JSON.parse(bytes),JSON.parse(readFileSync(path)).media);
});

test('02 · Restored fixture requires authentication and rechecks membership after suspension',async t=>{
 const server=await recoveryStaging();
 t.after(()=>server.close());
 const [owner,program,disabled]=server.accounts;
 const call=(path,who,body,headers={})=>fetch(server.url+'/api/'+path,{method:body?'POST':'GET',
  headers:{...who&&{Authorization:who.authorization},...body&&{'Content-Type':'application/json',Origin:server.url},...headers},
  body:body?JSON.stringify(body):undefined});
 const fake={'oai-authenticated-user-id':'owner','oai-authenticated-user-email':'responsable@example.invalid'};
 assert.equal((await call('me',null,null,fake)).status,401);
 assert.equal((await call('me',{authorization:'Basic invalid'})).status,401);
 assert.equal((await call('admin-state',disabled)).status,403);
 assert.equal((await (await call('me',program,null,fake)).json()).user.role,'Programación');
 assert.equal((await call('history',program)).status,403);
 assert.equal((await (await call('history',owner)).json()).versions.length,1);
 assert.equal((await (await call('admin-state',program)).json()).revision,9);
 const update={id:'programacion@example.invalid',role:'Programación',active:false};
 assert.equal((await call('members',program,update,fake)).status,403);
 assert.equal((await call('members',owner,update,{Origin:'https://example.invalid'})).status,403);
 assert.equal((await call('members',owner,update)).status,200);
 assert.equal((await call('admin-state',program)).status,403);
 assert.equal((await (await call('history',owner)).json()).audit.length,2);
});

test('02 · Restored media is served to the local administrator only and credentials expire on restart',async t=>{
 const s=await recoveryStaging(),[owner,program]=s.accounts;
 const path='/api/event-media/00000000-0000-4000-8000-000000000002';
 const get=(url,user)=>fetch(url+path,{headers:{Authorization:user.authorization}});
 try{
  const response=await get(s.url,owner);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('Content-Type'),'image/png');
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer()).slice(0,4)],[137,80,78,71]);
  assert.equal((await get(s.url,program)).status,404);
 }finally{await s.close()}
 const other=await recoveryStaging();
 t.after(()=>other.close());
 assert.equal((await get(other.url,owner)).status,401);
});
