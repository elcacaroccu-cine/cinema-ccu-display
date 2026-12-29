import {lecturas,lecturaPara,normalizar} from './lecturas.js';
import {lugares,ruta,plataforma,buscarMapa,direccion} from './directorio.js';
import {esc} from './util.js';
const el=id=>document.getElementById(id);
const selector=el('readingSelect');
let elegida=null,publicadas=[];
export function enlaceLectura(m){
 const ficha=lecturaPara(m);
 return ficha?'<a class="readFilm" href="#miradas" data-reading="'+lecturas.indexOf(ficha)+'">Leer sobre esta película →</a>':'';
}
function mostrar(ficha,abrir=false){
 selector.value=String(lecturas.indexOf(ficha));
 el('readingTag').textContent=publicadas.includes(ficha)?'En cartelera · Lectura':'Cine universal · Lectura';
 el('filmAuthor').textContent=ficha.titulo+' · '+ficha.direccion+' · '+ficha.year;
 el('question').textContent=ficha.pregunta;
 el('essayTitle').textContent=ficha.tema;
 el('plot').textContent=ficha.trama;
 el('essay').textContent=ficha.lectura;
 el('filmSource').href=ficha.url;
 el('filmSource').textContent=ficha.fuente+' ↗';
 el('reading').open=abrir;
}
function elegir(ficha,abrir){
 elegida=ficha;
 mostrar(ficha,abrir);
}
export function conectarLecturas(peliculas){
 publicadas=[...new Set(peliculas.map(lecturaPara).filter(Boolean))];
 const orden=[...publicadas,...lecturas.filter(f=>!publicadas.includes(f))];
 selector.replaceChildren(...orden.map(f=>new Option((publicadas.includes(f)?'En cartelera · ':'')+f.titulo+' — '+f.direccion,String(lecturas.indexOf(f)))));
 mostrar(elegida||orden[0],el('reading').open);
}
selector.addEventListener('change',()=>elegir(lecturas[Number(selector.value)],true));
el('nextQuestion').addEventListener('click',()=>{
 const pos=(selector.selectedIndex+1)%selector.length;
 elegir(lecturas[Number(selector.options[pos].value)],false);
});
for(const id of ['films','events'])el(id).addEventListener('click',evt=>{
 const a=evt.target.closest('a[data-reading]');
 if(a)elegir(lecturas[Number(a.dataset.reading)],true);
});
conectarLecturas([]);
const filtro=el('placeType'),buscar=el('placeSearch'),origen=el('fromCampus');
const tipos=[...new Set(lugares.map(r=>r[0]))];
for(const tipo of tipos)filtro.add(new Option(tipo,tipo));
const claves={'Gasolineras':'gasolina combustible cargar tanque','Compras':'supermercado tienda agua alimentos abarrotes','Farmacias':'medicinas medicamentos farmacia','Cajeros y bancos':'efectivo dinero atm','Café':'cafetería desayuno','Restaurantes':'comer comida cena restaurante','Transporte':'rutas camión autobús parada','Hospitales':'hospital salud','Hospedaje':'hotel dormir','Libros y papelería':'librería copias útiles','Estacionamiento':'estacionar auto coche parking'};
export function coincide([tipo,nombre,direccion],categoria,texto){
 const palabras=normalizar(texto).split(' ');
 const indice=normalizar([tipo,nombre,direccion,claves[tipo]].join(' '));
 return (!categoria||tipo===categoria)&&palabras.every(p=>indice.includes(p));
}
const sistema=plataforma(navigator.userAgent,navigator.maxTouchPoints);
const campus=el('campusRoute');
campus.href=sistema==='android'?buscarMapa(null,sistema):ruta(null,false,sistema);
if(sistema==='android'){
 campus.removeAttribute('target');
 campus.textContent='Abrir el CCU en mapas ↗';
}
el('places').addEventListener('click',async event=>{
 const button=event.target.closest('button[data-place]');
 if(!button)return;
 const status=button.nextElementSibling;
 try{
  await navigator.clipboard.writeText(direccion(lugares[Number(button.dataset.place)]));
  status.textContent='Dirección copiada.';
 }catch{
  status.textContent='Selecciona la dirección de arriba y elige Copiar.';
 }
});
function listar(){
 const filas=lugares.filter(r=>coincide(r,filtro.value,buscar.value));
 el('placeCount').textContent=filas.length?filas.length+(filas.length===1?' lugar':' lugares'):'No hay coincidencias. Prueba otra categoría o limpia la búsqueda.';
 el('places').innerHTML=filas.map(r=>{
  const [tipo,nombre,domicilio]=r;
  const target=sistema==='android'?'':' target="_blank"';
  return '<article><p class="eyebrow">'+esc(tipo)+'</p><h4>'+esc(nombre)+'</h4><p>'+esc(domicilio)+'</p>'+
   '<div class="placeActions"><a'+target+' rel="noopener noreferrer" href="'+esc(buscarMapa(r,sistema))+'" aria-label="Buscar en mapas: '+esc(nombre)+'">Buscar en mapas ↗</a>'+
   '<a target="_blank" rel="noopener noreferrer" href="'+esc(ruta(r,origen.checked,sistema))+'" aria-label="Ver ruta a '+esc(nombre)+'">Ver ruta ↗</a>'+
   '<button type="button" data-place="'+lugares.indexOf(r)+'" aria-label="Copiar dirección de '+esc(nombre)+'">Copiar dirección</button><span role="status"></span></div></article>';
 }).join('');
}
el('placeReset').addEventListener('click',()=>{filtro.value='';buscar.value='';listar();buscar.focus()});
buscar.addEventListener('input',listar);
filtro.addEventListener('change',listar);
origen.addEventListener('change',listar);
listar();
