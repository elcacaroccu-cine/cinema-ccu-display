import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {previewEnvironment} from '../scripts/ops/preview-fixture.mjs';
import {writeFixture} from '../scripts/ops/fixture.mjs';
import {validateSnapshot} from '../scripts/ops/recovery.mjs';
import {api} from '../worker/api.js';
import {currentBranding,pueblaDay,imageKey,themes,maxImageBytes} from '../dist/app/branding.js';
import {validateBranding} from '../worker/branding.js';
import {publicSnapshot} from '../dist/app/catalog.js';

const origin='https://test.invalid',owner='owner@example.com',staff='candy@example.com';
const png=readFileSync(new URL('../dist/app/cinema-icon-180.png',import.meta.url));
const link={id:'uno',name:'Cinema CCU',url:'https://example.org',order:1,visible:true};
const configuration=()=>({background:{theme:'default'},socials:[{...link}],sponsors:[]});
function setup(t){
 const {env,catalog}=previewEnvironment();
 t.after(()=>env.sql.close());
 env.sql.prepare('INSERT INTO members(email,role,active) VALUES(?,?,1)').run(staff,'Dulcería');
 const call=(path,body,user=owner,site=origin,type='application/json')=>api(new Request(origin+path,{
  method:body?'POST':'GET',headers:{Origin:site,'Content-Type':type,...(user?{'oai-authenticated-user-id':'test','oai-authenticated-user-email':user}:{})},
  body:body&&type==='application/json'?JSON.stringify(body):body
 }),env,catalog,origin);
 const upload=async(kind,user=owner)=>{
  const res=await call('/api/image-upload/'+kind,png,user,origin,'image/png');
  assert.equal(res.status,200);return (await res.json()).ref;
 };
 return {env,catalog,call,upload,get:async()=> (await call('/api/state',undefined,null)).json()};
}

