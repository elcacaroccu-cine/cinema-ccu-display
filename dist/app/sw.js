const CACHE='cinema-ccu-app-shell-v1';
const SHELL=['./','./index.html','./app.css','./app.js','./catalog.js','./util.js','./screenings.js','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png','./placeholder.svg'];
const ROOT=new URL('./',self.location.href);
const ASSETS=new Set(SHELL.map(path=>new URL(path,ROOT).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('cinema-ccu-app-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE')self.skipWaiting()});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 // Never intercept API, administration, media or third-party requests.
 if(request.method!=='GET'||url.origin!==ROOT.origin||url.search||!ASSETS.has(url.href))return;
 event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(request))||fetch(request)));
});
