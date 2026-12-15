// Synthetic in-memory preview. Never bundled in the production Worker.
import {environment} from '../../tests/support.mjs';
import {dates} from '../../dist/scripts/util.js';
export function previewEnvironment(){
 const env=environment(),[today,tomorrow,last]=dates();
 const common={year:2026,rating:'B',price:50,free:true,active:true,poster:'/assets/roma.svg',trailer:'https://www.youtube.com/watch?v=abcdefghijk',synopsis:'Película ficticia para comprobar la lectura de la cartelera, los horarios y sus contenidos. '.repeat(16),awards:'Reconocimiento ficticio para probar texto extenso en el espacio disponible. '.repeat(5)};
 const catalog={movies:[{...common,id:'test-period-1',title:'Estreno ficticio · Sala 1',exhibition:{start:today,end:last,room:'Sala 1',times:['12:00','14:30','17:00','19:30','22:00'],weekdays:[0,1,2,3,4,5,6],excludedDates:[]}},{...common,id:'test-period-2',title:'Estreno ficticio · Sala 2',exhibition:{start:tomorrow,end:last,room:'Sala 2',times:['16:00','18:30'],weekdays:[0,1,2,3,4,5,6],excludedDates:[]}},{...common,id:'test-legacy',title:'Función individual ficticia',date:today,time:'18:00',room:'Sala 2'}],candy:[{id:'test-product',title:'Palomitas de prueba',category:'Dulcería',price:25,description:'Producto ficticio para comprobar precio y descripción. '.repeat(8),poster:'/assets/palomitas.svg',active:true}],upcoming:[{id:'test-upcoming',title:'Próximamente · Ejemplo ficticio',year:2026,date:last,label:'PRÓXIMAMENTE',poster:'/assets/nubes.svg',trailer:'https://www.youtube.com/watch?v=abcdefghijl',active:true}],presentation:{bannerEnabled:true,bannerImage:'/assets/ciclo-cuerpos.png',bannerAlt:'Muestra de cabecera · ensayo ficticio',qrEnabled:true,qrImage:'/assets/facebook-qr.png',qrUrl:'https://www.facebook.com/salasdecinedearte/',qrLabel:'Consulta de prueba'},specialEvent:{active:false}};
 env.sql.prepare('INSERT INTO catalog(id,payload,revision) VALUES(1,?,1)').run(JSON.stringify(catalog));
 const objects=new Map();
 env.BUCKET={async put(key,bytes,options){const b=Buffer.from(bytes);objects.set(key,{body:b,size:b.length,httpMetadata:options.httpMetadata})},async head(key){return objects.get(key)||null},async get(key){return objects.get(key)||null}};
 return {env,catalog};
}
