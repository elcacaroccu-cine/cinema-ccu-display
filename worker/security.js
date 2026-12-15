import {validateExhibition} from '../dist/scripts/screenings.js';
import {eventYoutubeId} from '../dist/scripts/event-youtube.js';
export class InputError extends Error { constructor(message,status=400){super(message);this.status=status} }
export const MAX_BODY=12*1024*1024;
export const recordFields={movies:['id','title','year','rating','price','free','synopsis','awards','tmdb','poster','trailer','active','date','time','room','screenings','exhibition'],candy:['id','title','category','price','description','poster','active'],upcoming:['id','title','year','date','label','tmdb','poster','trailer','active']};
export const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
const fail=m=>{throw new InputError(m)};
export function plain(o){return !!o&&typeof o==='object'&&!Array.isArray(o)}
export function calendarDate(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const n=Date.parse(v+'T12:00:00Z');return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===v}
export function mediaSignature(bytes,type){
 const b=new Uint8Array(bytes),ascii=(start,end)=>String.fromCharCode(...b.slice(start,end));
 if(type==='image/png')return b.length>=33&&[137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n)&&ascii(12,16)==='IHDR';
 if(type==='image/jpeg')return b.length>=12&&b[0]===255&&b[1]===216&&b[2]===255&&b[b.length-2]===255&&b[b.length-1]===217;
 if(type==='image/webp')return b.length>=20&&ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'&&['VP8 ','VP8L','VP8X'].includes(ascii(12,16));
 if(type==='video/mp4')return b.length>=24&&ascii(4,8)==='ftyp'&&/^(isom|iso[2-9]|mp4[12]|avc1|M4V |dash)/.test(ascii(8,12));
 if(type==='video/webm')return b.length>=16&&[26,69,223,163].every((n,i)=>b[i]===n)&&ascii(0,Math.min(b.length,4096)).includes('webm');
 return false;
}
export function imageValue(v,max=650000){
 if(v===undefined||v==='')return;
 if(typeof v!=='string'||v.length>max)fail('Imagen demasiado grande o inválida.');
 if(v.startsWith('data:')){
  const m=/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(v);
  if(!m)fail('Usa imágenes JPG, PNG o WebP.');
  let bytes;try{bytes=Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))}catch{fail('Imagen inválida.')}
  if(!mediaSignature(bytes,m[1]))fail('El contenido de la imagen no corresponde con su formato.');
 }else{
  try{const u=new URL(v,'https://cinema-ccu-display.diosdelcine.chatgpt.site/');if(u.protocol!=='https:'||u.username||u.password||v.length>2048)fail('URL de imagen inválida.')}catch{fail('URL de imagen inválida.')}
 }
}
export function validateRecord(table,r){
 if(!plain(r)||!recordFields[table])fail('Ficha inválida.');
 if(Object.keys(r).some(k=>!recordFields[table].includes(k)))fail('La ficha contiene campos desconocidos.');
 if(typeof r.id!=='string'||!r.id||r.id.length>150||typeof r.title!=='string'||!r.title.trim()||r.title.length>300)fail('La ficha necesita identificador y título (máximo 300 caracteres).');
 for(const k of ['synopsis','awards','description','rating','category','label','room','time','date'])if(r[k]!==undefined&&(typeof r[k]!=='string'||r[k].length>(['synopsis','awards','description'].includes(k)?10000:150)))fail('Texto inválido: '+k);
 for(const k of ['active','free'])if(r[k]!==undefined&&typeof r[k]!=='boolean')fail('Visibilidad o entrada libre inválida.');
 for(const k of ['price','year'])if(r[k]!==undefined&&r[k]!==''){
  if(!['number','string'].includes(typeof r[k])||!Number.isFinite(Number(r[k]))||Number(r[k])<0||Number(r[k])>(k==='year'?2200:100000000))fail('Valor numérico inválido: '+k);
 }
 if(r.tmdb!==undefined&&r.tmdb!==''){
  const ref=String(r.tmdb);if(!/^\d{1,12}$/.test(ref)&&!/^https:\/\/(?:www\.)?imdb\.com\/(?:[a-z]{2}\/)?title\/tt\d+\/?$/.test(ref))fail('Referencia TMDB o IMDb inválida.');
 }
 imageValue(r.poster);
 if(r.trailer!==undefined&&(typeof r.trailer!=='string'||r.trailer.length>2048||(r.trailer&&!eventYoutubeId(r.trailer)&&!/^https:\/\/(?:www\.)?vimeo\.com\/\d+(?:[/?#][^\s]*)?$/.test(r.trailer))))fail('El avance debe ser un enlace válido de YouTube o Vimeo.');
 if(table==='upcoming'&&!calendarDate(r.date))fail('Fecha de estreno inválida.');
 if(table==='movies'&&r.exhibition!==undefined){
  if(r.screenings!==undefined)fail('Usa un periodo o funciones individuales, no ambos.');
  try{validateExhibition(r.exhibition)}catch(error){fail(error.message)}
  return;
 }
 if(table==='movies'){
  const fs=r.screenings??[{date:r.date,time:r.time,room:r.room}];
  if(!Array.isArray(fs)||fs.length<1||fs.length>5)fail('Selecciona de 1 a 5 funciones.');
  const seen=new Set();
  for(const f of fs){
   if(!plain(f)||Object.keys(f).some(k=>!['date','time','room'].includes(k))||!calendarDate(f.date)||typeof f.time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(f.time)||!['string','number'].includes(typeof f.room)||!String(f.room).trim()||String(f.room).length>100)fail('Revisa fecha, horario y sala.');
   const key=[f.date,f.time,String(f.room).trim().toLowerCase()].join('|');if(seen.has(key))fail('Hay funciones repetidas.');seen.add(key);
  }
 }
}
export function validate(db){
 if(!plain(db))fail('Contenido inválido.');
 for(const t of Object.keys(recordFields)){
  if(!Array.isArray(db[t])||db[t].length>1500)fail('Catálogo inválido o demasiado grande.');
  const ids=new Set();for(const r of db[t]){validateRecord(t,r);if(ids.has(r.id))fail('Hay identificadores repetidos.');ids.add(r.id)}
 }
}
export async function boundedBytes(req,limit){
 if(Number(req.headers.get('Content-Length'))>limit)throw new InputError('El archivo o contenido supera el límite permitido.',413);
 if(!req.body)return new Uint8Array();
 const reader=req.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new InputError('El archivo o contenido supera el límite permitido.',413)}chunks.push(value)}}finally{reader.releaseLock()}
 const bytes=new Uint8Array(size);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.byteLength}return bytes;
}
export function publicCatalog(db,defaults){
 const data=Object.fromEntries(Object.entries(recordFields).map(([table,fields])=>[table,(db[table]||[]).filter(r=>r.active!==false).map(r=>pick(r,fields))]));
 const p=db.presentation||defaults;data.presentation={bannerEnabled:p.bannerEnabled,qrEnabled:p.qrEnabled};
 if(p.bannerEnabled!==false)Object.assign(data.presentation,pick(p,['bannerImage','bannerAlt']));
 if(p.qrEnabled!==false)Object.assign(data.presentation,pick(p,['qrImage','qrUrl','qrLabel']));
 data.specialEvent=db.specialEvent?.active===true?pick(db.specialEvent,['active','source','key','type','title','youtubeId','youtubeUrl']):{active:false};
 return data;
}
