import {agendaCards,screeningDate,screeningsFor} from './screenings.js';
import {money} from './util.js';

const formatter=new Intl.DateTimeFormat('es-MX',{month:'long',year:'numeric',timeZone:'UTC'});
export function monthName(month){
 const label=formatter.format(new Date(month+'-01T12:00:00Z'));
 return label[0].toUpperCase()+label.slice(1);
}

export function monthlyAgenda(db,today,selection){
 const movies=db.movies.filter(m=>m.active!==false);
 const activities=db.upcoming.filter(a=>a.active!==false && screeningDate(a.date));
 const days=new Set();
 for(const movie of movies)for(const {date} of screeningsFor(movie))if(screeningDate(date))days.add(date);
 const published=new Set([...days,...activities.map(a=>a.date)].map(d=>d.slice(0,7)));
 const current=today.slice(0,7);
 const months=[...new Set([current,...published])].sort();
 const month=months.includes(selection)?selection:months.find(m=>m>=current && published.has(m))||current;
 const cards=agendaCards(movies,[...days].filter(d=>d.startsWith(month)));
 const entries=[
  ...cards.map(m=>({...m,kind:'movie',admission:m.free?'Entrada libre':money(m.price)})),
  ...activities.filter(a=>a.date.startsWith(month)).map(a=>({...a,kind:'activity'}))
 ].sort((a,b)=>a.date.localeCompare(b.date));
 const shows=cards.reduce((n,c)=>n+c.schedule.reduce((sum,d)=>sum+d.times.length,0),0);
 return {months,month,entries,shows,activities:entries.length-cards.length};
}
