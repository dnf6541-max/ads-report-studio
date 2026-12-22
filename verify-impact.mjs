import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import encoded from './data-base64.mjs';
import {buildModel} from './analysis.mjs';
import {classify,impactAudit,summarize,rate} from './impact.mjs';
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
 assert.deepEqual(stats.sum.m,[1857,487,13,2,1070]);
 assert.deepEqual(stats.sum.r,[577,2743,91,18]);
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
 click({ipMode:'2'});click({ip:'table'});assert.equal(sum(output.map(x=>x.전체건수)),3429);
 click({ipMode:'1'});select('group',3);assert.match(root.innerHTML,/조건에 맞는 보고가 없습니다/);
 select('group',0);select('engaged',1);click({ip:'evidence'});assert.equal(output.length,rows.filter(r=>r.decision==='include').length);
}
console.log(JSON.stringify({control,rows:stats.sum,period:period.length,light:light.length}));
