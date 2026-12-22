import {VRU,reviewedList,vruDecision} from './vru.mjs?v=20261222.9';

export function vruRecord(r,esc){
 const d=vruDecision(r);
 if(!d)return '';
 return `<section class="vru-record"><strong>취약도로이용자 ${esc(d.status)}${d.key?' · '+VRU.get(d.key):''}</strong>
  <p>${esc(d.reason)}</p><small>신고 항목 ${esc(r.counterpart)} · ${d.basis} 기준</small></section>`;
}
export function vruPanel(rows,esc){
 const list=reviewedList(rows), included=list.filter(x=>x.key),excluded=list.filter(x=>x.status==='제외'),
   unmatched=list.filter(x=>x.status==='미대조'),indirect=included.filter(x=>x.status==='포함(비접촉)');
 const base=rows.filter(r=>VRU.has(r.counterpart)&&r.counterpart!=='Motorcycle').length;
 const items=xs=>xs.length?`<div class="table-scroll"><table><thead><tr><th>보고번호</th><th>발생월</th><th>신고 항목</th><th>판정</th><th>사고 경위와 근거</th></tr></thead><tbody>${xs.map(({r,key,status,reason})=>`<tr><td><button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button></td><td>${esc(r.month)}</td><td>${r.counterpart==='Motorcycle'?'Motorcycle':'Non-Motorist: Other'}</td><td><strong>${VRU.get(key)||status}</strong>${status==='포함(비접촉)'?'<br>비접촉':''}</td><td>${esc(reason)}</td></tr>`).join('')}</tbody></table></div>`:'';
 const section=(title,xs,open=false)=>xs.length?`<details ${open?'open':''}><summary>${title} ${xs.length}건</summary>${items(xs)}</details>`:'';
 return `<section id="vru-evidence" class="support-panel vru-evidence">
  <div class="vru-title"><h3>사고 경위로 확인한 취약도로이용자</h3><button data-action="vru-csv" ${list.length?'':'disabled'}>판정 근거 CSV (${list.length}건)</button></div>
  <p>선택 범위에서 보행자, 자전거, 스쿠터·스케이트보드로 직접 신고된 ${base}건과 경위로 확인한 ${included.length}건을 합쳐 <strong>${base+included.length}건</strong>입니다. 사고 한 건에 한 유형을 적용합니다.</p>
  <div class="definition-grid">${['Motorcycle','Non-Motorist: Other'].map(raw=>{
   const sub=list.filter(x=>x.r.counterpart===raw),n=sub.filter(x=>x.key).length;
   const parts=[...VRU].map(([k,label])=>[label,sub.filter(x=>x.key===k).length]).filter(x=>x[1]).map(([l,c])=>l+' '+c+'건');
   return `<article><h4>${raw} · ${sub.length}건 중 ${n}건 포함</h4><p>${parts.join(', ')||'해당 이용자 없음'}</p></article>`
  }).join('')}<article><h4>이용자가 관여한 사고</h4><p>탑승 또는 주행 정황과 접촉 순서를 대조했습니다. 제동 중 넘어진 비접촉 사고도 포함합니다. 무인 차체만 닿거나 공구로 차량을 친 경우는 제외합니다.</p></article></div>
  <p class="data-help">보고번호를 누르면 원문과 판정 근거를 확인할 수 있습니다. 제외한 사고도 전체 통계와 원신고 분류에 남습니다.</p>
  ${section('VRU 집계에서 제외',excluded,true)}${section('비접촉 사고로 포함',indirect,true)}${section('이륜차 신고 중 접촉 사고로 포함',included.filter(x=>x.r.counterpart==='Motorcycle'&&!indirect.includes(x)))}${section('기타 비자동차 신고 중 접촉 사고로 포함',included.filter(x=>x.r.counterpart!=='Motorcycle'))}
  ${section('신규 또는 변경으로 원문 미대조',unmatched,true)}
 </section>`
}
