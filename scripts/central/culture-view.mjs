import {esc} from '../../dist/scripts/util.js';
import {limits} from './culture.mjs';

export function culturePanel(data,form){
 const option=(value,label,current)=>`<option value="${esc(value)}"${current===value?' selected':''}>${esc(label)}</option>`;
 const identity=item=>`<input type="hidden" name="entry" value="${esc(item.entry)}">`;
 function editor(item={}){
  const input=(key,label,required=true)=>`<label>${label}<input name="${key}" value="${esc(item[key])}" maxlength="${limits[key]}" ${required?'required':''}></label>`;
  const film=item.film_id?item.film_id+':'+item.film_revision:'';
  return form(item.entry?'Editar '+item.title:'Nuevo texto',identity(item)+`
  <fieldset><legend>Ficha editorial</legend>
  <label>Formato<select name="kind">${data.formats.map(k=>option(k,k,item.kind)).join('')}</select></label>
  ${input('title','Título')}${input('author','Firma pública')}
  </fieldset><label class="wide">Texto<textarea name="body" required maxlength="${limits.body}" rows="8">${esc(item.body)}</textarea></label>
  <fieldset><legend>Datos para el lector</legend>
  ${input('credits','Créditos',false)}${input('sources','Fuentes',false)}${input('tags','Etiquetas separadas por comas',false)}
  </fieldset><fieldset><legend>Destino y vigencia local</legend>
  <label>Sede<select name="venue"><option value="">Toda la red habilitada</option>${data.venues.map(v=>option(v.venue_id,v.name,item.venue_id)).join('')}</select></label>
  <label>Película<select name="film"><option value="">Sin película</option>${data.films.map(f=>option(f.film_id+':'+f.film_revision,f.title+' · '+f.year+' · rev. '+f.film_revision,film)).join('')}</select></label>
  <label>Ciclo<select name="offer"><option value="">Sin ciclo</option>${data.cycles.map(c=>option(c.offer_id,c.cycle,item.offer_id)).join('')}</select></label>
  <small>Al elegir un ciclo, solo podrán leerlo las sedes que lo hayan aceptado.</small>
  ${['starts','ends'].map((k,i)=>`<label>${i?'Hasta':'Desde'}<input type="date" name="${k}" value="${esc(item[k])}" required></label>`).join('')}
  </fieldset><button name="action" value="save">Guardar borrador</button>`);
 }
 const action=(item,key,label,confirm)=>form(label+' · '+item.title,identity(item)+
  `<label class="confirm"><input type="checkbox" name="confirm" required value="yes">${confirm}</label>
   <button class="${key==='withdraw'?'danger':''}" name="action" value="${key}">${label}</button>`);
 const list=data.items.map(t=>`<article><small>${esc(t.kind)} · Edición ${t.edition}</small>
  <h3>${esc(t.title)}</h3><p>${t.published?'Edición '+t.published+' programada según vigencia y destino':'Sin publicación'}${t.published!==t.edition?' · Borrador':''}</p>
  <details><summary>Vista previa de la edición ${t.edition}</summary>
  <p>${[t.author,t.venue||'Toda la red habilitada',t.film,t.cycle].filter(Boolean).map(esc).join(' · ')}</p>
  <p>${esc(t.starts)} — ${esc(t.ends)}</p><p class="reading">${esc(t.body)}</p>
  <p>${[t.credits,t.sources,t.tags].filter(Boolean).map(esc).join(' · ')}</p></details>
  <details><summary>Editar texto</summary>${editor(t)}</details>
  ${t.published!==t.edition?action(t,'publish','Publicar en el ensayo','Revisé el texto, los créditos y el destino'):''}
  ${t.published?action(t,'withdraw','Retirar publicación','Confirmo el retiro de la edición '+t.published):''}
  </article>`).join('');
 return `<a href="/">Inicio</a><h1>Cultura cinematográfica</h1>
  <a href="/red/#dia=cultura">Ver la sección de lectura</a>
  <p>Guardar un borrador conserva la publicación anterior. El texto se muestra en las fechas elegidas, incluida la última, según la hora de cada sede.</p>
  <details><summary>Crear contenido</summary>${editor()}</details>
  <h2>Ediciones</h2>${list||'<p>No hay textos guardados.</p>'}`;
}
