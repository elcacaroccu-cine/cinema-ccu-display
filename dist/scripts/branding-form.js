import {themes,placements,maxLinks,currentBranding,httpsLink} from '../app/branding.js';
import {esc} from './util.js?v=security1';
import {uuid} from './id.js';
import {imageField,bindImage,imageReference} from './managed-images.js';

export const editors={background:'Fondos',socials:'Redes sociales',sponsors:'Patrocinadores'};
const period=row=>`<div class="period"><label>Desde<input type="date" name="start" value="${esc(row.start)}"></label>
 <label>Hasta<input type="date" name="end" value="${esc(row.end)}"></label></div>
 <small>Ambas fechas incluidas, hora de Puebla. Deja las fechas vacías para mantenerlo siempre.</small>`;
function readPeriod(container){
 const start=container.querySelector('[name=start]').value,end=container.querySelector('[name=end]').value;
 if(start&&end&&start>end)throw Error('La fecha final debe ser igual o posterior al inicio.');
 return {start,end};
}
function backgroundEditor(form,bg){
 const options=Object.entries(themes).map(([value,label])=>`<label class="choice">
 <input type="radio" name="theme" value="${value}" ${value===bg.theme?'checked':''}>
 <span class="swatch" data-theme="${value}"></span>${label}</label>`).join('');
 form.innerHTML=`<p>Selecciona un diseño para el lobby. Al terminar su vigencia volverá el fondo original.</p>
 <fieldset class="themeGrid"><legend>Diseño</legend>${options}</fieldset>
 ${imageField('background',bg.image)}<div class="sampleScene"><strong>Cinema CCU</strong><span>Cartelera</span><span>Dulcería</span><span>Tráileres</span></div>
 ${period(bg)}<p class="periodHint" role="status"></p>`;
 const scene=form.querySelector('.sampleScene'),hint=form.querySelector('.periodHint');
 let src=bg.image||'';
 function preview(){
  const theme=form.elements.theme.value;
  scene.dataset.theme=theme;
  scene.style.backgroundImage=theme==='custom'&&src?'linear-gradient(#f2ebdd99,#f2ebdd99), url("'+src+'")':'';
  try{
   const current=currentBranding({background:{theme,...readPeriod(form)}}).background;
   hint.textContent=theme==='custom'&&!src?'Carga una imagen para usar el fondo personalizado.':
    'Vista previa de la selección. Hoy se mostraría «'+themes[current.theme]+'».';
  }catch(error){hint.textContent=error.message}
 }
 bindImage(form.querySelector('.managed'),src,value=>{
  src=value;form.elements.theme.value=value?'custom':'default';preview();
 });
 form.addEventListener('change',preview);preview();
}
function listEditor(form,rows,sponsors){
 const name=sponsors?'patrocinador':'red social';
 form.innerHTML=`<p>${sponsors?'Elige dónde aparecerá cada patrocinador. En el lobby se alternan los de la misma ubicación cada 12 segundos.':'Estos enlaces aparecen en la aplicación, junto al espacio del QR.'} El número de orden más bajo va primero.</p>
 <div class="items"></div><button type="button" class="addLink">Agregar ${name}</button>`;
 const list=form.querySelector('.items'),add=form.querySelector('.addLink');
 function insert(row,focus){
  const item=document.createElement('fieldset');item.className='linkEditor';item.dataset.id=row.id;
  const locations=Object.entries(placements).map(([key,label])=>`<option value="${key}" ${key===row.placement?'selected':''}>${label}</option>`).join('');
  item.innerHTML=`<legend>${esc(row.name||'Nuevo registro')}</legend><div class="fields">
  <label>Nombre<input name="name" required maxlength="60" value="${esc(row.name)}"></label>
  <label>Enlace HTTPS<input type="url" name="url" required maxlength="2048" placeholder="https://" value="${esc(row.url)}"></label>
  <label>Orden<input type="number" name="order" value="${row.order}" min="0" max="999" required></label>
  ${sponsors?'<label>Ubicación<select name="placement">'+locations+'</select></label>':''}</div>
  ${sponsors?imageField('logo',row.logo)+period(row):''}
  <div class="actions"><label><input type="checkbox" name="visible" ${row.visible?'checked':''}> Visible</label>
  <button type="button" class="removeLink">Quitar ${name}</button></div>`;
  if(sponsors)bindImage(item.querySelector('.managed'),row.logo);
  item.querySelector('.removeLink').onclick=()=>{item.remove();add.disabled=false;add.focus()};
  list.append(item);add.disabled=list.children.length>=maxLinks;
  if(focus)item.querySelector('input').focus();
 }
 rows.forEach(row=>insert(row,false));
 add.onclick=()=>insert({id:uuid(),order:list.children.length+1,visible:true},true);
}
export function renderEditor(body,kind,branding={}){
 body.innerHTML=`<h3>${editors[kind]}</h3><form id="branding" data-group="${kind}"></form>`;
 const form=body.querySelector('form');
 if(kind==='background')backgroundEditor(form,branding.background||{theme:'default'});
 else listEditor(form,branding[kind]||[],kind==='sponsors');
 form.insertAdjacentHTML('beforeend',`<div class="publishBar"><button type="submit">Guardar y publicar</button>
 <small>Los cambios se aplican al guardar.</small></div>`);
}
export async function readEditor(form,previous,upload){
 const config={background:{theme:'default'},socials:[],sponsors:[],...previous};
 const kind=form.dataset.group;
 if(kind==='background'){
  const theme=form.elements.theme.value,period=readPeriod(form);
  const image=await imageReference(form.querySelector('.managed'),upload);
  if(theme==='custom'&&!image)throw Error('Carga una imagen para el fondo personalizado.');
  config.background={theme,image,...period};
 }else{
  const rows=[];
  for(const item of form.querySelectorAll('.linkEditor')){
   const value=key=>item.querySelector('[name='+key+']').value.trim();
   const row={id:item.dataset.id,name:value('name'),url:value('url'),order:Number(value('order')),visible:item.querySelector('[name=visible]').checked};
   if(!row.name||!httpsLink(row.url))throw Error('Revisa el nombre y el enlace HTTPS.');
   if(kind==='sponsors'){
    Object.assign(row,readPeriod(item),{placement:value('placement')});
    row.logo=await imageReference(item.querySelector('.managed'),upload);
    if(!row.logo)throw Error('Carga el logo de '+row.name+'.');
   }
   rows.push(row);
  }
  config[kind]=rows;
 }
 return config;
}
