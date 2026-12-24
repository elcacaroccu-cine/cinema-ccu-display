import test from 'node:test';
import assert from 'node:assert/strict';
import code from '../scripts/lab/build.mjs';
import {localD1,seedLegacy} from '../scripts/lab/fixture.mjs';
import {saveVenueCopy,restoreVenueCopy} from '../scripts/lab/recovery.mjs';
import {localDay,nextDay} from '../scripts/central/pages.mjs';

const lab=await import('data:text/javascript;base64,'+Buffer.from(code+
 '\nexport {initial,digestLab,obsRows,obsKey,obsExample,readLab};').toString('base64'));
const origin='https://ensayo.invalid',today=localDay('America/Mexico_City',new Date()),yesterday=nextDay(today,-1);
const owner=await lab.digestLab('root');
const config=JSON.stringify({owner,operators:{[await lab.digestLab('a')]:'horizonte',[await lab.digestLab('b')]:'valle'}});
const urls={a:'/cartelera/horizonte/lobby/',b:'/cartelera/valle/lobby/'};
const obs='?vista=observatorio&desde='+yesterday+'&hasta='+yesterday;
function fixture(t,trace){
 const access=JSON.parse(config);
 const DB=localD1(trace);
 t.after(()=>DB.close());
 const send=(user,path='/',fields)=>lab.default.fetch(new Request(origin+path,{
  headers:{'oai-authenticated-user-id':user,Origin:origin,'X-CCU':'ensayo'},
  ...fields&&{method:'POST',body:new URLSearchParams(fields)}
 }),{DB,LAB_ACCESS:JSON.stringify(access)});
 const post=(user,data,query='')=>send(user,'/guardar'+query,data);
 const html=async(user,path)=>{
  const response=await send(user,path);
  assert.equal(response.status,200);
  return response.text();
 };
 const version=async user=>(await html(user,urls[user])).match(/data-version="(\w+)"/)[1];
 return {DB,send,post,html,version,access};
}
function show(alias,price=31,rev=1){
 const id=alias+'-rio';
 return {alias,id,grant:id,price,rev,role:alias,tab:'agenda',op:'show',times:'18:30',start:today,end:nextDay(today,5)};
}
function capture(alias,rev=1,count=23){
 const time=alias==='valle'?'16:30':'17:00';
 return {alias,rev,role:alias,tab:'observatorio',op:'attendance',id:[alias,'Sala 1',yesterday,time].join('|'),
  status:'held',count,capacity:100};
}

test('18.1 · el ámbito proviene del servidor y se aplica al panel, CSV, red y escrituras',async t=>{
 const {send,post,html}=fixture(t);
 assert.equal((await send('sin-asignar')).status,403);
 const admin=await html('b','/');
 assert.match(admin,/Cineclub Del Valle/);
 assert.doesNotMatch(admin,/Cineclub Horizonte|Cambiar a Coordinación|Coordinación ⇄/);
 assert.match(admin,/sede=valle&amp;perfil=sede/);
 for(const path of [urls.a,'/?perfil=central','/?sede=horizonte','/'+obs+'&scope=all&csv=1','/'+obs+'&muestra=1']){
  assert.equal((await send('b',path)).status,403,path);
 }
 const net=JSON.parse(await html('b','/red/agenda.json'));
 assert.deepEqual(net.sites.map(s=>s.alias),['valle']);
 for(const form of [show('horizonte'),{...show('valle'),role:'central'},
  {...show('valle'),op:'pauseSite'}, {...show('valle'),grant:'horizonte-rio'}]){
  assert.equal((await post('b',form)).status,403);
 }
 assert.equal((await post('root',{op:'pauseSite',tab:'venues',rev:1,role:'central',alias:'valle'})).status,200);
 assert.equal((await send('b')).status,403);
 assert.equal((await post('b',show('valle',31,2))).status,403);
});

