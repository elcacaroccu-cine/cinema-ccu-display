import test from 'node:test';
import assert from 'node:assert/strict';
import {measure} from '../scripts/lab/scale.mjs';

// Characterize v5. Revisit the guardrails below if its storage model changes.
for(const n of [1,2,10,25,50]){
 test('Escala local · '+n+' sedes, aislamiento, capacidad y recuperación',async()=>{
  const {views,edits,reports,control,sixMonths}=await measure(n,2);
  assert.equal(views.burst.readsPerBurst,2*n);
  assert.equal(views.projectedMonth.polls,86400*n);
  assert.equal(edits.conflicts,Math.max(n-1,1));
  assert.equal(control.screenings,reports.required);
  assert.ok(reports.bytes<=400000);
  if(n<=2){
   assert.equal(reports.fit,reports.required);
   assert.equal(reports.nextStatus,null);
   assert.equal(reports.wholeDays,30);
  }else{
   assert.ok(reports.fit<reports.required);
   assert.equal(reports.nextStatus,413);
  }
  if(n===2){
   assert.equal(sixMonths.required,1440);
   assert.ok(sixMonths.wholeDays>=30&&sixMonths.wholeDays<180);
   assert.equal(sixMonths.nextStatus,413);
  }
 });
}
