// Offline only. No HTTP listener, provider credential, scheduler installation or upload.
import {backup,DatabaseSync} from 'node:sqlite';
import {basename,join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {lstatSync,realpathSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync,
 renameSync,existsSync,readdirSync,copyFileSync,constants,chmodSync} from 'node:fs';
import {pueblaDay} from '../../dist/app/branding.js';
import {mediaFile} from '../central/store.mjs';
import {accessStore} from '../central/access.mjs';
import {exportAndCheck} from './export/reader.mjs';
import {unpack} from './export/unpack.mjs';
import {outsideProject,sha256} from './recovery.mjs';

function requireOK(value,message='Copia no verificable.'){
 if(!value)throw Error(message);
}
function directory(path,privateRoot=false){
 const dir=outsideProject(path),stat=lstatSync(dir);
 requireOK(stat.isDirectory()&&realpathSync(dir)===dir,'Se requiere una carpeta externa sin enlaces.');
 if(privateRoot&&process.platform!=='win32'){
  requireOK((stat.mode&0o077)===0&&stat.uid===process.getuid(),'Usa una carpeta personal con permisos 0700.');
 }
 return dir;
}
function regular(path){
 const stat=lstatSync(path);
 requireOK(stat.isFile()&&stat.nlink===1&&realpathSync(path)===path,'Se requiere un archivo regular sin enlaces.');
 return path;
}
function write(path,bytes){writeFileSync(path,bytes,{mode:0o600,flag:'wx'})}
function read(path){return readFileSync(regular(path))}
function folder(path){mkdirSync(path,{mode:0o700});return path}
function cloneFile(src,dst){
 copyFileSync(regular(src),dst,constants.COPYFILE_EXCL);
 chmodSync(dst,0o600);
}
function inventory(db){
 return db.prepare("SELECT type,name,sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name").all();
}
function checkNetwork(db){
 const model=new DatabaseSync(':memory:');
 try{
  model.exec(readFileSync(new URL('../central/schema.sql',import.meta.url),'utf8'));
  accessStore(model,{principals:[]});
  if(db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='offers'").get()){
   model.exec(readFileSync(new URL('../central/distribution.sql',import.meta.url),'utf8'));
   if(db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='culture_texts'").get()){
    model.exec(readFileSync(new URL('../central/culture.sql',import.meta.url),'utf8'));
   }
   if(db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='exhibition_grants'").get()){
    model.exec(readFileSync(new URL('../central/rights.sql',import.meta.url),'utf8'));
   }
  }
  requireOK(JSON.stringify(inventory(db))===JSON.stringify(inventory(model)),'Esquema de red incompatible.');
 }finally{model.close()}
 requireOK(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok'&&
  db.prepare('PRAGMA foreign_key_check').all().length===0,'Integridad de la red incorrecta.');
 const venues=db.prepare('SELECT count(*) n FROM venues').get().n;
 requireOK(venues>0&&!db.prepare(`SELECT 1 FROM venues v WHERE NOT EXISTS
  (SELECT 1 FROM memberships m WHERE m.venue_id=v.venue_id AND m.active=1 AND m.role='Administrador') LIMIT 1`).get(),
 'Sede sin administrador activo.');
 return {venues,assets:db.prepare('SELECT venue_id,digest,size FROM assets ORDER BY venue_id,digest').all()};
}
function inspectNetwork(path){
 const db=new DatabaseSync(regular(path),{readOnly:true});
 try{return checkNetwork(db)}finally{db.close()}
}
function copyMedia(assets,from,to){
 const seen=new Map();
 for(const {venue_id,digest,size} of assets){
  const file=mediaFile(venue_id,digest);
  if(seen.has(file)){requireOK(seen.get(file)===size);continue}
  const target=join(to,file);
  cloneFile(join(from,file),target);
  const data=read(target);
  requireOK(data.length===size&&sha256(data)===digest,'Imagen de sede dañada.');
  seen.set(file,size);
 }
 return seen.size;
}
async function captureNetwork({database,media},dest){
 const original=regular(outsideProject(database)),images=directory(media);
 const db=new DatabaseSync(original,{readOnly:true}),file=join(dest,'central.sqlite');
 try{await backup(db,file)}finally{db.close()}
 chmodSync(file,0o600);
 const {assets}=inspectNetwork(file);
 copyMedia(assets,images,folder(join(dest,'media')));
 return sha256(read(file));
}
function recoverNetwork(source,expected,target){
 requireOK(readdirSync(source).sort().join(',')==='central.sqlite,media');
 const original=join(source,'central.sqlite'),restored=join(folder(target),'central.sqlite');
 cloneFile(original,restored);
 requireOK(sha256(read(restored))===expected,'Huella SQLite incorrecta.');
 const {venues,assets}=inspectNetwork(restored);
 const from=directory(join(source,'media'));
 const media=copyMedia(assets,from,folder(join(target,'media')));
 requireOK(readdirSync(from).length===media,'Archivos fuera de inventario.');
 return {venues,media};
}

// The injected reader is limited to rehearsals. No login headers are synthesized here.
async function captureCatalog({post},dest){
 folder(join(dest,'datos'));folder(join(dest,'media'));
 const result=await exportAndCheck(post,null,null,()=>{},'ensayo',(name,bytes)=>write(join(dest,name),bytes));
 return result.sha256;
}
function recoverCatalog(source,expected,target,day){
 const metadata=read(join(source,'inventario.json'));
 requireOK(sha256(metadata)===expected,'Huella de inventario incorrecta.');
 const {revision,capturedAt,source:kind}=JSON.parse(metadata);
 if(day)requireOK(pueblaDay(new Date(capturedAt))===day&&Date.parse(capturedAt)<=Date.now()+60000,'El corte no es del día.');
 const report=unpack(source,expected,target,{direct:true});
 requireOK(report.complete&&report.integrity==='ok');
 return {source:kind,revision,counts:report.counts,media:report.media};
}
function transport({input,expected},dest,day){
 const src=directory(input),manifest=read(join(src,'inventario.json'));
 requireOK(sha256(manifest)===expected,'Huella de inventario incorrecta.');
 const meta=JSON.parse(manifest);
 requireOK(pueblaDay(new Date(meta.capturedAt))===day,'El corte no es del día.');
 // Copy only flat data and media folders. The unpacker checks the full staged inventory.
 requireOK(readdirSync(src).every(name=>['inventario.json','datos','media'].includes(name)));
 for(const d of ['datos','media']){
  const from=join(src,d),to=folder(join(dest,d));
  if(!existsSync(from))continue;
  for(const name of readdirSync(directory(from)))cloneFile(join(from,name),join(to,name));
 }
 write(join(dest,'inventario.json'),manifest);
 return expected;
}
function verifyDay(path,kind,day,scratch,expected){
 requireOK(readdirSync(path).sort().join(',')==='data,receipt.json');
 const receipt=JSON.parse(read(join(path,'receipt.json')));
 requireOK(Object.keys(receipt).sort().join(',')==='day,kind,report,sha256');
 requireOK(receipt.kind===kind&&receipt.day===day&&/^[a-f0-9]{64}$/.test(receipt.sha256));
 if(expected!==undefined)requireOK(receipt.sha256===expected,'La huella externa no coincide.');
 const source=directory(join(path,'data'));
 const report=kind==='central'?recoverNetwork(source,receipt.sha256,scratch):recoverCatalog(source,receipt.sha256,scratch,day);
 requireOK(JSON.stringify(report)===JSON.stringify(receipt.report));
 return receipt;
}
export function recoverCopy(path,expected,destination){
 const source=directory(path),target=outsideProject(destination);
 requireOK(target===join(realpathSync(resolve(target,'..')),basename(target))&&!target.startsWith(source+sep));
 requireOK(!existsSync(target)&&/^[a-f0-9]{64}$/.test(expected),'Se requiere una huella externa y un destino nuevo.');
 const receipt=JSON.parse(read(join(source,'receipt.json')));
 requireOK(receipt.sha256===expected&&['central','ensayo','transport'].includes(receipt.kind)&&/^\d{4}-\d{2}-\d{2}$/.test(receipt.day));
 return verifyDay(source,receipt.kind,receipt.day,target,expected);
}

// One destination per source. Commit only after the independent recovery succeeds.
export async function daily(options){
 const {kind}=options,day=pueblaDay();
 requireOK(['central','ensayo','transport'].includes(kind),'Modo inválido.');
 const root=directory(options.root,true),name=kind+'-'+day,final=join(root,name);
 const work=mkdtempSync(join(root,'.ccu-'));
 try{
  const restore=join(work,'restore');
  if(existsSync(final)){
   const receipt=verifyDay(directory(final),kind,day,restore);
   if(kind==='transport')requireOK(receipt.sha256===options.expected,'Ya se guardó otro corte para hoy.');
   return {...receipt,created:false};
  }
  const candidate=folder(join(work,'candidate')),data=folder(join(candidate,'data'));
  const digest=kind==='central'?await captureNetwork(options,data):
   kind==='ensayo'?await captureCatalog(options,data):transport(options,data,day);
  const report=kind==='central'?recoverNetwork(data,digest,restore):recoverCatalog(data,digest,restore,day);
  const receipt={kind,day,sha256:digest,report};
  write(join(candidate,'receipt.json'),JSON.stringify(receipt));
  requireOK(!existsSync(final),'Ya terminó otra ejecución.');
  renameSync(candidate,final);
  return {...receipt,created:true};
 }finally{rmSync(work,{recursive:true,force:true})}
}

// Incoming folders and independent fingerprints are indexed by Puebla calendar day.
export function inbox(input,proofs,root){
 return day=>{
  const from=directory(input),trust=directory(proofs,true);
  requireOK(from!==trust&&!trust.startsWith(from+sep)&&!from.startsWith(trust+sep),'Separa el inventario de sus huellas.');
  const expected=read(join(trust,day+'.sha256')).toString('utf8').trim();
  requireOK(/^[a-f0-9]{64}$/.test(expected));
  return {kind:'transport',input:join(from,day),expected,root};
 };
}

export function watch(options,notify,{timer=setTimeout,clear=clearTimeout}={}){
 let handle,stopped=false,last;
 async function tick(){
  try{
   if(last!==pueblaDay()){
    const receipt=await daily(typeof options==='function'?options(pueblaDay()):options);
    last=receipt.day;
    notify({ok:true,receipt});
   }
  }catch{notify({ok:false,message:'Sin copia verificada. Revisar la entrada y el destino.'})}
  finally{if(!stopped)handle=timer(tick,15*60*1000)}
 }
 tick();
 return ()=>{stopped=true;clear(handle)};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [action,a,b,c]=process.argv.slice(2);
 try{
  requireOK(a&&b&&c&&process.argv.length===6);
  if(action==='restore')console.log(JSON.stringify(recoverCopy(a,b,c)));
  else if(action==='check')console.log(JSON.stringify(recoverCatalog(directory(a),b,c)));
  else{
   requireOK(['central','watch-central','transport','watch-transport'].includes(action));
   if(action.startsWith('watch-'))watch(action==='watch-central'?{kind:'central',database:a,media:b,root:c}:inbox(a,b,c),e=>console.log(JSON.stringify(e)));
   else console.log(JSON.stringify(await daily(action==='transport'?{kind:action,input:a,expected:b,root:c}:
    {kind:action,database:a,media:b,root:c})));
  }
 }catch{console.error('Operación rechazada. Revisa el modo, las rutas, la fecha y la huella.');process.exitCode=1}
}
