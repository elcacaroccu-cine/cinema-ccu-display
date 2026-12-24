import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import code from '../scripts/lab/build.mjs';
import {localD1} from '../scripts/lab/fixture.mjs';
const {default:worker,digestLab}=await import('data:text/javascript;base64,'+Buffer.from(code+'\nexport {digestLab};').toString('base64'));
const origin='https://ensayo.invalid',path='/aplicacion/horizonte/';
function fixture(t){
 const DB=localD1(); t.after(()=>DB.close());
 const request=(route,data,user='central')=>worker.fetch(new Request(origin+route,{
  headers:{'oai-authenticated-user-id':user,Origin:origin,'X-CCU':'ensayo'},
  ...data&&{method:'POST',body:data}
 }),{DB});
 const save=(props,rev=1)=>request('/guardar',new URLSearchParams({role:'central',alias:'horizonte',rev,tab:'venues',op:'venue',
  name:'Horizonte Azul',address:'Plaza del cine',tone:'azul',socialName:'Comunidad',socialUrl:'https://example.invalid/cine',...props}));
 return {DB,request,save};
}
test('18.2 · identidades independientes de red y sedes, sin administración',async t=>{
 const {request}=fixture(t);
 for(const alias of ['valle','horizonte']){
  const base='/aplicacion/'+alias+'/';
  const body=await (await request(base)).text();
  assert.match(body,/rel="manifest"/);assert.doesNotMatch(body,/lab-home|Pantalla de lobby|Administrar|idKind/);
  assert.match(body,/Instalar aplicación/);
  const m=await (await request(base+'app.webmanifest')).json();
  for(const k of ['id','scope','start_url'])assert.equal(m[k],base);
  for(const icon of m.icons)assert.equal((await request(icon.src)).headers.get('content-type'),'image/png');
  const v=body.match(/data-version="(\w+)"/)[1];
  assert.equal((await request(base+'?version='+v)).status,204);
  assert.equal((await request(base+'sw.js')).status,200);
 }
 const red=await (await request('/red/?app=1')).text();
 assert.doesNotMatch(red,/lab-home|Administrar/);
 assert.equal((await (await request('/red/app.webmanifest')).json()).start_url,'./?app=1');
 assert.equal((await request(path,null,'')).status,401);
});
test('18.2 · sede nueva, edición, enlaces seguros y suspensión',async t=>{
 const {request,save}=fixture(t);
 assert.equal((await save({socialUrl:'javascript:alert(0)'})).status,400);
 assert.equal((await save({tone:'desconocido'})).status,400);
 assert.equal((await save({op:'createVenue',club:'Ensayo',slug:'otra',first:80})).status,200);
 const url='/aplicacion/otra/';
 const body=await (await request(url)).text();
 for(const s of ['Horizonte Azul','Comunidad','Sin funciones','Plaza del cine','venue-app azul'])assert.ok(body.includes(s),s);
 assert.doesNotMatch(await (await request(path)).text(),/Comunidad/);
 assert.equal((await save({op:'pauseSite',alias:'otra'},2)).status,200);
 for(const f of ['','app.webmanifest','icon-192.png'])assert.equal((await request(url+f)).status,404);
});
test('18.2 · iconos independientes del catálogo con alta, sustitución, rechazo y retirada',async t=>{
 const {request,save,DB}=fixture(t);
 const png=n=>readFileSync(new URL('../dist/app/cinema-icon-'+n+'.png',import.meta.url)).toString('base64');
 const icons={icon192:png(192),icon512:png(512)};
 assert.equal((await save({...icons,icon192:icons.icon512})).status,400);
 assert.equal((await save(icons)).status,200);
 const manifest=async()=> (await request(path+'app.webmanifest')).json();
 const old=(await manifest()).icons[0].src;
 assert.equal(Buffer.from(await (await request(old)).arrayBuffer()).toString('base64'),icons.icon192);
 const row=await DB.prepare('SELECT body FROM lab_venue WHERE alias=?').bind('horizonte').first();
 assert.ok(!row.body.includes(icons.icon192));
 assert.equal((await save(icons,2)).status,200);
 assert.notEqual((await manifest()).icons[0].src,old);
 assert.equal((await save({removeIcon:'yes'},3)).status,200);
 assert.match((await manifest()).icons[0].src,/\?v=ccu/);
 assert.equal((await DB.prepare('SELECT count(*) n FROM lab_icon').bind().first()).n,0);
});
test('18.2 · solo accede la cuenta asignada a la aplicación de ensayo',async t=>{
 const {DB}=fixture(t);
 const env={DB,LAB_ACCESS:JSON.stringify({owner:await digestLab('central'),operators:{[await digestLab('local')]:'valle'}})};
 for(const suffix of ['','app.webmanifest','sw.js','icon-512.png']){
  const run=base=>worker.fetch(new Request(origin+base+suffix,{headers:{'oai-authenticated-user-id':'local'}}),env);
  assert.equal((await run(path)).status,403);
  assert.equal((await run('/aplicacion/valle/')).status,200);
 }
});
test('ID-01 · tres opciones, sin números en D1, vistas ni errores',async t=>{
 const {request,DB}=fixture(t);
 const base={role:'central',op:'catalog',kind:'people',tab:'catalog',alias:'horizonte',name:'Prueba',rev:'1'};
 for(const fields of [{},{idKind:'worker',idValue:' '},{idKind:'curp',idValue:'0000'},{idKind:'other',idValue:'x'}]){
  assert.equal((await request('/guardar',new URLSearchParams({...base,...fields}))).status,400);
 }
 const two=new URLSearchParams({...base,idKind:'student',idValue:'001'});two.append('idValue','002');
 assert.equal((await request('/guardar',two)).status,400);
 let rev=1;
 for(const [idKind,idValue] of [['worker','000DEMO09'],['student','000MUESTRA'],['curp','DEMO000000XXXXXX00']]){
  const result=await request('/guardar',new URLSearchParams({...base,idKind,idValue,name:'Prueba '+rev,rev:rev++}));
  assert.equal(result.status,200);
  const row=await DB.prepare('SELECT body FROM lab_head').bind().first();
  assert.ok(!row.body.includes(idValue));
  for(const view of [path,'/red/agenda.json','/?vista=catalog&tipo=people','/cartelera/horizonte/lobby/']){
   assert.ok(!(await (await request(view)).text()).includes(idValue));
  }
 }
});
