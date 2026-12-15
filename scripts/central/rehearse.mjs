// Disposable, local-only example using the same fictional venues as stage 08.
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,readFileSync,rmSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {centralStore,dayQuery,initialize} from './store.mjs';

export const day='2027-01-18';
export function scenario(){
 const {films,venues}=JSON.parse(readFileSync(new URL('../../docs/examples/multisite.json',import.meta.url),'utf8'));
 const versions=new Map([['Subtitulada','sub'],['Doblada','dub']]);
 const seed={
  films:films.map(f=>({filmId:f.filmId,revisions:[f]})),
  editions:films.flatMap(f=>[...versions].map(([label,editionId])=>({filmId:f.filmId,editionId,label}))),
  venues:venues.map(({programs,...v})=>({...v,members:[
   {principal:'admin-'+v.venueId,role:'Administrador',active:true},
   {principal:'operador',role:v.venueId==='demo-a'?'Programación':'Dulcería',active:true}
  ]}))
 };
 const entries=venues.flatMap(({venueId,programs})=>programs.map(({version,...p},revision)=>({
  ctx:{venueId,principal:'admin-'+venueId,requestId:'seed-'+p.programId,revision},
  program:{...p,editionId:versions.get(version)}
 })));
 return {seed,entries};
}
export function populate(db,dir){
 const {seed,entries}=scenario();
 initialize(db,seed);
 const s=centralStore(db,dir);
 for(const {ctx,program} of entries)s.createProgram(ctx,program);
 return s;
}

function rehearse(){
 const dir=mkdtempSync(join(tmpdir(),'ccu-09-'));
 try{
  const file=join(dir,'demo.sqlite');
  const db=new DatabaseSync(file);
  try{
   const store=populate(db,dir);
   const tables=['films','film_revisions','editions','venues','rooms','programs','screenings','changes'];
   const rows=Object.fromEntries(tables.map(t=>[t,db.prepare('SELECT count(*) AS n FROM '+t).get().n]));
   const views=scenario().seed.venues.map(({venueId})=>{
    const {revision,timeZone,movies}=store.state(venueId,day);
    return {venueId,timeZone,revision,programs:movies.map(({id,filmId,price,version,screenings})=>({
     id,filmId,price,version,room:screenings[0].room,times:screenings.map(s=>s.time)
    }))};
   });
   const plan=db.prepare('EXPLAIN QUERY PLAN '+dayQuery).all('demo-a',day).map(r=>r.detail);
   const integrity=db.prepare('PRAGMA integrity_check').get().integrity_check;
   const foreignKeyErrors=db.prepare('PRAGMA foreign_key_check').all().length;
   if(integrity!=='ok'||foreignKeyErrors)throw Error('Falló la validación de integridad.');
   console.log(JSON.stringify({day,sqlite:process.versions.sqlite,bytes:statSync(file).size,
    rows,views,plan,integrity,foreignKeyErrors},null,2));
  }finally{db.close()}
 }finally{rmSync(dir,{recursive:true,force:true})}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))rehearse();
