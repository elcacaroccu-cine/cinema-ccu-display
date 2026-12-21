// The calendar is shared by rights, administration, projections and attendance.
function timesOn(run,date){
 if(date<run.start||date>run.end||!run.weekdays.includes(new Date(date+'T12:00:00Z').getUTCDay())||run.excludedDates.includes(date))return [];
 return run.changes?.[date]??run.times;
}
function datesOn(run){
 return exhibitionDates(run).filter(d=>timesOn(run,d).length);
}
function used(s,id,skip){
 return s.shows.filter(x=>x.grant===id&&x.id!==skip).reduce((n,x)=>n+datesOn(x).reduce((a,d)=>a+timesOn(x,d).length,0),0);
}
function readRun(p,room){
 const split=str=>str.trim().split(/[,\s]+/).filter(Boolean);
 const times=split(p.times).sort();
 const weekdays=p.weekdays===undefined?daysOfWeek:split(p.weekdays).map(Number);
 const run={start:p.start,end:p.end,room,times,weekdays,excludedDates:split(p.excludedDates||'')};
 period(run.start,run.end);
 const validate=data=>{try{validateExhibition(data)}catch(e){requireLab(false,e.message)}};
 validate(run);
 const changes={};
 for(const line of (p.changes||'').split(/\r?\n/).filter(x=>x.trim())){
  const [date,...list]=split(line);
  requireLab(screeningDate(date)&&timesOn(run,date).length&&!Object.hasOwn(changes,date),'Revisa la fecha del cambio. Debe ser un día programado y aparecer una sola vez.');
  validate({...run,times:list});
  changes[date]=list.sort();
 }
 return {...run,changes};
}
function checkTiming(s,row,skip){
 const grant=item(s.grants,row.grant),{site,film}=details(s,grant);
 const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
 const dates=datesOn(row);
 for(const date of dates){
  const times=timesOn(row,date).map(minutes);
  requireLab(times.every((n,i)=>n+film.minutes<=1440&&(!i||n-times[i-1]>=film.minutes)),'Los horarios se empalman o terminan después de medianoche.');
 }
 for(const other of s.shows){
  if(other.id===skip||other.room!==row.room||other.start>row.end||other.end<row.start)continue;
  const g=item(s.grants,other.grant),ctx=details(s,g);
  if(ctx.site!==site||!g.active||!ctx.offer.accepted)continue;
  for(const d of dates){
   const prev=timesOn(other,d);
   if(!prev.length)continue;
   requireLab(ctx.film.id!==film.id,'Agrupa los horarios de la misma película y sala en un periodo.');
   const slots=timesOn(row,d).map(minutes);
   requireLab(!prev.some(t=>slots.some(n=>n<minutes(t)+ctx.film.minutes&&minutes(t)<n+film.minutes)),'Ya hay una función en esa sala el '+d+'.');
  }
 }
 return dates.reduce((sum,d)=>sum+timesOn(row,d).length,0);
}
function saveRun(s,site,p,today,key){
 const {id}=p,old=id&&item(s.shows,id);
 if(old)requireLab(details(s,item(s.grants,old.grant)).site===site,'Otra sede.',403);
 if(p.op==='remove'){
  requireLab(old);s.shows.splice(s.shows.indexOf(old),1);return;
 }
 const g=item(s.grants,p.grant),info=details(s,g);
 requireLab(info.site===site&&eligible(s,g,today)&&!site.paused&&!roomFor(site,g.room)?.paused,'Selecciona un permiso y una sala activos de la sede.',403);
 const run=readRun(p,g.room);
 requireLab(run.start>=g.start&&run.end<=g.end,'El periodo rebasa las fechas autorizadas.');
 const keep=p.tariff==='keep';
 if(keep)requireLab(old?.tariff,'No hay una tarifa anterior para conservar.');
 const tariff=keep?{id:old.tariff,price:old.price,name:old.rate}:p.tariff?available(s.tariffs,p.tariff):null;
 const price=integer(tariff?tariff.price:p.price,g.ceiling);
 const row={id:id||key,grant:g.id,price,tariff:tariff?.id||'',rate:tariff?.name||'',...run};
 const count=checkTiming(s,row,id);
 requireLab(count+used(s,g.id,id)<=g.quota,'Se excede el número de funciones autorizadas.');
 if(old){
  const locked=(s.attendance||[]).some(r=>r.run===old.id&&r.permit===old.grant&&
    (g.id!==old.grant||!timesOn(row,r.date).includes(r.time)));
  requireLab(!locked||p.keepHistory==='yes','Hay asistencias registradas. Confirma que se conserven por separado antes de cambiar el horario.');
  Object.assign(old,row);
 }else s.shows.push(row);
}
function projection(s,profile,today,selected){
 const cards=[];let next=null;
 for(const x of s.shows){
  const g=item(s.grants,x.grant),{film,site,offer}=details(s,g);
  if(site!==profile||!eligible(s,g,today)||site.paused||roomFor(site,x.room)?.paused)continue;
  const times=timesOn(x,selected);
  if(!times.length){
   const candidate=x.end>selected&&datesOn(x).find(d=>d>selected);
   if(candidate&&(!next||candidate<next))next=candidate;
   continue;
  }
  const {title,minutes,year,rating,poster,synopsis,trailer,awards,tmdb}=film;
  const cycle=item(s.cycles,offer.cycleId);
  cards.push({cycleImage:cycle.image,cycleDescription:cycle.description,room:roomTitle(site,x.room),times,price:x.price,rate:x.rate,version:g.version,title,minutes,year,
   cycle:offer.cycle,rating,poster,synopsis,trailer,awards,tmdb});
 }
 cards.sort((a,b)=>a.times[0].localeCompare(b.times[0]));
 const {alias,name,club,address,zone,contact,map,logo}=profile;
 return {profile:{alias,name,club,address,zone,contact,map,logo},today,selected,cards,next:cards.length?null:next,days:[0,1,2].map(i=>nextDay(today,i))};
}
