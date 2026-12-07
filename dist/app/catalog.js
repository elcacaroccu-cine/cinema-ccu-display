export const PUBLIC_API='https://cinema-ccu-display.diosdelcine.chatgpt.site/api/state';
export function validCatalog(db){return db&&['movies','candy','upcoming'].every(k=>Array.isArray(db[k]));}
// Persist only the anonymous public response; never request identity or admin APIs.
export async function loadCatalog({fetcher=fetch,storage=globalThis.caches,base=globalThis.location?.href,now=()=>Date.now()}={}){
 let cache;try{cache=await storage?.open('cinema-ccu-public-catalog-v1')}catch{}
 const key=new URL('./offline-catalog.json',base).href;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{
  const response=await fetcher(PUBLIC_API,{credentials:'omit',cache:'no-store',signal:controller.signal});
  if(!response.ok)throw Error('Sin respuesta de la cartelera');
  const {data,revision}=await response.json();if(!validCatalog(data))throw Error('Respuesta inválida');
  const snapshot={data,revision,savedAt:now()};let saved=false;
  try{if(cache){await cache.put(key,new Response(JSON.stringify(snapshot),{headers:{'Content-Type':'application/json'}}));saved=true}}catch{}
  return {...snapshot,offline:false,saved};
 }catch(error){
  try{const cached=await cache?.match(key);if(cached){const snapshot=await cached.json();if(validCatalog(snapshot.data)&&Number.isFinite(snapshot.savedAt))return {...snapshot,offline:true,saved:true}}}catch{}
  throw error;
 }finally{clearTimeout(timer)}
}
