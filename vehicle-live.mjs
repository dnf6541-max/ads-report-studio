// Latest raw report mode. Reuse a saved classification only for its source revision.
import packed from './vehicle-live-data.mjs?v=20261222.3';
import {sourceFingerprint} from './case-analysis.mjs?v=20261218.2';
const saved=await (async()=>{
 try{
  const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
  const data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  return new Map(data.map(([id,signature,key,status,reason,group])=>[id,{signature,key,status,reason,group}]));
 }catch(error){console.warn('분류표를 열지 못해 규칙 추정으로 표시합니다.',error);return new Map()}
})();
const hints={"roll":["rolled back","rolling back","roll back","rolled down","drifted backward","before reversing","prior to reversing"],"door":["opened the door","opened a door","door opened","open door","door was open","opening the door","no direct contact","did not make contact","detached tire","loading ramp","liftgate"],"rear":["rear-ended","rear ended","struck from behind","hit from behind","rear-end collision"],"pass":["pass the","passed the","passing the","overtak","adjacent lane","changing lanes","changed lanes","merging","alongside","same direction","parallel to"],"back":["revers","backing","backed","back up","backs up"],"behind":["from behind","directly behind","stopped behind","following the"],"approach":["opposite direction","opposing direction","oncoming","from the front","head-on","head on","wrong way"],"enter":["driveway","perpendicular","cross traffic","t-boned","cross street","parking space","parking spot","parking stall","parking lot exit","exiting a parking lot","from a parking lot","out of a parking lot","from an alley","from a side street","crossed the path","across the path","ran a red light","ran the red light","ran a stop sign"]};
export function predict(raw,narrative){
 const s=String(narrative||'').toLowerCase(),has=k=>hints[k].some(t=>s.includes(t));
 const moves=['SV','CP'].map(p=>String(raw[p+' Pre-Crash Movement']||'').trim());
 const movement=(...values)=>moves.some(v=>values.includes(v));
 const flag=(p,loc)=>raw[p+' Contact Area - '+loc]?.trim()==='Y';
 const face=(p,loc)=>[' Left','',' Right'].some(side=>flag(p,loc+side));
 const sf=face('SV','Front'),sr=face('SV','Rear'),cf=face('CP','Front'),cr=face('CP','Rear');
 const rr=sr&&cr&&!sf&&!cf&&!['SV','CP'].some(p=>flag(p,'Left')||flag(p,'Right'));
 const same=movement('Passing','Merging','Changing Lanes')||has('pass');
 const against=movement('Crossing into Opposing Lane','Traveling Wrong Way')||has('approach');
 const cross=has('enter')||movement('Entering Traffic')&&!same;
 if(has('roll'))return ['X','차량 밀림 또는 후진 시작 전 접촉'];
 if(movement('Backing')){
  if(!rr&&cross&&!s.includes('parallel park'))return ['A','후진 출차 중 진로 교차 추정'];
  if(!has('back')||!s.trim())return ['X','후진 신고가 있으나 경위에서 시점 확인 필요'];
  return ['K','후진 신고와 후진 동작이 함께 확인됨'];
 }
 if(has('door'))return ['X','문, 부속물 또는 직접 접촉 여부 확인 필요'];
 if(rr)return ['B','두 차량의 뒤쪽만 접촉'];
 if(has('rear'))return ['R','뒤차의 추돌이 경위에 기재됨'];
 if(same&&has('behind'))return ['S','뒤에서 추월하거나 인접 차로로 이동'];
 if(against&&sf&&cf&&!same)return ['H','맞은편 접근과 양쪽 전면 접촉'];
 if(cross||against&&movement('Making Left Turn')&&!same)return ['A','진출입 또는 교차 경로 추정'];
 if(against)return ['O','반대 방향 접근 또는 교행'];
 if(same)return ['S','차로 변경, 합류 또는 같은 방향 통과'];
 if((sr&&cf||sf&&cr)&&(has('behind')||moves.every(v=>['Proceeding Straight','Stopped','Parked'].includes(v))&&moves.includes('Proceeding Straight')))return ['R','앞뒤 차량의 전후면 접촉'];
 return ['X','진행 방향 또는 충돌 순서 추가 확인 필요'];
}
export function currentDecision(r,backing){
 const rec=saved.get(r.id);
 const valid=rec&&rec.signature===sourceFingerprint(r);
 const [key,reason]=valid?[rec.key,rec.reason]:predict(r.raw,r.narrative);
 const status=valid?rec.status:'신규 추정',group=valid?rec.group:'추가 자료';
 const caution=!valid?'신규 또는 변경 신고의 규칙 추정입니다. 원문을 확인하세요.':status==='우선 검토'?'진행 방향, 충돌 시점 또는 접촉 부위 확인 필요':'';
 return {key,seven:key,initial:backing?'K':key,reason,sub:key==='X'?reason.split(' (')[0]:status,status,group,caution,
   change:'',previous:null,six:'',five:'',auto:!valid};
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
