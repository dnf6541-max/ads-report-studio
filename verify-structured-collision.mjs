import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import zlib from 'node:zlib';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import encoded from './data-base64.mjs';
import {buildModel,analysisRows,CAR,csvExport,parseCSV} from './analysis.mjs';
import {collisionBasis,structuredCollision,structuredSummary,structuredDataRow,compactStructuredItems,censusComparison,previousCensus,structuredAudit,structuredAnnual} from './structured-collision.mjs';
import {figureCatalog,figureDataRows} from './supplement.mjs';
import {insightSummary} from './extended.mjs';
import {buildPptx} from './export-pptx.mjs';
const pkg=JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64'))),before=JSON.stringify(pkg),model=await buildModel(pkg);
const filter={basis:'reported',from:'2026-01',to:'2026-08'},rows=analysisRows(model,filter),cars=rows.filter(r=>CAR.has(r.counterpart));
const record=(sv,cp,sm='Stopped',cm='Proceeding Straight')=>({id:'example',counterpart:'Passenger Car',raw:{...Object.fromEntries(sv.map(a=>[`SV Contact Area - ${a}`,'Y'])),...Object.fromEntries(cp.map(a=>[`CP Contact Area - ${a}`,'Y'])),'SV Pre-Crash Movement':sm,'CP Pre-Crash Movement':cm}});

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
 assert.match(slide,/접촉부위/);assert.match(notes,/접촉부위·움직임 우선/);if(options.figureId==='collision-annual'){assert.match(slide,/814/);assert.match(notes,/340/);}else if(options.figureId==='collision-movements'){assert.match(slide,/814/);assert.match(notes,/136/);assert.match(notes,/68/);}else{assert.match(notes,/783/);assert.match(notes,/746/);}assert.ok(!slide.includes('미확정·미검토'));assert.ok(!slide.includes('<p:pic>'));
 }
});
