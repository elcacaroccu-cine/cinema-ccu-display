import {imageKey,imageKeys} from '../../dist/app/branding.js';
// Offline recovery tooling. Never imported by dist/ or the production Worker.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,readdirSync,lstatSync,realpathSync,mkdirSync,copyFileSync,existsSync,unlinkSync} from 'node:fs';
import {resolve,relative,dirname,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';

export const projectRoot=resolve(fileURLToPath(new URL('../../',import.meta.url)));
export const columns={catalog:['id','payload','revision','updated_by','change_action'],members:['email','role','active'],catalog_history:['revision','payload','archived_at','actor','action'],audit_log:['id','created_at','actor','action','target']};
const domains=['catalog','members','catalog_history','audit_log','r2'];
export const sha256=b=>createHash('sha256').update(b).digest('hex');
const fail=m=>{throw Error(m)};
export function outsideProject(path){
 const p=resolve(path);let parent=p;
 while(!existsSync(parent))parent=dirname(parent);
 const resolved=resolve(realpathSync(parent),relative(parent,p));
 if(resolved===projectRoot||resolved.startsWith(projectRoot+sep))fail('El destino debe estar fuera del repositorio.');
 return p;
}
function safeRelative(p){
 if(typeof p!=='string'||!p||p.includes('\\')||p.startsWith('/')||p.split('/').some(x=>!x||x==='.'||x==='..')||/^[a-z]:/i.test(p))fail('Ruta de respaldo no permitida.');
 return p;
}
function filesIn(dir,prefix=''){
 const out=[];
 for(const e of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
  const p=join(dir,e.name),r=prefix+e.name;
  if(e.isSymbolicLink())fail('No se admiten enlaces simbólicos.');
  if(e.isDirectory())out.push(...filesIn(p,r+'/'));
  else if(e.isFile())out.push(r);else fail('Tipo de archivo no admitido.');
 }
 return out;
}
export function schemaHashes(){return readdirSync(join(projectRoot,'drizzle')).filter(x=>x.endsWith('.sql')).sort().map(name=>({name,sha256:sha256(readFileSync(join(projectRoot,'drizzle',name)))}));}
function validateRow(table,row){
 const cols=columns[table];
 if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!cols.includes(k)))fail('Columnas inválidas: '+table);
 if(cols.some(k=>!Object.hasOwn(row,k)))fail('Columnas incompletas: '+table);
 if(Object.values(row).some(v=>v!==null&&!['string','number'].includes(typeof v)))fail('Valor no escalar: '+table);
 if(table==='catalog'||table==='catalog_history'){
  const payload=JSON.parse(row.payload);for(const k of ['movies','candy','upcoming'])if(!Array.isArray(payload[k]))fail('Catálogo incompleto.');
  if(!Number.isSafeInteger(row.revision)||row.revision<0)fail('Revisión inválida.');
 }
}
function checkReferences(row,keys){
 const db=JSON.parse(row.payload),ev=db.specialEvent;
 for(const key of imageKeys(db))if(!keys.has(key))fail('Faltan bytes de una imagen referenciada.');
 if(ev?.key&&!keys.has('events/'+ev.key))fail('Faltan bytes de un medio referenciado.');
}
export function validateSnapshot(s){
 if(s?.format!=='cinema-ccu-snapshot-v1'||!s.tables||!s.coverage||!Array.isArray(s.gaps)||typeof s.consistent!=='boolean')fail('Snapshot inválido o sin declaración de alcance.');
 if(!s.capturedAt||!s.source||typeof s.source!=='object'||Array.isArray(s.source))fail('Falta procedencia o fecha.');
 for(const table of Object.keys(columns)){
  const rows=s.tables[table];if(!Array.isArray(rows))fail('Falta tabla '+table);
  for(const row of rows)validateRow(table,row);
 }
 if(s.tables.catalog.length!==1||s.tables.catalog[0].id!==1)fail('Se requiere un catálogo con id 1.');
 if(s.tables.catalog_history.length>100||s.tables.audit_log.length>1000)fail('Retención incompatible con esquema vigente.');
 if(!Array.isArray(s.media))fail('Falta inventario de medios.');
 const keys=new Set(),paths=new Set();
 for(const m of s.media){
  if((!/^events\/[a-f0-9-]{36}$/.test(m.key)&&!(imageKey('/api/'+m.key)&&m.contentType?.startsWith('image/')))||!/^media\/[a-zA-Z0-9_.-]+$/.test(m.file)||!['image/jpeg','image/png','image/webp','video/mp4','video/webm'].includes(m.contentType))fail('Medio inválido.');
  safeRelative(m.file);if(keys.has(m.key)||paths.has(m.file))fail('Medio duplicado.');keys.add(m.key);paths.add(m.file);
 }
 const complete=domains.every(k=>s.coverage[k]==='complete')&&s.consistent&&s.gaps.length===0;
 if(complete){
  for(const row of [...s.tables.catalog,...s.tables.catalog_history])checkReferences(row,keys);
 }
 return {complete,counts:Object.fromEntries(Object.keys(columns).map(t=>[t,s.tables[t].length])),media:s.media.length};
}
function checkMediaInventory(snapshot,files){
 const hashes=new Map(files.map(f=>[f.path,f]));
 for(const m of snapshot.media){
  const expected=hashes.get(m.file);
  if((m.sha256!==undefined||m.size!==undefined)&&(m.sha256!==expected.sha256||m.size!==expected.bytes))fail('El inventario de origen no coincide con los bytes.');
 }
}
export function createBackup(input,output){
 input=resolve(input);if(lstatSync(input).isSymbolicLink())fail('Entrada simbólica no permitida.');
 output=outsideProject(output);if(existsSync(output))fail('El destino ya existe.');
 const snapshot=JSON.parse(readFileSync(join(input,'snapshot.json'),'utf8')),summary=validateSnapshot(snapshot);
 const expected=['snapshot.json',...snapshot.media.map(m=>m.file)].sort();
 const actual=filesIn(input).sort();if(JSON.stringify(actual)!==JSON.stringify(expected))fail('La entrada contiene archivos no inventariados o faltantes.');
 const manifest={format:'cinema-ccu-backup-v1',createdAt:new Date().toISOString(),complete:summary.complete,coverage:snapshot.coverage,gaps:snapshot.gaps,source:snapshot.source,schema:schemaHashes(),files:expected.map(path=>{const b=readFileSync(join(input,path));return {path,bytes:b.length,sha256:sha256(b)}})};
 checkMediaInventory(snapshot,manifest.files);
 mkdirSync(output,{mode:0o700});
 for(const f of manifest.files){const target=join(output,f.path);mkdirSync(dirname(target),{recursive:true,mode:0o700});writeFileSync(target,readFileSync(join(input,f.path)),{flag:'wx',mode:0o600});}
 writeFileSync(join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx',mode:0o600});
 return verifyBackup(output);
}
export function verifyBackup(directory,{requireComplete=false}={}){
 const dir=resolve(directory);if(lstatSync(dir).isSymbolicLink())fail('Respaldo simbólico no permitido.');
 const listed=filesIn(dir);if(!listed.includes('manifest.json'))fail('Falta manifest.json.');
 const manifest=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
 if(manifest.format!=='cinema-ccu-backup-v1'||!Array.isArray(manifest.files))fail('Manifiesto inválido.');
 const seen=new Set(['manifest.json']);
 for(const item of manifest.files){
  safeRelative(item.path);if(seen.has(item.path))fail('Ruta duplicada.');seen.add(item.path);
  const data=readFileSync(join(dir,item.path));if(data.length!==item.bytes||sha256(data)!==item.sha256)fail('Integridad incorrecta: '+item.path);
 }
 if(listed.length!==seen.size||listed.some(p=>!seen.has(p)))fail('Archivos no inventariados.');
 const snapshot=JSON.parse(readFileSync(join(dir,'snapshot.json'),'utf8')),summary=validateSnapshot(snapshot);
 if(manifest.complete!==summary.complete||JSON.stringify(manifest.coverage)!==JSON.stringify(snapshot.coverage)||JSON.stringify(manifest.gaps)!==JSON.stringify(snapshot.gaps))fail('Alcance inconsistente.');
 const expected=['snapshot.json',...snapshot.media.map(m=>m.file)].sort();
 if(JSON.stringify([...seen].filter(x=>x!=='manifest.json').sort())!==JSON.stringify(expected))fail('Medios o snapshot fuera del inventario.');
 checkMediaInventory(snapshot,manifest.files);
 if(JSON.stringify(manifest.schema)!==JSON.stringify(schemaHashes()))fail('El esquema local no coincide con el respaldo.');
 if(requireComplete&&!summary.complete)fail('Respaldo parcial: restauración rechazada por defecto.');
 return {manifest,snapshot,summary};
}
export function restoreLocal(backup,destination,{allowPartial=false}={}){
 const verified=verifyBackup(backup,{requireComplete:!allowPartial});
 const hashes=new Map(verified.manifest.files.map(f=>[f.path,f.sha256]));
 return rebuild(verified,destination,verified.snapshot.tables.catalog_history,(m,f)=>{
  copyFileSync(join(backup,m.file),f);
  if(sha256(readFileSync(f))!==hashes.get(m.file))fail('Medio restaurado no coincide.');
 });
}

// Validate each historical payload as it is consumed instead of retaining all versions.
export function restoreTransport(snapshot,count,history,getMedia,destination){
 const summary=validateSnapshot(snapshot);
 if(!summary.complete||snapshot.tables.catalog_history.length||!Number.isSafeInteger(count)||count<0||count>100)fail('Historial incompatible.');
 const keys=new Set(snapshot.media.map(m=>m.key));
 function* rows(){
  let n=0;
  for(const row of history){
   validateRow('catalog_history',row);checkReferences(row,keys);
   n++;yield row;
  }
  if(n!==count)fail('Historial incompleto.');
 }
 summary.counts.catalog_history=count;
 return rebuild({snapshot,summary},destination,rows(),(m,f)=>{
  const bytes=getMedia(m.file);
  if(bytes.length!==m.size||sha256(bytes)!==m.sha256)fail('Medio no coincide con su inventario.');
  writeFileSync(f,bytes,{flag:'wx',mode:0o600});
  if(sha256(readFileSync(f))!==m.sha256)fail('Medio restaurado no coincide.');
 });
}
function rebuild(verified,destination,history,copyMedia){
 const target=outsideProject(destination);
 if(existsSync(target))fail('La restauración requiere un destino nuevo.');
 mkdirSync(target,{mode:0o700});
 writeFileSync(join(target,'RESTORE_INCOMPLETE'),'No usar hasta que exista restore-report.json.\n',{mode:0o600});
 const sql=new DatabaseSync(join(target,'catalog.sqlite'));
 try{
  for(const item of schemaHashes())sql.exec(readFileSync(join(projectRoot,'drizzle',item.name),'utf8'));
  const digests=new Map();
  const digest=(cols,row)=>sha256(JSON.stringify(cols.map(k=>row[k])));
  sql.exec('BEGIN');
  try{for(const [table,cols] of Object.entries(columns)){
   const stmt=sql.prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(()=>'?').join(',')})`);
   const expected=[];
   for(const row of table==='catalog_history'?history:verified.snapshot.tables[table]){
    stmt.run(...cols.map(k=>row[k]));
    expected.push(digest(cols,row));
   }
   digests.set(table,expected.sort());
  }sql.exec('COMMIT')}catch(e){sql.exec('ROLLBACK');throw e}
  if(sql.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')fail('SQLite integrity_check falló.');
  for(const [table,cols] of Object.entries(columns)){
   const actual=[];
   for(const row of sql.prepare(`SELECT ${cols.join(',')} FROM ${table}`).iterate())actual.push(digest(cols,row));
   if(JSON.stringify(actual.sort())!==JSON.stringify(digests.get(table)))fail('Contenido restaurado no coincide: '+table);
  }
 }finally{sql.close()}
 for(const m of verified.snapshot.media){
  const f=join(target,m.file);mkdirSync(dirname(f),{recursive:true,mode:0o700});copyMedia(m,f);
 }
 const inventory=JSON.stringify(verified.snapshot.media);
 writeFileSync(join(target,'media-inventory.json'),inventory,{flag:'wx',mode:0o600});
 if(readFileSync(join(target,'media-inventory.json'),'utf8')!==inventory)fail('Inventario restaurado incorrecto.');
 const report={inventorySha256:sha256(inventory),format:'cinema-ccu-local-restore-v1',completedAt:new Date().toISOString(),complete:verified.summary.complete,scope:verified.snapshot.coverage,counts:verified.summary.counts,media:verified.summary.media,integrity:'ok',network:'none',source:verified.snapshot.source};
 writeFileSync(join(target,'restore-report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
 unlinkSync(join(target,'RESTORE_INCOMPLETE'));
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [command,input,output,...flags]=process.argv.slice(2);
 try{
  if(!input||!['pack','verify','restore-local'].includes(command)||flags.some(f=>f!=='--allow-partial'))fail('Uso: node scripts/ops/recovery.mjs pack entrada destino | verify respaldo | restore-local respaldo destino [--allow-partial]');
  let result;
  if(command==='pack'){if(!output)fail('Falta destino.');result=createBackup(input,output).summary;}
  else if(command==='verify')result=verifyBackup(input).summary;
  else{if(!output)fail('Falta destino.');result=restoreLocal(input,output,{allowPartial:flags.includes('--allow-partial')});}
  console.log(JSON.stringify(result,null,2));
 }catch(e){console.error(e.message);process.exitCode=1;}
}
