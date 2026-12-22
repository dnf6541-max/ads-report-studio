import {sourceFingerprint} from './case-analysis.mjs?v=20261218.3';
import {decisions} from './vru-evidence.mjs?v=20261222.9';

const P='Non-Motorist: Pedestrian', C='Non-Motorist: Cyclist', M='Motorcycle',
      S='Non-Motorist: Scooter - Skateboard', O='Non-Motorist: Other';
export const VRU = new Map([[P,'보행자'],[C,'자전거'],[M,'이륜차'],[S,'스쿠터·스케이트보드']]);
const type={P,C,M,S,N:M};
export const reviewedSource=r=>r.counterpart===M||r.counterpart===O;

// Always keep the submitted Crash With value intact for raw counts and downloads.
// A new version or different narrative cannot inherit a decision just by matching its ID.
export function vruDecision(r){
  if(!reviewedSource(r)){
    if(!VRU.has(r.counterpart))return null;
    return {key:r.counterpart,status:'포함',reason:'SGO에서 해당 이용자 유형으로 직접 신고',basis:'신고 항목'};
  }
  const entry=decisions.get(r.id);
  if(!entry||entry[0]!==sourceFingerprint(r)||r.raw?.['Crash With']!==r.counterpart)
    return {key:null,status:'미대조',basis:'원문 미대조',reason:'신규 또는 변경된 신고로 현재 원문과 일치하는 개별 판정이 없어 VRU 합계에 포함하지 않습니다.'};
  const [,code,reason]=entry;
  return {key:type[code]||null,status:code==='X'?'제외':code==='N'?'포함(비접촉)':'포함',reason,basis:'사고 경위'};
}
export const vruKey=r=>vruDecision(r)?.key||null;
export const vruLabel=r=>VRU.get(vruKey(r))||'';
export function reviewedList(rows){
  return rows.filter(reviewedSource).map(r=>({r,...vruDecision(r)}))
    .sort((a,b)=>b.r.month.localeCompare(a.r.month)||a.r.id.localeCompare(b.r.id));
}
export function vruCSV(rows){
  return reviewedList(rows).map(({r,key,status,reason})=>{
    const safe=s=>/^[\s]*[=+@-]/.test(s)?"'"+s:s;
    return {'Report ID':safe(r.id),'Report Version':safe(r.version),발생월:safe(r.month),보고회사:safe(r.company),
      'Crash With':r.counterpart,VRU판정:status,이용자유형:VRU.get(key)||'',판정근거:reason,경위버전:safe(r.narrativeVersion),사고경위:safe(r.narrative)};
  });
}
