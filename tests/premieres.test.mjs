import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {api} from '../worker/api.js';
import {validateRecord} from '../worker/security.js';
import {validateExhibition,screeningsFor,groupScreenings} from '../dist/scripts/screenings.js';
import {agendaCards,screeningsFor as phoneScreenings} from '../dist/app/screenings.js';
import {premiereFields,readPremiere} from '../dist/scripts/premiere-form.js';
import {environment} from './support.mjs';
const run={start:'2026-12-18',end:'2027-01-01',room:'Sala 1',times:['17:00','19:30'],weekdays:[0,1,2,3,4,5,6],excludedDates:[]};
const film={id:'premiere',title:'Estreno de prueba',price:50,free:false,exhibition:run};
const seed={movies:[],candy:[],upcoming:[]};
const origin='https://cinema-ccu-display.diosdelcine.chatgpt.site';
const request=(path,body,email='owner@example.com')=>new Request(origin+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json',Origin:origin}:{}),...(email?{'oai-authenticated-user-id':'test-'+email,'oai-authenticated-user-email':email}:{})},body:body?JSON.stringify(body):undefined});
test('15-day premiere includes both endpoints and all daily times, identical on lobby and phone',()=>{
 validateExhibition(run);validateRecord('movies',film);
 const all=screeningsFor(film);assert.equal(all.length,30);assert.equal(all[0].date,'2026-12-18');assert.equal(all.at(-1).date,'2027-01-01');assert.deepEqual(all,phoneScreenings(film));
 assert.equal(groupScreenings([film],'2026-12-17').length,0);assert.equal(groupScreenings([film],'2027-01-02').length,0);
 assert.deepEqual(groupScreenings([film],'2026-12-18')[0].times,['17:00','19:30']);
});
test('Independent room runs, weekdays and exceptions produce only scheduled screenings',()=>{
 const second={...film,id:'second',exhibition:{...run,start:'2026-12-20',end:'2026-12-27',room:'Sala 2',weekdays:[0,6],times:['14:00'],excludedDates:['2026-12-26']}};
 validateExhibition(second.exhibition);assert.deepEqual(screeningsFor(second).map(s=>s.date),['2026-12-20','2026-12-27']);
 const dates=[...new Set([...screeningsFor(film),...screeningsFor(second)].map(s=>s.date))];const cards=agendaCards([film,second],dates);
 assert.equal(cards.length,2);assert.equal(cards[0].schedule.length,15);assert.equal(cards[1].schedule.length,2);
 assert.equal(groupScreenings([film,second],'2026-12-20').length,2);
 assert.equal(groupScreenings([film,second],'2026-12-19').length,1);
});
test('Single-day and leap-day runs are valid; malformed or empty periods are rejected',()=>{
 assert.doesNotThrow(()=>validateExhibition({...run,start:'2028-02-29',end:'2028-02-29'}));
 for(const patch of [{start:'2027-02-29'},{end:'2026-01-01'},{end:'2028-01-01'},{times:[]},{times:['25:00']},{times:['17:00','17:00']},{times:['10:00','11:00','12:00','13:00','14:00','15:00']},{room:''},{weekdays:[]},{weekdays:[7]},{weekdays:[1,1]},{excludedDates:['2026-12-17']},{excludedDates:['2026-12-20','2026-12-20']},{start:'2026-12-18',end:'2026-12-18',weekdays:[1]},{start:'2026-12-18',end:'2026-12-18',excludedDates:['2026-12-18']},{unknown:true}]){
  assert.throws(()=>validateExhibition({...run,...patch}));assert.throws(()=>validateRecord('movies',{...film,exhibition:{...run,...patch}}));
 }
 assert.throws(()=>validateRecord('movies',{...film,screenings:[{date:run.start,time:'17:00',room:'Sala 1'}]}));
});
test('Premiere form round-trips an edited period and parses exclusions without losing metadata',()=>{
 const form={elements:Object.fromEntries(Object.entries({runStart:run.start,runEnd:run.end,runRoom:run.room,runCount:'2',runTime_0:'17:00',runTime_1:'19:30',runExclusions:'2026-12-25,\n2027-01-01'}).map(([k,value])=>[k,{value}])),querySelectorAll:()=>run.weekdays.map(value=>({value:String(value)}))};
 assert.deepEqual(readPremiere(form),{...run,excludedDates:['2026-12-25','2027-01-01']});
 const html=premiereFields({...film,exhibition:{...run,room:'<Sala>'}});assert.match(html,/&lt;Sala&gt;/);assert.match(html,/value="2027-01-01"/);assert.match(html,/name="runTime_1"/);
});
test('Shared premiere publish, edit, stale update, delete and backup restore stay atomic and reach the public catalog',async()=>{
 const env=environment();
 const write=(row,revision,remove=false,email)=>api(request('/api/record',{table:'movies',row,revision,remove},email),env,seed);
 assert.equal((await write({...film,id:undefined},0)).status,200);
 let publicState=await(await api(request('/api/state',undefined,null),env,seed)).json();
 assert.deepEqual(publicState.data.movies[0].exhibition,run);assert.equal(screeningsFor(publicState.data.movies[0]).length,30);
 const saved=publicState.data.movies[0];
 const edited={...saved,exhibition:{...run,end:'2026-12-25'}};
 assert.equal((await write(edited,1)).status,200);assert.equal((await write(saved,1)).status,409);
 assert.equal((await write({...saved,exhibition:{...run,end:'invalid'}},2)).status,400);
 publicState=await(await api(request('/api/state',undefined,null),env,seed)).json();assert.equal(publicState.revision,2);assert.equal(screeningsFor(publicState.data.movies[0]).length,16);
 assert.equal((await write({id:saved.id},2,true)).status,200);
 assert.equal((await api(request('/api/restore',{data:publicState.data,revision:3}),env,seed)).status,200);
 const restored=await(await api(request('/api/state',undefined,null),env,seed)).json();assert.deepEqual(restored.data.movies[0],edited);
 assert.equal((await write(film,4,false,null)).status,403);
});
test('Programming role can publish premieres; candy and anonymous roles cannot',async()=>{
 const env=environment();for(const [name,role] of [['program@example.com','Programación'],['candy@example.com','Dulcería']])await api(request('/api/members',{name,role,active:true}),env,seed);
 const write=email=>api(request('/api/record',{table:'movies',row:{...film,id:undefined},revision:0},email),env,seed);
 assert.equal((await write('candy@example.com')).status,403);assert.equal((await write(null)).status,403);assert.equal((await write('program@example.com')).status,200);
});
test('Administrator entry is independent of lobby playback, and old links redirect',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 assert.match(read('dist/admin/admin.js'),/standalone:true/);assert.doesNotMatch(read('dist/admin/index.html'),/main\.js|special-event\.js|screen-fit\.js/);
 assert.match(read('dist/scripts/entry.js'),/location\.replace/);assert.match(read('dist/scripts/entry.js'),/\.\/admin\//);
 assert.match(read('dist/scripts/panel.js'),/premieres:'Cine estreno'/);
});
