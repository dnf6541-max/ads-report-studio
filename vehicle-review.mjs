import {currentDecision} from './vehicle-live.mjs?v=20261222.3';
import {analysisRows} from './analysis.mjs?v=20261222.2';
// A closed, version-checked review cohort. The existing structured five-way
// summary remains available separately for arbitrary years and uploads.
import {CAR,pct} from './analysis.mjs?v=20261221.1';
import {sourceFingerprint} from './case-analysis.mjs?v=20261218.2';
import {structuredCollision} from './structured-collision.mjs?v=20261207.13';
import {patterns,reviews} from './vehicle-review-data.mjs?v=20261215.1';

import {backingDecisions,reviewedDecision} from './vehicle-review-decisions.mjs?v=20261216.1';

import {SOURCE_DATE,sourceReady} from './vehicle-review-source.mjs?v=20261221.1';
import {reviewRows as historicalRows} from './vehicle-review-source.mjs?v=20261221.1';
export function reviewRows(filter={},model){
 if(filter.vehicleReview!=='live')return historicalRows(filter);
 if(!model)throw Error('전체 분석에는 현재 보고 자료가 필요합니다.');
 const rows=analysisRows(model,filter);
 return Object.assign(rows.slice(),{liveSource:model.sources.every(s=>s.snapshot!=='사용자 업데이트'&&s.snapshot!=='사용자 통합')?
  (model.sources.find(s=>s.era==='current')?.sha256==='0256261c37ca9149325205cd73afe8e84d9569a6b2d0c735736d082c6688c8f5'?'NHTSA 공개분 2026-11-16까지 · 12월 22일 대조':'기본 제공 자료'):'브라우저에 반영한 CSV'});
}
export const BASE_REVIEW_ID='vehicle-review-8-original';
export const REVIEW_ID='vehicle-review-8';
export const REVIEW_DATE='2026-12-16';
export const TYPES=[
 ["R","Rear-End","추돌","뒤에서 진행한 차의 앞부분이 앞차 후미에 닿았다. 앞차가 주행 중이거나 정지, 주차 중이어도 포함한다.","양측 움직임과 전면, 후면 접촉 표시를 본다. 경위에서 앞차와 뒤차의 순서, 충격 방향을 확인한다.","앞차가 후진한 경우와 구분한다. 연쇄 사고는 자율차가 받은 충격의 방향을 확인한다.","30270-13545","신호에 멈춘 자율차 뒤를 같은 차로의 SUV가 추돌"],
 ["S","Sideswipe, Same Direction","동일 방향 스침","같은 방향으로 달리던 차량의 옆면이나 모서리가 차로 변경, 합류, 추월 또는 나란히 회전하는 과정에서 스쳤다.","Changing Lanes, Merging, Passing, 회전 등과 양측 접촉 부위를 본다. 경위에서 두 차의 원래 진행 방향을 확인한다.","전면이나 후면 모서리 접촉도 옆으로 스쳐 지나간 경위가 분명하면 포함한다. 뒤에서 앞차 후미를 밀었다면 추돌이다.","30270-14119","왼쪽 SUV가 오른쪽 차로로 들어오며 자율차 왼쪽을 스침"],
 ["A","Angle","교차충돌","교차로, 옆길 또는 진출입로 등에서 서로 다른 방향으로 접근해 진로가 교차했다. 한 차량이 양보하기 위해 정지한 경우도 포함한다.","도로 유형, 양측 움직임과 접촉 부위를 본다. 경위에서 진입한 쪽과 두 차량의 경로가 가로질러 만났는지 확인한다.","교차로에 있었다는 사실만으로 분류하지 않는다. 진출입로와 주차 구획에서 후진해 진로를 가로지른 경우도 포함한다.","13781-16673","왼쪽 교차 도로에서 진입한 픽업트럭이 자율차 진로를 가로지름"],
 ["K","Backing","후진충돌","한쪽 또는 양쪽이 후진으로 신고됐고, 후진 동작 중 상대 차량에 닿았다. 그림은 신호 대기 중 앞차가 후진한 사례다.","SV 또는 CP Pre-Crash Movement가 Backing인지 확인한다. 경위에서 후진 시점과 접촉 순서를 확인한다.","진로를 가로질러 진입한 경우는 교차충돌로, 밀림이나 후진 시점이 불분명한 경우는 기타로 분류한다. 후진 중 양측 후면이 닿은 경우는 후진충돌에 포함한다.","30270-15262","신호 대기 중 앞의 승용차가 후진해 정지한 자율차 앞부분에 접촉"],
 ["O","Sideswipe, Opposite Direction","반대 방향 스침","맞은편에서 온 차량과 엇갈려 지나가다 옆면이나 모서리가 스쳤다. 한쪽이 양보하려고 정지한 경우도 포함한다.","양측 움직임과 접촉 부위를 본다. 경위에서 맞은편 접근, 교행 또는 반대 차로 침범을 확인한다.","한쪽이 정지해 있으면 정차 전의 진행 방향과 차량이 향한 방향을 본다. 두 차량의 뒤 모서리끼리만 닿으면 후면 간 충돌에 둔다.","30270-14421","맞은편 픽업트럭의 왼쪽 옆면과 정차한 자율차의 왼쪽 뒤가 접촉"],
 ["H","Head-On","정면충돌","서로 마주 보는 두 차량의 앞부분끼리 부딪혔다. 한쪽이 정지해 있거나 회전한 직후인 경우도 있다.","양쪽 전면 접촉 표시와 반대 차로 진입, 역주행, 회전 등 움직임을 본다. 경위에서 접촉 순간의 방향을 확인한다.","양쪽 앞 모서리가 닿아도 같은 방향 차로 변경이나 옆 도로 진입으로 부딪혔다면 해당 진로를 따른다.","30270-14939","중앙선을 넘은 맞은편 SUV와 자율차의 왼쪽 전면끼리 충돌"],
 ["B","Rear-to-Rear","후면 간 충돌","두 차량의 후면이나 뒤 모서리끼리 맞닿았다. 그림은 마주 오던 트레일러와 정차한 자율차의 뒤 모서리 접촉 사례다.","양측 Rear Left, Rear, Rear Right와 접촉 경위를 대조한다. 어느 한쪽의 움직임이 Backing인지 먼저 확인한다.","뒤 모서리끼리 닿으면 반대 방향 스침과 구별한다. 주차 조작(Parking Maneuver)은 후진(Backing) 신고와 구분한다.","30270-14045","마주 지나던 트레일러와 정차한 자율차의 뒤 모서리끼리 접촉"],
 ["X","Other","기타","열린 문이나 부속물 접촉, 뒤로 밀림, 복합 충돌, 진행 방향이나 접촉 대상이 분명하지 않은 경우를 모았다.","경위 속 접촉 대상과 시점, 차량의 움직임을 대조한다. 자율차가 다른 차량과 직접 부딪혔는지도 확인한다.","뒤로 밀리거나 충돌 당시 후진을 시작했는지 확인하기 어려운 경우도 포함한다. 신고 차량의 직접 접촉이 불확실한 건은 별도 표시한다.","30270-14272","승객이 하차하려고 연 자율차 왼쪽 뒷문에 지나던 SUV가 접촉"]
].map(([key,en,label,rule,fields,boundary,example,alt])=>({key,en,label,rule,fields,boundary,example,alt}));
const type=new Map(TYPES.map(t=>[t.key,t]));
const index=new Map(reviews.map(([id,sha,signature,pattern,previous,change,caution,six,five])=>{
 const [key,sub,reason]=patterns[pattern];
 return [id,{sha,signature,pattern,key,sub,reason,previous,change,caution,six,five}];
}));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rate=(n,total)=>total?pct(n,total)+'%':'—';
const note='후진 신고 중 진로를 가로지른 사례는 교차충돌, 밀림과 후진 시점 불명은 기타로 분류합니다. 보고번호당 한 유형만 집계합니다.';
function backingActor(r){
 const sv=r.raw['SV Pre-Crash Movement']==='Backing',cp=r.raw['CP Pre-Crash Movement']==='Backing';
 return sv&&cp?'양쪽 모두':sv?'자율차만':cp?'상대차만':'';
}
export function reviewedSummary(rows,filter={}){
 const expanded=filter.vehicleReview==='extended',live=filter.vehicleReview==='live';
 const details=[],stale=[],extra=[],cars=rows.filter(r=>CAR.has(r.counterpart));
 for(const r of cars){
  if(live){
   const actor=backingActor(r),backing=!!actor;
   details.push({r,c:structuredCollision(r),backing,actor,...currentDecision(r,backing)});
   continue;
  }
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
  details.push({r,c,...rec,seven:rec.key,backing,actor,...reviewedDecision(r,rec,backing)});
 }
 if(live)details.sort((a,b)=>b.r.month.localeCompare(a.r.month)||b.r.id.localeCompare(a.r.id,'en',{numeric:true}));
 const total=details.length,base=details.filter(x=>x.previous),changed=base.filter(x=>x.seven!==x.previous);
 const items=TYPES.map(t=>{
  const group=details.filter(x=>x.key===t.key),count=group.length;
  return {...t,count,ids:group.map(x=>x.r.id),backing:group.filter(x=>x.backing).length,
    percentage:total?pct(count,total):null,prior:base.filter(x=>x.seven===t.key).length,
    updated:base.filter(x=>x.key===t.key).length};
 });
 // Movement and final crash type have different denominators.
 const backing=details.filter(x=>x.backing);
 const finalBacking=backing.filter(x=>x.key==='K');
 const reassigned=backing.filter(x=>x.key!==x.initial);
 const crossing=reassigned.filter(x=>x.key==='A'),other=reassigned.filter(x=>x.key==='X');
 const actors=list=>['상대차만','자율차만','양쪽 모두'].map(label=>({label,count:list.filter(x=>x.actor===label).length}));
 const byActor=actors(backing),finalActors=actors(finalBacking);
 const fromTypes=TYPES.map(t=>({label:t.label,count:backing.filter(x=>x.seven===t.key).length})).filter(t=>t.count).sort((a,b)=>b.count-a.count);
 const countsText=list=>list.map(x=>x.label+' '+x.count+'건').join(' · ');
 const sides=items.filter(t=>t.key==='S'||t.key==='O').reduce((n,t)=>n+t.count,0);
 const rear=items.find(t=>t.key==='R').count;
 const otherGroups=new Map();
 for(const x of details)if(x.key==='X')otherGroups.set(x.sub,(otherGroups.get(x.sub)||0)+1);
 const months=rows.map(r=>r.month).filter(Boolean).sort();
 const range=months.length?months[0]+' ~ '+months.at(-1):'해당 기간 자료 없음';
 const basis=live?(rows.liveSource||'현재 자료'):SOURCE_DATE;
 const scope=live?'전체 자료':expanded?'추가 신고 포함 811건':'기존 790건';
 const insight=total?`후진충돌 ${finalBacking.length}건(${rate(finalBacking.length,total)}) · ${countsText(finalActors)}. 추돌과 양방향 스침은 합계 ${rear+sides}건(${rate(rear+sides,total)})입니다.`:'선택한 조건에 맞는 검토 보고가 없습니다.';
 const flagged=details.filter(d=>d.status==='우선 검토'||d.auto),estimated=details.filter(d=>d.status==='규칙 추정'||d.auto);
 return {live,range,basis,flagged,estimated,denominator:rows.length,total,scope,expanded,details,items,changed,stale,extra,cars:cars.length,base:base.length,
   backing,byActor,fromTypes,finalBacking,finalActors,reassigned,crossing,other,
   added:total-base.length,clarified:base.filter(x=>x.change==='근거 보완'),insight,
   indirect:details.filter(x=>x.caution==='보고 차량 직접 접촉 미확인'),
   otherGroups:[...otherGroups].sort((a,b)=>b[1]-a[1])};
}
const beforeRules={
 A:'진로가 교차한 사고 중 사고 전 움직임에 후진 신고가 없는 경우입니다.',
 K:'자율차나 상대차의 사고 전 움직임에 Backing이 있으면 후진충돌로 우선 분류합니다. 양쪽이 모두 후진해도 한 건입니다.',
 X:'후진 신고가 없는 사고 중 문이나 부속물 접촉, 밀림, 방향 불명, 직접 접촉 미확인 등을 포함합니다.'
};
function primaryItems(s){
 // Reconstruct the preceding eight-type table, before the individual
 // narrative exceptions. These are derived values, never SGO raw fields.
 const items=new Map(s.items.map(t=>[t.key,t]));
 return [...'RHBASOKX'].map(key=>{
  const t=items.get(key),ids=s.details.filter(x=>x.initial===key).map(x=>x.r.id),count=ids.length;
  return {...t,rule:beforeRules[key]||t.rule,ids,count,percentage:s.total?pct(count,s.total):null};
 });
}
export function reviewFigure(rows,filter,initial=false,summary=reviewedSummary(rows,filter)){
 const s=summary,items=initial?primaryItems(s):s.items;
 const title=initial?'차대차 기존 8유형 · 후진 신고 우선':'차대차 추가 분석 · 사고 경위 반영';
 const rule=initial?beforeRules.K:note;
 const insight=initial?(s.total?`후진 신고 ${s.backing.length}건(${rate(s.backing.length,s.total)}) · ${s.byActor.map(x=>x.label+' '+x.count+'건').join(' · ')}`:'선택한 조건에 맞는 검토 보고가 없습니다.'):s.insight;
 const changes=initial?'':`후진 신고 ${s.backing.length}건 중 후진충돌 ${s.finalBacking.length}건, 교차충돌 ${s.crossing.length}건, 기타 ${s.other.length}건. `;
 return {id:initial?BASE_REVIEW_ID:REVIEW_ID,tab:'overview',collisionBasisLabel:initial?'기존 집계 · 후진 신고 우선':'후진 신고와 사고 경위 대조 8유형',title:title+' · '+s.scope+' 중 선택 범위',kind:'table',dense:true,
   columns:['사고유형','한글 구분','건수','구성비'],live:s.live,basis:s.basis,denominator:s.total,scope:s.scope,summaryItems:items,initial,
   rows:[...items.map(x=>[x.en,x.label,x.count,rate(x.count,s.total)]),['Total','합계',s.total,s.total?'100.0%':'—']],
   insight,note:s.live?`발생월 ${s.range} · 현재 필터 기준. ${changes}규칙 추정 포함. 우선 검토 ${s.flagged.length}건.`:`SGO ${SOURCE_DATE} 기준 · 2026년 1~9월 · 주차장 내부 제외. ${changes}${rule}`};
}
export function reviewFigures(rows,filter){
 const s=reviewedSummary(rows,filter);
 return [reviewFigure(rows,filter,true,s),reviewFigure(rows,filter,false,s)];
}
export function reviewSummaryCSV(f){
 const row=(en,label,n,ratio,rule,ids)=>({원자료기준일:f.basis||SOURCE_DATE,검토범위:f.scope,사고유형:en,한글구분:label,건수:n,'구성비(%)':ratio??'',분모:f.denominator,분류기준:rule,보고번호:ids.join(';'),검토일:f.live?'':f.initial?SOURCE_DATE:REVIEW_DATE});
 return [...f.summaryItems.map(x=>row(x.en,x.label,x.count,x.percentage,f.initial?x.rule:[x.rule,x.fields,x.boundary].join(' '),x.ids)),row('Total','합계',f.denominator,f.denominator?'100.0':'',f.note,[])];
}
// Only the columns the report actually kept from the original SGO schema.
// No derived labels or fields specific to the other CSV schema are included.
function sourceFields(r){
 return r.sourceFields.filter(k=>Object.hasOwn(r.raw,k));
}
export function sourceCSV(s){
 return s.details.map(({r})=>Object.fromEntries(sourceFields(r).map(k=>[k,r.raw[k]])));
}
export function reviewEvidence(s,raw=false){
 return s.details.map(({r,c,key,initial,seven,previous,change,sub,reason,backing,actor,six,five,caution,status,group})=>({
   'Report ID':r.id,사고유형:type.get(key).en,'사고유형(한글)':type.get(key).label,재검토:key!==initial?'변경':'유지',
   '직전 8유형':type.get(initial).en,'기존 유형(한글)':type.get(initial).label,
   '직전 7유형':s.live?'':type.get(seven).en,'후진 주체':actor,'7유형 검토 이력':change,'7유형 재검토 전':type.get(previous)?.en||'',
   '세부 구분':sub,'분류 근거':reason,'확인 사항':caution,'기존 6유형':six,'최초 5유형':five,'후진 신고':backing?'예':'아니요',
   'ADS 접촉부위':c.sv.label,'상대차 접촉부위':c.cp.label,'사고 당시 ADS':r.decision==='include'?'운행 확인':r.decision==='non_ads'?'수동·원격·해제':'확인 불충분',
   검토범위:s.scope,원자료기준일:s.basis,검토일:s.live?'':REVIEW_DATE,경위버전:r.narrativeVersion,...(s.live?{분류출처:group,검토구분:status,분석경위:r.narrative}:{}),
   ...(raw?r.raw:{발생월:r.month,보고회사:r.company,보고버전:r.version,ADS움직임:c.svMovement.raw,상대차움직임:c.cpMovement.raw,Narrative:r.narrative})
 }));
}
export function reviewAudit(rows,filter){
 const s=reviewedSummary(rows,filter),ids=s.items.flatMap(x=>x.ids);
 const check=(name,actual,expected)=>({name,actual,expected,ok:actual===expected});
 const original=primaryItems(s).flatMap(t=>t.ids);
 return [check('기존 집계와 추가 분석의 보고번호 일치',new Set([...original,...ids]).size,s.total),
  check('기존 집계 건수',original.length,s.total),
  check('기존 집계의 후진 신고 건수',s.details.filter(x=>x.initial==='K').length,s.backing.length),
  check('차대차 8유형 검토표 보고번호 중복 없음',new Set(ids).size,s.total),
  check('차대차 8유형 합계',ids.length,s.total),
  check('차대차 8유형 검토 범위 대조',s.total+s.stale.length+s.extra.length,s.live?s.cars:rows.filter(r=>CAR.has(r.counterpart)&&index.has(r.id)).length),
  check('후진 신고와 원본 움직임 일치',s.details.filter(x=>x.backing!==[x.r.raw['SV Pre-Crash Movement'],x.r.raw['CP Pre-Crash Movement']].includes('Backing')).length,0),
  check('후진 신고별 최종 유형 대조',s.live?s.details.filter(x=>x.backing?!['A','X','K'].includes(x.key):x.key==='K').length:s.details.filter(x=>x.key!==(x.backing?(backingDecisions.get(x.r.id)?.key??'K'):x.seven)).length,0),
  check('후진 신고의 최종 유형 합계',s.finalBacking.length+s.crossing.length+s.other.length,s.backing.length),
  check('원본 후진 주체별 합계',s.byActor.reduce((n,t)=>n+t.count,0),s.backing.length),
  check('후진충돌 주체별 합계',s.finalActors.reduce((n,t)=>n+t.count,0),s.items.find(t=>t.key==='K').count),
  check('기존 7유형 재검토 이력 일치',s.changed.length,s.details.filter(x=>x.change==='유형 변경').length),
  check('차대차 8유형 기타 세부 근거',s.otherGroups.reduce((a,b)=>a+b[1],0),s.items.at(-1).count)];
}
function listButton(key,label,count){
 return `<button type="button" class="text-button" data-review-key="${key}" ${count?'':'disabled'} aria-label="${esc(label)} ${count}건 보기">${count}건</button>`;
}
function ruleExample(t,s){
 const selected=s.details.some(x=>x.r.id===t.example&&x.key===t.key);
 const example=selected?`<button class="text-button" type="button" data-record="${t.example}" aria-label="${esc(t.label)} 대표 보고 ${t.example} 원문 보기">보고 ${t.example} ↗</button>`:'<span>분류 예시</span>';
 return `<article class="vr-rule">
  <figure><img loading="lazy" decoding="async" src="./assets/vehicle-review/${t.key}.png" width="840" height="416" alt="${esc(t.alt)}"><figcaption>${example}</figcaption></figure>
  <div><h4>${esc(t.label)} <small lang="en">${esc(t.en)}</small></h4><p>${esc(t.rule)}</p>
  <p><strong>확인 항목</strong> ${esc(t.fields)}</p><p><strong>구분 기준</strong> ${esc(t.boundary)}</p></div>
 </article>`;
}
function backingBreakdown(s){
 if(!s.backing.length)return '';
 return `<div class="vr-backing">
 <div><strong>후진 신고 ${listButton('reported','후진 신고',s.backing.length)}</strong><span class="vr-arrow" aria-hidden="true">→</span>
 <span>후진충돌 ${listButton('K','후진충돌 유지',s.finalBacking.length)}</span>
 <span>교차충돌 ${listButton('crossing','후진 신고 중 교차충돌',s.crossing.length)}</span>
 <span>기타 ${listButton('other','후진 신고 중 기타',s.other.length)}</span></div>
 <p>양측 중 한쪽이라도 후진으로 신고한 건을 사고 경위와 대조했습니다. ${s.reassigned.length?`분류가 바뀐 ${listButton('reassigned','후진충돌에서 변경',s.reassigned.length)}의 근거를 확인할 수 있습니다.`:''}</p>
 </div>`;
}
function typeTable(s,initial){
 const items=initial?primaryItems(s):s.items;
 return `<div class="table-scroll"><table class="vr-grid" aria-label="${initial?'기존 8유형 집계':'사고 경위 반영 8유형'}"><thead><tr><th scope="col">사고유형</th><th scope="col">한글 구분</th>${initial?'':'<th scope="col" class="vr-delta">기존 대비</th>'}<th scope="col">건수</th><th scope="col">구성비</th></tr></thead><tbody>
 ${items.map(x=>{
  const delta=initial?0:x.count-s.details.filter(y=>y.initial===x.key).length;
  const change=delta?`<strong>${delta>0?'+':'−'}${Math.abs(delta)}건</strong>`:'<span aria-label="변동 없음">—</span>';
  return `<tr><th scope="row" lang="en">${esc(x.en)}</th><td>${esc(x.label)}</td>${initial?'':`<td class="vr-delta">${change}</td>`}<td>${listButton((initial?'base-':'')+x.key,(initial?'기존 ':'')+x.label,x.count)}</td><td><div class="vr-share"><span aria-hidden="true"><i style="width:${x.percentage??0}%"></i></span>${rate(x.count,s.total)}</div></td></tr>`;
 }).join('')}
 </tbody><tfoot><tr><th scope="row" colspan="${initial?2:3}">합계</th><td>${s.total}건</td><td>${s.total?'100.0%':'—'}</td></tr></tfoot></table></div>`;
}
export function sourceList(s,query='',page=0){
 const search=query.trim().toLowerCase(),size=5;
 const matched=search?s.details.filter(({r})=>[r.id,r.company].some(value=>value.toLowerCase().includes(search))):s.details;
 const last=Math.max(0,Math.ceil(matched.length/size)-1);
 const pos=Math.max(0,Math.min(last,page)),start=pos*size;
 const reports=matched.slice(start,start+size);
 return `<div class="table-scroll"><table class="vr-source-table" aria-label="SGO 신고 원자료"><thead><tr><th>보고번호</th><th>버전</th><th>사고 월</th><th>보고 회사</th><th>자율차 움직임</th><th>상대차 움직임</th></tr></thead>
 <tbody>${reports.map(({r})=>`<tr><td><button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button></td>${['Report Version','Incident Date','Reporting Entity','SV Pre-Crash Movement','CP Pre-Crash Movement'].map(k=>`<td>${esc(r.raw[k]||'—')}</td>`).join('')}</tr>`).join('')||'<tr><td colspan="6">해당하는 보고가 없습니다.</td></tr>'}</tbody></table></div>
 <div class="vr-source-pages"><span aria-live="polite">${matched.length?`${start+1}–${start+reports.length} / ${matched.length}건`:'0건'}</span>
 <button type="button" data-vr-page="${pos-1}" ${pos?'':'disabled'} aria-label="원자료 이전 쪽">이전</button>
 <button type="button" data-vr-page="${pos+1}" ${pos<last?'':'disabled'} aria-label="원자료 다음 쪽">다음</button></div>`;
}
function sourceDialog(s,key){
 const t=type.get(key);if(!t)return '';
 const group=s.details.filter(x=>x.initial===key);if(!group.length)return '';
 return `<header class="dialog-header"><div><div class="eyebrow">SGO ${esc(s.basis)} · 기존 집계</div><h2 id="record-title">기존 ${esc(t.label)} ${group.length}건</h2></div><button data-close aria-label="상세 닫기">닫기 ×</button></header>
 <div class="dialog-content" data-review-list><p class="data-help">${esc(beforeRules[key]||t.rule)} 보고번호를 누르면 신고 원문을 볼 수 있습니다.</p>
 <div class="table-scroll"><table class="vr-evidence"><thead><tr><th>보고번호</th><th>자율차 움직임</th><th>상대차 움직임</th><th>접촉 부위 · 자율차 / 상대차</th></tr></thead><tbody>
 ${group.map(({r,c})=>`<tr><td><button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button></td><td>${esc(r.raw['SV Pre-Crash Movement'])}</td><td>${esc(r.raw['CP Pre-Crash Movement'])}</td><td>${esc(c.sv.label)} / ${esc(c.cp.label)}</td></tr>`).join('')}</tbody></table></div></div>`;
}
export function sourceRecord(s,id){
 const x=s.details.find(x=>x.r.id===id);if(!x)return '';
 const r=x.r,fields=sourceFields(r);
 const table=keys=>`<table><tbody>${keys.map(k=>`<tr><th scope="row">${esc(k)}</th><td>${esc(r.raw[k])}</td></tr>`).join('')}</tbody></table>`;
 return `<header class="dialog-header"><div><div class="eyebrow">SGO 원자료 · ${esc(s.basis)}</div><h2 id="record-title">${esc(r.id)} · v${esc(r.version)} · ${esc(r.company)}</h2></div><button data-close aria-label="원문 닫기">닫기 ×</button></header>
 <div class="dialog-content"><h3>SGO 신고 항목</h3>
 ${table(['Incident Date','Roadway Type','Crash With','SV Pre-Crash Movement','CP Pre-Crash Movement',...fields.filter(k=>/^(SV|CP) Contact Area - /.test(k)&&r.raw[k]==='Y')])}
 <h3>사고 경위 원문 · Narrative</h3><div class="narrative">${esc(r.raw.Narrative)}</div>
 <details><summary>보존된 원자료 ${fields.length}개 항목 전체 보기</summary>${table(fields)}</details>
 ${s.live&&r.narrativeVersion!==r.version?`<h3>분석 경위 · v${esc(r.narrativeVersion)}</h3><div class="narrative">${esc(r.narrative)}</div>`:''}
 <div class="vr-interpretation">${s.live?`<p>${esc(x.group)} · ${esc(x.status)} · ${esc(r.month)}</p>`:''}<h3>추가 분석 · ${esc(type.get(x.key).label)} (${esc(type.get(x.key).en)})</h3>
 <p><strong>기존 집계</strong> ${esc(type.get(x.initial).label)} &nbsp; → &nbsp; <strong>경위 반영</strong> ${esc(type.get(x.key).label)}</p>
 <p>${esc(x.sub)} · ${esc(x.reason)}</p>${x.caution?`<p class="data-help">확인 사항 · ${esc(x.caution)}</p>`:''}</div></div>`;
}
export function reviewedPanel(rows,filter,provided){
 if(!sourceReady&&filter.vehicleReview!=='live')return '<section id="vehicle-review" class="support-panel"><h3>SGO 검토 표본</h3><p>기준 자료를 확인하지 못해 비교표를 표시할 수 없습니다. 위의 SGO 집계는 계속 이용할 수 있습니다.</p></section>';
 const s=provided??reviewedSummary(rows,filter),updated=s.changed.length,disabled=s.total?'':'disabled';
 const fields=s.total?sourceFields(s.details[0].r).length:0;
 return `<div id="vehicle-review">
 <section class="support-panel vr-panel" aria-labelledby="vr-title">
 <div class="vr-head"><div><h3 id="vr-title">SGO 원자료 · 차대차 사고 보고</h3>
 <p>${s.live?`사고 발생월 ${s.range} · ${esc(s.basis)}`:`보존 표본 · 2026년 1~9월 · 주차장 내부 제외 · 원자료 기준일 ${SOURCE_DATE}`}</p></div>
 <label>분석 범위 <select id="vr-cohort"><option value="live"${s.live?' selected':''}>전체 자료 · 업로드 반영</option><option value="original"${!s.live&&!s.expanded?' selected':''}>기존 790건</option><option value="extended"${s.expanded?' selected':''}>추가 21건 포함 · 811건</option></select></label></div>
 ${s.live?`<p><strong>선택 사고 ${s.denominator.toLocaleString('ko-KR')}건 중 차대차 ${s.total.toLocaleString('ko-KR')}건</strong>입니다. 보행자, 고정물 등 ${s.denominator-s.total}건은 제외했습니다. 보고번호별 최신 버전과 중복 정리 결과를 반영합니다.</p>
 <div class="vr-live-actions"><button type="button" id="vr-add">SGO CSV 추가</button><input id="vr-add-file" type="file" accept=".csv,text/csv" hidden multiple><span>현재 자료와 합쳐 이 브라우저에서만 계산합니다. 새로고침하면 기본 자료로 돌아갑니다.</span></div>
 <p class="data-help">기존 790건과 811건은 9월까지의 비교용 표본입니다. 전체 자료를 선택하면 화면 상단의 사고 발생월, 회사, 운행 기준, 도로 필터를 따릅니다.</p>`:`<p>당시 신고 버전으로 보존한 ${s.scope} 중 상단 조건에 맞는 <strong>${s.total}건</strong>입니다. 원자료와 아래 두 집계에 같은 보고번호를 사용합니다. 최신 자료나 업로드한 CSV로 이 표본을 덮어쓰지 않습니다.</p>`}
 ${s.stale.length?`<p class="warning-banner">검토 당시 버전과 일치하지 않는 ${s.stale.length}건을 제외했습니다.</p>`:''}
 <div class="vr-source-tools"><label>원자료 검색 <input id="vr-search" type="search" placeholder="보고번호 또는 보고 회사" autocomplete="off" /></label>
 <button data-action="review-raw" ${disabled}>SGO 원자료 CSV${fields&&!s.live?' · '+fields+'개 항목':''}</button></div>
 <div id="vr-source-list">${sourceList(s)}</div>
 <p class="data-help">보고번호를 누르면 사고 경위와 원본 항목이 먼저 열립니다. 원자료 CSV에는 웹에 보존된 SGO 신고 항목만 담았습니다.</p>
 <h3 class="vr-before">기존 집계 · 후진 신고 우선</h3>
 <p>SGO 신고 항목을 바탕으로 리포트에서 분류한 8유형입니다. 한쪽이라도 사고 전 움직임을 Backing으로 신고하면 후진충돌에 포함합니다.</p>
 ${typeTable(s,true)}
 <div class="panel-actions"><button data-action="review-base-totals" ${disabled}>기존 집계 CSV</button><button data-action="review-base-pptx" ${disabled}>기존 8유형 PPTX</button><a href="#vehicle-analysis">추가 분석 보기 ↓</a></div>
 </section>
 <section class="support-panel vr-panel vr-analysis" id="vehicle-analysis" aria-labelledby="vr-analysis-title">
 <div class="vr-head"><div><h3 id="vr-analysis-title">추가 분석 · 사고 경위를 반영한 차대차 8유형</h3>
 <p>${s.live?`발생월 ${s.range} · 차대차 ${s.total.toLocaleString('ko-KR')}건 · 규칙 추정 포함`:`동일 표본 ${s.total}건 · 원자료 기준일 ${SOURCE_DATE} · 검토일 ${REVIEW_DATE}`}</p></div><a href="#vehicle-review">SGO 원자료 보기 ↑</a></div>
 ${s.live?`<div class="notice-strip">우선 검토 ${listButton('flagged','우선 검토',s.flagged.length)} · 신규 추정 ${listButton('added','신규 추정',s.details.filter(x=>x.auto).length)}<br>기존 판정은 원문과 버전이 일치할 때만 유지합니다. 새 신고는 사고 전 움직임, 접촉 부위, 영문 경위의 단서로 유형을 제안합니다. 숫자를 누르면 개별 근거를 확인할 수 있습니다.</div>`:''}
 ${backingBreakdown(s)}
 ${typeTable(s,false)}
 <p class="notice-strip">${esc(s.insight)}</p>
 <p class="data-help">${note} ${s.indirect.length?`보고 차량의 직접 접촉을 확인하기 어려운 ${listButton('indirect','직접 접촉 미확인',s.indirect.length)}은 기타에 포함했습니다.`:''} 구성비는 반올림해 합계가 100%와 다를 수 있습니다.</p>
 <div class="panel-actions"><button data-action="review-totals">추가 분석 CSV</button><button data-action="review-evidence" ${s.total?'':'disabled'}>원자료와 추가 분석 근거 CSV</button><button data-action="review-pptx" ${s.total?'':'disabled'}>추가 분석 PPTX</button></div>
 <details class="vehicle-summary-rules"><summary>8유형별 사고 그림과 판정 기준 · 기타 세부 내역</summary>
 <p>사고 전 움직임(SV·CP Pre-Crash Movement), 두 차량의 접촉 부위(SV·CP Contact Area), 도로 유형(Roadway Type)을 사고 경위(Narrative)와 대조합니다. SV는 자율차, CP는 상대차입니다. ${s.live?'주차장과 주차 건물도 상단 도로 필터에 따라 포함합니다.':'주차장과 주차 건물 내부 신고는 제외하며 도로에서 진출입 차량과 부딪힌 사고는 포함합니다.'}</p>
 <p>연쇄 사고는 자율차와 직접 접촉한 시점을 우선합니다. 접촉 부위만으로 손상이나 과실을 판단할 수 없습니다.</p>
 <p class="data-help">흰색은 자율차, 파란색은 상대차입니다. 화살표는 이동 방향, 주황색 원은 접촉 지점입니다. 그림은 실제 보고를 바탕으로 그린 개략도입니다. 현재 선택 범위에 있는 대표 보고번호를 누르면 원문이 열립니다.</p>
 <div class="vr-rules">${TYPES.map(t=>ruleExample(t,s)).join('')}</div>
 ${s.otherGroups.length?`<h4>기타 ${s.items.at(-1).count}건의 세부 내역</h4><ul class="vr-other">${s.otherGroups.map(([k,n])=>`<li>${esc(k)} ${n}건</li>`).join('')}</ul>`:''}
 ${s.live?'':`<p>후진 분리 전 7유형 재검토 기록 · 기존 ${s.base}건 중 유형 변경 ${listButton('changes','유형 변경',updated)} · 근거 보완 ${listButton('notes','근거 보완',s.clarified.length)}</p>`}
 <p>차량별 보고를 세므로 같은 사고가 두 번 이상 보고될 수 있습니다. 이 표의 비율은 상단 필터에 남은 검토 보고를 기준으로 하며, 히트맵이나 사용자 선택 기타 묶기의 영향을 받지 않습니다.</p></details></section></div>`;
}
export function reviewDialog(s,key){
 if(key.startsWith('base-'))return sourceDialog(s,key.slice(5));
 const history=key==='changes'||key==='notes';
 const groups={
  flagged:['우선 검토',s.flagged],added:['신규 추정',s.details.filter(x=>x.auto)],
  changes:['기존 7유형 변경',s.changed],notes:['기존 7유형 근거 보완',s.clarified],
  indirect:['직접 접촉 미확인',s.indirect],reported:['후진 신고 전체',s.backing],
  reassigned:['후진충돌에서 변경',s.reassigned],crossing:['후진 신고 중 교차충돌',s.crossing],other:['후진 신고 중 기타',s.other]
 };
 const [label,rows]=Object.hasOwn(groups,key)?groups[key]:[type.get(key)?.label,s.details.filter(x=>x.key===key)];
 if(!label||!rows.length)return '';
 return `<header class="dialog-header"><div><div class="eyebrow">추가 분석 · ${s.scope}</div><h2 id="record-title">${esc(label)} ${rows.length}건</h2></div><button data-close aria-label="상세 닫기">닫기 ×</button></header>
 <div class="dialog-content" data-review-list><p class="data-help">보고번호를 누르면 원문을 볼 수 있습니다. 접촉부위와 움직임은 자율차, 상대차 순서로 표시합니다.</p>
 <div class="table-scroll"><table class="vr-evidence"><thead><tr><th>보고번호</th><th>${history?'7유형 재검토 이력':'기존 집계 → 추가 분석'}</th><th>접촉부위와 움직임</th><th>분류 근거</th></tr></thead><tbody>
 ${rows.map(x=>`<tr><td><button class="text-button" data-record="${esc(x.r.id)}">${esc(x.r.id)}</button><br>${esc(x.r.month)}</td><td>${history?`${esc(type.get(x.previous)?.label||'신규')} → ${esc(type.get(x.seven).label)}<br>현재 &nbsp;`:esc(type.get(x.initial).label)+' → '}<strong>${esc(type.get(x.key).label)}</strong><br>${esc(x.sub)}${s.live?`<br><small>${esc(x.group)} · ${esc(x.status)}</small>`:history?'':`<br><small>기존 7유형 · ${esc(type.get(x.seven).label)}</small>`}</td>
 <td>${esc(x.c.sv.label)} / ${esc(x.c.cp.label)}<br>${esc(x.c.svMovement.label)} / ${esc(x.c.cpMovement.label)}</td>
 <td>${x.actor?`<small>후진 신고 · ${esc(x.actor)}</small><br>`:''}${esc(x.reason)}${x.caution?`<br><strong>${esc(x.caution)}</strong>`:''}</td></tr>`).join('')}</tbody></table></div></div>`;
}
