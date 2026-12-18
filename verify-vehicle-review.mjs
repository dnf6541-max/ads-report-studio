import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import encoded from './data-base64.mjs';
import {buildModel,analysisRows,parseCSV,csvExport,CAR} from './analysis.mjs';
import {reviews} from './vehicle-review-data.mjs';
import {BASE_REVIEW_ID,REVIEW_ID,reviewFigures,reviewRows,sourceCSV,sourceList,sourceRecord,reviewedSummary,reviewedPanel,reviewDialog,reviewEvidence,reviewAudit} from './vehicle-review.mjs';
import {figureCatalog,figureDataRows} from './supplement.mjs';
import {buildPptx} from './export-pptx.mjs';

const model=await buildModel(JSON.parse(gunzipSync(Buffer.from(encoded,'base64'))));
const rows=reviewRows(),scope={from:'2026-01',to:'2026-09',roadway:['Street','Intersection','Highway / Freeway','Traffic Circle']};
const counts=s=>s.items.map(x=>x.count);
const original=reviewedSummary(rows),expanded=reviewedSummary(rows,{vehicleReview:'extended'});
test('two non-overlapping sets of version-locked vehicle reports',()=>{
 assert.equal(reviews.length,new Set(reviews.map(r=>r[0])).size);
 assert.equal(original.total,790);assert.equal(original.added,0);
 assert.deepEqual(counts(original),[267,210,97,75,57,19,8,57]);
 assert.equal(expanded.total,811);assert.equal(expanded.added,21);
 assert.deepEqual(counts(expanded),[275,214,98,76,60,21,8,59]);
 assert.deepEqual(original.items.map(t=>t.prior),[267,210,97,0,57,19,15,125]);
 assert.deepEqual(expanded.items.map(t=>t.updated),counts(original));
 const inScope=new Set(reviewRows(scope).filter(r=>CAR.has(r.counterpart)).map(r=>r.id));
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
 assert.deepEqual(original.items.map(x=>x.backing),[0,0,9,75,0,0,0,4]);
 assert.equal(original.details.filter(x=>x.seven==='B'&&x.sub==='후진 중 후면 접촉').length,8);
 assert.ok(original.details.filter(x=>x.key==='B').every(x=>/rear.{0,60}(?:made contact with|hit|struck) (?:the )?rear/i.test(x.r.narrative)));
});
test('the original 790 decisions, reasons, cautions and prior eight-way types match the audited workbook',()=>{
 // SHA-256 over [report ID, final code, subcategory, rationale, caution, prior code],
 // sorted by report ID from the 2026-12-16 workbook. The source rows are tested separately.
 const signed=original.details.map(x=>[x.r.id,x.key,x.sub,x.reason,x.caution,x.initial]).sort(([a],[b])=>a.localeCompare(b));
 assert.equal(createHash('sha256').update(JSON.stringify(signed)).digest('hex'),'3af9121fd77def380bf2618d25092198cb8bb914629adcc7c7a1fa24116705db');
 assert.deepEqual(original.items.map(x=>x.label),['추돌','동일 방향 스침','교차충돌','후진충돌','반대 방향 스침','정면충돌','후면 간 충돌','기타']);
 assert.deepEqual(original.items.map(x=>x.percentage),['33.8','26.6','12.3','9.5','7.2','2.4','1.0','7.2']);
});
test('preserve reported backing, apply reviewed exceptions once, and keep the additional cohort separate',()=>{
 const crossing=['30270-13978','30270-14044','30270-14491','30270-14498','30270-14935','30270-15238','30270-16084','30610-14663','30610-15063'];
 const other=['30270-13869','30270-15289','30270-15346','31101-14203'];
 for(const s of [original,expanded]){
  const ids=s.items.flatMap(t=>t.ids);
  assert.equal(ids.length,s.total);assert.equal(new Set(ids).size,s.total);
  const hasBacking=x=>['SV','CP'].some(p=>x.r.raw[p+' Pre-Crash Movement']==='Backing');
  assert.deepEqual(s.backing.map(x=>x.r.id),s.details.filter(hasBacking).map(x=>x.r.id));
  assert.deepEqual(s.crossing.map(x=>x.r.id).sort(),crossing);
  assert.deepEqual(s.other.map(x=>x.r.id).sort(),other);
  assert.equal(s.reassigned.length,13);
  for(const x of s.details){
   const initial=hasBacking(x)?'K':x.seven;
   assert.equal(x.initial,initial);
   assert.equal(x.key,crossing.includes(x.r.id)?'A':other.includes(x.r.id)?'X':initial);
  }
  assert.deepEqual(s.items.find(t=>t.en==='Backing').ids,s.finalBacking.map(x=>x.r.id));
  assert.deepEqual(s.fromTypes.map(t=>[t.label,t.count]),[['기타',s.expanded?73:72],['교차충돌',9],['후면 간 충돌',7]]);
  assert.deepEqual(s.byActor.map(t=>t.count),[s.expanded?79:78,6,4]);
  assert.deepEqual(s.finalActors.map(t=>t.count),[s.expanded?69:68,3,4]);
  assert.equal(s.backing.filter(x=>x.five==='후진충돌').length,s.expanded?85:84);
  assert.equal(s.finalBacking.filter(x=>x.five==='후진충돌').length,s.expanded?74:73);
  assert.equal(s.backing.filter(x=>x.r.raw['SV Pre-Crash Movement']==='Stopped'&&x.r.raw['CP Pre-Crash Movement']==='Backing').length,51);
  assert.ok(s.indirect.every(x=>x.key==='X'));
  const evidence=reviewEvidence(s,true);
  assert.equal(evidence.filter(x=>x.사고유형==='Backing').length,s.expanded?76:75);
  assert.equal(evidence.filter(x=>x.재검토==='변경').length,13);
  assert.ok(evidence.every(r=>r['직전 8유형']===(r['후진 신고']==='예'?'Backing':r['직전 7유형'])));
  assert.ok(evidence.filter(r=>r['후진 주체']==='양쪽 모두').every(r=>r.사고유형==='Backing'));
  assert.equal(evidence.filter(r=>r['후진 주체']==='양쪽 모두').length,4);
  assert.equal(evidence.find(r=>r['Report ID']==='30270-16258').사고유형,'Rear-to-Rear');
 }
 const html=reviewedPanel(rows,{});
 assert.match(html,/후진충돌 75건\(9\.5%\)/);
 assert.match(html,/후진 신고 88건 보기/);
 assert.match(html,/후진충돌에서 변경 13건 보기/);
 assert.ok(!html.includes('7유형 요약 CSV'));
 for(const t of original.items){
  assert.ok(t.ids.includes(t.example));
  assert.ok(html.includes('data-record="'+t.example+'"')&&html.includes('vehicle-review/'+t.key+'.png'));
 }
});
test('backing transitions follow filters and do not survive changed narratives or source versions',()=>{
 const sample=original.crossing[0].r;
 const filtered=reviewedSummary([sample]);
 assert.deepEqual([filtered.backing.length,filtered.finalBacking.length,filtered.crossing.length,filtered.other.length],[1,0,1,0]);
 assert.equal(filtered.items.find(t=>t.key==='A').percentage,'100.0');
 assert.equal(reviewDialog(filtered,'other'),'');
 assert.ok(reviewAudit([sample]).every(c=>c.ok));
 const invalid=reviewedSummary([{...sample,version:'999'}]);
 assert.equal(invalid.total,0);
 assert.equal(invalid.reassigned.length,0);
 assert.deepEqual(invalid.stale,[sample.id]);
 assert.doesNotMatch(reviewedPanel([sample],{}),/13건 보기|88건 보기|75건 보기/);
});
test('filters, zero results, version changes and edited sources cannot leak other labels into the review',()=>{
 const universe=new Set(original.details.map(x=>x.r.id));
 for(const filter of [scope,{basis:'confirmed'},{from:'2026-03',to:'2026-03',roadway:['Street'],company:'Waymo LLC'},{to:'2025-12'},{heatmapExcludeX:['Stopped'],collisionBasis:'legacy'}]){
  const selected=reviewRows(filter),s=reviewedSummary(selected,filter);
  assert.deepEqual(s.items.flatMap(t=>t.ids).sort(),selected.filter(r=>universe.has(r.id)).map(r=>r.id).sort());
  assert.ok(reviewAudit(selected,filter).every(c=>c.ok));
  if(filter.basis==='confirmed'){assert.equal(s.total,743);assert.equal(s.backing.length,82);assert.equal(s.finalBacking.length,71);assert.equal(s.reassigned.length,11);}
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
  assert.equal(exported[i]['분류 근거'],x.reason);
  for(const k of Object.keys(x.r.raw))assert.equal(exported[i][k],x.r.raw[k]);
  assert.equal(exported[i]['후진 신고'],['SV','CP'].some(p=>x.r.raw[p+' Pre-Crash Movement']==='Backing')?'예':'아니요');
 }
 for(const [key,group] of [...original.items.map(t=>[t.key,t.ids]),...['reported','reassigned','crossing','other'].map(k=>[k,(k==='reported'?original.backing:original[k]).map(x=>x.r.id)]),['changes',original.changed.map(x=>x.r.id)],['notes',original.clarified.map(x=>x.r.id)],['indirect',original.indirect.map(x=>x.r.id)]]){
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
  assert.match(totals[0].자동차분류기준,/사고 경위 대조/);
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
test('historical raw export contains only SGO fields, in source order, with each signed value intact',()=>{
 const source=sourceCSV(original),csv=parseCSV(csvExport(source));
 assert.equal(csv.rows.length,790);assert.equal(csv.headers.length,84);
 assert.equal(new Set(csv.rows.map(x=>x['Report ID'])).size,790);
 for (const [i,{r}] of original.details.entries()){
   assert.deepEqual(csv.headers,r.sourceFields.filter(k=>Object.hasOwn(r.raw,k)));
   for (const k of csv.headers) assert.equal(csv.rows[i][k],r.raw[k]);
   assert.equal(csv.rows[i].Narrative,r.raw.Narrative);
 }
 assert.ok(['사고유형','세부 구분','분류 근거','재검토','후진 신고','분석범위'].every(k=>!csv.headers.includes(k)));
 const page1=sourceList(original),page2=sourceList(original,'',1);
 assert.equal((page1.match(/data-record="/g)||[]).length,5);
 assert.ok(!page2.includes(original.details[0].r.id));
 assert.match(sourceList(original,'30270-16084'),/30270-16084/);
 assert.match(sourceList(original,'no-such-record'),/해당하는 보고가 없습니다/);
});
test('the original table precedes the new analysis, with independent exports and the same IDs',()=>{
 for(const filter of [{},{vehicleReview:'extended'},{basis:'confirmed'},{to:'2025-12'},{from:'2026-02',to:'2026-03',company:'Waymo LLC'}]){
  const reports=reviewRows(filter),summary=reviewedSummary(reports,filter);
  const [base,derived]=reviewFigures(reports,filter);const panel=reviewedPanel(reports,filter);
  assert.equal(base.id,BASE_REVIEW_ID);assert.equal(derived.id,REVIEW_ID);
  assert.ok(panel.indexOf('id="vr-source-list"')<panel.indexOf('기존 집계 · 후진 신고 우선'));
  assert.ok(panel.indexOf('기존 집계 · 후진 신고 우선')<panel.indexOf('id="vehicle-analysis"'));
  const before=base.summaryItems,after=derived.summaryItems;
  assert.deepEqual(before.flatMap(x=>x.ids).sort(),after.flatMap(x=>x.ids).sort());
  assert.equal(before.find(x=>x.key==='K').count,summary.backing.length);
  for (const item of before){
    const evidence=reviewDialog(summary,'base-'+item.key);
    assert.deepEqual(Array.from(evidence.matchAll(/data-record="([^"]+)"/g),m=>m[1]),item.ids);
    assert.ok(!evidence.includes('최종 유형'));
  }
  if(!Object.keys(filter).length){
   assert.deepEqual(before.map(x=>x.count),[267,19,8,88,210,57,88,53]);
   assert.deepEqual(after.map(x=>x.count),[267,210,97,75,57,19,8,57]);
   assert.ok(panel.includes('−13건')&&panel.includes('+9건')&&panel.includes('+4건'));
   const [b,a]=[base,derived].map(f=>parseCSV(csvExport(figureDataRows(f))).rows);
   assert.equal(b.find(x=>x.사고유형==='Backing').건수,'88');assert.equal(a.find(x=>x.사고유형==='Backing').건수,'75');
   assert.match(b[0].자동차분류기준,/기존 집계/);assert.match(a[0].자동차분류기준,/사고 경위/);
  }
  assert.ok(reviewAudit(reports,filter).every(x=>x.ok));
 }
});
test('snapshot drill-down uses the selected signed revision, with interpretation only below the source',()=>{
 const record=sourceRecord(original,'30270-16084');
 assert.ok(record.indexOf('사고 경위 원문')>0&&record.indexOf('사고 경위 원문')<record.indexOf('추가 분석 · 교차충돌'));
 assert.match(record,/기존 집계<\/strong> 후진충돌/);
 assert.equal(sourceRecord(original,'30270-16670'),'');
 assert.match(sourceRecord(expanded,'30270-16670'),/보고|SGO 원자료/);
 assert.equal(sourceRecord(reviewedSummary([]),'30270-16084'),'');
 const records=analysisRows(model);
 const frozen=reviewRows();
 const raw=frozen.find(r=>r.id==='31101-14069');
 assert.ok(raw);assert.ok(record.includes('2026-12-15'));
 const newer={...raw,version:'999',narrativeVersion:'999'};
 assert.deepEqual(reviewedSummary([newer]).stale,[raw.id]);
 assert.ok(records.length>0);
 const currentBefore=JSON.stringify(records.map(x=>[x.id,x.version,x.decision]));
 const catalog=figureCatalog(model,{});
 assert.ok(catalog.findIndex(x=>x.id===BASE_REVIEW_ID)<catalog.findIndex(x=>x.id===REVIEW_ID));
 assert.equal(catalog.find(x=>x.id===BASE_REVIEW_ID).denominator,790);
 assert.equal(currentBefore,JSON.stringify(analysisRows(model).map(x=>[x.id,x.version,x.decision])));
});
test('original export keeps the reported-backing table editable',async()=>{
 const pptx=buildPptx(PptxGenJS,model,{}, {scope:'figures',figureId:BASE_REVIEW_ID});
 const zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array',compression:true}));
 const slide=await zip.file('ppt/slides/slide1.xml').async('string');
 assert.match(slide,/<a:tbl>/);assert.match(slide,/기존 8유형/);assert.match(slide,/<a:t>88<\/a:t>/);
 assert.match(slide,/11\.1%/);assert.doesNotMatch(slide,/후진충돌 75건/);
});
