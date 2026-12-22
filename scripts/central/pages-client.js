// No local credentials, storage, HTML injection or external services.
(()=>{
 const offline=Boolean(document.querySelector('template[data-page]'));
 let dispose=()=>{};
 function mount(){
  dispose();
  const page=document.querySelector('.page'),clock=page.querySelector('.clock time');
  const format=new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:page.dataset.zone});
  const tick=()=>{clock.textContent=format.format(new Date())};
  tick();
  const timer=setInterval(tick,10000);
  const items=page.querySelectorAll('article'),controls=page.querySelector('.rotation');
  let rotation;
  if(controls){
   const pause=page.querySelector('#pause');
   let i=0,stopped=matchMedia('(prefers-reduced-motion: reduce)').matches;
   function show(index){
    i=(index+items.length)%items.length;
    items.forEach((item,n)=>{item.hidden=n!==i});
    page.querySelector('#counter').textContent=(i+1)+' / '+items.length;
    pause.textContent=stopped?'Reanudar':'Pausar';
   }
   controls.hidden=false;
   page.querySelector('#prev').onclick=()=>show(i-1);
   page.querySelector('#next').onclick=()=>show(i+1);
   pause.onclick=()=>{stopped=!stopped;show(i)};
   show(0);
   rotation=setInterval(()=>{if(!document.hidden&&!stopped)show(i+1)},12000);
  }
  page.querySelectorAll('.poster').forEach(img=>{
   const fallback=()=>{img.hidden=true;img.nextElementSibling.hidden=false};
   img.onerror=fallback;
   if(img.complete&&!img.naturalWidth)fallback();
  });
  dispose=()=>{clearInterval(timer);clearInterval(rotation)};
 }
 if(offline){
  const pages=[...document.querySelectorAll('template[data-page]')];
  function navigate(event){
   const template=pages.find(t=>t.dataset.page===location.hash.slice(1))||pages[0];
   document.querySelector('#sample').replaceChildren(template.content.cloneNode(true));
   document.querySelector('.brand img').src=document.querySelector('#symbol').src;
   mount();
   const heading=document.querySelector('h1');
   document.title=heading.textContent+' · Cinema CCU';
   if(event){heading.tabIndex=-1;heading.focus({preventScroll:true})}
   window.scrollTo(0,0);
  }
  window.addEventListener('hashchange',navigate);
  navigate();return;
 }
 mount();
 let pending=false;
 const status=document.querySelector('[role=status]');
 const licensed=document.body.hasAttribute('data-licensed');
 function hideProgram(){
  if(!licensed)return;
  document.querySelector('.cards').hidden=true;
  const controls=document.querySelector('.rotation');
  if(controls)controls.hidden=true;
  document.querySelector('.heading').hidden=true;
  status.textContent='Verificando disponibilidad de la cartelera';
 }
 async function refresh(){
  if(document.hidden||pending)return;
  pending=true;
  const url=new URL(location.href);
  url.searchParams.set('version',document.body.dataset.version);
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  try{
   const result=await fetch(url,{cache:'no-store',signal:controller.signal,redirect:'error'});
   if(result.status===204){
    if(licensed&&document.querySelector('.cards').hidden)location.reload();
    status.textContent='';return;
   }
   if([401,403,404].includes(result.status)){
    dispose();
    const links=document.querySelector('.lab-return');
    document.body.textContent='Esta cartelera ya no está disponible.';
    if(links&&result.status===404)document.body.prepend(links);
    clearInterval(poll);return;
   }
   if(result.status!==200)throw Error();
   hideProgram();
   if(!licensed&&document.activeElement?.closest('form')){status.textContent='Actualización pendiente';return}
   location.reload();
  }catch{hideProgram();status.textContent=licensed?'Sin conexión · Cartelera pendiente de verificación':'Sin conexión · Última cartelera disponible'}
  finally{clearTimeout(timeout);pending=false}
 }
 const poll=setInterval(refresh,30000);
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('online',refresh);
 if(licensed)window.addEventListener('offline',hideProgram);
})();
