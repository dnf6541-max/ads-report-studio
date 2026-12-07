import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import encoded from './data-base64.mjs';
import {buildModel,analysisRows,CAR,csvExport,parseCSV} from './analysis.mjs';
import {vehicleCollisionClass,vehicleCollisionSummary,vehicleSummaryFigure,vehicleSummaryEvidence,vehicleSummaryPanel,vehicleSummaryAudit,VEHICLE_SUMMARY_ID} from './vehicle-collision-summary.mjs';
import {figureCatalog,figureDataRows} from './supplement.mjs';
import {buildPptx} from './export-pptx.mjs';
const pkg=JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64'))),model=await buildModel(pkg);
const fixture=(sv,cp,sm,cm)=>({id:'test',counterpart:'Passenger Car',raw:{...Object.fromEntries(sv.map(a=>[`SV Contact Area - ${a}`,'Y'])),...Object.fromEntries(cp.map(a=>[`CP Contact Area - ${a}`,'Y'])),'SV Pre-Crash Movement':sm,'CP Pre-Crash Movement':cm}});

test('classification respects ADS roles, reversal priority and direction uncertainty',()=>{
 const cases=[
  [fixture(['Rear'],['Front'],'Stopped','Proceeding Straight'),'rear_end'],
  [fixture(['Front'],['Rear'],'Proceeding Straight','Stopped'),'rear_end'],
  [fixture(['Front'],['Rear'],'Stopped','Backing'),'backing'],
  [fixture(['Right'],['Rear'],'Proceeding Straight','Backing'),'backing'],
  [fixture(['Rear'],['Front'],'Backing','Stopped'),'backing'],
  [fixture(['Front'],['Front'],'Proceeding Straight','Traveling Wrong Way'),'head_on'],
  [fixture(['Front'],['Front'],'Crossing into Opposing Lane','Proceeding Straight'),'head_on'],
  [fixture(['Front'],['Front'],'Proceeding Straight','Proceeding Straight'),'other'],
  [fixture(['Front'],['Front'],'Making Left Turn','Proceeding Straight'),'other'],
  [fixture(['Rear'],['Front'],'Changing Lanes','Proceeding Straight'),'other'],
  [fixture(['Rear'],['Front'],'Parked','Proceeding Straight'),'other'],
  [fixture(['Right'],['Front'],'Stopped','Proceeding Straight'),'side'],
  [fixture(['Front'],['Left'],'Proceeding Straight','Making Right Turn'),'side'],
  [fixture(['Rear'],['Right'],'Proceeding Straight','Changing Lanes'),'side'],
  [fixture(['Left'],['Right'],'Passing','Proceeding Straight'),'side'],
  [fixture(['Right','Rear'],['Front'],'Stopped','Proceeding Straight'),'other'],
  [fixture(['Rear','Unknown'],['Front'],'Stopped','Proceeding Straight'),'other'],
  [fixture(['Bottom'],['Front'],'Stopped','Proceeding Straight'),'other'],
  [fixture(['Rear'],[],'Stopped','Proceeding Straight'),'other'],
  [fixture(['Rear'],['Front'],'Unknown','Proceeding Straight'),'other'],
 ];
 for(const [r,key]of cases){assert.equal(vehicleCollisionClass(r).key,key,JSON.stringify(r.raw));assert.equal(vehicleCollisionClass({...r,narrative:'head-on rear-end backing',raw:{...r.raw,Narrative:'ignore this alleged classification'}}).key,key);}
 assert.equal(vehicleCollisionClass({...cases[0][0],counterpart:'Pedestrian'}),null);
});

test('every selected report belongs to exactly one category across periods, places and bases',()=>{
 const cases=[
  [{},[6,671,656,334,822]],
  [{basis:'confirmed'},[6,631,629,312,709]],
  [{from:'2026-01',to:'2026-09'},[5,210,227,98,283]],
  [{from:'2026-01',to:'2026-09',roadway:['Street','Intersection','Highway / Freeway','Traffic Circle']},[5,209,218,84,274]],
  [{from:'2026-03',to:'2026-03',company:'Waymo LLC',roadway:['Street']}],
 ];
 for(const [filter,expected]of cases){
  const rows=analysisRows(model,filter),before=JSON.stringify(rows),s=vehicleCollisionSummary(rows),cars=rows.filter(r=>CAR.has(r.counterpart));
  assert.deepEqual(s.items.flatMap(x=>x.ids).sort(),cars.map(r=>r.id).sort());assert.equal(s.items.reduce((n,x)=>n+x.count,0),cars.length);assert.equal(s.reasons.reduce((n,x)=>n+x.count,0),s.items.at(-1).count);
  if(expected)assert.deepEqual(s.items.map(x=>x.count),expected);
  assert.ok(vehicleSummaryAudit(rows).every(x=>x.ok));assert.equal(JSON.stringify(rows),before);
  for(const x of s.items)assert.equal(x.percentage,s.total?(100*x.count/s.total).toFixed(1):null);
 }
});

