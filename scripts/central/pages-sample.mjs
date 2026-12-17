// The downloadable sample cannot read an existing database, host or account.
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {accessStore} from './access.mjs';
import {venueStore} from './venues.mjs';
import {populate,day} from './rehearse.mjs';
import {directory} from './users.mjs';
import {pageBody,pageClient,pageCss,symbol,venuePages} from './pages.mjs';
import {outsideProject} from '../ops/recovery.mjs';

export function sample(){
 const db=new DatabaseSync(':memory:');
 try{
  const program=populate(db,null),access=accessStore(db,directory);
  const venues=venueStore(db,directory);
  const sites=[
   ['demo-a','Cineclub Horizonte','Patio de las Artes · Acceso por el jardín'],
   ['demo-b','Cineclub del Valle','Foro del Valle · Entrada norte']
  ];
  for(const [key,name,address] of sites){
   venues.change('admin-'+key,key,{revision:0,action:'profile',name,address,requestId:'sample'});
   db.prepare('UPDATE clubs SET name=?,normalized=? WHERE club_id=?').run(name,name.toLowerCase(),key);
  }
  const now=()=>new Date(day+'T18:00:00Z');
  const pages=venuePages(db,program,access,{now});
  const templates=[];
  for(const [i,[key]] of sites.entries()){
   const actor='admin-'+key;
   for(const date of pages.read(actor,key).days){
    const model=pages.read(actor,key,date);
    for(const mode of [false,true]){
     const hash=(site,d,lobby)=>site+'-'+d+(lobby?'-lobby':'');
     const selector=`<a href="#${hash(1-i,date,mode)}">Cambiar de sede ⇄</a>`;
     const body=pageBody(model,mode,{logo:null,selector,
      link:(d,lobby)=>'#'+hash(i,d,lobby)});
     templates.push(`<template data-page="${hash(i,date,mode)}">${body}</template>`);
    }
   }
  }
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
   <meta name="viewport" content="width=device-width,initial-scale=1">
   <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
   <title>Cinema CCU · Carteleras de muestra</title><style>${pageCss}</style></head>
   <body><img id="symbol" alt="" hidden src="data:image/png;base64,${symbol.toString('base64')}"><div id="sample"></div><noscript>Abre este archivo en un navegador con JavaScript para consultar las dos sedes de prueba.</noscript>
   ${templates.join('')}<script>${pageClient}</script></body></html>`;
 }finally{db.close()}
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==3)throw Error('Indica un archivo HTML nuevo fuera del repositorio.');
 writeFileSync(outsideProject(process.argv[2]),sample(),{flag:'wx',mode:0o600});
}
