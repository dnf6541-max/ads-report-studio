import test from 'node:test';
import assert from 'node:assert/strict';
import {diffLatest,eligibleSingleton,reservationAvailable,requestUpperBound} from './monthly-update.mjs';
import {validateDraft,toReview} from './review-contract.mjs';
import {buildModel,canonical,sha256,selectFields,csvExport,parseCSV,analysisRows,reviewedRows,tabFilter,audit} from '../analysis.mjs';
import {scenarioEvidence} from '../scenario-review.mjs';
import {caseAnalysis,caseAnalysisMarkup,reportCases} from '../case-analysis.mjs';
import {controlEvidence,operatingStateSummary} from '../extended.mjs';
import {vehicleCollisionSummary} from '../vehicle-collision-summary.mjs';
import {applyApprovals,createApproval} from '../manual-review.mjs';
const raw={'Report ID':'TEST-1','Report Version':'1','Report Type':'Monthly','Automation System Engaged?':'ADS','Incident Date':'OCT-2026','Reporting Entity':'Test','Crash With':'Passenger Car','SV Pre-Crash Movement':'Stopped','CP Pre-Crash Movement':'Proceeding Straight','SV Contact Area - Rear':'Y','CP Contact Area - Front':'Y','Roadway Type':'Street',Narrative:'The ADS was stopped. Another car struck its rear. ADS remained engaged at impact.'};
const quote=raw.Narrative;
const draft=()=>({decision:'include',reason:'원문 확인',evidence:[quote],scenario:{status:'confirmed',code:'01',reasonKo:'직접 추돌',evidence:[quote]},control:{controlCategory:'unreviewed',controlDetail:'other',controlEvidence:[],reasonCategories:['not_specified']},contribution:{tier:'none',typeLabelKo:'',summaryKo:'',evidence:[],uncertaintyKo:''},detail:{evidence:[quote],facts:['정지 중 후부에 접촉했다.'],vehicleHypotheses:['정차 이유는 무엇인가?'],environmentHypotheses:['시야는 확보되었는가?'],dataNeeded:[{question:'간격은?',material:'영상'}],improvements:{vehicle:['정지 상태 안내 검토'],environment:['시야 확보 검토'],operation:['사고 로그 확보']},limits:'원인 미확정',scene:{setting:'road',motion:'stopped',targetKind:'vehicle',targetLabel:'후행 차량',relation:'behind',stages:['정지','접근','접촉'],caption:'후미 접촉',geometryUnknown:['차로 폭'],evidence:[quote],roadConfirmed:true,waterFilled:false}}});
const verify={accepted:true,issues:[],evidence:[quote]};
test('source delta detects added, changed same version and removed records',()=>{
 const d=diffLatest({latest:new Map([['a',{x:1}],['c',{}]])},{latest:new Map([['a',{x:2}],['b',{}]])});assert.deepEqual(d,{added:['b'],changed:['a'],removed:['c']});
});
test('source row order is not a substantive change',()=>assert.deepEqual(diffLatest({latest:new Map([['a',{a:1,b:2}]])},{latest:new Map([['a',{b:2,a:1}]])}),{added:[],changed:[],removed:[]}));
test('newly linked same accident and vehicle is held for review',()=>{
 const a={...raw,'Same Incident ID':'I','Same Vehicle ID':'V'};
 assert.equal(eligibleSingleton(a,{reviews:[]},new Map([['TEST-1',a],['OTHER',{...a,'Report ID':'OTHER'}]])),false);
 assert.equal(eligibleSingleton(a,{reviews:[{members:['TEST-1','OLD']}]},new Map([['TEST-1',a]])),false);
});
test('reserved budgets survive interrupted runs',()=>{
 const c={runBudgetUSD:20,rollingBudgetUSD:80,budgetWindowDays:32};
 const rows=[{createdAt:new Date().toISOString(),settled:false,reservedUSD:75}];
 assert.equal(reservationAvailable({reservations:rows},c),5);
 rows[0].settled=true;rows[0].actualUSD=2;assert.equal(reservationAvailable({reservations:rows},c),20);
});
test('maximum reasoning output is included in cost reservation',()=>{
 const c={standardInputPerMillionUSD:10,standardOutputPerMillionUSD:50};
 assert.ok(requestUpperBound({input:'한국어',instructions:'x',text:{},max_output_tokens:24000},c)>1.2);
 assert.throws(()=>requestUpperBound({input:'x'.repeat(300000),text:{},max_output_tokens:100},c));
});
test('fabricated evidence cannot enter the report',()=>{const d=draft();d.evidence=['not in source'];assert.ok(validateDraft(d,raw).length);});
test('confirmed scenario requires both participants contact fields',()=>{const r={...raw};delete r['CP Contact Area - Front'];assert.ok(validateDraft(draft(),r).some(x=>x.includes('bilateral')));});
test('water-filled scene needs explicit supporting source',()=>{const d=draft();d.detail.scene.waterFilled=true;assert.ok(validateDraft(d,raw).some(x=>x.includes('water')));});
test('rejected second pass cannot be promoted',async()=>await assert.rejects(toReview(draft(),raw,{...verify,accepted:false},'test','run')));
test('validated new review integrates into counts, scenario and scene, then expires on source changes',async()=>{
 const g=await toReview(draft(),raw,verify,'test','run');assert.deepEqual(validateDraft(draft(),raw),[]);
 const pkg={reviews:[g],sources:[{era:'current',name:'test',sha256:'new',headers:Object.keys(raw),rows:[raw]}],baselineHashes:{current:'old'},cases:[]};
 const model=await buildModel(pkg);assert.equal(model.ads.length,1);assert.equal(model.impact.length,1);assert.equal(model.impact[0].scenario,'01');assert.equal(scenarioEvidence(model.impact[0]).reviewMethod,'two_pass_llm_full_narrative_contact_review');assert.ok(caseAnalysis(model.impact[0]));
 assert.match(caseAnalysisMarkup(model.impact[0]),/보고된 사고 순서/);
 const changed={...pkg,sources:[{...pkg.sources[0],rows:[{...raw,'Roadway Type':'Intersection'}]}]};const m2=await buildModel(changed);assert.equal(m2.impact.length,0);assert.equal(m2.pending.length,1);
});
test('manual transition and remote operation retain distinct categories',async()=>{
 for(const category of ['on_board_transition','remote_direct']){
  const d=draft();d.decision='non_ads';d.control={controlCategory:category,controlDetail:category==='remote_direct'?'remote_human_driving':'other',controlEvidence:[quote],reasonCategories:['not_specified']};
  const g=await toReview(d,raw,verify,'test','run');const pkg={reviews:[g],sources:[{name:'test',era:'current',headers:Object.keys(raw),rows:[raw]}],baselineHashes:{current:'old'},cases:[]};const m=await buildModel(pkg);assert.equal(controlEvidence(m.ads[0]).controlCategory,category);assert.equal(m.impact.length,0);
 }
});
test('new severe reports join case galleries even when the baseline list has no case entry',async()=>{
 const r={...raw,'Highest Injury Severity Alleged':'Serious W/ Hospitalization'};
 const g=await toReview(draft(),r,verify,'test','run');
 const m=await buildModel({reviews:[g],sources:[{name:'test',era:'current',headers:Object.keys(r),rows:[r]}],baselineHashes:{current:'old'},cases:[]});
 assert.equal(reportCases(m.ads,[]).length,1);assert.equal(reportCases(m.ads,[])[0].id,r['Report ID']);assert.ok(reportCases(m.ads,[])[0].summary.includes('후부'));
 const nonAds=structuredClone(m.ads[0]);nonAds.decision='non_ads';assert.ok(caseAnalysis(nonAds));assert.equal(reportCases([nonAds],[]).length,1);
});

