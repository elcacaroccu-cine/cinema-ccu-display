import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {monthlyAgenda,monthName} from '../dist/app/agenda.js';
import {esc,pretty} from '../dist/app/util.js';
import {lugares,ccu,ruta,buscarMapa,plataforma,direccion} from '../dist/app/directorio.js';

const today='2026-12-28',date='2026-12-03',time='17:00',room='1';
const db={movies:[
 {id:1,title:'<Cine>',free:true,screenings:[{date,time,room},{date,time,room:'Sala 1'},{date,time:'19:00',room},{date,time,room:2}]},
 {id:2,title:'Muestra',price:50,exhibition:{start:'2026-12-29',end:'2027-01-02',room,times:[time,'19:00'],weekdays:[1,2,3,4,5],excludedDates:['2026-12-30']}},
 {id:3,title:'Pendiente',date:'2027-01-04',time,room},
 {title:'Borrador',date,time,room,active:false}
],upcoming:[{title:'Mesa de diálogo',date:'2026-12-15',label:'Encuentro'},{title:'Borrador',date,active:false}]};
const read=file=>readFileSync(new URL('../dist/app/'+file,import.meta.url),'utf8');
test('Mes completo con fechas pasadas, entrada libre, cobro, actividades y varias salas',()=>{
 const {months,month,entries,shows,activities}=monthlyAgenda(db,today);
 assert.deepEqual(months,['2026-12','2027-01']);assert.equal(month,'2026-12');
 assert.equal(shows,7);assert.equal(activities,1);
 assert.deepEqual(entries.map(e=>e.title),['<Cine>','<Cine>','Mesa de diálogo','Muestra']);
 assert.equal(entries[0].admission,'Entrada libre');assert.equal(entries[1].room,'Sala 2');
 assert.deepEqual(entries[0].schedule[0].times,['17:00','19:00']);
 assert.equal(entries[3].admission,'$50');
 assert.deepEqual(entries[3].schedule.map(d=>d.date),['2026-12-29','2026-12-31']);
});
test('Cambio de año, fin de semana excluido y función sin precio',()=>{
 const {shows,entries}=monthlyAgenda(db,today,'2027-01');
 assert.equal(shows,3);assert.equal(entries[1].admission,'Precio por confirmar');
 assert.deepEqual(entries[0].schedule.map(d=>d.date),['2027-01-01']);
 assert.match(monthName('2027-01'),/Enero.*2027/);
});
test('Mes inicial disponible, selección vacía y catálogo sin actividades',()=>{
 assert.equal(monthlyAgenda(db,'2026-11-20').month,'2026-12');
 assert.equal(monthlyAgenda(db,'2026-11-20','2026-11').shows,0);
 assert.deepEqual(monthlyAgenda({movies:[],upcoming:[]},today).entries,[]);
});
test('Interfaz mensual con contenido escapado, estados de precio y fecha de actividad',()=>{
 const boxes={},$=id=>boxes[id]??={replaceChildren(){},addEventListener(_,fn){this.change=fn}};
 const render=read('app.js').split('let chosenMonth;')[1].split('function renderExtras')[0];
 vm.runInNewContext('let chosenMonth;'+render+';renderMonth()',{$,db,monthlyAgenda,monthName,esc,pretty,dates:()=>[today],Option:class{},image:()=>'',datedSchedule:()=>'',enlaceLectura:()=>'',trailer:()=>''});
 const html=$('#events').innerHTML;
 for(const s of ['&lt;Cine&gt;','Entrada libre','$50','Mesa de diálogo','15 de diciembre'])assert.ok(html.includes(s),s);
 assert.doesNotMatch(html,/Borrador|<Cine>|NaN/);
 $('#monthSelect').change({target:{value:'2027-01'}});
 assert.match($('#events').innerHTML,/Precio por confirmar/);assert.doesNotMatch($('#events').innerHTML,/Mesa de diálogo/);
});
test('Android, iPhone, iPad y escritorio entregan el destino correcto en los 22 lugares y el CCU',()=>{
 assert.equal(plataforma('Android 14'),'android');assert.equal(plataforma('iPhone OS 18'),'ios');
 assert.equal(plataforma('Macintosh',5),'ios');assert.equal(plataforma('Macintosh',0),'web');
 for(const row of [null,...lugares]){
  const addr=direccion(row);
  const geo=new URL(buscarMapa(row,'android'));assert.equal(geo.protocol,'geo:');assert.equal(geo.searchParams.get('q'),addr);
  const apple=new URL(buscarMapa(row,'ios'));assert.equal(apple.hostname,'maps.apple.com');assert.equal(apple.searchParams.get('q'),addr);
  const route=new URL(ruta(row,true,'ios'));assert.equal(route.searchParams.get('saddr'),ccu);assert.equal(route.searchParams.get('daddr'),addr);
  assert.equal(new URL(ruta(row,false,'ios')).searchParams.has('saddr'),false);
  assert.equal(new URL(buscarMapa(row,'web')).searchParams.get('query'),addr);
 }
});
test('Recepción sustituye al sitio externo, Devocionario y Agenda están accesibles desde el inicio',()=>{
 const html=read('index.html');
 assert.match(html,/tel:\+522222295500.*Recepción.*222 229 5500.*5503/);
 assert.doesNotMatch(html,/complejocultural\.buap\.mx\/contacto/);
 assert.match(html,/Devocionario cinematográfico/);assert.match(html,/href="#eventos">Agenda del mes/);
 assert.match(read('sw.js'),/\.\/agenda\.js/);
});
