import {esc} from './util.js?v=security1';
import {validateExhibition,exhibitionDates} from './screenings.js?v=security1';
const weekdays=[[1,'Lunes'],[2,'Martes'],[3,'Miércoles'],[4,'Jueves'],[5,'Viernes'],[6,'Sábado'],[0,'Domingo']];
export function premiereFields(record){
 const run=record.exhibition||{start:'',end:'',room:'Sala 1',times:['17:00'],weekdays:[0,1,2,3,4,5,6],excludedDates:[]};
 return '<fieldset class="premiere"><legend>Periodo de Cine estreno</legend><p>Una ficha por película y sala. Para exhibirla en otra sala, crea otro estreno con su propio periodo y horarios.</p><div class="fields">'+
 [['runStart','Primera fecha','date',run.start],['runEnd','Última fecha (incluida)','date',run.end],['runRoom','Sala','text',run.room]].map(([name,label,type,value])=>'<label>'+label+'<input name="'+name+'" type="'+type+'" required value="'+esc(value)+'"></label>').join('')+
 '<label>Funciones por día<select name="runCount">'+[1,2,3,4,5].map(n=>'<option value="'+n+'" '+(n===run.times.length?'selected':'')+'>'+n+'</option>').join('')+'</select></label></div><div id="runTimes" class="fields">'+run.times.map(timeField).join('')+'</div><fieldset><legend>Días de la semana</legend><div class="weekdayChoices">'+weekdays.map(([day,label])=>'<label><input type="checkbox" name="runDay" value="'+day+'" '+(run.weekdays.includes(day)?'checked':'')+'> '+label+'</label>').join('')+'</div></fieldset><label>Fechas que no tendrán funciones (opcional)<textarea name="runExclusions" placeholder="2026-12-25, 2027-01-01">'+esc(run.excludedDates.join(', '))+'</textarea></label><small>Escribe las fechas como año-mes-día, separadas por comas o saltos de línea.</small><p id="runSummary" role="status"></p></fieldset>';
}
function timeField(time,index){return '<label>Horario '+(index+1)+'<input type="time" required name="runTime_'+index+'" value="'+esc(time)+'"></label>'}
export function resizePremiere(form){
 const box=form.querySelector('#runTimes'),count=Number(form.elements.runCount.value);
 while(box.children.length>count)box.lastElementChild.remove();
 while(box.children.length<count)box.insertAdjacentHTML('beforeend',timeField('',box.children.length));
}
export function readPremiere(form){
 const run={start:form.elements.runStart.value,end:form.elements.runEnd.value,room:form.elements.runRoom.value.trim(),times:Array.from({length:Number(form.elements.runCount.value)},(_,i)=>form.elements['runTime_'+i].value),weekdays:Array.from(form.querySelectorAll('[name=runDay]:checked'),input=>Number(input.value)),excludedDates:form.elements.runExclusions.value.split(/[,\s]+/).filter(Boolean)};
 validateExhibition(run);return run;
}
export function previewPremiere(form){
 const summary=form.querySelector('#runSummary');if(!summary)return;
 try{const run=readPremiere(form),days=exhibitionDates(run);summary.textContent=days.length+' días de exhibición · '+days.length*run.times.length+' funciones · '+run.room+'. Se publican juntas al guardar.'}
 catch(error){summary.textContent=error.message}
}
export function premiereSummary(record){const r=record.exhibition;return r?r.start+' al '+r.end+' · '+r.room+' · '+r.times.join(' / ')+' · '+exhibitionDates(r).length+' días':''}
