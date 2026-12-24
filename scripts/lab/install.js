(()=>{
 const box=document.querySelector('.install');
 if(!box)return;
 const button=box.querySelector('button');
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)box.hidden=true;
 let offer;
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();offer=event;button.hidden=false;
 });
 button.onclick=async()=>{
  if(!offer)return;
  const request=offer;offer=null;button.hidden=true;
  await request.prompt();
 };
 window.addEventListener('appinstalled',()=>{box.hidden=true});
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
})();
