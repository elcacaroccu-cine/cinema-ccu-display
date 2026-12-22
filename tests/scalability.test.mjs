import test from 'node:test';
import assert from 'node:assert/strict';
import {measure} from '../scripts/lab/scale.mjs';

// The v5 failures are preserved in docs/evidence/scale-v*.json.
for(const n of [1,2,10,25,50]){
 test('Escala local · '+n+' sedes, aislamiento, capacidad y recuperación',async()=>{
  const {views,edits,reports,control,sixMonths}=await measure(n,2);
  assert.equal(views.burst.versionQueries,2*n);
  assert.equal(views.burst.bodyQueries,0);
  assert.equal(views.projectedMonth.polls,86400*n);
  assert.equal(edits.conflicts,n===1?1:0);
  assert.equal(control.screenings,reports.required);
  assert.equal(reports.fit,reports.required);
  assert.equal(reports.wholeDays,30);
  assert.equal(reports.restoredReports,120);
  if(n>=10)assert.ok(reports.requiredBytes>400000);
  if(n===2){
   assert.equal(sixMonths.required,1440);
   assert.equal(sixMonths.fit,1440);
   assert.equal(sixMonths.restoredReports,720);
  }
 });
}
