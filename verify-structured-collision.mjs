import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import zlib from 'node:zlib';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import encoded from './data-base64.mjs';
import {buildModel,analysisRows,CAR,csvExport,parseCSV} from './analysis.mjs';
import {collisionBasis,structuredCollision,structuredSummary,structuredDataRow,compactStructuredItems,censusComparison,previousCensus,structuredAudit,structuredAnnual,situationItems,situationListRows,overviewSituationPage,paginateCollisionFigure,movementHeatmap,situationFromCollision,USER_OTHER_KEY,heatmapSelection,HEATMAP_STORAGE,heatmapCellKeys,HEATMAP_TURN_KEY,LEGACY_HEATMAP_STORAGE,REAR_END_TYPE_KEY,heatmapRatio,heatmapPercent,heatmapSelectionNote} from './structured-collision.mjs';
import {figureCatalog,figureDataRows} from './supplement.mjs';
import {insightSummary} from './extended.mjs';
import {buildPptx} from './export-pptx.mjs';
import {heatmapTable,heatColor,heatmapOptions,heatmapPanel,readHeatmapSelection,saveHeatmapSelection} from './movement-heatmap.mjs';
const pkg=JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64'))),before=JSON.stringify(pkg),model=await buildModel(pkg);
const filter={basis:'reported',from:'2026-01',to:'2026-08'},rows=analysisRows(model,filter),cars=rows.filter(r=>CAR.has(r.counterpart));
const record=(sv,cp,sm='Stopped',cm='Proceeding Straight')=>({id:'example',counterpart:'Passenger Car',raw:{...Object.fromEntries(sv.map(a=>[`SV Contact Area - ${a}`,'Y'])),...Object.fromEntries(cp.map(a=>[`CP Contact Area - ${a}`,'Y'])),'SV Pre-Crash Movement':sm,'CP Pre-Crash Movement':cm}});

