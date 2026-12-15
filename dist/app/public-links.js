import {imageKey,httpsLink} from './branding.js';
import {PUBLIC_API} from './catalog.js';
export function mediaUrl(ref){
 return imageKey(ref)?new URL(ref,PUBLIC_API).href:ref;
}
export function publicLink(row){
 const href=httpsLink(row.url);
 if(!href)return null;
 const a=document.createElement('a');
 a.href=href;a.rel='noopener noreferrer';a.target='_blank';
 a.title=row.name;
 if(imageKey(row.logo,'logo')){
  const logo=document.createElement('img');logo.src=mediaUrl(row.logo);logo.alt='';
  a.append(logo);
 }
 const text=document.createElement('span');text.textContent=row.name;
 a.append(text);
 return a;
}
export function renderLinks(container,items){
 const links=items.map(publicLink).filter(Boolean);
 container.hidden=!links.length;
 container.textContent='';
 for(const link of links)container.appendChild(link);
}
