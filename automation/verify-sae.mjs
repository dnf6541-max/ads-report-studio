import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import encoded from '../data-base64.mjs';
import {buildModel,analysisRows,filtered,canonical,sha256} from '../analysis.mjs';
import {monthlyGroups,monthlySVG,monthlyCSV,distribution} from '../monthly-boxplot.mjs';
import {saeAnalysis,saeHighlights,saePanel,saeEvidence,saeAudit,saeCSV,studyPeriod} from '../sae-performance.mjs';
import {approvedSource} from '../approval-20261221.mjs';
const pkg=JSON.parse(gunzipSync(Buffer.from(encoded,'base64')));
const m=await buildModel(pkg);
test('approval never supplies engagement evidence or changes the source population',async()=>{
 const prior=await buildModel(pkg,pkg.sources,{applyBatch:false});
 const ids=xs=>xs.map(x=>x.id).sort();
 assert.deepEqual(ids(m.basic),ids(prior.basic));
 assert.deepEqual(ids(m.impact),ids(prior.impact));
 assert.equal(m.pending.length+m.batchApproved.length,prior.pending.length);
 assert.ok(m.batchApproved.every(r=>r.decision==='approved'&&r.scenario!=='01'&&!r.autoReview));
 for(const r of m.batchApproved)assert.ok(approvedSource(await sha256(canonical(r.raw))));
 if(pkg.sourceSnapshot==='공식 CSV 확인 2026-12-18'){
   assert.deepEqual([m.basic.length,m.batchApproved.length,m.pending.length,m.impact.length],[3428,374,0,2773]);
   assert.equal(m.batchApproved.filter(r=>r.version==='2').length,13);
 }
});
test('approval expires on changed fields, new version or linkage',async t=>{
 const r=m.batchApproved[0];
 if(!r)return t.skip('approval cohort no longer in this snapshot');
 const local=rows=>buildModel({reviews:[],sources:[{name:'test',rows}],cases:[]});
 assert.equal((await local([r.raw])).batchApproved.length,1);
 for(const rows of [[{...r.raw,City:'Edited'}],[r.raw,{...r.raw,'Report Version':String(+r.version+1)}],[r.raw,{...r.raw,'Report ID':'new link'}]]){
  const revised=await local(rows);
  assert.equal(revised.batchApproved.length,0);
  assert.equal(revised.basic.length,1);
  assert.ok(revised.pending.length);
 }
});
test('monthly ranks, zeros and pooled other use one calendar regardless of company',()=>{
 const rows=[];
 for(const [company,n] of [['Waymo LLC',5],['B',4],['C',3],['D',2],['E',1]])for(let k=0;k<n;k++)rows.push({company,month:'2026-02'});
 const bounds=[{month:'2026-01'},{month:'2026-03'}];
 const info=monthlyGroups(rows,bounds);
 assert.deepEqual(info.groups.map(g=>g.total),[5,4,3,3]);
 assert.deepEqual(info.groups[3].values,[0,3,0]);
 assert.equal(info.groups[3].mean,1);
 assert.equal(monthlyCSV(info).length,12);
 assert.match(monthlySVG(info),/Waymo 전용 축/);
 assert.match(monthlySVG(info),/그 외 공통 축/);
 const feb=monthlyGroups(rows,bounds,{from:'2026-02',to:'2026-02'});
 assert.equal(feb.groups[0].median,5);
 assert.equal(monthlyGroups(rows,bounds,{from:'2027-01'}).groups.length,0);
});
test('quartile interpolation and Tukey fences use observed values',()=>{
 const q=distribution([0,1,2,3,4,100]);
 assert.deepEqual([q.q1,q.median,q.q3,q.low,q.high,q.outliers],[1.25,2.5,3.75,0,4,[100]]);
 assert.deepEqual(distribution([0,0,0,0,2]).outliers,[2]);
 assert.equal(distribution([3]).mean,3);
 assert.equal(distribution([]),null);
});
test('analysis partitions, source drilldown and exports follow the chosen population',()=>{
 for(const f of [{},studyPeriod,{basis:'confirmed'},{from:'2030-02',to:'2030-04'},{company:'Waymo LLC',roadway:['Intersection']}]){
  const rows=analysisRows(m,f),a=saeAnalysis(rows),info=monthlyGroups(rows,m.basic,f);
  assert.ok(saeAudit(a).every(x=>x.ok));
  assert.equal(a.impact.length,filtered(m.impact,f).length);
  assert.equal(saeCSV(a).length,rows.length);
  assert.equal(saeEvidence(a,'lead').length,a.lead.length);
  assert.equal(monthlyCSV(info).reduce((n,x)=>n+x.보고건수,info.unknown),rows.length);
  assert.doesNotMatch(monthlySVG(info)+saePanel(a,f),/undefined|Infinity|NaN/);
 }
});
test('speed missingness, stopped movement and a speed of zero are separate',()=>{
 const rows=['','0','9'].map((speed,i)=>({month:'2026-03',driver:'None',counterpart:'Animal',decision:'include',raw:{'SV Precrash Speed (MPH)':speed,'SV Pre-Crash Movement':i===1?'Parked':'Stopped'}}));
 const a=saeAnalysis(rows);
 assert.deepEqual(saeHighlights(a)[3].slice(1,3),[1,2]);
 assert.equal(saeEvidence(a,'impactZero')[0],rows[1]);
 assert.equal(saeCSV(a)[0].속도mph,'');
});
test('reference numbers stay distinct from the current vehicle-report counts',t=>{
 if(pkg.sourceSnapshot!=='공식 CSV 확인 2026-12-18')return t.skip('historical source snapshot');
 const a=saeAnalysis(m.basic);
 assert.deepEqual([a.same.length,a.cars.length,a.actor.length,a.back.length,a.side.length],[1541,2796,399,381,723]);
 assert.deepEqual(saeHighlights(a).map(row=>row.slice(1,3)),[[744,755],[544,744],[372,399],[1582,2765]]);
 const info=monthlyGroups(m.basic);assert.equal(info.months.length,65);
 assert.deepEqual(info.groups.map(g=>g.total),[2705,191,155,377]);
});
