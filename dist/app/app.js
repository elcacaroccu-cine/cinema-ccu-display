import {esc,safeImage,dates,pretty,money,yt} from './util.js';
import {agendaCards,screeningsFor} from './screenings.js';
import {loadCatalog} from './catalog.js';
const $=s=>document.querySelector(s);
let db,selected='all',signature='',busy=false,installPrompt,registration;
const image=(src,cls='',alt='')=>'<img loading="lazy" class="'+cls+'" src="'+(safeImage(src)||'./placeholder.svg')+'" alt="'+esc(alt)+'">';
document.addEventListener('error',event=>{const img=event.target;if(img.tagName==='IMG'&&!img.src.endsWith('/placeholder.svg'))img.src='./placeholder.svg'},true);
const trailer=url=>{const video=yt(url);return video?'<p><a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v='+video.id+'">Ver avance en YouTube</a></p>':''};
function availableDates(){const today=dates()[0];return [...new Set([today,...db.movies.flatMap(m=>screeningsFor(m).map(s=>s.date)).filter(d=>d>=today)])].sort()}
function renderFilms(){
 const calendar=availableDates(),today=dates()[0],tomorrow=dates()[1];
 if(selected!=='all'&&!calendar.includes(selected))selected='all';
 $('#days').innerHTML=[['all','Próximas funciones'],...calendar.map(d=>[d,d===today?'Hoy':d===tomorrow?'Mañana':pretty(d)])].map(([key,label])=>'<button type="button" data-date="'+esc(key)+'" aria-pressed="'+(key===selected)+'">'+esc(label)+'</button>').join('');
 const term=$('#search').value.trim().toLocaleLowerCase('es');
 const cards=agendaCards(db.movies,selected==='all'?calendar:[selected]).filter(m=>m.title.toLocaleLowerCase('es').includes(term));
 $('#films').innerHTML=cards.length?cards.map(m=>'<article class="film"><div class="filmTop">'+image(m.poster,'poster','Cartel de '+m.title)+'<div><p class="eyebrow">'+esc(m.schedule.length>1?'Próximas funciones':pretty(m.date))+'</p><h3>'+esc(m.title)+'</h3><p class="filmMeta">'+esc([m.year,m.rating].filter(Boolean).join(' · '))+'</p><p class="room">'+esc(m.room)+'</p>'+m.schedule.map(show=>'<div class="showDate">'+(m.schedule.length>1?'<p>'+esc(pretty(show.date))+'</p>':'')+'<div class="times" aria-label="Horarios">'+show.times.map(t=>'<strong>'+esc(t)+'</strong>').join('')+'</div></div>').join('')+'<p class="price">'+(m.free?'ENTRADA LIBRE':esc(money(m.price)))+'</p></div></div><details><summary>Sinopsis y detalles</summary><p>'+esc(m.synopsis||'Sinopsis no disponible.')+'</p>'+(m.awards?'<p class="awards">'+esc(m.awards)+'</p>':'')+trailer(m.trailer)+'</details></article>').join(''):'<p class="empty">'+(term?'No encontramos películas con ese título.':'No hay funciones publicadas para esta fecha. Consulta Próximas funciones.')+'</p>';
}
function renderExtras(){
 const p=db.presentation||{};
 $('#banner').hidden=p.bannerEnabled===false||!p.bannerImage;
 $('#banner').innerHTML=$('#banner').hidden?'':image(p.bannerImage,'',p.bannerAlt||'Información del ciclo');
 const events=db.upcoming.filter(x=>x.active!==false&&x.date>=dates()[0]).sort((a,b)=>a.date.localeCompare(b.date));
 let html=events.map(e=>'<article class="event">'+image(e.poster,'','Cartel de '+e.title)+'<p class="eyebrow">'+esc(e.label||'Próximamente')+' · '+esc(pretty(e.date))+'</p><h3>'+esc(e.title)+'</h3>'+trailer(e.trailer)+'</article>').join('');
 const event=db.specialEvent;
 if(event?.active){let media='';if(event.source==='youtube'&&/^[\w-]{11}$/.test(event.youtubeId||''))media=trailer('https://youtu.be/'+event.youtubeId);else if(event.key){const src='https://cinema-ccu-display.diosdelcine.chatgpt.site/api/event-media/'+encodeURIComponent(event.key);media=event.type?.startsWith('video/')?'<video controls playsinline preload="none" src="'+src+'"></video>':image(src,'',event.title||'Evento especial')};html='<article class="event"><p class="eyebrow">Evento especial</p><h3>'+esc(event.title||'En Cinema CCU')+'</h3>'+media+'<p>El contenido multimedia requiere conexión.</p></article>'+html}
 $('#events').innerHTML=html||'<p class="empty">Aquí aparecerán los próximos eventos publicados.</p>';
 $('#candy').innerHTML=db.candy.filter(x=>x.active!==false).map(c=>'<article class="product">'+image(c.poster,'',c.title)+'<h3>'+esc(c.title)+'</h3><strong>'+esc(money(c.price))+'</strong><p>'+esc(c.description)+'</p></article>').join('')||'<p class="empty">Sin productos publicados.</p>';
 let href='';try{const url=new URL(p.qrUrl);if(url.protocol==='https:')href=url.href}catch{}
 $('#social').hidden=p.qrEnabled===false||!href;
 $('#social').innerHTML=$('#social').hidden?'':'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+(p.qrImage?image(p.qrImage,'','Código QR'):'')+'<span>'+esc(p.qrLabel||'Consulta más información')+'</span></a>';
}
async function refresh(){
 if(busy)return;busy=true;$('#refresh').disabled=true;
 try{const result=await loadCatalog();db=result.data;const next=JSON.stringify(db)+dates()[0];if(next!==signature){renderFilms();renderExtras();signature=next}
  document.documentElement.setAttribute('data-app-ready','true');document.dispatchEvent(new Event('ccu-ready'));
  document.body.classList.toggle('offline',result.offline);
  const stamp=new Intl.DateTimeFormat('es-MX',{dateStyle:'short',timeStyle:'short',timeZone:'America/Mexico_City'}).format(result.savedAt);
  $('#status').textContent=result.offline?'Sin conexión con la cartelera · Copia del '+stamp+' (Puebla). Los horarios pueden haber cambiado.':'Actualizada: '+stamp+' · Puebla'+(result.saved?'':' · No se pudo guardar la copia sin conexión.');
 }catch{document.body.classList.add('offline');$('#status').textContent='No se pudo actualizar. '+(db?'Los datos visibles pueden haber cambiado.':'Conéctate a internet y pulsa Actualizar para descargar la cartelera.');if(!db){$('#films').innerHTML='<p class="empty">La cartelera aún no está disponible en este dispositivo.</p>';$('#events').innerHTML='';$('#candy').innerHTML=''}}finally{busy=false;$('#refresh').disabled=false}
}
$('#days').addEventListener('click',event=>{const button=event.target.closest('[data-date]');if(button){selected=button.dataset.date;renderFilms()}});
$('#search').addEventListener('input',()=>{if(db)renderFilms()});$('#refresh').addEventListener('click',refresh);
addEventListener('online',refresh);addEventListener('offline',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh();registration?.update().catch(()=>{})}});
setInterval(()=>{if(!document.hidden)refresh()},30000);
function installed(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
$('#install').hidden=installed();
addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;$('#install').hidden=false});
addEventListener('appinstalled',()=>{installPrompt=null;$('#install').hidden=true});
$('#install').addEventListener('click',async()=>{if(installPrompt){const prompt=installPrompt;installPrompt=null;await prompt.prompt();await prompt.userChoice}else {const help=$('#installHelp');if(typeof help.showModal==='function')help.showModal();else help.setAttribute('open','')}});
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

