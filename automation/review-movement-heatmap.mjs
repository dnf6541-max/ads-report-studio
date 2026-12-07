import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import zlib from 'node:zlib';
import encoded from '../data-base64.mjs';
import {buildModel,analysisRows,CAR} from '../analysis.mjs';
import {structuredSummary,movementHeatmap,structuredAudit,REAR_END_NOTE,HEATMAP_NOTE,SITUATION_RULE_VERSION} from '../structured-collision.mjs';

const model=await buildModel(JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64'))));
const merge=v=>['Passing','Changing Lanes'].includes(v)?'PassingOrChangingLanes':String(v||'').trim();
const scopes=[];
for(const filter of [{basis:'reported'},{basis:'reported',from:'2026-01',to:'2026-09'},{basis:'confirmed',from:'2026-01',to:'2026-09'}]){
 const reports=analysisRows(model,filter),cars=reports.filter(r=>CAR.has(r.counterpart)),s=structuredSummary(reports),h=movementHeatmap(s,{heatmapMergeTurns:false}),independent=new Map();
 for(const r of cars){const key=JSON.stringify([merge(r.raw['SV Pre-Crash Movement']),merge(r.raw['CP Pre-Crash Movement'])]);if(!independent.has(key))independent.set(key,[]);independent.get(key).push(r.id);}
 for(const c of h.cells)assert.deepEqual([...c.ids].sort(),[...(independent.get(c.key)||[])].sort());
 assert.equal(h.cells.reduce((n,c)=>n+c.count,0),cars.length);
 const rearEnd=cars.filter(r=>{
  const marks=p=>Object.keys(r.raw).filter(k=>k.startsWith(p+' Contact Area - ')&&String(r.raw[k]).trim().toUpperCase()==='Y').map(k=>k.slice((p+' Contact Area - ').length));
  const sv=marks('SV'),cp=marks('CP');
  return ['Stopped','Proceeding Straight'].includes(r.raw['SV Pre-Crash Movement'])&&r.raw['CP Pre-Crash Movement']==='Proceeding Straight'&&sv.length>0&&cp.length>0&&sv.every(a=>['Rear Left','Rear','Rear Right'].includes(a))&&cp.every(a=>['Front Left','Front','Front Right'].includes(a));
 });
 assert.equal(h.rearEndTotal,rearEnd.length);
 const classifiedIds=s.situations.filter(x=>x.title.includes('후미추돌')).flatMap(x=>x.ids).sort();assert.deepEqual(classifiedIds,rearEnd.map(r=>r.id).sort());
 scopes.push({filter,reports:reports.length,cars:cars.length,independentlyMatchedReports:cars.length,xAxis:h.xAxis,yAxis:h.yAxis,cellCount:h.cells.length,nonzeroCells:h.cells.filter(c=>c.count),rearEndCount:rearEnd.length,rearEndIds:classifiedIds,checks:structuredAudit(reports)});
}
const result={date:'2026-12-07',ruleVersion:SITUATION_RULE_VERSION,source:'Existing reviewed report snapshot. Raw source files, decisions, approvals and API runs unchanged.',rearEndRule:REAR_END_NOTE,heatmapRule:HEATMAP_NOTE,method:'All cell counts and report IDs compared with a separate raw-field grouping; all rear-end labels compared with raw contact checkboxes and movements. No Narrative inference.',scopes};
await fs.writeFile(new URL('./reviews/2026-12-07-structured-collision/movement-heatmap-audit.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
console.log(scopes.map(x=>({filter:x.filter,reports:x.reports,cars:x.cars,matched:x.independentlyMatchedReports,axes:[x.xAxis.length,x.yAxis.length],rearEnd:x.rearEndCount,checks:x.checks.every(c=>c.ok)})));
