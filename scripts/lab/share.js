for(const details of document.querySelectorAll('.app-share')){
 details.addEventListener('toggle',async()=>{
  const canvas=details.querySelector('canvas');
  if(!details.open||!canvas.hidden)return;
  try{
   const {default:qr}=await import('/qr.mjs');
   const symbol=qr(0,'M');
   symbol.addData(new URL(canvas.dataset.dest,location.origin).href);symbol.make();
   const n=symbol.getModuleCount(),unit=12;
   canvas.width=canvas.height=(n+8)*unit;
   const ctx=canvas.getContext('2d');
   ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='black';
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(symbol.isDark(y,x))ctx.fillRect((x+4)*unit,(y+4)*unit,unit,unit);
   const link=details.querySelector('[download]');
   link.href=canvas.toDataURL();link.hidden=canvas.hidden=false;
  }catch{details.querySelector('p').textContent='No se pudo generar el QR. Usa el enlace directo.'}
 });
}
async function appIcon(form,params){
 const file=form.querySelector('[data-icon]')?.files[0];
 if(!file)return;
 if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>2000000)throw Error('Elige un PNG, JPEG o WebP de hasta 2 MB.');
 const img=form.querySelector('[data-preview]');
 await img.decode();
 for(const n of [192,512]){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,n,n);
  const scale=n/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  ctx.drawImage(img,(n-w)/2,(n-h)/2,w,h);
  const png=canvas.toDataURL().split(',')[1];
  if(png.length>106660)throw Error('El icono supera 80 kB al ajustarlo. Usa un logotipo más sencillo.');
  params.set('icon'+n,png);
 }
}
for(const field of document.querySelectorAll('[data-icon]')){
 const img=field.form.querySelector('[data-preview]'),before=img.getAttribute('src');
 let url;
 field.onchange=()=>{
  if(url)URL.revokeObjectURL(url);
  const file=field.files[0];
  if(!file){img.hidden=!before;if(before)img.src=before;return}
  if(field.form.elements.removeIcon)field.form.elements.removeIcon.checked=false;
  img.src=url=URL.createObjectURL(file);img.hidden=false;
 };
}

// Keep the original file on the device. Only upload the recropped JPEG.
for(const field of document.querySelectorAll('[data-cover]')){
 const form=field.form,inputs=form.elements,box=form.querySelector('.brand-preview');
 const photo=box.querySelector('[data-photo]'),original=photo.getAttribute('src');
 const status=form.querySelector('[data-photo-status]');
 const crop=inputs.crop,remove=inputs.removeCover;
 function refresh(){
  box.dataset.tone=inputs.tone.value;
  box.querySelector('[data-title]').textContent=inputs.namedItem('name').value.trim()||'Nombre de la sede';
  box.querySelector('[data-intro]').textContent=inputs.intro.value.trim();
  box.querySelector('[data-address]').textContent=inputs.address.value.trim();
  photo.alt=inputs.coverAlt.value;
 }
 form.addEventListener('input',refresh);refresh();
 function reset(){
  if(photo.src.startsWith('blob:'))URL.revokeObjectURL(photo.src);
  field.encoded='';status.textContent='';field.setCustomValidity('');
  crop.disabled=true;
  photo.hidden=!original||remove?.checked;
  if(!photo.hidden)photo.src=original;
  else photo.removeAttribute('src');
 }
 let serial=0;
 async function preview(){
  const turn=++serial,file=field.files[0];
  reset();
  if(!file)return;
  field.setCustomValidity('Espera a que termine el ajuste.');
  status.textContent='Ajustando fotografía…';
  const src=URL.createObjectURL(file);
  try{
   if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5000000)throw Error('Selecciona un JPEG, PNG o WebP de hasta 5 MB.');
   const img=new Image();img.src=src;
   await img.decode();
   if(turn!==serial)return;
   const w=img.naturalWidth,h=img.naturalHeight;
   if(!w||!h||w*h>36000000)throw Error('Reduce la foto a 36 megapíxeles o menos.');
   const canvas=document.createElement('canvas');
   canvas.width=1440;canvas.height=480;
   const ctx=canvas.getContext('2d'),cw=Math.min(w,h*3),ch=cw/3;
   const pos=(start,end)=>crop.value===start?0:crop.value===end?1:0.5;
   ctx.fillStyle='white';ctx.fillRect(0,0,1440,480);
   ctx.drawImage(img,(w-cw)*pos('left','right'),(h-ch)*pos('top','bottom'),cw,ch,0,0,1440,480);
   for(const quality of [.88,.75,.6,.45,.32]){
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
    if(turn!==serial)return;
    if(!blob||blob.size>180000)continue;
    const data=await new Promise((resolve,reject)=>{
     const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);
    });
    if(turn!==serial)return;
    field.encoded=data.split(',')[1];
    photo.src=URL.createObjectURL(blob);photo.hidden=false;
    field.setCustomValidity('');crop.disabled=false;
    status.textContent='Portada ajustada · 1440 × 480 px · '+Math.ceil(blob.size/1000)+' kB';
    return;
   }
   throw Error('La imagen tiene demasiado detalle. Elige otra foto.');
  }catch(e){
   if(turn!==serial)return;
   status.textContent=e.name==='Error'?e.message:'No se pudo procesar la foto. Elige otra.';
   field.setCustomValidity(status.textContent);
  }finally{URL.revokeObjectURL(src)}
 }
 field.onchange=()=>{if(remove)remove.checked=false;preview()};
 crop.onchange=preview;
 if(remove)remove.onchange=()=>{if(remove.checked)field.value='';preview()};
 reset();
}
