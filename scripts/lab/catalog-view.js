function catalogView(s,q,{field,form,hidden,link,route,editing,today}){
 const kind=q.get('tipo')||'films';
 requireLab(Object.hasOwn(catalogs,kind));
 const film=kind==='films',cycle=kind==='cycles',rows=s[kind];
 const base=k=>route('catalog')+'&amp;tipo='+k;
 const [plural,singular]=catalogs[kind];
 const record=editing?item(rows,editing):{};
 const newLabel='Agregar '+singular;
 const menu=`<nav class="shelf" aria-label="Tipo de catálogo">${Object.entries(catalogs).map(([k,[title]])=>
  link(base(k),title+' · '+s[k].filter(enabled).length,kind===k?'selected':'')).join('')}</nav>`;
 const action=link(base(kind)+'#editor',newLabel,'primary');
 const type=hidden('kind',kind);
 const info=film?'Guarda la ficha una sola vez. En Distribución podrás enviarla a una o varias sedes.':
  kind==='people'?'Usa nombres ficticios. El registro sirve para asignar responsables y no crea cuentas ni da acceso.':
  kind==='tariffs'?'El precio se copia al programar. Los cambios posteriores respetan los precios ya anunciados.':
  cycle?'La vigencia describe el ciclo. Las fechas de exhibición se autorizan en Derechos.':
  kind==='clubs'?'El nombre del cineclub se comparte entre sus sedes.':'Usa datos ficticios. Las notas solo son visibles en Coordinación.';
 const text=(key,label,size)=>`<label>${label}<textarea name="${key}" maxlength="${size}" rows="3">${esc(record[key]||'')}</textarea></label>`;
 const url=(key,title)=>field(key,title,record[key],'url','maxlength="600" placeholder="https://"');
 let fields=type+field(film?'title':'name',film?'Título':'Nombre',film?record.title:record.name,'text','required maxlength="'+(film?100:80)+'"');
 if(kind==='people')fields+=editing?'<p>La edición no cambia la identificación ni los permisos.</p>':
  '<label>Función de ensayo<select name="duty"><option value="manager">Responsable</option><option value="operator">Operador</option></select></label>'+idFields();
 if(film)fields+=`<div class="pair">${field('year','Año',record.year??today.slice(0,4),'number','required min="1888" max="2199"')}${field('minutes','Duración (min)',record.minutes??90,'number','required min="1" max="360"')}</div>
 <details ${editing?'open':''}><summary>Ficha, imagen y tráiler</summary>
 ${field('rating','Clasificación',record.rating,'text','maxlength="20"')}${field('tmdb','ID de TMDB',record.tmdb,'text','maxlength="12" inputmode="numeric"')}
 ${url('poster','Enlace HTTPS del póster')}${url('trailer','Tráiler en YouTube o Vimeo')}
 ${text('synopsis','Sinopsis',2000)}${text('awards','Premios y festivales',800)}</details>`;
 if(cycle)fields+='<div class="pair">'+field('start','Inicio',record.start,'date')+field('end','Fin',record.end,'date')+'</div>'+
  field('order','Orden del ciclo',record.order??0,'number','min="0" max="9999"')+text('description','Presentación',700)+url('image','Imagen del ciclo');
 if(kind==='tariffs')fields+=field('price','Precio en pesos · 0 para entrada libre',record.price,'number','required min="0" max="5000"');
 if(['distributors','people'].includes(kind))fields+=text('note','Notas internas',240);
 const editor='<h2>'+(editing?'Editar '+singular:newLabel)+'</h2><p>'+info+'</p>'+
  form('catalog',fields,editing?'Guardar cambios':'Guardar '+singular,editing||'')+
  (editing?link(base(kind),'Cancelar edición','text'):'');
 const title=r=>r.title||r.name;
 const sorted=[...rows].sort((a,b)=>Number(!!a.archived)-Number(!!b.archived)||(a.order||0)-(b.order||0)||title(a).localeCompare(title(b),'es'));
 const list=`<div class="catSearch"><label>Buscar en ${plural.toLowerCase()}<input type="search" id="buscarFicha" placeholder="Escribe un nombre o título"></label>
 <p role="status" id="coincidencias">${rows.length} registros</p></div>`+
 sorted.map(r=>{
  const detail=film?[r.year,r.minutes+' min',r.rating].filter(Boolean).join(' · '):
   cycle?[r.start&&r.start+' – '+r.end,r.description].filter(Boolean).join(' · '):
   kind==='tariffs'?(r.price?money(r.price):'Entrada libre'):
   kind==='clubs'?s.sites.filter(v=>v.clubId===r.id).length+' sedes':kind==='people'?[r.duty==='operator'?'Operador':'Responsable',r.note].filter(Boolean).join(' · '):r.note;
  const image=film?r.poster:r.image;
  return `<article class="box entryCard" data-title="${esc(title(r))} ${r.year||''}">
   ${image?'<img src="'+esc(image)+'" alt="" referrerpolicy="no-referrer" loading="lazy">':''}
   <div class="info"><small>${r.archived?'Archivado':plural}</small><h2>${esc(title(r))}</h2>
   ${detail?'<p>'+esc(detail)+'</p>':''}
   <div class="bar">${link(base(kind)+'&amp;editar='+r.id+'#editor','Editar','outline')}
   ${film&&!r.archived?link(route('offers')+'&amp;obra='+r.id+'#editor','Distribuir →','text'):''}
   ${form('toggleEntry',type,r.archived?'Reactivar':'Archivar',r.id,true)}</div></div></article>`;
 }).join('')+'<p>Archivar impide nuevas selecciones. Las funciones autorizadas y sus informes se conservan.</p>';
 return {list,editor,menu,action};
}
function roomView(v,{editing,route,field,form,link}){
 const rooms=allRooms(v),room=editing?item(rooms,editing):{};
 return {
  action:link(route()+'#editor','Agregar sala','primary'),
  list:rooms.map(r=>`<article class="box"><small>${r.paused?'Suspendida':'Disponible'} · ${esc(v.name)}</small>
  <h2>${esc(r.name)}</h2><p>${r.capacity?r.capacity+' lugares':'Sin aforo registrado'}</p>
  <div class="bar">${link(route()+'&amp;editar='+encodeURIComponent(r.id)+'#editor','Editar','outline')}
  ${form('pauseRoom','',r.paused?'Reactivar sala':'Suspender sala',r.id,true)}</div></article>`).join(''),
  editor:'<h2>'+(editing?'Editar sala':'Nueva sala')+'</h2><p>'+esc(v.name)+'. La suspensión oculta las funciones sin borrar los horarios.</p>'+
  form('room',field('name','Nombre de la sala',room.name,'text','maxlength="55" required')+
   field('capacity','Aforo',room.capacity??'','number','min="1" max="100000" required'),'Guardar sala',editing||'')+
   link(route('venues'),'Volver a Sedes','text')
 };
}
function calendarFields(row,hidden){
 const days=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
 const changes=Object.entries(row?.changes||{}).map(([day,list])=>day+' '+list.join(', ')).join('\n');
 return `<fieldset class="repeat"><legend>Días de exhibición</legend>${hidden('weekdays','')}
 ${days.map((label,i)=>`<label><input type="checkbox" name="weekdays" value="${i}" ${(!row||row.weekdays.includes(i))?'checked':''}>${label}</label>`).join('')}</fieldset>
 <details ${changes||row?.excludedDates.length?'open':''}><summary>Excluir días o cambiar una función</summary>
 <label>Días sin funciones<textarea rows="2" name="excludedDates" placeholder="2027-01-01, 2027-01-06">${esc(row?.excludedDates.join(', ')||'')}</textarea></label>
 <label>Horarios por excepción<textarea name="changes" rows="3" placeholder="2027-01-07 17:00, 20:00">${esc(changes)}</textarea></label>
 <p>Una fecha por línea con todos los horarios que se mantienen ese día. Para cancelar una función, omite su hora.</p></details>`;
}
