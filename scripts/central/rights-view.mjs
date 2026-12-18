import {esc} from '../../dist/scripts/util.js';

const modes={free:'Entrada libre',paid:'Con cobro',either:'Libre o con cobro'};
const labels={issue:'Registro',schedule:'Programación',revoke:'Revocación'};
const hidden=(k,v)=>`<input type="hidden" name="${k}" value="${esc(v)}">`;
const input=(k,label,n)=>`<label>${label}<input name="${k}" required maxlength="${n}"></label>`;
const confirm=label=>`<label class="confirm"><input type="checkbox" name="confirm" value="yes" required>${label}</label>`;
const dates=(from='',until='')=>['start','end'].map((key,i)=>`<label>${i?'Hasta':'Desde'}
 <input type="date" name="${key}" required min="${from||'1900-01-01'}" max="${until||'2199-12-31'}" ${from?'value="'+from+'"':''}></label>`).join('');
function candidate(v,c,form,index){
 const rooms=v.rooms.filter(r=>r.venue===c.venue);
 const editions=v.editions.filter(e=>e.film===c.film);
 const title=esc(c.title)+' · '+esc(c.name);
 return `<article><small>${esc(c.cycle||'Película')} · Rev. ${c.version} · ${esc(c.alias)}</small><h3>${title}</h3>
 <details><summary>Registrar autorización</summary>
 ${rooms.length?form('Autorizar '+c.title+' en '+c.alias,
  hidden('film',c.film)+hidden('offer',c.offer)+hidden('venue',c.venue)+
  `<label>Sala<select name="room" required>${rooms.map(r=>`<option value="${esc(r.room)}">${esc(r.name)}</option>`).join('')}</select></label>
  <label>Versión de exhibición<input list="ed-${index}" name="edition" maxlength="80" required placeholder="Ej. Subtitulada"></label>
  <datalist id="ed-${index}">${editions.map(e=>`<option value="${esc(e.label)}"></option>`).join('')}</datalist>
  ${input('holder','Titular o distribuidora',120)}${input('reference','Folio y partida',100)}
  <fieldset><legend>Vigencia en la sede</legend>${dates()}</fieldset>
  <label>Entrada<select name="admission" required><option value="">Elige la condición</option>
   ${Object.entries(modes).map(([value,label])=>`<option value="${value}">${label}</option>`).join('')}</select></label>
  <label>Funciones autorizadas<input type="number" name="quota" min="1" max="10000" placeholder="Ej. 2"></label>
  <label class="confirm"><input type="checkbox" name="unlimited" value="yes">Sin límite de funciones</label>
  ${confirm('Revisé el documento de respaldo del ensayo')}
  <button name="action" value="issue">Guardar autorización</button>`):'<p>Falta una sala en servicio.</p>'}
 </details></article>`;
}
function grantCard(g,local,form){
 const active=['Vigente','Próxima'].includes(g.state);
 const actions=local?(active?form('Programar '+g.title,hidden('grant',g.grant)+
  `<fieldset><legend>Funciones diarias en el periodo</legend>${dates(g.today>g.start?g.today:g.start,g.end)}</fieldset>
  <label>Horarios separados por coma<input name="times" maxlength="40" required placeholder="17:00, 19:30"></label>
  <label>Precio en MXN<input type="number" step="0.01" name="price" min="${g.admission==='paid'?'0.01':'0'}" required
    ${g.admission==='free'?'value="0" readonly':''}></label>
  <button name="action" value="schedule">Programar en el ensayo</button>`):''):
  `<p>${esc(g.holder)} · Folio ${esc(g.reference)}</p>${g.reason?`<p>Motivo · ${esc(g.reason)}</p>`:
   `<details><summary>Revocar autorización</summary>${form('Revocar '+g.title+' en '+g.alias,hidden('grant',g.grant)+input('reason','Motivo',180)+
    confirm('Confirmo el retiro de las funciones cubiertas')+'<button class="danger" name="action" value="revoke">Confirmar revocación</button>')}</details>`}`;
 return `<article><small>${esc(g.cycle||'Película')} · Rev. ${g.version}</small><h3>${esc(g.title)}</h3>
  <p>${esc(g.venue)} · ${esc(g.room)} · ${esc(g.edition)}</p>
  <b>${g.state}</b><p>${g.start} a ${g.end} · ${modes[g.admission]}</p>
  <p>${g.used} programadas · ${g.quota===null?'Sin límite':(g.quota-g.used)+' disponibles de '+g.quota}</p>
  ${actions}</article>`;
}
export function rightsPanel(v,form){
 const local=Boolean(v.site);
 return `<nav><a href="/">Inicio</a><a href="/distribucion${local?'/'+esc(v.site):''}">Propuestas</a>
  <a href="#permisos">Autorizaciones</a></nav>
  <h1>Derechos de exhibición</h1>
  <p>Ensayo con datos ficticios. Las fechas se interpretan en la sede. La cancelación no repone cupo.</p>
  ${local?'<p>Elige un día o un periodo de funciones diarias. Indica hasta cinco horarios.</p>':
   `<h2>Propuestas aceptadas</h2><p>Registra cada obra y sala por separado. Usa un folio y partida distintos por permiso. No incluyas documentos ni datos reales.</p>
   <div class="team">${v.candidates.map((c,i)=>candidate(v,c,form,i)).join('')||'<p>Esperando la aceptación de una sede.</p>'}</div>`}
  <h2 id="permisos">Autorizaciones</h2>
  <div class="team">${v.grants.map(g=>grantCard(g,local,form)).join('')||'<p>Sin autorizaciones registradas.</p>'}</div>
  ${local?'':`<h2>Últimos movimientos</h2><ol>${v.log.map(e=>`<li>${esc(e.created_at)} UTC · ${labels[e.action]} · ${esc(e.alias)} · ${esc(e.reference)} · ${esc(e.actor)}</li>`).join('')}</ol>`}`;
}
