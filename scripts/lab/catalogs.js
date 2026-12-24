const catalogs={
 films:['Películas','película'],cycles:['Ciclos','ciclo'],clubs:['Cineclubes','cineclub'],
 distributors:['Distribuidores','distribuidor'],people:['Responsables','responsable'],tariffs:['Tarifas','tarifa']
};
const enabled=row=>!row.archived;
function available(rows,id){
 const value=item(rows,id);requireLab(enabled(value),'Ese registro está archivado. Reactívalo para volver a utilizarlo.');return value;
}
function catalogKey(text){
 return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{Letter}\p{Number}]+/gu,' ').trim();
}
function linkValue(value){
 const input=cleanLab(value??'',600,true);
 if(!input)return '';
 let url;
 try{url=new URL(input)}catch{}
 requireLab(url?.protocol==='https:'&&!url.username&&!url.password,'Usa una dirección HTTPS válida.');
 return url.href;
}
function ensureName(rows,name,create){
 const normalized=catalogKey(name);
 requireLab(normalized,'Escribe un nombre válido.');
 const found=rows.find(x=>catalogKey(x.name)===normalized);
 if(found)return found;
 const entry={id:create(),name};
 rows.push(entry);return entry;
}
// v3 has text references only. Deterministic IDs keep forms valid until the first write.
function prepareCatalogs(s){
 for(const k of Object.keys(catalogs))s[k]??=[];
 for(const [rows,list,prop] of [[s.sites,s.clubs,'club'],[s.offers,s.cycles,'cycle']]){
  for(const row of rows){
   const ref=prop+'Id';
   if(!row[ref]){
    // Keep distinct spellings and punctuation from earlier free-text forms.
    let c=list.find(entry=>entry.name===row[prop]);
    if(!c){c={id:prop+'-'+list.length,name:row[prop]};list.push(c)}
    row[ref]=c.id;
   }
   row[prop]=item(list,row[ref]).name;
  }
 }
 for(const record of s.attendance||[]){
  if(record.run)continue;
  const candidates=s.shows.filter(x=>{
   if(x.room!==record.room||!timesOn(x,record.date).includes(record.time))return false;
   const {site,film}=details(s,item(s.grants,x.grant));
   return site.alias===record.alias&&film.id===record.film;
  });
  const match=candidates.length===1&&candidates[0];
  record.run=match?.id||'legacy';record.permit=match?.grant||'legacy';
 }
 return s;
}
function saveFilm(s,p,id){
 const title=cleanLab(p.title),year=integer(p.year,2199,1888),minutes=integer(p.minutes,360,1);
 const norm=catalogKey(title);
 requireLab(norm,'Escribe un título válido.');
 requireLab(!s.films.some(f=>f.id!==id&&catalogKey(f.title)===norm&&f.year===year),'Ya existe esa película y año. Selecciona su ficha en Películas.');
 const tmdb=cleanLab(p.tmdb||'',12,true);
 requireLab(!tmdb||/^[1-9]\d*$/.test(tmdb),'Indica el número de la ficha de TMDB.');
 requireLab(!tmdb||!s.films.some(f=>f.id!==id&&f.tmdb===tmdb),'Esa ficha de TMDB ya existe.');
 const trailer=linkValue(p.trailer);
 requireLab(!trailer||eventYoutubeId(trailer)||/^https:\/\/(?:www\.)?vimeo\.com\/\d+\/?$/.test(trailer),'Usa una liga válida de YouTube o Vimeo.');
 const fields={title,year,minutes,tmdb,trailer,poster:linkValue(p.poster),rating:cleanLab(p.rating||'',20,true),
  synopsis:cleanLab(p.synopsis||'',2000,true),awards:cleanLab(p.awards||'',800,true)};
 if(!id){
  const f={id:crypto.randomUUID(),...fields};s.films.push(f);return f;
 }
 const film=item(s.films,id),changed=film.minutes!==minutes;
 Object.assign(film,fields);
 if(changed)for(const run of s.shows){
  const grant=item(s.grants,run.grant);
  if(grant.active&&details(s,grant).film===film)checkTiming(s,run,run.id);
 }
 return film;
}
function saveCatalog(s,p){
 const {kind,id}=p;
 requireLab(Object.hasOwn(catalogs,kind));
 const list=s[kind],old=id&&item(list,id);
 if(p.op==='toggleEntry'){
  requireLab(old);
  if(!old.archived){
   if(kind==='clubs')requireLab(!s.sites.some(v=>v.clubId===id&&!v.paused),'Reasigna o suspende primero las sedes activas.');
   if(kind==='people')requireLab(!s.sites.some(v=>v.manager===id),'Reasigna al responsable antes de archivarlo.');
  }
  old.archived=!old.archived;return;
 }
 if(kind==='films'){saveFilm(s,p,id);return}
 const name=cleanLab(p.name,80),norm=catalogKey(name);
 requireLab(norm&&!list.some(x=>x!==old&&catalogKey(x.name)===norm),'Ese nombre ya está registrado. Revisa también los archivados.');
 const fields={name};
 if(kind==='people'&&!old){
  fields.identification=idKindOf(p,false,requireLab);
  requireLab(!p.duty||['manager','operator'].includes(p.duty));fields.duty=p.duty||'manager';
 }
 if(kind==='tariffs')fields.price=integer(p.price,5000);
 if(kind==='cycles'){
  fields.start=p.start||'';fields.end=p.end||'';
  if(fields.start||fields.end)period(fields.start,fields.end);
  fields.description=cleanLab(p.description||'',700,true);
  fields.image=linkValue(p.image);
  fields.order=integer(p.order||0,9999);
 }
 if(kind==='distributors'||kind==='people')fields.note=cleanLab(p.note||'',240,true);
 if(old)Object.assign(old,fields);else list.push({id:crypto.randomUUID(),...fields});
 prepareCatalogs(s);
}
function saveOffer(s,p){
 const f=p.film?available(s.films,p.film):saveFilm(s,p);
 const cycle=p.cycleId?available(s.cycles,p.cycleId):ensureName(s.cycles,cleanLab(p.cycle,80),()=>crypto.randomUUID());
 requireLab(enabled(cycle),'El ciclo está archivado.');
 const targets=p.targets!==undefined?p.targets.split(','):[p.alias];
 requireLab(targets.length&&new Set(targets).size===targets.length,'Revisa las sedes seleccionadas.');
 for(const alias of targets){
  requireLab(s.sites.some(v=>v.alias===alias&&!v.paused),'Elige al menos una sede activa.');
  requireLab(!s.offers.some(o=>o.alias===alias&&o.cycleId===cycle.id&&o.film===f.id&&!o.closed),'Ya existe una propuesta para ese ciclo, película y sede. No se realizó el envío.');
  s.offers.push({id:crypto.randomUUID(),alias,film:f.id,cycleId:cycle.id,cycle:cycle.name,accepted:false});
 }
}
function roomFor(site,room){return site.rooms?.find(x=>x.id===room)}
function roomTitle(site,room){return roomFor(site,room)?.name||room}
function allRooms(site){
 return site.rooms??venueRooms(site).map((id,i)=>({id,name:id,capacity:site.capacities?.[i]??null}));
}
function saveRoom(site,p){
 const rooms=site.rooms??=allRooms(site);
 const old=p.id&&item(rooms,p.id);
 if(p.op==='pauseRoom'){
  requireLab(old);
  requireLab(old.paused||rooms.some(r=>r!==old&&!r.paused),'Conserva al menos una sala disponible.');
  old.paused=!old.paused;return;
 }
 const name=cleanLab(p.name,55),capacity=integer(p.capacity,100000,1);
 requireLab(catalogKey(name)&&!rooms.some(r=>r!==old&&catalogKey(r.name)===catalogKey(name)),'Elige un nombre de sala distinto.');
 if(old)Object.assign(old,{name,capacity});
 else rooms.push({id:'Sala '+(rooms.length+1),name,capacity});
 site.capacities=rooms.map(r=>r.capacity);
}
