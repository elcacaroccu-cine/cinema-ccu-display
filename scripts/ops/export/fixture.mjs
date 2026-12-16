// This function is bundled only on a separate, owner-private test origin.
export async function syntheticRestore(env){
 const slot={date:'2027-01-18',room:'Sala 1',time:'17:00'};
 const event='00000000-0000-4000-8000-000000000002';
 const payload=JSON.stringify({movies:[{...slot,id:'demo',title:'Prueba de recuperación',screenings:[slot]}],candy:[],upcoming:[],specialEvent:{active:false,key:event,type:'image/png'}});
 const db=env.DB;
 await db.batch([
  db.prepare('INSERT OR IGNORE INTO catalog(id,payload,revision,updated_by,change_action) VALUES(1,?,2,?,?)').bind(payload,'demo@example.invalid','Ensayo'),
  db.prepare('INSERT OR IGNORE INTO members(email,role,active) VALUES(?,?,?)').bind('demo@example.invalid','Consulta',1),
  db.prepare('INSERT OR IGNORE INTO catalog_history(revision,payload,actor,action) VALUES(1,?,?,?)').bind(payload,'demo@example.invalid','Prueba'),
  db.prepare('INSERT OR IGNORE INTO audit_log(id,actor,action,target) VALUES(1,?,?,?)').bind('demo@example.invalid','Ensayo','Muestra')
 ]);
 const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN1sAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
 const key='events/'+event;
 if(!await env.BUCKET.head(key))await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:'image/png'},customMetadata:{scope:'synthetic'}});
 const back=await env.BUCKET.get(key);
 if(!back||back.customMetadata.scope!=='synthetic'||new Uint8Array(await back.arrayBuffer()).join()!==bytes.join())throw Error('Medio de prueba');
 if((await db.prepare('SELECT payload FROM catalog WHERE id=1').first()).payload!==payload)throw Error('Muestra incorrecta');
 return {ok:true};
}
