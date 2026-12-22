// Regression checks for the December 2026 narrative review. Run against this release's source package.
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import encoded from '../data-base64.mjs';
import {analysisRows,buildModel} from '../analysis.mjs';
import {controlEvidence} from '../extended.mjs';
import {engagementCSV} from '../engagement-panel.mjs';
import {normalizedNarrative} from '../engagement-review.mjs';
import {monthlyTrend} from '../monthly-trend.mjs';
import {applyApprovals} from '../manual-review.mjs';

const pkg=JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64')));
const m=await buildModel(pkg);
const counts=(rows,f)=>Object.fromEntries(Object.entries(Object.groupBy(rows,f)).map(([k,xs])=>[k,xs.length]));
const find=id=>m.ads.find(r=>r.id===id);

test('reassessment preserves groups, version selection and the approval ledger',async()=>{
 const before=await buildModel(pkg,pkg.sources,{applyEngagement:false});
 assert.equal(before.impact.length,2773);
 assert.equal(m.basic.length,3429);
 assert.deepEqual(m.basic.map(r=>[r.id,r.members,r.version,r.narrativeVersion]),before.basic.map(r=>[r.id,r.members,r.version,r.narrativeVersion]));
 const old=new Map(before.ads.map(r=>[r.id,r.decision]));
 assert.ok(m.ads.every(r=>r.engagement?.previous===old.get(r.id)));
 assert.deepEqual(counts(m.batchApproved,r=>r.decision),{include:357,non_ads:16,conflict:1});
 const changed=m.ads.filter(r=>old.get(r.id)!=='approved'&&r.decision!==old.get(r.id));
 assert.deepEqual(changed.map(r=>r.id).sort(),['30413-1207','30413-6032','30413-9723','30414-3903']);
 assert.ok(changed.every(r=>r.decision==='insufficient'));
 assert.equal(m.pending.length,0);
 assert.equal(m.impact.length,3127);
});
test('decision counts by field, written evidence and inclusion align',()=>{
 assert.deepEqual(counts(m.ads,r=>r.engagement.level),{A:2582,B:466,V:79,N:252,U:48,X:2});
 assert.deepEqual(counts(m.ads.filter(r=>r.engagement.status==='Verified Engaged'),r=>r.decision),{include:1831,non_ads:45,insufficient:5});
 assert.deepEqual(counts(m.ads.filter(r=>r.engagement.status==='Verified Not Engaged'),r=>r.decision),{non_ads:59,conflict:2});
 assert.deepEqual(m.ads.filter(r=>r.decision==='conflict').map(r=>r.id).sort(),['30270-11502','30270-17483']);
 const exported=engagementCSV(m.ads);
 assert.equal(new Set(exported.map(r=>r.보고번호)).size,3429);
 assert.ok(exported.every(r=>r.운행판단원문&&normalizedNarrative(r.사고경위).includes(r.운행판단원문)&&r.판단이유));
 assert.ok(m.ads.every(r=>r.engagement.level!=='V'||r.engagement.status==='Verified Engaged'));
 assert.ok(m.ads.every(r=>r.decision!=='non_ads'||controlEvidence(r)));
});
test('control transitions, remote help, correction and first contact',()=>{
 for(const id of ['30270-17574','30270-17485','30270-14702','34966-17064','30530-13119','30410-16824','30610-17194'])assert.equal(find(id).decision,'include',id);
 for(const id of ['30410-16407','30410-15730','31101-15501','13781-15395','30490-13120'])assert.equal(find(id).decision,'insufficient',id);
 for(const id of ['30270-9476','30291-17388','30291-17071','34952-16883'])assert.equal(find(id).decision,'non_ads',id);
 assert.equal(controlEvidence(find('13781-17780')).controlCategory,'remote_direct');
 assert.equal(controlEvidence(find('30610-17762')).controlCategory,'on_board_transition');
 assert.equal(find('30270-4').narrativeVersion,'1');
});
test('monthly totals follow incident month for all three analysis bases',()=>{
 for(const basis of ['basic','reported','confirmed']){
  const filter={basis},selected=analysisRows(m,filter),trend=monthlyTrend(m,filter);
  const sum=i=>trend.rows.reduce((s,x)=>s+x[i],0);
  assert.equal(sum(1),selected.length);
  assert.equal(sum(3),3127);
  assert.equal(sum(4),basis==='confirmed'?0:50);
  for(const [month,total,,ads] of trend.rows){
   const rs=selected.filter(r=>r.month===month);
   assert.equal(total,rs.length);
   assert.equal(ads,rs.filter(r=>r.decision==='include').length);
  }
 }
});
test('an edited batch source, linked report or earlier evidence version cannot retain the reviewed decision',async()=>{
 const sources=structuredClone(pkg.sources);
 const group=m.ads.find(r=>r.members.length>1&&r.decision==='include');
 const member=group.members.find(id=>id!==group.id);
 for(const s of sources)for(const r of s.rows){
  const id=r['Report ID'];
  if(id==='13781-17780'||id===member||id==='30270-4'&&r['Report Version']==='1')r.Narrative+=' updated';
 }
 const changed=await buildModel(pkg,sources);
 for(const id of ['13781-17780',group.id,'30270-4']){
  assert.ok(changed.pending.some(r=>r.id===id),id);
  assert.ok(!changed.ads.some(r=>r.id===id),id);
 }
});
test('browser approval rebuild retains the reviewed state',async()=>{
 const {model}=await applyApprovals(pkg,pkg.sources,[]);
 assert.deepEqual(model.ads.map(r=>[r.id,r.decision]),m.ads.map(r=>[r.id,r.decision]));
});