test('raw field cross-check independently verifies all reversing and rear-end assignments',()=>{
 const rows=analysisRows(model,{}),s=vehicleCollisionSummary(rows),faces={Front:['Front','Front Left','Front Right'],Rear:['Rear','Rear Left','Rear Right'],Side:['Left','Right']};
 const face=(r,who)=>{const values=Object.entries(r.raw).filter(([k,v])=>k.startsWith(who+' Contact Area - ')&&String(v).trim().toUpperCase()==='Y').map(([k])=>k.slice((who+' Contact Area - ').length));return Object.keys(faces).find(f=>values.length&&values.every(a=>faces[f].includes(a)))||null;};
 const rawRear=rows.filter(r=>CAR.has(r.counterpart)&&((face(r,'SV')==='Rear'&&face(r,'CP')==='Front'&&['Stopped','Proceeding Straight'].includes(r.raw['SV Pre-Crash Movement'])&&r.raw['CP Pre-Crash Movement']==='Proceeding Straight')||(face(r,'SV')==='Front'&&face(r,'CP')==='Rear'&&r.raw['SV Pre-Crash Movement']==='Proceeding Straight'&&['Stopped','Proceeding Straight'].includes(r.raw['CP Pre-Crash Movement']))));
 assert.deepEqual(s.items.find(x=>x.key==='rear_end').ids.sort(),rawRear.map(r=>r.id).sort());
 for(const x of s.details){if(x.key==='backing')assert.ok([x.r.raw['SV Pre-Crash Movement'],x.r.raw['CP Pre-Crash Movement']].includes('Backing'));if(['head_on','rear_end','side'].includes(x.key))assert.ok(![x.r.raw['SV Pre-Crash Movement'],x.r.raw['CP Pre-Crash Movement']].includes('Backing'));if(x.key==='side')assert.ok(face(x.r,'SV')==='Side'||face(x.r,'CP')==='Side');}
 const evidence=vehicleSummaryEvidence(rows);assert.equal(evidence.length,s.total);for(const x of s.details){const e=evidence.find(e=>e.보고번호===x.r.id);assert.equal(e.ADS움직임원값,x.r.raw['SV Pre-Crash Movement']);assert.equal(e.상대움직임원값,x.r.raw['CP Pre-Crash Movement']);assert.equal(e.요약유형,x.label);}
});

test('new summary ignores heatmap exclusions and display grouping, and is available in both collision modes',()=>{
 const base={from:'2026-01',to:'2026-09'},f=figureCatalog(model,base).find(f=>f.id===VEHICLE_SUMMARY_ID);
 for(const options of [{collisionBasis:'legacy'},{heatmapExcludeX:['Stopped'],heatmapPercentBasis:'visible'},{collisionOtherKeys:['rear_end_straight_stopped'],heatmapMergeTurns:false}])assert.deepEqual(figureCatalog(model,{...base,...options}).find(f=>f.id===VEHICLE_SUMMARY_ID),f);
 assert.deepEqual(f.columns,['대상','사고유형','합계 (건)','비율']);assert.equal(f.rows.length,6);assert.equal(f.denominator,823);
 const csv=parseCSV(csvExport(figureDataRows(f))).rows;assert.equal(csv.length,6);assert.equal(Number(csv.at(-1).합계),823);assert.equal(csv.slice(0,5).reduce((n,r)=>n+Number(r.합계),0),823);assert.ok(csv.every(r=>Number(r.분모)===823&&r.규칙버전));
 for(let i=0;i<5;i++){assert.equal(csv[i].사고유형,f.rows[i][1]);assert.equal(csv[i].비율,(100*Number(csv[i].합계)/823).toFixed(1));assert.equal(csv[i].보고번호?csv[i].보고번호.split(';').length:0,Number(csv[i].합계));}
});

test('editable single-slide PPTX and HTML contain the same five categories plus total',async()=>{
 const filter={from:'2026-01',to:'2026-09'},f=figureCatalog(model,filter).find(f=>f.id===VEHICLE_SUMMARY_ID),pptx=buildPptx(PptxGenJS,model,filter,{scope:'figures',figureId:VEHICLE_SUMMARY_ID});
 const zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array',compression:true})),slides=Object.keys(zip.files).filter(p=>/^ppt\/slides\/slide\d+\.xml$/.test(p));assert.equal(slides.length,1);
 const xml=await zip.file(slides[0]).async('string'),tableRows=[...xml.matchAll(/<a:tr\b[\s\S]*?<\/a:tr>/g)].map(m=>[...m[0].matchAll(/<a:tc\b[\s\S]*?<\/a:tc>/g)].map(c=>[...c[0].matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map(t=>t[1]).join('')));
 assert.deepEqual(tableRows,[f.columns,...f.rows.map(row=>row.map(String))]);
 const html=vehicleSummaryPanel(analysisRows(model,filter));for(const item of f.summaryItems){assert.ok(html.includes(`data-vehicle-summary="${item.key}"`));assert.ok(html.includes(item.label));assert.ok(html.includes(item.percentage+'%'));}assert.match(html,/rowspan="5"/);assert.match(html,/ADS 후면 접촉 203건·ADS 전면 접촉 7건/);
});

test('empty periods produce zero counts and no invented denominator or percentages',()=>{
 const f=vehicleSummaryFigure([]);assert.equal(f.denominator,0);assert.equal(f.rows.length,6);assert.ok(f.rows.every(row=>row[2]===0&&row[3]==='—'));
 assert.ok(figureDataRows(f).every(r=>r.분모===0&&r.비율===''));const html=vehicleSummaryPanel([]);assert.ok(!/NaN|Infinity|undefined/.test(html));assert.ok(!html.match(/<table[\s\S]*?<\/table>/)[0].includes('100.0%'));assert.ok(vehicleSummaryAudit([]).every(x=>x.ok));
});
