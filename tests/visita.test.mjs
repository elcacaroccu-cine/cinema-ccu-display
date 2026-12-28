import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL('../dist/app/'+file,import.meta.url),'utf8');
const html=read('index.html');
const canonical='https://cinema-ccu-display.diosdelcine.chatgpt.site/app/';
test('18.3.1 · Visita y QR independientes del catálogo y del QR social',()=>{
 for(const id of ['visita','compartir','inicio','cartelera','dulceria','acerca','social','banner','installHelp']){
  assert.equal(html.split('id="'+id+'"').length,2);
 }
 assert.equal(html.match(/id="publicLink" href="([^"]+)"/)[1],canonical);
 assert.doesNotMatch(read('qr-cinema.svg'),/<script|href=|<foreignObject/i);
 assert.match(html,/rel="noopener noreferrer">Ver ruta/);
 for(const file of ['butacas.jpg','qr-cinema.svg','visita.js'])assert.ok(read('sw.js').includes("'./"+file+"'"));
});
function setup(){
 const handlers={},items={},sent=[];
 const element=id=>items[id]??={hidden:true,addEventListener(k,f){this[k]=f},focus(){},setAttribute(){}};
 element('publicLink').href=canonical;
 const location=new URL(canonical+'?prueba=1#visita');
 const window={scrollY:321,scrollTo(x,y){window.scrollY=y}};
 const context={URL,location,window,addEventListener(k,f){handlers[k]=f},
  history:{replaceState(state,title,url){location.href=url.href}},
  document:{getElementById:element,addEventListener(k,f){handlers[k]=f}},
  navigator:{share:async x=>sent.push(x.url),clipboard:{writeText:async x=>sent.push(x)}}};
 vm.runInNewContext(read('visita.js'),context);
 return {items,sent,location,handlers,window};
}
test('18.3.1 · Compartir y copiar excluyen parámetros y anclas',async()=>{
 const {items,sent}=setup();await items.sendApp.click();await items.copyApp.click();
 assert.deepEqual(sent,[canonical,canonical]);assert.equal(items.shareStatus.textContent,'Enlace copiado.');
});
test('18.3.1 · Volver conserva la posición y nunca sale de la app',()=>{
 const {handlers,location,window,items}=setup();
 handlers.click({target:{closest:()=>({hash:'#compartir'})},button:0});
 location.hash='#compartir';window.scrollY=800;items.backSection.click();
 assert.equal(location.hash,'#visita');assert.equal(window.scrollY,321);
 items.backSection.click();assert.equal(location.hash,'');assert.equal(window.scrollY,0);
});
