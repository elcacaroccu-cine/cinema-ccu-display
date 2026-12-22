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

const lab=await import('data:text/javascript;base64,'+Buffer.from(code+'\nexport {initial,prepareCatalogs,obsSave,obsRows,obsKey,saveLab,projection,used,audienceLab};').toString('base64'));
const central={alias:'horizonte',role:'central'};
const tomorrow=nextDay(today,1);
test('17.2 · la sustituta del mismo horario no hereda el público y la corrección conserva la clave',()=>{
 const h=lab.initial(today),slot='horizonte|Sala 1|'+today+'|17:00';
 const capture=(id,count)=>lab.obsSave(h,{...central,id,capacity:'100',count,status:'held'},tomorrow,10);
 capture(slot,'45');
 delete h.attendance[0].run;delete h.attendance[0].permit;
 lab.prepareCatalogs(h);
 const old=lab.obsKey(h.attendance[0]);
 const save=p=>lab.saveLab(h,{...central,...p},tomorrow);
 assert.throws(()=>save({...baseline,times:'18:00'}),/asistencias/);
 save({op:'remove',id:'horizonte-rio'});
 save({op:'license',offer:'horizonte-lunas',room:'Sala 1',version:'Subtitulada',start:today,end:tomorrow,quota:'2',ceiling:'50'});
 save({op:'show',grant:h.grants.at(-1).id,start:today,end:today,price:'30',times:'17:00'});
 const reported=()=>lab.obsRows(h,'horizonte',today,today,tomorrow,10).filter(q=>q.room==='Sala 1'&&q.time==='17:00');
 assert.equal(reported().length,2);
 assert.throws(()=>capture(slot,'10'));
 capture(lab.obsKey(reported().find(r=>r.film==='lunas')),'18');
 capture(old,'46');
 assert.deepEqual(reported().map(r=>[r.film,r.count,r.revision]),[['rio',46,2],['lunas',18,1]]);
});
test('17.2 · alta, homónimos, enlaces, perfiles y duración sin alterar funciones existentes',async()=>{
 const {get,post,data}=fixture(),form={tab:'catalog',op:'catalog',kind:'films',title:'Lago de cristal',year:'2026',minutes:'90'};
 const send=async(extra={})=>(await post({...form,...extra})).status;
 assert.equal(await send({role:'horizonte'}),403);
 assert.equal(await send({poster:'data:image/png;base64,abc'}),400);
 assert.equal(await send({trailer:'https://example.invalid/123'}),400);
 assert.equal(await send({title:'EL RIO DE PAPEL'}),400);
 assert.equal(await send({id:'rio',minutes:'151'}),400);
 assert.equal(await send({title:'El río de papel',year:'2024',trailer:'https://vimeo.com/1234'}),200);
 assert.equal(await send({rev:2,id:'rio',rating:'B',tmdb:'888',synopsis:'Una tarde',trailer:'https://youtu.be/dQw4w9WgXcQ'}),200);
 assert.match(await (await get('/?vista=catalog')).text(),/Lago de cristal/);
 for(const v of (await data()).sites)assert.equal(v.cards.find(c=>c.tmdb==='888').synopsis,'Una tarde');
});
test('17.2 · un alta, distribución múltiple atómica, retiro, rechazo y archivo reversible',async()=>{
 const {post,get}=fixture();
 const send=async p=>(await post({op:'offer',tab:'offers',film:'rio',cycle:'Invierno de ensayo',...p})).status;
 assert.equal(await send({targets:'horizonte,inexistente'}),400);
 assert.doesNotMatch(await (await get('/?vista=offers')).text(),/Invierno de ensayo/);
 assert.equal(await send({targets:'horizonte,valle'}),200);
 assert.equal(await send({rev:2,targets:'valle'}),400);
 for(const alias of ['valle','horizonte'])assert.match(await (await get('/?vista=offers&sede='+alias)).text(),/Invierno de ensayo/);
 const h=lab.prepareCatalogs(lab.initial(today));
 const save=p=>lab.saveLab(h,{...central,...p},today);
 const offer={op:'offer',targets:'horizonte,valle',film:'rio',cycle:'Nuevo'};
 save(offer);
 save({op:'decline',alias:'valle',role:'valle',id:h.offers.at(-1).id});
 save({op:'recall',id:h.offers.at(-2).id});
 const toggle={op:'toggleEntry',kind:'films',id:'rio'};
 save(toggle);assert.throws(()=>save(offer),/archivado/);
 assert.equal(lab.projection(h,h.sites[0],today,today).cards.length,2);
 save(toggle);save(offer);
});
test('17.2 · días, exclusiones, cambios por fecha, tope y precio histórico',()=>{
 const h=lab.initial(today),save=p=>lab.saveLab(h,{...central,...p},today);
 save({op:'catalog',kind:'tariffs',name:'General',price:'35'});
 const id=h.tariffs[0].id;
 const run={...baseline,end:nextDay(today,2),times:'17:00',excludedDates:tomorrow,changes:today+' 18:00, 20:00',tariff:id};
 assert.throws(()=>save({...run,changes:tomorrow+' 16:00'}));
 assert.throws(()=>save({...run,weekdays:''}));
 h.grants[0].quota=2;assert.throws(()=>save(run),/excede/);
 h.grants[0].quota=3;save(run);
 assert.equal(lab.used(h,run.grant),3);
 save({op:'catalog',kind:'tariffs',id,name:'General nueva',price:'49'});
 save({...run,tariff:'keep'});
 const screen=d=>lab.projection(h,h.sites[0],today,d).cards.find(x=>x.room==='Sala 1');
 assert.deepEqual(screen(today).times,['18:00','20:00']);
 assert.equal(screen(tomorrow),undefined);
 assert.equal(screen(today).price,35);assert.equal(screen(today).rate,'General');
 assert.deepEqual(screen(nextDay(today,2)).times,['17:00']);
});
test('17.2 · directorio compartido, salas, privacidad y pausa sin borrar periodos',()=>{
 const h=lab.prepareCatalogs(lab.initial(today)),save=p=>lab.saveLab(h,{...central,...p},today);
 save({op:'catalog',kind:'clubs',id:h.clubs[0].id,name:'Red Norte'});
 save({op:'catalog',kind:'cycles',id:h.cycles[0].id,name:'Retrospectiva'});
 for(const kind of ['people','distributors'])save({op:'catalog',kind,name:'Interno',note:'Confidencial'});
 save({op:'venue',name:'Nueva sede',address:'Calle de prueba',manager:h.people[0].id,contact:'Recepción'});
 save({op:'license',offer:'horizonte-rio',room:'Sala 1',version:'Subtitulada',start:today,end:tomorrow,quota:'3',ceiling:'50',distributor:h.distributors[0].id,terms:'Reservado'});
 save({op:'room',name:'Foro',capacity:'110'});
 save({op:'room',id:'Sala 1',name:'Auditorio',capacity:'90'});
 const red=()=>lab.audienceLab(h,today,'0').sites;
 assert.equal(h.sites[0].rooms.length,3);
 assert.ok(red().every(v=>v.club==='Red Norte'&&v.cards.every(c=>c.cycle==='Retrospectiva')));
 assert.equal(red()[0].cards[0].room,'Auditorio');
 assert.doesNotMatch(JSON.stringify(red()),/Confidencial|Interno|Reservado|manager|distributor/);
 save({op:'pauseRoom',id:'Sala 1'});assert.equal(red()[0].cards.length,1);
 save({op:'pauseSite'});assert.equal(red().length,1);
 save({op:'pauseSite'});save({op:'pauseRoom',id:'Sala 1'});assert.equal(red()[0].cards.length,2);
});
test('17.2 · v3 conserva variantes de nombre y las vistas comparten la ficha actualizada',async()=>{
 const h=lab.initial(today);
 h.sites[0].club='---';h.offers[0].cycle='Miradas de AGUA';
 lab.prepareCatalogs(h);lab.prepareCatalogs(h);
 assert.equal(h.cycles.length,2);assert.equal(h.sites[0].club,'---');
 const {post,get}=fixture();
 assert.equal((await post({op:'catalog',tab:'catalog',kind:'cycles',id:'cycle-0',name:'Ciclo del Sur'})).status,200);
 assert.equal((await post({op:'catalog',tab:'catalog',kind:'films',rev:2,id:'rio',title:'Papel al viento',year:2026,minutes:92,rating:'B15',poster:'https://example.invalid/poster.jpg'})).status,200);
 for(const path of ['/cartelera/horizonte/','/cartelera/valle/lobby/','/red/agenda.json']){
  const html=await (await get(path)).text();
  for(const field of ['Ciclo del Sur','Papel al viento','B15','poster.jpg'])assert.ok(html.includes(field),field+' '+path);
 }
});
test('17.2 · cartelera, administración y red respetan la misma excepción de hoy',async()=>{
 const {post,get,data}=fixture();
 assert.equal((await post({...baseline,changes:today+' 16:00, 20:00'})).status,200);
 for(const path of ['/','/cartelera/horizonte/lobby/']){
  const page=await (await get(path)).text();
  assert.match(page,/16:00/);assert.match(page,/20:00/);assert.doesNotMatch(page,/17:15/);
 }
 assert.deepEqual((await data()).sites[0].cards[0].times,['16:00','20:00']);
 assert.equal((await post({...baseline,rev:2,excludedDates:today})).status,200);
 assert.match(await (await get('/')).text(),/Sin función hoy/);
 assert.equal((await data()).sites[0].cards.length,1);
});
test('17.2 · el archivo conserva las asociaciones de cultura y una actividad nueva usa fichas activas',async()=>{
 const {post,get}=fixture();
 const entry={op:'draft',tab:'culture',id:'nota',...lab.initial(today).texts[0].draft,alias:'horizonte',scope:'',cycleId:'cycle-0',date:today,hour:'15:30',place:'Foro de ensayo',signup:'https://example.invalid/registro'};
 assert.equal((await post(entry)).status,200);
 assert.equal((await post({op:'toggleEntry',tab:'catalog',kind:'cycles',id:'cycle-0',rev:2})).status,200);
 assert.match(await (await get('/?vista=culture&editar=nota')).text(),/Miradas de agua · Archivado/);
 assert.equal((await post({...entry,id:'',rev:3})).status,400);
 assert.equal((await post({...entry,rev:3})).status,200);
 assert.equal((await post({op:'publish',id:'nota',tab:'culture',rev:4})).status,200);
 const t=(await (await get('/red/cultura.json')).json()).readings[0];
 assert.equal(t.cycle,'Miradas de agua');assert.equal(t.place,entry.place);assert.equal(t.signup,entry.signup);
});