test('18.1 · dos operadores guardan, el mismo ámbito en conflicto conserva al ganador',async t=>{
 const {post,html}=fixture(t);
 const pair=await Promise.all([post('a',show('horizonte')),post('b',show('valle',37))]);
 assert.deepEqual(pair.map(x=>x.status),[200,200]);
 assert.match(await html('a',urls.a),/\$31/);
 assert.match(await html('b',urls.b),/\$37/);
 const same=await Promise.all([post('a',show('horizonte',32,3)),post('a',show('horizonte',33,3))]);
 assert.deepEqual(same.map(x=>x.status).sort(),[200,409]);
 assert.ok((await html('a',urls.a)).includes(same[0].ok?'$32':'$33'));
 const film={alias:'horizonte',role:'central',op:'catalog',tab:'catalog',kind:'films',id:'rio',title:'La corriente',year:2026,minutes:92};
 assert.equal((await post('root',{...film,rev:3})).status,409);
 assert.equal((await post('root',{...film,rev:4})).status,200);
 assert.equal((await post('b',show('valle',41,4))).status,409);
 assert.match(await html('b',urls.b),/La corriente/);
});

test('18.1 · control de versión por pantalla, fecha, ámbito y cambios compartidos',async t=>{
 const sql=[],{send,version,post}=fixture(t,q=>sql.push(q));
 const a=await version('a'),b=await version('b');
 const check=(user,v,extra='')=>send(user,urls[user]+'?version='+v+extra);
 sql.length=0;
 assert.equal((await check('a',a)).status,204);
 assert.equal(sql.length,1);
 assert.doesNotMatch(sql[0],/body|payload|lab_report/);
 assert.equal((await check('a',a,'&fecha='+nextDay(today,1))).status,200);
 assert.equal((await check('a',b)).status,200);
 assert.equal((await post('a',show('horizonte'))).status,200);
 assert.equal((await check('a',a)).status,200);
 assert.equal((await check('b',b)).status,204);
 assert.equal((await post('root',{op:'venue',tab:'venues',alias:'valle',role:'central',rev:2,name:'Nuevo Valle',address:'Ensayo'})).status,200);
 assert.equal((await check('b',b)).status,200);
});

test('18.1 · dos capturas, una corrección obsoleta y la protección del historial',async t=>{
 const {DB,send,post,html,version}=fixture(t);
 await seedLegacy(DB,owner,lab.initial(yesterday));
 const a=await version('a');
 const pair=await Promise.all([post('a',capture('horizonte'),obs),post('b',capture('valle',1,51),obs)]);
 assert.deepEqual(pair.map(x=>x.status),[200,200]);
 assert.equal((await send('a',urls.a+'?version='+a)).status,204);
 const csv=await html('b','/'+obs+'&csv=1');
 assert.match(csv,/"51","100"/);
 assert.doesNotMatch(csv,/Horizonte/);
 assert.equal((await post('a',capture('horizonte',1,55),obs)).status,409);
 assert.equal((await post('b',capture('horizonte',3),obs)).status,403);
 assert.equal((await post('a',show('horizonte',32,3))).status,400);
 assert.match(await html('a','/?vista=agenda&editar=horizonte-rio'),/keepHistory/);
 assert.equal((await post('a',{...show('horizonte',32,3),keepHistory:'yes'})).status,200);
 assert.match(await html('a','/'+obs+'&csv=1'),/"23","100"/);
});

test('18.1 · migración simultánea desde v5, sustituciones y fila anterior intacta',async t=>{
 const {DB,html}=fixture(t);
 const state=lab.initial(yesterday);
 const r=lab.obsRows(state,'',yesterday,yesterday,today,0)[0];
 const report={...r,status:'held',capacity:80,count:30,revision:2};
 state.attendance=[report,{...report,run:'retirada',permit:'anterior',count:15}];
 await seedLegacy(DB,owner,state,27);
 await Promise.all([html('a','/'),html('root','/'),html('b','/')]);
 const {s,rev}=await lab.readLab(DB,owner,{reports:{start:yesterday,end:yesterday}});
 assert.equal(rev,27);
 const sorted=rows=>rows.map(x=>[lab.obsKey(x),JSON.stringify(x)]).sort();
 assert.deepEqual(sorted(s.attendance),sorted(state.attendance));
 assert.equal((await DB.prepare('SELECT payload FROM lab_v1').first()).payload,JSON.stringify(state));
 const csv=await html('root','/'+obs+'&csv=1');
 assert.match(csv,/"30","80"/);assert.match(csv,/"15","80"/);
});
test('18.1 · una clave de informe repetida revierte toda la importación',async t=>{
 const {DB,send}=fixture(t);
 const state=lab.initial(yesterday),row=lab.obsRows(state,'',yesterday,yesterday,today,0)[0];
 state.attendance=[row,row];
 await seedLegacy(DB,owner,state);
 assert.equal((await send('root')).status,500);
 for(const table of ['lab_head','lab_venue','lab_report']){
  assert.equal((await DB.prepare('SELECT count(*) AS n FROM '+table).first()).n,0);
 }
 assert.equal((await DB.prepare('SELECT payload FROM lab_v1').first()).payload,JSON.stringify(state));
});

