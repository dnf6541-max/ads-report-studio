import {pct} from './analysis.mjs?v=20261203.02';
import {HEATMAP_NOTE,REAR_END_NOTE} from './structured-collision.mjs?v=20261207.08';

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
 const cells=new Map(h.cells.map(c=>[c.key,c]));
 const cell=(x,y)=>{
  const c=cells.get(JSON.stringify([x.key,y.key])),color=heatColor(c.count,h.maxCount),percent=pct(c.count,h.total),label=`ADS ${x.label} / 상대차량 ${y.label}: ${num(c.count)}건, 전체 대비 ${percent}%`;
  const content=`<strong>${mode==='percent'?percent+'%':num(c.count)}</strong><small>${mode==='percent'?num(c.count)+'건':percent+'%'}</small>`;
  const props=`style="background:#${color.fill};color:#${color.text}" title="${esc(label)}"`;
  return `<td>${interactive?`<button type="button" class="heat-cell" data-heat-cell="${esc(c.key)}" aria-label="${esc(label)}" ${c.count?'':'disabled'} ${props}>${content}</button>`:`<span class="heat-cell" ${props}>${content}</span>`}</td>`;
 };
 return `<table class="movement-heatmap"><caption>가로(X): ADS 움직임 · 세로(Y): 상대차량 움직임</caption><thead><tr><th scope="col" class="heat-corner">상대차량 ↓<br>ADS →</th>${h.xAxis.map(x=>`<th scope="col" title="${esc(x.sources.map(s=>s||'미기재').join(' / '))}">${esc(x.label)}</th>`).join('')}${totals?'<th scope="col" class="heat-total">상대차 합계</th>':''}</tr></thead><tbody>${h.yAxis.map(y=>`<tr><th scope="row" title="${esc(y.sources.map(s=>s||'미기재').join(' / '))}">${esc(y.label)}</th>${h.xAxis.map(x=>cell(x,y)).join('')}${totals?`<td class="heat-total">${num(y.total)}</td>`:''}</tr>`).join('')}</tbody>${totals?`<tfoot><tr><th scope="row">ADS 합계</th>${h.xAxis.map(x=>`<td>${num(x.total)}</td>`).join('')}<td>${num(h.total)}</td></tr></tfoot>`:''}</table>`;
}
export function heatmapPanel(h,mode='count'){
 const peak=[...h.cells].sort((a,b)=>b.count-a.count)[0];
 return `<section class="movement-heatmap-panel" aria-labelledby="movement-heatmap-title"><div class="heatmap-heading"><div><h4 id="movement-heatmap-title">ADS·상대차량 움직임 히트맵</h4><p>${peak?`최다 조합: <b>ADS ${esc(peak.xLabel)} × 상대 ${esc(peak.yLabel)}</b> · ${num(peak.count)}건 (${pct(peak.count,h.total)}%)`:'선택한 범위에 자동차 상대 보고가 없습니다.'}</p></div><label>히트맵 표시<select id="heatmap-mode"><option value="count" ${mode==='count'?'selected':''}>건수 중심</option><option value="percent" ${mode==='percent'?'selected':''}>전체 대비 비율 중심</option></select></label></div><p class="data-help">색이 진할수록 보고 건수가 많습니다. 숫자를 누르면 접촉부위별 상황과 원문 보고를 확인합니다.</p><div class="heatmap-scroll" role="region" tabindex="0" aria-label="ADS 움직임과 상대차량 움직임 교차표"><div id="movement-heatmap-grid">${heatmapTable(h,{interactive:true,totals:true,mode})}</div></div><div class="heatmap-legend"><span>색상 기준: 건수</span><span>0</span><i aria-hidden="true"></i><span>${num(h.maxCount)}</span><span>합계 ${num(h.total)}건 · 후미추돌 표시 ${num(h.rearEndTotal)}건</span></div><p class="data-help">${esc(HEATMAP_NOTE)}<br>${esc(REAR_END_NOTE)}</p><div class="panel-actions"><button type="button" data-action="movement-heatmap-csv">히트맵 CSV</button><button type="button" data-action="movement-heatmap-pptx">히트맵 PPTX</button></div></section>`;
}
export function bindHeatmap(h,onMode){
 const select=document.getElementById('heatmap-mode');if(!select)return;
 select.onchange=()=>{onMode(select.value);document.getElementById('movement-heatmap-grid').innerHTML=heatmapTable(h,{interactive:true,totals:true,mode:select.value});};
}
