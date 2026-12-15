// Calendar and identifiers shared by the Worker, lobby and offline application.
export const themes={
 default:'Fondo original',navidad:'Navidad',nuevo:'Año Nuevo',reyes:'Reyes',
 amor:'Amor y Amistad',madres:'Día de las Madres',patrias:'Fiestas Patrias',
 muertos:'Día de Muertos',custom:'Imagen propia'
};
export const placements={header:'Cabecera del lobby',footer:'Pie del lobby',app:'Aplicación',both:'Pie del lobby y aplicación'};
export const maxLinks=12;
export const maxImageBytes=768*1024;
export function pueblaDay(instant=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(instant);
 return ['year','month','day'].map(key=>parts.find(p=>p.type===key).value).join('-');
}
export function currentBranding(config={},day=pueblaDay()){
 const active=item=>item.visible!==false&&(!item.start||item.start<=day)&&(!item.end||day<=item.end);
 const list=rows=>(rows||[]).filter(active).sort((a,b)=>a.order-b.order||(a.id<b.id?-1:a.id>b.id?1:0));
 const bg=config.background;
 const background=bg&&active(bg)?{...bg}:{theme:'default'};
 if(background.theme!=='custom')delete background.image;
 return {day,background,socials:list(config.socials),sponsors:list(config.sponsors)};
}
export function imageKey(path,kind){
 const match=typeof path==='string'&&/^\/api\/images\/(candy|background|logo)\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/.exec(path);
 return match&&(!kind||kind===match[1])?'images/'+match[1]+'/'+match[2]:null;
}
export function imageKeys(db){
 const refs=[...(db.candy||[]).map(c=>c.poster),db.branding?.background?.image,...(db.branding?.sponsors||[]).map(s=>s.logo)];
 return new Set(refs.map(ref=>imageKey(ref)).filter(Boolean));
}
export function httpsLink(value){
 try{
  const u=new URL(value);
  return u.protocol==='https:'&&!u.username&&!u.password&&value.length<=2048?u.href:'';
 }catch{return ''}
}
