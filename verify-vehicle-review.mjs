import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import encoded from './data-base64.mjs';
import {buildModel,analysisRows,parseCSV,csvExport,CAR} from './analysis.mjs';
import {reviews} from './vehicle-review-data.mjs';
import {REVIEW_ID,reviewedSummary,reviewedPanel,reviewDialog,reviewEvidence,reviewAudit} from './vehicle-review.mjs';
import {figureCatalog,figureDataRows} from './supplement.mjs';
import {buildPptx} from './export-pptx.mjs';

const model=await buildModel(JSON.parse(gunzipSync(Buffer.from(encoded,'base64'))));
const rows=analysisRows(model),scope={from:'2026-01',to:'2026-09',roadway:['Street','Intersection','Highway / Freeway','Traffic Circle']};
const counts=s=>s.items.map(x=>x.count);
const original=reviewedSummary(rows),expanded=reviewedSummary(rows,{vehicleReview:'extended'});
test('two non-overlapping sets of version-locked vehicle reports',()=>{
 assert.equal(reviews.length,new Set(reviews.map(r=>r[0])).size);
 assert.equal(original.total,790);assert.equal(original.added,0);
 assert.deepEqual(counts(original),[267,19,8,88,210,57,88,53]);
 assert.equal(expanded.total,811);assert.equal(expanded.added,21);
 assert.deepEqual(counts(expanded),[275,21,8,89,214,60,89,55]);
 assert.deepEqual(original.items.map(t=>t.prior),[267,19,15,97,210,57,0,125]);
 assert.deepEqual(expanded.items.map(t=>t.updated),counts(original));
 const inScope=new Set(analysisRows(model,scope).filter(r=>CAR.has(r.counterpart)).map(r=>r.id));
 assert.ok(expanded.details.every(x=>inScope.has(x.r.id)));
 assert.equal(expanded.stale.length,0);
 assert.ok(expanded.details.every(x=>x.reason&&x.sub&&x.r.narrative));
});
test('contact at the report vehicle drives six changes and preserves unresolved contact conflicts',()=>{
 const deltas=Object.fromEntries(original.changed.map(x=>[x.r.id,x.previous+x.seven]));
 assert.deepEqual(deltas,{'30270-13585':'XS','30270-13955':'XA','30270-14080':'AS','30270-15192':'XR','30270-15261':'XA','30270-16050':'AS'});
 assert.equal(original.clarified.length,10);
 const conflict=original.details.find(x=>x.r.id==='30270-14844');
 assert.equal(conflict.seven,'X');assert.equal(conflict.key,'K');assert.ok(conflict.caution);
 assert.deepEqual(original.indirect.map(x=>x.r.id).sort(),['31101-15016','31101-15099','31101-15100']);
 assert.ok(original.indirect.every(x=>x.key==='X'));
 assert.equal(original.details.filter(x=>x.five==='기타'&&x.key==='R').length,67);
 assert.deepEqual(original.items.map(x=>x.backing),[0,0,0,0,0,0,88,0]);
 assert.equal(original.details.filter(x=>x.seven==='B'&&x.sub==='후진 중 후면 접촉').length,8);
 assert.ok(original.details.filter(x=>x.key==='B').every(x=>/rear.{0,60}(?:made contact with|hit|struck) (?:the )?rear/i.test(x.r.narrative)));
});
test('reported backing takes precedence exactly once, preserving every other type and both movement fields',()=>{
 for(const s of [original,expanded]){
  const ids=s.items.flatMap(t=>t.ids);
  assert.equal(ids.length,s.total);assert.equal(new Set(ids).size,s.total);
  const hasBacking=x=>['SV','CP'].some(p=>x.r.raw[p+' Pre-Crash Movement']==='Backing');
  assert.deepEqual(s.items.find(t=>t.en==='Backing').ids,s.details.filter(hasBacking).map(x=>x.r.id));
  assert.ok(s.details.every(x=>hasBacking(x)?x.key==='K':x.key===x.seven));
  assert.deepEqual(s.fromTypes.map(t=>[t.label,t.count]),[['기타',s.expanded?73:72],['교차 충돌',9],['후면 간 충돌',7]]);
  assert.deepEqual(s.byActor.map(t=>t.count),[s.expanded?79:78,6,4]);
  assert.equal(s.backing.filter(x=>x.five==='후진충돌').length,s.expanded?85:84);
  assert.ok(s.details.filter(x=>x.five==='후진충돌').every(x=>x.key==='K'));
  assert.equal(s.backing.filter(x=>x.r.raw['SV Pre-Crash Movement']==='Stopped'&&x.r.raw['CP Pre-Crash Movement']==='Backing').length,51);
  assert.ok(s.indirect.every(x=>x.key==='X'));
  const evidence=reviewEvidence(s,true);
  assert.equal(evidence.filter(x=>x.사고유형==='Backing').length,s.expanded?89:88);
  assert.ok(evidence.every(r=>r.사고유형===(r['후진 신고']==='예'?'Backing':r['직전 7유형'])));
  assert.ok(evidence.filter(r=>r['후진 주체']==='양쪽 모두').every(r=>r.사고유형==='Backing'));
  assert.equal(evidence.filter(r=>r['후진 주체']==='양쪽 모두').length,4);
  assert.equal(evidence.find(r=>r['Report ID']==='30270-16258').사고유형,'Rear-to-Rear');
 }
 const html=reviewedPanel(rows,{});
 assert.match(html,/후진충돌 88건\(11\.1%\)/);
 assert.match(html,/기타 72건 · 교차 충돌 9건 · 후면 간 충돌 7건/);
 assert.ok(!html.includes('7유형 요약 CSV'));
});
test('filters, zero results, version changes and edited sources cannot leak other labels into the review',()=>{
 const universe=new Set(original.details.map(x=>x.r.id));
 for(const filter of [scope,{basis:'confirmed'},{from:'2026-03',to:'2026-03',roadway:['Street'],company:'Waymo LLC'},{to:'2025-12'},{heatmapExcludeX:['Stopped'],collisionBasis:'legacy'}]){
  const selected=analysisRows(model,filter),s=reviewedSummary(selected,filter);
  assert.deepEqual(s.items.flatMap(t=>t.ids).sort(),selected.filter(r=>universe.has(r.id)).map(r=>r.id).sort());
  assert.ok(reviewAudit(selected,filter).every(c=>c.ok));
  if(filter.basis==='confirmed'){assert.equal(s.total,743);assert.equal(s.backing.length,82);}
  for(const t of s.items)assert.equal(t.percentage,s.total?(100*t.count/s.total).toFixed(1):null);
 }
 const r=original.details[0].r;
 for(const patch of [{version:'999'},{narrativeVersion:'999'},{narrative:'changed'},{raw:{...r.raw,'CP Pre-Crash Movement':'Changed'}},{reviewRawFingerprint:'edited'},{decision:'pending'}]){
  const s=reviewedSummary([{...r,...patch}]);assert.equal(s.total,0);assert.deepEqual(s.stale,[r.id]);
 }
 assert.doesNotMatch(reviewedPanel([],{}),/NaN|Infinity|100\.0%|undefined/);
});
test('all signed rows round-trip through CSV and drill-downs without reassigning contact locations',()=>{
 const selected=reviewEvidence(original,true);
 const exported=parseCSV(csvExport(selected)).rows; assert.equal(exported.length,790);
 for(const [i,x] of original.details.entries()){
  assert.equal(exported[i]['Report ID'],x.r.id);
  for(const k of Object.keys(x.r.raw))assert.equal(exported[i][k],x.r.raw[k]);
  assert.equal(exported[i]['후진 신고'],['SV','CP'].some(p=>x.r.raw[p+' Pre-Crash Movement']==='Backing')?'예':'아니요');
 }
 for(const [key,group] of [...original.items.map(t=>[t.key,t.ids]),['changes',original.changed.map(x=>x.r.id)],['notes',original.clarified.map(x=>x.r.id)],['indirect',original.indirect.map(x=>x.r.id)]]){
  const html=reviewDialog(original,key);
  assert.deepEqual(Array.from(html.matchAll(/data-record="([^"]+)"/g),m=>m[1]),group);
 }
});
test('HTML, downloadable totals and editable presentation have the same eight types and denominator',async()=>{
 for(const filter of [{},{vehicleReview:'extended'}]){
  const s=filter.vehicleReview?expanded:original;
  const f=figureCatalog(model,filter).find(f=>f.id===REVIEW_ID);
  const html=reviewedPanel(rows,filter);
  const totals=parseCSV(csvExport(figureDataRows(f))).rows;
  assert.equal(totals.length,9);
  assert.equal(+totals.at(-1).건수,s.total);
  for(const [i,t] of s.items.entries()){
   assert.ok(html.includes(t.en)&&html.includes(t.percentage+'%'));
   assert.equal(totals[i].사고유형,t.en);assert.equal(totals[i]['구성비(%)'],t.percentage);
   assert.equal(+totals[i].건수,t.count);assert.equal(+totals[i].분모,s.total);
   assert.deepEqual(totals[i].보고번호.split(';'),t.ids);
  }
  const pres=buildPptx(PptxGenJS,model,filter,{scope:'figures',figureId:REVIEW_ID});
  const zip=await JSZip.loadAsync(await pres.write({outputType:'uint8array',compression:true}));
  const xml=await zip.file('ppt/slides/slide1.xml').async('string');
  const table=Array.from(xml.matchAll(/<a:tr\b[\s\S]*?<\/a:tr>/g),r=>Array.from(r[0].matchAll(/<a:tc\b[\s\S]*?<\/a:tc>/g),c=>Array.from(c[0].matchAll(/<a:t>(.*?)<\/a:t>/g),t=>t[1]).join('')));
  assert.equal(table.length,10);assert.deepEqual(table,[f.columns,...f.rows.map(row=>row.map(String))]);
 }
});