test('ADM-01 · candy staff upload, edit, replace with URL and withdraw public access',async t=>{
 const {call,upload,get,catalog}=setup(t);
 const poster=await upload('candy',staff);
 assert.equal((await call(poster,undefined,null)).status,404);
 const row={...catalog.candy[0],poster};
 const save=(revision,row)=>call('/api/record',{table:'candy',revision,row},staff);
 assert.equal((await save(1,row)).status,200);
 assert.equal((await get()).data.candy[0].poster,poster);
 assert.deepEqual(Buffer.from(await (await call(poster,undefined,null)).arrayBuffer()),png);
 assert.equal((await save(2,{...row,price:30})).status,200);
 assert.equal((await save(3,{...row,poster:'https://example.org/item.png'})).status,200);
 assert.equal((await call(poster,undefined,null)).status,404);
 assert.equal((await save(4,{...row,poster:await upload('logo')})).status,400);
 assert.equal((await save(4,{...row,poster:poster.slice(0,-12)+'111111111111'})).status,400);
});
test('ADM-01/03 · roles, origin, signature and byte limit checked before publication',async t=>{
 const {call}=setup(t),path='/api/image-upload/background';
 for(const user of [staff,null])assert.equal((await call(path,png,user,origin,'image/png')).status,403);
 assert.equal((await call(path,png,owner,'https://other.invalid','image/png')).status,403);
 assert.equal((await call(path,png,owner,origin,'image/jpeg')).status,415);
 assert.equal((await call(path,png,owner,origin,'image/svg+xml')).status,415);
 assert.equal((await call(path,new Uint8Array(maxImageBytes+1),owner,origin,'image/png')).status,413);
});
test('ADM-02/05/06 · presets and validation of dates, links, IDs, order and scope',()=>{
 assert.equal(Object.keys(themes).length-2,7);
 for(const theme of Object.keys(themes).filter(k=>k!=='custom'))validateBranding({...configuration(),background:{theme}});
 for(const url of ['javascript:alert(1)','http://example.org','https://name:pass@example.org','//example.org']){
  assert.throws(()=>validateBranding({...configuration(),socials:[{...link,url}]}));
 }
 for(const background of [{theme:'custom'},{theme:'constructor'},{theme:'amor',start:'2026-02-29'},{theme:'nuevo',start:'2027-01-01',end:'2026-12-31'}]){
  assert.throws(()=>validateBranding({...configuration(),background}));
 }
 for(const socials of [[link,link],[{...link,order:-1}],[{...link,visible:'false'}],[{...link,extra:'private'}]])assert.throws(()=>validateBranding({...configuration(),socials}));
 assert.throws(()=>validateBranding({...configuration(),sponsors:[{...link,id:'dos',placement:'other'}]}));
});
test('ADM-07 · Puebla midnight, inclusive dates, deterministic order and offline expiry',()=>{
 const before=pueblaDay(new Date('2026-12-16T05:59:59Z')),after=pueblaDay(new Date('2026-12-16T06:00:00Z'));
 assert.equal(before,'2026-12-15');assert.equal(after,'2026-12-16');
 const config={background:{theme:'navidad',start:before,end:before},socials:[],
  sponsors:[{...link,id:'z',end:before},{...link,id:'a',end:before},{...link,id:'first',order:0,end:before},{...link,id:'later',start:after}]};
 const first=currentBranding(config,before);
 assert.equal(first.background.theme,'navidad');
 assert.deepEqual(first.sponsors.map(r=>r.id),['first','a','z']);
 assert.deepEqual(currentBranding(first,after).sponsors,[]);
 assert.equal(currentBranding(first,after).background.theme,'default');
 assert.equal(currentBranding(config,after).sponsors[0].id,'later');
});
test('ADM-03/05/06/07 · scoped writes, public projection, 204, date change, removal and history',async t=>{
 const {call,upload,get,catalog}=setup(t);
 const image=await upload('background'),logo=await upload('logo'),hidden=await upload('logo');
 const branding={background:{theme:'custom',image},socials:[link,{...link,id:'hidden',visible:false}],
  sponsors:[{...link,id:'company',placement:'header',logo},{...link,id:'future',placement:'app',logo:hidden,start:'2099-01-01'}]};
 const save=(revision,branding,user)=>call('/api/branding',{revision,branding},user);
 assert.equal((await save(1,branding,staff)).status,403);
 assert.equal((await save(1,branding)).status,200);
 assert.equal((await save(1,branding)).status,409);
 assert.equal((await (await call('/api/admin-state',undefined,staff)).json()).data.branding,undefined);
 const previous=await get();
 assert.equal(previous.data.branding.socials.length,1);assert.equal(previous.data.branding.sponsors.length,1);
 assert.equal((await call(hidden,undefined,null)).status,404);
 for(const path of [image,logo])assert.equal((await call(path,undefined,null)).status,200);
 const fetcher=url=>call('/api/state'+new URL(url).search,undefined,null);
 assert.equal(await publicSnapshot({previous,fetcher}),previous);
 previous.data.branding.day='2020-01-01';
 assert.equal((await publicSnapshot({previous,fetcher})).data.branding.day,pueblaDay());
 assert.equal((await save(2,configuration())).status,200);
 assert.equal((await call(image,undefined,null)).status,404);
 assert.equal((await call('/api/restore',{version:2,revision:3})).status,200);
 assert.equal((await get()).data.branding.background.image,image);
 assert.equal((await call('/api/restore',{revision:4,data:catalog})).status,200);
 assert.equal((await get()).data.branding,undefined);

});
test('ADM-01/03 · complete inventory includes managed references from history',t=>{
 const root=mkdtempSync(join(tmpdir(),'ccu-image-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const snapshot=writeFixture(join(root,'source')),row=snapshot.tables.catalog_history[0],db=JSON.parse(row.payload);
 const image='/api/images/background/11111111-1111-4111-8111-111111111111';
 db.branding={background:{theme:'custom',image}};row.payload=JSON.stringify(db);
 assert.throws(()=>validateSnapshot(snapshot),/imagen referenciada/);
 snapshot.media.push({key:imageKey(image),file:'media/bg.png',contentType:'image/png'});
 assert.equal(validateSnapshot(snapshot).complete,true);
});

test('ADM-04 · each managed field describes size, fit, formats and limits',async()=>{
 const {imageField,validateRaster}=await import('../dist/scripts/managed-images.js');
 const {posterFields}=await import('../dist/scripts/movie-form.js');
 const {presentationForm}=await import('../dist/scripts/presentation.js');
 for(const [type,ratio] of [['background','16:9'],['logo','5:2'],['candy','69:50']]){
  const html=imageField(type);
  for(const guide of [ratio,'px','JPG','WebP','PNG','10 MB','768 KiB'])assert.ok(html.includes(guide));
 }
 assert.match(posterFields(),/2:3/);
 assert.match(presentationForm(),/400:43/);assert.match(presentationForm(),/1:1/);
 await validateRaster(new File([png],'test.png',{type:'image/png'}));
 await assert.rejects(validateRaster(new File([png],'test.jpg',{type:'image/jpeg'})),/formato/);
 await assert.rejects(validateRaster(new File(['<svg/>'],'test.svg',{type:'image/svg+xml'})),/compatible/);
});

test('ADM-01 · no data URI on new product writes, preserving earlier inline images on edit',async t=>{
 const {call,env,catalog}=setup(t);
 const legacy='data:image/png;base64,'+png.toString('base64');
 const row={...catalog.candy[0],poster:legacy};
 const change=(revision=1)=>call('/api/record',{table:'candy',revision,row:{...row,price:27}},staff);
 assert.equal((await change()).status,400);
 env.sql.prepare('UPDATE catalog SET payload=?, revision=revision+1 WHERE id=1').run(JSON.stringify({...catalog,candy:[row]}));
 assert.equal((await change(2)).status,200);
});
test('ADM-06 · restoration fails without matching asset and leaves state unchanged',async t=>{
 const {call,catalog,get}=setup(t);
 const branding=configuration();
 branding.sponsors=[{...link,id:'dos',placement:'both',logo:'/api/images/logo/11111111-1111-4111-8111-111111111111'}];
 assert.equal((await call('/api/restore',{revision:1,data:{...catalog,branding}})).status,400);
 assert.equal((await get()).revision,1);
});

test('ADM-06 · lobby alternates sponsors, respects pause and clears the slots',async t=>{
 const {renderLobbyBranding,tickBranding}=await import('../dist/scripts/lobby-branding.js');
 const element=()=>({style:{},dataset:{},append(value){this.child=value},contains(){return false},replaceChildren(){this.child=null}});
 const slots={'#headerSponsor':element(),'#footerSponsor':element()};
 globalThis.document={body:element(),createElement:element,querySelector:selector=>slots[selector]};
 t.after(()=>{delete globalThis.document});
 const sponsor={...link,placement:'header',logo:'/api/images/logo/11111111-1111-4111-8111-111111111111'};
 renderLobbyBranding({sponsors:[{...sponsor,name:'Segundo',order:2},{...sponsor,name:'Primero',order:1}]});
 const slot=slots['#headerSponsor'];
 assert.equal(slot.child.title,'Primero');
 tickBranding(Date.now()+13000,true,false);assert.equal(slot.child.title,'Primero');
 tickBranding(Date.now()+26000,false,false);assert.equal(slot.child.title,'Segundo');
 renderLobbyBranding(undefined);assert.equal(slot.hidden,true);assert.equal(slot.child,null);
});
