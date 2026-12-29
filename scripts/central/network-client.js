// The same controls render the authenticated rehearsal and the finite offline sample.
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const results=$('results'),count=$('count'),retry=$('retry'),site=$('site'),query=$('query'),free=$('free'),date=$('date');
 const sample=$('sample')&&JSON.parse($('sample').textContent);
 const days=[...document.querySelectorAll('[data-day]')];
 const pretty=d=>new Intl.DateTimeFormat('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
 const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const element=(tag,text,cls)=>{
  const node=document.createElement(tag);
  if(text!==undefined)node.textContent=text;
  if(cls)node.className=cls;
  return node;
 };
 let model,when='0',alias='',pending,clocks=[];
 function tick(){
  for(const [node,format] of clocks)node.textContent=format.format(sample?new Date(sample.instant):new Date());
 }
 function external(parent,label,url){
  if(!url||!/^https:\/\//i.test(url))return;
  const link=element('a',label+' ↗');
  link.href=url;link.target='_blank';link.rel='noopener noreferrer';
  const line=element('p');line.append(link);parent.append(line);
 }
 function card(film){
  const article=element('article'),body=element('div'),times=element('div',undefined,'times');
  const meta=[film.year,film.minutes?film.minutes+' min':'',film.version,film.rating,film.cycle,film.rate].filter(Boolean);
  body.append(element('h4',film.title),element('p',meta.join(' · ')));
  if(film.synopsis||film.awards||film.trailer||film.tmdb||film.poster||film.cycleDescription||film.cycleImage){
   const info=element('details');
   info.append(element('summary','Ficha de la película'));
   for(const value of [film.synopsis,film.awards,film.cycleDescription])if(value)info.append(element('p',value));
   external(info,'Ver póster',film.poster);
   external(info,'Ver tráiler',film.trailer);
   external(info,'Imagen del ciclo',film.cycleImage);
   if(film.tmdb)external(info,'Consultar en TMDB','https://www.themoviedb.org/movie/'+film.tmdb);
   body.append(info);
  }
  for(const t of film.times){
   const time=element('time',t);
   time.dateTime=t;
   times.append(time);
  }
  const price=film.price?new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:film.price%1?2:0}).format(film.price)+' MXN':'Entrada libre';
  article.append(body,element('strong',film.room),times,element('b',price,film.price?'price':'price gratis'));
  return article;
 }
 const format=$('format'),destination=$('destination'),search=$('search'),toggle=$('switch');
 const agendaFooter=$('foot').textContent;
 let lastDay='0';
 function read(){
  const term=fold(search.value),fragment=document.createDocumentFragment();
  const items=model.readings.filter(t=>(!alias||t.sites.includes(alias))&&(!format.value||format.value===t.kind)&&
   fold([t.title,t.author,t.tags,t.credits,t.film,t.cycle,t.body].join(' ')).includes(term));
  for(const t of items){
   const box=element('details',undefined,'story'),summary=element('summary');
   const byline=element('div'),copy=element('div',undefined,'copy');
   const names=model.sites.filter(s=>t.sites.includes(s.alias)).map(s=>s.name).join(' · ');
   byline.append(element('p',t.kind,'eyebrow'),element('h3',t.title),element('span',t.author));
   summary.append(byline,element('span','Leer','expand'));
   const related=[t.cycle,t.film&&[t.film,t.year].filter(Boolean).join(' · ')].filter(Boolean);
   if(related.length)copy.append(element('b',related.join(' / ')));
   const event=[t.date&&pretty(t.date),t.hour,t.place].filter(Boolean);
   if(event.length)copy.append(element('p',event.join(' · ')));
   external(copy,'Registro de la actividad',t.signup);
   for(const paragraph of t.body.split(/\n{2,}/))copy.append(element('p',paragraph));
   for(const [label,value] of [['Créditos',t.credits],['Fuentes',t.sources],['Temas',t.tags],['En',names]]){
    if(value){
     const meta=element('div');
     meta.append(element('strong',label+' '),document.createTextNode(value));
     copy.append(meta);
    }
   }
   if(t.film){
    const button=element('button','Buscar en cartelera');
    button.onclick=()=>{
     query.value=t.film;free.checked=false;
     if(!alias&&t.sites.length===1)alias=t.sites[0];
     selectDay(lastDay);query.focus();
    };
    copy.append(button);
   }
   box.append(summary,copy);
   summary.lastChild.setAttribute('aria-hidden','true');
   box.ontoggle=()=>{summary.lastChild.textContent=box.open?'Cerrar':'Leer'};
   fragment.append(box);
  }
  count.textContent=items.length?items.length+(items.length===1?' lectura':' lecturas'):
   model.readings.length?'Sin coincidencias. Prueba con otros filtros.':'No hay lecturas vigentes.';
  results.replaceChildren(fragment);
 }
 function render(){
  if(!model)return;
  if(when==='cultura')return read();
  const filter=fold(query.value),fragment=document.createDocumentFragment();
  clocks=[];
  let total=0,venues=0;
  for(const v of model.sites){
   if(alias&&alias!==v.alias)continue;
   const cards=v.cards.filter(f=>(!free.checked||f.price===0)&&fold(f.title).includes(filter));
   if(!cards.length&&(free.checked||filter))continue;
   const block=element('section',undefined,'venue'),head=element('div',undefined,'head');
   const info=element('div'),local=element('div',undefined,'local'),clock=element('time');
   if(!sample&&v.brand){
    head.dataset.tone=v.brand.tone;
    if(v.brand.icon||v.logo){
     const mark=element('img',undefined,'site-mark');
     mark.alt='';mark.width=52;mark.height=52;mark.loading='lazy';
     mark.addEventListener('error',()=>{mark.hidden=true},{once:true});
     mark.src=v.logo||v.brand.icon;info.append(mark);
    }
   }
   if(v.name!==v.club)info.append(element('p',v.club,'eyebrow'));
   info.append(element('h3',v.name));
   if(v.brand?.intro)info.append(element('p',v.brand.intro,'venue-intro'));
   if(!sample&&new URLSearchParams(location.search).get('app')==='1'&&/^[a-z0-9-]+$/.test(v.alias)){
    const link=element('a','Aplicación de la sede ↗');link.className='venue-link';link.href='/aplicacion/'+v.alias+'/';info.append(link);
   }
   if(v.address)info.append(element('p',v.address));
   if(v.contact)info.append(element('p',v.contact));
   external(info,'Ver ubicación',v.map);
   const city=v.zone==='America/Mexico_City'?'Ciudad de México':v.zone.split('/').pop().replaceAll('_',' ');
   local.append(element('b',pretty(v.date)),element('span','Hora local · '+city+' '),clock);
   clocks.push([clock,new Intl.DateTimeFormat('es-MX',{timeZone:v.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})]);
   head.append(info,local);
   block.append(head);
   if(!cards.length){
    const empty=element('div','Sin funciones este día.','empty');
    if(v.next&&!sample){
     const button=element('button','Próxima función · '+pretty(v.next));
     button.onclick=()=>{alias=v.alias;site.value=alias;selectDay(v.next)};
     empty.append(button);
    }
    block.append(empty);
   }
   for(const f of cards){block.append(card(f));total+=f.times.length}
   if(cards.length)venues++;
   fragment.append(block);
  }
  count.textContent=total?total+(total===1?' función en ':' funciones en ')+venues+(venues===1?' sede':' sedes'):
   !model.sites.length?'Sin sedes disponibles':alias&&!model.sites.some(v=>v.alias===alias)?'La sede no está disponible. Elige otra sede.':
   free.checked||filter?'Sin coincidencias. Prueba con otros filtros.':'Sin funciones para esta fecha';
  results.replaceChildren(fragment);
  tick();
 }
 function display(data){
  model=data;
  const options=[new Option('Todas las sedes',''),...data.sites.map(v=>new Option(v.name,v.alias))];
  if(alias&&!data.sites.some(v=>v.alias===alias))options.push(new Option('Sede no disponible',alias));
  const select=when==='cultura'?destination:site;
  select.replaceChildren(...options);
  select.value=alias;
  if(when==='cultura'){
   const kind=format.value;
   const types=[...new Set(data.readings.map(t=>t.kind))].sort();
   format.replaceChildren(new Option('Todos los formatos',''),...types.map(v=>new Option(v,v)));
   if(types.includes(kind))format.value=kind;
  }
  retry.hidden=true;
  render();
 }
 function clear(message){
  pending?.abort();
  pending=null;model=null;clocks=[];
  results.replaceChildren();count.textContent=message;
 }
 function unavailable(){
  clear('Comprueba la conexión para consultar la red.');
  retry.hidden=false;
 }
 async function load(replace=false){
  if(replace){clear(when==='cultura'?'Consultando lecturas…':'Consultando funciones…');retry.hidden=true}
  if(sample){display(when==='cultura'?sample.culture:sample.days[Number(when)]);return}
  if(document.hidden||pending)return;
  const request=pending=new AbortController();
  const timeout=setTimeout(()=>request.abort(),12000);
  const url=new URL(when==='cultura'?'cultura.json':'agenda.json',location.href);
  if(when!=='cultura')url.searchParams.set('dia',when);
  if(model)url.searchParams.set('version',model.version);
  try{
   const res=await fetch(url,{cache:'no-store',redirect:'error',signal:request.signal});
   if(pending!==request)return;
   if(res.status===204&&model)return;
   if(res.status!==200)throw Error();
   const data=await res.json();
   if(pending!==request)return;
   if(data.when!==when)throw Error();
   display(data);
  }catch{if(pending===request)unavailable()}
  finally{clearTimeout(timeout);if(pending===request)pending=null}
 }
 function bookmark(record=true){
  if(sample)return;
  const hash=new URLSearchParams({dia:when});
  if(alias)hash.set('sede',alias);
  const target='#'+hash;
  if(document.getElementById('lab-back')&&record&&location.hash!==target){
   const labFrom=location.pathname+location.search+location.hash;
   const labTrail=[...(history.state?.labTrail||[]),labFrom].slice(-20);
   history.pushState({...history.state,labTrail},'',target);
   window.dispatchEvent(new Event('ccu-return'));
  }else history.replaceState(history.state,'',target);
 }
 function selectDay(value,record=true){
  when=value;
  const culture=when==='cultura';
  if(!culture)lastDay=when;
  $('schedule').hidden=culture;
  $('editorial').hidden=!culture;
  document.body.classList.toggle('culture',culture);
  toggle.textContent=culture?'← Cartelera':'Cultura cinematográfica →';
  $('foot').textContent=culture?'Cinema CCU · Formación de públicos':agendaFooter;
  document.querySelector('h1').firstChild.textContent=culture?'Cultura cinematográfica':'Red de cineclubes';
  document.title=document.querySelector('h1').firstChild.textContent+' · Cinema CCU';
  if(date)date.value=when.length===10?when:'';
  for(const b of days)b.setAttribute('aria-pressed',String(b.dataset.day===when));
  bookmark(record);
  load(true);
 }
 function open(){
  const hash=new URLSearchParams(location.hash.slice(1));
  const day=hash.get('dia')||'0',key=hash.get('sede')||'';
  alias=/^[a-z0-9-]{1,50}$/.test(key)?key:'';
  if((!sample&&day==='cultura')||sample?.culture)return selectDay('cultura',false);
  selectDay(/^[012]$/.test(day)||(!sample&&/^(19|20|21)\d\d-\d\d-\d\d$/.test(day))?day:'0',false);
 }
 toggle.onclick=()=>{selectDay(when==='cultura'?lastDay:'cultura');(when==='cultura'?search:query).focus()};
 destination.onchange=()=>{alias=destination.value;bookmark();render()};
 search.oninput=format.onchange=render;
 $('reset').onclick=()=>{alias=destination.value=search.value=format.value='';bookmark();render()};
 site.onchange=()=>{alias=site.value;bookmark();render()};
 query.oninput=free.onchange=render;
 for(const b of days)b.onclick=()=>selectDay(b.dataset.day);
 if(date)date.onchange=()=>{if(date.reportValidity())selectDay(date.value||'0')};
 $('clear').onclick=()=>{query.value='';free.checked=false;alias=site.value='';selectDay('0')};
 retry.onclick=()=>load(true);
 if(!sample){
  setInterval(()=>load(),30000);
  setInterval(tick,10000);
  window.addEventListener('offline',unavailable);
  window.addEventListener('online',()=>load(true));
  window.addEventListener('hashchange',open);
  window.addEventListener('pagehide',()=>clear('Actualizando cartelera…'));
  window.addEventListener('pageshow',e=>{if(e.persisted)load(true)});
  document.addEventListener('visibilitychange',()=>document.hidden?clear('Actualizando cartelera…'):load());
 }
 open();
})();
