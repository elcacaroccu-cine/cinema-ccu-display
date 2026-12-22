// Offline rehearsal only. Trusted snapshots, no HTTP restore route or account changes.
import {createHash,randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const checksum=body=>createHash('sha256').update(body).digest('hex');

export async function saveVenueCopy(db,owner,alias){
 const [head,venue,reports]=await db.batch([
  db.prepare('SELECT seq,shared FROM lab_head WHERE owner=?').bind(owner),
  db.prepare('SELECT body FROM lab_venue WHERE owner=? AND alias=?').bind(owner,alias),
  db.prepare('SELECT slot,day,run,body FROM lab_report WHERE owner=? AND alias=? ORDER BY slot').bind(owner,alias)
 ]);
 const {seq,shared}=head.results[0],body=venue.results[0].body;
 const data=JSON.stringify({format:1,owner,alias,shared,body,reports:reports.results});
 return {seq,data,checksum:checksum(data)};
}

export async function restoreVenueCopy(db,owner,alias,expected,copy){
 assert.equal(checksum(copy.data),copy.checksum,'Copia alterada');
 const saved=JSON.parse(copy.data);
 assert.deepEqual([saved.format,saved.owner,saved.alias,JSON.parse(saved.body).site.alias],[1,owner,alias,alias]);
 const tag=randomUUID();
 const statements=[
  db.prepare(`UPDATE lab_head SET seq=seq+1,feed=seq+1,tag=? WHERE owner=? AND seq=? AND shared=?
   AND EXISTS(SELECT 1 FROM lab_venue WHERE owner=? AND alias=?)`)
   .bind(tag,owner,expected,saved.shared,owner,alias),
  db.prepare(`UPDATE lab_venue SET body=?,changed=?,published=? WHERE owner=? AND alias=?
   AND EXISTS(SELECT 1 FROM lab_head WHERE owner=? AND tag=?)`).bind(saved.body,expected+1,expected+1,owner,alias,owner,tag),
  db.prepare(`DELETE FROM lab_report WHERE owner=? AND alias=?
   AND EXISTS(SELECT 1 FROM lab_head WHERE owner=? AND tag=?)`).bind(owner,alias,owner,tag)
 ];
 for(let i=0;i<saved.reports.length;i+=100){
  const rows=saved.reports.slice(i,i+100);
  for(const r of rows)assert.equal(JSON.parse(r.body).alias,alias);
  statements.push(db.prepare(`INSERT INTO lab_report(owner,alias,slot,day,run,body)
   SELECT owner,?,json_extract(value,'$.slot'),json_extract(value,'$.day'),
    json_extract(value,'$.run'),json_extract(value,'$.body')
   FROM lab_head,json_each(?) WHERE owner=? AND tag=?`).bind(alias,JSON.stringify(rows),owner,tag));
 }
 const [result]=await db.batch(statements);
 assert.equal(result.meta.changes,1,'La copia o la revisión ya no son compatibles');
}
