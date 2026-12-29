import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {loadCatalog,PUBLIC_API} from '../dist/app/catalog.js';

const base='https://example.org/sede/app/';
const read=file=>readFileSync(new URL('../dist/app/'+file,import.meta.url),'utf8');
const data={movies:[],candy:[],upcoming:[]};
const offline=async()=>{throw Error('sin red')};

test('Public rental information and two labelled Facebook links also exist without modules',()=>{
 const html=read('index.html');
 assert.match(html,/aria-controls="rentalInfo">Renta de salas de cine/);
 assert.match(html,/id="rentalInfo">[\s\S]*Asesor de Espacios[\s\S]*2617, 2645 y 2514/);
 assert.deepEqual(html.match(/href="tel:[^"]*"/g),['href="tel:+522222295500"']);
 assert.doesNotMatch(html,/href="[^"]*admin/);
 const links=html.match(/<a [^>]*href="https:\/\/www\.facebook\.com\/salasdecinedearte\/"[^>]*>.*?<\/a>/g);
 assert.equal(links.length,2);
 for(const link of links){
  assert.match(link,/rel="noopener noreferrer"/);
  assert.match(link,/src="\.\/facebook.svg"/);
 }
 assert.match(links[0],/aria-label="Cinema CCU en Facebook"/);
 assert.match(links[1],/Sigue conversando en Facebook/);
 assert.doesNotMatch(read('facebook.svg'),/<script|<image|data:/i);
});

function startup(standalone=false){
 const elements={},state={};
 function element(id){
  return elements[id]??={classList:{add(){}},focus(){state.focus=id},
   addEventListener(event,callback){this[event]=callback},
   setAttribute(key,value){this[key]=value},removeAttribute(key){delete this[key]},getAttribute(key){return this[key]}};
 }
 const document=element('document');
 document.documentElement=element('html');document.getElementById=element;
 runInNewContext(read('startup.js'),{window:element('window'),document,navigator:{standalone},
  setTimeout:fn=>state.timer=fn,clearTimeout:()=>state.timer=null,location:{reload(){state.reload=true}}});
 return {elements,state};
}

test('Rental disclosure, keyboard, install help without dialog and stalled module recovery',()=>{
 const {elements:e,state}=startup();
 assert.equal(e.rentalInfo.hidden,true);
 e.rental.click();assert.equal(e.rentalInfo.hidden,false);assert.equal(e.rental['aria-expanded'],'true');
 e.rental.keydown({key:'Escape'});assert.equal(e.rentalInfo.hidden,true);
 e.install.click();assert.equal(state.focus,'closeInstall');assert.equal(e.installHelp.open,'');
 e.closeInstall.click();assert.equal(state.focus,'install');assert.equal(e.installHelp.open,undefined);
 state.timer();assert.equal(e.startupProblem.hidden,false);
 e.reloadApp.click();assert.equal(state.reload,true);
 e.document['ccu-ready']();assert.equal(e.startupProblem.hidden,true);assert.equal(state.timer,null);
});

test('Installed view hides prompt and failed native invitation falls back to manual help',async()=>{
 assert.equal(startup(true).elements.install.hidden,true);
 const {elements:e,state}=startup();
 let prompted=0;
 e.window.beforeinstallprompt({preventDefault(){},prompt(){prompted++;return Promise.reject(Error('denied'))}});
 e.install.click();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(prompted,1);assert.equal(state.focus,'closeInstall');
 e.window.appinstalled();assert.equal(e.install.hidden,true);
});

function cached(value){
 return {open:async()=>({match:async()=>Response.json(value),put:async()=>{}})};
}
function indexed(){
 const rows=new Map();
 return {rows,open(){
  const request={result:{close(){},transaction(){
   const tx={objectStore:()=>({get:key=>({result:rows.get(key)}),put:(record,key)=>rows.set(key,record)})};
   queueMicrotask(()=>tx.oncomplete());return tx;
  }}};
  queueMicrotask(()=>request.onsuccess());return request;
 }};
}

test('Latest valid public copy wins between IndexedDB and legacy cache, with separate app roots',async()=>{
 const db=indexed();
 const saved=await loadCatalog({base,indexed:db,now:()=>100,fetcher:async()=>Response.json({data,revision:2,member:'private'})});
 assert.equal(saved.saved,true);
 assert.deepEqual([...db.rows.values()],[{data,revision:2,savedAt:100}]);
 const opts={base,indexed:db,fetcher:offline};
 for(const [savedAt,revision] of [[90,2],[120,1],[1e18,2]]){
  const copy=await loadCatalog({...opts,storage:cached({data,revision:1,savedAt})});
  assert.equal(copy.offline,true);assert.equal(copy.revision,revision);
 }
 await assert.rejects(loadCatalog({...opts,storage:null,base:'https://example.org/otra/app/'}),/sin red/);
});

test('Unresponsive IndexedDB falls back to v1 and denied storage still permits online reading',{timeout:1500},async()=>{
 const opts={base,indexed:{open:()=>({})},cacheTimeout:10};
 const copy=await loadCatalog({...opts,storage:cached({data,revision:1,savedAt:20}),fetcher:offline});
 assert.equal(copy.revision,1);assert.equal(copy.offline,true);
 const current=await loadCatalog({...opts,storage:null,fetcher:async()=>Response.json({data,revision:2})});
 assert.equal(current.saved,false);assert.equal(current.offline,false);
});

test('Slow first request previews dated copy, completes unconditionally and suppresses late previews',{timeout:1500},async()=>{
 const opts={base,previewDelay:0,indexed:null,storage:cached({data,revision:9,savedAt:500})};
 let release,url;
 const previews=[];
 const result=await loadCatalog({...opts,fetcher:address=>{url=address;return new Promise(resolve=>release=resolve)},
  onPreview:copy=>{previews.push(copy);release(Response.json({data,revision:10}))}});
 assert.equal(url,PUBLIC_API);assert.equal(previews[0].offline,true);assert.equal(previews[0].savedAt,500);
 assert.equal(result.revision,10);assert.equal(result.offline,false);
 await loadCatalog({...opts,fetcher:async()=>Response.json({data,revision:11}),onPreview:copy=>previews.push(copy)});
 await new Promise(resolve=>setTimeout(resolve,10));assert.equal(previews.length,1);
});

function worker(unavailable){
 const events={},state={activations:0};
 const self={location:{href:base+'sw.js'},registration:{active:{}},
  skipWaiting(){state.activations++},addEventListener:(type,fn)=>events[type]=fn};
 const cache={async addAll(paths){if(paths.includes(unavailable))throw Error('missing')},async match(url){return url}};
 runInNewContext(read('sw.js'),{URL,self,caches:{open:async()=>cache},setTimeout,clearTimeout});
 events.install({waitUntil:promise=>state.install=promise});
 return {events,state};
}
test('Offline navigation strips fragments only and still rejects query strings',async()=>{
 const {events,state}=worker();await state.install;
 for(const anchor of ['#cartelera','#acerca','index.html#agenda','?admin=1#acerca','../admin/#acerca']){
  let response;
  events.fetch({request:{url:base+anchor,method:'GET'},respondWith:promise=>response=promise});
  assert.equal(await response,anchor.includes('admin')?undefined:base+anchor.split('#')[0]);
 }
});
test('Upgrade tolerates missing artwork, requires the shell and waits for acceptance',async()=>{
 const {events,state}=worker('./facebook.svg');await state.install;
 assert.equal(state.activations,0);events.message({data:{type:'ACTIVATE'}});assert.equal(state.activations,1);
 await assert.rejects(worker('./startup.js').state.install,/missing/);
});
