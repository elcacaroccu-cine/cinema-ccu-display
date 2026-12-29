// Installation uses stable routes. Permissions and events still come from the Worker.
const tones={carmesi:'#a2162d',azul:'#174572',pino:'#135947',ciruela:'#66245b'};
const venueApp=alias=>'/aplicacion/'+alias+'/';
function installLinks(path,title){
 return '<details class="app-share"><summary>'+esc(title)+'</summary><a href="'+path+'">Abrir aplicación ↗</a>'+
  '<p>Escanea el QR con una cuenta invitada. Solo para pruebas privadas.</p>'+
  '<canvas hidden data-dest="'+path+'" aria-label="Código QR de la aplicación"></canvas>'+
  '<a hidden download="cinema-'+path.split('/').filter(Boolean).at(-1).replace(/[^a-z0-9-]/g,'')+'.png">Descargar QR</a></details>';
}
function brandingFields(x,field,select){
 return '<fieldset class="identity"><legend>Aplicación de la sede</legend>'+
 select('tone','Color de la aplicación',[['carmesi','Carmesí'],['azul','Azul'],['pino','Verde pino'],['ciruela','Ciruela']],x.tone)+
 identityFields(x,field,select)+
 field('socialName','Red social o sitio web',x.socialName,'text','maxlength="40" placeholder="Facebook"')+
 field('socialUrl','Enlace HTTPS',x.socialUrl,'url','maxlength="600"')+
 field('secondName','Otra red',x.secondName,'text','maxlength="40" placeholder="Instagram"')+
 field('secondUrl','Segundo enlace HTTPS',x.secondUrl,'url','maxlength="600"')+
 '<label>Icono de instalación<input type="file" accept="image/png,image/jpeg,image/webp" data-icon></label>'+
 '<p>PNG, JPEG o WebP de hasta 2 MB. Se recomienda 512 × 512 px. Se ajusta sin recortar sobre fondo blanco. Usa un gráfico sencillo.</p>'+
 '<img width="76" height="76" alt="Vista previa del icono" data-preview '+
 (x.iconTag?'src="'+venueApp(x.alias)+'icon-192.png?v='+x.iconTag+'"':'hidden')+'>'+
 (x.iconTag?'<label class="check"><input type="checkbox" name="removeIcon" value="yes"> Quitar icono y usar el de Cinema CCU</label>':'')+'</fieldset>';
}
function brandData(p,old){
 const tone=p.tone??old?.tone??'carmesi';
 requireLab(Object.hasOwn(tones,tone),'Color no válido.');
 const data={tone,...identityData(p,old)};
 for(const prefix of ['social','second']){
  const n=prefix+'Name',url=prefix+'Url';
  data[n]=cleanLab(p[n]??old?.[n]??'',40,true);
  data[url]=linkValue(p[url]??old?.[url]);
  requireLab(!!data[n]===!!data[url],'Completa el nombre y el enlace de cada red.');
 }
 if(p.removeIcon==='yes')data.iconTag='';
 if(p.icon192||p.icon512){
  requireLab(!p.removeIcon&&p.icon192&&p.icon512,'Selecciona un icono o quita el actual.');
  data.iconTag=crypto.randomUUID();
 }
 return data;
}
function iconBytes(input,size){
 requireLab(typeof input==='string'&&input.length<=110000&&/^[A-Za-z0-9+/]+={0,2}$/.test(input),'Icono no válido o demasiado pesado.');
 let bytes;
 try{bytes=Uint8Array.from(atob(input),x=>x.charCodeAt(0))}catch{}
 requireLab(bytes?.length>48&&bytes.length<=80000&&bytes.slice(0,16).join(',')==='137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82','Se necesita un PNG válido de hasta 80 kB.');
 const view=new DataView(bytes.buffer);
 requireLab(view.getUint32(16)===size&&view.getUint32(20)===size&&view.getUint32(bytes.length-8)===0x49454e44,'Dimensiones de icono incorrectas.');
 return bytes;
}
function addIconChanges(db,owner,tag,p,statements){
 if(!['createVenue','venue'].includes(p.op)||!(p.removeIcon==='yes'||p.icon192))return;
 statements.push(db.prepare('CREATE TABLE IF NOT EXISTS lab_icon(owner TEXT NOT NULL,alias TEXT NOT NULL,size INTEGER NOT NULL,png BLOB NOT NULL,PRIMARY KEY(owner,alias,size))'));
 statements.push(db.prepare('DELETE FROM lab_icon WHERE owner=? AND alias=? AND EXISTS(SELECT 1 FROM lab_head WHERE owner=? AND tag=?)').bind(owner,p.alias,owner,tag));
 if(p.icon192)for(const size of [192,512]){
  const bytes=iconBytes(p['icon'+size],size);
  statements.push(db.prepare('INSERT INTO lab_icon(owner,alias,size,png) SELECT owner,?,?,? FROM lab_head WHERE owner=? AND tag=?').bind(p.alias,size,bytes,owner,tag));
 }
}
const installTools='<details class="install"><summary>Instalar aplicación</summary><p>En iPhone, abre el enlace en Safari y elige Compartir → Agregar a inicio. En Android, abre el menú de Chrome y elige Instalar aplicación o Agregar a la pantalla principal.</p><button type="button" hidden id="install-now">Instalar ahora</button><p>Esta versión requiere acceso al laboratorio.</p></details>';
function appHead(){
 return '<link rel="stylesheet" href="/aplicacion.css"><script defer src="/instalar.js"></script>';
}
function appIconUrl(v,n){
 return venueApp(v.alias)+'icon-'+n+'.png?v='+(v.iconTag||'ccu');
}
async function appResource(db,owner,v,file){
 if(file==='portada.jpg'){
  requireLab(v.coverTag,'Sin portada.',404);
  const row=await db.prepare('SELECT jpeg FROM lab_cover WHERE owner=? AND alias=?').bind(owner,v.alias).first();
  requireLab(row,'Sin portada.',404);
  return sendLab(new Uint8Array(row.jpeg),'image/jpeg');
 }
 if(file==='sw.js')return sendLab(assets['/red/sw.js'][0],'text/javascript');
 if(file==='app.webmanifest'){
  const path=venueApp(v.alias);
  const data={...JSON.parse(assets['/red/app.webmanifest'][0]),id:path,scope:path,start_url:path,
   name:v.name,short_name:v.appName||Array.from(v.name.replace(/^Cineclub\s+/i,'')||v.name).slice(0,16).join(''),
   description:v.intro||'Programación de '+v.name,theme_color:tones[v.tone]||tones.carmesi,
   icons:[192,512].map(n=>({src:appIconUrl(v,n),type:'image/png',sizes:n+'x'+n,purpose:'any'}))};
  return sendLab(JSON.stringify(data),'application/manifest+json');
 }
 const size=file==='icon-192.png'?192:512;
 if(v.iconTag){
  const row=await db.prepare('SELECT png FROM lab_icon WHERE owner=? AND alias=? AND size=?').bind(owner,v.alias,size).first();
  if(row)return sendLab(new Uint8Array(row.png),'image/png');
 }
 return sendLab(Uint8Array.from(atob(assets['/red/cinema-icon-'+size+'.png'][0]),c=>c.charCodeAt(0)),'image/png');
}
function appDocument(model,v,version){
 const color=tones[v.tone]||tones.carmesi;
 const socials=['social','second'].filter(k=>v[k+'Url']).map(k=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(v[k+'Url'])+'">'+esc(v[k+'Name'])+' ↗</a>').join('');
 const extras={cover:v.coverTag?'<img class="venue-cover" src="'+coverPath(v)+'" alt="'+esc(v.coverAlt||'')+'" width="1440" height="480">':'',
  presentation:v.intro?'<p class="presentation">'+esc(v.intro)+'</p>':'',visit:visitDetails(v),install:installTools,links:socials,icon:appIconUrl(v,192)};
 return '<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
  '<title>'+esc(v.name)+' · Cartelera</title><meta name="theme-color" content="'+color+'">'+
  '<link rel="apple-touch-icon" href="'+extras.icon+'"><link rel="manifest" href="app.webmanifest" crossorigin="use-credentials">'+
  '<link rel="stylesheet" href="/cartelera/estilo.css"><script defer src="/cartelera/pantalla.js"></script>'+appHead()+
  '</head><body class="venue-app '+(Object.hasOwn(tones,v.tone)?v.tone:'carmesi')+'" data-licensed data-version="'+version+'">'+
  pageBody(model,false,{app:extras})+'</body></html>';
}
