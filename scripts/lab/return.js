// These controls belong to the private rehearsal, never the public player.
function labPage(html,url,alias,assigned){
 const {pathname,searchParams:q}=url;
 const profile=(assigned||(pathname==='/'&&q.get('perfil')==='sede'))?'sede':'central';
 const base='/?sede='+encodeURIComponent(alias||'horizonte')+'&perfil='+profile+'&vista=';
 const home=base+'agenda';
 let previous=home;
 if(pathname.endsWith('/lobby/')){
  previous=pathname.slice(0,-6)+(q.has('fecha')?'?fecha='+encodeURIComponent(q.get('fecha')):'');
 }else if(pathname==='/'){
  const tab=q.get('vista')||'agenda';
  if(q.has('editar')||q.has('captura')||q.has('guardado')||q.has('muestra')){
   const list=new URLSearchParams(q);
   if(!q.has('captura'))list.delete('muestra');
   for(const name of ['editar','captura','guardado','csv'])list.delete(name);
   previous='/?'+list;
  }else if(tab==='rooms')previous=base+'venues';
  else if((tab==='offers'&&q.has('obra'))||(tab==='catalog'&&q.has('tipo')))previous=base+'catalog';
 }
 const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
 const controls='<div role="navigation" aria-label="Navegación del laboratorio" class="lab-return">'+
  '<a id="lab-back" href="'+esc(previous)+'">'+icon('M20 12H4m7-7-7 7 7 7')+'Volver</a>'+
  '<a id="lab-home" href="'+esc(home)+'">'+icon('M3 10 12 3l9 7v11h-6v-7H9v7H3Z')+'Inicio</a></div>';
 return html.replace('</head>','<link rel="stylesheet" href="/volver.css"><script defer src="/volver.js"></script></head>')
  .replace('</header>',()=>controls+'</header>');
}
