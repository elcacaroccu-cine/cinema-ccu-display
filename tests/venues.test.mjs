import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {accessStore} from '../scripts/central/access.mjs';
import {venueStore} from '../scripts/central/venues.mjs';
import {directory,startUsers} from '../scripts/central/users.mjs';
import {populate,scenario,day} from '../scripts/central/rehearse.mjs';

const central='coordinacion',a='demo-a',b='demo-b',local='admin-demo-a';
const create=(changes={})=>({action:'create',idKind:'worker',idValue:'000DEMO',revision:0,requestId:randomUUID(),club:'',newClub:'Cineclub Río',
 alias:'rio-sur',name:'Sede Sur',address:'Plaza de ensayo 28',manager:'apoyo',room:'1',capacity:'60',zone:'America/Mexico_City',...changes});
function fixture(t){
 const db=new DatabaseSync(':memory:');
 t.after(()=>db.close());
 const program=populate(db,null),access=accessStore(db,directory),s=venueStore(db,directory);
 const write=(key,action,data={},actor=local)=>s.change(actor,key,{requestId:randomUUID(),revision:s.view(actor,key).revision,action,...data});
 return {db,s,access,program,write};
}
test('11 · Create two sites in one club, automatic administrator and isolated programming',t=>{
 const {db,s,access,program}=fixture(t);
 const before=program.state(a,day);
 const {key}=s.change(central,'',create());
 const club=s.view(central).clubs.find(c=>c.name==='Cineclub Río').club_id;
 const other=s.change(central,'',create({newClub:'',club,alias:'rio-norte',name:'Sede Norte',revision:1,manager:'visitante'})).key;
 assert.equal(s.view('apoyo',key).venue.club,s.view('visitante',other).venue.club);
 assert.deepEqual(access.places('apoyo').map(v=>v.venueId),[key]);
 assert.equal(access.list(key,'apoyo').members[0].role,'Administrador');
 assert.throws(()=>s.view('apoyo',other),{status:403});
 const roomId=s.view(central,key).rooms[0].room_id;
 const ctx={venueId:key,principal:'apoyo',revision:0,requestId:'new'};
 program.createProgram(ctx,{...scenario().entries[0].program,roomId});
 assert.equal(program.state(key,day).movies[0].screenings.length,2);
 assert.deepEqual(program.state(other,day).movies,[]);
 assert.deepEqual(program.state(a,day),before);
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
});
test('11 · Duplicate submissions, old revisions and duplicate names are handled atomically',t=>{
 const {db,s}=fixture(t),cmd=create();
 const result=s.change(central,'',cmd);
 assert.deepEqual(s.change(central,'',cmd),result);
 assert.throws(()=>s.change(central,'',{...cmd,name:'Cambio'}),{status:409});
 assert.throws(()=>s.change(central,'',create()),{status:409});
 const baseline=s.view(central);
 for(const bad of [{alias:'RIO-SUR',newClub:'Otro'},{newClub:'cineclub RÍO',alias:'norte'},{capacity:'0',newClub:'Nuevo',alias:'nuevo'}]){
  assert.throws(()=>s.change(central,'',create({revision:1,...bad})));
  assert.deepEqual(s.view(central),baseline);
 }
 assert.equal(db.prepare('SELECT count(*) n FROM venues').get().n,3);
 assert.equal(db.prepare('SELECT count(*) n FROM venue_log').get().n,1);
});
test('11 · Reject forged grants, invalid data and cross-venue changes, including after access withdrawal',t=>{
 const {s,access}=fixture(t);
 for(const person of [local,'operador','visitante','fantasma']){
  assert.throws(()=>s.change(person,'',create()),{status:403});
 }
 for(const invalid of [{zone:'No/Existe'},{alias:'../etc'},{name:'  '},{address:'a\nb'},{club:a},{club:'ghost',newClub:''},
  {capacity:'2.5'},{manager:'fantasma'},{manager:central},{role:'Administrador'},{room:' '},{action:'profile'}]){
  assert.throws(()=>s.change(central,'',create(invalid)),{status:400});
 }
 const change={action:'profile',name:'Otro',address:'Calle 3',revision:0,requestId:'q'};
 assert.throws(()=>s.change(local,b,change),{status:403});
 access.change(a,local,{target:'apoyo',role:'Administrador',action:'add',idKind:'worker',idValue:'000DEMO',requestId:'1',revision:0});
 s.change('apoyo',a,change);
 access.change(a,local,{target:'apoyo',action:'suspend',requestId:'2',revision:1});
 assert.throws(()=>s.change('apoyo',a,change),{status:403});
 assert.equal(s.view(local,a).venue.name,'Otro');
 assert.equal(s.view(local,a).venue.alias,a);
});
test('11 · Protect last room, in-use rooms, cross-site references and disabled rooms',t=>{
 const {s,program,write}=fixture(t);
 assert.throws(()=>write(a,'disable',{roomId:'r1'}),/funciones/);
 assert.throws(()=>write(b,'disable',{roomId:'r1'},central),/activa/);
 assert.throws(()=>write(a,'room',{room:'01',capacity:'50'}),{status:409});
 write(a,'room',{room:'Sala nueva',capacity:'51'});
 const roomId=s.view(local,a).rooms.find(r=>r.capacity===51).room_id;
 assert.throws(()=>write(b,'disable',{roomId},central),{status:404});
 write(a,'capacity',{roomId,capacity:'75'});
 const ctx={venueId:a,principal:local,revision:2,requestId:'new'};
 const input={...scenario().entries[0].program,roomId,programId:'otro'};
 write(a,'disable',{roomId});
 assert.throws(()=>program.createProgram(ctx,input),/fuera de servicio/);
 write(a,'enable',{roomId});
 program.createProgram(ctx,input);
 const copy=program.backup(a,local);
 const slots=copy.manifest.rows.screenings.filter(x=>x.room_id===roomId);
 let revision=3;
 for(const slot of slots)program.changeScreening({...ctx,requestId:randomUUID(),revision:revision++},slot.screening_id,null);
 write(a,'disable',{roomId});
 assert.throws(()=>program.restore({...ctx,requestId:'restore',revision},copy),/Reactiva/);
 assert.equal(s.view(local,a).rooms.find(r=>r.room_id===roomId).capacity,75);
});
test('11 · HTTP authentication, scoped forms, escaping and single-use success receipt',async t=>{
 const server=await startUsers();t.after(()=>server.close());
 const get=(actor,path,data)=>fetch(new URL(path,server.url),{redirect:'manual',method:data?'POST':'GET',
  headers:{Origin:server.url,...actor&&{Authorization:server.accounts.find(x=>x.name===actor).authorization}},
  body:data?new URLSearchParams(data):undefined});
 assert.equal((await get(null,'/sedes')).status,401);
 assert.equal((await get(local,'/sedes')).status,403);
 assert.equal((await get(local,'/sedes/demo-b')).status,403);
 assert.equal((await get('operador','/sedes/demo-a')).status,403);
 const response=await get(central,"/sedes");
 assert.equal(response.headers.get("referrer-policy"),"same-origin");
 const page=await response.text();
 assert.match(page,/Guardar sede/);
 const data=create({name:'<b>Sur</b>',requestId:page.match(/name="requestId" value="([^"]+)"/)[1]});
 assert.equal((await get(central,'/sedes',{...data,capacity:'0'})).status,400);
 const user=server.accounts.find(x=>x.name===central);
 const denied=await fetch(server.url+'/sedes',{method:'POST',headers:{Origin:'null',Authorization:user.authorization},body:new URLSearchParams(data)});
 assert.equal(denied.status,403);
 const result=await get(central,'/sedes',data);
 assert.equal(result.status,303);
 const next=result.headers.get('location'),saved=await (await get(central,next)).text();
 assert.match(saved,/Cambios guardados/);assert.match(saved,/&lt;b&gt;Sur/);
 assert.doesNotMatch(await (await get(central,next)).text(),/Cambios guardados/);
 const link=(await (await get('apoyo','/')).text()).match(/href="\/sede\/([a-f0-9-]+)"/)[1];
 assert.match(await (await get('apoyo','/sedes/'+link)).text(),/En servicio/);
 assert.equal((await get(local,'/sedes/'+link)).status,403);
 assert.equal((await get(central,'/sedes/'+link,data)).status,400);
});
