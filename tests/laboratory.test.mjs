import test from 'node:test';
import assert from 'node:assert/strict';
import code from '../scripts/lab/build.mjs';
import {localD1} from '../scripts/lab/fixture.mjs';
import {nextDay,localDay} from '../scripts/central/pages.mjs';
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const origin='https://ensayo.invalid',today=localDay('America/Mexico_City',new Date());
const baseline={op:'show',id:'horizonte-rio',grant:'horizonte-rio',price:30,start:today,end:nextDay(today,14),times:'19:30,17:15'};
function fixture(){
 const db=localD1();
 const call=(path,form,user='a',host=origin)=>worker.fetch(new Request(origin+path,{
  headers:{'oai-authenticated-user-id':user,Origin:host,'X-CCU':'ensayo'},
  ...form&&{method:'POST',body:new URLSearchParams({role:'central',alias:'horizonte',rev:1,tab:'agenda',...form})}
 }),{DB:db});
 return {get:(path,user)=>call(path,null,user),post:(data,user,host)=>call('/guardar',data,user,host),
  data:async(user='a')=>(await call('/red/agenda.json',null,user)).json()};
}
test('Lab · identidad, origen y límites de sede',async()=>{
 const {post,get}=fixture();
 assert.equal((await get('/','')).status,401);
 assert.equal((await post(baseline,'a','https://otro.invalid')).status,403);
 assert.equal((await post({...baseline,role:'valle',alias:'valle'})).status,403);
 assert.equal((await post({op:'revoke',id:baseline.id,role:'horizonte'})).status,403);
 assert.equal((await get('/cartelera/otra/lobby/')).status,404);
});
test('Lab · edición compartida en lobby, sede y aplicación. Otra identidad permanece aislada',async()=>{
 const {get,post,data}=fixture();
 const url='/cartelera/horizonte/lobby/',before=await data();
 const old=(await (await get(url)).text()).match(/data-version="(\w+)"/)[1];
 assert.equal((await get(url+'?version='+old)).status,204);
 assert.equal((await post(baseline)).status,200);
 assert.equal((await post(baseline)).status,409);
 assert.deepEqual((await data()).sites[0].cards[0].times,['17:15','19:30']);
 assert.deepEqual((await data('b')).sites,before.sites);
 assert.deepEqual((await data()).sites[1],before.sites[1]);
 for(const path of [url+'?version='+old,'/cartelera/horizonte/','/'])assert.match(await (await get(path)).text(),/17:15/);
 const at=async n=>(await (await get('/red/agenda.json?dia='+nextDay(today,n))).json()).sites[0].cards;
 assert.equal((await at(14)).length,2);assert.equal((await at(15)).length,1);
 assert.equal((await post({op:'remove',id:baseline.id,rev:2})).status,200);
 assert.equal((await at(0)).length,1);
});
test('Lab · dos escrituras concurrentes dejan una sola revisión',async()=>{
 const {post}=fixture();
 const results=await Promise.all([post(baseline),post({...baseline,price:50})]);
 assert.deepEqual(results.map(x=>x.status).sort(),[200,409]);
});
test('Lab · límites, empalmes, cinco horarios y revocación',async()=>{
 const {post,data}=fixture();
 for(const times of ['12:00,12:00','12:00,13:00','6:45','08:00,10:00,12:00,14:00,16:00,18:00','23:00']){
  assert.equal((await post({...baseline,times})).status,400);
 }
 assert.equal((await post({...baseline,price:81})).status,400);
 assert.equal((await post({...baseline,end:nextDay(today,95)})).status,400);
 assert.equal((await post({...baseline,times:'10:00,12:00,14:00,16:00,18:00'})).status,200);
 assert.equal((await data()).sites[0].cards[0].times.length,5);
 assert.equal((await post({op:'revoke',id:baseline.id,rev:2})).status,200);
 assert.equal((await data()).sites[0].cards.length,1);
});
test('Lab · proponer, aceptar, otorgar permiso, comprobar cuota y programar',async()=>{
 const {post,get,data}=fixture();
 assert.equal((await post({op:'offer',title:'Noche',year:2025,minutes:70,cycle:'Ficción'})).status,200);
 const findId=async(view,op)=>{const html=await (await get('/?vista='+view)).text();
  return [...html.matchAll(/name="op" value="([^"]+)"[^]*?name="id" value="([^"]*)"/g)].filter(m=>m[1]===op).at(-1)[2]};
 const offer=await findId('offers','accept');
 const permit={op:'license',offer,room:'Sala 2',version:'Subtitulada',start:today,end:nextDay(today,14),quota:15,ceiling:40};
 assert.equal((await post({...permit,rev:2})).status,400);
 assert.equal((await post({op:'accept',role:'horizonte',rev:2,id:offer})).status,200);
 assert.equal((await post({...permit,rev:3})).status,200);
 const grant=await findId('licenses','revoke');
 const show={...baseline,id:'',grant,rev:4};
 assert.equal((await post({...show,times:'10:00,12:00'})).status,400);
 assert.equal((await post({...show,times:'18:30'})).status,400);
 assert.equal((await post({...show,times:'12:00'})).status,200);
 assert.equal((await data()).sites[0].cards[0].title,'Noche');
});
test('Lab · cultura, borrador separado de publicación y retiro',async()=>{
 const {post,get}=fixture(),read=async()=>(await (await get('/red/cultura.json')).json()).readings;
 const draft={op:'draft',id:'nota',title:'Memoria',body:'Prueba',author:'Equipo',starts:today,ends:today,film:'rio',scope:'valle',kind:'Ensayo',sources:'',tags:'',credits:''};
 assert.equal((await post(draft)).status,200);assert.notEqual((await read())[0].title,draft.title);
 assert.equal((await post({op:'publish',id:'nota',rev:2})).status,200);
 assert.deepEqual((await read())[0].sites,['valle']);
 assert.equal((await post({op:'withdraw',id:'nota',rev:3})).status,200);assert.equal((await read()).length,0);
});
test('Lab · recursos, formularios y escape de nombres',async()=>{
 const {post,get}=fixture();
 for(const p of ['/','/?editar=horizonte-rio','/?vista=licenses','/?vista=culture','/?vista=offers','/?vista=venues','/red/','/red/consulta.js','/red/estilo.css','/red/ccu.png','/red/app.webmanifest','/red/cinema-icon-512.png','/cartelera/valle/','/lab.css','/lab.js']){
  const r=await get(p);assert.equal(r.status,200,p);assert.ok((await r.arrayBuffer()).byteLength>100,p);
 }
 assert.equal((await post({op:'venue',name:'<b>Ensayo</b>',address:'Puebla'})).status,200);
 assert.match(await (await get('/')).text(),/&lt;b&gt;Ensayo/);
 assert.doesNotMatch(code,/workers\.dev|node:sqlite|github\.io|chatgpt\.site/);
});
