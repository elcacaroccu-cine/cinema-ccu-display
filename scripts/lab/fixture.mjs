// In-memory test double only. This module is excluded from the deployed Worker.
import {DatabaseSync} from 'node:sqlite';
export function localD1(trace=()=>{}){
 const sql=new DatabaseSync(':memory:');
 return {close:()=>sql.close(),prepare(query){
  const action=(...args)=>{
   function execute(){
    trace(query);
    const stmt=sql.prepare(query);
    return stmt.columns().length?{results:stmt.all(...args),meta:{changes:0}}:
     {results:[],meta:stmt.run(...args)};
   }
   return {execute,first:async()=>execute().results[0],run:async()=>execute(),all:async()=>execute()};
  };
  return {bind:action,...action()};
 },async batch(statements){
  sql.exec('BEGIN');
  try{
   const rows=statements.map(s=>s.execute());
   sql.exec('COMMIT');
   return rows;
  }catch(e){sql.exec('ROLLBACK');throw e}
 }};
}

export async function seedLegacy(db,owner,state,rev=1){
 await db.prepare('CREATE TABLE IF NOT EXISTS lab_v1(owner TEXT PRIMARY KEY,rev INTEGER NOT NULL,payload TEXT NOT NULL)').run();
 await db.prepare('INSERT INTO lab_v1(owner,rev,payload) VALUES(?,?,?)').bind(owner,rev,JSON.stringify(state)).run();
}
