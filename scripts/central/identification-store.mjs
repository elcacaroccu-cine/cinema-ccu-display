import {idKindOf} from './identification.js';
import {check} from './store.mjs';

export function registerId(db,principal,data){
 db.exec('CREATE TABLE IF NOT EXISTS rehearsal_id(principal TEXT PRIMARY KEY,kind TEXT NOT NULL) STRICT');
 const prior=db.prepare('SELECT kind FROM rehearsal_id WHERE principal=?').get(principal)?.kind;
 const kind=idKindOf(data,prior,check);
 if(!prior)db.prepare('INSERT INTO rehearsal_id VALUES(?,?)').run(principal,kind);
}
