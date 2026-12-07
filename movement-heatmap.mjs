import {HEATMAP_NOTE,REAR_END_NOTE,HEATMAP_STORAGE,LEGACY_HEATMAP_STORAGE,heatmapSelection,heatmapSelectionNote,heatmapRatio,heatmapPercent,MOVEMENT_DEFINITIONS} from './structured-collision.mjs?v=20261207.13';

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n).toLocaleString('ko-KR');

// A common linear scale is retained across all filters' displayed cells/pages.
export function heatColor(count,max){
 if(!count||!max)return {fill:'F6F8F9',text:'637D8B'};
 const t=Math.max(0,Math.min(1,count/max)),start=[236,247,245],end=[15,108,99];
 return {fill:start.map((a,i)=>Math.round(a+(end[i]-a)*t).toString(16).padStart(2,'0')).join('').toUpperCase(),text:t>.52?'FFFFFF':'193D50'};
}
export function heatmapTable(h,{interactive=false,totals=false,mode='count'}={}){
 if(!h.total)return '<div class="empty-report"><h3>해당 범위의 자동차 상대 보고가 없습니다.</h3></div>';
 if(!h.xAxis.length||!h.yAxis.length)return '<div class="empty-report"><h3>표시할 움직임 항목이 없습니다.</h3><p>표시 항목 선택에서 체크하거나 전체 복원을 눌러 주세요.</p></div>';
 const cells=new Map(h.cells.map(c=>[c.key,c]));
 const cell=(x,y)=>{
  const key=JSON.stringify([x.key,y.key]),c=cells.get(key);
  if(!c)return `<td>${interactive?`<button type="button" class="heat-cell heat-excluded" data-heat-restore="${esc(key)}" aria-label="다시 표시: ADS ${esc(x.label)} / 상대차량 ${esc(y.label)}">제외됨<small>클릭해 복원</small></button>`:'<span class="heat-cell heat-excluded">제외</span>'}</td>`;
  const color=heatColor(c.count,h.maxCount),percent=heatmapPercent(c.count,h),label=`ADS ${x.label} / 상대차량 ${y.label}: ${num(c.count)}건, ${heatmapRatio(h).label} ${percent}`;
  const content=`<strong>${mode==='percent'?percent:num(c.count)}</strong><small>${mode==='percent'?num(c.count)+'건':percent}</small>`;
  const props=`style="background:#${color.fill};color:#${color.text}" title="${esc(label)}"`;
  return `<td>${interactive?`<button type="button" class="heat-cell" data-heat-cell="${esc(c.key)}" aria-label="${esc(label)}" ${c.count?'':'disabled'} ${props}>${content}</button>`:`<span class="heat-cell" ${props}>${content}</span>`}</td>`;
 };
 return `<table class="movement-heatmap"><caption>가로(X): ADS 움직임 · 세로(Y): 상대차량 움직임</caption><thead><tr><th scope="col" class="heat-corner">상대차량 ↓<br>ADS →</th>${h.xAxis.map(x=>`<th scope="col" title="${esc(MOVEMENT_DEFINITIONS[x.key]||x.sources.map(s=>s||'미기재').join(' / '))}">${esc(x.label)}</th>`).join('')}${totals?'<th scope="col" class="heat-total">상대차 표시 합계</th>':''}</tr></thead><tbody>${h.yAxis.map(y=>`<tr><th scope="row" title="${esc(MOVEMENT_DEFINITIONS[y.key]||y.sources.map(s=>s||'미기재').join(' / '))}">${esc(y.label)}</th>${h.xAxis.map(x=>cell(x,y)).join('')}${totals?`<td class="heat-total">${num(y.total)}</td>`:''}</tr>`).join('')}</tbody>${totals?`<tfoot><tr><th scope="row">ADS 표시 합계</th>${h.xAxis.map(x=>`<td>${num(x.total)}</td>`).join('')}<td>${num(h.visibleTotal??h.total)}</td></tr></tfoot>`:''}</table>`;
}
export function heatmapOptions(h,open=false){
 const selection=heatmapSelection(h.selection),axis=(list,name,label)=>`<fieldset><legend>${label}</legend><div class="heat-axis-tools"><button type="button" data-heat-axis="${name}" data-heat-check="yes">전체 선택</button><button type="button" data-heat-axis="${name}" data-heat-check="no">전체 해제</button></div><div class="heat-axis-choices">${list.map((a,i)=>`<label for="${name}-${i}" title="${esc(MOVEMENT_DEFINITIONS[a.key]||a.sources.map(s=>s||'미기재').join(' / '))}"><input id="${name}-${i}" type="checkbox" name="${name}" value="${esc(a.key)}" ${selection[name].includes(a.key)?'':'checked'}><span>${esc(a.label)}<small>${num(a.total)}건 · ${esc(a.sources.map(s=>s||'미기재').join(' / '))}</small></span></label>`).join('')}</div></fieldset>`;
 return `<details id="heatmap-options" class="heatmap-options" ${open?'open':''}><summary>표시 항목 선택 · ADS 원항목 ${h.allXAxis.filter(a=>!selection.heatmapExcludeX.includes(a.key)).length}/${h.allXAxis.length} · 상대차 원항목 ${h.allYAxis.filter(a=>!selection.heatmapExcludeY.includes(a.key)).length}/${h.allYAxis.length}</summary><p class="data-help">체크한 움직임만 표시합니다. 체크를 해제하고 ‘히트맵 선택 적용’을 누르세요. 각 항목의 건수는 제외 전 기준입니다.</p><form id="heatmap-selection-form"><label class="heat-turn-option"><input type="checkbox" name="heatmapMergeTurns" ${selection.heatmapMergeTurns?'checked':''}><span>좌·우회전을 ‘회전’으로 합쳐 보기<small>유턴은 별도 표시. 아래 선택·제외는 원래 움직임별로 적용한 뒤 합산하며, 숫자를 누르면 원래 회전 방향을 확인할 수 있습니다.</small></span></label><div class="heat-axis-grid">${axis(h.allXAxis,'heatmapExcludeX','가로축 · ADS 움직임')}${axis(h.allYAxis,'heatmapExcludeY','세로축 · 상대차량 움직임')}</div><div class="panel-actions"><button type="submit" class="primary">히트맵 선택 적용</button><button type="button" data-action="heatmap-reset">히트맵 전체 복원</button><span id="heatmap-selection-draft" role="status"></span></div></form>${h.excludedCells.length?`<div class="heat-hidden-cells"><b>개별 제외한 조합</b>${h.excludedCells.map(c=>`<button type="button" data-heat-restore="${esc(c.key)}">ADS ${esc(c.xLabel)} × 상대 ${esc(c.yLabel)} · ${num(c.count)}건 — 복원</button>`).join('')}</div>`:''}<p class="data-help">선택은 이 브라우저에 저장됩니다. 기간·회사·장소를 바꿔도 유지되며, 새로운 움직임 항목은 기본으로 표시합니다.</p><div class="heat-movement-definitions">${Object.values(MOVEMENT_DEFINITIONS).map(t=>`<p>${esc(t)}</p>`).join('')}<a href="https://static.nhtsa.gov/odi/ffdd/sgo-2021-01/SGO-2021-01_Data_Element_Definitions.pdf" target="_blank" rel="noopener noreferrer">NHTSA SGO 움직임 정의 · SV/CP Pre-Crash Movement</a></div></details>`;
}
export function heatmapPanel(h,mode='count',open=false){
 const ratio=heatmapRatio(h);
 const peak=[...h.cells].filter(c=>c.count).sort((a,b)=>b.count-a.count)[0];
 return `<section class="movement-heatmap-panel" aria-labelledby="movement-heatmap-title"><div class="heatmap-heading"><div><h4 id="movement-heatmap-title">ADS·상대차량 움직임 히트맵</h4><p>${peak?`최다 표시 조합: <b>ADS ${esc(peak.xLabel)} × 상대 ${esc(peak.yLabel)}</b> · ${num(peak.count)}건 (${ratio.label} ${heatmapPercent(peak.count,h)})`:'표시할 보고가 없습니다. 표시 항목 선택을 확인해 주세요.'}</p></div><div class="heatmap-controls"><label>비율 기준<select id="heatmap-percent-basis"><option value="all" ${ratio.key==='all'?'selected':''}>전체 사고 대비</option><option value="visible" ${ratio.key==='visible'?'selected':''}>표시된 사고 대비</option></select></label><label>히트맵 표시<select id="heatmap-mode"><option value="count" ${mode==='count'?'selected':''}>건수 중심</option><option value="percent" ${mode==='percent'?'selected':''}>비율 중심</option></select></label></div></div>${heatmapOptions(h,open)}<p class="notice-strip">${esc(heatmapSelectionNote(h))}</p><p class="data-help">같은 움직임이면 접촉부위가 달라도 합산합니다. 색이 진할수록 보고 건수가 많습니다. 숫자를 누르면 접촉부위별 상황과 원문 보고를 확인하거나 해당 조합만 제외할 수 있습니다.</p><div class="heatmap-scroll" role="region" tabindex="0" aria-label="ADS 움직임과 상대차량 움직임 교차표"><div id="movement-heatmap-grid">${heatmapTable(h,{interactive:true,totals:true,mode})}</div></div><div class="heatmap-legend"><span>색상 기준: 건수</span><span>0</span><i aria-hidden="true"></i><span>${num(h.maxCount)}</span><span>표시 합계 ${num(h.visibleTotal??h.total)}건 · 표시된 후미추돌 ${num(h.rearEndTotal)}건</span></div><p class="data-help">${esc(HEATMAP_NOTE)}<br>${esc(REAR_END_NOTE)}</p><div class="panel-actions"><button type="button" data-action="movement-heatmap-csv">히트맵 CSV</button><button type="button" data-action="movement-heatmap-pptx">히트맵 PPTX</button></div></section>`;
}
export function readHeatmapSelection(storage){
 try{
  const current=storage.getItem(HEATMAP_STORAGE);
  if(current!=null)return heatmapSelection(JSON.parse(current));
  // Keep earlier exclusions, while applying the new combined-turn default once.
  return heatmapSelection({...JSON.parse(storage.getItem(LEGACY_HEATMAP_STORAGE)||'{}'),heatmapMergeTurns:true});
 }catch{return heatmapSelection();}
}
export function saveHeatmapSelection(storage,selection){
 try{storage.setItem(HEATMAP_STORAGE,JSON.stringify(heatmapSelection(selection)));return true;}catch{return false;}
}
export function bindHeatmap(h,{onMode,onApply,onToggle,onBasis}){
 const select=document.getElementById('heatmap-mode');if(!select)return;
 select.onchange=()=>{onMode(select.value);document.getElementById('movement-heatmap-grid').innerHTML=heatmapTable(h,{interactive:true,totals:true,mode:select.value});};
 const basis=document.getElementById('heatmap-percent-basis');basis.onchange=()=>onBasis({...heatmapSelection(h.selection),heatmapPercentBasis:basis.value});
 const details=document.getElementById('heatmap-options'),form=document.getElementById('heatmap-selection-form');
 details.ontoggle=()=>onToggle(details.open);
 const update=()=>{document.getElementById('heatmap-selection-draft').textContent=`선택 대기: ADS ${form.querySelectorAll('[name="heatmapExcludeX"]:checked').length}개 · 상대차 ${form.querySelectorAll('[name="heatmapExcludeY"]:checked').length}개`;};
 form.onchange=update;
 form.querySelectorAll('[data-heat-axis]').forEach(button=>button.onclick=()=>{form.querySelectorAll(`input[name="${button.dataset.heatAxis}"]`).forEach(input=>{input.checked=button.dataset.heatCheck==='yes';});update();});
 form.onsubmit=e=>{e.preventDefault();const draft=heatmapSelection(h.selection);draft.heatmapMergeTurns=form.querySelector('[name="heatmapMergeTurns"]').checked;for(const [key,axes] of [['heatmapExcludeX',h.allXAxis],['heatmapExcludeY',h.allYAxis]]){const current=new Set(axes.map(a=>a.key));draft[key]=[...draft[key].filter(k=>!current.has(k)),...[...form.querySelectorAll(`input[name="${key}"]`)].filter(input=>!input.checked).map(input=>input.value)];}onApply(draft);};
}
