import {CAR,pct} from './analysis.mjs?v=20261221.2';
import {structuredCollision,CONTACT_CLASSES} from './structured-collision.mjs?v=20261207.13';

// A separate, mutually exclusive report summary. Never changes source records,
// existing situation labels, user-selected Other groups, or heatmap exclusions.
export const VEHICLE_SUMMARY_VERSION='2026-12-07.1';
export const VEHICLE_SUMMARY_ID='vehicle-collision-summary';
export const VEHICLE_SUMMARY_TYPES=[
 {key:'head_on',label:'정면충돌',rule:'ADS 전면–상대 전면. 한쪽은 직진, 다른 쪽은 역주행·반대차로 진입으로 신고된 경우.'},
 {key:'rear_end',label:'추돌',rule:'ADS 후면–상대 전면 또는 ADS 전면–상대 후면. 전면이 접촉한 차량은 직진, 후면이 접촉한 차량은 정지·직진인 경우.'},
 {key:'side',label:'측면충돌',rule:'ADS 또는 상대차의 측면이 포함된 단일 접촉 조합. 측면 스침·접촉도 포함하며 직각충돌로 한정하지 않음.'},
 {key:'backing',label:'후진충돌',rule:'ADS 또는 상대차 중 한쪽 이상에 후진(Backing)이 명시된 단일 접촉 조합. 추돌·측면충돌보다 우선 분류.'},
 {key:'other',label:'기타',rule:'위 조건에 해당하지 않거나 부위·움직임 정보가 부족한 경우. 복수 부위 신고를 다중충돌로 단정하지 않음.'},
];
export const VEHICLE_SUMMARY_NOTE='SGO 보고항목으로 재분류한 요약표이며 국내 TAAS 공식 분류와 일대일 대응하지 않습니다. ADS·상대차의 양측 접촉부위와 사고 전 움직임을 사용하고 Narrative는 참고자료로 유지합니다. 후진은 우선 분리하며 정면·추돌의 움직임 조건이 부족하면 기타로 보존합니다. 측면 스침·접촉 포함. 단위는 차량별 사고보고이며 과실 판정이 아닙니다.';
const facing=new Set(['Traveling Wrong Way','Crossing into Opposing Lane']);
const rearMotion=new Set(['Stopped','Proceeding Straight']);
const labels=Object.fromEntries(VEHICLE_SUMMARY_TYPES.map(x=>[x.key,x.label]));
const otherReasons={
 field_conflict:'접촉부위 체크값 상충·미지원',insufficient:'접촉부위 미기재·불명',vertical:'상·하부 포함 접촉',multiple:'여러 방향의 접촉부위 신고',
 movement_unknown:'한쪽 이상 움직임 미기재·불명·기타',front_direction:'전면끼리 접촉 · 역방향 움직임 조건 미충족',rear_motion:'전후면 접촉 · 직진·정지 추돌 조건 미충족',rear_rear:'후면끼리 접촉 · 후진 신고 없음',unmatched:'그 외 접촉 조합',
};
export function vehicleCollisionClass(r){
 if(!CAR.has(r.counterpart))return null;
 const c=structuredCollision(r),sv=c.svMovement.raw,cp=c.cpMovement.raw;
 let key='other',reason='unmatched';
 if(!c.single)reason=c.key;
 else if(!c.movementsKnown)reason='movement_unknown';
 else if(sv==='Backing'||cp==='Backing'){key='backing';reason=sv==='Backing'?(cp==='Backing'?'양측 후진 신고':'ADS 후진 신고'):'상대차 후진 신고';}
 else if(c.key==='F_F'&&((sv==='Proceeding Straight'&&facing.has(cp))||(cp==='Proceeding Straight'&&facing.has(sv)))){key='head_on';reason='전면–전면 접촉과 직진·역방향 움직임 신고';}
 else if((c.key==='R_F'&&rearMotion.has(sv)&&cp==='Proceeding Straight')||(c.key==='F_R'&&sv==='Proceeding Straight'&&rearMotion.has(cp))){key='rear_end';reason=c.key==='R_F'?'ADS 후면에 상대 전면 접촉':'ADS 전면에 상대 후면 접촉';}
 else if(['F_S','S_F','S_S','S_R','R_S'].includes(c.key)){key='side';reason=c.contactLabel;}
 else if(c.key==='F_F')reason='front_direction';
 else if(['R_F','F_R'].includes(c.key))reason='rear_motion';
 else if(c.key==='R_R')reason='rear_rear';
 return {key,label:labels[key],reasonKey:key==='other'?reason:key,reason:key==='other'?(otherReasons[reason]||reason):reason,c,ruleVersion:VEHICLE_SUMMARY_VERSION};
}
export function vehicleCollisionSummary(rows){
 const details=rows.filter(r=>CAR.has(r.counterpart)).map(r=>({r,...vehicleCollisionClass(r)})),total=details.length;
 const items=VEHICLE_SUMMARY_TYPES.map(t=>{const d=details.filter(x=>x.key===t.key);return {...t,count:d.length,ids:d.map(x=>x.r.id),percentage:total?pct(d.length,total):null};});
 const other=items.find(x=>x.key==='other'),reasons=Object.entries(otherReasons).map(([key,label])=>({key,label,count:details.filter(x=>x.key==='other'&&x.reasonKey===key).length})).filter(x=>x.count);
 const rear=details.filter(x=>x.key==='rear_end'),rearADS=rear.filter(x=>x.c.key==='R_F').length;
 const peak=items.filter(x=>x.key!=='other'&&x.count).sort((a,b)=>b.count-a.count)[0];
 const insight=total?`선택 기간 합산 ${total}건. ${peak?`기타를 제외한 최다 유형은 ${peak.label} ${peak.count}건 (${peak.percentage}%). `:''}추돌 ${rear.length}건 중 ADS 후면 접촉 ${rearADS}건·ADS 전면 접촉 ${rear.length-rearADS}건. 기타 ${other.count}건은 근거별 상세 목록으로 확인합니다.`:'선택 범위에 자동차 상대 보고가 없어 비율을 산출하지 않습니다.';
 const pending=details.filter(x=>x.r.decision==='pending').length;
 return {total,items,details,reasons,insight,pending};
}
export function vehicleSummaryFigure(rows){
 const s=vehicleCollisionSummary(rows);
 return {id:VEHICLE_SUMMARY_ID,tab:'overview',title:'ADS 차량 기준 차대차 사고유형 · 기간 합산',kind:'table',columns:['대상','사고유형','합계 (건)','비율'],rows:[...s.items.map(x=>['차대차',x.label,x.count,x.percentage===null?'—':x.percentage+'%']),['전체','합계',s.total,s.total?'100.0%':'—']],denominator:s.total,collisionBasis:'structured',summaryItems:s.items,ruleVersion:VEHICLE_SUMMARY_VERSION,note:VEHICLE_SUMMARY_NOTE,insight:s.insight};
}
export function vehicleSummaryCSV(f){
 return [...f.summaryItems.map(x=>({대상:'차대차',사고유형:x.label,합계:x.count,비율:x.percentage??'',분모:f.denominator,분류기준:x.rule,보고번호:x.ids.join(';'),규칙버전:f.ruleVersion})),{대상:'전체',사고유형:'합계',합계:f.denominator,비율:f.denominator?'100.0':'',분모:f.denominator,분류기준:VEHICLE_SUMMARY_NOTE,보고번호:'',규칙버전:f.ruleVersion}];
}
export function vehicleSummaryEvidence(rows){
 return vehicleCollisionSummary(rows).details.map(({r,key,label,reason,c})=>({보고번호:r.id,발생월:r.month,보고회사:r.company,심층검토:r.decision==='pending'?'대기':r.decision==='approved'?'일괄 승인 · 상태 미판정':'완료',요약유형:label,유형코드:key,분류근거:reason,ADS접촉부위:c.sv.label,상대접촉부위:c.cp.label,접촉조합:c.contactLabel||CONTACT_CLASSES[c.key],ADS움직임원값:c.svMovement.raw,상대움직임원값:c.cpMovement.raw,보고버전:r.version,경위버전:r.narrativeVersion,규칙버전:VEHICLE_SUMMARY_VERSION,Narrative용도:'참고자료 · 요약분류 입력으로 사용하지 않음'}));
}
export function vehicleSummaryAudit(rows){
 const s=vehicleCollisionSummary(rows),checks=[],check=(name,actual,expected)=>checks.push({name,actual,expected,ok:actual===expected});
 check('차대차 5유형 요약 합계',s.items.reduce((n,x)=>n+x.count,0),s.total);
 check('차대차 요약 보고번호 누락·중복 없음',new Set(s.items.flatMap(x=>x.ids)).size,s.total);
 check('차대차 요약 기타 사유 합계',s.reasons.reduce((n,x)=>n+x.count,0),s.items.find(x=>x.key==='other').count);
 check('차대차 요약과 선택 자동차 상대 분모',s.total,rows.filter(r=>CAR.has(r.counterpart)).length);
 return checks;
}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n).toLocaleString('ko-KR');
export function vehicleSummaryPanel(rows){
 const s=vehicleCollisionSummary(rows);
 return `<section class="support-panel vehicle-summary-panel" aria-labelledby="vehicle-summary-title"><h3 id="vehicle-summary-title">ADS 차량 기준 차대차 사고유형 · 기간 합산</h3><p>선택 기간의 차대차 <b>${num(s.total)}건</b>을 양측 접촉부위와 사고 직전 움직임으로 분류했습니다. ${s.pending?`심층 검토 대기 ${num(s.pending)}건을 포함합니다. `:''}히트맵 제외 설정과 사용자가 묶은 기타 유형은 이 표에 적용하지 않습니다.</p><div class="table-scroll"><table class="vehicle-summary-table"><caption>차대차 사고유형 요약 · 차량별 사고보고 ${num(s.total)}건</caption><thead><tr><th colspan="2" scope="colgroup">구분</th><th scope="col">합계 (건)</th><th scope="col">비율</th></tr></thead><tbody>${s.items.map((x,i)=>`<tr>${i===0?'<th rowspan="5" scope="rowgroup">차대차</th>':''}<th scope="row">${esc(x.label)}</th><td class="num"><button class="text-button" data-vehicle-summary="${esc(x.key)}" aria-label="${esc(x.label)} ${num(x.count)}건 상세 보기" ${x.count?'':'disabled'}>${num(x.count)}</button></td><td class="num">${x.percentage===null?'—':x.percentage+'%'}</td></tr>`).join('')}</tbody><tfoot><tr><th colspan="2" scope="row">합계</th><td class="num">${num(s.total)}</td><td class="num">${s.total?'100.0%':'—'}</td></tr></tfoot></table></div><p class="notice-strip">${esc(s.insight)}</p><div class="panel-actions"><button data-action="vehicle-summary-csv">차대차 요약 CSV</button><button data-action="vehicle-summary-evidence">차대차 분류 근거 CSV</button><button data-action="vehicle-summary-pptx">차대차 요약 PPTX</button></div><details class="vehicle-summary-rules"><summary>5가지 유형의 분류 기준과 ADS 접촉 위치</summary><p class="data-help">${esc(VEHICLE_SUMMARY_NOTE)} 각 건은 한 유형에만 포함됩니다. 숫자를 누르면 양쪽 접촉부위·움직임과 보고 원문을 확인할 수 있습니다.</p><dl>${VEHICLE_SUMMARY_TYPES.map(x=>`<dt>${esc(x.label)}</dt><dd>${esc(x.rule)}</dd>`).join('')}</dl>${s.reasons.length?`<h4>기타의 구성</h4><ul>${s.reasons.map(x=>`<li>${esc(x.label)}: ${num(x.count)}건</li>`).join('')}</ul>`:''}<p class="data-help">전면·후면 모서리는 각각 전면·후면으로 합산합니다. 여러 방향·상하부·불명·상충 부위와 양측 움직임이 구체적이지 않은 보고는 기타로 보존합니다. 비율은 반올림으로 합계가 100.0%와 다를 수 있습니다.</p></details></section>`;
}
