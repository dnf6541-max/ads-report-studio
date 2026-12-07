import {otherSituationKeys,situationItems,situationListRows,reportSituationType,movementHeatmap,USER_OTHER_KEY} from './structured-collision.mjs?v=20261207.12';
import {heatmapPanel} from './movement-heatmap.mjs?v=20261207.12';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n).toLocaleString('ko-KR');

export function groupingPanel(summary,filter,query='',heatmapMode='count',heatmapOpen=false){
 const selected=new Set(otherSituationKeys(filter)),group=situationItems(summary,filter).find(x=>x.key===USER_OTHER_KEY);
 return `<section class="support-panel collision-chooser" id="collision-chooser"><h3>사고 유형 세부 목록 · 기타 직접 선택</h3>
 <p>대표 유형에서는 <b>직진·정지 중 후미추돌</b>을 합산하고, 아래 목록에는 정지·직진의 세부 내역을 구분해 표시합니다. 통과·추월과 차로변경은 <b>통과·차로변경</b>으로 합산했습니다. 모든 유형을 건수순으로 보여주며, 체크한 유형만 보고자료에서 <b>기타 (사용자 선택)</b>로 합산합니다. 기재된 기타·미상은 원자료의 값입니다.</p>
 <div class="notice-strip">대표 ${num(situationItems(summary,filter).length)}개 유형 · 세부 ${num(summary.situations.length)}개 유형 · ${num(summary.total)}건 / 현재 적용: 기타 ${group?.members.length||0}개 유형 · ${num(group?.count||0)}건</div>
 ${heatmapPanel(movementHeatmap(summary,filter),heatmapMode,heatmapOpen)}
 <form id="collision-grouping-form"><div class="grouping-toolbar"><label>유형·움직임·보고번호 검색<input type="search" id="collision-situation-search" value="${esc(query)}" placeholder="예: 후진, 미기재, Passing, 보고번호"></label><button type="button" data-group-select="yes">검색 결과 전체 선택</button><button type="button" data-group-select="no">검색 결과 선택 해제</button><button type="button" id="collision-groups-clear">기타 선택 초기화</button></div>
 <div class="grouping-toolbar"><button type="submit" class="primary">선택 반영</button><span id="collision-draft-status" aria-live="polite"></span></div>
 <div class="situation-list-scroll"><table class="situation-list"><thead><tr><th>기타로 묶기</th><th>세부 사고 유형 · 접촉부위</th><th>건수</th><th>자동차 상대 대비</th><th>정보 상태 · 움직임 원값</th><th>사례</th></tr></thead><tbody>
 ${summary.situations.map((x,i)=>`<tr data-situation-row data-count="${x.count}" data-search="${esc([x.label,x.quality,...x.svSources,...x.cpSources,...x.ids].join(' ').toLowerCase())}"><td><input type="checkbox" name="collisionOther" id="situation-other-${i}" value="${esc(x.key)}" aria-label="기타로 묶기: ${esc(x.label)}" ${selected.has(x.key)?'checked':''}></td><td><label for="situation-other-${i}"><b>${esc(x.title)}</b><small>${esc(x.contactLabel)}</small></label>${reportSituationType(x,filter).key!==x.key?`<small>보고자료: ${esc(reportSituationType(x,filter).title)}</small>`:''}</td><td>${num(x.count)}</td><td>${summary.total?(100*x.count/summary.total).toFixed(1):'0.0'}%</td><td>${esc(x.quality)}<small>ADS: ${esc(x.svSources.map(v=>v||'미기재').join(' / '))}<br>상대: ${esc(x.cpSources.map(v=>v||'미기재').join(' / '))}</small></td><td><button type="button" class="text-button" data-situation="${esc(x.key)}">${x.count}건 확인</button></td></tr>`).join('')}
 </tbody></table></div><p id="collision-search-count" class="data-help"></p></form>
 <div class="panel-actions"><button data-action="situation-list-csv">전체 목록 CSV</button><button data-action="situation-report-csv">보고자료 집계 CSV</button><button data-action="situation-pptx">전체 유형 PPTX</button></div>
 <p class="data-help">차트·CSV·PPTX에 동일한 선택을 적용합니다. 항목이 많으면 차트와 PPTX를 여러 쪽으로 나눕니다. 선택은 이 브라우저에 저장되며 기간·회사·장소를 바꿔도 같은 유형에 적용됩니다. 새 유형은 자동으로 기타에 넣지 않습니다.</p></section>`;
}

export function bindGroupingPanel({summary,filter,onApply,onQuery}){
 const form=document.getElementById('collision-grouping-form');if(!form)return;
 const input=form.querySelector('#collision-situation-search'),rows=[...form.querySelectorAll('[data-situation-row]')],prior=otherSituationKeys(filter),current=new Set(summary.situations.map(x=>x.key));
 let clearAll=false;
 const update=()=>{
  const query=input.value.trim().toLowerCase();let shown=0,shownCount=0,checked=0,checkedCount=0;
  for(const row of rows){row.hidden=!row.dataset.search.includes(query);if(!row.hidden){shown++;shownCount+=+row.dataset.count;}if(row.querySelector('input').checked){checked++;checkedCount+=+row.dataset.count;}}
  form.querySelector('#collision-search-count').textContent=`검색 결과 ${shown}/${rows.length}개 유형 · ${num(shownCount)}건. 검색은 목록 표시만 바꾸며 분석 분모를 바꾸지 않습니다.`;
  form.querySelector('#collision-draft-status').textContent=`선택 대기 ${checked}개 유형 · ${num(checkedCount)}건 — 선택 반영 버튼으로 적용`;
 };
 input.oninput=()=>{onQuery(input.value);update();};
 form.onchange=update;
 form.querySelectorAll('[data-group-select]').forEach(button=>button.onclick=()=>{for(const row of rows)if(!row.hidden)row.querySelector('input').checked=button.dataset.groupSelect==='yes';update();});
 form.querySelector('#collision-groups-clear').onclick=()=>{clearAll=true;rows.forEach(row=>row.querySelector('input').checked=false);update();};
 form.onsubmit=e=>{e.preventDefault();const checked=[...new FormData(form).getAll('collisionOther')];onApply([...(clearAll?[]:prior.filter(key=>!current.has(key))),...checked]);};
 update();
}

export {situationListRows};
