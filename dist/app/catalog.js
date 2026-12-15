export const PUBLIC_API='https://cinema-ccu-display.diosdelcine.chatgpt.site/api/state';
export function validCatalog(db){return db&&['movies','candy','upcoming'].every(k=>Array.isArray(db[k]));}

// Lobby and PWA share the anonymous transport, never the administrator's state.
export async function publicSnapshot({fetcher=fetch,previous,networkTimeout=30000}={}){
 const revision=previous?.revision;
 const conditional=Number.isSafeInteger(revision)&&revision>0&&validCatalog(previous.data)&&!previous.offline;
 const day=previous?.data?.branding?.day;
 const url=conditional?PUBLIC_API+'?since='+revision+(day?'&day='+encodeURIComponent(day):''):PUBLIC_API;
 const controller=typeof AbortController==='function'?new AbortController():null;
 let timer;
 async function request(){
  const response=await fetcher(url,{credentials:'omit',cache:'no-store',signal:controller?.signal});
  if(response.status===204){
   if(!conditional)throw Error('Respuesta inválida sin cartelera previa.');
   return previous;
  }
  if(!response.ok)throw Error('No se pudo descargar la cartelera compartida. Se conserva la última visible.');
  const {data,revision:next}=await response.json();
  if(!validCatalog(data))throw Error('Cartelera publicada inválida.');
  // Older servers always send 200. Do not interrupt a trailer on every tick.
  if(previous&&!previous.offline&&revision===next&&JSON.stringify(data)===JSON.stringify(previous.data))return previous;
  return {data,revision:next};
 }
 try{
  return await Promise.race([request(),new Promise((_,reject)=>{
   timer=setTimeout(()=>{reject(Error('Tiempo de espera agotado.'));controller?.abort()},networkTimeout);
  })]);
 }finally{clearTimeout(timer)}
}

export async function bounded(operation,ms=600){
 let timer;try{return await Promise.race([Promise.resolve().then(operation),new Promise(resolve=>{timer=setTimeout(()=>resolve(undefined),ms)})])}catch{return undefined}finally{clearTimeout(timer)}
}
// Store only the public snapshot. A separate key per app root keeps subpaths apart.
function publicStore(options,key,timeout,value){
 return new Promise(resolve=>{
  let db,tx,done=false;
  function finish(result){
   if(done)return;
   done=true;clearTimeout(timer);db?.close();resolve(result);
  }
  const timer=setTimeout(()=>{
   try{tx?.abort()}catch{/* Already closed. */}
   finish();
  },timeout);
  try{
   const factory='indexed' in options?options.indexed:globalThis.indexedDB;
   if(!factory){finish();return}
   const request=factory.open('cinema-ccu-public',1);
   request.onerror=request.onblocked=()=>finish();
   request.onupgradeneeded=()=>{
    if(done)request.transaction.abort();
    else request.result.createObjectStore('catalog');
   };
   request.onsuccess=()=>{
    db=request.result;
    if(done){db.close();return}
    try{
     tx=db.transaction('catalog',value?'readwrite':'readonly');
     const store=tx.objectStore('catalog');
     const op=value?store.put(value,key):store.get(key);
     tx.oncomplete=()=>finish(value?true:op.result);
     tx.onabort=tx.onerror=()=>finish();
    }catch{finish()}
   };
  }catch{finish()}
 });
}
export async function loadCatalog(options={}){
 const {previous,base=globalThis.location?.href,now=()=>Date.now(),cacheTimeout=600}=options;
 const key=new URL('./offline-catalog.json',base).href;
 // WebKit may block or reject storage. Only touch it after a change or on cold fallback.
 const openCache=()=>bounded(()=>{
  const storage='storage' in options?options.storage:globalThis.caches;
  return storage?.open('cinema-ccu-public-catalog-v1');
 },cacheTimeout);
 // A slow response must not keep a previous visitor on an empty screen.
 // Never send a disk-only revision to the API or overwrite a newer response.
 async function readCopy(){
  const copies=await Promise.all([
   publicStore(options,key,cacheTimeout),
   bounded(async()=>{const cache=await openCache();const cached=await cache?.match(key);return cached?.json()},cacheTimeout)
  ]);
  const copy=copies.filter(c=>validCatalog(c?.data)&&Number.isFinite(c.savedAt)&&Math.abs(c.savedAt)<=8640000000000000)
   .sort((a,b)=>b.savedAt-a.savedAt)[0];
  if(copy)return {data:copy.data,revision:copy.revision,savedAt:copy.savedAt,offline:true,saved:true};
 }
 let current,reading,previewTimer,pending=true;
 if(!previous&&options.onPreview){
  previewTimer=setTimeout(async()=>{
   reading=readCopy();
   const copy=await reading;
   if(copy&&pending){
    try{options.onPreview(copy)}catch{/* A bad cached record cannot block the live request. */}
   }
  },options.previewDelay??750);
 }
 try{current=await publicSnapshot(options)}
 catch(error){
  pending=false;clearTimeout(previewTimer);
  if(validCatalog(previous?.data))return {...previous,offline:true};
  const copy=await (reading||readCopy());
  if(copy)return copy;
  throw error;
 }finally{pending=false;clearTimeout(previewTimer)}
 const checkedAt=now();
 if(current===previous&&previous.saved)return {...previous,checkedAt};
 const snapshot={data:current.data,revision:current.revision,savedAt:checkedAt};
 const saved=await publicStore(options,key,cacheTimeout,snapshot)||await bounded(async()=>{
  const cache=await openCache();
  if(!cache)return false;
  await cache.put(key,new Response(JSON.stringify(snapshot),{headers:{'Content-Type':'application/json'}}));
  return true;
 },cacheTimeout)===true;
 return {...snapshot,checkedAt,offline:false,saved};
}
