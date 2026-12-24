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
