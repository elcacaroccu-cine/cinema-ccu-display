// A private rehearsal, with roles chosen by one signed-in operator.
const halls=['Sala 1','Sala 2'], editions=['Subtitulada','Doblada al español','Versión original'];
const daysOfWeek=[0,1,2,3,4,5,6];
function requireLab(ok,message='Revisa los datos.',status=400){
 if(!ok)throw Object.assign(Error(message),{status});
}
function cleanLab(s,n=100,optional=false){
 requireLab(typeof s==='string'&&s.length<=n&&(optional||s.trim())&&!/[\x00-\x08\x0b-\x1f\x7f]/.test(s),'Revisa la longitud y los campos obligatorios.');
 return s.trim();
}
function integer(v,max,min=0){
 requireLab(/^\d+$/.test(v)&&+v>=min&&+v<=max,'Cantidad fuera del intervalo permitido.');
 return +v;
}
function period(start,end){
 requireLab(screeningDate(start)&&screeningDate(end)&&start>='1900-01-01'&&end<='2199-12-31'&&start<=end,'Revisa el inicio y el fin del periodo.');
}
function initial(today){
 const end=nextDay(today,29),expires=nextDay(today,89);
 const sites=['Horizonte','Del Valle'].map((name,i)=>({alias:i?'valle':'horizonte',name:'Cineclub '+name,club:'Red de cineclubes · Ensayo',address:'Puebla · Sede ficticia',zone:'America/Mexico_City'}));
 const films=[{id:'rio',title:'El río de papel',year:2026,minutes:92},{id:'lunas',title:'Cinco lunas de agosto',year:2025,minutes:101}];
 const offers=[],grants=[],shows=[];
 for(const {alias} of sites)for(const [i,film] of films.entries()){
  const id=alias+'-'+film.id;
  offers.push({id,alias,film:film.id,cycle:'Miradas de agua',accepted:true});
  const room=halls[i],version=editions[i];
  grants.push({id,offer:id,room,version,start:today,end:expires,quota:300,ceiling:80,active:true});
  shows.push({id,grant:id,price:i?50:0,start:today,end,room,weekdays:daysOfWeek,excludedDates:[],
   times:alias==='horizonte'?(i?['18:00']:['17:00','19:30']):(i?['19:00']:['16:30'])});
 }
 const draft={title:'¿En qué dirección corre un recuerdo?',kind:formats[0],author:'Cuaderno del cineclub',body:'En El río de papel, una carta pasa de mano en mano. Cada persona recuerda un paisaje distinto. Al salir de la sala, ¿qué imagen elegirías para contar tu propia historia?',starts:today,ends:expires,film:'rio',alias:'',tags:'Memoria, paisaje',credits:'Texto de ensayo',sources:''};
 return {sites,films,offers,grants,shows,texts:[{id:'nota',draft,live:draft}]};
}
function item(list,id){
 const row=list.find(t=>t.id===id);
 requireLab(row,'El registro ya no está disponible.',404);
 return row;
}
function details(s,g){
 const o=item(s.offers,g.offer);
 return {offer:o,film:item(s.films,o.film),site:s.sites.find(v=>v.alias===o.alias)};
}
function eligible(s,g,today){
 return g.active&&g.end>=today&&item(s.offers,g.offer).accepted;
}
function used(s,id,skip){
 return s.shows.filter(x=>x.grant===id&&x.id!==skip).reduce((n,x)=>n+exhibitionDates(x).length*x.times.length,0);
}
function venueKey(text){
 return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function venueRooms(site){return halls.slice(0,site.capacities?.length??halls.length)}
function saveVenue(s,site,p){
 const creating=p.op==='createVenue';
 const name=cleanLab(p.name,55),address=cleanLab(p.address,110,!creating);
 const club=cleanLab(p.club??(creating?'':site.club),80);
 const key=venueKey(name);
 requireLab(key&&!s.sites.some(x=>(creating||x!==site)&&venueKey(x.name)===key),'Elige un nombre de sede diferente.');
 const alias=creating?(cleanLab(p.slug??'',50,true).toLowerCase()||key.slice(0,50).replace(/-$/,'')):site.alias;
 requireLab(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(alias)&&!['all','central','sede','constructor','prototype'].includes(alias),'Usa un identificador con letras sin acentos, números y guiones. Evita palabras reservadas.');
 requireLab(!creating||!s.sites.some(x=>x.alias===alias),'Ese enlace ya está en uso. Elige otro identificador.');
 const capacities=creating?[]:[...(site.capacities??[null,null])];
 if(creating||p.first!==undefined||p.second!==undefined){
  const capacity=n=>integer(n,100000,1);
  capacities[0]=!creating&&!site.capacities?.[0]&&!p.first?null:capacity(p.first);
  if(p.second)capacities[1]=capacity(p.second);
  else requireLab(creating||!site.capacities?.[1],'Conserva el aforo de la segunda sala.');
 }
 const fields={alias,name,address,club,capacities};
 if(creating)s.sites.push({...fields,zone:'America/Mexico_City'});
 else Object.assign(site,fields);
 return alias;
}
function saveLab(s,p,today){
 const {op,alias,role,id}=p;
 const central=role==='central',site=s.sites.find(t=>t.alias===alias);
 requireLab(site&&(central||role===alias),'Perfil de ensayo no válido.',403);
 const key=crypto.randomUUID();
 if(op==='show'||op==='remove'){
  const old=id&&item(s.shows,id);
  if(old)requireLab(details(s,item(s.grants,old.grant)).site===site,'Otra sede.',403);
  if(op==='remove'){
   requireLab(old);s.shows.splice(s.shows.indexOf(old),1);return;
  }
  const g=item(s.grants,p.grant),info=details(s,g);
  requireLab(info.site===site&&eligible(s,g,today),'Selecciona un permiso vigente de la sede.',403);
  const run={start:p.start,end:p.end,room:g.room,times:p.times.split(',').map(t=>t.trim()).sort(),weekdays:daysOfWeek,excludedDates:[]};
  period(run.start,run.end);
  try{validateExhibition(run)}catch(e){requireLab(false,e.message)}
  requireLab(run.start>=g.start&&run.end<=g.end,'El periodo rebasa las fechas autorizadas.');
  requireLab(used(s,g.id,id)+exhibitionDates(run).length*run.times.length<=g.quota,'Se excede el número de funciones autorizadas.');
  const price=integer(p.price,g.ceiling),length=info.film.minutes;
  const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
  const slots=run.times.map(mins);
  requireLab(slots.every((n,i)=>n+length<=1440&&(!i||n-slots[i-1]>=length)),'Los horarios se empalman o terminan después de medianoche.');
  for(const other of s.shows){
   if(other.id===id||other.room!==g.room||other.start>run.end||other.end<run.start)continue;
   const grant=item(s.grants,other.grant),context=details(s,grant);
   if(context.site!==site||!eligible(s,grant,today))continue;
   requireLab(!other.times.some(t=>slots.some(n=>n<mins(t)+context.film.minutes&&mins(t)<n+length)),'Ya hay una función en esa sala y horario.');
   if(context.film.id===info.film.id)requireLab(false,'Edita el periodo existente para agrupar los horarios de la misma película y sala.');
  }
  const row={id:id||key,grant:g.id,price,...run};
  if(old)Object.assign(old,row);else s.shows.push(row);
  return;
 }
 if(op==='accept'){
  const o=item(s.offers,id);
  requireLab(o.alias===alias&&!o.accepted,'Revisa la sede y la propuesta.',403);o.accepted=true;return;
 }
 requireLab(central,'Solo Coordinación puede realizar este cambio.',403);
 if(op==='venue'||op==='createVenue')return saveVenue(s,site,p);
 if(op==='offer'){
  const film=p.film?item(s.films,p.film):{title:cleanLab(p.title,100),minutes:integer(p.minutes,360,1),year:integer(p.year,2199,1888),id:key};
  if(!p.film)s.films.push(film);
  const cycle=cleanLab(p.cycle,80);
  requireLab(!s.offers.some(o=>o.alias===alias&&o.cycle===cycle&&o.film===film.id),'Esta propuesta ya existe.');
  s.offers.push({id:key,alias,film:film.id,cycle,accepted:false});return;
 }
 if(op==='license'){
  const o=item(s.offers,p.offer);
  requireLab(o.alias===alias&&o.accepted&&venueRooms(site).includes(p.room)&&editions.includes(p.version),'Revisa la aceptación, sala y versión.');
  period(p.start,p.end);
  s.grants.push({id:key,offer:o.id,room:p.room,version:p.version,start:p.start,end:p.end,quota:integer(p.quota,1830,1),ceiling:integer(p.ceiling,5000),active:true});return;
 }
 if(op==='revoke'){
  const g=item(s.grants,id);
  requireLab(details(s,g).site===site);g.active=false;return;
 }
 if(op==='draft'){
  const draft={kind:p.kind,starts:p.starts,ends:p.ends,alias:p.scope,film:p.film};
  period(p.starts,p.ends);
  requireLab(formats.includes(p.kind)&&(p.scope===''||s.sites.some(v=>v.alias===p.scope)));
  if(p.film)item(s.films,p.film);
  for(const [k,n] of Object.entries(limits))draft[k]=cleanLab(p[k],n,['tags','credits','sources'].includes(k));
  if(id)item(s.texts,id).draft=draft;else s.texts.unshift({id:key,draft,live:null});
  return;
 }
 if(op==='publish'||op==='withdraw'){
  const t=item(s.texts,id);t.live=op==='publish'?t.draft:null;return;
 }
 requireLab(false,'Acción desconocida.');
}
function projection(s,profile,today,selected){
 const cards=[];let next=null;
 for(const x of s.shows){
  const g=item(s.grants,x.grant),{film,site}=details(s,g);
  if(site!==profile||!eligible(s,g,today))continue;
  if(x.start>selected&&(!next||x.start<next))next=x.start;
  if(x.start<=selected&&x.end>=selected)cards.push({room:x.room,times:x.times,price:x.price,version:g.version,title:film.title,minutes:film.minutes,year:film.year});
 }
 cards.sort((a,b)=>a.times[0].localeCompare(b.times[0]));
 const {alias,name,club,address,zone}=profile;
 return {profile:{alias,name,club,address,zone},today,selected,cards,next:cards.length?null:next,days:[0,1,2].map(i=>nextDay(today,i))};
}
function audienceLab(s,today,when){
 if(when==='cultura'){
  const sites=s.sites.map(({alias,name})=>({alias,name}));
  const readings=s.texts.flatMap(({live})=>{
   if(!live||live.starts>today||live.ends<today)return [];
   const {alias,film,...story}=live,f=film&&item(s.films,film);
   return [{...story,film:f?.title||'',year:f?.year||'',sites:alias?[alias]:sites.map(v=>v.alias)}];
  });
  return {when,sites,readings};
 }
 const date=['0','1','2'].includes(when)?nextDay(today,+when):when;
 requireLab(screeningDate(date));
 return {when,sites:s.sites.map(v=>{
  const {profile,cards,next}=projection(s,v,today,date);
  return {...profile,date,cards,next};
 })};
}
