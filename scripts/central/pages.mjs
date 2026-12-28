// Read-only projections for the isolated venue rehearsal. No publication endpoint.
import {readFileSync} from 'node:fs';
import {groupScreenings,screeningDate} from '../../dist/scripts/screenings.js';
import {esc,money,pretty} from '../../dist/scripts/util.js';
import {sha256} from '../ops/recovery.mjs';
import {check,localRole} from './store.mjs';

export const pageCss=readFileSync(new URL('./pages.css',import.meta.url),'utf8');
export const pageClient=readFileSync(new URL('./pages-client.js',import.meta.url),'utf8');
export const symbol=readFileSync(new URL('../../dist/app/cinema-icon-180.png',import.meta.url));
const shared=new Map([
 ['/cartelera/estilo.css',[pageCss,'text/css']],
 ['/cartelera/pantalla.js',[pageClient,'text/javascript']],
 ['/cartelera/ccu.png',[symbol,'image/png']]
]);
const text=(data,type='text/html; charset=utf-8',status=200)=>new Response(data,{status,headers:{'Content-Type':type}});
const route=/^\/cartelera\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(lobby\/|poster\/([a-f0-9]{64}))?$/;
export const nextDay=(date,offset)=>new Date(Date.parse(date+'T12:00:00Z')+offset*86400000).toISOString().slice(0,10);
const weekday=d=>new Intl.DateTimeFormat('es-MX',{weekday:'long',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
export function localDay(zone,now){
 const date=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
 const parts=Object.fromEntries(date.formatToParts(now).map(t=>[t.type,t.value]));
 return [parts.year,parts.month,parts.day].join('-');
}

export function pageLinks(v){
 const path='/cartelera/'+encodeURIComponent(v.alias)+'/';
 return `<a href="${path}" aria-label="Ver cartelera de ${esc(v.name)}">Ver cartelera</a>
 <a href="${path}lobby/" aria-label="Ver lobby de ${esc(v.name)}">Ver lobby</a>`;
}

// Never expose raw rows, access lists, internal IDs or the site-wide catalog.
export function venuePages(db,program,access,{now=()=>new Date()}={}){
 const byAlias=db.prepare(`SELECT v.venue_id,v.name,v.zone,p.address,p.alias,c.name club FROM venue_profiles p
  JOIN venues v USING(venue_id) JOIN clubs c USING(club_id) WHERE p.alias=?`);
 const licensed=db.prepare("SELECT 1 FROM sqlite_schema WHERE name='exhibition_grants'").get();
 const slots=licensed&&db.prepare('SELECT screening_id FROM licensed_slots WHERE venue_id=? AND local_day=? AND ends>=?');
 const following=licensed?db.prepare('SELECT min(local_day) day FROM licensed_slots WHERE venue_id=? AND local_day>? AND ends>=?'):db.prepare(`SELECT s.local_day day FROM screenings s JOIN rooms r USING(venue_id,room_id)
  WHERE s.venue_id=? AND s.cancelled=0 AND r.enabled=1 AND s.local_day>? ORDER BY s.local_day LIMIT 1`);
 const asset=db.prepare('SELECT digest,mime FROM assets WHERE venue_id=? AND asset_id=?');
 function read(actor,alias,date,posterKey,instant=now()){
  const venue=byAlias.get(alias);
  check(venue&&access.canReadPage(venue.venue_id,actor),'Cartelera no disponible.',404);
  const {venue_id:key,...profile}=venue;
  const today=localDay(profile.zone,instant),days=[today,nextDay(today,1),nextDay(today,2)];
  const selected=date??today;
  check(screeningDate(selected)&&selected>='1900-01-01'&&selected<='2199-12-31','Fecha inválida.');
  const {movies}=program.state(key,selected);
  if(licensed){
   const permitted=new Set(slots.all(key,selected,today).map(s=>s.screening_id));
   for(const film of movies)film.screenings=film.screenings.filter(s=>permitted.has(s.screeningId));
  }
  const canViewImages=actor!==null&&['Administrador','Programación'].includes(localRole(db,key,actor));
  const cards=new Map();
  for(const movie of groupScreenings(movies,selected)){
   const {filmId,filmRevision,room,version,title,year,minutes,price,times,assetId}=movie;
   const group=JSON.stringify([filmId,filmRevision,room,version,price,assetId]);
   let poster=null;
   if(assetId&&canViewImages){
    const media=asset.get(key,assetId);
    if(media){
     const token=sha256(JSON.stringify([key,selected,assetId,media.digest]));
     if(posterKey===token)return text(program.image(key,actor,assetId),media.mime);
     poster='/cartelera/'+alias+'/poster/'+token+'?fecha='+selected;
    }
   }
   if(!cards.has(group))cards.set(group,{title,year,room,version,minutes,price,poster,times:[]});
   const card=cards.get(group);
   card.times=[...new Set([...card.times,...times])].sort();
  }
  check(!posterKey,'Cartel no disponible.',404);
  const next=cards.size?null:following.get(key,selected,...(licensed?[today]:[]))?.day??null;
  return {profile,today,days,selected,next,cards:[...cards.values()]};
 }
 function handle(actor,request){
  if(request.method!=='GET')return text('Solo consulta.','text/plain',405);
  const {pathname,searchParams:q}=new URL(request.url);
  if(shared.has(pathname)&&!q.size)return text(...shared.get(pathname));
  const match=route.exec(pathname);
  if(!match||match[1].length>50)return text('Cartelera no disponible.','text/plain',404);
  if([...q.keys()].some(k=>!['fecha','version'].includes(k)||q.getAll(k).length!==1)||
     (q.has('version')&&!/^[a-f0-9]{64}$/.test(q.get('version'))))return text('Consulta inválida.','text/plain',400);
  const result=read(actor,match[1],q.get('fecha'),match[3]);
  if(match[3])return result;
  const version=sha256(JSON.stringify([match[2],result]));
  if(q.get('version')===version)return new Response(null,{status:204});
  const lobby=match[2]==='lobby/';
  return text(documentFor(result,lobby,version,licensed));
 }
 return {read,handle};
}

function cardMarkup(card,app=false){
 const {title,year,room,minutes,version,price,poster,times}=card;
 const art=poster?`<img class="poster" alt="Cartel de ${esc(title)}" src="${esc(poster)}">`:'';
 const fallback=`<div class="art" aria-hidden="true" ${poster?'hidden':''}><i></i><b>${esc(title)}</b></div>`;
 return `<article>${art}${fallback}<div class="details">
   <div class="meta"><strong>${esc(room)}</strong> ${esc(version)}</div>
   <h3>${esc(title)}</h3><p class="facts">${[year,minutes?minutes+' min':'',card.rating,card.cycle].filter(Boolean).map(esc).join(' · ')}</p>
   <div class="times" aria-label="Horarios">${times.map(h=>`<time datetime="${esc(h)}">${esc(h)}</time>`).join('')}</div>
   <div class="price">${card.rate?esc(card.rate)+' · ':''}${price===0?'Entrada libre':esc(money(price))+' MXN'}</div>
   ${app?filmExtras(card):''}
  </div></article>`;
}
function filmExtras(card){
 const copy=[card.synopsis,card.awards].filter(Boolean).map(s=>'<p>'+esc(s)+'</p>').join('');
 const refs=[[card.trailer,'Ver tráiler'],[card.tmdb?'https://www.themoviedb.org/movie/'+card.tmdb:'','Ficha en TMDB']]
  .filter(([href])=>href).map(([href,label])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(href)+'">'+label+' ↗</a>').join('');
 return copy||refs?'<details class="film-more"><summary>Sobre la película</summary>'+copy+refs+'</details>':'';
}
export function pageBody(model,lobby,{logo='/cartelera/ccu.png',link,selector='',app}={}){
 if(app)logo=app.icon;
 const {profile:v,days,today,selected,cards,next}=model;
 const path=(app?'/aplicacion/':'/cartelera/')+encodeURIComponent(v.alias)+'/';
 const href=link??((date,mode)=>path+(mode?'lobby/':'')+(date===today?'':'?fecha='+date));
 const links=days.map((d,i)=>`<a href="${href(d,lobby)}" ${d===selected?'aria-current="date"':''}>${['Hoy','Mañana',weekday(d)][i]} <span>${esc(pretty(d))}</span></a>`).join('');
 const label=weekday(selected)+' '+pretty(selected)+' de '+selected.slice(0,4);
 const count=cards.reduce((n,c)=>n+c.times.length,0);
 const empty=`<div class="empty"><h3>Sin funciones este día</h3>${next?`<a href="${href(next,lobby)}">Próxima función · ${pretty(next)} de ${next.slice(0,4)} →</a>`:'<p>Consulta otra fecha para ver la programación.</p>'}</div>`;
 return `<div class="page${lobby?' lobby':''}" data-zone="${esc(v.zone)}">
  <header><div class="brand"><img ${v.logo?'src="'+esc(v.logo)+'"':logo?'src="'+logo+'"':''} alt="" width="44" height="44"><b>${app?'Expansión Cinematográfica BUAP':'Cinema CCU'}</b></div>
   ${app?app.install:`<div class="tools">${selector}<a id="mode" href="${href(selected,!lobby)}">${lobby?'Ver cartelera':'Pantalla de lobby'} →</a></div>`}</header>
  <main>${app?.cover||''}<section class="mast"><div><p class="kicker">${esc(v.club===v.name?'Expansión Cinematográfica BUAP':v.club)}</p>
   <h1>${esc(v.name)}</h1>${app?.presentation||''}${v.address?`<p class="address">${esc(v.address)}</p>`:''}
   ${!lobby&&v.contact?`<p class="address">${esc(v.contact)}</p>`:''}
   ${!lobby&&v.map?`<a href="${esc(v.map)}" target="_blank" rel="noopener noreferrer">Ver ubicación ↗</a>`:''}
   ${app?'<div class="tools"><a href="/red/?app=1">Toda la red →</a>'+app.links+'</div>'+app.visit:''}</div>
   <div class="clock"><time></time><small>Hora local · ${esc(v.zone==='America/Mexico_City'?'Ciudad de México':v.zone.split('/').pop().replaceAll('_',' '))}</small></div></section>
  <nav aria-label="Fecha de exhibición">${links}${link?'':`<form method="get"><label>Otra fecha<input aria-label="Otra fecha" type="date" name="fecha" value="${selected}" min="1900-01-01" max="2199-12-31" required></label><button>Ver</button></form>`}</nav>
  <div class="heading"><h2>${esc(label)}</h2><span>${count} ${count===1?'función':'funciones'}</span></div>
  <div class="cards">${cards.map(card=>cardMarkup(card,app)).join('')||empty}</div>
  ${lobby&&cards.length>1?`<div class="rotation" hidden><button id="prev" aria-label="Función anterior">←</button><span id="counter"></span><button id="next" aria-label="Función siguiente">→</button><button id="pause">Pausar</button></div>`:''}
  </main><footer><span>${link?'Demostración sin conexión · Fechas simuladas':'Ensayo local · Datos ficticios'}</span><span role="status"></span></footer></div>`;
}
function documentFor(model,lobby,version,licensed){
 return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(model.profile.name)} · ${lobby?'Lobby':'Cartelera'}</title>
  <link rel="stylesheet" href="/cartelera/estilo.css"><script src="/cartelera/pantalla.js" defer></script></head>
  <body data-version="${version}" ${licensed?'data-licensed':''}>${pageBody(model,lobby)}</body></html>`;
}
