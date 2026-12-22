// The rehearsal uses Puebla time.
function obsClock(now){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Mexico_City',hourCycle:'h23',hour:'2-digit',minute:'2-digit'}).formatToParts(now);
 const read=k=>Number(parts.find(x=>x.type===k).value);
 return read('hour')*60+read('minute');
}
function legacySlot(r){return [r.alias,r.room,r.date,r.time].join('|')}
function obsKey(r){return [legacySlot(r),r.run,r.permit].join('|')}
function matchReport(rows,id){
 const exact=rows.find(r=>obsKey(r)===id);
 if(exact)return exact;
 const previous=rows.filter(r=>legacySlot(r)===id);
 return previous.length===1?previous[0]:null;
}

function obsRows(s,alias,start,end,today,minute){
 const rows=new Map();
 // Recorded slots survive schedule edits, withdrawal and expiry of the permit.
 for(const r of s.attendance||[]){
  if((!alias||alias===r.alias)&&r.date>=start&&r.date<=end)rows.set(obsKey(r),r);
 }
 const grants=new Map(s.grants.map(g=>[g.id,g]));
 for(const show of s.shows){
  if(show.end<start||show.start>end)continue;
  const g=grants.get(show.grant);
  if(!g.active)continue;
  const {site,film,offer}=details(s,g);
  if(!offer.accepted||(alias&&alias!==site.alias))continue;
  const dates=exhibitionDates({...show,start:show.start>start?show.start:start,end:show.end<end?show.end:end});
  for(const date of dates)for(const time of timesOn(show,date)){
   const finish=Number(time.slice(0,2))*60+Number(time.slice(3))+film.minutes;
   if(date>today||(date===today&&finish>minute)||date<g.start||date>g.end)continue;
   const row={run:show.id,permit:g.id,roomName:roomTitle(site,show.room),alias:site.alias,room:show.room,date,time,title:film.title,film:film.id,year:film.year,
    cycle:offer.cycle,free:show.price===0,status:'pending'};
   const key=obsKey(row);
   if(!rows.has(key))rows.set(key,row);
  }
 }
 return [...rows.values()].sort((a,b)=>b.date.localeCompare(a.date)||a.time.localeCompare(b.time)||a.alias.localeCompare(b.alias)||a.room.localeCompare(b.room));
}

function obsSave(s,p,today,minute){
 const {alias,role,id,status}=p;
 requireLab(s.sites.some(v=>v.alias===alias)&&(role==='central'||role===alias),'Revisa la sede.',403);
 requireLab(typeof id==='string'&&id.split('|')[0]===alias,'La función pertenece a otra sede.',403);
 const date=id.split('|')[2];
 requireLab(screeningDate(date)&&date<=today,'Fecha incorrecta.');
 const row=matchReport(obsRows(s,alias,date,date,today,minute),id);
 requireLab(row,'La función todavía no termina o ya no está disponible.');
 requireLab(['held','cancelled'].includes(status),'Selecciona el resultado de la función.');
 let capacity=null,count=null;
 if(status==='held'){
  capacity=integer(p.capacity,100000,1);
  requireLab(/^\d+$/.test(p.count)&&Number(p.count)<=capacity,'Escribe una asistencia entre cero y el aforo disponible.');
  count=Number(p.count);
 }
 const record={...row,status,count,capacity,revision:(row.revision||0)+1};
 const records=s.attendance??=[];
 const index=records.findIndex(r=>obsKey(r)===obsKey(row));
 if(index<0)records.push(record);else records[index]=record;
 return record;
}
function obsExample(today){
 const first=nextDay(today,-7),last=nextDay(today,-1);
 const s=initial(first);
 s.sampleEnd=last;
 s.attendance=obsRows(s,'',first,last,today,0).flatMap((r,i)=>{
  if(i===0||i===6||i===17)return [];
  const capacity=r.room==='Sala 1'?120:80;
  if(i===8)return [{...r,status:'cancelled',count:null,capacity:null,revision:1}];
  return [{...r,status:'held',count:i===13?0:Math.round(capacity*(0.23+((i*17)%70)/100)),capacity,revision:1}];
 });
 return s;
}
function obsTotals(rows){
 const held=rows.filter(r=>r.status==='held'),pending=rows.filter(r=>r.status==='pending').length;
 const sum=(list,key)=>list.reduce((n,r)=>n+r[key],0);
 const capacity=sum(held,'capacity'),count=sum(held,'count'),free=sum(held.filter(r=>r.free),'count');
 return {held:held.length,pending,cancelled:rows.length-pending-held.length,count,free,capacity,
  paid:count-free,occupancy:capacity?100*count/capacity:null,coverage:rows.length?100*(rows.length-pending)/rows.length:null};
}
function obsPeriod(q,today,sampleEnd){
 const end=q.get('hasta')||sampleEnd||today,start=q.get('desde')||nextDay(end,-6);
 period(start,end);
 requireLab(Date.parse(end)-Date.parse(start)<=365*86400000&&end<=today,'Elige hasta 366 días y termina el periodo a más tardar hoy.');
 return {start,end};
}
function obsView(s,q,today,minute){
 const site=q.get('sede')||'horizonte',central=q.get('perfil')!=='sede';
 requireLab(s.sites.some(x=>x.alias===site));
 const scope=q.get('scope')||(central?'all':site);
 requireLab((scope==='all'&&central)||(s.sites.some(v=>v.alias===scope)&&(central||scope===site)),'Filtro de sede no permitido.',403);
 const {start,end}=obsPeriod(q,today,s.sampleEnd);
 const rows=obsRows(s,scope==='all'?'':scope,start,end,today,minute);
 const film=q.get('obra')||'',cycle=q.get('ciclo')||'',room=q.get('sala')||'';
 const selected=rows.filter(x=>(!film||film===x.film)&&(!cycle||cycle===x.cycle)&&(!room||room===x.room));
 const names=Object.fromEntries(s.sites.map(x=>[x.alias,x.name]));
 return {start,end,scope,film,cycle,room,rows,selected,names,central,site,totals:obsTotals(selected)};
}
const obsLabels={pending:'Pendiente',held:'Realizada',cancelled:'Cancelada'};
const obsRate=n=>n===null?'—':n.toFixed(1)+' %';
function obsCsv(view){
 const cell=value=>{
  const raw=String(value??'').replace(/[\r\n\t]/g,' ');
  const safe=/^\s*[=+@-]/u.test(raw)?"'"+raw:raw;
  return '"'+safe.replaceAll('"','""')+'"';
 };
 const table=[['Sede','Fecha','Hora','Sala','Película','Año','Ciclo','Acceso anunciado','Estado','Asistencias','Aforo disponible','Ocupación (%)','Revisión']];
 for(const r of view.selected)table.push([view.names[r.alias],r.date,r.time,r.roomName||r.room,r.title,r.year,r.cycle,r.free?'Libre':'Con tarifa',
  obsLabels[r.status],r.count,r.capacity,r.capacity?(100*r.count/r.capacity).toFixed(1):'',r.revision]);
 return new Response('\ufeff'+table.map(line=>line.map(cell).join(',')).join('\r\n')+'\r\n',{headers:{
  'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="ensayo-asistencia-'+view.start+'-'+view.end+'.csv"',
  'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'
 }});
}