test('18.1 · recuperación selectiva y rechazo de copia ajena, obsoleta o alterada',async t=>{
 const {DB,post,html}=fixture(t);
 await seedLegacy(DB,owner,lab.initial(yesterday));
 assert.equal((await post('a',capture('horizonte'),obs)).status,200);
 const copy=await saveVenueCopy(DB,owner,'horizonte');
 assert.equal((await post('a',capture('horizonte',2,55),obs)).status,200);
 assert.equal((await post('b',show('valle',35,3))).status,200);
 assert.equal((await post('a',{...show('horizonte',30,4),keepHistory:'yes'})).status,200);
 const other=await saveVenueCopy(DB,owner,'valle');
 await assert.rejects(restoreVenueCopy(DB,owner,'valle',5,copy));
 await assert.rejects(restoreVenueCopy(DB,owner,'horizonte',5,{...copy,data:'x'}));
 await assert.rejects(restoreVenueCopy(DB,owner,'horizonte',4,copy));
 assert.match(await html('a','/'+obs+'&csv=1'),/"55","100"/);
 await restoreVenueCopy(DB,owner,'horizonte',5,copy);
 assert.equal((await saveVenueCopy(DB,owner,'horizonte')).data,copy.data);
 assert.equal((await saveVenueCopy(DB,owner,'valle')).data,other.data);
 assert.match(await html('a','/'+obs+'&csv=1'),/"23","100"/);
});

test('18.1 · la muestra antigua conserva su periodo al volver otro día',async t=>{
 const DB=localD1();t.after(()=>DB.close());
 const state=lab.obsExample(nextDay(today,-14));
 await seedLegacy(DB,'example17:'+owner,state);
 const response=await lab.default.fetch(new Request(origin+'/?vista=observatorio&muestra=1&csv=1',
  {headers:{'oai-authenticated-user-id':'root'}}),{DB});
 const csv=await response.text();
 assert.equal(response.status,200);
 assert.equal(csv.split('"Realizada"').length-1,31);
 assert.equal(csv.split('"Cancelada"').length-1,1);
});

test('18.1 · si falla la escritura final, retroceden también las revisiones',async t=>{
 let fail=false;
 const {DB,post,html}=fixture(t,sql=>{
  if(fail&&sql.startsWith('INSERT INTO lab_report'))throw Error('Fallo simulado');
 });
 await seedLegacy(DB,owner,lab.initial(yesterday));
 await html('a','/');
 const before=await saveVenueCopy(DB,owner,'horizonte');
 fail=true;
 assert.equal((await post('a',capture('horizonte'),obs)).status,500);
 fail=false;
 assert.deepEqual(await saveVenueCopy(DB,owner,'horizonte'),before);
 assert.equal((await post('a',capture('horizonte'),obs)).status,200);
});

for(const [user,other] of [['a','b'],['b','a']]){
 test('18.1 · revocar un operador conserva la otra sede y Coordinación · '+user,async t=>{
  const {access,send,post}=fixture(t);
  const key=await lab.digestLab(user);
  const mine=access.operators[key],foreign=access.operators[await lab.digestLab(other)];
  const csv=site=>'/'+obs+'&csv=1&scope='+site;
  const report=await send(user,csv(mine));
  assert.equal(report.status,200);
  assert.match(report.headers.get('content-type'),/csv/);
  assert.equal((await send(user,csv(foreign))).status,403);
  assert.equal((await send(user,urls[other])).status,403);
  assert.equal((await post(user,show(foreign))).status,403);
  assert.equal((await post(user,show(mine))).status,200);
  delete access.operators[key];
  for(const path of ['/',urls[user],csv(mine),'/red/agenda.json']){
   assert.equal((await send(user,path)).status,403,path);
  }
  assert.equal((await post(user,show(mine,35,2))).status,403);
  assert.equal((await send(other,urls[other])).status,200);
  assert.equal((await send('root')).status,200);
 });
}
