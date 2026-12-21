# Comprobaciones de entrada en el corte 56f6669

Estas comprobaciones describen el comportamiento observado el 20 de diciembre de 2026. Una diferencia tras una corrección exige revisar la observación. No incorporar estas afirmaciones a la regresión como condiciones que deban conservarse.

Desde la raíz del repositorio, ejecutar el bloque con Node 22 o 24 en modo módulo. Usa solo datos ficticios en memoria y no hace peticiones de red. Los casos A a E llaman al Worker simulado. F utiliza el modelo interno con hora controlada. G y H contrastan funciones del sistema público y los criterios de filtrado de sus dos vistas. No prueban reproducción de video ni la existencia de registros antiguos en producción.

```js
import code from './scripts/lab/build.mjs';
import {localD1} from './scripts/lab/fixture.mjs';
import {localDay,nextDay} from './scripts/central/pages.mjs';
import assert from 'node:assert/strict';
const mod=await import('data:text/javascript;base64,'+Buffer.from(code+'\nexport {obsRows,obsView,obsTotals,obsSave,initial,saveLab};').toString('base64'));
const DB=localD1(),origin='https://ensayo.invalid',today=localDay('America/Mexico_City',new Date());
let rev=1;
const call=async(path,p)=>mod.default.fetch(new Request(origin+path,{headers:{'oai-authenticated-user-id':'ficticio',Origin:origin,'X-CCU':'ensayo'},...p&&{method:'POST',body:new URLSearchParams({alias:'horizonte',role:'central',tab:'offers',rev,...p})}}),{DB});
async function get(path){let r=await call(path);assert.equal(r.status,200);return r.text()}
async function save(p){let r=await call('/guardar',p);assert.equal(r.status,200,await r.text());rev++}
const state=async()=>JSON.parse((await DB.prepare('SELECT payload FROM lab_v1').first()).payload);
const views=['agenda','agenda&editar=nuevo','agenda&editar=horizonte-rio','offers','licenses','culture','culture&editar=nota','venues','venues&editar=nueva','observatorio','observatorio&muestra=1'];
for(let vista of views){
 let html=await get('/?vista='+vista);
 const fields=[...new Set([...html.matchAll(/<(?:input|select|textarea) [^>]*?name="([^"]+)"/g)].map(x=>x[1]))];
 console.log(vista,fields.join(','));
}
const offer={op:'offer',cycle:'Miradas de agua',title:'El río de papel',year:2026,minutes:92};
await save(offer);
const s=await state();
assert.equal(s.films.filter(f=>f.title===offer.title&&f.year===2026).length,2);
assert.equal((await get('/?vista=offers')).match(/>El río de papel<\/option>/g).length,2);
console.log('A. Alta repetida, dos opciones con el mismo nombre');
await save({op:'offer',film:'rio',cycle:'MIRADAS DE AGUA'});
let joined=await state();
assert.equal(joined.offers.filter(o=>o.alias==='horizonte'&&o.film==='rio'&&o.cycle.toLowerCase()==='miradas de agua').length,2);
console.log('B. Dos envíos del mismo título y sede con ciclo en mayúsculas/minúsculas');
const culture=await get('/?vista=culture');
assert.doesNotMatch(culture,/name="cycle"/);
const doc=await get('/cartelera/horizonte/lobby/');
assert.match(doc,/class="art"/);assert.doesNotMatch(doc,/class="poster"/);
console.log('C. Cultura sin campo de ciclo, lobby con ilustración de sustitución');
let cal={op:'show',id:'horizonte-rio',grant:'horizonte-rio',tab:'agenda',start:today,end:nextDay(today,2),times:'12:00',price:0};
await save(cal);
let x=await state(),r=x.shows.find(a=>a.id===cal.id);
assert.deepEqual(r.excludedDates,[]);assert.equal(r.weekdays.length,7);
console.log('D. Periodo de tres días, sin excepciones');
const getAgenda=async()=>JSON.parse(await get('/red/agenda.json'));
const before=await getAgenda();
await save({op:'revoke',tab:'licenses',id:'horizonte-rio'});
const after=await getAgenda();
assert.equal(before.sites[0].cards.length-after.sites[0].cards.length,1);
assert.equal((await state()).shows.length,x.shows.length);
console.log('E. Revocar retira la proyección de la vista, conserva el periodo');
const {obsRows,obsSave,initial,saveLab}=mod;
let h=initial(today),tomorrow=nextDay(today,1);
const p={alias:'horizonte',role:'central'};
obsSave(h,{...p,id:'horizonte|Sala 1|'+today+'|17:00',capacity:'100',count:'45',status:'held'},tomorrow,10);
saveLab(h,{...p,op:'remove',id:'horizonte-rio'},tomorrow);
saveLab(h,{...p,op:'license',offer:'horizonte-lunas',room:'Sala 1',version:'Subtitulada',start:today,end:tomorrow,quota:'2',ceiling:'50'},tomorrow);
saveLab(h,{...p,op:'show',grant:h.grants.at(-1).id,start:today,end:today,price:'30',times:'17:00'},tomorrow);
const reported=obsRows(h,'horizonte',today,today,tomorrow,10).filter(q=>q.room==='Sala 1'&&q.time==='17:00');
assert.equal(reported.length,1);assert.equal(reported[0].film,'rio');assert.equal(reported[0].count,45);
console.log('F. Reutilizar el horario en una reposición con otra película mantiene solo la ficha previa en el informe');
import {validateRecord,publicCatalog} from './worker/security.js';
import {yt as lobbyVideo} from './dist/scripts/util.js';
import {yt as appVideo} from './dist/app/util.js';
const upcoming={id:'demo',title:'Prueba',date:today,trailer:'https://vimeo.com/123456789'};
validateRecord('upcoming',upcoming);
for(const parse of [appVideo,lobbyVideo]){
 assert.equal(parse(upcoming.trailer),null);
 assert.ok(parse('https://youtu.be/abc123def45'));
}
console.log('G. Vimeo aceptado por el validador y descartado por los dos lectores. YouTube reconocido');
const candy={id:'demo',title:'Palomitas',price:25};
validateRecord('candy',candy);
const pub=publicCatalog({candy:[candy],upcoming:[upcoming]},{});
for(const k of ['candy','upcoming']){
 assert.equal(pub[k].filter(x=>x.active!==false).length,1);
 assert.equal(pub[k].filter(x=>x.active).length,0);
}
console.log('H. Registros antiguos sin active, criterios distintos de visibilidad para productos y anuncios');
```
