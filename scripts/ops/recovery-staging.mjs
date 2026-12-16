// Private, temporary rehearsal. Never accepts a backup path, host or identity from the caller.
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {writeFixture} from './fixture.mjs';
import {createBackup,restoreLocal} from './recovery.mjs';
import {serveLocal} from './local-access.mjs';
import {wrapDatabase} from '../../tests/support.mjs';
import {api} from '../../worker/api.js';

export async function recoveryStaging(){
 const dir=mkdtempSync(join(tmpdir(),'ccu-recovery-'));
 const input=join(dir,'input'),copy=join(dir,'backup'),target=join(dir,'restored');
 let sql;
 function dispose(){sql?.close();rmSync(dir,{recursive:true,force:true})}
 try{
  writeFixture(input);
  createBackup(input,copy);
  const report=restoreLocal(copy,target);
  sql=new DatabaseSync(join(target,'catalog.sqlite'));
  const env=wrapDatabase(sql);
  env.OWNER_EMAIL='responsable@example.invalid';
  const objects=new Map(JSON.parse(readFileSync(join(target,'media-inventory.json'),'utf8')).map(m=>{
   const body=readFileSync(join(target,m.file));
   return [m.key,{body,size:body.length,httpMetadata:{contentType:m.contentType}}];
  }));
  env.BUCKET={head:async k=>objects.get(k),get:async k=>objects.get(k)};
  const users={responsable:env.OWNER_EMAIL,programacion:'programacion@example.invalid',consulta:'consulta@example.invalid'};
  const server=await serveLocal(Object.keys(users),async (principal,request)=>{
   const u=new URL(request.url);
   if(request.method==='POST'&&u.pathname!=='/api/members')return new Response(null,{status:405});
   request.headers.set('oai-authenticated-user-id',principal);
   request.headers.set('oai-authenticated-user-email',users[principal]);
   return api(request,env,{},u.origin);
  });
  return {...server,report,close:async()=>{try{await server.close()}finally{dispose()}}};
 }catch(e){dispose();throw e}
}
