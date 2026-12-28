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
  const params=new URLSearchParams(new FormData(form));
  const cover=form.querySelector('[data-cover]');
  if(cover?.files[0]){
   if(!cover.encoded){message.textContent='Revisa la vista previa de la portada.';return}
   params.set('cover',cover.encoded);
  }
  try{await appIcon(form,params)}catch(e){message.textContent=e.name==='Error'?e.message:'No se pudo leer la imagen. Revisa el archivo.';return}
  const r=await fetch(form.action,{method:'POST',body:params,headers:{'X-CCU':'ensayo'},redirect:'error'});
  const data=await r.json();
  if(!r.ok){message.textContent=data.error;return}
  location.assign(data.url);
 }catch{message.textContent='No se confirmó el cambio. Actualiza la página para comprobarlo.'}
 finally{button.disabled=false}
});
const search=document.getElementById('buscarFicha');
if(search){
 const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 search.addEventListener('input',()=>{
  let count=0;
  for(const node of document.querySelectorAll('[data-title]')){
   node.hidden=!fold(node.dataset.title).includes(fold(search.value));
   if(!node.hidden)count++;
  }
  document.getElementById('coincidencias').textContent=count===1?'1 registro':count+' registros';
 });
}
const price=document.querySelector('input[name=price]'),rate=document.querySelector('select[name=tariff]');
if(rate&&price){
 const syncRate=()=>{price.disabled=!!rate.value};
 rate.addEventListener('change',syncRate);syncRate();
}
