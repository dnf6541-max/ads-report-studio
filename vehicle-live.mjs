import {analyze,names} from './auto8-rules.mjs?v=20261222.8';
// Latest raw report mode. Reuse a saved classification only for its source revision.
import packed from './vehicle-live-data.mjs?v=20261222.8';
import {sourceFingerprint} from './case-analysis.mjs?v=20261218.2';
const saved=await (async()=>{
 try{
  const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
  const data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  return new Map(data.map(([id,signature,key,reason,group,prior])=>[id,{signature,key,reason,group,prior}]));
 }catch(error){console.warn('분류표를 열지 못해 자동 분류로 표시합니다.',error);return new Map()}
})();

export function predict(raw,narrative){const t=analyze(raw,narrative);return [t.key,t.reason]}
export function currentDecision(r,backing){
 const rec=saved.get(r.id),valid=!!rec&&rec.signature===sourceFingerprint(r);
 const rule=analyze(r.raw,r.narrative);
 const fixed=valid&&!!rec.key;
 const key=fixed?rec.key:rule.key,reason=fixed?rec.reason:rule.reason;
 const status=fixed?'개별 판정 적용':'자동 규칙 '+rule.rule;
 return {key,seven:key,initial:backing?'K':key,reason,sub:key==='X'?reason.split(' (')[0]:status,status,group:valid?rec.group:'추가 자료',caution:'',
   auto:!valid,fixed,algorithm:rule,priorName:valid?rec.prior:'',reclassified:valid&&rec.prior!==names[key],
   change:'',previous:null,six:'',five:''};
}
import savedDates from './submission-months.mjs?v=20261221.5';
import {sha256,canonical} from './analysis.mjs?v=20261222.2';
// Additive imports never mutate either source or silently override same-version conflicts.
export async function mergeReports(base,addition){
 if(!base||base.era!==addition.era)throw Error('같은 양식의 기준 파일이 없습니다.');
 if(base.sha256===addition.sha256)return base;
 const rows=[...base.rows],dates=[...(base.submissionDates??savedDates[base.sha256]??base.rows.map(()=>''))];
 const id=r=>r['Report ID'].trim()+'|'+Number(r['Report Version']);
 const seen=new Map(rows.filter(r=>r['Report ID']?.trim()).map(r=>[id(r),r]));
 for(const [i,r]of addition.rows.entries()){
  if(r['Report Type']==='No New or Updated Incident Reports')continue;
  if(!r['Report ID']?.trim()||!/^\d+$/.test(r['Report Version']?.trim()||''))throw Error('보고번호와 보고 버전을 확인하세요.');
  const k=id(r),old=seen.get(k);
  if(old){
   if(canonical(old)!==canonical(r)){
    // Agency-wide ID relabels are reconciled by buildModel on full file replacement.
    throw Error(k+'의 같은 버전에 상이한 값이 있습니다. 최신 전체 CSV는 자료 관리에서 교체해 주세요.');
   }
   continue;
  }
  seen.set(k,r);rows.push(r);dates.push(addition.submissionDates?.[i]||'');
 }
 if(rows.length===base.rows.length)return base;
 return {...base,headers:[...new Set([...base.headers,...addition.headers])],rows,rowCount:rows.length,submissionDates:dates,
  name:base.era==='current'?'ADS_current + CSV':'ADS_archive + CSV',snapshot:'사용자 통합',sha256:await sha256(JSON.stringify([rows,dates]))};
}
