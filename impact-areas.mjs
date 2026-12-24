import {book,classify,rate} from './impact.mjs?v=20261222.11';
import {contactAreas} from './scenario-review.mjs?v=20261125.27';

const fmt = n => n.toLocaleString('ko-KR');
// Looking down at a vehicle facing left. The right-hand side is at the top.
export const areaKeys = [
 ['Front Right','우측 전면','RF',26,154], ['Right','우측면','R',50,143], ['Rear Right','우측 후면','RR',74,148],
 ['Front','전면','Front',9,210], ['Rear','후면','Rear',91,210],
 ['Front Left','좌측 전면','LF',26,154], ['Left','좌측면','L',50,143], ['Rear Left','좌측 후면','LR',74,148],
 ['Top','상부'], ['Bottom','하부'], ['Unknown','불명'], ['blank','미기재']
];
const portion = (n,d) => d ? rate(n,d) : '—';
export function areaSummary(rows){
 const parts=areaKeys.map(([key,name,code,x,y],i)=>({key,name,code,x,y,i,rows:[]}));
 const multi=[],conflicts=[];
 for(const r of rows){
  const flags=contactAreas(r,'SV');
  let marked=0;
  for(const p of parts.slice(0,11)){
   if(!flags.includes(p.key))continue;
   p.rows.push(r);
   if(p.i<10)marked++;
  }
  if(!flags.length)parts[11].rows.push(r);
  if(marked>1)multi.push(r);
  if(marked&&classify(r).role===3)conflicts.push(r);
 }
 const marks=parts.slice(0,8).reduce((n,p)=>n+p.rows.length,0);
 return {n:rows.length,parts,marks,multi,conflicts};
}
export function damageSelection(rows,p){
 const cars=p.group?[]:rows.filter(r=>classify(r).g===0);
 const onlyCar=!p.group&&cars.length>0&&!p.damageAll;
 return {onlyCar,hasCars:!!cars.length,rows:onlyCar?cars:rows,label:onlyCar?'차대차':p.group?book.groups[p.group-1]:'선택 전체'};
}
export function areaCSV(summary,label,type){
 return summary.parts.map(p=>({
  충돌상대:label,사고유형:type,자율차부위:p.name,신고항목:p.i===11?'해당 부위 표시 없음':'SV Contact Area - '+p.key,
  부위별보고건수:p.rows.length,분모_선택보고건수:summary.n,비율:portion(p.rows.length,summary.n),집계방법:'보고별 동일 부위 1회, 여러 부위 중복 가능'
 }));
}

// Native SVG keeps the eight leader endpoints registered to the car at all sizes.
const half = `<path d="M221 175Q245 159 278 157L384 154Q505 149 632 155L742 156Q775 159 785 193" fill="none" stroke="#fff" stroke-width="3" opacity=".88"/>
 <path d="M232 177Q249 163 299 163L407 163 637 161 742 162Q761 160 774 179" fill="none" stroke="#859ea9" stroke-width="1.4"/>
 <path d="M224 187L236 179Q287 179 337 186L366 193" fill="none" stroke="#a0b7c1" stroke-width="1.5"/>
 <path d="M209 225Q210 185 239 173L265 167 241 184Q231 191 221 221Z" fill="#1d485e"/>
 <path d="M214 213Q221 179 249 175L233 187 220 215Z" fill="#faffff"/><path d="M216 202Q227 176 250 174" fill="none" stroke="#b9e7f6" stroke-width="4"/>
 <path d="M208 227L219 226 215 258H207Z" fill="#304c5a"/>
 <path d="M369 164Q420 155 534 155L625 157Q659 158 708 167L635 177Q533 169 435 177Z" fill="url(#sv-glass)" stroke="#5e7887" stroke-width="2"/>
 <path d="M374 164L428 173Q524 166 633 173L693 166Q555 150 374 164Z" fill="#5992a3" opacity=".42"/>
 <path d="M512 154L516 174M614 155L622 176" stroke="#102b40" stroke-width="8"/>
 <path d="M483 149V156M612 149V156M720 156L711 167" stroke="#7b909a" stroke-width="1.3"/>
 <path d="M355 161L368 154 379 127Q387 119 397 127L395 139 383 161Z" fill="#233e53"/>
 <path d="M367 155L382 126Q391 122 394 129L387 144Z" fill="url(#sv-paint)" stroke="#7892a1" stroke-width="1"/>
 <path d="M738 162Q771 161 785 194L789 220 779 218 769 186Z" fill="#a53043"/>
 <path d="M750 166Q779 176 783 211" stroke="#ff9e84" stroke-width="3" fill="none"/>
 <path d="M459 151h28M574 151h28" stroke="#859ca8" stroke-width="3.4" stroke-linecap="round"/>`;

