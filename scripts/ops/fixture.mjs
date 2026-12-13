// Disposable synthetic input for recovery rehearsals, never production data.
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {environment} from '../../tests/support.mjs';
import {columns,projectRoot} from './recovery.mjs';

export function writeFixture(directory){
 const target=resolve(directory);if(existsSync(target))throw Error('El destino del fixture ya existe.');
 const env=environment(),seed=JSON.parse(readFileSync(join(projectRoot,'dist/data/cartelera.json'),'utf8'));
 const key='00000000-0000-4000-8000-000000000002';
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
 const date=parts.year+'-'+parts.month+'-'+parts.day;
 const catalog={movies:[{...seed.movies[0],id:'fixture-film',title:'PELÍCULA FICTICIA · Ensayo local',date,time:'17:00',room:'Sala 1',screenings:[{date,time:'17:00',room:'Sala 1'}]}],candy:[],upcoming:[],presentation:{bannerEnabled:false,bannerImage:'',bannerAlt:'Ensayo local',qrEnabled:false,qrImage:'',qrUrl:'',qrLabel:''},specialEvent:{active:false,key,type:'image/png',title:'EVENTO FICTICIO'}};
 env.sql.prepare('INSERT INTO catalog(id,payload,revision) VALUES(1,?,8)').run(JSON.stringify(catalog));
 env.sql.prepare('UPDATE catalog SET revision=9,updated_by=?,change_action=? WHERE id=1').run('fixture@example.invalid','Ensayo ficticio');
 env.sql.prepare('INSERT INTO members(email,role,active) VALUES(?,?,?)').run('programacion@example.invalid','Programación',1);
 env.sql.prepare('INSERT INTO members(email,role,active) VALUES(?,?,?)').run('consulta@example.invalid','Consulta',0);
 const snapshot={format:'cinema-ccu-snapshot-v1',capturedAt:new Date().toISOString(),source:{kind:'synthetic-fixture',description:'Solo datos ficticios; no acredita una exportación productiva'},consistent:true,coverage:{catalog:'complete',members:'complete',catalog_history:'complete',audit_log:'complete',r2:'complete'},gaps:[],tables:Object.fromEntries(Object.entries(columns).map(([table,cols])=>[table,env.sql.prepare(`SELECT ${cols.join(',')} FROM ${table}`).all()])),media:[{key:'events/'+key,file:'media/fixture.png',contentType:'image/png'}]};env.sql.close();
 mkdirSync(target,{mode:0o700});mkdirSync(join(target,'media'),{mode:0o700});
 writeFileSync(join(target,'media/fixture.png'),Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN1sAAAAASUVORK5CYII=','base64'),{mode:0o600});
 writeFileSync(join(target,'snapshot.json'),JSON.stringify(snapshot,null,2)+'\n',{mode:0o600});return snapshot;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==3){console.error('Uso: node scripts/ops/fixture.mjs directorio-nuevo');process.exitCode=1;}
 else{const s=writeFixture(process.argv[2]);console.log(JSON.stringify({fixture:true,catalogRevision:s.tables.catalog[0].revision}));}
}
