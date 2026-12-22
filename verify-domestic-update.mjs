import test from 'node:test';import assert from 'node:assert/strict';import z from 'node:zlib';import encoded from './data-base64.mjs';import {buildModel} from './analysis.mjs';import {DOMESTIC,domesticAudit,domesticFigures,domesticDetailRows} from './domestic-data.mjs';
const pkg=JSON.parse(z.gunzipSync(Buffer.from(encoded,'base64')));

import {contact,target,road,speed,direction,profiles,usSample,bounds} from './domestic-breakdown.mjs';
import {reviewRows,reviewedSummary} from './vehicle-review.mjs';
import {contactPattern} from './supplement.mjs';
import {domesticPanel,vehicleMap} from './domestic-view.mjs';

test('domestic totals reconcile while damage and injury scopes remain separate',()=>{
 assert.deepEqual(DOMESTIC.annual.map(x=>x.count),[7,27,31,82,94]);
 assert.deepEqual([DOMESTIC.total,DOMESTIC.ads,DOMESTIC.general],[241,102,139]);
 assert.ok(domesticAudit().every(x=>x.ok));
 assert.deepEqual([DOMESTIC.injury,DOMESTIC.otherDamage],[348,183]);
 assert.deepEqual(DOMESTIC.highlights.map(x=>[x.count,x.pct]),[[85,'83.3%'],[49,'48.0%'],[45,'44.1%'],[10,'9.8%']]);
});
test('domestic road, contact, target and detailed speed totals match the source populations',()=>{
 for(const p of [contact,road,target,speed]){
  assert.deepEqual(p.all,p.ads.map((v,i)=>v+p.general[i]));
  assert.ok(p.general.every(x=>x>=0));
 }
 assert.deepEqual(profiles.ads.regions,[50,30,10,11,1]);
 assert.deepEqual(profiles.general.regions,[64,53,17,2,3]);
 assert.deepEqual([profiles.ads.known,profiles.general.known],[100,97]);
 assert.deepEqual([profiles.general.junction,profiles.general.passenger],[25,0]);
 assert.deepEqual([profiles.ads.moving,profiles.general.moving],[61,89]);
 assert.deepEqual(direction.unallocated,[3,2,0]);
});
test('domestic implicit overlaps are ranges, not matched cases',()=>{
 assert.deepEqual(DOMESTIC.limits.map(v=>[v.min,v.max]),[[73,85],[62,79],[50,79],[32,49],[28,45]]);
 assert.deepEqual(bounds([1,4],102),{min:0,max:1});
});
test('domestic comparison uses the unfiltered original US sample and one region per record',()=>{
 const rows=reviewedSummary(reviewRows({})).details.map(x=>x.r);
 const count=k=>rows.filter(r=>contactPattern(r)===k).length;
 assert.deepEqual({total:rows.length,front:count('front'),rear:count('rear'),side:count('side'),mixed:count('multiple'),unknown:count('unknown')},usSample);
 assert.ok(rows.every(r=>r.month.startsWith('2026')&&!/parking/i.test(r.raw['Roadway Type'])));
});
test('domestic tables, sources, diagrams and downloads stay in sync',()=>{
 const figures=domesticFigures();
 assert.equal(new Set(figures.map(f=>f.id)).size,23);
 for(const f of figures){
  assert.ok(f.insight&&f.note);
  if(f.rows)assert.ok(f.rows.every(r=>r.length===f.columns.length));
 }
 assert.equal(domesticDetailRows().length,125);
 assert.equal((domesticPanel().match(/data-kr-topic=/g)||[]).length,6);
 for(const key of ['all','ads','general'])assert.ok(vehicleMap(key,true).includes(profiles[key].total+'건'));
 assert.ok(!domesticPanel().includes('undefined'));
});

test('2026 reporting totals after the December narrative review retain both source-bound restorations and contradictory contact classification',async()=>{const m=await buildModel(pkg);assert.equal(m.ads.filter(r=>r.month.startsWith('2026')).length,1375);assert.equal(m.impact.filter(r=>r.month.startsWith('2026')).length,1294);assert.equal(m.pending.length,0);assert.equal(m.ads.find(r=>r.id==='30270-14422').scenario,'C');assert.equal(m.ads.find(r=>r.id==='30270-16293').scenario,'08');const next=structuredClone(pkg.sources);for(const s of next)for(const r of s.rows)if(r['Report ID']==='30270-16293'&&r['Report Version']==='2')r.City='source changed';const changed=await buildModel(pkg,next);assert.ok(changed.pending.some(r=>r.id==='30270-16293'));});
