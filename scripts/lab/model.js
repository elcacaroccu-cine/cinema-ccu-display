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
function venueKey(text){
 return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function venueRooms(site){return site.rooms?site.rooms.filter(r=>!r.paused).map(r=>r.id):halls.slice(0,site.capacities?.length??halls.length)}
function saveVenue(s,site,p){
 const creating=p.op==='createVenue';
 const name=cleanLab(p.name,55),address=cleanLab(p.address,110,!creating);
 const owner=p.clubId?available(s.clubs,p.clubId):ensureName(s.clubs,cleanLab(p.club??(creating?'':site.club),80),()=>crypto.randomUUID());
 requireLab(enabled(owner),'Ese cineclub está archivado.');
 if(p.manager)requireLab(available(s.people,p.manager).duty!=='operator','Selecciona un responsable.');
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
 const fields={...brandData(p,creating?null:site),alias,name,address,club:owner.name,clubId:owner.id,capacities,manager:p.manager??(creating?'':site.manager||''),
  contact:cleanLab(p.contact??(creating?'':site.contact||''),140,true),map:linkValue(p.map??(creating?'':site.map)),logo:linkValue(p.logo??(creating?'':site.logo))};
 if(!creating&&site.rooms){
  site.rooms.forEach((r,i)=>r.capacity=capacities[i]);
  if(site.rooms.length===1&&capacities[1])site.rooms.push({id:halls[1],name:halls[1],capacity:capacities[1]});
 }
 if(creating)s.sites.push({...fields,zone:'America/Mexico_City'});
 else Object.assign(site,fields);
 return alias;
}
function saveLab(s,p,today){
 const {op,alias,role,id}=p;
 const central=role==='central',site=s.sites.find(t=>t.alias===alias);
 requireLab(site&&(central||role===alias),'Perfil de ensayo no válido.',403);
 const key=crypto.randomUUID();
 prepareCatalogs(s);
 if(op==='show'||op==='remove')return saveRun(s,site,p,today,key);
 if(op==='decline'||op==='recall'){
  const offer=item(s.offers,id);
  requireLab(offer.alias===alias&&!offer.closed&&!offer.accepted&&(op==='decline'||central),'La propuesta ya no está pendiente.',403);
  offer.closed=op;return;
 }
 if(op==='accept'){
  const o=item(s.offers,id);
  requireLab(o.alias===alias&&!site.paused&&!o.closed&&!o.accepted,'Revisa la sede y la propuesta.',403);o.accepted=true;return;
 }
 requireLab(central,'Solo Coordinación puede realizar este cambio.',403);
 if(op==='venue'||op==='createVenue')return saveVenue(s,site,p);
 if(op==='offer')return saveOffer(s,p);
 if(op==='catalog'||op==='toggleEntry')return saveCatalog(s,p);
 if(op==='room'||op==='pauseRoom')return saveRoom(site,p);
 if(op==='pauseSite'){
  if(site.paused)available(s.clubs,site.clubId);
  site.paused=!site.paused;return;
 }
 if(op==='license'){
  const o=item(s.offers,p.offer);
  requireLab(!site.paused&&o.alias===alias&&o.accepted&&venueRooms(site).includes(p.room)&&editions.includes(p.version),'Revisa la aceptación, sala y versión.');
  period(p.start,p.end);
  if(p.distributor)available(s.distributors,p.distributor);
  available(s.films,o.film);available(s.cycles,o.cycleId);
  s.grants.push({id:key,distributor:p.distributor||'',reference:cleanLab(p.reference||'',160,true),terms:cleanLab(p.terms||'',600,true),offer:o.id,room:p.room,version:p.version,start:p.start,end:p.end,quota:integer(p.quota,1830,1),ceiling:integer(p.ceiling,5000),active:true});return;
 }
 if(op==='revoke'){
  const g=item(s.grants,id);
  requireLab(details(s,g).site===site);g.active=false;return;
 }
 if(op==='draft'){
  const draft={kind:p.kind,starts:p.starts,ends:p.ends,alias:p.scope,film:p.film};
  period(p.starts,p.ends);
  requireLab(formats.includes(p.kind)&&(p.scope===''||s.sites.some(v=>v.alias===p.scope)));
  const previous=id&&item(s.texts,id).draft;
  if(p.film&&p.film!==previous?.film)available(s.films,p.film);
  if(p.cycleId&&p.cycleId!==previous?.cycleId)available(s.cycles,p.cycleId);
  draft.cycleId=p.cycleId||'';
  draft.place=cleanLab(p.place||'',120,true);
  draft.hour=p.hour||'';draft.date=p.date||'';draft.signup=linkValue(p.signup);
  requireLab(!draft.hour||/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.hour),'Horario inválido.');
  requireLab(!draft.date||screeningDate(draft.date),'Fecha inválida.');
  for(const [k,n] of Object.entries(limits))draft[k]=cleanLab(p[k],n,['tags','credits','sources'].includes(k));
  if(id)item(s.texts,id).draft=draft;else s.texts.unshift({id:key,draft,live:null});
  return;
 }
 if(op==='publish'||op==='withdraw'){
  const t=item(s.texts,id);t.live=op==='publish'?t.draft:null;return;
 }
 requireLab(false,'Acción desconocida.');
}
function audienceLab(s,today,when){
 if(when==='cultura'){
  const sites=s.sites.filter(x=>!x.paused).map(({alias,name})=>({alias,name}));
  const readings=s.texts.flatMap(({live})=>{
   if(!live||live.starts>today||live.ends<today)return [];
   const {alias,film,cycleId,...story}=live,f=film&&item(s.films,film);
   if(alias&&!sites.some(x=>x.alias===alias))return [];
   return [{...story,cycle:cycleId?item(s.cycles,cycleId).name:'',film:f?.title||'',year:f?.year||'',sites:alias?[alias]:sites.map(v=>v.alias)}];
  });
  return {when,sites,readings};
 }
 const date=['0','1','2'].includes(when)?nextDay(today,+when):when;
 requireLab(screeningDate(date));
 return {when,sites:s.sites.filter(x=>!x.paused).map(v=>{
  const {profile,cards,next}=projection(s,v,today,date);
  const brand={tone:v.tone||'carmesi',intro:v.intro||'',icon:v.iconTag?appIconUrl(v,192):''};
  return {...profile,brand,date,cards,next};
 })};
}
