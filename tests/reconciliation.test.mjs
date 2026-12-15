import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {startSandbox} from '../scripts/ops/sandbox.mjs';
import {groupScreenings} from '../dist/scripts/screenings.js';
import {agendaCards} from '../dist/app/screenings.js';
import {dates} from '../dist/scripts/util.js';
const file=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('UX-03 exposes three labelled panels without moving existing content or public controls',()=>{
 const html=file('dist/index.html');assert.equal((html.match(/class="displayPanel"/g)||[]).length,3);
 for(const [label,body] of [['cartelera','movie'],['dulceria','candy'],['trailers','trailer']])assert.match(html,new RegExp('aria-labelledby="'+label+'-heading"[^]*?id="'+label+'-heading"[^]*?id="'+body+'"'));
 assert.doesNotMatch(html,/id="(?:admin|fullscreen)"/);assert.match(file('dist/styles/display.css'),/\.grid>\.displayPanel/);
});

test('legacy and period rules stay identical on lobby and PWA without changing old data',()=>{
 assert.ok(file('dist/app/screenings.js').startsWith(file('dist/scripts/screenings.js').trim()));
 const [date,end]=dates();const records=[{id:'old',title:'Legado',date,time:'17:00',room:'1'},{id:'new',title:'Periodo',exhibition:{start:date,end,room:'Sala 2',times:['14:00','19:30'],weekdays:[0,1,2,3,4,5,6],excludedDates:[]}}];
 const before=JSON.stringify(records),lobby=groupScreenings(records,date),app=agendaCards(records,[date]);
 assert.deepEqual(lobby.map(x=>[x.id,x.room,x.times]),app.map(x=>[x.id,x.room,x.times]));assert.equal(JSON.stringify(records),before);
});

test('official icon aliases remain equal and release stays blocked in candidate workflow',()=>{
 for(const size of [180,192,512])assert.deepEqual(readFileSync(new URL('../dist/app/icon-'+size+'.png',import.meta.url)),readFileSync(new URL('../dist/app/cinema-icon-'+size+'.png',import.meta.url)));
 assert.equal(JSON.parse(file('docs/RELEASE_GATE.json')).publicationBlocked,true);assert.match(file('.github/workflows/pages.yml'),/if: \$\{\{ false \}\}/);
 assert.match(file('.gitignore'),/\/dist\/server\//);
});

test('fixture identity can never attach to restored data or expose a private backup on all interfaces',async()=>{
 await assert.rejects(startSandbox({fixture:true,restoredDirectory:'/not-used'}),/ficticios/);
 await assert.rejects(startSandbox({fixtureAdmin:true,restoredDirectory:'/not-used'}),/ficticios/);
 await assert.rejects(startSandbox({host:'0.0.0.0',restoredDirectory:'/not-used'}),/ficticios/);
});

test('isolated HTTP clients sync candy, header, QR and independent premieres; stale revision rejected',async t=>{
 const server=await startSandbox({fixture:true,fixtureAdmin:true});t.after(()=>server.close());
 const get=async()=> (await fetch(server.url+'/api/state')).json();
 const post=(path,body,origin=server.url)=>fetch(server.url+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 let first=await get(),second=await get();assert.equal(first.revision,second.revision);assert.equal(first.data.movies.filter(m=>m.exhibition).length,2);
 assert.doesNotMatch(JSON.stringify(first),/data:image/);
 const row={...first.data.candy[0],price:35};assert.equal((await post('/api/record',{table:'candy',row,revision:first.revision})).status,200);
 assert.equal((await post('/api/record',{table:'candy',row:{...row,price:40},revision:second.revision})).status,409);
 second=await get();assert.equal(second.data.candy[0].price,35);
 const presentation={...second.data.presentation,bannerEnabled:false,bannerImage:'',qrLabel:'Texto ficticio actualizado'};
 assert.equal((await post('/api/presentation',{presentation,revision:second.revision})).status,200);
 first=await get();assert.equal(first.data.presentation.bannerEnabled,false);assert.equal(first.data.presentation.bannerImage,undefined);assert.equal(first.data.presentation.qrLabel,presentation.qrLabel);
 assert.equal((await post('/api/presentation',{presentation,revision:first.revision},'https://example.invalid')).status,403);
 assert.equal((await fetch(server.url+'/api/event',{method:'POST',body:'{}'})).status,403);
 const admin=await fetch(server.url+'/admin/');assert.match(await admin.text(),/DATOS FICTICIOS/);
 assert.match(admin.headers.get('Content-Security-Policy'),/connect-src 'self'/);
 assert.match(admin.headers.get('Content-Security-Policy'),/frame-src 'self'/);
 assert.equal((await fetch(server.url+'/server/index.js')).status,404);
 assert.doesNotMatch(await (await fetch(server.url+'/app/catalog.js')).text(),/https:\/\/cinema-ccu-display/);
 const other=await startSandbox({fixture:true});t.after(()=>other.close());assert.equal((await (await fetch(other.url+'/api/state')).json()).revision,1);
 const identity=await (await fetch(other.url+'/api/me',{headers:{'oai-authenticated-user-id':'forged','oai-authenticated-user-email':'owner@example.com'}})).json();assert.equal(identity.user,null);
});

test('special image event and YouTube loop can start and stop in isolated memory without catalog loss',async t=>{
 const server=await startSandbox({fixture:true,fixtureAdmin:true});t.after(()=>server.close());
 const state=async()=> (await fetch(server.url+'/api/state')).json();
 const post=async body=>{const r=await fetch(server.url+'/api/event',{method:'POST',headers:{Origin:server.url,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,200,await r.text())};
 const initial=await state(),image=readFileSync(new URL('../dist/app/cinema-icon-180.png',import.meta.url));
 const upload=await fetch(server.url+'/api/event-upload',{method:'POST',headers:{Origin:server.url,'Content-Type':'image/png'},body:image});assert.equal(upload.status,200);const media=await upload.json();
 await post({...media,active:true,title:'Evento ficticio',revision:initial.revision});
 assert.deepEqual(Buffer.from(await (await fetch(server.url+'/api/event-media/'+media.key)).arrayBuffer()),image);
 let current=await state();await post({active:false,revision:current.revision});current=await state();assert.deepEqual(current.data.movies,initial.data.movies);
 await post({active:true,source:'youtube',youtubeUrl:'https://www.youtube.com/watch?v=abcdefghijk',title:'YouTube simulado',revision:current.revision});
 current=await state();assert.equal(current.data.specialEvent.youtubeId,'abcdefghijk');await post({active:false,revision:current.revision});assert.equal((await state()).data.specialEvent.active,false);
});
