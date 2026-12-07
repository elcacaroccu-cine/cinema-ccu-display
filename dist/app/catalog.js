export const PUBLIC_API='https://cinema-ccu-display.diosdelcine.chatgpt.site/api/state';
export function validCatalog(db){return db&&['movies','candy','upcoming'].every(k=>Array.isArray(db[k]));}
// Persist only the anonymous public response; never request identity or admin APIs.
export async function bounded(operation,ms=600){
 let timer;try{return await Promise.race([Promise.resolve().then(operation),new Promise(resolve=>{timer=setTimeout(()=>resolve(undefined),ms)})])}catch{return undefined}finally{clearTimeout(timer)}
}
export async function loadCatalog(options={}){
 const {fetcher=fetch,base=globalThis.location?.href,now=()=>Date.now(),cacheTimeout=600,networkTimeout=30000}=options;
 // Some WebKit storage operations may reject or never settle. Start the
 // network independently, and bound every optional cache operation.
 const cachePromise=bounded(()=>{
  const storage='storage' in options?options.storage:globalThis.caches;
  return storage?.open('cinema-ccu-public-catalog-v1');
 },cacheTimeout);
 const key=new URL('./offline-catalog.json',base).href;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),networkTimeout);
 try{
  const response=await fetcher(PUBLIC_API,{credentials:'omit',cache:'no-store',signal:controller.signal});
  if(!response.ok)throw Error('Sin respuesta de la cartelera');
  const {data,revision}=await response.json();if(!validCatalog(data))throw Error('Respuesta inválida');
  const snapshot={data,revision,savedAt:now()};let saved=false;
  const cache=await cachePromise;
  if(cache)saved=await bounded(async()=>{await cache.put(key,new Response(JSON.stringify(snapshot),{headers:{'Content-Type':'application/json'}}));return true},cacheTimeout)===true;
  return {...snapshot,offline:false,saved};
 }catch(error){
  const cache=await cachePromise;
  const snapshot=await bounded(async()=>{const cached=await cache?.match(key);return cached?.json()},cacheTimeout);
  if(snapshot&&validCatalog(snapshot.data)&&Number.isFinite(snapshot.savedAt))return {...snapshot,offline:true,saved:true};
  throw error;
 }finally{clearTimeout(timer)}
}
