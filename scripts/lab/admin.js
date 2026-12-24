function adminLab(s,rev,today,q,minute,assigned){
 const alias=q.get('sede')||'horizonte',v=s.sites.find(x=>x.alias===alias);
 requireLab(v,'Sede desconocida.',404);
 const central=q.get('perfil')!=='sede',role=central?'central':alias;
 const tabs={agenda:'Cartelera',catalog:'Catálogos',offers:'Distribución',licenses:'Derechos',culture:'Cultura',venues:'Sedes',observatorio:'Observatorio'};
 if(!central){delete tabs.culture;delete tabs.catalog}
 const tab=q.get('vista')||'agenda';
 requireLab(Object.hasOwn(tabs,tab)||(tab==='rooms'&&central));
 const heading=tab==='rooms'?'Salas':tabs[tab];
 const route=(view=tab,site=alias,admin=central)=>'/?sede='+site+'&amp;perfil='+(admin?'central':'sede')+'&amp;vista='+view;
 const link=(href,label,cls='')=>'<a class="'+cls+'" href="'+href+'">'+esc(label)+'</a>';
 const field=(name,label,value='',type='text',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
 const hidden=(k,a)=>`<input type="hidden" name="${k}" value="${esc(a)}">`;
 const select=(name,label,opts,value)=>`<label>${label}<select name="${name}">${opts.map(([id,title])=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(title)}</option>`).join('')}</select></label>`;
 const form=(op,fields,button,id='',danger=false)=>`<form method="post" action="/guardar" ${danger?'data-confirm="¿'+esc(button)+'? Esta acción modifica solo el laboratorio."':''}>
 ${Object.entries({op,role,alias,id,rev,tab}).map(([k,a])=>hidden(k,a)).join('')}${fields}
 <button class="${danger?'remove':'primary'}">${button}</button></form>`;
 const options=list=>list.filter(enabled).map(x=>[x.id,x.name]);
 const filmOptions=s.films.filter(enabled).map(f=>[f.id,f.title+' · '+f.year]);
 const cycleOptions=options([...s.cycles].sort((a,b)=>(a.order||0)-(b.order||0)));
 const checkbox=(name,label,value,checked=false)=>`<label class="check"><input type="checkbox" name="${name}" value="${esc(value)}" ${checked?'checked':''}>${esc(label)}</label>`;
 const catalogLink=(kind,label)=>link(route('catalog')+'&amp;tipo='+kind,label,'text');
 const range=(x={},a='start',b='end')=>`<div class="pair">${field(a,'Desde',x[a]||today,'date','required')}${field(b,'Hasta',x[b]||nextDay(today,14),'date','required')}</div>`;
 const offers=s.offers.filter(o=>o.alias===alias);
 const grants=s.grants.filter(g=>details(s,g).site===v);
 const active=grants.filter(g=>eligible(s,g,today)&&!v.paused&&!roomFor(v,g.room)?.paused);
 const schedule=s.shows.filter(x=>grants.some(g=>g.id===x.grant));
 const path='/cartelera/'+alias+'/';
 const grantLabel=g=>[details(s,g).film.title,details(s,g).film.year,roomTitle(v,g.room),g.version].join(' · ');
 const current=projection(s,v,today,today);
 const dateText=x=>pretty(x.start)+' – '+pretty(x.end)+' '+x.end.slice(0,4);
 const editing=q.get('editar');
 const intro=(title,text)=>'<h2>'+esc(title)+'</h2><p>'+esc(text)+'</p>';
 const empty=text=>'<div class="box">'+esc(text)+'</div>';
 const hint=assigned?'':link(route(tab,alias,true),'Cambiar a Coordinación →','text');
 let list='',editor='',action='',menu='';
 const observing=tab==='observatorio';
 const helpers={field,select,link,hidden,form,route,editing,today};
 if(tab==='catalog'){
  ({list,editor,action,menu}=catalogView(s,q,helpers));
 }else if(tab==='rooms'){
  ({list,editor,action}=roomView(v,helpers));
 }else if(observing){
  list=obsPanel(s,rev,today,q,minute,{link,field,select,hidden},assigned);
 }else if(tab==='agenda'){
  action=link(route()+'&amp;editar=nuevo#editor','＋ Programar función','primary');
  const row=editing&&editing!=='nuevo'?item(schedule,editing):null;
  const choices=active.map(g=>[g.id,grantLabel(g)+' · hasta '+pretty(g.end)+' · máx. $'+g.ceiling]);
  if(row&&!active.some(g=>g.id===row.grant))choices.unshift(['','Selecciona un permiso vigente']);
  const ordered=[...schedule].sort((a,b)=>(b.end>=today)-(a.end>=today)||a.start.localeCompare(b.start)||a.times[0].localeCompare(b.times[0]));
  list=ordered.map(x=>{
   const g=item(grants,x.grant),{film,offer}=details(s,g);
   const inPeriod=x.start<=today&&today<=x.end,slots=inPeriod?timesOn(x,today):x.times;
   const status=v.paused||roomFor(v,g.room)?.paused?'Suspendida':!eligible(s,g,today)?'Sin permiso':x.end<today?'Finalizada':x.start>today?'Programada':slots.length?'En cartelera':'Sin función hoy';
   const edit=route()+'&amp;editar='+x.id+'#editor';
   return `<article class="box movie">${film.poster?'<div class="poster"><img alt="" src="'+esc(film.poster)+'"></div>':'<div class="poster art'+s.films.indexOf(film)%3+'" aria-hidden="true"><i></i><b>'+esc(film.title)+'</b></div>'}
    <div class="info"><small>${esc(offer.cycle)} · ${status}</small><h2>${esc(film.title)}</h2>
    <p>${film.year} · ${film.minutes} min · ${esc(g.version)}</p>
    <div class="slots"><strong>${esc(roomTitle(v,g.room))}</strong>${slots.map(t=>'<time>'+t+'</time>').join('')}</div>
    <p>${dateText(x)} · ${x.rate?esc(x.rate)+' · ':''}<b>${x.price?money(x.price):'Entrada libre'}</b></p>
    ${x.weekdays.length!==7||x.excludedDates.length||Object.keys(x.changes||{}).length?'<p>Calendario personalizado · '+datesOn(x).length+' días</p>':''}</div>
    ${link(edit,'Editar','outline')}</article>`;
  }).join('')||empty('Aún no hay funciones. Acepta una película y asigna derechos para programarla.');
  if(editing){
   editor=intro(row?'Editar función':'Programar función','Elige los días del periodo. Para una sola jornada usa la misma fecha de inicio y fin.');
   if(choices.length)editor+=form('show',select('grant','Película, sala y permiso',choices,row?.grant)+range(row||{})+
    field('times','Horarios en formato de 24 horas',row?.times.join(', ')||'17:00, 19:30','text','required maxlength="40"')+
    '<p>De 1 a 5 horarios separados por comas.</p>'+calendarFields(row,hidden)+
    select('tariff','Tarifa',[...(row?.tariff?[['keep','Conservar '+row.rate+' · '+money(row.price)]]:[]),['','Precio manual'],...s.tariffs.filter(enabled).map(t=>[t.id,t.name+' · '+money(t.price)])],row?.tariff?'keep':'')+
    (row&&(s.attendance||[]).some(r=>r.run===row.id)?checkbox('keepHistory','Conservar por separado las asistencias de funciones sustituidas','yes'):'')+field('price','Precio en pesos · 0 para entrada libre',row?.price||0,'number','required min="0"'),row?'Guardar cambios':'Guardar función',row?.id);
   else editor+=link(route('licenses'),'Revisar derechos →','text');
   editor+=link(route(),'Cancelar','text');
   if(row)editor+=form('remove','','Retirar periodo',row.id,true);
  }else{
   editor=`<div class="feature"><small>Hoy · ${pretty(today)}</small><h2>${esc(v.name)}</h2><b>${current.cards.reduce((n,c)=>n+c.times.length,0)} funciones</b>
   ${link(path+'lobby/','Abrir lobby ↗','light')}</div>
   <div class="stack">${link(path,'Cartelera de la sede ↗')}${link('/red/','Aplicación de la red ↗')}${link('/red/#dia=cultura','Lecturas y actividades ↗')}</div>
   <p>Para probar un cambio, abre el lobby en otra pestaña y edita un horario aquí. El lobby consulta la cartelera cada 30 segundos.</p>`;
  }
 }else if(tab==='offers'){
  list=offers.map(o=>`<article class="box"><small>${esc(o.cycle)}</small><h2>${esc(item(s.films,o.film).title+' · '+item(s.films,o.film).year)}</h2>${o.closed?(o.closed==='decline'?'Rechazada':'Retirada'):o.accepted?link(route('licenses'),'Aceptada · Ver derechos →','text'):'<div class="bar">'+form('accept','','Aceptar en esta sede',o.id)+form('decline','','Rechazar',o.id,true)+(central?form('recall','','Retirar propuesta',o.id,true):'')+'</div>'}</article>`).join('')||empty('Sin propuestas.');
  editor=intro('Proponer una película','La sede acepta la propuesta antes de que Coordinación autorice la exhibición.');
  editor+=central?form('offer',select('film','Película',[['','Crear película'],...filmOptions],q.get('obra')||'')+
    '<div id="newfilm">'+field('title','Título')+'<div class="pair">'+field('year','Año',today.slice(0,4),'number')+field('minutes','Duración en minutos',90,'number')+'</div></div>'+select('cycleId','Ciclo',[['','Crear ciclo al enviar'],...cycleOptions],'')+
    field('cycle','Nombre si el ciclo es nuevo','','text','maxlength="80"')+
    '<fieldset><legend>Destinos</legend>'+hidden('targets','')+s.sites.filter(x=>!x.paused).map(x=>checkbox('targets',x.name,x.alias,x===v)).join('')+'</fieldset>',
    'Enviar propuesta')+catalogLink('films','Consultar películas →'):hint;
 }else if(tab==='licenses'){
  list=grants.map(g=>`<article class="box"><small>${g.active?(g.end<today?'Vencido':g.start>today?'Próximo':'Vigente'):'Revocado'}</small><h2>${esc(grantLabel(g))}</h2><p>${dateText(g)}</p>
  <p>${used(s,g.id)} de ${g.quota} funciones · Precio máximo ${money(g.ceiling)}</p>
  ${central?'<p>'+esc([g.distributor&&item(s.distributors,g.distributor).name,g.reference,g.terms].filter(Boolean).join(' · '))+'</p>':''}
  ${central&&g.active?form('revoke','','Revocar permiso',g.id,true):''}</article>`).join('')||empty('Sin permisos.');
  const accepted=offers.filter(o=>o.accepted).map(o=>[o.id,item(s.films,o.film).title+' · '+item(s.films,o.film).year+' · '+o.cycle]);
  editor=intro('Nuevo permiso','Al revocarlo, las funciones asociadas dejan de mostrarse en la cartelera de ensayo.');
  editor+=!central?hint:!accepted.length?link(route('offers'),'Aceptar una propuesta →'):form('license',select('offer','Película y ciclo',accepted)+select('room','Sala',venueRooms(v).map(h=>[h,roomTitle(v,h)]))+select('version','Versión',editions.map(e=>[e,e]))+range()+
   select('distributor','Distribuidor o titular',[['','Sin asignar'],...options(s.distributors)])+
   field('reference','Referencia de autorización','','text','maxlength="160"')+
   '<label>Condiciones de exhibición<textarea name="terms" maxlength="600"></textarea></label>'+field('quota','Límite de funciones',75,'number','min="1" required')+field('ceiling','Precio máximo en pesos',60,'number','min="0" required'),'Autorizar en el laboratorio');
 }else if(tab==='culture'){
  list=s.texts.map(t=>`<article class="box"><small>${esc(t.draft.kind)} · ${!t.live?'Borrador':JSON.stringify(t.live)===JSON.stringify(t.draft)?'Publicado según vigencia':'Cambios sin publicar'}</small>
   <h2>${esc(t.draft.title)}</h2><p>${esc(t.draft.author)} · ${t.draft.starts} / ${t.draft.ends}</p>
   <div class="bar">${link(route()+'&amp;editar='+t.id+'#editor','Editar','outline')}${form('publish','','Publicar en ensayo',t.id)}${t.live?form('withdraw','','Retirar lectura',t.id,true):''}</div></article>`).join('');
  const t=editing?item(s.texts,editing).draft:{};
  const preserve=(rows,key,options)=>{
   const ref=rows.find(x=>x.id===key&&x.archived);
   return ref?[[ref.id,(ref.title||ref.name)+' · Archivado'],...options]:options;
  };
  action=link('/red/#dia=cultura','Ver lecturas ↗','outline');
  editor='<h2>'+(editing?'Editar lectura':'Nueva lectura')+'</h2>'+form('draft',select('kind','Formato',formats.map(k=>[k,k]),t.kind)+
   select('scope','Destino',[['','Toda la red'],...s.sites.map(x=>[x.alias,x.name])],t.alias)+select('film','Obra',[['','Sin película'],...preserve(s.films,t.film,filmOptions)],t.film)+
   select('cycleId','Ciclo',[['','Sin ciclo'],...preserve(s.cycles,t.cycleId,cycleOptions)],t.cycleId)+
   '<details '+(t.date||t.place?'open':'')+'><summary>Fecha y lugar de la actividad</summary><div class="pair">'+field('date','Fecha',t.date,'date')+field('hour','Hora',t.hour,'time')+'</div>'+
   field('place','Lugar',t.place)+field('signup','Inscripción HTTPS',t.signup,'url')+'</details><p>Vigencia de la publicación</p>'+
   range(t,'starts','ends')+Object.entries({title:'Título',author:'Autoría',body:'Texto',credits:'Créditos',tags:'Temas',sources:'Fuentes'}).map(([k,l])=>k==='body'?`<label>Texto<textarea rows="6" maxlength="${limits.body}" name="body" required>${esc(t.body)}</textarea></label>`:field(k,l,t[k],'text','maxlength="'+limits[k]+'" '+(['title','author'].includes(k)?'required':''))).join(''),'Guardar borrador',editing||'')+(editing?link(route(),'Cancelar','text'):'');
 }else{
  const creating=central&&editing==='nueva';
  if(central)action=link(route()+'&amp;editar=nueva#editor','Dar de alta sede','primary');
  list=[v,...s.sites.filter(x=>x!==v)].map(x=>{
   const rooms=allRooms(x).map(r=>r.name+(r.capacity?' · '+r.capacity+' lugares':'')+(r.paused?' · Suspendida':''));
   const url='/cartelera/'+x.alias+'/';
   return `<article class="box venueCard"><small>${x.paused?'Suspendida · ':''}${esc(x.club)}</small><h2>${esc(x.name)}</h2><p>${esc(x.address)}</p>
    <div class="slots">${rooms.map(text=>'<span>'+esc(text)+'</span>').join('')}</div>
    <div class="bar">${link(route('agenda',x.alias,false),'Administrar sede','primary')}${central?link(route(tab,x.alias)+'#editor','Editar','outline'):''}
    ${central?link(route('rooms',x.alias),'Salas','outline'):''}
    ${x.paused?'':link(url,'Ver cartelera ↗','text')+link(url+'lobby/','Abrir lobby ↗','text')}</div>${x.paused?'':installLinks(venueApp(x.alias),'Aplicación y QR de la sede')}</article>`;
  }).join('');
  list+=installLinks('/red/?app=1','Aplicación y QR de toda la red');
  const x=creating?{}:v;
  const capacity=(i,required)=>field(i?'second':'first','Aforo de '+(x.rooms?.[i]?.name?esc(x.rooms[i].name):'Sala '+(i+1))+(required?'':' (opcional)'),x.capacities?.[i]??'','number','min="1" max="100000" '+(required?'required':''));
  editor=intro(creating?'Nueva sede':'Datos de la sede',creating?'Usa datos ficticios. La sede comenzará sin funciones ni permisos.':'El nombre y la ubicación se actualizan en la cartelera y el lobby.');
  if(!central)editor+=hint;
  else editor+=form(creating?'createVenue':'venue',
   field('name','Nombre de la sede',x.name,'text','required maxlength="55"')+
   select('clubId','Cineclub o institución',[['','Nuevo cineclub'],...options(s.clubs)],x.clubId)+
   field('club','Nombre del cineclub nuevo','','text','maxlength="80"')+
   select('manager','Responsable de ensayo',[['','Sin asignar'],...options(s.people.filter(r=>r.duty!=='operator'))],x.manager)+
   field('contact','Contacto público de ensayo',x.contact)+field('map','Enlace HTTPS al mapa',x.map,'url')+field('logo','Enlace HTTPS al logotipo',x.logo,'url')+
   brandingFields(x,field,select)+field('address','Ubicación',x.address,'text','maxlength="110" '+(creating?'required':''))+
   (creating?field('slug','Identificador del enlace (opcional)','','text','maxlength="50" placeholder="ejemplo-centro"')+'<p>Si lo dejas vacío, se genera a partir del nombre. El enlace será permanente.</p>':'<p>Enlace fijo · '+esc(path)+'</p>')+
   capacity(0,creating||!!x.capacities?.[0])+capacity(1,!!x.capacities?.[1])+
   '<p>Horario de Puebla. '+(creating||x.capacities?.length===1?'Deja el segundo aforo vacío si solo hay una sala.':'Configura las salas por separado en Salas.')+'</p>',
   creating?'Crear sede':'Guardar sede')+(creating?link(route(),'Cancelar','text'):link(route('offers'),'Ir a Distribución →','text')+form('pauseSite','',v.paused?'Reactivar sede':'Suspender sede','',true));

 }
 return `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${heading} · Laboratorio Cinema CCU</title><link rel="stylesheet" href="/lab.css"><script defer src="/lab.js"></script></head>
 <body><header><div class="bar"><img src="/red/ccu.png" width="44" height="44" alt=""><b>Cinema CCU</b><small>Laboratorio privado</small></div>
 <div class="bar">${assigned?'':link(route(central&&['culture','catalog','rooms'].includes(tab)?'agenda':tab,alias,!central),central?'Coordinación ⇄':'Perfil de sede ⇄','outline')}${link('/red/','Ver la red ↗','text')}</div></header>
 <nav>${Object.entries(tabs).map(([k,l])=>link(route(k),l,tab===k?'active':'')).join('')}</nav>
 <main>${(observing&&central)||tab==='catalog'?'':`<div class="bar venues">${s.sites.map(x=>link(route(tab,x.alias),x.name,alias===x.alias?'selected':'')).join('')}</div>`}
 <section class="heading"><h1>${observing?'Observatorio de públicos':heading}<em>.</em></h1>${action}</section>
 ${menu}<div role="status" id="status">${q.has('guardado')?'Cambio guardado en el laboratorio.':''}</div>
 ${observing?list:`<div class="layout"><section class="list">${list}</section><aside class="box" id="editor" tabindex="-1">${editor}</aside></div>`}
 <footer>Datos ficticios · Revisión ${rev} · ${link(observing?'/?'+esc(q.toString()):route(),'Actualizar')}</footer></main></body></html>`;
}
