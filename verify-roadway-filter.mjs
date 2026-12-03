import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import encoded from './data-base64.mjs';
import {buildModel,analysisRows,filtered,roadwayKey,roadwayKeys,aggregate,audit,csvExport,parseCSV} from './analysis.mjs';
import {placeKey,placeStatus,placeSummary,roadwayOptions,roadwayFilterLabel} from './environment.mjs';
import {figureCatalog,figureDataRows,extraAudit} from './supplement.mjs';
import {extendedAudit,insightSummary} from './extended.mjs';
import {contributionAudit} from './contribution.mjs';
import {scenarioReviewAudit} from './scenario-review.mjs';
import {buildPptx} from './export-pptx.mjs';

const pkg=JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64'))),model=await buildModel(pkg);
const ids=rows=>rows.map(r=>r.id);
const record=(id,roadway,extra={})=>({id,month:'2026-06',company:'Example',raw:{'Roadway Type':roadway},sourceFields:['Roadway Type'],...extra});

test('roadway filtering preserves Unknown, blank and absent fields as different populations',()=>{
 const rows=[record('street',' Street '),record('intersection','Intersection'),record('unknown','Unknown'),record('blank','  '),record('absent','Street',{sourceFields:['City']}),record('new','New Road Label')];
 for(const [key,id,status]of [['Street','street','reported'],['Intersection','intersection','reported'],['Unknown','unknown','unknown'],['__blank','blank','blank'],['__absent','absent','not_collected'],['New Road Label','new','reported']]){
  const selected=filtered(rows,{roadway:key});assert.deepEqual(ids(selected),[id]);assert.equal(placeKey(selected[0]),roadwayKey(selected[0]));assert.equal(placeStatus(selected[0]),status);
 }
 assert.equal(roadwayKey({raw:{},schema:'current'}),'__blank');
 assert.equal(roadwayKey({raw:{},schema:'archive'}),'__blank');
 assert.equal(roadwayKey({raw:{}}),'__absent');
 assert.deepEqual(ids(filtered(rows)),ids(rows));assert.deepEqual(ids(filtered(rows,{roadway:''})),ids(rows));
 assert.equal(filtered(rows,{roadway:'No Such Place'}).length,0);
});

test('roadway composes with month and company filters without widening the cohort',()=>{
 const rows=[record('selected','Intersection'),record('old','Intersection',{month:'2025-12'}),record('later','Intersection',{month:'2026-09'}),record('company','Intersection',{company:'Other'}),record('place','Street')];
 assert.deepEqual(ids(filtered(rows,{from:'2026-01',to:'2026-08',company:'Example',roadway:'Intersection'})),['selected']);
 assert.equal(filtered(rows,{from:'2027-01',roadway:'Intersection'}).length,0);
});

test('multiple roadway choices form a union without duplicate reports and retain other constraints',()=>{
 const rows=[record('street','Street'),record('junction','Intersection'),record('parking','Parking Lot'),record('old','Street',{month:'2025-12'}),record('company','Intersection',{company:'Other'})];
 const filter={from:'2026-01',to:'2026-12',company:'Example',roadway:['Street','Intersection','Street']};
 assert.deepEqual(ids(filtered(rows,filter)),['street','junction']);
 assert.deepEqual(roadwayKeys(filter),['Street','Intersection']);
 assert.deepEqual(ids(filtered(rows,{roadway:[]})),ids(rows));
 assert.deepEqual(ids(filtered(rows,{roadway:['Street']})),ids(filtered(rows,{roadway:'Street'})));
 assert.equal(roadwayFilterLabel(filter),'발생 장소: 일반도로, 교차로');
 assert.equal(roadwayFilterLabel({roadway:[]}),'전체 사고 발생 장소');
 const missing=[record('unknown','Unknown'),record('blank',''),record('absent','',{sourceFields:['City']})];
 assert.deepEqual(ids(filtered(missing,{roadway:['Unknown','__blank']})),['unknown','blank']);
});

test('place choices follow the supplied data and retain a selected zero-result choice',()=>{
 const options=roadwayOptions([record('a','Street'),record('b','New Road Label'),record('c','Unknown'),record('d',''),record('e',null,{sourceFields:['City']})],'Parking Lot');
 assert.equal(options.find(x=>x.key==='Street').count,1);assert.equal(options.find(x=>x.key==='New Road Label').label,'New Road Label');
 assert.equal(options.find(x=>x.key==='Parking Lot').count,0);assert.equal(options.find(x=>x.key==='Unknown').label,'미상으로 신고');
 assert.ok(options.some(x=>x.key==='__blank'));assert.ok(options.some(x=>x.key==='__absent'));
 assert.deepEqual(roadwayOptions([],''),[]);assert.deepEqual(roadwayOptions([], 'Intersection'),[{key:'Intersection',label:'교차로',count:0}]);
 assert.equal(roadwayFilterLabel({roadway:'Intersection'}),'발생 장소: 교차로');
 assert.deepEqual(roadwayOptions([],['Street','Intersection']),[{key:'Street',label:'일반도로',count:0},{key:'Intersection',label:'교차로',count:0}]);
});

