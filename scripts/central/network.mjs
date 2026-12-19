// Read-only audience rehearsal. Never pass the account or its media rights to this projection.
import {readFileSync} from 'node:fs';
import {atomic,check} from './store.mjs';
import {localDay,nextDay,symbol,venuePages} from './pages.mjs';
import {sha256} from '../ops/recovery.mjs';
import {screeningDate} from '../../dist/scripts/screenings.js';

const file=name=>readFileSync(new URL(name,import.meta.url));
const css=file('network.css').toString(),js=file('network-client.js').toString();
const manifest=JSON.parse(file('../../dist/app/manifest.webmanifest'));
Object.assign(manifest,{name:'Cinema CCU · Red de cineclubes',short_name:'Red CCU',
 description:'Consulta de funciones por sede en el entorno de ensayo.',background_color:'#faf7ef',theme_color:'#faf7ef'});
const files=new Map([
 ['/red/estilo.css',[css,'text/css']],['/red/consulta.js',[js,'text/javascript']],
 ['/red/ccu.png',[symbol,'image/png']],['/red/app.webmanifest',[JSON.stringify(manifest),'application/manifest+json']],
 ...manifest.icons.map(({src})=>['/red/'+src,[file('../../dist/app/'+src),'image/png']])
]);
const send=(data,type='text/html',status=200)=>new Response(data,{status,headers:{'Content-Type':type,'Cache-Control':'no-store'}});

export function networkApp(db,program,{published=[],culture,now=()=>new Date()}={}){
 check(db.prepare("SELECT 1 FROM sqlite_schema WHERE type='view' AND name='licensed_slots'").get()&&
  db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='exhibition_grants'").get(),'Se requiere control de derechos.',503);
 const allowed=new Set(published);
 const lookup=db.prepare('SELECT alias,zone FROM venue_profiles JOIN venues USING(venue_id) WHERE venue_id=?');
 // The private pages keep their own authorization. This instance only projects explicitly selected venues.
 function snapshot(when='0'){
  return atomic(db,()=>read(when),false);
 }
 function read(when){
  const relative=['0','1','2'].includes(when);
  check(relative||(screeningDate(when)&&when>='1900-01-01'&&when<='2199-12-31'),'Fecha no válida.');
  const instant=now();
  const sites=[];
  for(const id of allowed){
   const row=lookup.get(id);
   if(!row)continue;
   const today=localDay(row.zone,instant);
   const date=relative?nextDay(today,Number(when)):when;
   const {profile,cards,next}=pages.read(null,row.alias,date,undefined,instant);
   const {alias,name,club,address,zone}=profile;
   sites.push({alias,name,club,address,zone,date,next,cards:cards.map(({title,year,minutes,room,version,price,times})=>
    ({title,year,minutes,room,version,price,times}))});
  }
  return {when,sites};
 }
 const pages=venuePages(db,program,{canReadPage:id=>allowed.has(id)},{now});
 function handle(req){
  if(req.method!=='GET')return send('Solo consulta.','text/plain',405);
  const {pathname,searchParams:q}=new URL(req.url);
  const editorial=pathname==='/red/cultura.json'&&culture;
  if(pathname==='/red/agenda.json'||editorial){
   check([...q.keys()].every(k=>['dia','version'].includes(k)&&q.getAll(k).length===1)&&
    (!q.has('version')||/^[a-f0-9]{64}$/.test(q.get('version'))),'Consulta no válida.');
   check(!editorial||!q.has('dia'),'Consulta no válida.');
   const model=editorial?culture.audience(allowed):snapshot(q.get('dia')??'0');
   const version=sha256(JSON.stringify(model));
   if(version===q.get('version'))return send(null,'application/json',204);
   return send(JSON.stringify({...model,version}),'application/json');
  }
  if(q.size)return send('Consulta no válida.','text/plain',400);
  if(pathname==='/red/')return send(networkDocument());
  return files.has(pathname)?send(...files.get(pathname)):send('No disponible.','text/plain',404);
 }
 return {handle,snapshot};
}

export function networkDocument(sample){
 const demo=Boolean(sample);
 const logo=demo?'data:image/png;base64,'+symbol.toString('base64'):'ccu.png';
 return `<!doctype html><html lang="es-MX"><head><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#faf7ef">
 <title>Red de cineclubes · Cinema CCU</title>
 ${demo?`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"><style>${css}</style>`:
 '<link rel="manifest" href="app.webmanifest"><link rel="apple-touch-icon" href="ccu.png"><link rel="stylesheet" href="estilo.css">'}
 </head><body><header><div class="brand"><img src="${logo}" width="44" height="44" alt="">Cinema CCU</div>
 <span>${demo?'Muestra sin conexión':'Ensayo local'} · Datos ficticios</span></header>
 <main><div class="hero"><div><p class="eyebrow">Expansión Cinematográfica BUAP</p>
 <h1>Red de cineclubes<span>.</span></h1></div><div class="print" aria-hidden="true"></div></div>
 <section id="schedule" aria-label="Filtros"><div class="filters">
 <label>Sede<select id="site"><option value="">Todas las sedes</option></select></label>
 <label>Buscar película<input id="query" type="search" maxlength="100" placeholder="Título de la película"></label>
 <label class="free"><input type="checkbox" id="free"> Entrada libre</label><button id="clear">Limpiar filtros</button></div>
 <div class="days"><div role="group" aria-label="Día de exhibición"><button data-day="0" aria-pressed="true">Hoy</button>
 <button data-day="1" aria-pressed="false">Mañana</button><button data-day="2" aria-pressed="false">Pasado mañana</button></div>
 ${demo?'<span>Fecha simulada · 18 ene 2027</span>':'<label>Otra fecha <input id="date" type="date" min="1900-01-01" max="2199-12-31"></label>'}
 </div></section>
 <section id="editorial" hidden aria-label="Buscar lecturas"><div class="filters">
 <label>Sede<select id="destination"></select></label>
 <label>Buscar lecturas<input id="search" type="search" placeholder="Título, tema o autor" maxlength="100"></label>
 <label>Formato<select id="format"></select></label><button id="reset">Mostrar todo</button></div></section>
 <div class="summary"><h2 id="count" role="status">Consultando funciones…</h2><button id="retry" hidden>Reintentar</button>
 <button id="switch" ${demo&&!sample.culture?'hidden':''}>Cultura cinematográfica →</button></div>
 <div id="results"></div><noscript>Activa JavaScript para consultar la cartelera.</noscript></main>
 <footer id="foot">Cinema CCU · Los horarios corresponden a la hora local de cada sede.</footer>
 ${demo?`<script type="application/json" id="sample">${JSON.stringify(sample).replaceAll('<','\\u003c')}</script><script>${js}</script>`:'<script src="consulta.js"></script>'}
 </body></html>`;
}
