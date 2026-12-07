import {CAR,MOVEMENT,value,pct,countBy} from './analysis.mjs?v=20261203.02';
import censusReference from './collision-census-reference.mjs?v=20261207.02';

// Reported contact locations and pre-crash states only. Narrative is never an input.
export const STRUCTURED_RULE_VERSION='2026-12-07.1';
export const COLLISION_BASES={structured:'접촉부위·움직임 우선',legacy:'기존 원문 대조 기준'};
export const collisionBasis=f=>f?.collisionBasis==='legacy'?'legacy':'structured';
export const FACE_LABELS={F:'전면',S:'측면',R:'후면'};
export const AREA_LABELS={'Front Left':'좌전부',Front:'전면','Front Right':'우전부',Left:'좌측면',Right:'우측면','Rear Left':'좌후부',Rear:'후면','Rear Right':'우후부',Top:'상부',Bottom:'하부',Unknown:'불명'};
const areaFaces={'Front Left':'F',Front:'F','Front Right':'F',Left:'S',Right:'S','Rear Left':'R',Rear:'R','Rear Right':'R',Top:'V',Bottom:'V'};
export const PAIR_LABELS=Object.fromEntries(['F','S','R'].flatMap(s=>['F','S','R'].map(c=>[`${s}_${c}`,`ADS ${FACE_LABELS[s]}–상대 ${FACE_LABELS[c]}`])));
// Plain display names only: keys, source fields and aggregation rules stay unchanged.
// Every display name is from the ADS vehicle's perspective, never the counterpart's.
export const CONTACT_TITLES={F_F:'전면충돌',F_S:'전면충돌',F_R:'전방추돌',S_F:'측면충돌',S_S:'측면충돌',S_R:'측면충돌',R_F:'후미추돌',R_S:'후면·측면 접촉',R_R:'후면끼리 접촉'};
export const CONTACT_CLASSES={...Object.fromEntries(Object.entries(PAIR_LABELS).map(([key,pair])=>[key,`${CONTACT_TITLES[key]} (${pair})`])),multiple:'복수 방향의 접촉부위',vertical:'상·하부 포함 접촉',insufficient:'한쪽 이상 접촉부위 불명',field_conflict:'부위 체크값 상충·미지원'};
export const STRUCTURED_NOTE='유형명은 ADS 차량 기준이며 괄호에 ADS·상대차 접촉부위를 표시합니다. 양측 사고 전 움직임은 별도 표시. 접촉 순서·충돌 각도·과실을 확정하지 않으며 복수 부위가 다중충돌을 뜻하지 않음. SV/CP Contact Area·Pre-Crash Movement 기준, Narrative는 참고자료.';
const vehicleMovements=new Set(Object.keys(MOVEMENT).filter(k=>!k.startsWith('NM ')&&!['Other, see Narrative','Unknown'].includes(k)));
export function reportedContact(r,who){
 const prefix=`${who} Contact Area - `;
 const areas=Object.keys(r.raw||{}).filter(k=>k.startsWith(prefix)&&value(r.raw,k).toUpperCase()==='Y').map(k=>k.slice(prefix.length));
 const known=areas.filter(a=>areaFaces[a]),faces=[...new Set(known.map(a=>areaFaces[a]))];
 const unknown=areas.includes('Unknown'),unsupported=areas.filter(a=>!areaFaces[a]&&a!=='Unknown');
 const conflict=unsupported.length>0||(unknown&&known.length>0);
 return {areas,faces,unknown,unsupported,conflict,available:known.length>0&&!conflict,label:areas.map(a=>AREA_LABELS[a]||a).join(' · ')||'미기재'};
}
export function reportedMovement(r,who){
 const raw=value(r.raw,`${who} Pre-Crash Movement`),known=vehicleMovements.has(raw);
 return {raw,known,label:known?MOVEMENT[raw]:raw==='Other, see Narrative'?'기타로 신고 (원문 참고)':raw==='Unknown'?'미상으로 신고':raw.startsWith('NM ')?'자동차와 맞지 않는 행동 코드':raw?'미지원 행동값':'미기재'};
}
export function structuredCollision(r){
 if(!CAR.has(r.counterpart))return null;
 const sv=reportedContact(r,'SV'),cp=reportedContact(r,'CP'),svMovement=reportedMovement(r,'SV'),cpMovement=reportedMovement(r,'CP');
 let key;
 if(sv.conflict||cp.conflict)key='field_conflict';
 else if(!sv.available||!cp.available)key='insufficient';
 else if(sv.faces.includes('V')||cp.faces.includes('V'))key='vertical';
 else if(sv.faces.length!==1||cp.faces.length!==1)key='multiple';
 else key=`${sv.faces[0]}_${cp.faces[0]}`;
 const single=Object.hasOwn(PAIR_LABELS,key),movementsKnown=svMovement.known&&cpMovement.known;
 return {key,label:CONTACT_CLASSES[key],title:CONTACT_TITLES[key]||CONTACT_CLASSES[key],contactLabel:PAIR_LABELS[key]||'',single,movementsKnown,complete:single&&movementsKnown,sv,cp,svMovement,cpMovement,
  motionLabel:`ADS ${svMovement.label} / 상대 ${cpMovement.label}`,ruleVersion:STRUCTURED_RULE_VERSION};
}
export function structuredSummary(rows){
 const details=rows.filter(r=>CAR.has(r.counterpart)).map(r=>({r,c:structuredCollision(r)}));
 const counts=countBy(details,x=>x.c.key,Object.keys(CONTACT_CLASSES)).map(x=>({...x,label:CONTACT_CLASSES[x.key],title:CONTACT_TITLES[x.key]||CONTACT_CLASSES[x.key],contactLabel:PAIR_LABELS[x.key]||''}));
 const pairs=counts.filter(x=>PAIR_LABELS[x.key]).sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key));
 const single=details.filter(x=>x.c.single).length,complete=details.filter(x=>x.c.complete).length;
 const combinations=new Map();
 for(const {c}of details.filter(x=>x.c.complete)){
  const k=JSON.stringify([c.key,c.svMovement.raw,c.cpMovement.raw]);
  if(!combinations.has(k))combinations.set(k,{key:k,contact:c.label,sv:c.svMovement.label,cp:c.cpMovement.label,count:0});
  combinations.get(k).count++;
 }
 const movements=[...combinations.values()].sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key));
 return {details,total:details.length,counts,pairs,single,complete,movementMissing:single-complete,remaining:details.length-single,movements};
}
export function compactStructuredItems(summary){
 const nonzero=summary.pairs.filter(x=>x.count),top=nonzero.slice(0,4),rest=nonzero.slice(4).reduce((s,x)=>s+x.count,0);
 return [...top,...(rest?[{key:'other_pairs',label:'그 외 접촉부위 조합',count:rest}]:[]),{key:'not_single',label:'복수·상하부·정보 제한',count:summary.remaining}];
}
const censusMap=new Map(censusReference.records.map(x=>[x.id,x]));
export function previousCensus(r){
 const ref=censusMap.get(r.id);
 return ref&&ref.version===String(r.version)&&ref.narrativeVersion===String(r.narrativeVersion)&&ref.rawFingerprint===r.reviewRawFingerprint&&ref.narrativeFingerprint===r.reviewNarrativeFingerprint?ref:null;
}
export function censusComparison(rows){
 const matched=rows.filter(r=>CAR.has(r.counterpart)).map(r=>({r,old:previousCensus(r),c:structuredCollision(r)})).filter(x=>x.old);
 const held=matched.filter(x=>x.old.status!=='confirmed'),additional=held.filter(x=>x.c.single),complete=additional.filter(x=>x.c.complete);
 return {matched,held,additional,complete,remaining:held.filter(x=>!x.c.single),date:censusReference.reviewDate};
}
export function structuredDataRow(r){
 const c=structuredCollision(r),old=previousCensus(r);if(!c)return {};
 return {보고항목분류규칙:STRUCTURED_RULE_VERSION,보고접촉분류:c.label,쉬운유형명:c.title,접촉부위조합:c.contactLabel,접촉부위단일조합:c.single?'가능':'분리 보존',양측움직임기재:c.movementsKnown?'모두 구체적':'한쪽 이상 기타·불명',접촉움직임동시분류:c.complete?'가능':'제한 있음',ADS접촉원값:c.sv.areas.join(';'),상대접촉원값:c.cp.areas.join(';'),ADS움직임원값:c.svMovement.raw,상대움직임원값:c.cpMovement.raw,보고움직임조합:c.motionLabel,Narrative용도:'참고자료 · 보고항목 분류에 사용하지 않음',이전전수대조결과:old?({confirmed:'원문 대조 확인',conflict:'원문·변수 상충 보류',insufficient:'근거 부족 보류'})[old.status]:'해당 전수대조 범위 밖 또는 원문 변경',기존보류중추가분류:old&&old.status!=='confirmed'&&c.single?'접촉 조합 분류 가능':'',보고항목분류한계:STRUCTURED_NOTE};
}
export function structuredAnnual(rows){
 const s=structuredSummary(rows),years=[...new Set(s.details.map(x=>x.r.month?.slice(0,4)||'연도 불명'))].sort();
 const byYear=years.map(year=>({year,summary:structuredSummary(s.details.filter(x=>(x.r.month?.slice(0,4)||'연도 불명')===year).map(x=>x.r))}));
 const active=s.counts.filter(x=>x.count);
 return {columns:['접촉부위 조합',...years,'전체'],rows:[...active.map(x=>[x.label,...byYear.map(y=>{const n=y.summary.counts.find(v=>v.key===x.key).count;return `${n} (${pct(n,y.summary.total)}%)`;}),`${x.count} (${pct(x.count,s.total)}%)`]),['자동차 상대 합계',...byYear.map(y=>y.summary.total),s.total]],byYear,total:s.total};
}
export function structuredFigures(rows){
 const s=structuredSummary(rows),annual=structuredAnnual(rows),barItems=[...s.pairs,...s.counts.filter(x=>!PAIR_LABELS[x.key]&&x.count)].filter(x=>x.count),top=s.movements.slice(0,8),other=s.complete-top.reduce((n,x)=>n+x.count,0);
 const movements=top.map(x=>[x.contact,x.sv,x.cp,x.count,`${pct(x.count,s.total)}%`]);
 if(other)movements.push(['그 외 접촉·움직임 조합','양측 구체적','양측 구체적',other,`${pct(other,s.total)}%`]);
 if(s.total-s.complete)movements.push(['단일 조합 또는 움직임 정보 부족','상세값 별도 보존','상세값 별도 보존',s.total-s.complete,`${pct(s.total-s.complete,s.total)}%`]);
 return [
 {id:'collision-form',tab:'overview',title:'자동차 충돌 유형 · ADS 접촉부위 기준',kind:'bar',items:barItems,denominator:s.total,note:STRUCTURED_NOTE,collisionBasis:'structured',insight:`자동차 상대 ${s.total}건 중 단일 접촉 조합 ${s.single}건 (${pct(s.single,s.total)}%). 양측 움직임도 구체적인 보고는 ${s.complete}건입니다. 유형명은 ADS 차량 기준이며 괄호로 양측 접촉부위를 구분합니다.`},
 {id:'collision-movements',tab:'overview',title:'접촉부위와 양측 움직임 · 주요 조합',kind:'table',columns:['접촉부위 조합','ADS 사고 전 상태','상대차 사고 전 상태','건수','전체 대비'],rows:movements,denominator:s.total,dense:true,note:'접촉 조합과 양측 움직임이 모두 기재된 보고의 상위 8개 조합. 나머지도 분모에 보존. 접촉 시점·선후관계·진행 방향은 확정하지 않음. 전체 보고별 원값은 충돌 형태와 근거 CSV에서 확인.',collisionBasis:'structured',insight:s.movements.length?`가장 많은 조합은 ${s.movements[0].contact}, ADS ${s.movements[0].sv} / 상대 ${s.movements[0].cp} ${s.movements[0].count}건입니다. 각각 신고된 상태의 조합이며 인과관계 판단은 아닙니다.`:'선택 범위에서 접촉 조합과 양측 움직임이 함께 기재된 보고가 없습니다.'},
 {id:'collision-annual',tab:'overview',title:'자동차 접촉부위 조합 · 연도별 집계',kind:'table',columns:annual.columns,rows:annual.rows,denominator:s.total,dense:true,collisionBasis:'structured',note:'각 셀: 건수 (해당 연도 자동차 상대 보고 대비 %). 선택한 월·회사·장소·분석대상 기준을 적용. 복수·상하부·불명도 분모에 포함하며 부분연도는 연간 사고율로 비교하지 않음.',insight:`동일한 보고항목 기준으로 ${annual.byYear.length}개 연도의 자동차 상대 ${s.total}건을 비교합니다. 접촉 조합의 분포이며, 기존 원문 대조 유형과 합산하지 않습니다.`}
 ];
}
export function structuredAudit(rows){
 const s=structuredSummary(rows),comparison=censusComparison(rows),checks=[];
 const check=(name,actual,expected)=>checks.push({name,actual,expected,ok:actual===expected});
 check('보고항목 접촉분류 합계',s.counts.reduce((n,x)=>n+x.count,0),s.total);
 check('단일접촉·움직임부족·부위분리 합계',s.complete+s.movementMissing+s.remaining,s.total);
 check('접촉·움직임 조합 합계',s.movements.reduce((n,x)=>n+x.count,0),s.complete);
 check('기존 보류 추가분류·잔여 합계',comparison.additional.length+comparison.remaining.length,comparison.held.length);
 return checks;
}
