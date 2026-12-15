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
export async function loadCatalog(options={}){
 const {previous,base=globalThis.location?.href,now=()=>Date.now(),cacheTimeout=600}=options;
 const key=new URL('./offline-catalog.json',base).href;
 // WebKit may block or reject storage. Only touch it after a change or on cold fallback.
 const openCache=()=>bounded(()=>{
  const storage='storage' in options?options.storage:globalThis.caches;
  return storage?.open('cinema-ccu-public-catalog-v1');
 },cacheTimeout);
 let current;
 try{current=await publicSnapshot(options)}
 catch(error){
  if(validCatalog(previous?.data))return {...previous,offline:true};
  const cache=await openCache();
  const snapshot=await bounded(async()=>{const cached=await cache?.match(key);return cached?.json()},cacheTimeout);
  if(snapshot&&validCatalog(snapshot.data)&&Number.isFinite(snapshot.savedAt))return {...snapshot,offline:true,saved:true};
  throw error;
 }
 const checkedAt=now();
 if(current===previous&&previous.saved)return {...previous,checkedAt};
 const snapshot={data:current.data,revision:current.revision,savedAt:checkedAt};
 const cache=await openCache();
 const saved=!!cache&&await bounded(async()=>{
  await cache.put(key,new Response(JSON.stringify(snapshot),{headers:{'Content-Type':'application/json'}}));
  return true;
 },cacheTimeout)===true;
 return {...snapshot,checkedAt,offline:false,saved};
}
