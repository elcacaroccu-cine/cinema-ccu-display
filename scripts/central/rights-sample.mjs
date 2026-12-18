// Export a finite, offline walkthrough of the synthetic scenario. No live endpoints or credentials.
import {DatabaseSync} from 'node:sqlite';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {outsideProject} from '../ops/recovery.mjs';
import {esc} from '../../dist/scripts/util.js';
import {populate,day} from './rehearse.mjs';
import {venueStore} from './venues.mjs';
import {distributionStore} from './distribution.mjs';
import {rightsStore} from './rights.mjs';
import {directory} from './users.mjs';
import {accessStore} from './access.mjs';
import {symbol,venuePages} from './pages.mjs';

function rehearse(){
 const db=new DatabaseSync(':memory:');
 try{
  const now=()=>new Date(day+'T18:00:00Z'),site='demo-a',op='operador',net='coordinacion';
  const p=populate(db,null),a=accessStore(db,directory);
  venueStore(db,directory);
  const d=distributionStore(db,directory),r=rightsStore(db,d,p,{now}),pages=venuePages(db,p,a,{now});
  const steps=[];
  function record(title,body,button){
   const g=r.view(op,site).grants[0];
   const times=pages.read(op,site,day).cards.flatMap(card=>card.times);
   steps.push({title,body,button,state:g?.state??'Sin permiso',left:g?g.quota-g.used:null,times});
  }
  d.change(net,'',{action:'send',requestId:'send',revision:0,films:['film-01'],venues:[site],cycle:''});
  const offer=d.view(op,site).offers[0].offer;
  d.change(op,site,{action:'accept',offer,requestId:'accept',revision:1});
  record('El cineclub acepta la película','La sede quiere proyectarla. Falta registrar el permiso para esta copia y esta sala.','Registrar permiso');
  r.change(net,'',{action:'issue',revision:0,requestId:'grant',offer,venue:site,film:'film-01',room:'r1',
   edition:'Subtitulada',holder:'Ensayo',reference:'S-14',start:day,end:day,admission:'paid',quota:'2',confirm:'yes'});
  const grant=r.view(op,site).grants[0].grant;
  record('Dos funciones autorizadas','Coordinación registra dos funciones con cobro para el 18 de enero de 2027. La sede elige los horarios.','Programar 12:00 y 14:30');
  const booking={action:'schedule',grant,start:day,end:day,price:'50',times:'12:00, 14:30',revision:1,requestId:'book'};
  r.change(op,site,booking);
  record('Dos horarios en cartelera','La sede programa ambas funciones a $50 MXN. El cupo queda agotado y las dos funciones siguen visibles.','Intentar una tercera función');
  try{
   r.change(op,site,{...booking,requestId:'extra',times:'21:00',revision:2});
   throw Error('La función excedente debía bloquearse.');
  }catch(error){if(error.status!==409)throw error}
  record('La tercera función se bloquea','El sistema rechazó el horario de las 21:00. Las dos funciones ya programadas se conservan.','Revocar el permiso');
  r.change(net,'',{action:'revoke',grant,confirm:'yes',reason:'Fin del ensayo',revision:2,requestId:'stop'});
  record('El lobby retira los horarios','La revocación oculta las funciones en la siguiente consulta. La bitácora conserva el registro de lo ocurrido.','Repetir el recorrido');
  return steps;
 }finally{db.close()}
}

