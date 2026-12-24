import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import encoded from './data-base64.mjs';
import {buildModel} from './analysis.mjs';
import {classify,impactAudit,summarize,rate} from './impact.mjs';
import {areaSummary} from './impact-areas.mjs';
import {impactPanel,bindImpact,impactRecord} from './impact-panel.mjs';
import {saeAnalysis,saePanel,saeAudit,studyPeriod} from './sae-performance.mjs';
const model=await buildModel(JSON.parse(gunzipSync(Buffer.from(encoded,'base64'))));
const rows=model.basic,stats=summarize(rows);
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const period=rows.filter(r=>r.month>=studyPeriod.from&&r.month<=studyPeriod.to);
const light=period.filter(r=>classify(r).light);
for(const rs of [rows,period,light,rows.filter(r=>r.month==='2026-08'),rows.filter(r=>r.company==='Zoox, Inc.'),rows.filter(r=>r.decision==='include'),[]]){
 const a=saeAnalysis(rs);
 assert.ok([...impactAudit(rs),...saeAudit(a)].every(c=>c.ok));
 for(const t of summarize(rs).rows)assert.ok([t.g,t.m,t.r].every(v=>sum(v)===t.n));
 for(const html of [impactPanel(rs),saePanel(a,{basis:'basic'})]){
  assert.ok(html.includes('id="impact"'));
  assert.doesNotMatch(html,/NaN%|Infinity%|>undefined</);
 }
}
assert.equal(rate(0,0),'—');
assert.equal(classify({...rows[0],version:'changed'}).source,'추가·변경 신고 자동분류');
assert.equal(classify({...rows[0],engagement:null}).source,'추가·변경 신고 자동분류');
assert.equal(classify({...rows[0],narrativeVersion:'changed'}).source,'추가·변경 신고 자동분류');
for(const x of stats.all){
 assert.ok(x.typeName&&x.group&&x.movement&&x.contact&&x.movementReason&&x.roleReason,x.r.id);
 assert.ok(impactRecord(x.r).includes('충돌 역할'));
}
// Control totals for the December 2026 workbook. Later source packages still run the consistency tests.
const control=rows.length===3429&&stats.all.every(x=>x.source==='보고 버전 대조');
if(control){
 assert.deepEqual(stats.byType.map(t=>t.n),[978,771,645,419,238,103,36,181,50,6,2]);
 assert.deepEqual(stats.sum.g,[2837,402,0,41,75,16,38,20]);
 assert.deepEqual(stats.sum.m,[1861,497,16,2,1053]);
 assert.deepEqual(stats.sum.r,[576,2745,90,18]);
 assert.deepEqual([period.length,light.length],[1542,1491]);
 const test=classify(rows.find(r=>r.id==='30270-1583'));
 assert.deepEqual([test.movement,test.contact],['감속','충돌']);
 let result,output;
 const root={querySelector:()=>null};
 bindImpact(root,rows,{save:(_,d)=>output=d,open:(_,rs)=>result=rs});
 const click=dataset=>root.onclick({target:{closest:()=>({dataset})}});
 const select=(ipKey,value)=>root.onchange({target:{dataset:{ipKey},value}});
 select('type','1');
 click({ipList:'0|role|1'});assert.equal(result.length,967);
 click({ip:'evidence'});assert.equal(output.length,978);
 click({ip:'clear'});click({ip:'table'});assert.equal(output.at(-1).전체건수,3429);
 const labels=['정지율','감속 확인율','충돌률','피충돌률'];
 assert.deepEqual(Object.keys(output.at(-1)).filter(k=>/[률율]$/.test(k)),labels);
 assert.deepEqual(labels.map(k=>output.at(-1)[k]),['54.3%','14.5%','16.8%','80.1%']);
 const cards=[...root.innerHTML.matchAll(/data-ip-list="-1\|(motion|role)\|(\d)"[^>]*><span>(.*?)<\/span>/g)];
 assert.deepEqual(cards.map(m=>m[3]),labels);
 for(const [i,m] of cards.entries()){
  click({ipList:'-1|'+m[1]+'|'+m[2]});assert.equal(result.length,[1861,497,576,2745][i]);
 }
 click({ip:'amended'});assert.equal(result.length,17);
 for (const [i,v]of ['정지','감속','가속'].entries())assert.equal(result.filter(r=>classify(r).movement===v).length,[4,10,3][i]);
 for(const id of ['30270-11594','30413-7704'])assert.equal(classify(result.find(r=>r.id===id)).contact,'피충돌');
 assert.doesNotMatch(root.innerHTML,/가속률|감속률|정속률/);
 click({ipMode:'2'});click({ip:'table'});assert.equal(sum(output.map(x=>x.전체건수)),3429);
 assert.deepEqual(Object.keys(output[0]).filter(k=>/[률율]$/.test(k)),labels);
 click({ipMode:'1'});click({ip:'table'});assert.equal(output.at(-1)['차대차 건수'],2837);select('group',3);assert.match(root.innerHTML,/조건에 맞는 보고가 없습니다/);
 select('group',0);select('engaged',1);click({ip:'evidence'});assert.equal(output.length,rows.filter(r=>r.decision==='include').length);
}
// Cross-check the diagram and drill-downs against raw subject-vehicle flags.
const vehicleRows=rows.filter(r=>classify(r).g===0);
const rawNames=['Front Right','Right','Rear Right','Front','Rear','Front Left','Left','Rear Left','Top','Bottom','Unknown'];
for(const batch of [rows,vehicleRows,light,period,...stats.byType.map(t=>rows.filter(r=>classify(r).type===t.i)),[]]){
 const a=areaSummary(batch);
 assert.equal(a.n,batch.length);
 let total=0;
 for(const [i,name]of rawNames.entries()){
  const matches=batch.filter(r=>String(r.raw['SV Contact Area - '+name]??'').trim()==='Y');
  assert.equal(a.parts[i].key,name);
  assert.deepEqual(a.parts[i].rows.map(r=>r.id),matches.map(r=>r.id));
  if(i<8)total+=matches.length;
 }
 assert.equal(a.marks,total);
 assert.equal(a.multi.length,batch.filter(r=>rawNames.slice(0,10).filter(key=>(r.raw['SV Contact Area - '+key]||'').trim()==='Y').length>1).length);
}
const fixture=areaSummary([{raw:{'SV Contact Area - Right':' Y ','SV Contact Area - Rear':'Y'}},{raw:{'CP Contact Area - Front':'Y'}},{raw:{'SV Contact Area - Unknown':'Y'}}]);
assert.deepEqual([fixture.marks,fixture.multi.length,fixture.parts[10].rows.length,fixture.parts[11].rows.length],[2,1,1,1]);
if(control){
 const s=areaSummary(vehicleRows);
 assert.deepEqual(s.parts.map(t=>t.rows.length),[304,166,634,294,760,250,281,583,6,9,4,0]);
 assert.equal(s.marks,3272);
 const root={querySelector:()=>null};let csv,detail,slide;
 bindImpact(root,rows,{save:(_,list)=>csv=list,open:(_,list)=>detail=list,saveAreas:async(summary,options)=>{slide={summary,options}}});
 const click=dataset=>root.onclick({target:{closest:()=>({dataset})}});
 const select=(ipKey,value)=>root.onchange({target:{dataset:{ipKey},value}});
 click({ip:'clear'});
 assert.equal((root.innerHTML.match(/<dt>/g)||[]).length,11);
 assert.match(root.innerHTML,/차대차 사고 주요 손상 부위/);
 click({svPart:'4'});assert.equal(detail.length,760);
 click({ip:'areas'});assert.equal(csv.length,12);assert.equal(csv[4].비율,'26.8%');
 await click({ip:'areas-ppt'});assert.equal(slide.summary.n,2837);
 assert.equal(slide.options.label,'차대차');
 assert.deepEqual(slide.summary.parts.map(p=>p.rows.length),csv.map(p=>p.부위별보고건수));
 click({svScope:'all'});click({svPart:'4'});assert.equal(detail.length,785);
 await click({ip:'areas-ppt'});assert.equal(slide.summary.n,3429);
 assert.equal(slide.summary.parts[4].rows.length,785);
 click({svPart:'conflicts'});assert.equal(detail.length,2);
 select('type','1');click({ip:'areas'});assert.equal(csv[0].분모_선택보고건수,978);
 await click({ip:'areas-ppt'});assert.equal(slide.summary.n,978);
 assert.equal(slide.options.type,'동일방향 추돌');
 select('type','0');select('group','2');click({ip:'areas'});assert.equal(csv[0].분모_선택보고건수,402);
 select('group','3');assert.match(root.innerHTML,/선택한 조건에 해당하는 보고가 없습니다/);
 slide=null;await click({ip:'areas-ppt'});assert.equal(slide,null);
 assert.match(root.innerHTML,/data-ip="areas-ppt" [^>]*disabled/);
 click({ip:'clear'});click({ipList:'0||-1'});assert.equal(detail.length,978);
}
console.log(JSON.stringify({control,rows:stats.sum,period:period.length,light:light.length}));
