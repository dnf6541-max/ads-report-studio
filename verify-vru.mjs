// Run separately from the monthly update. Validate reviewed source revisions without
// forcing new or changed reports to match historical counts.
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import encoded from './data-base64.mjs';
import {buildModel,aggregate,analysisRows} from './analysis.mjs';
import {reviewedList,vruDecision,vruLabel,vruCSV} from './vru.mjs';
import {figureCatalog} from './supplement.mjs';
import {decisions} from './vru-evidence.mjs';
const model=await buildModel(JSON.parse(gunzipSync(Buffer.from(encoded,'base64'))));
const base=analysisRows(model,{basis:'basic'}), reviewed=reviewedList(base);
const sum=arr=>arr.reduce((a,b)=>a+b,0);
for(const {r,status,key} of reviewed){
 const changed={...r,narrative:r.narrative+' New evidence.'};
 assert.equal(vruDecision(changed).key,null);
 assert.equal(vruDecision({...r,version:'changed'}).status,'미대조');
 if(status!=='미대조')assert.equal(!!key,decisions.get(r.id)[1]!=='X');
}
assert.equal(vruCSV(base).length,reviewed.length);
for(const f of [{basis:'basic'},{basis:'confirmed'},{basis:'reported'},{basis:'basic',from:'2026-08',to:'2026-08'},{basis:'basic',company:'Zoox, Inc.'}]){
 const all=analysisRows(model,f),a=aggregate(all),figs=figureCatalog(model,f);
 const get=id=>figs.find(x=>x.id===id);
 const counts=get('vru-types').items;
 assert.equal(sum(counts.map(x=>x.count)),a.vru.length);
 assert.equal(sum(get('vru-movement').rows.flatMap(x=>x.slice(1))),a.vru.length);
 assert.equal(sum(get('vru-high-severity').rows.map(x=>x[1])),a.vru.length);
 assert.equal(sum(a.counterparts.map(x=>x.count)),all.length);
 for(const row of get('vru-high-severity').rows)assert.equal(a.vru.filter(r=>vruLabel(r)===row[0]).length,row[1]);
 console.log(JSON.stringify({f,all:all.length,car:a.cars.length,vru:a.vru.length,counts:counts.map(x=>x.count)}));
}
if(reviewed.length===57&&reviewed.every(x=>x.status!=='미대조')&&decisions.size===57){
 assert.deepEqual(reviewed.filter(x=>!x.key).map(x=>x.r.id).sort(),['30270-16702','30270-4768','30610-8290','30610-15822'].sort());
 assert.equal(reviewed.filter(x=>x.key&&x.r.counterpart==='Motorcycle').length,39);
 assert.equal(reviewed.filter(x=>x.key&&x.r.counterpart==='Non-Motorist: Other').length,14);
 assert.equal(reviewed.find(x=>x.r.id==='30270-6981').status,'포함(비접촉)');
 assert.equal(reviewed.filter(x=>x.key==='Non-Motorist: Cyclist').length,2);
}
