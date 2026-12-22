import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import encoded from '../data-base64.mjs';
import {buildModel,analysisRows,filtered,canonical,sha256,parseMonth} from '../analysis.mjs';
import {monthlyGroups,monthlySVG,monthlyPanel,monthlyCSV,distribution} from '../monthly-boxplot.mjs';
import {saeAnalysis,saeHighlights,saePanel,saeEvidence,saeAudit,saeCSV,studyPeriod} from '../sae-performance.mjs';
import {approvedSource} from '../approval-20261221.mjs';
const pkg=JSON.parse(gunzipSync(Buffer.from(encoded,'base64')));
const m=await buildModel(pkg);
test('approval never supplies engagement evidence or changes the source population',async()=>{
 const prior=await buildModel(pkg,pkg.sources,{applyBatch:false,applyEngagement:false});
 const approvalOnly=await buildModel(pkg,pkg.sources,{applyEngagement:false});
 const ids=xs=>xs.map(x=>x.id).sort();
 assert.deepEqual(ids(m.basic),ids(prior.basic));
 assert.deepEqual(ids(approvalOnly.impact),ids(prior.impact));
 assert.ok(m.impact.filter(r=>r.approvalDate).every(r=>r.engagement?.previous==='approved'&&r.engagement.quote));
 assert.equal(m.pending.length+m.batchApproved.length,prior.pending.length);
 assert.ok(approvalOnly.batchApproved.every(r=>r.decision==='approved'&&r.scenario!=='01'&&!r.autoReview));
 for(const r of m.batchApproved)assert.ok(approvedSource(await sha256(canonical(r.raw))));
 if(pkg.sourceSnapshot==='공식 CSV 확인 2026-12-18'){
   assert.deepEqual([m.basic.length,m.batchApproved.length,m.pending.length,m.impact.length],[3429,374,0,3127]);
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
test('each remaining company contributes one unrounded monthly mean over the common calendar',()=>{
 const rows=[];
 for(const [company,n] of [['Waymo LLC',5],['B',4],['C',3],['D',2],['E',1]])for(let k=0;k<n;k++)rows.push({company,month:'2026-02'});
 const bounds=[{month:'2026-01'},{month:'2026-03'}];
 const info=monthlyGroups(rows,bounds);
 assert.deepEqual(info.groups.map(g=>g.total),[5,4,3,3]);
 assert.deepEqual(info.groups[0].values,[0,5,0]);
 const other=info.groups[3],csv=monthlyCSV(info);
 assert.deepEqual(other.members,['D','E']);
 assert.deepEqual(other.values,[2/3,1/3]);
 assert.equal(other.mean,0.5);
 assert.equal(other.median,0.5);
 assert.equal(csv.length,15);
 const d=csv.filter(x=>x.보고회사==='D');
 assert.deepEqual(d.map(x=>x.보고건수),[0,2,0]);
 assert.ok(d.every(x=>x.표본수===2&&x.표본값===2/3&&x.월평균===0.5&&x.신고없는개월===2));
 assert.match(monthlyPanel(info),/기타 2개사 월평균/);
 assert.match(monthlySVG(info),/Waymo 전용 축/);
 assert.match(monthlySVG(info),/그 외 공통 축/);
 const feb=monthlyGroups(rows,bounds,{from:'2026-02',to:'2026-02'});
 assert.equal(feb.groups[0].median,5);
 assert.deepEqual(feb.groups[3].values,[2,1]);
 assert.equal(feb.groups[3].mean,1.5);
 const four=monthlyGroups(rows.filter(r=>r.company!=='E'),bounds);
 assert.deepEqual(four.groups[3].values,[2/3]);
 const three=monthlyGroups(rows.filter(r=>!['D','E'].includes(r.company)),bounds);
 assert.equal(three.groups.length,3);
 assert.doesNotMatch(monthlyPanel(three),/기타/);
 assert.equal(monthlyGroups(rows,bounds,{from:'2027-01'}).groups.length,0);
});
test('the analysis filter and chart use the incident month even when submission is later',async()=>{
 const raw={...m.basic[0].raw,'Incident Date':'MAR-2026','Report Submission Date':'2026-04-14','Report Month':'APR','Report Year':'2026'};
 const local=await buildModel({reviews:[],sources:[{name:'test',rows:[raw]}],cases:[]});
 const march=analysisRows(local,{from:'2026-03',to:'2026-03'});
 assert.equal(march.length,1);
 assert.equal(analysisRows(local,{from:'2026-04',to:'2026-04'}).length,0);
 assert.deepEqual(monthlyGroups(march,[{month:'2026-03'},{month:'2026-04'}]).groups[0].values,[1,0]);
 assert.ok(m.basic.every(r=>r.month===parseMonth(r.raw['Incident Date'])));
});
test('the Other box, raw count totals and outlier labels use the same company identities',()=>{
 const names=['A','B','C','Test & Fleet','E','F','G','H','I'];
 const rows=names.flatMap((company,i)=>Array.from({length:[15,14,13,12,1,1,1,1,1][i]},()=>({month:'2026-02',company})));
 const info=monthlyGroups(rows,[{month:'2026-01'},{month:'2026-04'}]);
 const other=info.groups[3],csv=monthlyCSV(info);
 assert.deepEqual(other.outliers,[3]);
 assert.equal(other.total,17);
 assert.equal(csv.reduce((s,r)=>s+r.보고건수,0),rows.length);
 assert.deepEqual([...new Set(csv.filter(r=>r.구분==='기타'&&r.이상치==='Y').map(r=>r.보고회사))],['Test & Fleet']);
 assert.match(monthlySVG(info),/Test &amp; Fleet · 월평균 3.00건/);
 assert.doesNotMatch(monthlyPanel(info),/Test & Fleet|undefined|NaN/);
});
test('quartile interpolation and Tukey fences use observed values',()=>{
 const q=distribution([0,1,2,3,4,100]);
 assert.deepEqual([q.q1,q.median,q.q3,q.low,q.high,q.outliers],[1.25,2.5,3.75,0,4,[100]]);
 assert.deepEqual(distribution([0,0,0,0,2]).outliers,[2]);
 // 7/3 sits exactly at the upper fence computed from Q1=2/3, Q3=4/3.
 const boundary=distribution([1,2,3,4,7],3);
 assert.equal(boundary.high,7/3);
 assert.deepEqual(boundary.outliers,[]);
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
 assert.deepEqual([a.same.length,a.cars.length,a.actor.length,a.back.length,a.side.length],[1542,2797,399,381,723]);
 assert.deepEqual(saeHighlights(a).map(row=>row.slice(1,3)),[[744,755],[544,744],[372,399],[1777,3119]]);
 const info=monthlyGroups(m.basic);assert.equal(info.months.length,65);
 assert.deepEqual(info.groups.map(g=>g.total),[2705,191,155,378]);
 const other=info.groups[3];
 assert.equal(other.values.length,34);
 assert.deepEqual(other.values,other.members.map(name=>m.basic.filter(r=>r.company===name).length/65));
 assert.ok(Math.abs(other.mean-378/(34*65))<1e-12);
 assert.deepEqual([other.low,other.median,other.high],[1/65,3/65,17/65]);
 assert.deepEqual(other.outliers,[92/65,66/65,49/65,29/65]);
 assert.equal(monthlyCSV(info).length,37*65);
 assert.match(monthlySVG(info),/기타 확대/);
 assert.match(monthlyPanel(info),/기타 34개사 월평균과 이상치 보기 · 회사당 평균 0.17건/);
});
