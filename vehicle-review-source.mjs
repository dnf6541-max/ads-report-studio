// The review has a specific source revision, independent of newly downloaded
// reports, pending approvals and locally uploaded data in the main report.
import {analysisRows,buildModel,sha256} from './analysis.mjs?v=20261221.1';
import {reviews} from './vehicle-review-data.mjs?v=20261215.1';
import {sourceFingerprint} from './case-analysis.mjs?v=20261218.2';

export const SOURCE_DATE='2026-12-15';
const expected='18612236de5e6d332a5b3da91d0eea3da39b590a936eadd52063d22aeb836f64';
async function openSource(){
 const {default:encoded}=await import('./vehicle-review-source-data.mjs?v=20261218.1');
 const packed=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
 const plain=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
 if(await sha256(plain)!==expected)throw Error('SGO 검토 자료 무결성 확인 실패');
 const {fields,headers,rows}=JSON.parse(plain);
 const index=new Map(reviews.map(([id,sha,signature])=>[id,{sha,signature}]));
 const source={name:'ADS_current.csv',era:'current',snapshot:SOURCE_DATE,headers,rows:[]};
 const signed=[];
 for(const [decision,...values] of rows){
  const raw=Object.fromEntries(fields.map((field,i)=>[field,values[i]])),id=raw['Report ID'];
  const {sha}=index.get(id);
  source.rows.push(raw);
  signed.push({id,members:[id],decision,fingerprints:{[id]:sha},narrativeVersion:raw['Report Version'],narrativeFingerprint:sha});
 }
 // Reuse the normal source-hash checks. Never attach a decision to the latest
 // report by ID alone, even if the only apparent edit is an incident ID.
 const model=await buildModel({sources:[source],reviews:signed});
 if(model.pending.length||model.ads.length!==index.size||new Set(model.ads.map(r=>r.id)).size!==index.size||
    model.ads.some(r=>sourceFingerprint(r)!==index.get(r.id)?.signature))throw Error('SGO 검토 보고와 원본 버전 불일치');
 return {basic:model.ads,ads:model.ads,impact:model.impact};
}
const source=await openSource().catch(error=>{console.error(error);return null;});
export const sourceReady=!!source;
export const reviewRows=(filter={})=>source?analysisRows(source,filter):[];
