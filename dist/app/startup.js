// Independent of ES modules and offline storage: a failed startup must not
// leave a visitor looking at an indefinite loading message.
(function(){
 var timer=setTimeout(function(){
  if(document.documentElement.getAttribute('data-app-ready'))return;
  document.getElementById('startupProblem').hidden=false;
 },35000);
 document.addEventListener('ccu-ready',function(){clearTimeout(timer);document.getElementById('startupProblem').hidden=true;});
 document.getElementById('reloadApp').addEventListener('click',function(){location.reload();});
}());
