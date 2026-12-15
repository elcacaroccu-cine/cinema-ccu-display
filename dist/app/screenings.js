// Existing records without a screenings array remain valid.
export function screeningsFor(movie) {
  if (movie.exhibition) return exhibitionScreenings(movie.exhibition);
  return movie.screenings ?? [{ date: movie.date, time: movie.time, room: movie.room }];
}

export function validateScreenings(screenings) {
  if (!Array.isArray(screenings) || screenings.length < 1 || screenings.length > 5) {
    throw Error('Selecciona de 1 a 5 funciones.');
  }
  const seen = new Set();
  for (const screening of screenings) {
    const { date, time, room } = screening || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') ||
        !Number.isFinite(Date.parse(date + 'T12:00:00Z')) ||
        new Date(date + 'T12:00:00Z').toISOString().slice(0, 10) !== date ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(time || '') ||
        typeof room !== 'string' || !room.trim()) {
      throw Error('Completa la fecha, hora y sala de cada función.');
    }
    const key = [date, time, room.trim().toLowerCase()].join('|');
    if (seen.has(key)) throw Error('Hay funciones repetidas. Revisa la fecha, hora y sala.');
    seen.add(key);
  }
}

export function expandScreenings(movies) {
  return movies.flatMap(movie =>
    screeningsFor(movie).map(screening => ({ ...movie, ...screening }))
  );
}

// Numeric room entries from older records must still show the full label.
export function roomLabel(room) {
  const label = String(room ?? '').trim().replace(/\s+/g, ' ');
  const numbered = label.match(/^(?:sala\s*)?(\d+)$/i);
  return numbered ? 'Sala ' + Number(numbered[1]) : label;
}

// One poster per movie and room on the selected day, with every showtime.
export function groupScreenings(movies, date) {
  return movies.flatMap(movie => {
    const rooms = new Map();
    for (const screening of screeningsFor(movie)) {
      if (screening.date !== date) continue;
      const room = roomLabel(screening.room);
      const key = room.toLocaleLowerCase('es');
      if (!rooms.has(key)) rooms.set(key, { ...movie, date, room, times: [] });
      const card = rooms.get(key);
      if (!card.times.includes(screening.time)) card.times.push(screening.time);
    }
    return [...rooms.values()].map(card => ({ ...card, times: card.times.sort() }));
  }).sort((a, b) => a.times[0].localeCompare(b.times[0]));
}

// A premiere is stored once, with an inclusive run and repeated daily times.
export function screeningDate(value) {
 return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value+'T12:00:00Z')) && new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
}
export function validateExhibition(run) {
 if(!run || typeof run!=='object' || Array.isArray(run) || Object.keys(run).some(k=>!['start','end','room','times','weekdays','excludedDates'].includes(k))) throw Error('Periodo de exhibición inválido.');
 if(!screeningDate(run.start)||!screeningDate(run.end)||run.end<run.start) throw Error('Indica un periodo válido: la fecha final debe ser igual o posterior a la inicial.');
 if((Date.parse(run.end)-Date.parse(run.start))/86400000>365) throw Error('El periodo puede abarcar hasta 366 días.');
 if(typeof run.room!=='string'||!run.room.trim()||run.room.length>100) throw Error('Indica la sala del estreno.');
 if(!Array.isArray(run.times)||run.times.length<1||run.times.length>5||run.times.some(t=>typeof t!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||new Set(run.times).size!==run.times.length) throw Error('Indica de 1 a 5 horarios distintos por día.');
 if(!Array.isArray(run.weekdays)||!run.weekdays.length||run.weekdays.length>7||run.weekdays.some(d=>!Number.isInteger(d)||d<0||d>6)||new Set(run.weekdays).size!==run.weekdays.length) throw Error('Selecciona los días de exhibición de la semana.');
 if(!Array.isArray(run.excludedDates)||run.excludedDates.length>366||run.excludedDates.some(d=>!screeningDate(d)||d<run.start||d>run.end)||new Set(run.excludedDates).size!==run.excludedDates.length) throw Error('Las fechas excluidas deben ser distintas y estar dentro del periodo.');
 if(!exhibitionDates(run).length) throw Error('El periodo no contiene funciones con los días y exclusiones elegidos.');
}
export function exhibitionDates(run) {
 if(!screeningDate(run.start)||!screeningDate(run.end))return [];
 const dates=[],start=Date.parse(run.start+'T12:00:00Z'),end=Date.parse(run.end+'T12:00:00Z');
 for(let time=start,n=0;time<=end&&n<366;time+=86400000,n++){
  const day=new Date(time),date=day.toISOString().slice(0,10);
  if(run.weekdays?.includes(day.getUTCDay())&&!run.excludedDates?.includes(date))dates.push(date);
 }
 return dates;
}
export function exhibitionScreenings(run) {
 return exhibitionDates(run).flatMap(date=>(run.times||[]).slice(0,5).map(time=>({date,time,room:run.room})));
}

// The phone's upcoming view keeps every date on a single movie/room card.
export function agendaCards(movies, days) {
 const included=new Set(days),cards=new Map();
 for(const movie of movies) for(const screening of screeningsFor(movie)) {
  if(!included.has(screening.date))continue;
  const room=roomLabel(screening.room),key=JSON.stringify([movie.id??movie.title,room.toLocaleLowerCase('es')]);
  if(!cards.has(key))cards.set(key,{...movie,date:screening.date,room,schedule:[]});
  const card=cards.get(key);let day=card.schedule.find(d=>d.date===screening.date);
  if(!day){day={date:screening.date,times:[]};card.schedule.push(day)}
  if(!day.times.includes(screening.time))day.times.push(screening.time);
 }
 for(const card of cards.values()){card.schedule.sort((a,b)=>a.date.localeCompare(b.date));for(const day of card.schedule)day.times.sort();card.date=card.schedule[0].date;card.times=card.schedule[0].times}
 return [...cards.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.times[0].localeCompare(b.times[0]));
}
