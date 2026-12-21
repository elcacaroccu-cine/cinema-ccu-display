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
 return {get:(path,user)=>call(path,null,user),post:(data,user,host,query='')=>call('/guardar'+query,data,user,host),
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

const obs='?vista=observatorio',demo=obs+'&muestra=1',firstDate=nextDay(today,-1);
const countRow={op:'attendance',tab:'observatorio',alias:'valle',id:'valle|Sala 1|'+firstDate+'|16:30',status:'held',capacity:100,count:42};
const csvRows=async(get,query=demo,user)=> (await (await get('/'+query+'&csv=1',user)).text()).trim().split('\r\n').slice(1);
test('OBS · exactitud de la muestra, pendientes, cancelaciones y ocupación ponderada',async()=>{
 const {get}=fixture();
 const html=await (await get('/'+demo)).text();
 for(const value of ['1,798','55.5 %','91.4 %','1 cancelada · 3 pendientes','32 de 35'])assert.ok(html.includes(value),value);
 const rows=await csvRows(get);
 assert.equal(rows.length,35);
 assert.equal(rows.filter(r=>r.includes('"Realizada"')).length,31);
 assert.equal(rows.filter(r=>r.includes('"Realizada","0"')).length,1);
 assert.equal(rows.filter(r=>r.includes('"Cancelada","",""')).length,1);
 assert.equal(rows.filter(r=>r.includes('"Pendiente","",""')).length,3);
 assert.equal((await get('/'+demo,'')).status,401);
});
test('OBS · filtros, periodos, CSV y alcance de sede',async()=>{
 const {get,post}=fixture();
 const q=demo+'&perfil=sede&sede=horizonte';
 assert.equal((await get('/'+q+'&scope=all&csv=1')).status,403);
 assert.equal((await get('/'+q+'&scope=valle')).status,403);
 const rows=await csvRows(get,q);
 assert.equal(rows.length,21);assert.ok(rows.every(r=>r.includes('Horizonte')));
 assert.equal((await csvRows(get,q+'&obra=rio&sala=Sala+1&ciclo=Miradas+de+agua')).length,14);
 assert.equal((await csvRows(get,q+'&desde='+firstDate+'&hasta='+firstDate)).length,3);
 assert.equal((await csvRows(get,q+'&obra=rio&sala=Sala+2')).length,0);
 assert.equal((await get('/'+q+'&desde=2000-01-01&hasta=2022-01-01')).status,400);
 assert.equal((await get('/'+q+'&hasta='+nextDay(today,1))).status,400);
 assert.equal((await post({...countRow,role:'horizonte'},'a',origin,q)).status,403);
 const csv=await get('/'+q+'&csv=1');
 assert.match(csv.headers.get('Content-Disposition'),/attachment.*csv/);
 assert.match(csv.headers.get('Cache-Control'),/no-store/);
});
test('OBS · corrección, revisión obsoleta, cancelación y aislamiento por titular y por muestra',async()=>{
 const {get,post,data}=fixture(),base=await data(),before=await csvRows(get,obs);
 const save=overrides=>post({...countRow,...overrides},'a',origin,demo);
 for(const p of [{capacity:0},{count:101},{count:-1},{count:''},{count:'1.1'},{status:'otro'}])assert.equal((await save(p)).status,400);
 const pair=await Promise.all([save({count:0}),save({count:0})]);
 assert.deepEqual(pair.map(r=>r.status).sort(),[200,409]);
 assert.match((await csvRows(get))[0],/"Realizada","0","100","0.0","1"/);
 assert.equal((await save({rev:2})).status,200);
 const after=await csvRows(get);assert.equal(after.length,35);assert.match(after[0],/"42","100","42.0","2"/);
 assert.equal((await save({rev:3,status:'cancelled'})).status,200);
 assert.match((await csvRows(get))[0],/"Cancelada","","","","3"/);
 assert.match((await csvRows(get,demo,'b'))[0],/Pendiente/);
 assert.deepEqual(await csvRows(get,obs),before);
 assert.deepEqual(await data(),base);
});
test('OBS · compatibilidad con la agenda previa, conservación histórica y salida segura',async()=>{
 const early=nextDay(today,-2);
 const lab=localD1(),call=async(path,fields)=>worker.fetch(new Request(origin+path,{headers:{'oai-authenticated-user-id':'a',Origin:origin,'X-CCU':'ensayo'},...fields&&{method:'POST',body:new URLSearchParams(fields)}}),{DB:lab});
 await call('/');
 const state=await lab.prepare('SELECT owner,payload FROM lab_v1').first();
 const s=JSON.parse(state.payload);
 assert.ok(!s.attendance);
 const slot=s.shows[0];slot.start=early;s.grants[0].start=early;
 s.films[0].title='=SUM(1,2) "prueba"';s.sites[0].name=' +nombre';
 await lab.prepare('UPDATE lab_v1 SET payload=? WHERE owner=?').bind(JSON.stringify(s),state.owner).run();
 const capture={...countRow,alias:'horizonte',id:'horizonte|Sala 1|'+early+'|17:00',role:'horizonte',rev:1};
 const query=obs+'&perfil=sede&sede=horizonte';
 assert.equal((await call('/guardar'+query,capture)).status,200);
 const network=await (await call('/red/agenda.json')).text();
 const lobby=await (await call('/cartelera/horizonte/lobby/')).text();
 for(const output of [network,lobby])assert.doesNotMatch(output,/attendance|capacity|Asistencias|observatorio|Pendiente/);
 assert.equal((await call('/guardar',{op:'remove',id:slot.id,alias:'horizonte',role:'central',rev:2,tab:'agenda'})).status,200);
 const csv=await (await call('/'+query+'&csv=1')).text();
 assert.ok(csv.includes(`"'=SUM(1,2) ""prueba"""`));assert.ok(csv.includes(`"' +nombre"`));
 assert.match(csv,/"42","100"/);
 assert.equal((await call('/guardar'+query,{...capture,rev:3,count:44})).status,200);
});
test('OBS · una función en curso no admite reporte hasta su fin en Puebla',async()=>{
 const {post}=fixture();
 const q=obs+'&desde='+today+'&hasta='+today;
 const tomorrow=nextDay(today,1);
 assert.equal((await post({...countRow,id:'valle|Sala 1|'+tomorrow+'|16:30'},'a',origin,q)).status,403);
 const mod=await import('data:text/javascript;base64,'+Buffer.from(code+'\nexport {initial,obsRows,obsTotals,obsClock};').toString('base64'));
 const s=mod.initial(today);
 assert.equal(mod.obsRows(s,'horizonte',today,today,today,18*60+31).length,0);
 assert.equal(mod.obsRows(s,'horizonte',today,today,today,18*60+32).length,1);
 assert.equal(mod.obsTotals([]).occupancy,null);assert.equal(mod.obsTotals([]).coverage,null);
 assert.equal(mod.obsClock(new Date('2026-12-20T06:01:00Z')),1);
});

const newSite={tab:'venues',op:'createVenue',name:'Ciné Río Sur',club:'Cineclub Escuela',address:'Puebla · Prueba',first:87,second:''};
test('LAB-03 · alta privada, enlaces, aislamiento y muestra independiente',async()=>{
 const {get,post,data}=fixture(),before=await data();
 const html=async path=>(await get(path)).text();
 assert.match(await html('/?vista=venues'),/Dar de alta sede/);
 assert.match(await html('/?vista=venues&editar=nueva'),/Crear sede/);
 assert.doesNotMatch(await html('/?vista=venues&perfil=sede&editar=nueva'),/Dar de alta sede|Crear sede/);
 assert.equal((await post({...newSite,role:'horizonte'})).status,403);
 const saved=await post(newSite);
 assert.equal(saved.status,200);
 const {url}=await saved.json();
 assert.match(url,/sede=cine-rio-sur&perfil=central&vista=venues/);
 assert.match(await html(url),/Sala 1 · 87 lugares/);
 const sites=(await data()).sites;
 assert.deepEqual(sites.slice(0,2),before.sites);
 assert.equal(sites.length,3);assert.deepEqual(sites[2].cards,[]);
 assert.ok(!('capacities' in sites[2]));
 assert.deepEqual((await data('b')).sites,before.sites);
 for(const path of ['/cartelera/cine-rio-sur/','/cartelera/cine-rio-sur/lobby/']){
  const page=await html(path);
  assert.match(page,/Ciné Río Sur/);assert.match(page,/Sin funciones este día/);
  assert.equal((await get(path,'b')).status,404);
 }
 for(const view of ['agenda','offers','licenses','culture','observatorio']){
  assert.match(await html('/?sede=cine-rio-sur&vista='+view),/Ciné Río Sur/);
 }
 assert.doesNotMatch(await html('/'+demo),/Ciné Río Sur/);
 assert.equal((await csvRows(get,demo)).length,35);
 assert.equal((await csvRows(get,obs+'&scope=cine-rio-sur')).length,0);
});
test('LAB-03 · duplicados, alias reservados, aforos y concurrencia',async()=>{
 const {post,data}=fixture();
 for(const override of [{slug:'central'},{slug:'all'},{slug:'valle'},{slug:'../red'},{slug:'x&rol=y'},{slug:'-cine'},{name:'CINECLUB HORIZÓNTE'},{first:0},{first:'1.7'},{second:100001},{address:''},{club:''}]){
  assert.equal((await post({...newSite,...override})).status,400,JSON.stringify(override));
 }
 assert.equal((await data()).sites.length,2);
 const pair=await Promise.all([post(newSite),post(newSite)]);
 assert.deepEqual(pair.map(x=>x.status).sort(),[200,409]);
 assert.equal((await post({...newSite,slug:'otro',rev:2})).status,400);
 assert.equal((await data()).sites.length,3);
});
test('LAB-03 · dos salas, cambio de nombre y conservación de ruta',async()=>{
 const {get,post}=fixture();
 assert.equal((await post({...newSite,slug:'Mi-sede',second:50})).status,200);
 const edit={...newSite,op:'venue',alias:'mi-sede',slug:'otra',name:'Río Norte',second:51,rev:2};
 assert.equal((await post({...edit,second:''})).status,400);
 assert.equal((await post(edit)).status,200);
 assert.match(await (await get('/cartelera/mi-sede/lobby/')).text(),/Río Norte/);
 assert.equal((await get('/cartelera/otra/')).status,404);
 assert.match(await (await get('/?vista=venues&sede=mi-sede')).text(),/Sala 2 · 51 lugares/);
});
test('LAB-03 · propuesta, derechos y programación independiente de una sola sala',async()=>{
 const {get,post,data}=fixture(),alias='cine-rio-sur',before=await data();
 const save=(rev,p)=>post({alias,rev,...p});
 const find=async(view,op)=>{
  const html=await (await get('/?sede='+alias+'&vista='+view)).text();
  const form=html.split('<form').find(f=>f.includes('name="op" value="'+op+'"'));
  return form.match(/name="id" value="([^"]+)"/)[1];
 };
 assert.equal((await post(newSite)).status,200);
 assert.equal((await save(2,{op:'offer',film:'rio',cycle:'Prueba'})).status,200);
 const offer=await find('offers','accept');
 assert.equal((await save(3,{op:'accept',id:offer,role:alias})).status,200);
 const permit={op:'license',offer,room:'Sala 1',version:'Subtitulada',start:today,end:today,quota:2,ceiling:0};
 assert.equal((await save(4,{...permit,room:'Sala 2'})).status,400);
 assert.equal((await save(4,permit)).status,200);
 const grant=await find('licenses','revoke');
 const show={op:'show',role:alias,grant,times:'12:00,15:00',start:today,end:today,price:0};
 assert.equal((await save(5,{...show,grant:'valle-rio'})).status,403);
 assert.equal((await save(5,show)).status,200);
 const sites=(await data()).sites;
 assert.deepEqual(sites.slice(0,2),before.sites);
 assert.deepEqual(sites[2].cards[0].times,['12:00','15:00']);
 assert.match(await (await get('/cartelera/'+alias+'/lobby/')).text(),/El río de papel[^]*12:00[^]*15:00/);
});
