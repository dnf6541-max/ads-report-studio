// A closed, version-checked review cohort. The existing structured five-way
// summary remains available separately for arbitrary years and uploads.
import {CAR,pct} from './analysis.mjs?v=20261203.02';
import {sourceFingerprint} from './case-analysis.mjs?v=20261125.27';
import {structuredCollision} from './structured-collision.mjs?v=20261207.13';
import {patterns,reviews} from './vehicle-review-data.mjs?v=20261215.1';

export const REVIEW_ID='vehicle-review-8';
export const REVIEW_DATE='2026-12-15';
export const TYPES=[
 ['R','Rear-End','추돌','뒤에서 전진한 차량의 앞부분이 앞차 후미에 닿은 경우. 주차 차량 추돌과 다른 충돌 뒤의 후미 추돌도 포함합니다.'],
 ['H','Head-On','정면충돌','마주 보는 차량의 앞부분끼리 충돌한 경우. 한쪽이 정차 중인 경우도 포함합니다.'],
 ['B','Rear-to-Rear','후면 간 충돌','두 차량의 후면끼리 닿은 경우. 교행 중 양쪽 뒤 모서리끼리 닿았을 때도 이 유형을 우선합니다.'],
 ['A','Angle','교차 충돌','진로가 가로질러 만났거나 한 차량이 옆에서 진입해 충돌한 경우. 교차로, 주차장 출입구 등의 위치만으로 판단하지 않습니다.'],
 ['S','Sideswipe, Same Direction','동일방향 스침','같은 방향으로 합류·추월하거나 차로를 바꾸고 나란히 회전하는 과정에서 옆면 또는 모서리가 닿은 경우입니다.'],
 ['O','Sideswipe, Opposite Direction','반대방향 스침','맞은편 차량과 엇갈려 지나면서 측면 또는 모서리가 스친 경우입니다.'],
 ['K','Backing','후진충돌','자율차 또는 상대차의 사고 전 움직임이 Backing으로 신고되면 접촉부위와 관계없이 이 유형에 우선 배정합니다. 두 차량이 모두 후진해도 한 건으로 셉니다.'],
 ['X','Other','기타','후진 신고가 없는 밀림, 문이나 부속물 접촉, 방향 불명, 보고 차량의 직접 접촉 미확인 등을 포함합니다.']
].map(([key,en,label,rule])=>({key,en,label,rule}));
const type=new Map(TYPES.map(t=>[t.key,t]));
const index=new Map(reviews.map(([id,sha,signature,pattern,previous,change,caution,six,five])=>{
 const [key,sub,reason]=patterns[pattern];
 return [id,{sha,signature,key,sub,reason,previous,change,caution,six,five}];
}));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rate=(n,total)=>total?pct(n,total)+'%':'—';
const note='어느 한쪽이라도 사고 전 움직임이 Backing이면 후진충돌로 먼저 분류합니다. 보고번호당 한 유형만 집계합니다.';
function backingActor(r){
 const sv=r.raw['SV Pre-Crash Movement']==='Backing',cp=r.raw['CP Pre-Crash Movement']==='Backing';
 return sv&&cp?'양쪽 모두':sv?'자율차만':cp?'상대차만':'';
}
export function reviewedSummary(rows,filter={}){
 const expanded=filter.vehicleReview==='extended';
 const details=[],stale=[],extra=[],cars=rows.filter(r=>CAR.has(r.counterpart));
 for(const r of cars){
  const rec=index.get(r.id);
  if(!rec)continue;
  if(!rec.previous&&!expanded){extra.push(r.id);continue;}
  // buildModel verifies the source SHA. Check current inputs again for local edits.
  if(r.decision==='pending'||rec.sha!==r.reviewRawFingerprint||rec.sha!==r.reviewNarrativeFingerprint||
     r.id!==r.raw['Report ID']||r.narrative!==r.raw.Narrative?.trim()||sourceFingerprint(r)!==rec.signature){
   stale.push(r.id);continue;
  }
  const c=structuredCollision(r);
  // Preserve the original, reviewed contact type for traceability.
  const actor=backingActor(r),backing=!!actor;
  details.push({r,c,...rec,seven:rec.key,key:backing?'K':rec.key,backing,actor});
 }
 const total=details.length,base=details.filter(x=>x.previous),changed=base.filter(x=>x.seven!==x.previous);
 const items=TYPES.map(t=>{
  const group=details.filter(x=>x.key===t.key),count=group.length;
  return {...t,count,ids:group.map(x=>x.r.id),backing:group.filter(x=>x.backing).length,
    percentage:total?pct(count,total):null,prior:base.filter(x=>x.seven===t.key).length,
    updated:base.filter(x=>x.key===t.key).length};
 });
 const backing=details.filter(x=>x.backing);
 const byActor=['상대차만','자율차만','양쪽 모두'].map(label=>({label,count:backing.filter(x=>x.actor===label).length}));
 const fromTypes=TYPES.map(t=>({label:t.label,count:backing.filter(x=>x.seven===t.key).length})).filter(t=>t.count).sort((a,b)=>b.count-a.count);
 const countsText=list=>list.map(x=>x.label+' '+x.count+'건').join(' · ');
 const sides=items.filter(t=>t.key==='S'||t.key==='O').reduce((n,t)=>n+t.count,0);
 const rear=items.find(t=>t.key==='R').count;
 const otherGroups=new Map();
 for(const x of details)if(x.key==='X')otherGroups.set(x.sub,(otherGroups.get(x.sub)||0)+1);
 const scope=expanded?'추가 신고 포함 811건':'기존 790건';
 const insight=total?`후진충돌 ${backing.length}건(${rate(backing.length,total)}) · ${countsText(byActor)}. 추돌과 양방향 스침은 합계 ${rear+sides}건(${rate(rear+sides,total)})입니다.`:'선택한 조건에 맞는 검토 보고가 없습니다.';
 return {total,scope,expanded,details,items,changed,stale,extra,cars:cars.length,base:base.length,
   backing,byActor,fromTypes,origin:countsText(fromTypes),
   added:total-base.length,clarified:base.filter(x=>x.change==='근거 보완'),insight,
   indirect:details.filter(x=>x.caution==='보고 차량 직접 접촉 미확인'),
   otherGroups:[...otherGroups].sort((a,b)=>b[1]-a[1])};
}
export function reviewFigure(rows,filter){
 const s=reviewedSummary(rows,filter);
 return {id:REVIEW_ID,tab:'overview',title:'차대차 사고 8유형 · '+s.scope+' 중 선택 범위',kind:'table',dense:true,
   columns:['사고유형','한글 구분','건수','구성비'],denominator:s.total,scope:s.scope,summaryItems:s.items,
   rows:[...s.items.map(x=>[x.en,x.label,x.count,rate(x.count,s.total)]),['Total','합계',s.total,s.total?'100.0%':'—']],
   insight:s.insight,note:'2026년 1~9월 · 주차장 내부 제외. '+note+' 직접 접촉 미확인 '+s.indirect.length+'건은 기타에 포함했습니다.'};
}
export function reviewSummaryCSV(f){
 const row=(en,label,n,ratio,rule,ids)=>({검토범위:f.scope,사고유형:en,한글구분:label,건수:n,'구성비(%)':ratio??'',분모:f.denominator,분류기준:rule,보고번호:ids.join(';'),검토일:REVIEW_DATE});
 return [...f.summaryItems.map(x=>row(x.en,x.label,x.count,x.percentage,x.rule,x.ids)),row('Total','합계',f.denominator,f.denominator?'100.0':'',f.note,[])];
}
function evidenceReason(actor,reason){
 return actor?actor+' 후진 신고(Backing). '+reason:reason;
}
export function reviewEvidence(s,raw=false){
 return s.details.map(({r,c,key,seven,previous,change,sub,reason,backing,actor,six,five,caution})=>({
   'Report ID':r.id,사고유형:type.get(key).en,'사고유형(한글)':type.get(key).label,재검토:backing?'후진충돌로 분리':'기존 유형 유지',
   '직전 7유형':type.get(seven).en,'후진 주체':actor,'7유형 검토 이력':change,'7유형 재검토 전':type.get(previous)?.en||'',
   '세부 구분':sub,'분류 근거':evidenceReason(actor,reason),'확인 사항':caution,'기존 6유형':six,'최초 5유형':five,'후진 신고':backing?'예':'아니요',
   'ADS 접촉부위':c.sv.label,'상대차 접촉부위':c.cp.label,'사고 당시 ADS':r.decision==='include'?'운행 확인':r.decision==='non_ads'?'수동·원격·해제':'확인 불충분',
   검토범위:s.scope,검토일:REVIEW_DATE,경위버전:r.narrativeVersion,
   ...(raw?r.raw:{발생월:r.month,보고회사:r.company,보고버전:r.version,ADS움직임:c.svMovement.raw,상대차움직임:c.cpMovement.raw,Narrative:r.narrative})
 }));
}
export function reviewAudit(rows,filter){
 const s=reviewedSummary(rows,filter),ids=s.items.flatMap(x=>x.ids);
 const check=(name,actual,expected)=>({name,actual,expected,ok:actual===expected});
 return [check('차대차 8유형 검토표 보고번호 중복 없음',new Set(ids).size,s.total),
  check('차대차 8유형 합계',ids.length,s.total),
  check('차대차 8유형 검토 범위 대조',s.total+s.stale.length+s.extra.length,rows.filter(r=>CAR.has(r.counterpart)&&index.has(r.id)).length),
  check('후진 신고와 최종 유형 불일치',s.details.filter(x=>(x.key==='K')!==[x.r.raw['SV Pre-Crash Movement'],x.r.raw['CP Pre-Crash Movement']].includes('Backing')).length,0),
  check('후진 주체별 합계',s.byActor.reduce((n,t)=>n+t.count,0),s.items.find(t=>t.key==='K').count),
  check('기존 7유형 재검토 이력 일치',s.changed.length,s.details.filter(x=>x.change==='유형 변경').length),
  check('차대차 8유형 기타 세부 근거',s.otherGroups.reduce((a,b)=>a+b[1],0),s.items.at(-1).count)];
}
function listButton(key,label,count){
 return `<button type="button" class="text-button" data-review-key="${key}" ${count?'':'disabled'} aria-label="${esc(label)} ${count}건 보기">${count}건</button>`;
}
export function reviewedPanel(rows,filter){
 const s=reviewedSummary(rows,filter);
 const updated=s.changed.length;
 return `<section class="support-panel vr-panel" id="vehicle-review" aria-labelledby="vr-title">
 <div class="vr-head"><div><h3 id="vr-title">차대차 사고 8유형 · 전수 재검토</h3><p>2026년 1~9월 · 주차장 내부 제외 · 2026년 12월 15일 검토</p></div>
 <label>검토 대상 <select id="vr-cohort"><option value="original"${!s.expanded?' selected':''}>기존 790건</option><option value="extended"${s.expanded?' selected':''}>추가 21건 포함 · 811건</option></select></label></div>
 <p>상단 필터의 자동차 상대 ${s.cars.toLocaleString('ko-KR')}건 중 <strong>${s.total}건</strong>이 이 표의 대상입니다. 기존 자료 ${s.base}건${s.expanded?'과 추가 자료 '+s.added+'건을 합산했습니다.':'을 집계했습니다.'} ${!s.expanded&&s.extra.length?'같은 조건의 추가 신고 '+s.extra.length+'건은 검토 대상에서 선택할 수 있습니다.':''}</p>
 ${s.stale.length?`<p class="warning-banner">원자료 또는 버전이 달라진 ${s.stale.length}건은 재검토 전까지 집계에서 제외했습니다.</p>`:''}
 <div class="table-scroll"><table class="vr-grid"><thead><tr><th scope="col">사고유형</th><th scope="col">한글 구분</th><th scope="col">건수</th><th scope="col">구성비</th></tr></thead><tbody>
 ${s.items.map(x=>`<tr><th scope="row">${esc(x.en)}</th><td>${esc(x.label)}</td><td>${listButton(x.key,x.label,x.count)}</td><td><div class="vr-share"><span aria-hidden="true"><i style="width:${x.percentage??0}%"></i></span>${rate(x.count,s.total)}</div></td></tr>`).join('')}
 </tbody><tfoot><tr><th scope="row" colspan="2">합계</th><td>${s.total}건</td><td>${s.total?'100.0%':'—'}</td></tr></tfoot></table></div>
 <p class="notice-strip">${esc(s.insight)}</p>
 ${s.backing.length?`<p><strong>후진충돌로 옮긴 내역</strong> &nbsp; ${esc(s.origin)}. 기존 유형에서 각각 제외했습니다.</p>`:''}
 <p class="data-help">신고 항목에 Backing이 있는 경우만 후진충돌로 집계합니다. ${s.indirect.length?`보고 차량의 직접 접촉을 확인하기 어려운 ${listButton('indirect','직접 접촉 미확인',s.indirect.length)}은 기타에 포함했습니다.`:''} 구성비는 반올림해 합계가 100%와 다를 수 있습니다.</p>
 <div class="panel-actions"><button data-action="review-totals">8유형 요약 CSV</button><button data-action="review-evidence" ${s.total?'':'disabled'}>원자료와 분류 근거 CSV</button><button data-action="review-pptx" ${s.total?'':'disabled'}>8유형 표 PPTX</button></div>
 <details class="vehicle-summary-rules"><summary>8유형 기준과 기타 세부 내역</summary><p>${note} 정차 차량은 차체가 향한 방향을 참고했습니다. 연쇄 사고는 보고 차량이 상대차와 직접 접촉한 시점을 우선합니다. 주차 조작(Parking Maneuver)으로 신고되고 경위에만 후진이 나온 경우에는 기존 충돌 형태를 유지합니다. 충돌각은 실측값이 아닙니다.</p>
 <dl>${TYPES.map(t=>`<dt>${esc(t.label)}</dt><dd>${esc(t.rule)}</dd>`).join('')}</dl>
 ${s.otherGroups.length?`<h4>기타 ${s.items.at(-1).count}건의 세부 내역</h4><ul class="vr-other">${s.otherGroups.map(([k,n])=>`<li>${esc(k)} ${n}건</li>`).join('')}</ul>`:''}
 <p>후진 분리 전 7유형 재검토 기록 · 기존 ${s.base}건 중 유형 변경 ${listButton('changes','유형 변경',updated)} · 근거 보완 ${listButton('notes','근거 보완',s.clarified.length)}</p>
 <p>차량별 보고를 세므로 같은 사고가 두 번 이상 보고될 수 있습니다. 이 표의 비율은 상단 필터에 남은 검토 보고를 기준으로 하며, 히트맵이나 사용자 선택 기타 묶기의 영향을 받지 않습니다.</p></details></section>`;
}
export function reviewDialog(s,key){
 const history=key==='changes'||key==='notes';
 const label={changes:'기존 7유형 변경',notes:'기존 7유형 근거 보완',indirect:'직접 접촉 미확인'}[key]||type.get(key)?.label;
 const rows=key==='changes'?s.changed:key==='notes'?s.clarified:key==='indirect'?s.indirect:s.details.filter(x=>x.key===key);
 if(!label||!rows.length)return '';
 return `<header class="dialog-header"><div><div class="eyebrow">차대차 8유형 · ${s.scope}</div><h2 id="record-title">${esc(label)} ${rows.length}건</h2></div><button data-close aria-label="상세 닫기">닫기 ×</button></header>
 <div class="dialog-content"><p class="data-help">보고번호를 누르면 원문을 볼 수 있습니다. 접촉부위와 움직임은 자율차, 상대차 순서로 표시합니다.</p>
 <div class="table-scroll"><table class="vr-evidence"><thead><tr><th>보고번호</th><th>${history?'7유형 재검토 이력':'기존 7유형 → 현재 8유형'}</th><th>접촉부위와 움직임</th><th>분류 근거</th></tr></thead><tbody>
 ${rows.map(x=>`<tr><td><button class="text-button" data-record="${esc(x.r.id)}">${esc(x.r.id)}</button><br>${esc(x.r.month)}</td><td>${history?`${esc(type.get(x.previous)?.label||'신규')} → ${esc(type.get(x.seven).label)}<br>현재 &nbsp;`:esc(type.get(x.seven).label)+' → '}<strong>${esc(type.get(x.key).label)}</strong><br>${esc(x.sub)}</td>
 <td>${esc(x.c.sv.label)} / ${esc(x.c.cp.label)}<br>${esc(x.c.svMovement.label)} / ${esc(x.c.cpMovement.label)}</td>
 <td>${esc(evidenceReason(x.actor,x.reason))}${x.caution?`<br><strong>${esc(x.caution)}</strong>`:''}</td></tr>`).join('')}</tbody></table></div></div>`;
}