test('NAV-01 · Inicio y Volver en administración, seis catálogos y edición',async()=>{
 const {get}=fixture();
 const routes=['agenda','offers','licenses','culture','venues','rooms','observatorio','catalog',
  ...['films','cycles','clubs','people','tariffs','distributors'].map(k=>'catalog&tipo='+k),
  'venues&editar=nueva','agenda&editar=valle-rio','catalog&tipo=films&editar=rio','observatorio&muestra=1'];
 for(const tab of routes){
  const r=await get('/?sede=valle&vista='+tab),page=await r.text();
  assert.equal(r.status,200,tab);
  assert.match(page,/id="lab-home" href="\/\?sede=valle&amp;perfil=central&amp;vista=agenda"/,tab);
  assert.match(page,/id="lab-back" href="\/\?/,tab);
  assert.equal(page.match(/src="\/volver.js"/g)?.length,1,tab);
 }
});
test('NAV-01 · vistas de consulta y perfil de sede con regreso por enlace directo',async()=>{
 const {get}=fixture();
 for(const path of ['/?sede=valle&perfil=sede&vista=offers','/red/','/cartelera/valle/','/cartelera/valle/lobby/?fecha='+today]){
  const page=await (await get(path)).text();
  assert.equal(page.match(/id="lab-back"/g)?.length,1,path);
  assert.equal(page.match(/id="lab-home"/g)?.length,1,path);
  if(path.includes('perfil=sede'))assert.match(page,/sede=valle&amp;perfil=sede&amp;vista=agenda/);
  if(path.includes('lobby'))assert.ok(page.includes('id="lab-back" href="/cartelera/valle/?fecha='+today+'"'));
  for(const href of page.matchAll(/id="lab-(?:back|home)" href="([^"]+)"/g)){
   assert.equal((await get(href[1].replaceAll('&amp;','&'))).status,200,href[1]);
  }
 }
});
test('NAV-01 · destinos locales, recursos protegidos y recuperación de errores',async()=>{
 const {get}=fixture();
 for(const path of ['/volver.js','/volver.css']){
  assert.equal((await get(path,'')).status,401);assert.equal((await get(path)).status,200);
 }
 const html=async p=>(await get(p)).text();
 assert.match(await html('/?sede=valle&vista=rooms'),/id="lab-back" href="\/\?sede=valle&amp;perfil=central&amp;vista=venues"/);
 assert.match(await html('/?vista=catalog&tipo=films&editar=rio'),/id="lab-back" href="\/\?vista=catalog&amp;tipo=films"/);
 assert.doesNotMatch(await html('/red/?return=https://example.invalid'),/example.invalid/);
 assert.doesNotMatch(await html('/red/agenda.json'),/lab-home|lab-back/);
 const r=await worker.fetch(new Request(origin+'/cartelera/otra/',{headers:{accept:'text/html','oai-authenticated-user-id':'a'}}),{DB:localD1()});
 assert.equal(r.status,404);assert.match(await r.text(),/id="lab-home"/);
});
test('NAV-01 · dos regresos desde el lobby mantienen el perfil local sin depender de la API Navigation',async()=>{
 const {runInNewContext}=await import('node:vm');
 const {get}=fixture(),script=await (await get('/volver.js')).text();
 const store=new Map(),sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const start='/?sede=valle&perfil=sede&vista=agenda',lobby='/cartelera/valle/lobby/',venue='/cartelera/valle/';
 async function open(path,storage=sessionStorage){
  const html=await (await get(path)).text();
  const link=href=>({href,hasAttribute:()=>false,getAttribute:()=>href});
  const elements=Object.fromEntries([...html.matchAll(/id="(lab-back|lab-home)" href="([^"]+)"/g)].map(m=>[m[1],link(m[2].replaceAll('&amp;','&'))]));
  const handlers={},on=(name,callback)=>handlers[name]=callback;
  const document={getElementById:id=>elements[id],addEventListener:on};
  const history={state:null,replaceState(value){this.state=value}};
  runInNewContext(script,{document,history,window:{addEventListener:on},location:new URL(path,origin),sessionStorage:storage,URL,URLSearchParams});
  return {home:elements['lab-home'].href,back:elements['lab-back'].href,
   follow:dest=>handlers.click({target:{closest:()=>elements[dest]||link(dest)},button:0})};
 }
 const first=await open(start);
 first.follow(lobby);
 const second=await open(lobby);
 assert.equal(second.home,start);second.follow(venue);
 const third=await open(venue);
 assert.equal(third.back,lobby);third.follow('lab-back');
 const fourth=await open(lobby);
 assert.equal(fourth.home,start);assert.equal(fourth.back,start);
 fourth.follow('https://example.invalid/');
 assert.equal(store.size,0);
 assert.equal((await open(lobby,null)).back,venue);
});
