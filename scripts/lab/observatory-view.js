function obsPanel(s,rev,today,q,minute,{link,field,select,hidden},assigned){
 const sample=!!s.sampleEnd;
 const {start,end,scope,film,cycle,room,rows,selected,names,central,site,totals:t}=obsView(s,q,today,minute);
 const profile={sede:site,perfil:central?'central':'sede',vista:'observatorio'};
 const params={...profile,...sample&&{muestra:'1'},scope,desde:start,hasta:end,obra:film,ciclo:cycle,sala:room};
 const url=(extra={})=>'/?'+esc(new URLSearchParams({...params,...extra}).toString());
 const fresh=(demo=false)=>'/?'+esc(new URLSearchParams({...profile,...demo&&{sede:central?'horizonte':site,muestra:'1'}}).toString());
 const choices=(key,label)=>[['','Todas'],...new Map(rows.map(r=>[r[key],label(r)]))];
 const filters=`<form method="get" class="obsFilters" action="/">
 ${Object.entries(profile).map(([k,x])=>hidden(k,x)).join('')}${sample?hidden('muestra','1'):''}
 ${central?select('scope','Sede',[['all','Toda la red'],...Object.entries(names)],scope):hidden('scope',site)}
 ${field('desde','Desde',start,'date','required max="'+today+'"')}${field('hasta','Hasta',end,'date','required max="'+today+'"')}
 ${select('obra','Película',choices('film',r=>r.title+' · '+r.year),film)}
 ${select('ciclo','Ciclo',choices('cycle',r=>r.cycle),cycle)}
 ${select('sala','Sala',choices('room',r=>scope==='all'?r.room:r.roomName||r.room),room)}
 <button class="primary">Aplicar</button>${link(fresh(sample),'Limpiar','text')}</form>`;
 const number=n=>n.toLocaleString('es-MX');
 const stat=(label,value,note)=>`<div><span>${label}</span><strong>${value}</strong><span>${note}</span></div>`;
 const stats=`<div class="obsStats">
 ${stat('Asistencias',t.held?number(t.count):'—',t.held?number(t.free)+' con entrada libre · '+number(t.paid)+' con tarifa':'Sin funciones reportadas como realizadas')}
 ${stat('Ocupación',obsRate(t.occupancy),number(t.capacity)+' lugares disponibles en total')}
 ${stat('Realizadas',t.held,t.cancelled+(t.cancelled===1?' cancelada · ':' canceladas · ')+t.pending+(t.pending===1?' pendiente':' pendientes'))}
 ${stat('Cobertura',obsRate(t.coverage),(selected.length-t.pending)+' de '+selected.length+' funciones con reporte')}</div>`;
 function comparison(key,title){
  const groups=new Map();
  for(const r of selected){
   const label=key==='alias'?names[r.alias]:key==='film'?r.title+' · '+r.year:r.cycle;
   if(!groups.has(r[key]))groups.set(r[key],{label,entries:[]});
   groups.get(r[key]).entries.push(r);
  }
  const data=[...groups.values()].map(g=>({label:g.label,...obsTotals(g.entries)})).sort((a,b)=>b.count-a.count);
  return `<section class="box"><h2>${title}</h2><p>Asistencias y ocupación</p>${data.map(r=>`<div class="metric">
   <span>${esc(r.label)}</span><b>${r.held?number(r.count):'—'}</b>
   <progress aria-label="Ocupación de ${esc(r.label)}" max="100" value="${r.occupancy??0}"></progress><span>${obsRate(r.occupancy)}</span>
   </div>`).join('')||'<p>Sin registros para comparar.</p>'}</section>`;
 }
 const pageSize=15,pages=Math.max(1,Math.ceil(selected.length/pageSize)),page=Math.min(pages,integer(q.get('pagina')||'1',100000,1));
 const sorted=selected.slice().sort((a,b)=>Number(b.status==='pending')-Number(a.status==='pending'));
 const target=matchReport(selected,q.get('captura'));
 let editor='';
 if(target){
  const r=target;
  const venue=s.sites.find(x=>x.alias===r.alias);
  const suggested=allRooms(venue).find(x=>x.id===r.room)?.capacity;
  const base=Object.entries({id:obsKey(r),op:'attendance',alias:r.alias,role:central?'central':site,rev,tab:'observatorio'}).map(([k,x])=>hidden(k,x)).join('');
  const action='/guardar'+url({pagina:page}).slice(1);
  editor=`<section id="captura" tabindex="-1" class="box recording"><small>${r.status==='pending'?'Capturar asistencia':'Corregir reporte · Revisión '+r.revision}</small>
   <h2>${esc(r.title)}</h2><p>${esc(names[r.alias])} · ${esc(r.roomName||r.room)} · ${r.date} · ${r.time} · ${obsLabels[r.status]}</p>
   <form method="post" action="${action}">${base}${hidden('status','held')}
   ${field('capacity','Aforo disponible',r.capacity??suggested??'','number','min="1" max="100000" required')}
   ${field('count','Asistencias',r.count??'','number','min="0" max="100000" required')}
   <button class="primary">Guardar asistencia</button></form>
   <p>Una función realizada sin público se registra con cero. La cancelación solo afecta al reporte.</p>
   <div class="bar">${link(url({pagina:page})+'#detalle','Volver al listado','outline')}
   ${r.status==='cancelled'?'':`<form method="post" action="${action}" data-confirm="¿Registrar la función como cancelada en el observatorio?">${base}${hidden('status','cancelled')}<button class="remove">Marcar cancelada</button></form>`}</div>
   </section>`;
 }
 const detail=sorted.slice((page-1)*pageSize,page*pageSize).map(r=>`<tr><td>${r.date}<br><b>${r.time}</b></td>
 <td><b>${esc(r.title)}</b><br>${esc(r.cycle)}</td><td>${esc(names[r.alias])}<br>${esc(r.roomName||r.room)}</td>
 <td><span class="${r.status}">${obsLabels[r.status]}</span></td><td>${r.status==='held'?r.count+' / '+r.capacity:'—'}</td>
 <td>${link(url({captura:obsKey(r),pagina:page})+'#captura',r.status==='pending'?'Capturar':'Corregir','outline')}</td></tr>`).join('');
 const paging=pages>1?`<div class="bar">${page>1?link(url({pagina:page-1})+'#detalle','← Anterior'):''} Página ${page} de ${pages} ${page<pages?link(url({pagina:page+1})+'#detalle','Siguiente →'):''}</div>`:'';
 return `<div class="obs"><div class="obsNote"><div><b>${sample?'Muestra independiente · Datos ficticios':'Funciones del laboratorio privado'}</b>
 <p>${sample?'Puedes practicar aquí sin cambiar la programación ni sus reportes.':'Solo aparecen funciones cuyo horario de término ya pasó en Puebla.'}</p></div>
 ${assigned?'':central||sample||['horizonte','valle'].includes(site)?link(fresh(!sample),sample?'Volver a mis funciones':'Probar con datos de muestra','outline'):''}</div>
 ${filters}${stats}
 <p class="obsHelp">Se cuentan visitas, no personas únicas. La ocupación usa el aforo de las funciones realizadas. Las cancelaciones cuentan para la cobertura.</p>
 <div class="comparisons">${central&&scope==='all'?comparison('alias','Por sede'):comparison('cycle','Por ciclo')}${comparison('film','Por película')}</div>
 ${editor}<section id="detalle" class="box"><div class="heading"><h2>Reporte por función</h2>
 ${detail?link(url({csv:1}),'Descargar CSV','primary'):''}</div>
 ${detail?`<div class="obsTable" tabindex="0" role="region" aria-label="Detalle desplazable por función"><table><thead><tr>
 <th>Fecha y hora</th><th>Película y ciclo</th><th>Sede y sala</th><th>Estado</th><th>Asistencias / aforo</th><th>Registro</th></tr></thead>
 <tbody>${detail}</tbody></table></div>${paging}`:'<p>Sin funciones terminadas para estos filtros. Prueba otras fechas o consulta la muestra.</p>'}</section></div>`;
}