test('Narrative whitespace normalization preserves literal words and still rejects altered facts',()=>{
 const r={...raw,Narrative:quote.replaceAll(' ', '\n  ')};
 assert.deepEqual(validateDraft(draft(),r),[]);
 const d=draft();d.evidence=[quote.replace('stopped','moving')];
 assert.ok(validateDraft(d,r).some(x=>x.includes('not literal')));
});

async function reviewedPackage(rows,groups=rows.map(r=>[r['Report ID']])) {
 const byId=new Map(rows.map(r=>[r['Report ID'],r]));
 const reviews=await Promise.all(groups.map(async members=>{
   const id=members[0],fingerprints={};
   for(const member of members)fingerprints[member]=await sha256(canonical(byId.get(member)));
   return {id,members,fingerprints,narrativeVersion:'1',narrativeFingerprint:fingerprints[id],decision:'include'};
 }));
 return {reviews,reviewIncidentIds:Object.fromEntries(rows.map(r=>[r['Report ID'],r['Same Incident ID']])),
    sources:[{name:'test',era:'current',rows,headers:Object.keys(rows[0])}],cases:[]};
}
const incidentRow=(id='TEST-1',key='old',vehicle='truck')=>({...raw,'Report ID':id,'Same Incident ID':key,'Same Vehicle ID':vehicle});
function refresh(pkg,rows){
 return buildModel(pkg,[{...pkg.sources[0],rows}]);
}
test('only a one-to-one incident relabel preserves the signed review, current CSV and future rotations',async()=>{
 const original=incidentRow(),pkg=await reviewedPackage([original]);
 for(const key of ['next','newer']){
  const row=incidentRow('TEST-1',key);
  const m=await refresh(pkg,[row]);
  assert.equal(m.ads.length,1);assert.equal(m.pending.length,0);
  assert.equal(m.ads[0].incidentIdCarried,true);assert.equal(m.impact[0].reviewRawFingerprint,pkg.reviews[0].fingerprints['TEST-1']);
  assert.equal(m.ads[0].raw['Same Incident ID'],key);assert.equal(m.ads[0].evidenceRaw['Same Incident ID'],key);
  assert.equal(pkg.reviewIncidentIds['TEST-1'],'old');
 }
 assert.equal((await buildModel(pkg)).ads[0].incidentIdCarried,false);
 const unbound={...pkg,reviewIncidentIds:undefined};
 assert.equal((await refresh(unbound,[incidentRow('TEST-1','next')])).pending.length,1);
});
test('a relabel cannot hide a changed report, vehicle, movement, contact, Narrative, version or missing key',async()=>{
 const pkg=await reviewedPackage([incidentRow()]);
 for(const edit of [{Narrative:'different evidence'},{'Same Vehicle ID':'other'},{'Report Version':'2'},
    {'SV Pre-Crash Movement':'Parking'},{'CP Contact Area - Front':'N'},{'Highest Injury Severity Alleged':'Unknown'},
    {'Same Incident ID':' '},{'Same Incident ID':'Unknown'},{'Roadway Type':'Intersection'}]){
  const m=await refresh(pkg,[{...incidentRow('TEST-1','new'),...edit}]);
  assert.equal(m.ads.length,0);assert.equal(m.pending.length,1);
 }
 const approval={...pkg,reviews:[{...pkg.reviews[0],userApproval:{id:'TEST-1'}}]};
 assert.equal((await refresh(approval,[incidentRow('TEST-1','new')])).pending.length,1);
});
test('a linked pair remains one report; split, merge and newly linked reports are held',async()=>{
 const a=incidentRow('a'),b=incidentRow('b'),nextA=incidentRow('a','new'),nextB=incidentRow('b','new');
 const pair=await reviewedPackage([a,b],[['a','b']]);
 const kept=await refresh(pair,[nextB,nextA]);
 assert.equal(kept.ads.length,1);assert.deepEqual(kept.ads[0].members,['a','b']);assert.equal(kept.pending.length,0);
 for(const rows of [[nextA,incidentRow('b','different')],[nextA,b],[nextA,{...nextB,Narrative:'edited'}],[nextA,nextB,incidentRow('c','new')]]){
  const m=await refresh(pair,rows);assert.equal(m.ads.length,0);assert.equal(m.pending.length,rows.length);
 }
 const separate=await reviewedPackage([a,incidentRow('b','other')]);
 assert.equal((await refresh(separate,[nextA,nextB])).pending.length,2);
 assert.equal((await refresh(separate,[a,b])).pending.length,2);
});
test('a distinct evidence version must match in full after rekeying',async()=>{
 const latest={...incidentRow(),'Report Version':'2',Narrative:'current'},older=incidentRow();
 const pkg=await reviewedPackage([latest]);pkg.reviews[0].narrativeFingerprint=await sha256(canonical(older));
 const next={...latest,'Same Incident ID':'new'},evidence={...older,'Same Incident ID':'new'};
 assert.equal((await refresh(pkg,[next,evidence])).ads.length,1);
 for(const rows of [[next],[next,{...evidence,Narrative:'edited'}]]){
   const m=await refresh(pkg,rows);assert.equal(m.ads.length,0);assert.equal(m.pending.length,1);
 }
});

