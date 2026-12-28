// Optional fields. Old forms leave them intact. Only the public subset reaches the network.
function identityFields(x,field,select){
 return field('appName','Nombre bajo el icono',x.appName,'text','maxlength="16" placeholder="Hasta 16 caracteres"')+
 field('intro','Presentación del cineclub',x.intro,'text','maxlength="160" placeholder="Nuestra propuesta de cine"')+
 field('arrival','Cómo llegar a la sala',x.arrival,'text','maxlength="200" placeholder="Acceso, edificio y referencias"')+
 field('accessInfo','Accesibilidad y servicios',x.accessInfo,'text','maxlength="200" placeholder="Rampas, elevador o asistencia"')+
 '<label>Fotografía de portada<input type="file" accept="image/jpeg,image/png,image/webp" data-cover></label>'+
 '<p>Recomendado 1440 × 480 px (3:1). JPEG, PNG o WebP de hasta 5 MB. Ajusta el encuadre en la vista previa. Usa imágenes propias o autorizadas.</p>'+
 select('crop','Encuadre de la imagen nueva',[['center','Centro'],['top','Arriba'],['bottom','Abajo'],['left','Izquierda'],['right','Derecha']])+
 field('coverAlt','Descripción de la foto',x.coverAlt,'text','maxlength="140" placeholder="Opcional si es decorativa"')+
 (x.coverTag?'<label class="check"><input type="checkbox" name="removeCover" value="yes"> Quitar portada</label>':'')+
 '<section class="brand-preview" aria-label="Vista previa de la sede"><small>Vista previa · Sin guardar</small>'+
 '<img data-photo alt="" '+(x.coverTag?'src="'+coverPath(x)+'"':'hidden')+'>'+
 '<div><strong data-title></strong><p data-intro></p><p data-address></p></div></section>'+
 '<p role="status" data-photo-status></p>';
}
const coverPath=v=>venueApp(v.alias)+'portada.jpg?v='+v.coverTag;
function identityData(p,old){
 const data={};
 for(const [k,n] of Object.entries({appName:16,intro:160,arrival:200,accessInfo:200,coverAlt:140}))
  data[k]=cleanLab(p[k]??old?.[k]??'',n,true);
 if(p.removeCover==='yes'){
  requireLab(!p.cover,'Quita la portada o elige otra imagen.');
  data.coverTag='';data.coverAlt='';
 }else if(p.cover)data.coverTag=crypto.randomUUID();
 else if(!old?.coverTag)data.coverAlt='';
 return data;
}
function coverBytes(input){
 const msg='La portada debe ser un JPEG de 1440 × 480 px de hasta 180 kB.';
 requireLab(typeof input==='string'&&input.length<=240000&&/^[A-Za-z0-9+/]+={0,2}$/.test(input),msg);
 let b;
 try{b=Uint8Array.from(atob(input),c=>c.charCodeAt(0))}catch{}
 requireLab(b?.length>32&&b[0]===255&&b[1]===216&&b.at(-2)===255&&b.at(-1)===217,msg);
 // Inspect bounded JPEG segments up to the first scan. Never serve as HTML.
 const word=i=>b[i]*256+b[i+1];
 let dimensions=false;
 for(let i=2;i+4<b.length;){
  const marker=b[i+1],len=word(i+2);
  requireLab(b[i]===255&&len>=2&&i+2+len<=b.length-2,msg);
  if(marker===192||marker===194){
   requireLab(!dimensions&&len>=11&&word(i+5)===480&&word(i+7)===1440,msg);
   dimensions=true;
  }
  if(marker===218&&dimensions&&i+2+len<b.length-2)return b;
  i+=2+len;
 }
 requireLab(false,msg);
}
function addCoverChanges(db,owner,tag,p,statements){
 if(!['venue','createVenue'].includes(p.op)||!(p.cover||p.removeCover==='yes'))return;
 statements.push(db.prepare('CREATE TABLE IF NOT EXISTS lab_cover(owner TEXT NOT NULL,alias TEXT NOT NULL,jpeg BLOB NOT NULL,PRIMARY KEY(owner,alias))'));
 statements.push(db.prepare('DELETE FROM lab_cover WHERE owner=? AND alias=? AND EXISTS(SELECT 1 FROM lab_head WHERE owner=? AND tag=?)').bind(owner,p.alias,owner,tag));
 if(p.cover)statements.push(db.prepare('INSERT INTO lab_cover(owner,alias,jpeg) SELECT owner,?,? FROM lab_head WHERE owner=? AND tag=?').bind(p.alias,coverBytes(p.cover),owner,tag));
}
function visitDetails(v){
 const info=[['Cómo llegar',v.arrival],['Accesibilidad y servicios',v.accessInfo]].filter(([,text])=>text);
 return info.length?'<details class="visit"><summary>Prepara tu visita</summary>'+info.map(([label,text])=>'<p><b>'+label+'</b><br>'+esc(text)+'</p>').join('')+'</details>':'';
}
