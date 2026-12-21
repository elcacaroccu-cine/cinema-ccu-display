// In-memory test double only. This module is excluded from the deployed Worker.
import {DatabaseSync} from 'node:sqlite';
export function localD1(){
 const sql=new DatabaseSync(':memory:');
 return {prepare(query){
  const action=(...args)=>({
   first:async()=>sql.prepare(query).get(...args),
   run:async()=>({meta:sql.prepare(query).run(...args)})
  });
  return {bind:action,...action()};
 }};
}