export const vehicleArt = `<g class="sv-car">
 <path d="M201 260C201 176 226 148 287 145L390 142Q523 136 664 142L731 144C784 146 799 164 799 260S784 374 731 376L664 378Q523 384 390 378L287 375C226 372 201 344 201 260Z" fill="url(#sv-paint)" stroke="#7491a2" stroke-width="2.4"/>
 ${half}<g transform="translate(0 520) scale(1 -1)">${half}</g>
 <path d="M234 189Q271 181 349 190Q334 260 349 330Q277 338 234 331Q220 260 234 189Z" fill="url(#sv-roof)" stroke="#bdcfd9" stroke-width="1.5"/>
 <path d="M356 171Q332 260 356 349Q396 349 458 336Q443 260 458 184Q405 173 356 171Z" fill="url(#sv-glass)" stroke="#163246" stroke-width="4"/>
 <path d="M358 179Q403 181 448 190L444 212L350 251Q351 211 358 179" fill="#6595b1" opacity=".26"/>
 <path d="M641 182Q664 260 641 338L718 346Q746 260 718 174Z" fill="url(#sv-glass)" stroke="#173549" stroke-width="4"/>
 <path d="M652 190L712 183 717 206 658 235Z" fill="#679bb4" opacity=".25"/>
 <path d="M731 178Q754 260 731 342L765 341Q792 260 765 179Z" fill="url(#sv-roof)" stroke="#a3b8c6" stroke-width="1.5"/>
 <path d="M451 181Q537 172 642 181Q660 260 642 339Q536 348 451 339Q435 260 451 181Z" stroke="#b9cbd5" stroke-width="2" fill="url(#sv-paint)"/>
 <path d="M460 191Q535 182 634 190M460 329Q535 338 634 330" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
 <circle cx="544" cy="260" r="25" stroke="#a2bac6" stroke-width="2" fill="#e1ebf1"/>
 <circle cx="544" cy="260" r="19" fill="#fff"/><circle cx="544" cy="260" r="14" fill="url(#sv-glass)"/>
 <circle cx="544" cy="260" r="7" fill="#6abbbd"/><circle cx="541" cy="257" r="3" fill="#fff"/>
 </g>`;

function vehicle(parts,peak){
 const pins=parts.slice(0,8).map(({x,y,i,rows})=>{
  const edge=i===3||i===4,bot=i>4,px=edge?(i===3?201:799):x*10,py=edge?260:bot?520-y:y;
  const ink=rows.length&&rows.length===peak?'#006b65':rows.length?'#3a7298':'#9bafbd';
  return `<g class="sv-pin sv-point-${i}" style="color:${ink}">
   <path d="M${px} ${py} ${edge?'H'+(i===3?175:825):'V'+(bot?436:84)}" stroke="currentColor" stroke-width="1.7" vector-effect="non-scaling-stroke"/>
   <circle cx="${px}" cy="${py}" r="10.5" fill="white" stroke="currentColor" stroke-width="2.5"/><circle cx="${px}" cy="${py}" r="5" fill="currentColor"/></g>`
 }).join('');
 return `<svg class="sv-top" viewBox="0 0 1000 520" aria-hidden="true" focusable="false">
 <defs>
  <linearGradient id="sv-paint" x1="0" y1="0" x2="0" y2="1">
   <stop stop-color="#97adba"/><stop offset=".09" stop-color="#e6f0f4"/><stop offset=".24" stop-color="#fcfeff"/><stop offset=".75" stop-color="#e4edf3"/><stop offset=".9" stop-color="#c4d5df"/><stop offset="1" stop-color="#87a4b6"/>
  </linearGradient>
  <linearGradient id="sv-glass" x2=".35" y2="1">
   <stop stop-color="#132f46"/><stop offset=".44" stop-color="#204967"/><stop offset=".48" stop-color="#2b5872"/><stop offset=".87" stop-color="#133248"/><stop offset="1" stop-color="#0c263a"/>
  </linearGradient>
  <linearGradient id="sv-roof" x2="1" y2=".15"><stop stop-color="#d7e5ed"/><stop offset=".52" stop-color="#f6fbff"/><stop offset="1" stop-color="#d5e1e9"/></linearGradient>
 </defs>
 ${vehicleArt}${pins}</svg>`;
}

