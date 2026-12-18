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
 function card(film){
  const article=element('article'),body=element('div'),times=element('div',undefined,'times');
  const meta=[film.year,film.minutes?film.minutes+' min':'',film.version].filter(Boolean);
  body.append(element('h4',film.title),element('p',meta.join(' · ')));
  for(const t of film.times){
   const time=element('time',t);
   time.dateTime=t;
   times.append(time);
  }
  const price=film.price?new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:film.price%1?2:0}).format(film.price)+' MXN':'Entrada libre';
  article.append(body,element('strong',film.room),times,element('b',price,film.price?'price':'price gratis'));
  return article;
 }
 function render(){
  if(!model)return;
  const filter=fold(query.value),fragment=document.createDocumentFragment();
  clocks=[];
  let total=0,venues=0;
  for(const v of model.sites){
   if(alias&&alias!==v.alias)continue;
   const cards=v.cards.filter(f=>(!free.checked||f.price===0)&&fold(f.title).includes(filter));
   if(!cards.length&&(free.checked||filter))continue;
   const block=element('section',undefined,'venue'),head=element('div',undefined,'head');
   const info=element('div'),local=element('div',undefined,'local'),clock=element('time');
   if(v.name!==v.club)info.append(element('p',v.club,'eyebrow'));
   info.append(element('h3',v.name));
   if(v.address)info.append(element('p',v.address));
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
  site.replaceChildren(...options);
  site.value=alias;
  retry.hidden=true;
  render();
 }
 function clear(message){
  pending?.abort();
  pending=null;model=null;clocks=[];
  results.replaceChildren();count.textContent=message;
 }
 function unavailable(){
  clear('No se pudo verificar la cartelera. Comprueba la conexión.');
  retry.hidden=false;
 }
 async function load(replace=false){
  if(replace){clear('Consultando funciones…');retry.hidden=true}
  if(sample){display(sample.days[Number(when)]);return}
  if(document.hidden||pending)return;
  const request=pending=new AbortController();
  const timeout=setTimeout(()=>request.abort(),12000);
  const url=new URL('agenda.json',location.href);
  url.searchParams.set('dia',when);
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
 function bookmark(){
  if(sample)return;
  const hash=new URLSearchParams({dia:when});
  if(alias)hash.set('sede',alias);
  history.replaceState(null,'','#'+hash);
 }
 function selectDay(value){
  when=value;
  if(date)date.value=when.length===10?when:'';
  for(const b of days)b.setAttribute('aria-pressed',String(b.dataset.day===when));
  bookmark();
  load(true);
 }
 function open(){
  const hash=new URLSearchParams(location.hash.slice(1));
  const day=hash.get('dia')||'0',key=hash.get('sede')||'';
  alias=/^[a-z0-9-]{1,50}$/.test(key)?key:'';
  selectDay(/^[012]$/.test(day)||(!sample&&/^(19|20|21)\d\d-\d\d-\d\d$/.test(day))?day:'0');
 }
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
