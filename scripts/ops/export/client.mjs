async function temporary(check){
 const name='ccu-restore-'+crypto.randomUUID();
 const request=op=>new Promise((ok,bad)=>{op.onsuccess=()=>ok(op.result);op.onerror=()=>bad(op.error)});
 const open=indexedDB.open(name,1);
 open.onupgradeneeded=()=>open.result.createObjectStore('data');
 const db=await request(open);
 try{
  await check({
   write:(key,value)=>new Promise((ok,bad)=>{
    const tx=db.transaction('data','readwrite');tx.oncomplete=ok;tx.onabort=()=>bad(tx.error);
    tx.objectStore('data').add(value,key);
   }),
   read:key=>request(db.transaction('data').objectStore('data').get(key))
  });
 }finally{db.close();await request(indexedDB.deleteDatabase(name))}
}

async function post(operation,data={}){
 const response=await fetch('./'+operation,{method:'POST',mode:'same-origin',credentials:'same-origin',cache:'no-store',redirect:'error',
  headers:{'Content-Type':'application/json','X-CCU-Recovery':'1'},body:JSON.stringify(data)});
 if(!response.ok)throw Error('Se interrumpió la operación '+operation+' ('+response.status+').');
 return operation==='object'?new Uint8Array(await response.arrayBuffer()):response.json();
}
const run=document.querySelector('button'),status=document.querySelector('[role=status]'),bar=document.querySelector('progress'),download=document.querySelector('#zip');
function progress(label,n,total){bar.hidden=false;bar.max=total;bar.value=n;status.textContent=label+' · '+n+' de '+total}
run.onclick=async()=>{
 run.disabled=true;status.textContent='Comprobando el acceso y el inventario…';
 try{
  if(RECOVERY_MODE==='ensayo')await post('ensayo');
  const result=await exportAndCheck(post,makeArchive,temporary,progress,RECOVERY_MODE);
  const c=result.counts;
  const output=['Verificación correcta · Revisión '+result.revision,c.catalog+' catálogo · '+c.catalog_history+' versiones previas',
   c.members+' miembros · '+c.audit_log+' registros de actividad · '+c.r2+' archivos',
   result.verified+' entradas restauradas y cotejadas · '+result.zip.size+' bytes','SHA-256 del inventario '+result.sha256];
  status.textContent=output.join('\n');
  bar.hidden=true;
  download.href=URL.createObjectURL(result.zip);
  download.download='Cinema_CCU_'+(RECOVERY_MODE==='ensayo'?'ENSAYO':'D1_R2')+'_rev'+result.revision+'.zip';
  download.hidden=false;run.hidden=true;
 }catch(e){status.textContent='No se certificó la copia. '+e.message;run.disabled=false;bar.hidden=true}
};
