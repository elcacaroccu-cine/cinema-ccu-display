import {pathToFileURL} from 'node:url';
import {readFileSync as read,writeFileSync} from 'node:fs';
import {networkDocument} from '../central/network.mjs';
import {formats,limits} from '../central/culture.mjs';
import {pageCss,pageClient,symbol} from '../central/pages.mjs';

const file=p=>read(new URL(p,import.meta.url),'utf8');
const manifest=JSON.parse(file('../../dist/app/manifest.webmanifest'));
Object.assign(manifest,{name:'Cinema CCU · Red de ensayo',short_name:'Red CCU',start_url:'./?app=1',description:'Consulta privada con datos ficticios.'});
const palette=file('palette.css');
const assets={
 '/red/sw.js':[file('app-worker.js'),'text/javascript'],
 '/qr.mjs':[file('vendor/qrcode.mjs'),'text/javascript'],
 '/aplicacion.css':[palette+file('apps.css'),'text/css'],
 '/instalar.js':[file('install.js'),'text/javascript'],
 '/volver.css':[file('navigation.css'),'text/css'],
 '/volver.js':[file('navigation.js'),'text/javascript'],
 '/lab.css':[palette+file('lab.css')+'\n'+file('observatory.css')+'\n'+file('catalog.css'),'text/css'],
 '/lab.js':[file('share.js')+'\n'+file('client.js')+'\n'+file('../central/identification-client.js'),'text/javascript'],
 '/cartelera/estilo.css':[pageCss,'text/css'],
 '/cartelera/pantalla.js':[pageClient,'text/javascript'],
 '/red/':[networkDocument().replace('Ensayo local','Laboratorio privado'),'text/html'],
 '/red/estilo.css':[file('../central/network.css'),'text/css'],
 '/red/consulta.js':[file('../central/network-client.js'),'text/javascript'],
 '/red/app.webmanifest':[JSON.stringify(manifest),'application/manifest+json'],
 '/red/ccu.png':[symbol.toString('base64'),'image/png']
};
for(const {src} of manifest.icons)assets['/red/'+src]=[read(new URL('../../dist/app/'+src,import.meta.url)).toString('base64'),'image/png'];
// Bundle only the portable functions. Never pull SQLite or a production endpoint into the Worker.
const pages=file('../central/pages.mjs');
function part(a,b){
 const start=pages.indexOf(a),end=b?pages.indexOf(b,start):pages.length;
 if(start<0||end<=start)throw Error('Revisar contrato de plantillas de sede');
 return pages.slice(start,end);
}
const code=[
 'const {formats,limits,assets}='+JSON.stringify({formats,limits,assets})+';',
 file('../../dist/scripts/util.js').split('\n').filter(x=>/^export const (money|esc|pretty)=/.test(x)).join('\n'),
 file('../../dist/scripts/screenings.js'),part('export const nextDay','export function pageLinks'),
 part('function cardMarkup').replace('Ensayo local','Laboratorio privado'),
 file('../../dist/scripts/event-youtube.js'),file('../central/identification.js'),file('catalogs.js'),file('program.js'),file('model.js'),file('observatory.js'),file('observatory-view.js'),file('catalog-view.js'),file('admin.js'),file('return.js'),file('storage.js'),file('apps.js'),file('identity.js'),file('worker.js')
].join('\n').replace(/^export (?=(?:function|const) )/gm,'');
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href&&process.argv[2])writeFileSync(process.argv[2],code);
export default code;
