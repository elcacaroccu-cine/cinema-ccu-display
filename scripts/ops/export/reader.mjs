// Data stay in the owner's browser. Verify each record after restoring the generated archive.
export async function exportAndCheck(post,archive,temporary,progress,source,writeEntry){
 const enc=new TextEncoder(),dec=new TextDecoder();
 const requireOK=(ok,msg)=>{if(!ok)throw Error(msg)};
 const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
 const collect=async()=>{
  const index=await post('index');
  requireOK(index.tables.join(',')==='audit_log,catalog,catalog_history,members'&&index.current.length===1&&index.current[0].id===1,'Las tablas requieren revisión.');
  let cursor=null;const cursors=new Set(),objects=[];
  do{
   requireOK(!cursors.has(cursor),'Página repetida de archivos.');cursors.add(cursor);
   const page=await post('objects',{cursor});
   objects.push(...page.objects);cursor=page.cursor;
  }while(cursor!==null);
  requireOK(new Set(objects.map(o=>o.key)).size===objects.length,'Inventario duplicado.');
  return {...index,objects};
 };
 const index=await collect(),records=[],proof=[],seen=new Set(),refs=new Set();
 const add=async (name,bytes)=>{
  requireOK(!seen.has(name),'Archivo duplicado.');seen.add(name);
  const entry={name,size:bytes.length,sha256:await hash(bytes)};
  proof.push(entry);
  if(writeEntry)await writeEntry(name,bytes);
  else records.push({name,bytes});
  return entry;
 };
 const json=(name,value)=>add(name,enc.encode(JSON.stringify(value)));
 const verifyPayload=row=>{
  const data=JSON.parse(row.payload);
  requireOK(['movies','candy','upcoming'].every(k=>Array.isArray(data[k])),'Catálogo incompleto.');
  if(data.specialEvent?.key)refs.add('events/'+data.specialEvent.key);
 };
 const rows=[...index.current.map(item=>({...item,table:'catalog'})),...index.history.map(item=>({...item,table:'catalog_history'}))];
 for(const [i,{table,revision}] of rows.entries()){
  progress('Leyendo versiones de la cartelera',i+1,rows.length);
  const row=await post(table,{revision});
  requireOK(row.revision===revision,'La revisión cambió.');verifyPayload(row);
  await json('datos/'+table+'-'+revision+'.json',row);
 }
 await json('datos/members.json',index.members);
 await json('datos/audit_log.json',index.audit);
 const media=[];
 for(const [i,o] of index.objects.entries()){
  progress('Comprobando archivos',i+1,index.objects.length);
  const bytes=await post('object',{key:o.key,etag:o.etag,version:o.version});
  requireOK(bytes.length===o.size&&o.etag&&o.version,'Tamaño o versión incorrectos.');
  const file='media/objeto-'+i,entry=await add(file,bytes);
  media.push({...o,file,contentType:o.httpMetadata.contentType,sha256:entry.sha256});
  refs.delete(o.key);
 }
 requireOK(!refs.size,'Faltan archivos referenciados en la cartelera o historial.');
 const final=await collect();
 requireOK(JSON.stringify(index)===JSON.stringify(final),'Hubo cambios durante el respaldo. Vuelve a intentarlo.');
 const counts={catalog:1,catalog_history:index.history.length,members:index.members.length,audit_log:index.audit.length,r2:media.length};
 const info={format:'cinema-ccu-transport-v1',capturedAt:new Date().toISOString(),source,counts,revision:index.current[0].revision,
  history:index.history.map(x=>x.revision),media,files:[...proof]};
 const manifest=await json('inventario.json',info);
 // Offline runner persists each entry and checks it through unpack + restoreLocal.
 if(writeEntry)return {revision:info.revision,sha256:manifest.sha256};
 progress('Creando ZIP verificado',0,1);
 const {zip,read}=await archive(records);
 for(const record of records)record.bytes=null;
 await temporary(async store=>{
  for(const [i,item] of proof.entries()){
   progress('Restaurando en la base temporal',i+1,proof.length);
   const bytes=await read(i);
   if(item.name.endsWith('.json')){
    const row=JSON.parse(dec.decode(bytes));
    if(item.name.startsWith('datos/catalog'))verifyPayload(row);
   }
   await store.write(item.name,bytes);
  }
  for(const [i,item] of proof.entries()){
   progress('Cotejando los registros recuperados',i+1,proof.length);
   const bytes=await store.read(item.name);
   requireOK(bytes.length===item.size&&await hash(bytes)===item.sha256,'La recuperación no coincide.');
  }
 });
 return {zip,counts,revision:info.revision,sha256:manifest.sha256,verified:proof.length};
}
