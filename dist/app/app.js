import {monthName,monthlyAgenda} from './agenda.js';
import {conectarLecturas,enlaceLectura} from './guia.js';
import {currentBranding} from './branding.js';
import {mediaUrl,renderLinks} from './public-links.js';
import {esc,safeImage,dates,pretty,money,yt} from './util.js';
import {agendaCards,screeningsFor} from './screenings.js';
import {loadCatalog} from './catalog.js';
import {filmReference,filmAnchor} from './references.js';
const $=s=>document.querySelector(s);
let db,selected='all',snapshot,renderedDay,busy=false,registration;
const image=(src,cls='',alt='')=>'<img loading="lazy" class="'+cls+'" src="'+(safeImage(src)||'./placeholder.svg')+'" alt="'+esc(alt)+'">';
document.addEventListener('error',event=>{const img=event.target;if(img.tagName==='IMG'&&!img.src.endsWith('/placeholder.svg'))img.src='./placeholder.svg'},true);
const trailer=url=>{const video=yt(url);return video?'<p><a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v='+video.id+'">Ver avance en YouTube</a></p>':''};
const activeMovies=()=>db.movies.filter(m=>m.active!==false);
function availableDates(){const today=dates()[0];return [...new Set([today,...activeMovies().flatMap(m=>screeningsFor(m).map(s=>s.date)).filter(d=>d>=today)])].sort()}
const sourceLink=m=>{const ref=filmReference(m);return '<a class="referenceLink" target="_blank" rel="noopener noreferrer" href="'+esc(ref.url)+'">'+esc(ref.label)+'</a>'};
const datedSchedule=m=>m.schedule.map(show=>'<div class="showDate"><p>'+esc(pretty(show.date))+'</p><div class="times" aria-label="Horarios">'+show.times.map(t=>'<strong>'+esc(t)+'</strong>').join('')+'</div></div>').join('');
const schedule=m=>{
 if(!m.exhibition||m.schedule.length<4)return datedSchedule(m);
 const r=m.exhibition;
 return '<p class="premierePeriod">Cine estreno · Del '+esc(pretty(r.start))+' al '+esc(pretty(r.end))+'</p><div class="times" aria-label="Horarios del estreno">'+r.times.map(t=>'<strong>'+esc(t)+'</strong>').join('')+'</div><details><summary>Ver las '+m.schedule.length+' fechas disponibles</summary>'+datedSchedule(m)+'</details>';
};

