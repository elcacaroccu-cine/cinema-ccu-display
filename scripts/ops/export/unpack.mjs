// Offline only. Convert a freshly extracted, private transport into the existing recovery format.
import {readFileSync,writeFileSync,lstatSync,readdirSync,mkdirSync,realpathSync} from 'node:fs';
import {join,resolve,basename,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createBackup,restoreLocal,restoreTransport,sha256,projectRoot,validateSnapshot} from '../recovery.mjs';

function ensure(ok){if(!ok)throw Error('Inventario, huella o ubicación incorrecta. No se certificó la recuperación.')}
export function unpack(source,expected,output,{direct=false}={}){
 const input=realpathSync(source),parent=realpathSync(resolve(output,'..'));
 ensure(parent!==projectRoot&&!parent.startsWith(projectRoot+sep));
 const destination=join(parent,basename(resolve(output)));
 const get=name=>{const file=join(input,name);ensure(lstatSync(file).isFile()&&realpathSync(file)===file);return readFileSync(file)};
 const manifest=get('inventario.json');
 ensure(sha256(manifest)===expected);
 const info=JSON.parse(manifest);
 ensure(info.format==='cinema-ccu-transport-v1'&&['sites-24','sites-29','ensayo'].includes(info.source));
 const names=new Map();
 for(const f of info.files){
  ensure(/^(datos\/(catalog(-\d+|_history-\d+)|members|audit_log)\.json|media\/objeto-\d+)$/.test(f.name)&&!names.has(f.name));
  names.set(f.name,f);
 }
 const checked=name=>{
  const f=names.get(name);
  ensure(f);names.delete(name);
  const bytes=get(name);ensure(bytes.length===f.size&&sha256(bytes)===f.sha256);return bytes;
 };
 const row=(kind,rev)=>{
  const obj=JSON.parse(checked('datos/'+kind+(rev===undefined?'':'-'+rev)+'.json'));
  if(rev!==undefined)ensure(obj.revision===rev);
  return obj;
 };
 ensure(Number.isSafeInteger(info.revision)&&info.revision>=0);
 ensure(Array.isArray(info.history)&&info.history.length<=100&&info.history.every(n=>Number.isSafeInteger(n)&&n>=0&&n<info.revision));
 ensure(new Set(info.history).size===info.history.length);
 function* history(){for(const v of info.history)yield row('catalog_history',v)}
 const tables={catalog:[row('catalog',info.revision)],catalog_history:direct?[]:[...history()],members:row('members'),audit_log:row('audit_log')};
 const snapshot={format:'cinema-ccu-snapshot-v1',source:{kind:info.source,manifestSha256:expected},capturedAt:info.capturedAt,
  consistent:true,coverage:{catalog:'complete',catalog_history:'complete',members:'complete',audit_log:'complete',r2:'complete'},gaps:[],tables,media:info.media};
 const check=validateSnapshot(snapshot);
 check.counts.catalog_history=info.history.length;
 ensure(info.media.every(m=>/^media\/objeto-\d+$/.test(m.file)));
 ensure(info.files.length===3+info.history.length+info.media.length);
 for(const [key,n] of Object.entries({...check.counts,r2:check.media}))ensure(n===info.counts[key]);
 const inventory=readdirSync(input,{recursive:true,withFileTypes:true});
 ensure(inventory.every(f=>f.isFile()||f.isDirectory())&&inventory.filter(f=>f.isFile()).length===info.files.length+1);
 mkdirSync(destination,{mode:0o700});
 const temp=join(destination,'entrada'),backup=join(destination,'respaldo'),restored=join(destination,'recuperado');
 if(direct){
  const result=restoreTransport(snapshot,info.history.length,history(),checked,restored);
  ensure(names.size===0);
  return result;
 }
 mkdirSync(temp,{mode:0o700});mkdirSync(join(temp,'media'),{mode:0o700});
 for(const m of info.media){
  const body=checked(m.file);
  ensure(m.size===body.length&&m.sha256===sha256(body));
  writeFileSync(join(temp,m.file),body,{flag:'wx',mode:0o600});
 }
 ensure(names.size===0);
 writeFileSync(join(temp,'snapshot.json'),JSON.stringify(snapshot),{flag:'wx',mode:0o600});
 createBackup(temp,backup);
 return restoreLocal(backup,restored);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [input,digest,output]=process.argv.slice(2);
 if(!input||!digest||!output)throw Error('Indica carpeta extraída, SHA-256 del inventario y carpeta destino nueva.');
 try{const r=unpack(input,digest,output);console.log({integrity:r.integrity,counts:r.counts,media:r.media})}
 catch{console.error('No se pudo validar la restauración. Conserva el ZIP y revisa la ruta y la huella.');process.exitCode=1}
}
