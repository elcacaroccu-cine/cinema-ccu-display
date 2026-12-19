// Standalone example. No caller-supplied file, URL or account can be used as input.
import {DatabaseSync} from 'node:sqlite';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {outsideProject} from '../ops/recovery.mjs';
import {directory} from './users.mjs';
import {venueStore} from './venues.mjs';
import {distributionStore} from './distribution.mjs';
import {rightsStore,seedExampleRights} from './rights.mjs';
import {populate,day} from './rehearse.mjs';
import {sampleReadings} from './culture-sample.mjs';
import {networkApp,networkDocument} from './network.mjs';

export function networkSample({culture=false}={}){
 const db=new DatabaseSync(':memory:');
 try{
  const instant=day+'T18:00:00Z',now=()=>new Date(instant);
  const program=populate(db,null),venues=venueStore(db,directory);
  const d=distributionStore(db,directory),r=rightsStore(db,d,program,{now});
  seedExampleRights(db);
  const published=['demo-a','demo-b'],net='coordinacion';
  let n=0;
  function change(store,scope,params){
   const actor=scope?'admin-'+scope:net;
   store.change(actor,scope,{...params,revision:store.view(actor,scope).revision,requestId:'test-'+(++n)});
  }
  change(d,'',{action:'register',title:'Cinco lunas de agosto',year:'2025'});
  const film=d.view(net,'').catalog.find(f=>f.film!=='film-01').film;
  change(d,'',{action:'send',films:[film],cycle:'',venues:published});
  for(const [i,venue] of published.entries()){
   const name=i?'Cineclub del Valle':'Cineclub Horizonte';
   change(venues,venue,{action:'profile',name,address:i?'Foro del Valle · Entrada norte':'Patio de las Artes · Acceso por el jardín'});
   db.prepare('UPDATE clubs SET name=?,normalized=? WHERE club_id=?').run(name,name.toLowerCase(),venue);
   const offer=d.view('admin-'+venue,venue).offers[0].offer;
   change(d,venue,{action:'accept',offer});
   const start=i?'2027-01-19':day,end='2027-01-20';
   change(r,'',{action:'issue',offer,venue,film,room:'r1',edition:'Español',holder:'Prueba',
    reference:'FICT-15',start,end,admission:'either',quota:'3',confirm:'yes'});
   const grant=r.view('admin-'+venue,venue).grants[0].grant;
   change(r,venue,{action:'schedule',grant,start,end,times:'13:00',price:i?'0':'30'});
  }
  const app=networkApp(db,program,{published,now});
  const readings=culture?sampleReadings(db,d,film,change,now,published):undefined;
  return networkDocument({instant,culture:readings,days:['0','1','2'].map(value=>app.snapshot(value))});
 }finally{db.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const culture=process.argv[3]==='--cultura';
 if(process.argv.length!==(culture?4:3))throw Error('Indica un HTML nuevo fuera del repositorio.');
 writeFileSync(outsideProject(process.argv[2]),networkSample({culture}),{flag:'wx',mode:0o600});
}