test('multiple current-source places reconcile to independent raw-field totals for both bases',()=>{
 for(const basis of ['reported','confirmed']){
  const source=basis==='reported'?model.ads:model.impact;
  for(const roadway of [['Street','Intersection'],['Parking Lot','Highway / Freeway'],['Unknown','Street']]){
   const filter={basis,roadway,from:'2026-01',to:'2026-12',company:'Waymo LLC'};
   const expected=source.filter(r=>roadway.includes(r.raw['Roadway Type'])&&r.month>='2026-01'&&r.month<='2026-12'&&r.company==='Waymo LLC');
   const rows=analysisRows(model,filter);assert.deepEqual(ids(rows),ids(expected));assert.equal(new Set(ids(rows)).size,rows.length);
   assert.equal(rows.length,roadway.reduce((n,key)=>n+analysisRows(model,{...filter,roadway:key}).length,0));
  }
 }
});

test('all current source place totals reconcile for both analysis bases',()=>{
 for(const basis of ['reported','confirmed']){
  const source=basis==='reported'?model.ads:model.impact,whole=analysisRows(model,{basis});
  assert.deepEqual(ids(whole),ids(source));assert.deepEqual(ids(analysisRows(model,{basis,roadway:''})),ids(source));
  let total=0;
  for(const key of new Set(source.map(r=>String(r.raw['Roadway Type']??'').trim()))){
   const selected=analysisRows(model,{basis,roadway:key||'__blank'}),expected=source.filter(r=>String(r.raw['Roadway Type']??'').trim()===key);
   assert.deepEqual(ids(selected),ids(expected));total+=selected.length;
   assert.equal(placeSummary(selected).counts.length,1);assert.equal(placeSummary(selected).counts[0].count,selected.length);
  }
  assert.equal(total,whole.length);
  const f={basis,roadway:'Intersection',from:'2026-01',to:'2026-12',company:'Waymo LLC'};
  assert.deepEqual(ids(analysisRows(model,f)),ids(source.filter(r=>r.raw['Roadway Type']==='Intersection'&&r.month>='2026-01'&&r.month<='2026-12'&&r.company==='Waymo LLC')));
 }
});

test('charts, case selection, CSV and insights all use the same filtered population',()=>{
 const domestic=figureCatalog(model).filter(f=>f.tab==='domestic');
 for(const basis of ['reported','confirmed'])for(const roadway of ['Intersection','Parking Lot','Unknown','__blank',['Street','Intersection'],['Unknown','__blank']]){
  const filter={basis,roadway,from:'2026-01',to:'2026-12'},rows=analysisRows(model,filter),a=aggregate(rows),figures=figureCatalog(model,filter),byId=id=>figures.find(f=>f.id===id);
  for(const [id,n]of [['counterparts',rows.length],['roadway',rows.length],['operating-state',rows.length],['car-situations',a.cars.length],['vru-types',a.vru.length]]){
   const f=byId(id);assert.equal(f.denominator,n,id);assert.equal(f.items.reduce((s,x)=>s+x.count,0),n,id);
  }
  assert.deepEqual(figures.filter(f=>f.tab==='domestic'),domestic);
  const selectedIds=new Set(ids(rows));for(const f of figures.filter(f=>f.kind==='case'))assert.ok(selectedIds.has(f.record.id));
  const exported=figureDataRows(byId('counterparts'));
  if(exported.length){const csv=parseCSV(csvExport(exported));assert.ok(csv.rows.every(r=>r['발생장소필터']===roadwayFilterLabel(filter)));}
  else assert.equal(csvExport(exported).trim(),'');
  const comparison=insightSummary({...model,ads:rows,impact:rows.filter(r=>r.decision==='include')},{basis},'overview');
  assert.deepEqual(insightSummary(model,filter,'overview'),comparison);
  const checks=[...audit(model,rows),...extraAudit(model,rows,rows),...extendedAudit(model,rows,rows),...contributionAudit(model,rows,filter),...scenarioReviewAudit(rows)];
  assert.ok(checks.every(c=>c.ok),JSON.stringify(checks.filter(c=>!c.ok)));
 }
});

test('PPTX chart numbers and scope labels preserve the roadway filter',async()=>{
 const filter={basis:'reported',roadway:['Street','Intersection'],from:'2026-01',to:'2026-12'},rows=analysisRows(model,filter);
 const pptx=buildPptx(PptxGenJS,model,filter,{scope:'pages',tab:'overview'});
 const zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array',compression:true}));
 const slide=await zip.file('ppt/slides/slide1.xml').async('string'),notes=await zip.file('ppt/notesSlides/notesSlide1.xml').async('string');
 assert.ok(slide.includes('발생 장소: 일반도로, 교차로'));assert.ok(notes.includes('발생 장소: 일반도로, 교차로'));assert.ok(notes.includes(`선택 분석대상: ${rows.length}건`));
 const chart=await zip.file('ppt/charts/chart1.xml').async('string');
 const values=[...chart.matchAll(/<c:numCache>([\s\S]*?)<\/c:numCache>/g)].flatMap(m=>[...m[1].matchAll(/<c:v>([^<]+)<\/c:v>/g)].map(x=>Number(x[1])));
 assert.deepEqual(values,aggregate(rows).counterparts.map(x=>x.count));
});
