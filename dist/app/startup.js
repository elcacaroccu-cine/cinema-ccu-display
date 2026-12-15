// Independent of modules, service workers and storage. Keep public help usable.
(function(){
 var doc=document, byId=function(id){return doc.getElementById(id)};
 var info=byId('rentalInfo'),button=byId('rental');
 function setRental(open){
  button.setAttribute('aria-expanded',String(open));
  info.hidden=!open;
 }
 if(info&&button){
  setRental(false);button.hidden=false;
  button.addEventListener('click',function(){setRental(info.hidden)});
  button.addEventListener('keydown',function(e){if(e.key==='Escape')setRental(false)});
 }
 var help=byId('installHelp'),install=byId('install'),promptEvent;
 function closeHelp(){
  if(typeof help.close==='function'&&help.open)help.close();
  else help.removeAttribute('open');
  install.focus();
 }
 function showHelp(){
  if(typeof help.showModal==='function')help.showModal();
  else{help.classList.add('inlineHelp');help.setAttribute('open','')}
  byId('closeInstall').focus();
 }
 function installed(){
  return navigator.standalone===true||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);
 }
 install.hidden=!!installed();
 window.addEventListener('beforeinstallprompt',function(event){
  event.preventDefault();promptEvent=event;install.hidden=!!installed();
 });
 window.addEventListener('appinstalled',function(){promptEvent=null;install.hidden=true});
 install.addEventListener('click',function(){
  var captured=promptEvent;promptEvent=null;
  if(!captured){showHelp();return}
  try{Promise.resolve(captured.prompt()).then(function(){return captured.userChoice}).catch(showHelp)}
  catch(error){showHelp()}
 });
 byId('closeInstall').addEventListener('click',closeHelp);
 help.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();closeHelp()}});
 var timer=setTimeout(function(){
  if(doc.documentElement.getAttribute('data-app-ready'))return;
  byId('startupProblem').hidden=false;
 },9000);
 doc.addEventListener('ccu-ready',function(){clearTimeout(timer);byId('startupProblem').hidden=true});
 byId('reloadApp').addEventListener('click',function(){location.reload()});
}());
