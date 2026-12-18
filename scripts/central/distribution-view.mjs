import {esc} from '../../dist/scripts/util.js';
import {maxFilms,maxVenues} from './distribution.mjs';

const hidden=(name,value)=>`<input type="hidden" name="${name}" value="${esc(value)}">`;
const submit=(action,label)=>`<button name="action" value="${action}">${label}</button>`;
const titleLine=f=>`${esc(f.title)}${f.year?' ('+esc(f.year)+')':''} · rev. ${f.version}`;
const movieInputs=f=>`<label>Título<input name="title" required maxlength="300" value="${esc(f?.title??'')}"></label>
 <label>Año<input type="number" name="year" required min="1888" max="2200" value="${esc(f?.year??'')}"></label>`;

function catalogPanel({catalog,venues},form){
 const options=catalog.map(f=>`<option value="${esc(f.film)}">${titleLine(f)}</option>`).join('');
 const select=i=>`<label>Película ${i}<select name="films" ${i===1?'required':''}>
  <option value="">${i===1?'Elige una película':'Sin selección'}</option>${options}</select></label>`;
 const send=catalog.length&&venues.length?form('Enviar propuesta',`
  <fieldset><legend>1 · Elige las películas en orden</legend>${select(1)}
   ${catalog.length>1?`<label>Nombre del ciclo<input name="cycle" maxlength="120" placeholder="Para dos o más películas"></label>
    ${select(2)}${catalog.length>2?`<details><summary>Agregar más películas al ciclo</summary>
    ${Array.from({length:Math.min(catalog.length,maxFilms)-2},(_,i)=>select(i+3)).join('')}</details>`:''}`:hidden('cycle','')}
  </fieldset>
  <fieldset><legend>2 · Sedes destinatarias</legend>
   <small>Selecciona de 1 a ${maxVenues} sedes. Cada una responderá por separado.</small>
   ${venues.map(v=>`<label class="confirm"><input type="checkbox" name="venues" value="${esc(v.venue)}">${esc(v.name)} · ${esc(v.alias)}</label>`).join('')}
  </fieldset>${submit('send','Enviar propuesta')}`):'<p>Primero registra una película y una sede.</p>';
 return `<nav><a href="#enviar">Nueva propuesta</a><a href="#catalogo">Catálogo</a><a href="#seguimiento">Seguimiento</a></nav>
  <h2 id="enviar">Película o ciclo</h2>${send}
  <h2 id="catalogo">Catálogo compartido</h2>
  ${form('Registrar película',movieInputs()+submit('register','Registrar película'))}
  <div class="team">${catalog.map(f=>`<article><h3>${titleLine(f)}</h3><details><summary>Corregir ficha</summary>
   <p>La nueva revisión se usará en los próximos envíos. Las propuestas anteriores conservan su ficha.</p>
   ${form('Corregir '+f.title,hidden('film',f.film)+movieInputs(f)+submit('revise','Guardar revisión'))}</details></article>`).join('')}</div>`;
}

function destination(d,offer,central,form){
 const decision=d.decision==='accept'?'Aceptada':d.decision==='decline'?'Rechazada':'Pendiente';
 const status=d.withdrawn?'Retirada'+(d.decision?' · Antes '+decision.toLowerCase():''):decision;
 const site=esc(d.name)+' · '+esc(d.alias);
 const target=hidden('offer',offer);
 let controls='';
 if(!d.withdrawn){
  if(central)controls=`<details><summary>Retirar para esta sede</summary>
   ${form('Retirar de '+d.alias,target+hidden('venue',d.venue)+
    '<label class="confirm"><input type="checkbox" name="confirm" value="yes" required>Confirmo el retiro de la propuesta en '+site+'</label>'+
    submit('withdraw','Confirmar retiro'))}</details>`;
  else if(!d.decision)controls=form('Responder propuesta',target+submit('accept','Aceptar propuesta')+
    '<button class="secondary" name="action" value="decline">Rechazar propuesta</button>');
 }
 return `<div class="destination">${central?site+' · ':''}<b>${status}</b>${controls}</div>`;
}

export function distributionPanel(view,form){
 const central=Boolean(view.catalog);
 const history=view.offers.map(o=>`<article><small>${o.cycle?'Ciclo':'Película'} · ${esc(o.created)} UTC</small>
  <h3>${esc(o.cycle||o.films[0].title)}</h3>
  ${o.cycle?`<ol>${o.films.map(f=>`<li>${titleLine(f)}</li>`).join('')}</ol>`:
    `<p>${o.films[0].year??'Año pendiente'} · rev. ${o.films[0].version}</p>`}
  ${o.destinations.map(d=>destination(d,o.offer,central,form)).join('')}</article>`).join('');
 return `<a href="/">Volver al inicio</a><h1>${central?'Distribución cinematográfica':'Propuestas para '+esc(view.site.name)}</h1>
  <p>Ensayo editorial. Aceptar una propuesta no concede derechos de exhibición ni agrega funciones a la cartelera.</p>
  ${central?catalogPanel(view,form):''}
  <h2 id="seguimiento">${central?'Seguimiento por sede':'Bandeja de la sede'}</h2>
  <a href="">Actualizar propuestas</a>
  <div class="team">${history||'<p>Aún no hay propuestas.</p>'}</div>`;
}
