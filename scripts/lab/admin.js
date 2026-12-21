function adminLab(s,rev,today,q,minute){
 const alias=q.get('sede')||'horizonte',v=s.sites.find(x=>x.alias===alias);
 requireLab(v,'Sede desconocida.',404);
 const central=q.get('perfil')!=='sede',role=central?'central':alias;
 const tabs={agenda:'Cartelera',offers:'Distribución',licenses:'Derechos',culture:'Cultura',venues:'Sedes',observatorio:'Observatorio'};
 if(!central)delete tabs.culture;
 const tab=q.get('vista')||'agenda';
 requireLab(Object.hasOwn(tabs,tab));
 const route=(view=tab,site=alias,admin=central)=>'/?sede='+site+'&amp;perfil='+(admin?'central':'sede')+'&amp;vista='+view;
 const link=(href,label,cls='')=>'<a class="'+cls+'" href="'+href+'">'+esc(label)+'</a>';
 const field=(name,label,value='',type='text',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
 const hidden=(k,a)=>`<input type="hidden" name="${k}" value="${esc(a)}">`;
 const select=(name,label,opts,value)=>`<label>${label}<select name="${name}">${opts.map(([id,title])=>`<option value="${esc(id)}" ${id===value?'selected':''}>${esc(title)}</option>`).join('')}</select></label>`;
 const form=(op,fields,button,id='',danger=false)=>`<form method="post" action="/guardar" ${danger?'data-confirm="¿'+esc(button)+'? Esta acción modifica solo el laboratorio."':''}>
 ${Object.entries({op,role,alias,id,rev,tab}).map(([k,a])=>hidden(k,a)).join('')}${fields}
 <button class="${danger?'remove':'primary'}">${button}</button></form>`;
 const filmOptions=s.films.map(f=>[f.id,f.title]);
 const range=(x={},a='start',b='end')=>`<div class="pair">${field(a,'Desde',x[a]||today,'date','required')}${field(b,'Hasta',x[b]||nextDay(today,14),'date','required')}</div>`;
 const offers=s.offers.filter(o=>o.alias===alias);
 const grants=s.grants.filter(g=>details(s,g).site===v);
 const active=grants.filter(g=>eligible(s,g,today));
 const schedule=s.shows.filter(x=>grants.some(g=>g.id===x.grant));
 const path='/cartelera/'+alias+'/';
 const grantLabel=g=>[details(s,g).film.title,g.room,g.version].join(' · ');
 const current=projection(s,v,today,today);
 const dateText=x=>pretty(x.start)+' – '+pretty(x.end)+' '+x.end.slice(0,4);
 const editing=q.get('editar');
 const intro=(title,text)=>'<h2>'+esc(title)+'</h2><p>'+esc(text)+'</p>';
 const empty=text=>'<div class="box">'+esc(text)+'</div>';
 const hint=link(route(tab,alias,true),'Cambiar a Coordinación →','text');
 let list='',editor='',action='';
 const observing=tab==='observatorio';
 if(observing){
  list=obsPanel(s,rev,today,q,minute,{link,field,select,hidden});
 }else if(tab==='agenda'){
  action=link(route()+'&amp;editar=nuevo#editor','＋ Programar función','primary');
  const row=editing&&editing!=='nuevo'?item(schedule,editing):null;
  const choices=active.map(g=>[g.id,grantLabel(g)+' · hasta '+pretty(g.end)+' · máx. $'+g.ceiling]);
  const ordered=[...schedule].sort((a,b)=>(b.end>=today)-(a.end>=today)||a.start.localeCompare(b.start)||a.times[0].localeCompare(b.times[0]));
  list=ordered.map(x=>{
   const g=item(grants,x.grant),{film,offer}=details(s,g);
   const status=!eligible(s,g,today)?'Sin permiso':x.end<today?'Finalizada':x.start>today?'Programada':'En cartelera';
   const edit=route()+'&amp;editar='+x.id+'#editor';
   return `<article class="box movie"><div class="poster art${s.films.indexOf(film)%3}" aria-hidden="true"><i></i><b>${esc(film.title)}</b></div>
    <div class="info"><small>${esc(offer.cycle)} · ${status}</small><h2>${esc(film.title)}</h2>
    <p>${film.year} · ${film.minutes} min · ${esc(g.version)}</p>
    <div class="slots"><strong>${g.room}</strong>${x.times.map(t=>'<time>'+t+'</time>').join('')}</div>
    <p>${dateText(x)} · <b>${x.price?money(x.price):'Entrada libre'}</b></p></div>
    ${link(edit,'Editar','outline')}</article>`;
  }).join('')||empty('Aún no hay funciones. Acepta una película y asigna derechos para programarla.');
  if(editing){
   editor=intro(row?'Editar función':'Programar función','Los horarios se repetirán cada día del periodo. Usa la misma fecha para una sola jornada.');
   if(choices.length)editor+=form('show',select('grant','Película, sala y permiso',choices,row?.grant)+range(row||{})+
    field('times','Horarios en formato de 24 horas',row?.times.join(', ')||'17:00, 19:30','text','required maxlength="40"')+
    '<p>De 1 a 5 horarios separados por comas.</p>'+field('price','Precio en pesos · 0 para entrada libre',row?.price||0,'number','required min="0"'),row?'Guardar cambios':'Guardar función',row?.id);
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
  list=offers.map(o=>`<article class="box"><small>${esc(o.cycle)}</small><h2>${esc(item(s.films,o.film).title)}</h2>${o.accepted?link(route('licenses'),'Aceptada · Ver derechos →','text'):form('accept','','Aceptar en esta sede',o.id)}</article>`).join('')||empty('Sin propuestas.');
  editor=intro('Proponer una película','La sede acepta la propuesta antes de que Coordinación autorice la exhibición.');
  editor+=central?form('offer',select('film','Película',[['','Crear película'],...filmOptions],'')+
    '<div id="newfilm">'+field('title','Título')+'<div class="pair">'+field('year','Año',today.slice(0,4),'number')+field('minutes','Duración en minutos',90,'number')+'</div></div>'+field('cycle','Ciclo','','text','required'),'Enviar a la sede'):hint;
 }else if(tab==='licenses'){
  list=grants.map(g=>`<article class="box"><small>${g.active?(g.end<today?'Vencido':g.start>today?'Próximo':'Vigente'):'Revocado'}</small><h2>${esc(grantLabel(g))}</h2><p>${dateText(g)}</p>
  <p>${used(s,g.id)} de ${g.quota} funciones · Precio máximo ${money(g.ceiling)}</p>
  ${central&&g.active?form('revoke','','Revocar permiso',g.id,true):''}</article>`).join('')||empty('Sin permisos.');
  const accepted=offers.filter(o=>o.accepted).map(o=>[o.id,item(s.films,o.film).title+' · '+o.cycle]);
  editor=intro('Nuevo permiso','Al revocarlo, las funciones asociadas dejan de mostrarse en la cartelera de ensayo.');
  editor+=!central?hint:!accepted.length?link(route('offers'),'Aceptar una propuesta →'):form('license',select('offer','Película y ciclo',accepted)+select('room','Sala',venueRooms(v).map(h=>[h,h]))+select('version','Versión',editions.map(e=>[e,e]))+range()+field('quota','Límite de funciones',75,'number','min="1" required')+field('ceiling','Precio máximo en pesos',60,'number','min="0" required'),'Autorizar en el laboratorio');
 }else if(tab==='culture'){
  list=s.texts.map(t=>`<article class="box"><small>${esc(t.draft.kind)} · ${!t.live?'Borrador':JSON.stringify(t.live)===JSON.stringify(t.draft)?'Publicado según vigencia':'Cambios sin publicar'}</small>
   <h2>${esc(t.draft.title)}</h2><p>${esc(t.draft.author)} · ${t.draft.starts} / ${t.draft.ends}</p>
   <div class="bar">${link(route()+'&amp;editar='+t.id+'#editor','Editar','outline')}${form('publish','','Publicar en ensayo',t.id)}${t.live?form('withdraw','','Retirar lectura',t.id,true):''}</div></article>`).join('');
  const t=editing?item(s.texts,editing).draft:{};
  action=link('/red/#dia=cultura','Ver lecturas ↗','outline');
  editor='<h2>'+(editing?'Editar lectura':'Nueva lectura')+'</h2>'+form('draft',select('kind','Formato',formats.map(k=>[k,k]),t.kind)+
   select('scope','Destino',[['','Toda la red'],...s.sites.map(x=>[x.alias,x.name])],t.alias)+select('film','Obra',[['','Sin película'],...filmOptions],t.film)+
   range(t,'starts','ends')+Object.entries({title:'Título',author:'Autoría',body:'Texto',credits:'Créditos',tags:'Temas',sources:'Fuentes'}).map(([k,l])=>k==='body'?`<label>Texto<textarea rows="6" maxlength="${limits.body}" name="body" required>${esc(t.body)}</textarea></label>`:field(k,l,t[k],'text','maxlength="'+limits[k]+'" '+(['title','author'].includes(k)?'required':''))).join(''),'Guardar borrador',editing||'')+(editing?link(route(),'Cancelar','text'):'');
 }else{
  const creating=central&&editing==='nueva';
  if(central)action=link(route()+'&amp;editar=nueva#editor','Dar de alta sede','primary');
  list=[v,...s.sites.filter(x=>x!==v)].map(x=>{
   const rooms=venueRooms(x).map((room,i)=>room+(x.capacities?.[i]?' · '+x.capacities[i]+' lugares':''));
   const url='/cartelera/'+x.alias+'/';
   return `<article class="box venueCard"><small>${esc(x.club)}</small><h2>${esc(x.name)}</h2><p>${esc(x.address)}</p>
    <div class="slots">${rooms.map(text=>'<span>'+esc(text)+'</span>').join('')}</div>
    <div class="bar">${link(route('agenda',x.alias,false),'Administrar sede','primary')}${central?link(route(tab,x.alias)+'#editor','Editar','outline'):''}
    ${link(url,'Ver cartelera ↗','text')}${link(url+'lobby/','Abrir lobby ↗','text')}</div></article>`;
  }).join('');
  const x=creating?{}:v;
  const capacity=(i,required)=>field(i?'second':'first','Aforo de Sala '+(i+1)+(required?'':' (opcional)'),x.capacities?.[i]??'','number','min="1" max="100000" '+(required?'required':''));
  editor=intro(creating?'Nueva sede':'Datos de la sede',creating?'Usa datos ficticios. La sede comenzará sin funciones ni permisos.':'El nombre y la ubicación se actualizan en la cartelera y el lobby.');
  if(!central)editor+=hint;
  else editor+=form(creating?'createVenue':'venue',
   field('name','Nombre de la sede',x.name,'text','required maxlength="55"')+
   field('club','Cineclub o institución',x.club,'text','required maxlength="80"')+
   field('address','Ubicación',x.address,'text','maxlength="110" '+(creating?'required':''))+
   (creating?field('slug','Identificador del enlace (opcional)','','text','maxlength="50" placeholder="ejemplo-centro"')+'<p>Si lo dejas vacío, se genera a partir del nombre. El enlace será permanente.</p>':'<p>Enlace fijo · '+esc(path)+'</p>')+
   capacity(0,creating||!!x.capacities?.[0])+capacity(1,!!x.capacities?.[1])+
   '<p>Horario de Puebla. '+(creating||x.capacities?.length===1?'Deja el segundo aforo vacío si solo hay una sala.':'La sede cuenta con dos salas.')+'</p>',
   creating?'Crear sede':'Guardar sede')+(creating?link(route(),'Cancelar','text'):link(route('offers'),'Ir a Distribución →','text'));

 }
 return `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${tabs[tab]} · Laboratorio Cinema CCU</title><link rel="stylesheet" href="/lab.css"><script defer src="/lab.js"></script></head>
 <body><header><div class="bar"><img src="/red/ccu.png" width="44" height="44" alt=""><b>Cinema CCU</b><small>Laboratorio privado</small></div>
 <div class="bar">${link(route(central&&tab==='culture'?'agenda':tab,alias,!central),central?'Coordinación ⇄':'Perfil de sede ⇄','outline')}${link('/red/','Ver la red ↗','text')}</div></header>
 <nav>${Object.entries(tabs).map(([k,l])=>link(route(k),l,tab===k?'active':'')).join('')}</nav>
 <main>${observing&&central?'':`<div class="bar venues">${s.sites.map(x=>link(route(tab,x.alias),x.name,alias===x.alias?'selected':'')).join('')}</div>`}
 <section class="heading"><h1>${observing?'Observatorio de públicos':tabs[tab]}<em>.</em></h1>${action}</section>
 <div role="status" id="status">${q.has('guardado')?'Cambio guardado en el laboratorio.':''}</div>
 ${observing?list:`<div class="layout"><section class="list">${list}</section><aside class="box" id="editor" tabindex="-1">${editor}</aside></div>`}
 <footer>Datos ficticios · Revisión ${rev} · ${link(observing?'/?'+esc(q.toString()):route(),'Actualizar')}</footer></main></body></html>`;
}
