(()=>{
 const byId=id=>document.getElementById(id);
 const back=byId('backSection'),trail=[];
 // Only follow positions visited inside this document, including a manually scrolled list.
 document.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]');
  if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  if(!byId(link.hash.slice(1)))return;
  trail.push({hash:location.hash,y:window.scrollY,link});
  if(trail.length>30)trail.shift();
 });
 function moveToHash(){
  const target=byId(location.hash.slice(1)||'inicio');
  if(!target)return;
  target.setAttribute('tabindex','-1');
  target.focus({preventScroll:true});
 }
 addEventListener('hashchange',()=>{
  moveToHash();
 });
 back.hidden=false;
 back.addEventListener('click',()=>{
  const prior=trail.pop();
  const url=new URL(location.href);
  url.hash=prior?.hash||'';
  history.replaceState(history.state,'',url);
  if(prior?.link.isConnected)prior.link.focus({preventScroll:true});
  else moveToHash();
  window.scrollTo(0,prior?.y||0);
 });
 const question=byId('question'),next=byId('nextQuestion');
 const prompts=[question.textContent,
  'Cierra los ojos durante unos segundos. ¿Qué lugar construye el sonido y qué cambia cuando vuelves a mirar?',
  '¿En qué momento sentiste la presencia de alguien que todavía no aparecía en el encuadre?',
  'Al salir de la sala, elige una imagen y pregúntale a otra persona cuál recuerda. ¿En qué se parecen las dos películas que acaban de ver?'];
 let current=0;
 next.hidden=false;
 next.addEventListener('click',()=>{current=(current+1)%prompts.length;question.textContent=prompts[current]});
 const link=byId('publicLink'),send=byId('sendApp'),copy=byId('copyApp'),status=byId('shareStatus');
 if(navigator.share){
  send.hidden=false;
  send.addEventListener('click',async()=>{
   status.textContent='';
   try{await navigator.share({title:'Cinema CCU · Cartelera',url:link.href})}
   catch(error){if(error.name!=='AbortError')status.textContent='Comparte el enlace que aparece debajo de los botones.'}
  });
 }
 copy.hidden=false;
 copy.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(link.href);status.textContent='Enlace copiado.'}
  catch{
   const range=document.createRange();range.selectNodeContents(link);
   const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
   status.textContent='Selecciona Copiar en el menú del enlace o usa Ctrl+C.';
  }
 });
})();
