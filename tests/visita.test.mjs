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
 element('publicLink').href=canonical;element('question').textContent="Montaje";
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
test('Entrada · la portada precede a la función y enlaza la programación y la mirada',()=>{
 assert.ok(html.indexOf('butacas.jpg')<html.indexOf('id="featured"'));
 for(const id of ['cartelera','eventos','miradas','visita'])assert.ok(html.includes('href="#'+id+'"'));
 const {items}=setup();
 const prompts=new Set();
 for(let i=0;i<4;i++){prompts.add(items.question.textContent);items.nextQuestion.click()}
 assert.equal(prompts.size,4);assert.equal(items.question.textContent,'Montaje');
});
test('Entrada · la película destacada usa la agenda, escapa títulos y admite un catálogo vacío',()=>{
 const source=read('app.js').split('function renderFeatured(){')[1].split('\n}')[0];
 const box={},db={upcoming:[]},cards=[];
 const ctx={db,$:()=>box,activeMovies:()=>[],availableDates:()=>[],agendaCards:()=>cards,dates:()=>['2026-12-28'],pretty:s=>s,yt:()=>null,safeImage:()=>'',filmAnchor:()=>'p',esc:s=>String(s).replaceAll('<','&lt;')};
 const render=()=>vm.runInNewContext('(function(){'+source+'})()',ctx);
 render();assert.match(box.innerHTML,/#visita/);
 db.upcoming.push({date:'2027-01-17',title:'Encuentro'});render();assert.match(box.innerHTML,/Encuentro/);
 cards.push({title:'<cine>',room:'Sala 1',free:true,schedule:[{date:'2027-01-18',times:['17:00','19:00']}]});
 render();assert.doesNotMatch(box.innerHTML,/<cine>/);assert.match(box.innerHTML,/17:00 \/ 19:00 · Sala 1 · Entrada libre/);
});
test('Precio ausente o inválido nunca equivale a entrada libre ni produce NaN',async()=>{
 const {money}=await import('../dist/app/util.js');
 for(const value of [undefined,null,'','  ',NaN,Infinity,'pendiente',false,-5])assert.equal(money(value),'Precio por confirmar');
 assert.equal(money(50),'$50');assert.equal(money('35.50'),'$35.50');assert.equal(money(0),'$0');
});