export function rightsSample(){
 const steps=rehearse();
 const sections=steps.map(({title,body,button,state,left,times},i)=>`
  <section id="paso${i+1}" tabindex="-1">
   <div class="track" aria-hidden="true">${steps.map((_,n)=>`<i class="${n<=i?'on':''}"></i>`).join('')}</div>
   <small>Paso 0${i+1} / 05 · ${esc(state)}</small><h2>${esc(title)}</h2><p>${esc(body)}</p>
   <div class="results"><article><small>Saldo de funciones</small><strong>${left===null?'Pendiente':left+' de 2'}</strong></article>
   <article><small>Lobby · Sala 1</small><strong>${times.length?times.map(esc).join(' · '):'Sin funciones'}</strong></article></div>
   <nav><a href="#paso${(i+1)%steps.length+1}">${esc(button)} →</a>
   ${i?`<a class="back" href="#paso${i}">Anterior</a>`:''}</nav>
  </section>`).reverse().join('');
 return `<!doctype html><html lang="es"><head><meta charset="utf-8">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
 <meta name="viewport" content="width=device-width,initial-scale=1"><title>Cinema CCU · Derechos de exhibición</title>
 <style>
 *{box-sizing:border-box}body{margin:0;background:#f8f5ed;color:#23231f;font:17px/1.45 system-ui,sans-serif}
 main{width:min(94%,850px);margin:auto;padding:1rem .5rem}
 header,nav,.track{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap}
 header{border-bottom:2px solid;padding-bottom:.8rem;font-size:1.25rem;letter-spacing:-.04em}
 small{font-weight:750;color:#93192a;font-size:.8rem;text-transform:uppercase;letter-spacing:.08em}
 header small{margin-left:auto}
 .poster{background:#103f42;color:#fff4d7;padding:1.3rem 5%;margin:1.2rem 0;position:relative;isolation:isolate;overflow:hidden;border-radius:.7rem}
 .poster:after{content:'';position:absolute;inset:0 0 0 58%;background:radial-gradient(circle at 65% 43%,#fa734b 0 16%,transparent 16.6%),repeating-radial-gradient(ellipse at 30% 140%,#103f42 0 8px,#5f978b 9px 11px);z-index:-1;mask-image:linear-gradient(90deg,transparent,#000)}
 .poster small{color:#ffcf96}h1{font:italic bold clamp(2rem,5vw,3.8rem)/1 Georgia,serif;margin:.55rem 0}
 section{display:none;scroll-margin-top:1rem}section:target,#paso1{display:block}section:target~#paso1{display:none}
 .track{gap:6px;margin:1.2rem 0 .9rem}i{flex:1;background:#d9d1bf;height:5px}.on{background:#9e162a}
 h2{margin:.35rem 0;font-size:clamp(1.42rem,4vw,2.15rem);line-height:1.1;letter-spacing:-.035em}
 p{margin:.55rem 0 1rem}.results{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:.7rem}
 article{background:#fffefa;border:1px solid #cfc4b8;padding:1rem;border-radius:.55rem}
 strong{font-size:1.6rem;display:block;color:#11484b}
 nav{margin:1rem 0}a{font-weight:700;min-height:46px;padding:.7rem 1rem;border-radius:.4rem;background:#91152b;color:white;text-decoration:none}
 .back{color:#821128;background:transparent}a:focus-visible{outline:3px solid #0852ac;outline-offset:3px}
 footer{font-size:.9rem;border-top:1px solid #b9ad9c;margin-top:1.25rem;padding-top:1rem;color:#514b44}
 @media(max-width:600px){header small{margin-left:0}.poster:after{opacity:.2}}
 </style></head><body><main><header><img width="42" height="42" alt="" src="data:image/png;base64,${symbol.toString('base64')}"><b>Cinema CCU</b><small>14 · Derechos de exhibición</small></header>
 <div class="poster"><small>Cineclub · Ensayo local</small><h1>El río de papel</h1>Subtitulada · Sala 1 · 18 de enero de 2027</div>
 ${sections}<footer>Simulación sin conexión con datos ficticios. Este recorrido no concede derechos ni cambia la cartelera del cine.</footer>
 </main></body></html>`;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==3)throw Error('Indica un archivo HTML nuevo fuera del repositorio.');
 writeFileSync(outsideProject(process.argv[2]),rightsSample(),{flag:'wx',mode:0o600});
}
