import {idFields} from './identification.js';
import {pageLinks} from './pages.mjs';
import {esc} from '../../dist/scripts/util.js';

const input=(label,name,limit,value='',extra='')=>`<label>${label}<input required name="${name}" maxlength="${limit}" value="${esc(value)}" ${extra}></label>`;
const capacity=value=>input('Aforo','capacity',6,value??'','type="number" min="1" max="100000"');
const profile=v=>input('Nombre de la sede','name',100,v?.name)+input('Dirección','address',200,v?.address);
const room=input('Nombre de sala','room',60,'','placeholder="Sala 1"')+capacity();
const zones=['America/Mexico_City','America/Cancun','America/Monterrey','America/Hermosillo','America/Tijuana','America/Mazatlan','America/Merida','America/Chihuahua','America/Matamoros','America/Ojinaga','America/Bahia_Banderas','America/Ciudad_Juarez'];
const available=new Set(Intl.supportedValuesOf('timeZone'));
const times=[...new Set([...zones.filter(z=>available.has(z)),...available])];
const zoneOptions=times.map(z=>`<option>${esc(z)}</option>`).join('');

export function venuePanel(view,form,coordinator){
 const v=view.venue;
 if(!v)return `<h1>Cineclubes y sedes</h1>
  <nav><a href="/">Usuarios por sede</a><a href="#crear">Crear sede</a></nav>
  <h2>Red de exhibición</h2>
  <div class="team">${view.sites.map(s=>`<article><small>${esc(s.club)}</small><h3>${esc(s.name)}</h3>
  <p>${esc(s.alias)} · ${esc(s.zone)}</p><a href="/sedes/${s.venue_id}" aria-label="Gestionar sede · ${esc(s.name)} · ${esc(s.alias)}">Gestionar sede</a><nav>${pageLinks(s)}</nav></article>`).join('')}</div>
  <h2 id="crear">Crear sede</h2>
  <p>Para estrenar un cineclub, escribe su nombre. Para añadir otra sede, elige el cineclub de la lista y deja el nombre nuevo vacío.</p>
  ${form('Crear sede',`<fieldset><legend>1 · Cineclub</legend>
   <label>Cineclub<select name="club"><option value="">Nuevo cineclub</option>
    ${view.clubs.map(c=>`<option value="${c.club_id}">${esc(c.name)}</option>`).join('')}</select></label>
   <label>Nombre del nuevo cineclub<input maxlength="100" name="newClub"></label></fieldset>
   <fieldset><legend>2 · Sede</legend>${profile()}
    ${input('Identificador único','alias',50,'','pattern="[A-Za-z0-9]+(\\x2d[A-Za-z0-9]+)*" placeholder="cine-norte"')}
    <label>Zona horaria<select name="zone">${zoneOptions}</select></label>
    <small>El identificador y la zona horaria quedan fijos.</small></fieldset>
   <fieldset><legend>3 · Primera sala y responsable</legend>${room}
    ${input('Cuenta del administrador local','manager',150,'','placeholder="apoyo"')}
    <small>Prueba con apoyo o visitante. Usa solo datos ficticios.</small></fieldset>
   ${idFields(true)}<button name="action" value="create">Guardar sede</button>`)}`;
 return `<h1>${esc(v.name)}</h1><nav>${coordinator?'<a href="/sedes">Cineclubes y sedes</a>':''}
  <a href="/sede/${v.venue_id}">Usuarios de esta sede</a><a href="/">Inicio</a>${pageLinks(v)}</nav>
  <p>${esc(v.club)} · ${esc(v.alias)} · ${esc(v.zone)}</p>
  <h2>Datos de la sede</h2>${form('Editar sede',profile(v)+'<button name="action" value="profile">Guardar datos</button>')}
  <h2>Salas</h2><div class="team">${view.rooms.map(r=>{
   const hidden=`<input type="hidden" name="roomId" value="${r.room_id}">`;
   return `<article><h3>${esc(r.name)}</h3><p>${r.enabled?'En servicio':'Fuera de servicio'}</p>
    ${form('Aforo de '+r.name,hidden+capacity(r.capacity)+'<button name="action" value="capacity">Guardar aforo</button>')}
    ${form('Servicio de '+r.name,hidden+`<button class="secondary" name="action" value="${r.enabled?'disable':'enable'}">${r.enabled?'Pausar sala':'Reactivar sala'}</button>`)}</article>`;
  }).join('')}</div>
  <h2>Añadir sala</h2>${form('Nueva sala',room+'<button name="action" value="room">Añadir sala</button>')}`;
}
