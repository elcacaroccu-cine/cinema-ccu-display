// Do not cache private pages, licensed schedules, images or administrative data.
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.mode!=='navigate'||req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
 event.respondWith(fetch(req).catch(()=>new Response(
  '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión</title><h1>Sin conexión</h1><p>Se necesita internet para confirmar las funciones.</p><a href="">Volver a intentar</a></html>',
  {status:503,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})));
});
