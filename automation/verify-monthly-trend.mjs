import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import encoded from '../data-base64.mjs';
import {applyApprovals} from '../manual-review.mjs';
import {analysisRows,CAR,roadwayKey} from '../analysis.mjs';
import {monthlyTrend,trendCSV,trendSVG,trendPanel} from '../monthly-trend.mjs';
import {DOMESTIC as d,domesticAudit,domesticFigures} from '../domestic-data.mjs';
import {controlEvidence} from '../extended.mjs';
const pkg=JSON.parse(gunzipSync(Buffer.from(encoded,'base64')));
const {model:m}=await applyApprovals(pkg,pkg.sources,[]);
const sum=(xs,k)=>xs.reduce((s,x)=>s+x[k],0);
const ref=m.sources.some(s=>s.sha256==='0256261c37ca9149325205cd73afe8e84d9569a6b2d0c735736d082c6688c8f5');

test('linked operator report is counted once without assuming ADS at contact',{skip:!ref},()=>{
 const r=m.basic.filter(x=>x.members.includes('988-5310')||x.members.includes('30530-5289'));
 assert.equal(r.length,1);
 const [a]=r;assert.equal(a.id,'30530-5289');assert.equal(a.month,'2023-03');
 assert.equal(a.decision,'non_ads');assert(!m.impact.includes(a));assert(CAR.has(a.counterpart));
 assert.equal(controlEvidence(a).controlCategory,'control_unclear');
 assert.match(controlEvidence(a).controlEvidence.join(' '),/disengaged autonomy before impact/);
 assert(!controlEvidence({...a,narrative:'changed'}));
 const p=m.latest.get('988-5310');
 for(const key of ['Same Vehicle ID','Same Incident ID','Narrative'])
  assert.equal(a.raw[key].replace(/\s+/g,' ').trim(),p[key].replace(/\s+/g,' ').trim());
 assert.deepEqual(m.linkedOutsideADS,[]);
 assert.deepEqual([m.rawCount,m.basic.length,m.ads.length,m.impact.length,m.batchApproved.length],[4303,3429,3429,3127,374]);
});

test('each calendar is filtered independently, including the Ford no-incident version',{skip:!ref},()=>{
 const info=monthlyTrend(m);
 assert.deepEqual([1,2,3,4,5].map(k=>sum(info.rows,k)),[3429,2797,3127,50,3429]);
 assert.equal(info.rows.length,65);
 assert.deepEqual(info.rows.at(-1),['2026-11',35,29,32,0,155]);
 assert.deepEqual(info.rows.find(r=>r[0]==='2023-03').slice(1,4),[22,15,18]);
 const a=m.basic.find(x=>x.id==='30530-5289');
 const pair=monthlyTrend(m,{company:a.company,from:'2023-03',to:'2023-04'}).rows;
 assert.deepEqual(pair.map(r=>[r[1],r[5]]),[[1,0],[0,1]]);
 assert.equal(m.versions.has('502-2973|1'),false);
 assert.equal(info.rows.find(r=>r[0]==='2022-06')[5],17);
 assert.equal(info.missingSubmitted,0);
 // User-imported dates must override the snapshot, even when the upload is
 // filtered to a single occurrence month or has a later correction.
 const raw=(id,v,t)=>({'Report ID':id,'Report Version':String(v),'Report Type':t});
 const sample={basic:[{id:'f',month:'2022-05'},{id:'g',month:'2022-06'}],sources:[{
  rows:[raw('f',1,'No New or Updated Incident Reports'),raw('f',2,'Update'),raw('g',2,'Update'),raw('g',1,'Monthly')],
  submissionDates:['MAY-2022','JUN-2022','AUG-2022','JUL-2022']}]};
 assert.deepEqual(monthlyTrend(sample).rows.map(r=>[r[1],r[5]]),[[1,0],[1,1],[0,1]]);
 assert.equal(monthlyTrend(m,{to:'2026-10'}).partial,false);
 assert.match(trendSVG(info),/11월 잠정/);
});

test('graph, CSV and table follow analysis basis, company, dates, roadway and zero-count months',()=>{
 const example=m.basic[0];
 for(const basis of ['basic','reported','confirmed'])for(const params of [{},{from:'2026-01',to:'2026-10'},{company:example.company,roadway:[roadwayKey(example)]},{company:'No match'},{from:'2019-09',to:'2019-09'}]){
  const f={...params,basis},a=monthlyTrend(m,f),r=analysisRows(m,f);
  assert.equal(sum(a.rows,1)+a.missing,r.length);
  assert.equal(sum(a.rows,2),r.filter(x=>x.month&&CAR.has(x.counterpart)).length);
  assert.equal(sum(a.rows,3),r.filter(x=>x.month&&x.decision==='include').length);
  assert.equal(sum(a.rows,4),r.filter(x=>x.month&&!['include','non_ads'].includes(x.decision)).length);
  assert.equal(trendCSV(a).length,a.rows.length);
  assert.match(trendPanel(a),/월별 사고 추이/);
  for(const key of ['both','total','cars','status','dates'])for(const kind of ['line','bar']){
   const svg=trendSVG(a,key,kind);
   assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
   assert.equal((svg.match(/data-tip=/g)||[]).length,a.rows.length);
  }
 }
});

test('Korean totals and mode distributions stay independent from the US basis',()=>{
 assert.deepEqual(d.annual.map(y=>y.count),[7,27,31,82,94]);
 assert.deepEqual([d.total,d.ads,d.general,d.slow,d.injury,d.otherDamage],[241,102,139,85,348,183]);
 assert(domesticAudit().every(a=>a.ok));
 const figures=domesticFigures();
 assert.equal(figures.find(f=>f.id==='domestic-ads').denominator,241);
 assert.equal(figures.find(f=>f.id==='domestic-speed').denominator,102);
 assert.deepEqual(figures.find(f=>f.id==='domestic-mode-years').rows.at(-1),['2026년 1~9월',47,47,94]);
 assert.doesNotMatch(JSON.stringify(figures),/2025년 9월|36\/99건|2026-11-25/);
});
