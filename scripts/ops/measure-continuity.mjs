// Explicit, temporary load test. No provider, network calls or user data.
import {mkdtempSync,rmSync,readdirSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {daily} from './continuity.mjs';

const root=mkdtempSync(join(tmpdir(),'ccu112-size-'));
const objects=Array.from({length:7},(_,i)=>({
 key:'events/00000000-0000-4000-8000-00000000000'+i,etag:'sample-'+i,version:'test',
 size:3300000,httpMetadata:{contentType:'video/mp4'}
}));
const payload=JSON.stringify({movies:[],candy:[],upcoming:[],testPadding:'a'.repeat(3000000)});
const history=Array.from({length:52},(_,i)=>({revision:i+1}));
const actor='demo@example.invalid';
async function post(operation,params){
 switch(operation){
  case 'index':return {tables:['audit_log','catalog','catalog_history','members'],current:[{id:1,revision:53}],history,
   members:[{email:actor,role:'Administrador',active:1},{email:'aux@example.invalid',role:'Consulta',active:0}],
   audit:history.map(({revision:id})=>({id,created_at:'2026-01-01',actor,action:'Ensayo',target:'Muestra'}))};
  case 'catalog':return {id:1,revision:53,payload,updated_by:actor,change_action:'Ensayo'};
  case 'catalog_history':return {revision:params.revision,payload,archived_at:'2026-01-01',actor,action:'Ensayo'};
  case 'objects':return {objects,cursor:null};
  case 'object':return new Uint8Array(objects.find(o=>o.key===params.key).size);
  default:throw Error('Operación inesperada.');
 }
}
try{
 const start=performance.now(),result=await daily({root,kind:'ensayo',post});
 const data=join(root,'ensayo-'+result.day,'data');
 const files=readdirSync(data,{recursive:true}).map(f=>statSync(join(data,f))).filter(s=>s.isFile());
 console.log(JSON.stringify({node:process.version,entries:files.length,bytes:files.reduce((n,f)=>n+f.size,0),
  elapsedMs:Math.round(performance.now()-start),maxRSSKiB:process.resourceUsage().maxRSS,report:result.report}));
}finally{rmSync(root,{recursive:true,force:true})}
