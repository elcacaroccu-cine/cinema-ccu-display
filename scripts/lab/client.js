const film=document.querySelector('form [name=film]'),extra=document.querySelector('#newfilm');
if(extra){
 const toggle=()=>{extra.hidden=!!film.value};
 film.addEventListener('change',toggle);toggle();
}
for(const form of document.querySelectorAll('form[method="post"]'))form.addEventListener('submit',async event=>{
 event.preventDefault();
 if(form.dataset.confirm&&!confirm(form.dataset.confirm))return;
 const button=form.querySelector('button');
 button.disabled=true;
 let message=form.querySelector('[role=alert]');
 if(!message){message=document.createElement('p');message.setAttribute('role','alert');form.append(message)}
 message.textContent='Guardando…';
 try{
  const r=await fetch(form.action,{method:'POST',body:new URLSearchParams(new FormData(form)),headers:{'X-CCU':'ensayo'},redirect:'error'});
  const data=await r.json();
  if(!r.ok){message.textContent=data.error;return}
  location.assign(data.url);
 }catch{message.textContent='No se confirmó el cambio. Actualiza la página para comprobarlo.'}
 finally{button.disabled=false}
});
