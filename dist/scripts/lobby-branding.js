import {currentBranding,imageKey,pueblaDay} from '../app/branding.js';
import {mediaUrl,publicLink} from '../app/public-links.js';

let current,day,rotateAt,slots=[];
function show(slot){
 const row=slot.rows[slot.index];
 slot.element.hidden=!row;
 slot.element.replaceChildren();
 if(row){
  const a=publicLink(row);
  if(a)slot.element.append(a);
 }
}
export function renderLobbyBranding(config){
 current=config;day=pueblaDay();
 const {background,sponsors}=currentBranding(config,day);
 document.body.dataset.theme=background.theme;
 document.body.style.backgroundImage=imageKey(background.image,'background')?
  'linear-gradient(#f2ebddae,#f2ebddae),url("'+mediaUrl(background.image)+'")':'';
 slots=['header','footer'].map(place=>({
  element:document.querySelector('#'+place+'Sponsor'),index:0,
  rows:sponsors.filter(r=>r.placement===place||(place==='footer'&&r.placement==='both'))
 }));
 slots.forEach(show);
 rotateAt=Date.now()+12000;
}
export function tickBranding(now,paused,minuteChanged){
 if(!current)return;
 if(minuteChanged&&day!==pueblaDay())renderLobbyBranding(current);
 if(paused||now<rotateAt)return;
 for(const slot of slots){
  if(slot.rows.length<2||slot.element.contains(document.activeElement))continue;
  slot.index=(slot.index+1)%slot.rows.length;show(slot);
 }
 rotateAt=now+12000;
}
