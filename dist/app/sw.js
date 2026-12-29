const CACHE='cinema-ccu-app-shell-v11';
const SHELL=['./','./index.html','./app.css','./app.js','./agenda.js','./startup.js','./visita.js','./guia.js','./lecturas.js','./directorio.js','./catalog.js','./branding.js','./public-links.js','./references.js','./brand-original.png','./util.js','./screenings.js','./manifest.webmanifest','./cinema-icon-180.png','./cinema-icon-192.png','./cinema-icon-512.png','./placeholder.svg'];
const OPTIONAL=['./butacas.jpg','./qr-cinema.svg','./tmdb-logo.svg','./brand-symbol-original.png','./facebook.svg'];
const ROOT=new URL('./',self.location.href);
const ASSETS=new Set(SHELL.concat(OPTIONAL).map(path=>new URL(path,ROOT).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 // An unavailable decorative asset must not invalidate the core offline shell.
 await cache.addAll(SHELL);
 await Promise.all(OPTIONAL.map(async path=>{try{await cache.addAll([path])}catch{/* Retry online when requested. */}}));
 // Keep a working version in use until the visitor accepts the update or exits.
 if(!self.registration?.active)await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('cinema-ccu-app-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE')self.skipWaiting()});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 // Section anchors identify positions inside the same cached document.
 url.hash="";
 // Never intercept API, administration, media or third-party requests.
 if(request.method!=='GET'||url.origin!==ROOT.origin||url.search||!ASSETS.has(url.href))return;
 event.respondWith((async()=>{
  let timer;
  try {
   const cached=await Promise.race([caches.open(CACHE).then(cache=>cache.match(url.href)).catch(()=>undefined),new Promise(resolve=>{timer=setTimeout(resolve,600)})]);
   return cached||fetch(request);
  }catch{return fetch(request)}finally{clearTimeout(timer)}
 })());
});