export function areaChart(rows,p){
 const scope=damageSelection(rows,p),s=areaSummary(scope.rows),peak=Math.max(...s.parts.slice(0,8).map(k=>k.rows.length));
 const title=scope.label==='선택 전체'?'자율차 주요 손상 부위':scope.label+' 사고 주요 손상 부위';
 const part=({name,code,i,x,rows})=>{
  const n=rows.length,pct=portion(n,s.n),isMain=i<8;
  const pos=i<3?'north':i<5?'side':'south';
  return `<button class="${isMain?'sv-label sv-'+pos+' sv-l'+i:'sv-more'}${isMain&&n&&n===peak?' sv-peak':''}" ${isMain?`style="--sv-x:${x}%"`:''} data-sv-part="${i}" ${n?'':'disabled'} aria-label="${name} ${fmt(n)}건 (${pct})">
   <span>${name}${code?` <small>${code}</small>`:''}</span>
   <strong>${fmt(n)}건</strong> <em>(${pct})</em></button>`;
 };
 return `<section class="sv-section" id="ip-damage" tabindex="-1" aria-labelledby="sv-title">
  <div class="sv-head"><div><h3 id="sv-title">${title}</h3>
  <p>자율차 기준 <b>사고 ${fmt(s.n)}건</b> <span>·</span> 8개 부위 표시 합계 <b>${fmt(s.marks)}회</b></p></div>
  <div class="sv-controls">${!p.group?`<div role="group" aria-label="손상 부위 집계 범위">
   <button data-sv-scope="car" aria-pressed="${scope.onlyCar}" ${scope.hasCars?'':'disabled'}>차대차만</button>
   <button data-sv-scope="all" aria-pressed="${!scope.onlyCar}">선택 전체</button></div>`:''}
   <button data-ip="areas" ${s.n?'':'disabled'}>부위별 CSV</button>
   <button data-ip="areas-ppt" title="차량 도형과 부위별 건수, 비율을 각각 편집할 수 있습니다." ${s.n?'':'disabled'}>편집용 PPTX</button></div></div>
  ${s.n?`<div class="sv-sheet">
   <div class="sv-map">${s.parts.slice(0,8).map(part).join('')}${vehicle(s.parts,peak)}</div>
   <div class="sv-supp">${s.parts.slice(8).map(part).join('')}</div></div>
   <p class="sv-notes">부위를 누르면 해당 보고와 사고 경위를 볼 수 있습니다. 각 비율은 사고 ${fmt(s.n)}건을 기준으로 계산합니다.
    ${s.multi.length?`<button data-sv-part="multi">복수 부위 ${fmt(s.multi.length)}건</button>은 부위마다 한 번씩 셉니다.`:''}
    <br>SGO의 자율차 접촉 부위(SV Contact Area)를 사용합니다. 접촉만 보고된 경우도 포함하며, 좌우는 차량의 진행 방향을 기준으로 합니다.
    ${s.conflicts.length?`<button data-sv-part="conflicts">비접촉 판정과 부위 신고가 다른 ${fmt(s.conflicts.length)}건</button>도 신고값대로 표시합니다.`:''}</p>`:
    '<p class="ip-empty">선택한 조건에 해당하는 보고가 없습니다.</p>'}
 </section>`;
}
