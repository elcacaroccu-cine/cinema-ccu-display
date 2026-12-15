if(new URLSearchParams(location.search).get('admin')==='1')location.replace(new URL('./admin/',location.href).href);
else import('./main.js?v=performance1');
