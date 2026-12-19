// A fixed exercise for the fictional cineclubs. Only called by the portable sample.
import {cultureStore} from './culture.mjs';

export function sampleReadings(db,distribution,film,change,now,published){
 const editor=cultureStore(db,distribution,{now});
 const net='coordinacion';
 change(distribution,'',{action:'send',cycle:'El tiempo del agua',films:['film-01',film],venues:published});
 const offer=distribution.view(net,'').offers.find(o=>o.cycle).offer;
 for(const venue of published)change(distribution,venue,{action:'accept',offer});
 function publish(fields){
  change(editor,'',{action:'save',entry:'',starts:'2027-01-15',ends:'2027-01-23',author:'Cuaderno del cineclub',
   credits:'Texto original para esta muestra',sources:'',tags:'',film:'',venue:'',offer:'',...fields});
  const entry=editor.view(net,'').items[0].entry;
  change(editor,'',{action:'publish',entry,confirm:'yes'});
 }
 publish({kind:'Actividad formativa',title:'El sonido de una puerta que nunca vemos',venue:'demo-b',
  tags:'Sonido, fuera de campo, taller',body:`Taller de escucha · 19 de enero de 2027, 17:00 h · Foro del Valle. Duración de 30 minutos. Actividad ficticia de la muestra.

Durante un minuto, escucha con los ojos cerrados. Anota tres sonidos y dibuja dónde imaginas que está cada uno. Compara tu mapa con el de otra persona.

En parejas, inventen una escena de seis planos. Hay una puerta que nadie ve. ¿Qué tendrían que oír los espectadores para saber si alguien acaba de llegar o se ha ido para siempre?`});
 publish({kind:'Material didáctico',title:'Dos maneras de esperar la noche',film:film+':1',venue:'demo-a',
  tags:'Luz, fotografía, conversación',body:`Antes de ver Cinco lunas de agosto, elige una ventana del encuadre. Cada vez que reaparezca, observa qué se distingue a través del cristal y qué se refleja en él.

Al salir, pide a otra persona que describa el momento en que para ella cayó la noche. ¿Fue un cambio de luz, una voz que se apagó o un corte? Localicen la diferencia entre sus dos recuerdos.`});
 publish({kind:'Ensayo',title:'Lo que dura una mirada',tags:'Montaje, duración, punto de vista',
  body:`Una mujer mira hacia la derecha. Un corte nos muestra una silla vacía. Es fácil atribuirle a la mujer una ausencia, aunque la cámara apenas haya registrado un movimiento de sus ojos.

Probemos a dejar el plano de la silla diez segundos más. Acaso aparezca una mancha de sol en el respaldo. Tal vez empecemos a esperar que alguien se siente. La silla, que parecía explicar la mirada, ha empezado a producir otra pregunta.

Al discutir una película solemos recordar qué imagen siguió a cuál. Conviene añadir una pregunta más difícil de contestar de memoria. ¿Cuánto tiempo nos dejaron a solas con cada una?`});
 publish({kind:'Texto curatorial',title:'¿En qué dirección corre un recuerdo?',film:'film-01:1',offer,
  tags:'Memoria, cineclub, montaje',sources:'El río de papel y Cinco lunas de agosto, películas ficticias de este ejercicio',
  body:`En El río de papel, una hoja doblada abandona el encuadre por la izquierda. En la imagen siguiente, otra mano desdobla una carta. Entre esos dos gestos cabe un viaje entero. También cabe la duda de que se trate de la misma hoja.

El ciclo El tiempo del agua reúne esa travesía y las noches de Cinco lunas de agosto. Una película confía en el movimiento del río. La otra vuelve a mirar una ventana hasta que su reflejo cambia. Las dos nos piden reconstruir un tiempo que la cámara dejó fuera.

Para abrir la conversación, ensayemos un pequeño desacuerdo. ¿Qué detalle de la segunda imagen les hizo confiar en la primera? ¿En qué momento dejaron de hacerlo?`});
 return editor.audience(published);
}