test('heatmap denominators follow independent raw exclusions for both percentage bases and turn displays',()=>{
 const exclusions={heatmapExcludeX:['Parked'],heatmapExcludeY:['Unknown'],heatmapExcludeCells:[JSON.stringify(['Stopped','Proceeding Straight'])]},normal=v=>['Passing','Changing Lanes'].includes(v)?'PassingOrChangingLanes':String(v||'').trim();
 for(const f of [{},{from:'2026-01',to:'2026-09'},{basis:'confirmed',from:'2026-01',to:'2026-09',roadway:['Street','Intersection']},{company:'Waymo LLC',from:'2026-06',to:'2026-06'}]){
  const rs=analysisRows(model,f),cars=rs.filter(r=>CAR.has(r.counterpart)),visible=cars.filter(r=>{const x=normal(r.raw['SV Pre-Crash Movement']),y=normal(r.raw['CP Pre-Crash Movement']);return !exclusions.heatmapExcludeX.includes(x)&&!exclusions.heatmapExcludeY.includes(y)&&!exclusions.heatmapExcludeCells.includes(JSON.stringify([x,y]));}),s=structuredSummary(rs);
  for(const heatmapMergeTurns of [false,true])for(const heatmapPercentBasis of ['all','visible']){
   const settings={...f,...exclusions,heatmapMergeTurns,heatmapPercentBasis},h=movementHeatmap(s,settings),denominator=heatmapPercentBasis==='visible'?visible.length:cars.length;
   assert.equal(h.denominator,denominator);assert.equal(h.visibleTotal,visible.length);assert.deepEqual(h.cells.flatMap(c=>c.ids).sort(),visible.map(r=>r.id).sort());
   for(const c of h.cells)assert.equal(heatmapPercent(c.count,h),denominator?(100*c.count/denominator).toFixed(1)+'%':'—');
   assert.ok(structuredAudit(rs,settings).every(c=>c.ok));
  }
 }
});
test('51 stop/backing reports use 790 overall or 733 displayed after excluding parked ADS reports',()=>{
 const base={from:'2026-01',to:'2026-09',roadway:['Street','Intersection','Highway / Freeway','Traffic Circle'],heatmapExcludeX:['Parked']},s=structuredSummary(analysisRows(model,base)),all=movementHeatmap(s,base),visible=movementHeatmap(s,{...base,heatmapPercentBasis:'visible'});
 assert.equal(all.total,790);assert.equal(all.visibleTotal,733);assert.equal(visible.denominator,733);assert.deepEqual(all.cells,visible.cells);
 const key=JSON.stringify(['Stopped','Backing']),cell=visible.cells.find(c=>c.key===key);assert.equal(cell.count,51);assert.equal(heatmapPercent(cell.count,all),'6.5%');assert.equal(heatmapPercent(cell.count,visible),'7.0%');
 assert.match(heatmapTable(visible,{interactive:true}),/ADS 정지 \/ 상대차량 후진: 51건, 표시된 사고 대비 7.0%/);assert.match(heatmapPanel(visible),/value="visible" selected/);assert.match(heatmapSelectionNote(visible),/분모 733건/);
 const unchanged=figureCatalog(model,base).filter(f=>f.kind!=='heatmap'),changed=figureCatalog(model,{...base,heatmapPercentBasis:'visible'}).filter(f=>f.kind!=='heatmap');assert.deepEqual(changed,unchanged);
});
test('percentage preference persists and old turn settings migrate without losing exclusions',()=>{
 assert.equal(heatmapSelection().heatmapPercentBasis,'all');assert.equal(heatmapSelection({heatmapPercentBasis:'invalid'}).heatmapPercentBasis,'all');assert.equal(heatmapSelection().heatmapMergeTurns,true);
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},old={heatmapMergeTurns:false,heatmapExcludeX:['Parked'],heatmapExcludeCells:[JSON.stringify(['Making Left Turn','Backing'])]};
 values.set(LEGACY_HEATMAP_STORAGE,JSON.stringify(old));const migrated=readHeatmapSelection(storage);assert.equal(migrated.heatmapMergeTurns,true);assert.deepEqual(migrated.heatmapExcludeCells,old.heatmapExcludeCells);assert.deepEqual(migrated.heatmapExcludeX,old.heatmapExcludeX);
 saveHeatmapSelection(storage,{...migrated,heatmapPercentBasis:'visible'});assert.equal(readHeatmapSelection(storage).heatmapPercentBasis,'visible');assert.equal(readHeatmapSelection(storage).heatmapMergeTurns,true);
 saveHeatmapSelection(storage,{...migrated,heatmapMergeTurns:false,heatmapPercentBasis:'visible'});assert.equal(readHeatmapSelection(storage).heatmapMergeTurns,false);assert.equal(readHeatmapSelection(storage).heatmapPercentBasis,'visible');
});
test('default turn view combines left and right while keeping U-turn and original direction sources',()=>{
 const cases=[['Making Left Turn','Proceeding Straight'],['Making Right Turn','Proceeding Straight'],['Making U-Turn','Proceeding Straight'],['Stopped','Making Left Turn'],['Stopped','Making Right Turn']].map(([s,c],i)=>({...record(['Right'],['Front'],s,c),id:`default-turn-${i}`}));
 const h=movementHeatmap(structuredSummary(cases));assert.equal(h.selection.heatmapMergeTurns,true);assert.ok(!h.xAxis.some(a=>['Making Left Turn','Making Right Turn'].includes(a.key)));assert.ok(h.xAxis.some(a=>a.key==='Making U-Turn'));
 const ads=h.cells.find(c=>c.xKey===HEATMAP_TURN_KEY&&c.yKey==='Proceeding Straight'),cp=h.cells.find(c=>c.xKey==='Stopped'&&c.yKey===HEATMAP_TURN_KEY);assert.equal(ads.count,2);assert.equal(cp.count,2);assert.deepEqual(ads.xSources.sort(),['Making Left Turn','Making Right Turn']);assert.deepEqual(cp.ySources.sort(),['Making Left Turn','Making Right Turn']);
});
test('selected-denominator CSV and split PPTX percentages use the full visible set, never each page',async()=>{
 const f={from:'2026-01',to:'2026-09',roadway:['Street','Intersection','Highway / Freeway','Traffic Circle'],heatmapExcludeX:['Parked'],heatmapPercentBasis:'visible'},figure=figureCatalog(model,f).find(x=>x.kind==='heatmap'),pages=paginateCollisionFigure(figure),csv=parseCSV(csvExport(figureDataRows(figure))).rows;
 assert.equal(figure.denominator,733);assert.equal(csv.reduce((n,r)=>n+Number(r.건수),0),733);assert.ok(pages.every(p=>p.denominator===733&&heatmapRatio(p).denominator===733));
 for(const r of csv){assert.equal(r.비율기준,'표시된 사고 대비');assert.equal(Number(r.분모),733);assert.equal(Number(r.전체자동차상대건수),790);assert.equal(r.구성비,(100*Number(r.건수)/733).toFixed(1));assert.equal(r.전체대비구성비,(100*Number(r.건수)/790).toFixed(1));}
 const pptx=buildPptx(PptxGenJS,model,f,{scope:'figures',figureId:figure.id}),zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array',compression:true})),slides=Object.keys(zip.files).filter(p=>/^ppt\/slides\/slide\d+\.xml$/.test(p));assert.equal(slides.length,pages.length);
 for(let i=0;i<slides.length;i++){
  const xml=await zip.file(slides[i]).async('string');assert.match(xml,/표시된 사고 대비/);assert.match(xml,/분모 733건/);
  const rows=[...xml.matchAll(/<a:tr\b[\s\S]*?<\/a:tr>/g)].map(m=>[...m[0].matchAll(/<a:tc\b[\s\S]*?<\/a:tc>/g)].map(c=>[...c[0].matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map(t=>t[1]).join('|'))),page=pages[i];
  for(let y=0;y<page.yAxis.length;y++)for(let x=0;x<page.xAxis.length;x++){const key=JSON.stringify([page.xAxis[x].key,page.yAxis[y].key]),c=page.cells.find(c=>c.key===key);if(c)assert.equal(rows[y+1][x+1],`${c.count}|${(100*c.count/733).toFixed(1)}%`);else assert.equal(rows[y+1][x+1],'제외');}
 }
});
test('empty displayed denominators show no percentage and restore cleanly',async()=>{
 const s=structuredSummary([record(['Rear'],['Front'])]),key=JSON.stringify(['Stopped','Proceeding Straight']);
 for(const exclusions of [{heatmapExcludeX:['Stopped']},{heatmapExcludeCells:[key]}]){
  const h=movementHeatmap(s,{...exclusions,heatmapPercentBasis:'visible'});assert.equal(h.denominator,0);assert.equal(h.visibleTotal,0);assert.equal(heatmapPercent(0,h),'—');assert.match(heatmapSelectionNote(h),/비율 산출 대상 없음/);assert.ok(!/NaN|Infinity|undefined/.test(heatmapPanel(h)));
  const data=figureDataRows({...h,kind:'heatmap'});assert.ok(data.every(r=>r.구성비===''&&r.분모===0));
 }
 const restored=movementHeatmap(s,{heatmapPercentBasis:'visible'});assert.equal(restored.denominator,1);assert.equal(heatmapPercent(1,restored),'100.0%');
});

const independentRearEnd=r=>{
 const marked=who=>Object.entries(r.raw).filter(([k,v])=>k.startsWith(`${who} Contact Area - `)&&String(v).trim().toUpperCase()==='Y').map(([k])=>k.slice(`${who} Contact Area - `.length));
 const sv=marked('SV'),cp=marked('CP');
 return CAR.has(r.counterpart)&&['Stopped','Proceeding Straight'].includes(r.raw['SV Pre-Crash Movement'])&&r.raw['CP Pre-Crash Movement']==='Proceeding Straight'&&sv.length>0&&cp.length>0&&sv.every(a=>['Rear Left','Rear','Rear Right'].includes(a))&&cp.every(a=>['Front Left','Front','Front Right'].includes(a));
};
test('combined rear-end type matches original contact flags and movements in every report and filtered scope',()=>{
 for(const f of [{},{from:'2026-01',to:'2026-09'},{from:'2026-01',to:'2026-09',roadway:['Street','Intersection','Traffic Circle','Highway / Freeway']},{basis:'confirmed',from:'2026-01',to:'2026-09'},{company:'Waymo LLC',from:'2026-06',to:'2026-06',roadway:['Street']}]){
  const rs=analysisRows(model,f),snapshot=JSON.stringify(rs),s=structuredSummary(rs),items=situationItems(s,f),expected=rs.filter(independentRearEnd),rear=items.find(x=>x.key===REAR_END_TYPE_KEY);
  assert.deepEqual([...(rear?.ids||[])].sort(),expected.map(r=>r.id).sort());assert.equal(rear?.count||0,expected.length);
  assert.deepEqual(items.flatMap(x=>x.ids).sort(),rs.filter(r=>CAR.has(r.counterpart)).map(r=>r.id).sort());assert.equal(items.reduce((n,x)=>n+x.count,0),s.total);
  if(rear){assert.equal(rear.title,'직진·정지 중 후미추돌');assert.equal(rear.contactLabel,'ADS 후면–상대 전면');assert.equal(rear.members.reduce((n,x)=>n+x.count,0),rear.count);assert.deepEqual(rear.members.flatMap(x=>x.ids).sort(),expected.map(r=>r.id).sort());}
  assert.equal(JSON.stringify(rs),snapshot);assert.ok(structuredAudit(rs,f).every(x=>x.ok));
  if(f.roadway?.length===4){assert.equal(s.total,790);assert.equal(rear.count,202);assert.deepEqual(rear.members.map(x=>x.count).sort((a,b)=>a-b),[67,135]);}
 }
});
test('saved Other choices may select either rear-end detail without losing or duplicating its counterpart',()=>{
 const rs=analysisRows(model,{from:'2026-01',to:'2026-09'}),s=structuredSummary(rs),keys=['Stopped','Proceeding Straight'].map(m=>JSON.stringify(['R_F',m,'Proceeding Straight']));
 for(const chosen of [[],[keys[0]],[keys[1]],keys]){
  const f={collisionOtherKeys:chosen},items=situationItems(s,f),expectedOther=rs.filter(r=>independentRearEnd(r)&&chosen.includes(JSON.stringify(['R_F',r.raw['SV Pre-Crash Movement'],'Proceeding Straight'])));
  assert.deepEqual([...(items.find(x=>x.key===USER_OTHER_KEY)?.ids||[])].sort(),expectedOther.map(r=>r.id).sort());
  assert.equal(items.find(x=>x.key===REAR_END_TYPE_KEY)?.count||0,203-expectedOther.length);assert.deepEqual(items.flatMap(x=>x.ids).sort(),s.details.map(x=>x.r.id).sort());
  const csv=situationListRows(s,f);for(const r of rs.filter(r=>CAR.has(r.counterpart))){const d=structuredDataRow(r,f),detail=csv.find(x=>x.유형코드===d.유형코드);assert.equal(detail.보고자료표시,d.보고자료분류);assert.equal(detail.대표유형코드,d.대표유형코드);}
  assert.equal(movementHeatmap(s,f).rearEndTotal,203);
 }
});
test('combined rear-end never absorbs parked, reversing, lane-changing, side or ambiguous contact reports',()=>{
 const cases=[record(['Rear'],['Front']),record(['Rear'],['Front'],'Proceeding Straight'),record(['Rear'],['Front'],'Parked'),record(['Rear'],['Front'],'Backing'),record(['Rear'],['Front'],'Changing Lanes'),record(['Rear'],['Front'],'Stopped','Backing'),record(['Right'],['Front']),record(['Rear','Right'],['Front']),record(['Rear','Unknown'],['Front'])].map((r,i)=>({...r,id:`merge-${i}`}));
 const items=situationItems(structuredSummary(cases)),rear=items.find(x=>x.key===REAR_END_TYPE_KEY);assert.deepEqual(rear.ids.sort(),['merge-0','merge-1']);assert.equal(items.length,8);assert.equal(items.reduce((n,x)=>n+x.count,0),9);
});
test('overview, insights, CSV and editable eight-item PPTX use the same combined rear-end total',async()=>{
 const f={from:'2026-01',to:'2026-09',roadway:['Street','Intersection','Traffic Circle','Highway / Freeway']},rs=analysisRows(model,f),page=overviewSituationPage(structuredSummary(rs),f),figure=figureCatalog(model,f).find(x=>x.id==='collision-form'),insight=insightSummary(model,f);
 assert.equal(page.items.length,8);assert.equal(page.items[0].count,202);assert.equal(page.items[0].title,'직진·정지 중 후미추돌');assert.equal(figure.items[0].count,202);assert.equal(figure.denominator,790);
 assert.equal(insight.items[1][0],page.items[0].title);assert.match(insight.items[1][1],/202건 \(25\.6%\)/);assert.ok(!JSON.stringify(insight).includes('[object Object]'));
 const csv=parseCSV(csvExport(figureDataRows(figure))).rows;assert.equal(Number(csv[0].건수),202);assert.equal(csv.reduce((n,x)=>n+Number(x.건수),0),790);
 const pptx=buildPptx(PptxGenJS,model,f,{scope:'pages',tab:'overview'}),zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array',compression:true})),charts=Object.keys(zip.files).filter(x=>/^ppt\/charts\/chart\d+\.xml$/.test(x)),chart=await zip.file(charts[1]).async('string'),slide=await zip.file('ppt/slides/slide1.xml').async('string');
 assert.match(slide,/자동차 사고 유형/);assert.match(chart,/직진·정지 중 후미추돌/);assert.match(chart,/ADS 후면–상대 전면/);
 const nums=chart.match(/<c:numCache>([\s\S]*?)<\/c:numCache>/)[1];assert.match(nums,/<c:ptCount val="8"\/>/);assert.deepEqual([...nums.matchAll(/<c:v>(\d+)<\/c:v>/g)].map(m=>Number(m[1])),page.items.map(x=>x.count));
});

test('directional contact pairs retain ADS/counterpart roles and corner originals',()=>{
 for(const [sv,sf] of [['Front Left','F'],['Right','S'],['Rear Right','R']])for(const [cp,cf]of [['Front Right','F'],['Left','S'],['Rear Left','R']]){const c=structuredCollision(record([sv],[cp]));assert.equal(c.key,`${sf}_${cf}`);assert.equal(c.complete,true);assert.deepEqual(c.sv.areas,[sv]);}
 assert.equal(structuredCollision(record(['Front Left','Front','Front Right'],['Rear'])).key,'F_R');
 assert.equal(structuredCollision(record(['Left','Right'],['Front'])).key,'S_F');
 assert.equal(structuredCollision({counterpart:'Animal',raw:{}}),null);
});
test('unknown, contradictory checks, multiple faces and upper/lower contacts remain separate',()=>{
 for(const [sv,cp,key]of [[[],['Front'],'insufficient'],[['Unknown'],['Front'],'insufficient'],[['Rear','Unknown'],['Front'],'field_conflict'],[['Front','Rear'],['Front'],'multiple'],[['Rear','Bottom'],['Front'],'vertical'],[['New Area'],['Front'],'field_conflict']]){const c=structuredCollision(record(sv,cp));assert.equal(c.key,key);assert.equal(c.single,false);}
});
test('specific movements are not invented from Other, missing or non-motorist codes',()=>{
 for(const move of ['Other, see Narrative','Unknown','','NM Waiting to Cross Roadway','Unexpected']){const c=structuredCollision(record(['Rear'],['Front'],'Stopped',move));assert.equal(c.single,true);assert.equal(c.complete,false);assert.equal(c.cpMovement.raw,move);}
});
test('stationary ADS hit by a reversing counterpart is not named a forward rear-end collision',()=>{
 const reversing=structuredCollision(record(['Front'],['Rear'],'Stopped','Backing'));
 const forward=structuredCollision(record(['Front'],['Rear'],'Proceeding Straight','Stopped'));
 assert.equal(reversing.key,forward.key);
 assert.equal(reversing.label,'정지 중 상대차 후진 충돌 (ADS 전면–상대 후면)');
 assert.equal(forward.label,'직진 중 정지 상대차 접촉 (ADS 전면–상대 후면)');
 assert.notEqual(reversing.title,forward.title);
 const names=structuredSummary([record(['Front'],['Rear'],'Stopped','Backing'),record(['Front'],['Rear'],'Proceeding Straight','Stopped')]);
 assert.equal(names.pairs.find(x=>x.key==='F_R').count,2);
 assert.equal(names.movements.length,2);assert.ok(names.movements.every(x=>x.count===1));
});
test('lane changes and backing stay explicit; unknown movements retain contact-only labels',()=>{
 for(const [sv,cp,sm,cm,words]of [[['Rear'],['Front'],'Proceeding Straight','Changing Lanes',/차로변경/],[['Rear'],['Front'],'Backing','Stopped',/후진/],[['Front'],['Rear'],'Parked','Backing',/주차 중 상대차 후진/]]){
  const c=structuredCollision(record(sv,cp,sm,cm));assert.match(c.label,words);assert.doesNotMatch(c.label,/추돌/);
 }
 const unknown=structuredCollision(record(['Front'],['Rear'],'Stopped','Other, see Narrative'));
 assert.equal(unknown.label,'전면·후면 접촉 (ADS 전면–상대 후면)');
 assert.equal(unknown.complete,false);assert.doesNotMatch(unknown.label,/추돌|후진/);
});
test('classification never reads Narrative and is invariant across all 2489 automobile reports',()=>{
 for(const r of model.ads.filter(r=>CAR.has(r.counterpart))){const expected=structuredCollision(r),raw={...r.raw};Object.defineProperty(raw,'Narrative',{get(){throw Error('Narrative must not be read');}});const changed={...r,raw};Object.defineProperty(changed,'narrative',{get(){throw Error('Narrative must not be read');}});assert.deepEqual(structuredCollision(changed),expected);}
});
test('2026 Jan-Aug contact and movement partitions reproduce exact raw totals',()=>{
 const s=structuredSummary(rows);assert.equal(cars.length,814);assert.equal(s.single,783);assert.equal(s.complete,746);assert.equal(s.movementMissing,37);assert.equal(s.remaining,31);
 assert.deepEqual(Object.fromEntries(s.counts.filter(x=>x.count).map(x=>[x.key,x.count])),{F_F:66,F_S:35,F_R:103,S_F:71,S_S:35,S_R:20,R_F:340,R_S:90,R_R:23,multiple:23,vertical:4,insufficient:4});
 assert.equal(compactStructuredItems(s).reduce((n,x)=>n+x.count,0),814);const annual=structuredAnnual(model.ads);assert.equal(annual.byYear.reduce((n,x)=>n+x.summary.total,0),2489);assert.ok(annual.byYear.every(x=>x.summary.counts.reduce((n,v)=>n+v.count,0)===x.summary.total));assert.equal(annual.rows.at(-1).at(-1),2489);const unknownYear=structuredAnnual([{...record(['Rear'],['Front']),month:''}]);assert.equal(unknownYear.byYear[0].year,'연도 불명');assert.equal(unknownYear.byYear[0].summary.total,1);
});
test('previous 501 and held 227 yield 212 additional contact combinations, 201 with both movements',()=>{
 const c=censusComparison(rows),s=structuredSummary(c.matched.map(x=>x.r));assert.equal(c.matched.length,501);assert.equal(s.single,474);assert.equal(s.complete,438);assert.equal(c.held.length,227);assert.equal(c.additional.length,212);assert.equal(c.complete.length,201);assert.equal(c.remaining.length,15);
 const r=cars.find(r=>r.id==='30270-14422');assert.equal(previousCensus(r).status,'conflict');assert.equal(structuredCollision(r).single,true);assert.ok(structuredCollision(r).cp.areas.includes('Front Left'));assert.equal(r.decision,'include');
});
test('old comparison expires on changed versions/fingerprints; new reports still classify',()=>{
 const r=cars.find(r=>r.id==='30270-14422');for(const change of [{version:'999'},{reviewRawFingerprint:'changed'},{reviewNarrativeFingerprint:'changed'}])assert.equal(previousCensus({...r,...change}),null);
 assert.equal(previousCensus({...r,id:'new-report'}),null);assert.equal(structuredCollision({...r,id:'new-report'}).key,structuredCollision(r).key);
});
test('the criterion change preserves analysis cohorts, approvals and operating-state data',()=>{
 assert.equal(model.ads.length,3031);assert.equal(model.impact.length,2752);assert.equal(model.pending.length,194);
 const yr=analysisRows(model,{from:'2026-01',to:'2026-12'}),s=structuredSummary(yr);assert.equal(yr.length,978);assert.equal(s.total,823);assert.equal(s.single,791);assert.equal(s.complete,754);
 assert.equal(JSON.stringify(pkg),before);assert.ok(structuredAudit(rows).every(x=>x.ok));
});
test('figures, insights and CSV honor the same period, company, multi-roadway and cohort basis',()=>{
 for(const basis of ['reported','confirmed']){
 const f={...filter,basis,company:'Waymo LLC',roadway:['Street','Intersection']},rs=analysisRows(model,f),s=structuredSummary(rs),figs=figureCatalog(model,f),form=figs.find(x=>x.id==='collision-form'),moves=figs.find(x=>x.id==='collision-movements');
 assert.equal(form.denominator,s.total);assert.equal(form.items.reduce((n,x)=>n+x.count,0),s.total);assert.equal(moves.rows.reduce((n,x)=>n+Number(x[3]),0),s.total);assert.ok(form.insight.includes(`${s.single}건`));assert.ok(insightSummary(model,f).items[0][1].includes(s.single.toLocaleString('ko-KR')));
 const exported=parseCSV(csvExport(figureDataRows(form))).rows;assert.ok(exported.every(x=>x.자동차분류기준==='접촉부위·움직임 우선'));assert.equal(exported.reduce((n,x)=>n+Number(x.건수),0),s.total);assert.ok(structuredAudit(rs).every(x=>x.ok));
 }
});
test('legacy criterion remains selectable and empty filters never fabricate classifications',()=>{
 assert.equal(collisionBasis({}),'structured');const old=figureCatalog(model,{...filter,collisionBasis:'legacy'});assert.equal(old.find(x=>x.id==='collision-form').items.find(x=>x.key==='other_insufficient').count,455);assert.equal(old.find(x=>x.id==='collision-form').items.find(x=>x.key==='unreviewed').count,46);assert.ok(!old.some(x=>x.id==='collision-movements'));
 const empty=figureCatalog(model,{from:'2040-01'}).find(x=>x.id==='collision-form');assert.equal(empty.denominator,0);assert.equal(empty.items.length,0);assert.ok(structuredAudit([]).every(x=>x.ok));
});
test('record CSV preserves original flags, movements and prior conflict as reference',()=>{
 const r=cars.find(r=>r.id==='30270-14422'),row=structuredDataRow(r),parsed=parseCSV(csvExport([{보고번호:r.id,...row}])).rows[0];assert.equal(parsed.보고번호,r.id);assert.equal(parsed.상대접촉원값,row.상대접촉원값);assert.match(parsed.이전전수대조결과,/상충 보류/);assert.match(parsed.Narrative용도,/사용하지 않음/);assert.ok(!Object.values(parsed).some(v=>v==='undefined'));
});
test('editable PPTX overview and figure notes contain the new basis, exact totals and no legacy fallback',async()=>{
 for(const options of [{scope:'pages',tab:'overview'},{scope:'figures',figureId:'collision-form'},{scope:'figures',figureId:'collision-movements'},{scope:'figures',figureId:'collision-annual'}]){
 const pptx=buildPptx(PptxGenJS,model,filter,options),zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array',compression:true})),slide=await zip.file('ppt/slides/slide1.xml').async('string'),notes=await zip.file('ppt/notesSlides/notesSlide1.xml').async('string');
 assert.match(slide,/접촉부위/);assert.match(notes,/접촉부위·움직임 우선/);if(options.figureId==='collision-annual'){assert.match(slide,/814/);assert.match(notes,/340/);}else if(options.figureId==='collision-movements'){assert.match(slide,/814/);assert.match(notes,/203/);assert.match(notes,/자동으로 기타에 합산하지 않음/);}else{assert.match(notes,/783/);assert.match(notes,/746/);}assert.ok(!slide.includes('미확정·미검토'));assert.ok(!slide.includes('<p:pic>'));
 }
});

test('Passing and Changing Lanes merge for both actors without changing raw values or counts',()=>{
 const examples=[record(['Rear'],['Front'],'Stopped','Passing'),record(['Rear'],['Front'],'Stopped','Changing Lanes'),record(['Front'],['Rear'],'Passing','Stopped'),record(['Front'],['Rear'],'Changing Lanes','Stopped')];
 const original=JSON.stringify(examples),s=structuredSummary(examples);assert.equal(s.situations.length,2);assert.deepEqual(s.situations.map(x=>x.count),[2,2]);assert.ok(s.situations.every(x=>x.label.includes('통과·차로변경')));assert.equal(JSON.stringify(examples),original);
 assert.equal(structuredDataRow(examples[0]).상대움직임원값,'Passing');assert.equal(structuredDataRow(examples[1]).상대움직임원값,'Changing Lanes');
 const merged=structuredSummary(rows).situations.find(x=>x.sv==='정지'&&x.cp==='통과·차로변경'&&x.contactLabel==='ADS 후면–상대 측면');
 const rawMatches=cars.filter(r=>r.raw['SV Pre-Crash Movement']==='Stopped'&&['Passing','Changing Lanes'].includes(r.raw['CP Pre-Crash Movement'])&&structuredCollision(r).key==='R_S');assert.equal(merged.count,58);assert.equal(merged.count,rawMatches.length);assert.deepEqual([...merged.ids].sort(),rawMatches.map(r=>r.id).sort());
});
test('every report appears in the full list, including limited information; no implicit other bucket',()=>{
 for(const rs of [rows,model.ads,[]]){const s=structuredSummary(rs),items=situationItems(s);assert.equal(items.length,s.situations.length-Math.max(0,s.situations.filter(x=>x.title.endsWith(' 중 후미추돌')).length-1));assert.equal(items.reduce((n,x)=>n+x.count,0),s.total);assert.ok(!items.some(x=>[USER_OTHER_KEY,'other_situations','limited_situation'].includes(x.key)));assert.deepEqual(items.flatMap(x=>x.ids).sort(),rs.filter(r=>CAR.has(r.counterpart)).map(r=>r.id).sort());assert.equal(items.filter(x=>!x.complete).reduce((n,x)=>n+x.count,0),s.total-s.complete);}
});
test('only explicit selections become Other, including all-selected, none-selected and stale keys',()=>{
 const s=structuredSummary(rows),selected=s.situations.filter((_,i)=>i%3===0),f={collisionOtherKeys:[...selected.map(x=>x.key),selected[0].key,'nonexistent-key']},items=situationItems(s,f),other=items.find(x=>x.key===USER_OTHER_KEY);
 assert.equal(other.count,selected.reduce((n,x)=>n+x.count,0));assert.equal(other.members.length,selected.length);assert.equal(items.reduce((n,x)=>n+x.count,0),s.total);assert.ok(items.filter(x=>x.key!==USER_OTHER_KEY).every(x=>!f.collisionOtherKeys.includes(x.key)));assert.ok(structuredAudit(rows,f).every(x=>x.ok));
 const all=situationItems(s,{collisionOtherKeys:s.situations.map(x=>x.key)});assert.equal(all.length,1);assert.equal(all[0].count,814);assert.equal(situationItems(s,{}).length,s.situations.length-1);assert.deepEqual(situationItems(s,{collisionOtherKeys:['stale']}),situationItems(s));
 const pendingCSV=situationListRows(s,f);assert.equal(pendingCSV.reduce((n,x)=>n+x.건수,0),814);assert.equal(pendingCSV.filter(x=>x.기타선택==='선택').reduce((n,x)=>n+x.건수,0),other.count);
});
test('selection is stable across filters and newly encountered types stay separate',()=>{
 const s=structuredSummary(rows),chosen=s.situations.slice(0,4).map(x=>x.key);
 for(const basis of ['reported','confirmed']){const f={...filter,basis,company:'Waymo LLC',roadway:['Street','Intersection'],collisionOtherKeys:chosen},rs=analysisRows(model,f),ss=structuredSummary(rs),items=situationItems(ss,f),fig=figureCatalog(model,f).find(x=>x.id==='collision-form');assert.equal(fig.items.reduce((n,x)=>n+x.count,0),ss.total);assert.deepEqual(fig.items,items);const list=situationListRows(ss,f);for(const r of rs.filter(x=>CAR.has(x.counterpart))){const d=structuredDataRow(r,f),l=list.find(x=>x.유형코드===d.유형코드);assert.equal(d.보고자료분류,l.보고자료표시);}assert.ok(structuredAudit(rs,f).every(x=>x.ok));}
 const newRecord=record(['Top','Rear'],['Bottom'],'Backing','Making U-Turn'),ss=structuredSummary([...rows,newRecord]);assert.ok(situationItems(ss,{collisionOtherKeys:chosen}).some(x=>x.ids.includes('example')&&x.key!==USER_OTHER_KEY));
});
test('pagination covers every item exactly once without changing denominators or totals',()=>{
 for(const id of ['collision-form','collision-movements']){const f=figureCatalog(model,filter).find(x=>x.id===id),pages=paginateCollisionFigure(f),field=f.kind==='bar'?'items':'rows';assert.ok(pages.length>1);assert.deepEqual(pages.flatMap(p=>p[field]),f[field]);assert.ok(pages.every(p=>p.denominator===814));assert.ok(pages.every(p=>p[field].length<10));}
 const s=structuredSummary(rows),pages=Array.from({length:overviewSituationPage(s).pageCount},(_,collisionPage)=>overviewSituationPage(s,{collisionPage}));assert.equal(pages[0].items.length,8);assert.ok(pages.every(p=>p.items.length<=8));assert.deepEqual(pages.flatMap(p=>p.items),compactStructuredItems(s));assert.equal(pages.flatMap(p=>p.items).reduce((n,x)=>n+x.count,0),814);assert.equal(overviewSituationPage(s,{collisionPage:9999}).page,pages.length-1);
});
test('all PPTX pages and CSV contain the complete selected grouping, without loss or duplication',async()=>{
 const s=structuredSummary(rows),selected=s.situations.slice(7).map(x=>x.key),f={...filter,collisionOtherKeys:selected};
 for(const f0 of [filter,f])for(const id of ['collision-form','collision-movements']){
  const figure=figureCatalog(model,f0).find(x=>x.id===id),pptx=buildPptx(PptxGenJS,model,f0,{scope:'figures',figureId:id}),zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array',compression:true}));
  const files=Object.keys(zip.files).filter(x=>/^ppt\/slides\/slide\d+\.xml$/.test(x));assert.equal(files.length,paginateCollisionFigure(figure).length);
  const notes=await Promise.all(Object.keys(zip.files).filter(x=>/^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(x)).map(x=>zip.file(x).async('string')));
  const total=notes.reduce((n,text)=>n+[...text.matchAll(/&quot;건수&quot;:(\d+)/g)].reduce((a,m)=>a+Number(m[1]),0),0);assert.equal(total,814);
  const csv=parseCSV(csvExport(figureDataRows(figure))).rows;assert.equal(csv.reduce((n,x)=>n+Number(x.건수),0),814);assert.ok(csv.every(x=>x.기타선택유형코드===JSON.stringify(f0.collisionOtherKeys||[])));
  if(f0===f){assert.ok(notes.join('').includes('기타 (사용자 선택)'));assert.equal(figureDataRows(figure).filter(x=>(x.항목||x['사고 유형 (접촉부위)'])==='기타 (사용자 선택)').length,1);}
 }
});

test('rear-end display requires stopped/straight ADS, straight counterpart and rear/front single contact',()=>{
 for(const [sm,label]of [['Stopped','정지'],['Proceeding Straight','직진']]){
  const r=record(['Rear Left','Rear Right'],['Front Right'],sm,'Proceeding Straight'),c=structuredCollision(r),item=situationFromCollision(c);
  assert.equal(c.label,`${label} 중 후미추돌 (ADS 후면–상대 전면)`);assert.equal(item.label,c.label);assert.equal(item.compactTitle,`${label} 중 후미추돌`);
  assert.equal(item.key,JSON.stringify(['R_F',sm,'Proceeding Straight']));
 }
 for(const r of [record(['Rear'],['Front'],'Parked'),record(['Rear'],['Front'],'Backing'),record(['Rear'],['Front'],'Stopped','Backing'),record(['Rear'],['Front'],'Stopped','Changing Lanes'),record(['Rear'],['Left']),record(['Front'],['Rear']),record(['Rear','Front'],['Front']),record(['Rear','Unknown'],['Front'])])assert.doesNotMatch(situationFromCollision(structuredCollision(r)).title,/후미추돌/);
});

test('rear-end labels match independently checked raw fields across every automobile report',()=>{
 for(const r of model.ads.filter(r=>CAR.has(r.counterpart))){
  const marks=p=>Object.keys(r.raw).filter(k=>k.startsWith(p+' Contact Area - ')&&String(r.raw[k]).trim().toUpperCase()==='Y').map(k=>k.slice((p+' Contact Area - ').length));
  const sv=marks('SV'),cp=marks('CP'),expected=['Stopped','Proceeding Straight'].includes(r.raw['SV Pre-Crash Movement'])&&r.raw['CP Pre-Crash Movement']==='Proceeding Straight'&&sv.length>0&&cp.length>0&&sv.every(k=>['Rear Left','Rear','Rear Right'].includes(k))&&cp.every(k=>['Front Left','Front','Front Right'].includes(k));
  assert.equal(structuredDataRow(r).쉬운유형명.includes('후미추돌'),expected,r.id);
 }
 const h=movementHeatmap(structuredSummary(analysisRows(model,{from:'2026-01',to:'2026-09'})));assert.equal(h.rearEndTotal,203);
 assert.equal(h.cells.find(c=>c.xKey==='Stopped'&&c.yKey==='Proceeding Straight').rearEndCount,136);
 assert.equal(h.cells.find(c=>c.xKey==='Proceeding Straight'&&c.yKey==='Proceeding Straight').rearEndCount,67);
});

test('heatmap cells and IDs match independent raw-field cross-tabulation for all filter scopes',()=>{
 const normalize=s=>['Passing','Changing Lanes'].includes(s)?'PassingOrChangingLanes':String(s||'').trim();
 for(const f of [{basis:'reported'},{basis:'reported',from:'2026-01',to:'2026-09'},{basis:'confirmed',from:'2026-01',to:'2026-09'},{basis:'reported',company:'Waymo LLC',roadway:['Street','Intersection'],from:'2026-03',to:'2026-05'},{from:'2040-01'}]){
  const rr=analysisRows(model,f).filter(r=>CAR.has(r.counterpart)),s=structuredSummary(rr),h=movementHeatmap(s,{heatmapMergeTurns:false}),independent=new Map();
  for(const r of rr){const k=JSON.stringify([normalize(r.raw['SV Pre-Crash Movement']),normalize(r.raw['CP Pre-Crash Movement'])]);if(!independent.has(k))independent.set(k,[]);independent.get(k).push(r.id);}
  assert.equal(h.total,rr.length);assert.equal(h.cells.reduce((n,c)=>n+c.count,0),rr.length);assert.equal(h.xAxis.reduce((n,c)=>n+c.total,0),rr.length);assert.equal(h.yAxis.reduce((n,c)=>n+c.total,0),rr.length);
  assert.equal(h.cells.filter(c=>c.count).length,independent.size);
  for(const c of h.cells){assert.deepEqual([...c.ids].sort(),[...(independent.get(c.key)||[])].sort());assert.equal(c.count,c.ids.length);assert.equal(c.xTotal,h.cells.filter(q=>q.xKey===c.xKey).reduce((n,q)=>n+q.count,0));assert.equal(c.yTotal,h.cells.filter(q=>q.yKey===c.yKey).reduce((n,q)=>n+q.count,0));}
 }
});

test('missing, unknown, Other and invalid movement values remain distinct; contact-limited reports remain in heatmap',()=>{
 const rr=['','Unknown','Other, see Narrative','NM Waiting to Cross Roadway','unexpected'].map((m,i)=>({...record([],[],'Stopped',m),id:`limited-${i}`}));
 const s=structuredSummary(rr),h=movementHeatmap(s);assert.equal(s.complete,0);assert.equal(h.total,5);assert.equal(h.xAxis.length,1);assert.equal(h.yAxis.length,5);assert.equal(new Set(h.yAxis.map(x=>x.label)).size,5);assert.equal(h.rearEndTotal,0);assert.equal(h.cells.reduce((n,c)=>n+c.count,0),5);
 const empty=movementHeatmap(structuredSummary([]));assert.equal(empty.maxCount,0);assert.deepEqual(empty.cells,[]);assert.match(heatmapTable(empty),/없습니다/);
});

test('heatmap remains a movement cross-tab when user chooses all detailed situations as Other',()=>{
 const base={from:'2026-01',to:'2026-09'},ss=structuredSummary(analysisRows(model,base)),f={...base,collisionOtherKeys:ss.situations.map(x=>x.key)};
 const ungrouped=figureCatalog(model,base).find(x=>x.kind==='heatmap'),grouped=figureCatalog(model,f).find(x=>x.kind==='heatmap');assert.deepEqual(grouped,ungrouped);assert.equal(grouped.total,823);assert.equal(grouped.cells.find(c=>c.xKey==='Stopped'&&c.yKey==='Proceeding Straight').count,157);
 const csv=parseCSV(csvExport(figureDataRows(grouped))).rows;assert.equal(csv.reduce((n,c)=>n+Number(c.건수),0),823);assert.ok(csv.every(c=>Number(c.분모)===823));assert.equal(csv.reduce((n,c)=>n+Number(c.후미추돌표시건수),0),203);assert.ok(!csv.some(c=>Object.values(c).includes('undefined')));
});

test('heatmap pages partition both axes without cell duplication, denominator changes or color rescaling',()=>{
 const f=figureCatalog(model).find(x=>x.kind==='heatmap'),pages=paginateCollisionFigure(f);assert.equal(pages.length,4);assert.equal(new Set(pages.flatMap(p=>p.cells.map(c=>c.key))).size,f.cells.length);assert.equal(pages.flatMap(p=>p.cells).reduce((n,c)=>n+c.count,0),2489);
 assert.ok(pages.every(p=>p.total===2489&&p.denominator===2489&&p.maxCount===f.maxCount&&p.xAxis.length<=8&&p.yAxis.length<=8));
 for(const p of pages)for(const c of p.cells)assert.deepEqual(heatColor(c.count,p.maxCount),heatColor(c.count,f.maxCount));
});

test('heatmap markup exposes correct axes, accessible cell values and non-clickable zeros',()=>{
 const h=movementHeatmap(structuredSummary(rows)),html=heatmapTable(h,{interactive:true,totals:true});assert.match(html,/가로\(X\): ADS 움직임/);assert.match(html,/세로\(Y\): 상대차량 움직임/);assert.equal((html.match(/data-heat-cell=/g)||[]).length,h.cells.length);assert.equal((html.match(/ disabled /g)||[]).length,h.cells.filter(c=>!c.count).length);assert.match(html,/ADS 정지 \/ 상대차량 직진:/);
 const percent=heatmapTable(h,{mode:'percent'});assert.match(percent,/<strong>[^<]+%<\/strong>/);assert.ok(!percent.includes('data-heat-cell'));
});

test('editable heatmap PPTX carries every cell and the same CSV data across continuation pages',async()=>{
 const f={from:'2026-01',to:'2026-09'},figure=figureCatalog(model,f).find(x=>x.kind==='heatmap'),pptx=buildPptx(PptxGenJS,model,f,{scope:'figures',figureId:figure.id}),zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array',compression:true}));
 const files=Object.keys(zip.files).filter(x=>/^ppt\/slides\/slide\d+\.xml$/.test(x));assert.equal(files.length,4);
 for(const path of files){const xml=await zip.file(path).async('string');assert.match(xml,/<a:tbl>/);assert.ok(!xml.includes('<p:pic>'));assert.match(xml,/ADS 움직임/);assert.ok(!/<a:ext [^>]*(?:cx|cy)="-/.test(xml));}
 const notes=await Promise.all(Object.keys(zip.files).filter(x=>/^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(x)).map(x=>zip.file(x).async('string')));
 assert.equal(notes.reduce((n,t)=>n+[...t.matchAll(/&quot;건수&quot;:(\d+)/g)].reduce((a,m)=>a+Number(m[1]),0),0),823);assert.equal(notes.reduce((n,t)=>n+[...t.matchAll(/&quot;후미추돌표시건수&quot;:(\d+)/g)].reduce((a,m)=>a+Number(m[1]),0),0),203);
});

test('heatmap exclusions match an independent raw-field cross-tab without double subtraction',()=>{
 const exclusions={heatmapExcludeX:['Parked'],heatmapExcludeY:['Other, see Narrative','Unknown',''],heatmapExcludeCells:[JSON.stringify(['Stopped','Proceeding Straight']),JSON.stringify(['Parked','Unknown'])]};
 const normal=s=>['Passing','Changing Lanes'].includes(s)?'PassingOrChangingLanes':String(s||'').trim();
 for(const f of [{from:'2026-01',to:'2026-09'},{basis:'confirmed',from:'2026-01',to:'2026-09'},{company:'Waymo LLC',roadway:['Street','Intersection']},{from:'2040-01'}]){
  const rr=analysisRows(model,f).filter(r=>CAR.has(r.counterpart)),s=structuredSummary(rr),h=movementHeatmap(s,exclusions);
  const expected=rr.filter(r=>{const x=normal(r.raw['SV Pre-Crash Movement']),y=normal(r.raw['CP Pre-Crash Movement']);return !exclusions.heatmapExcludeX.includes(x)&&!exclusions.heatmapExcludeY.includes(y)&&!exclusions.heatmapExcludeCells.includes(JSON.stringify([x,y]));});
  assert.equal(h.total,rr.length);assert.equal(h.visibleTotal,expected.length);assert.equal(h.excludedTotal,rr.length-expected.length);
  assert.deepEqual(h.cells.flatMap(c=>c.ids).sort(),expected.map(r=>r.id).sort());
  assert.equal(h.xAxis.reduce((n,a)=>n+a.total,0),expected.length);assert.equal(h.yAxis.reduce((n,a)=>n+a.total,0),expected.length);
  assert.ok(h.cells.every(c=>c.count===c.ids.length));assert.ok(structuredAudit(rr,exclusions).every(c=>c.ok));
 }
});

test('heatmap visibility does not alter report inclusion, other figures or Other grouping',()=>{
 const base={from:'2026-01',to:'2026-09'},ss=structuredSummary(analysisRows(model,base)),f={...base,collisionOtherKeys:ss.situations.slice(0,2).map(s=>s.key)},beforeFigures=figureCatalog(model,f);
 const selectedFilter={...f,heatmapExcludeX:['Stopped'],heatmapExcludeY:['Proceeding Straight']},afterFigures=figureCatalog(model,selectedFilter);
 assert.deepEqual(analysisRows(model,f).map(r=>r.id),analysisRows(model,selectedFilter).map(r=>r.id));
 assert.deepEqual(afterFigures.filter(f=>f.kind!=='heatmap'),beforeFigures.filter(f=>f.kind!=='heatmap'));
 assert.equal(afterFigures.find(f=>f.kind==='heatmap').denominator,823);assert.equal(JSON.stringify(pkg),before);
});

test('heatmap exclusion settings are sanitized, stable across new categories and fully restorable',()=>{
 assert.deepEqual(heatmapSelection({heatmapExcludeX:['Stopped','Stopped',null,4],heatmapExcludeY:'Unknown',heatmapExcludeCells:[false,'x','x']}),{heatmapExcludeX:['Stopped'],heatmapExcludeY:[],heatmapExcludeCells:['x'],heatmapMergeTurns:true,heatmapPercentBasis:'all'});
 const s=structuredSummary(rows),h=movementHeatmap(s,{heatmapExcludeX:['no-longer-present'],heatmapExcludeCells:['stale']});assert.equal(h.visibleTotal,s.total);
 const excluded=movementHeatmap(s,{heatmapExcludeX:['Stopped']});assert.ok(excluded.visibleTotal<s.total);assert.equal(movementHeatmap(s,heatmapSelection()).visibleTotal,s.total);
 const newer=structuredSummary([...rows,{...record(['Rear'],['Front'],'New Movement','Backing'),id:'new-movement'}]);
 assert.ok(movementHeatmap(newer,{heatmapExcludeX:['Stopped']}).cells.some(c=>c.ids.includes('new-movement')));
});

test('heatmap choices persist safely and corrupt or denied storage falls back to all displayed',()=>{
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},selection={heatmapExcludeX:[''],heatmapExcludeY:['Unknown'],heatmapExcludeCells:['["Stopped","Backing"]']};
 assert.equal(saveHeatmapSelection(storage,selection),true);assert.ok(values.has(HEATMAP_STORAGE));assert.deepEqual(readHeatmapSelection(storage),heatmapSelection(selection));
 values.set(HEATMAP_STORAGE,'malformed');assert.deepEqual(readHeatmapSelection(storage),heatmapSelection());
 const blocked={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};assert.equal(saveHeatmapSelection(blocked,selection),false);assert.deepEqual(readHeatmapSelection(blocked),heatmapSelection());
});

test('hidden cells are visibly distinct from zero and picker explains the two entry movements',()=>{
 const key=JSON.stringify(['Stopped','Proceeding Straight']),h=movementHeatmap(structuredSummary(rows),{heatmapExcludeCells:[key],heatmapExcludeX:['Parked']});
 const html=heatmapTable(h,{interactive:true,totals:true}),picker=heatmapOptions(h,true);
 assert.match(html,/data-heat-restore=/);assert.match(html,/제외됨/);assert.match(html,/클릭해 복원/);assert.match(html,/ADS 표시 합계/);
 assert.equal((html.match(/data-heat-cell=/g)||[]).length,h.cells.length);
 assert.match(picker,/합류\(다른 도로에서\)/);assert.match(picker,/도로 진입\(주차장 등에서\)/);assert.match(picker,/히트맵 선택 적용/);assert.match(picker,/히트맵 전체 복원/);
 assert.match(picker,/<input [^>]+value="Parked" >/);assert.match(picker,/<input [^>]+value="Stopped" checked>/);
});

test('CSV and split heatmap pages preserve visible cell IDs, full denominator and exclusion metadata',()=>{
 const f={from:'2026-01',to:'2026-09',heatmapExcludeX:['Parked'],heatmapExcludeY:['Unknown'],heatmapExcludeCells:[JSON.stringify(['Stopped','Proceeding Straight'])]},figure=figureCatalog(model,f).find(x=>x.kind==='heatmap'),pages=paginateCollisionFigure(figure);
 const csv=parseCSV(csvExport(figureDataRows(figure))).rows;
 assert.equal(csv.reduce((n,c)=>n+Number(c.건수),0),figure.visibleTotal);assert.ok(csv.every(c=>Number(c.분모)===823&&Number(c.히트맵제외건수)===823-figure.visibleTotal));
 assert.ok(csv.every(c=>!Object.values(c).includes('undefined')));assert.ok(csv.every(c=>c.ADS움직임코드!=='Parked'&&c.상대움직임코드!=='Unknown'));
 assert.equal(pages.flatMap(p=>p.cells).reduce((n,c)=>n+c.count,0),figure.visibleTotal);assert.ok(pages.every(p=>p.denominator===823&&p.maxCount===figure.maxCount&&p.note.includes('제외')));
 assert.deepEqual([...new Set(csv.flatMap(c=>c.보고번호.split(';').filter(Boolean)))].sort(),figure.cells.flatMap(c=>c.ids).sort());
});

test('empty axis selections export an explicit empty view instead of restoring excluded records',async()=>{
 const base={from:'2026-01',to:'2026-09'},s=structuredSummary(analysisRows(model,base)),h=movementHeatmap(s),f={...base,heatmapExcludeX:h.allXAxis.map(a=>a.key)},figure=figureCatalog(model,f).find(x=>x.kind==='heatmap');
 assert.equal(figure.visibleTotal,0);assert.equal(figure.excludedTotal,823);assert.equal(figure.total,823);assert.equal(figure.cells.length,0);assert.equal(figure.xAxis.length,0);
 assert.match(heatmapTable(figure),/표시할 움직임 항목이 없습니다/);assert.ok(!figure.insight.includes('최다 조합'));
 const data=figureDataRows(figure);assert.equal(data.length,1);assert.equal(data[0].항목,'표시 항목 없음');assert.equal(data[0].보고번호,'');assert.equal(data[0].히트맵제외건수,823);
 const pptx=buildPptx(PptxGenJS,model,f,{scope:'figures',figureId:figure.id}),zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array',compression:true}));
 assert.match(await zip.file('ppt/slides/slide1.xml').async('string'),/표시할 움직임 항목이 없습니다/);
});

test('editable filtered PPTX excludes the selected combination from every notes data total',async()=>{
 const f={from:'2026-01',to:'2026-09',heatmapExcludeCells:[JSON.stringify(['Stopped','Proceeding Straight'])]},figure=figureCatalog(model,f).find(x=>x.kind==='heatmap');assert.equal(figure.visibleTotal,666);assert.equal(figure.excludedTotal,157);
 const pptx=buildPptx(PptxGenJS,model,f,{scope:'figures',figureId:figure.id}),zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array',compression:true}));
 const notes=await Promise.all(Object.keys(zip.files).filter(x=>/^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(x)).map(x=>zip.file(x).async('string')));
 assert.equal(notes.reduce((n,t)=>n+[...t.matchAll(/&quot;건수&quot;:(\d+)/g)].reduce((a,m)=>a+Number(m[1]),0),0),666);
 const slides=await Promise.all(Object.keys(zip.files).filter(x=>/^ppt\/slides\/slide\d+\.xml$/.test(x)).map(x=>zip.file(x).async('string')));
 assert.ok(slides.some(t=>t.includes('제외')));assert.ok(slides.every(t=>t.includes('823건')));
});

test('optional left/right turn display matches independent raw counts and keeps U-turn separate',()=>{
 const normal=s=>['Making Left Turn','Making Right Turn'].includes(s)?HEATMAP_TURN_KEY:['Passing','Changing Lanes'].includes(s)?'PassingOrChangingLanes':s||'';
 for(const f of [{},{from:'2026-01',to:'2026-09'},{basis:'confirmed',from:'2026-01',to:'2026-09'},{company:'Waymo',roadway:['Intersection']}]){
  const rs=analysisRows(model,f),carRows=rs.filter(r=>CAR.has(r.counterpart)),summary=structuredSummary(rs),h=movementHeatmap(summary,{...f,heatmapMergeTurns:true}),raw=movementHeatmap(summary,{heatmapMergeTurns:false}),expected=new Map();
  for(const r of carRows){const key=JSON.stringify([normal(r.raw['SV Pre-Crash Movement']),normal(r.raw['CP Pre-Crash Movement'])]);if(!expected.has(key))expected.set(key,[]);expected.get(key).push(r.id);}
  for(const c of h.cells)assert.deepEqual([...c.ids].sort(),[...(expected.get(c.key)||[])].sort());
  assert.equal(h.cells.reduce((n,c)=>n+c.count,0),carRows.length);assert.equal(h.visibleTotal,raw.visibleTotal);assert.equal(h.rearEndTotal,raw.rearEndTotal);assert.equal(new Set(h.cells.flatMap(c=>c.ids)).size,carRows.length);
  for(const axis of ['xAxis','yAxis']){assert.equal(h[axis].find(a=>a.key==='Making U-Turn')?.total,raw[axis].find(a=>a.key==='Making U-Turn')?.total);assert.ok(h[axis].every(a=>!['Making Left Turn','Making Right Turn'].includes(a.key)));}
  assert.ok(structuredAudit(rs,{...f,heatmapMergeTurns:true}).every(c=>c.ok));
 }
 assert.equal(JSON.stringify(pkg),before);
});

test('merging turns preserves partial axis and cell exclusions across both display modes',()=>{
 const cases=[['Making Left Turn','Proceeding Straight'],['Making Right Turn','Proceeding Straight'],['Making Left Turn','Making Right Turn'],['Making Right Turn','Making Left Turn'],['Making U-Turn','Proceeding Straight']].map(([s,c],i)=>({...record(['Right'],['Front'],s,c),id:`turn-${i}`})),summary=structuredSummary(cases);
 const selection={heatmapExcludeX:['Making Left Turn'],heatmapExcludeCells:[JSON.stringify(['Making Right Turn','Making Left Turn'])]},split=movementHeatmap(summary,{...selection,heatmapMergeTurns:false}),h=movementHeatmap(summary,{...selection,heatmapMergeTurns:true});
 assert.equal(h.visibleTotal,2);assert.equal(h.excludedTotal,3);assert.deepEqual(h.cells.flatMap(c=>c.ids).sort(),split.cells.flatMap(c=>c.ids).sort());
 const turn=h.cells.find(c=>c.xKey===HEATMAP_TURN_KEY&&c.yKey==='Proceeding Straight');assert.deepEqual(turn.ids,['turn-1']);assert.deepEqual(turn.xSources,['Making Right Turn']);
 const keys=heatmapCellKeys(turn.key);assert.deepEqual(keys,[JSON.stringify(['Making Left Turn','Proceeding Straight']),JSON.stringify(['Making Right Turn','Proceeding Straight'])]);
 const hidden=movementHeatmap(summary,{...selection,heatmapMergeTurns:true,heatmapExcludeCells:[...selection.heatmapExcludeCells,...keys]});assert.equal(hidden.visibleTotal,1);assert.equal(hidden.cells.find(c=>c.key===turn.key),undefined);assert.match(heatmapTable(hidden,{interactive:true}),/다시 표시: ADS 회전/);
 const restored=movementHeatmap(summary,{...hidden.selection,heatmapExcludeCells:hidden.selection.heatmapExcludeCells.filter(k=>!keys.includes(k))});assert.equal(restored.visibleTotal,2);
 assert.equal(heatmapCellKeys(JSON.stringify([HEATMAP_TURN_KEY,HEATMAP_TURN_KEY])).length,4);assert.deepEqual(heatmapCellKeys('invalid'),[]);
});

test('turn display defaults to combined and retains an explicit split preference',()=>{
 assert.equal(heatmapSelection({}).heatmapMergeTurns,true);assert.equal(heatmapSelection({heatmapMergeTurns:false}).heatmapMergeTurns,false);
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};saveHeatmapSelection(storage,{heatmapMergeTurns:true,heatmapExcludeX:['Making Left Turn']});assert.equal(readHeatmapSelection(storage).heatmapMergeTurns,true);assert.deepEqual(readHeatmapSelection(storage).heatmapExcludeX,['Making Left Turn']);
 const h=movementHeatmap(structuredSummary(rows),{heatmapMergeTurns:true}),html=heatmapOptions(h,true);assert.match(html,/name="heatmapMergeTurns" checked/);assert.match(html,/유턴은 별도 표시/);assert.match(html,/주차\(Parked\)/);assert.match(html,/정지\(Stopped\)/);assert.match(html,/Roadway Type/);
});

test('merged heatmap CSV and editable PPTX retain direction sources, IDs and total denominator',async()=>{
 const f={from:'2026-01',to:'2026-09',heatmapMergeTurns:true},figure=figureCatalog(model,f).find(x=>x.kind==='heatmap'),csv=parseCSV(csvExport(figureDataRows(figure))).rows;
 assert.equal(csv.reduce((n,c)=>n+Number(c.건수),0),823);assert.ok(csv.every(c=>Number(c.분모)===823));assert.match(figure.note,/회전은 좌·우회전 합계/);
 const sourceById=new Map(analysisRows(model,f).map(r=>[r.id,r]));
 for(const c of csv.filter(c=>Number(c.건수))){const rs=c.보고번호.split(';').map(id=>sourceById.get(id));assert.deepEqual(c.ADS움직임원값.split(';').sort(),[...new Set(rs.map(r=>r.raw['SV Pre-Crash Movement']||''))].sort());assert.deepEqual(c.상대움직임원값.split(';').sort(),[...new Set(rs.map(r=>r.raw['CP Pre-Crash Movement']||''))].sort());}
 const pages=paginateCollisionFigure(figure);assert.equal(pages.flatMap(p=>p.cells).reduce((n,c)=>n+c.count,0),823);
 const pptx=buildPptx(PptxGenJS,model,f,{scope:'figures',figureId:figure.id}),zip=await JSZip.loadAsync(await pptx.write({outputType:'uint8array',compression:true})),notes=await Promise.all(Object.keys(zip.files).filter(x=>/^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(x)).map(x=>zip.file(x).async('string')));
 assert.equal(notes.reduce((n,t)=>n+[...t.matchAll(/&quot;건수&quot;:(\d+)/g)].reduce((a,m)=>a+Number(m[1]),0),0),823);assert.ok(notes.every(t=>t.includes('좌·우회전 합계')));
 assert.ok(notes.some(t=>t.includes('Making Left Turn')));assert.ok(notes.some(t=>t.includes('Making Right Turn')));
});
