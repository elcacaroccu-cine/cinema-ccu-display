// Only restore internal GET views. Direct visits keep a server-rendered parent.
(()=>{
 const home=document.getElementById('lab-home'),back=document.getElementById('lab-back');
 if(!home||!back)return;
 const key='ccu.lab.transition',parent=back.getAttribute('href'),start=home.getAttribute('href');
 function view(value){
  if(typeof value!=='string'||!value)return null;
  let u;try{u=new URL(value,location.href)}catch{return null}
  if(u.origin!==location.origin||u.username||u.password||u.searchParams.has('csv')||u.searchParams.has('version'))return null;
  if(!/^\/(?:red\/|cartelera\/[a-z0-9-]+\/(?:lobby\/)?)?$/.test(u.pathname))return null;
  return u.pathname+u.search+u.hash;
 }
 function trail(){
  const saved=history.state?.labTrail;
  return Array.isArray(saved)?saved.slice(-20).map(view).filter(Boolean):[];
 }
 function remember(to,returning=false){
  const dest=view(to),from=view(location.href);
  if(!from||!dest||dest===from)return;
  const pages=trail();
  if(returning)pages.pop();else pages.push(from);
  try{sessionStorage.setItem(key,JSON.stringify({to:dest,pages:pages.slice(-20),home:view(home.href),at:Date.now()}))}catch{}
 }
 // Carry a single transition in this tab. Never store POST fields or credentials.
 function restore(){
  try{
   const pending=JSON.parse(sessionStorage.getItem(key)||'null'),current=view(location.href);
   sessionStorage.removeItem(key);
   if(pending&&(pending.to===current||(pending.to==='/red/'&&current==='/red/#dia=0'))&&Date.now()-pending.at<60000){
    history.replaceState({...history.state,labTrail:pending.pages,labStart:pending.home},'');
   }
  }catch{}
  update();
 }
 function update(){
  const previous=trail().pop(),context=view(history.state?.labStart);
  const network=location.pathname==='/red/',hash=new URLSearchParams(location.hash.slice(1));
  home.href=location.pathname!=='/'&&context?.startsWith('/?')?context:start;
  const fallback=network&&hash.get('dia')==='cultura'?'/red/#dia=0':parent;
  back.href=previous&&previous!==view(location.href)?previous:fallback;
 }
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');
  if(!a||a.target||a.hasAttribute('download')||e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
  if(a===back){
   const nav=window.navigation,entry=nav?.currentEntry;
   const prior=entry&&nav.entries()[entry.index-1],dest=view(back.href);
   if(!dest)return;
   const sameDocument=location.pathname==='/red/'&&dest.startsWith('/red/#');
   if(!sameDocument)remember(back.href,true);
   if(prior?.url&&view(prior.url)===dest){
    e.preventDefault();history.back();
   }else if(sameDocument&&trail().length){
    e.preventDefault();history.back();
   }
   return;
  }
  remember(a.href);
 });
 document.addEventListener('submit',e=>{
  const form=e.target;
  if(e.defaultPrevented||form.method!=='get')return;
  const u=new URL(form.action);
  u.search=new URLSearchParams(new FormData(form));
  remember(u.href);
 });
 window.addEventListener('ccu-return',update);
 window.addEventListener('pageshow',restore);
 window.addEventListener('popstate',update);
 restore();
})();
