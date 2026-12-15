import {mediaSignature} from './media-signature.js';
import {maxImageBytes,imageKey,httpsLink} from '../app/branding.js';
import {MAX_UPLOAD_BYTES} from './poster.js';
import {esc,safeImage} from './util.js?v=security1';

const formats=['image/jpeg','image/png','image/webp','image/gif','image/bmp','image/avif'];
const specs={
 candy:['Imagen del producto','1104 × 800 px · 69:50 · Se muestra completa.',1104],
 background:['Fondo personalizado','1920 × 1080 px · 16:9 · Cubre la pantalla con recorte centrado.',1920],
 logo:['Logo del patrocinador','600 × 240 px · 5:2 · Se muestra completo.',600]
};
export async function validateRaster(file){
 if(!file.size||file.size>MAX_UPLOAD_BYTES||!formats.includes(file.type))throw Error('Selecciona una imagen compatible de hasta 10 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());
 const ascii=(a,b)=>String.fromCharCode(...bytes.slice(a,b));
 const valid=file.type==='image/gif'?['GIF87a','GIF89a'].includes(ascii(0,6)):
  file.type==='image/bmp'?ascii(0,2)==='BM'&&bytes.length>=54:
  file.type==='image/avif'?ascii(4,8)==='ftyp'&&['avif','avis'].includes(ascii(8,12)):
  mediaSignature(bytes,file.type);
 if(!valid)throw Error('El contenido de la imagen no coincide con su formato.');
}
async function decoded(file){
 await validateRaster(file);
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;
  await img.decode();
  const pixels=img.naturalHeight*img.naturalWidth;
  if(!pixels||pixels>32000000)throw Error();
  return img;
 }catch{throw Error('El navegador no pudo abrir la imagen. Prueba con JPG o PNG de hasta 32 megapíxeles.')}
 finally{URL.revokeObjectURL(url)}
}
export async function prepareRaster(file,kind){
 const img=await decoded(file);
 const scale=Math.min(1,specs[kind][2]/Math.max(img.naturalWidth,img.naturalHeight));
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
 canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
 for(const quality of [.88,.72,.54]){
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
  if(blob&&blob.size<=maxImageBytes)return blob;
 }
 throw Error('La imagen optimizada supera 768 KiB. Selecciona una imagen más pequeña.');
}
export function imageField(kind,ref=''){
 const [title,guide]=specs[kind],local=imageKey(ref,kind)||ref.startsWith('data:');
 return `<fieldset class="managed" data-kind="${kind}"><legend>${title}</legend>
 <div class="assetRow"><img class="sample" alt="Vista previa de ${title.toLowerCase()}" ${ref?'src="'+safeImage(ref)+'"':'hidden'}>
 <div><p>${guide}</p><small>JPG, PNG o WebP. GIF, BMP y AVIF si el navegador los admite. Imagen fija de hasta 10 MB y 32 megapíxeles. Salida máxima de 768 KiB.</small>
 ${kind==='candy'?'<label>URL de la imagen<input name="productURL" placeholder="https://" value="'+esc(local?'':ref)+'"></label>':''}
 <label>Cargar o sustituir imagen<input type="file" name="localImage" accept="${formats.join(',')}"></label>
 ${kind!=='logo'?'<button type="button" data-clear-image>Quitar imagen</button>':''}
 <small class="assetMessage" role="status"></small></div></div></fieldset>`;
}
export function bindImage(box,ref='',onChange=()=>{}){
 const input=box.querySelector('[type=file]'),url=box.querySelector('[name=productURL]');
 const preview=box.querySelector('.sample'),status=box.querySelector('.assetMessage');
 let token=0;
 box.currentRef=ref;
 function show(src){
  preview.hidden=!src;
  if(src)preview.src=src;else preview.removeAttribute('src');
  onChange(src);
 }
 box.querySelector('[data-clear-image]')?.addEventListener('click',()=>{
  token++;box.currentRef='';input.value='';if(url)url.value='';
  show('');status.textContent='Imagen retirada. Guarda para confirmar.';
 });
 url?.addEventListener('input',()=>{
  token++;input.value='';box.currentRef=url.value.trim();
  show(httpsLink(box.currentRef));status.textContent='';
 });
 input.addEventListener('change',async()=>{
  const file=input.files[0],id=++token;if(!file)return;
  try{
   const img=await decoded(file);if(token!==id)return;
   if(url)url.value='';
   const src=URL.createObjectURL(file);
   show(src);preview.decode().catch(()=>{}).finally(()=>URL.revokeObjectURL(src));status.textContent=img.naturalWidth+' × '+img.naturalHeight+' px. Guarda para publicar.';
  }catch(error){
   if(token!==id)return;
   input.value='';show(box.currentRef);status.textContent=error.message;
  }
 });
}
export async function imageReference(box,upload){
 const kind=box.dataset.kind,file=box.querySelector('[type=file]').files[0];
 if(!file)return box.currentRef;
 const ref=await upload(kind,await prepareRaster(file,kind));
 if(!imageKey(ref,kind))throw Error('No se verificó la carga de la imagen.');
 box.currentRef=ref;
 box.querySelector('[type=file]').value='';
 return ref;
}