function renderFeatured(){
 const cards=agendaCards(activeMovies(),availableDates());
 conectarLecturas(cards);
 const m=cards[0];
 const box=$('#featured');
 if(!m){
  const upcoming=db.upcoming.filter(x=>x.active!==false&&x.date>=dates()[0]).sort((a,b)=>a.date.localeCompare(b.date))[0];
  box.innerHTML=upcoming?'<div><p class="eyebrow">Próximamente · '+esc(pretty(upcoming.date))+'</p><h2>'+esc(upcoming.title)+'</h2></div><a href="#eventos">Ver agenda →</a>':'<div><p class="eyebrow">Cinema CCU</p><h2>Conoce nuestras salas</h2></div><a href="#visita">Prepara tu visita →</a>';
  return;
 }
 const first=m.schedule[0],clip=yt(m.trailer),src=safeImage(m.poster);
 const meta=[pretty(first.date),first.times.join(' / '),m.room,m.free?'Entrada libre':money(m.price)];
 const extra=[m.year,m.rating].filter(Boolean).join(' · ');
 box.innerHTML=(src?'<img src="'+src+'" alt="">':'')+
  '<div><p class="eyebrow">'+(first.date===dates()[0]?'Hoy en Cinema CCU':'En cartelera')+(extra?' · '+esc(extra):'')+'</p><h2>'+esc(m.title)+'</h2>'+
  '<p class="showInfo">'+esc(meta.join(' · '))+'</p>'+(m.synopsis?'<p class="featureSynopsis">'+esc(m.synopsis)+'</p>':'')+'</div>'+
  '<div class="spotLinks"><a data-feature-film="'+esc(filmAnchor(m))+'" href="#'+esc(filmAnchor(m))+'">Ver funciones →</a>'+
  (clip?'<a href="https://www.youtube.com/watch?v='+clip.id+'" target="_blank" rel="noopener noreferrer">Ver avance ↗</a>':'')+'</div>';
}
function renderFilms(){
 const calendar=availableDates(),today=dates()[0],tomorrow=dates()[1];
 if(selected!=='all'&&!calendar.includes(selected))selected='all';
 $('#days').innerHTML=[['all','Próximas funciones'],...calendar.map(d=>[d,d===today?'Hoy':d===tomorrow?'Mañana':pretty(d)])].map(([key,label])=>'<button type="button" data-date="'+esc(key)+'" aria-pressed="'+(key===selected)+'">'+esc(label)+'</button>').join('');
 const term=$('#search').value.trim().toLocaleLowerCase('es');
 const cards=agendaCards(activeMovies(),selected==='all'?calendar:[selected]).filter(m=>m.title.toLocaleLowerCase('es').includes(term));
 $('#films').innerHTML=cards.length?cards.map(m=>'<article class="film" id="'+esc(filmAnchor(m))+'"><div class="filmTop"><div class="posterFrame">'+image(m.poster,'poster','Cartel de '+m.title)+'</div><div><p class="eyebrow">'+esc(m.exhibition?'Cine estreno':m.schedule.length>1?'En programación':pretty(m.date))+'</p><h3>'+esc(m.title)+'</h3><p class="filmMeta">'+esc([m.year,m.rating].filter(Boolean).join(' · '))+'</p><p class="room">'+esc(m.room)+'</p>'+schedule(m)+'<p class="price">'+(m.free?'ENTRADA LIBRE':esc(money(m.price)))+'</p></div></div><details><summary>Sinopsis y detalles</summary><p>'+esc(m.synopsis||'Sinopsis no disponible.')+'</p>'+(m.awards?'<p class="detailLabel">Premios y festivales</p><p class="awards">'+esc(m.awards)+'</p>':'')+trailer(m.trailer)+'</details>'+enlaceLectura(m)+sourceLink(m)+'</article>').join(''):'<p class="empty">'+(term?'No encontramos películas con ese título.':'No hay funciones publicadas para esta fecha. Consulta Próximas funciones.')+'</p>';
}
let chosenMonth;
function renderMonth(){
 const {months,month,entries,shows,activities}=monthlyAgenda(db,dates()[0],chosenMonth);
 const select=$('#monthSelect');
 if(chosenMonth && chosenMonth!==month)chosenMonth=undefined;
 select.replaceChildren(...months.map(m=>new Option(monthName(m),m)));
 select.value=month;
 select.disabled=months.length<2;
 const counts=[shows===1?'1 función':shows+' funciones',activities===1?'1 actividad':activities+' actividades'];
 $('#monthSummary').textContent=monthName(month)+' · '+counts.join(' · ');
 $('#events').innerHTML=entries.map(e=>{
  const film=e.kind==='movie';
  const info=film?'<p class="room">'+esc(e.room)+' · '+esc(e.admission)+'</p>'+datedSchedule(e):'';
  const label=film?(e.exhibition?'Cine estreno':'Película'):(e.label||'Actividad')+' · '+pretty(e.date);
  return '<article class="event"><div class="eventVisual">'+image(e.poster,'','Cartel de '+e.title)+'</div>'+
   '<div><p class="eyebrow">'+esc(label)+'</p><h3>'+esc(e.title)+'</h3>'+info+
   trailer(e.trailer)+(e.tmdb?sourceLink(e):'')+enlaceLectura(e)+'</div></article>';
 }).join('')||'<p class="empty">Aún no hay funciones ni actividades publicadas para este mes.</p>';
}
$('#monthSelect').addEventListener('change',event=>{
 chosenMonth=event.target.value;
 renderMonth();
});
function renderExtras(){
 const p=db.presentation||{};
 const {socials,sponsors}=currentBranding(db.branding);
 renderLinks($('#networks'),socials);
 renderLinks($('#partners'),sponsors.filter(row=>['app','both'].includes(row.placement)));
 $('#banner').hidden=p.bannerEnabled===false||!p.bannerImage;
 $('#banner').innerHTML=$('#banner').hidden?'':image(p.bannerImage,'',p.bannerAlt||'Información del ciclo');
 renderMonth();
 let html='';
 const event=db.specialEvent;
 if(event?.active){let media='';if(event.source==='youtube'&&/^[\w-]{11}$/.test(event.youtubeId||''))media=trailer('https://youtu.be/'+event.youtubeId);else if(event.key){const src='https://cinema-ccu-display.diosdelcine.chatgpt.site/api/event-media/'+encodeURIComponent(event.key);media=event.type?.startsWith('video/')?'<video controls playsinline preload="none" src="'+src+'"></video>':image(src,'',event.title||'Evento especial')};html='<article class="event special"><p class="eyebrow">Evento especial vigente · Sin fecha publicada</p><h3>'+esc(event.title||'En Cinema CCU')+'</h3>'+media+'<p>El contenido multimedia requiere conexión.</p></article>'}
 $('#specialEvent').innerHTML=html;
 $('#candy').innerHTML=db.candy.filter(x=>x.active!==false).map(c=>'<article class="product"><div class="productVisual">'+image(mediaUrl(c.poster),'',c.title)+'</div><h3>'+esc(c.title)+'</h3><strong>'+esc(money(c.price))+'</strong><p>'+esc(c.description)+'</p></article>').join('')||'<p class="empty">Sin productos publicados.</p>';
 let href='';try{const url=new URL(p.qrUrl);if(url.protocol==='https:')href=url.href}catch{}
 $('#social').hidden=p.qrEnabled===false||!href;
 $('#social').innerHTML=$('#social').hidden?'':'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+(p.qrImage?image(p.qrImage,'','Código QR'):'')+'<span>'+esc(p.qrLabel||'Consulta más información')+'</span></a>';
}
function started(){
 document.documentElement.setAttribute('data-app-ready','true');
 document.dispatchEvent(new Event('ccu-ready'));
}
function showCatalog(result,preview=false){
 const today=dates()[0];
 db=result.data;
 if(db!==snapshot?.data||today!==renderedDay){
  renderFeatured();renderFilms();renderExtras();renderedDay=today;
 }
 snapshot=result;
 document.body.classList.toggle('offline',result.offline);
 const stamp=new Intl.DateTimeFormat('es-MX',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'America/Mexico_City'}).format(result.offline?result.savedAt:result.checkedAt);
 const message=result.offline?
  (preview?'Comprobando horarios en línea':'Sin conexión con la cartelera')+' · Copia del '+stamp+' (Puebla). Los horarios pueden haber cambiado.':
  'Actualizada: '+stamp+' · Puebla'+(result.saved?'':' · No se pudo guardar la copia sin conexión.');
 if($('#status').textContent!==message)$('#status').textContent=message;
 started();
}
let retryOnReturn=false;
async function refresh(){
 if(busy)return;
 busy=true;$('#refresh').disabled=true;
 try{
  const result=await loadCatalog({previous:snapshot,onPreview:copy=>showCatalog(copy,true)});
  showCatalog(result);
 }catch{
  document.body.classList.add('offline');
  $('#status').textContent='No se pudo actualizar. '+(snapshot?'Los datos visibles pueden haber cambiado.':'Conéctate a internet y pulsa Actualizar para descargar la cartelera.');
  if(!snapshot){
   $('#films').innerHTML='<p class="empty">La cartelera aún no está disponible en este dispositivo.</p>';
   $('#events').innerHTML='';$('#candy').innerHTML='';
  }
  started();
 }finally{
  busy=false;$('#refresh').disabled=false;
  if(retryOnReturn&&!document.hidden){
   retryOnReturn=false;
   if(!snapshot||snapshot.offline)refresh();
  }
 }
}
$('#featured').addEventListener('click',event=>{const link=event.target.closest('[data-feature-film]');if(link&&db){selected='all';$('#search').value='';renderFilms()}});
const navLinks=[...document.querySelectorAll('.sections a')];
function activeSection(id){for(const link of navLinks){if(link.hash==='#'+id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')}}
for(const link of navLinks)link.addEventListener('click',()=>activeSection(link.hash.slice(1)));
// Section highlighting is optional. It must never block the catalog.
try{
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting)activeSection(entry.target.id);
  },{rootMargin:'-12% 0px -65% 0px'});
  for(const link of navLinks){const section=$(link.hash);if(section)observer.observe(section)}
 }
}catch{/* Anchor navigation still works. */}
$('#days').addEventListener('click',event=>{const button=event.target.closest('[data-date]');if(button){selected=button.dataset.date;renderFilms();$('#days [aria-pressed=true]')?.focus({preventScroll:true})}});
$('#search').addEventListener('input',()=>{if(db)renderFilms()});$('#refresh').addEventListener('click',refresh);
function resume(){
 if(document.hidden)return;
 if(busy)retryOnReturn=true;else refresh();
}
addEventListener('online',resume);addEventListener('offline',refresh);
addEventListener('pageshow',event=>{if(event.persisted)resume()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)return;
 resume();
 try{registration?.update().catch(()=>{})}catch{/* Updates are optional. */}
});
setInterval(()=>{if(!document.hidden)refresh()},30000);
refresh();
try{if('serviceWorker' in navigator){
 const hadController=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(reg=>{
  registration=reg;const notify=()=>{if(reg.waiting&&navigator.serviceWorker.controller)$('#updateNotice').hidden=false};notify();
  reg.addEventListener('updatefound',()=>{reg.installing?.addEventListener('statechange',notify)});
 }).catch(()=>{});
 let reloading=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloading||!hadController)return;reloading=true;location.reload()});
 $('#update').addEventListener('click',()=>registration?.waiting?.postMessage({type:'ACTIVATE'}));
}}catch{}