test('unreviewed ADS reports count in the default scope and collision classes, never in deep analysis',async()=>{
 const a=incidentRow('a','first'),b={...incidentRow('b','second'),'Incident Date':'NOV-2026','CP Pre-Crash Movement':'Backing'};
 const pkg=await reviewedPackage([a]),model=await refresh(pkg,[a,b]);
 const rows=analysisRows(model);
 assert.equal(rows.length,2);
 assert.equal(reviewedRows(rows).length,1);
 assert.equal(operatingStateSummary(rows).total,1);
 assert.equal(vehicleCollisionSummary(rows).pending,1);
 assert.equal(vehicleCollisionSummary(rows).items.find(x=>x.key==='backing').count,1);
 assert.equal(analysisRows(model,{basis:'confirmed'}).length,1);
 const filter={basis:'basic',from:'2026-11',to:'2026-11'};
 for(const tab of ['overview','vru'])assert.equal(analysisRows(model,tabFilter(filter,tab)).length,1);
 for(const tab of ['status','cases','contribution'])assert.equal(analysisRows(model,tabFilter(filter,tab)).length,0);
 assert.ok(audit(model,rows).every(c=>c.ok));
});
test('use the latest revised source without inheriting an old interpretation',async()=>{
 const a=incidentRow(),pkg=await reviewedPackage([a]);
 pkg.reviews[0].autoReview={scenario:{status:'confirmed'},control:{},detail:{}};
 const b={...a,'Report Version':'2',Narrative:'Changed report.','Crash With':'Animal'};
 const m=await refresh(pkg,[b,a,b]),r=m.basic[0];
 assert.equal(m.basic.length,1);assert.equal(m.ads.length,0);
 assert.equal(r.narrativeVersion,'2');assert.equal(r.narrative,b.Narrative);
 assert.equal(r.previousNarrativeVersion,'1');assert.equal(r.autoReview,null);
 assert.equal(scenarioEvidence(r),null);assert.equal(caseAnalysis(r),null);
 assert.equal(vehicleCollisionSummary(m.basic).total,0);
});
test('merge matching incident and vehicle identifiers before filtering and keep every report in the queue',async()=>{
 const a=incidentRow('a'),b=incidentRow('b'),c=incidentRow('c','old','other'),pkg=await reviewedPackage([a]);
 for(const rows of [[a,b,c],[c,b,a]]){
  const m=await refresh(pkg,rows);
  assert.equal(m.pending.length,3);assert.equal(m.basicPending.length,2);
  assert.equal(m.ads.length,0);assert.equal(m.basic.length,2);
  assert.deepEqual(m.basic.find(r=>r.id==='a').members,['a','b']);
  assert.ok(m.basic.every(r=>r.sameNarrative));
  assert.equal(eligibleSingleton(b,pkg,m.latest),false);
  assert.ok(audit(m,m.basic).every(c=>c.ok));
 }
 const unknown=await refresh(pkg,[a,incidentRow('b','unknown'),incidentRow('c','unknown')]);
 assert.equal(unknown.basic.length,3);
});
test('approval transfers a representative from waiting to reviewed without changing basic totals',async()=>{
 const a=incidentRow('a'),b=incidentRow('b','new'),pkg=await reviewedPackage([a]);
 const sources=[{...pkg.sources[0],rows:[a,b]}];
 const approval=await createApproval(pkg,sources,'b',{decision:'insufficient',checked:true,reviewer:'Test',reason:'unclear'});
 const result=await applyApprovals(pkg,sources,[approval]);
 assert.equal(result.model.basic.length,2);assert.equal(result.model.ads.length,2);
 assert.equal(result.model.impact.length,1);assert.equal(result.model.basicPending.length,0);
 const revised=await applyApprovals(pkg,[{...sources[0],rows:[a,{...b,Narrative:'New details.'}]}],[approval]);
 assert.equal(revised.stale.length,1);assert.equal(revised.model.basic.length,2);
 assert.equal(revised.model.basicPending.length,1);assert.equal(revised.model.ads.length,1);
});

test('mixed exports retain collision fields present only on later rows',()=>{
 const rows=[{id:'one'},{id:'two',보고자료분류:'후진',심층검토:'대기'}];
 const csv=parseCSV(csvExport(rows));
 assert.equal(csv.rows[0].보고자료분류,'');
 assert.equal(csv.rows[1].보고자료분류,'후진');
 assert.equal(csv.rows[1].심층검토,'대기');
});
