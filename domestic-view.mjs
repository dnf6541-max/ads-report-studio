import {DOMESTIC as d, domesticAudit, domesticFigures} from './domestic-data.mjs?v=20261222.1';
import {contact,road,target,speed,profiles,modes,labels,regionLabels,share,sum,usSample,direction,movement} from './domestic-breakdown.mjs?v=20261222.1';

const {ads:a,general:g}=profiles;
const name=k=>k==='all'?'전체 사고':labels[k]+'모드';
const pctText=(x,base)=>`${x}건 · ${share(x,base)}`;
const official=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
const chartSource=(f)=>f.sourceUrls.map((url,i)=>official(url,f.charts?`원본 그림 ${f.charts[i]}`:['한국 위원회 통계','미국 NHTSA SGO'][i])).join('　');

// Coordinates are anatomical positions in the source legend, not travel paths.
const locations=[
 [5,208,84,136,64],[0,266,69,266,24],[4,324,84,396,64],
 [3,195,210,132,200],[2,337,210,400,200],
 [7,209,334,136,329],[1,266,348,266,383],[6,323,334,396,329]
];
function tone(p){return p>=.2?'#b74d2d':p>=.1?'#bf741f':p>=.05?'#107875':'#45697c'}
function car(){
 const flank=`<rect x="192" y="109" width="13" height="52" rx="5" fill="#254556"/>
 <rect x="192" y="263" width="13" height="50" rx="5" fill="#254556"/>
 <path d="M207 153 Q177 150 181 165 L203 171" fill="#9cb8bf" stroke="#587c8b" stroke-width="2"/>`;
 const glass=`<path d="M206 147 L219 174 220 248 206 273Z" fill="#35596a"/>
 <path d="M206 207 L219 207" stroke="#bfd3d7" stroke-width="6"/>
 <path d="M208 110 Q211 80 244 83 L236 95Z" fill="#fff" stroke="#829fa9" stroke-width="2"/>
 <path d="M210 316L239 328 239 335 Q211 336 210 316" fill="#b94c35"/>
 <path d="M216 123 Q222 101 237 99" stroke="#8cabb3" fill="none" stroke-width="2"/>`;
 const mirror=s=>s+`<g transform="translate(532 0) scale(-1 1)">${s}</g>`;
 return `${mirror(flank)}
 <path d="M201 308L199 141 Q199 92 215 81 Q231 70 266 70 Q301 70 317 81 Q333 92 333 141 L331 308 Q330 343 303 345 Q266 350 229 345 Q202 343 201 308Z" fill="#d9e7ea" stroke="#7799a7" stroke-width="2.5"/>
 <path d="M207 134 Q266 108 325 134 L311 175 Q266 159 221 175Z" fill="#315463"/>
 <path d="M221 252 Q266 266 311 252 L322 294 Q266 312 210 294Z" fill="#466978"/>
 <rect x="226" y="176" width="80" height="74" rx="14" fill="#eaf3f5" stroke="#acc5cc" stroke-width="2"/>
 <path d="M266 235V192 M250 208L266 191 282 208" stroke="#267675" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="6"/>
 ${mirror(glass)}`;
}
export function vehicleMap(mode='ads',standalone=false){
 const v=profiles[mode],title=`${name(mode)} ${v.total}건의 충돌부위`;
 const marks=locations.map(([i,cx,cy,x,y])=>{
  const count=v.parts[i],p=count/v.total,color=tone(p),offset=x===266?0:x<266?10:-10;
  const anchor=x===266?'middle':x<266?'end':'start';
  return `<g><title>${contact.labels[i]} ${pctText(count,v.total)}</title>
   <path d="M${cx} ${cy} L${x+offset} ${y+(x===266?(y<100?30:-17):9)}" fill="none" stroke="#91abb4" stroke-width="2"/>
   <circle cx="${cx}" cy="${cy}" r="${(6+Math.sqrt(p)*17).toFixed(1)}" fill="${color}" stroke="#fff" stroke-width="3"/>
   <text x="${x}" y="${y}" text-anchor="${anchor}" fill="#375666" font-size="17" font-weight="600">${contact.labels[i]}</text>
   <text x="${x}" y="${y+23}" text-anchor="${anchor}" fill="${color}" font-size="18.5" font-weight="700">${count}건 · ${share(count,v.total)}</text></g>`;
 }).join('');
 const h=standalone?536:420;
 return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}" width="532" height="${h}" viewBox="0 0 532 ${h}" font-family="Arial, Malgun Gothic, Noto Sans CJK KR, sans-serif">
  <title>${title}</title><rect width="532" height="${h}" fill="white"/>
  ${standalone?`<text x="266" y="31" text-anchor="middle" font-size="20" font-weight="700" fill="#193d50">${title}</text>`:''}
  <g transform="translate(0 ${standalone?45:0})">${car()}${marks}</g>
  ${standalone?`<g text-anchor="middle" font-size="14" fill="#476775"><text x="266" y="490">${extraText(v)}</text><text x="266" y="516">자율주행자동차 사고조사위원회 · ${d.period}</text></g>`:''}
 </svg>`;
}
const extraText=v=>`내부충돌 ${v.parts[8]}건 · 상부 ${v.parts[10]}건 · 충돌 없음 ${v.parts[9]}건`;
function annualPlot(){
 const max=Math.max(...d.annual.map(x=>x.count));
 return `<div class="kr-annual"><div class="kr-legend"><span>자율주행</span><span>일반주행</span></div>
 ${d.annual.map(v=>`<div class="kr-annual-row"><span>${v.year}${v.year===2026?' 1~9월':''}</span><div class="kr-track" role="img" aria-label="자율주행 ${v.ads}건, 일반주행 ${v.general}건">
 <i style="width:${v.ads*100/max}%">${v.ads>=9?v.ads:''}</i><i style="width:${v.general*100/max}%">${v.general>=9?v.general:''}</i></div><b>${v.count}건</b></div>`).join('')}</div>`;
}
export function domesticSlide(insights){
 return `<div class="kr-slide"><div class="kr-metrics">${d.highlights.map(x=>`<div><span>${x.label}</span><strong>${x.pct}</strong><small>${x.count}건</small></div>`).join('')}</div>
 <div class="kr-summary">
  <section><h3>연도별 사고 <span>전체 ${d.total}건</span></h3>${annualPlot()}
   <p>2026년 9월까지 ${d.annual.at(-1).count}건으로 전년도 연간 ${d.annual.at(-2).count}건을 넘었습니다. 두 모드에서 각각 ${d.annual.at(-1).ads}건이 발생했습니다.</p></section>
  <section><h3>충돌부위 <span>자율주행 ${d.ads}건</span></h3>${vehicleMap()}<div class="kr-extra">${extraText(a)}</div></section>
  ${insights}
 </div></div>`;
}
const topics=[
 ['contact','충돌부위'],['environment','속도·발생환경'],['movement','사고 직전 거동'],
 ['harm','피해·충돌대상'],['trend','발생 추이'],['compare','한미 비교·해석']
];
const figures=Object.fromEntries(domesticFigures().map(f=>[f.id.replace(/^domestic-/,''),f]));
const table=(columns,rows)=>`<div class="table-scroll"><table><thead><tr>${columns.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>
 ${rows.map(row=>`<tr>${row.map((v,i)=>i?`<td>${v}</td>`:`<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
function detail(id,open=false){
 const f=figures[id];
 return `<details class="kr-detail" ${open?'open':''}><summary>${f.title}</summary><p>${f.insight}</p>
 ${table(f.columns,f.rows)}<small>${f.note}　${chartSource(f)}</small></details>`;
}
const lead=(title,text)=>`<div class="kr-lead"><h4>${title}</h4><p>${text}</p></div>`;
const metric=(label,count,n)=>`<div><span>${label}</span><strong>${share(count,n)}</strong><small>${count} / ${n}건</small></div>`;
function pairBars(rows,baseA=d.ads,baseG=d.general){
 return `<div class="kr-pairs"><div class="kr-legend"><span>자율주행 ${baseA}건</span><span>일반주행 ${baseG}건</span></div>
 ${rows.map(([k,x,y])=>`<div class="kr-pair"><b>${k}</b><div>${[x,y].map((v,i)=>{
 const n=i?baseG:baseA;
 return `<div aria-label="${i?'일반주행':'자율주행'} ${pctText(v,n)}"><div class="kr-track"><i style="width:${share(v,n)}"></i></div><span>${pctText(v,n)}</span></div>`;
 }).join('')}</div></div>`).join('')}</div>`;
}
function mapBody(mode){
 const v=profiles[mode];
 return `<figure>${vehicleMap(mode)}<figcaption>${extraText(v)}<br>차량의 앞이 위쪽입니다. 점이 클수록 구성비가 높습니다.</figcaption></figure>
 <div class="kr-region"><p>${name(mode)} · ${v.total}건</p><h4>전면부 ${v.regions[0]}건 중 양 모서리 ${v.corners}건</h4>
 ${regionLabels.map((label,i)=>`<div><span>${label}</span><strong>${pctText(v.regions[i],v.total)}</strong></div>`).join('')}
 <small>앞뒤 모서리를 각각 전면부와 후면부에 포함했습니다. 일반주행 건수는 전체에서 자율주행 건수를 뺀 값입니다.</small>
 <button type="button" data-kr-download="${mode}">충돌부위 그림 SVG 저장</button></div>`;
}
function contacts(){
 return `<div class="kr-map-heading"><h4>차량 충돌부위</h4>
  <div class="kr-choice" role="group" aria-label="충돌부위 운행모드">${modes.map(k=>`<button type="button" data-kr-mode="${k}" aria-pressed="${k==='ads'}">${labels[k]} ${profiles[k].total}건</button>`).join('')}</div></div>
 <div class="kr-map" aria-live="polite">${mapBody('ads')}</div>
 ${lead('전체와 자율주행모드에서 좌우 분포가 달라집니다.',`전체 사고에서는 우측 전방 ${contact.all[4]}건, 좌측 전방 ${contact.all[5]}건입니다. 자율주행모드만 보면 좌측 ${a.parts[5]}건, 우측 ${a.parts[4]}건으로 차이가 작습니다. 양측 모서리를 모두 살펴볼 필요가 있습니다.`)}
 ${detail('regions')+detail('contact')}`;
}
function environment(){
 const r=d.raw;
 return `<div class="kr-twin"><section><h4>기록 속도별 구성비</h4>
 ${pairBars([...speed.labels.slice(0,4).map((label,i)=>[label+' km/h',speed.ads[i],speed.general[i]]),['50 km/h 초과',sum(speed.ads.slice(4)),sum(speed.general.slice(4))]])}
 <p>자율주행 저속 사고 ${a.slow}건 중 ${a.moving}건은 1~30km/h입니다. 기록 속도 0km/h와 거동표의 ‘정차’는 기준이 다릅니다.</p></section>
 <section><h4>교차로와 운행환경</h4>${pairBars([['교차로 관련',a.junction,g.junction],['기타·불명 도로',road.ads[0],road.general[0]],['09~18시',sum(r.hourV2Info.slice(3,6)),sum(r.hourVInfo.slice(3,6))],['맑은 날',r.weatherVInfo[0],r.weatherV2Info[0]]])}
 <p>교차로 내·부근·횡단보도를 합산했습니다. 도로 유형이 기타·불명인 건을 제외하면 자율주행 ${a.junction}/${a.known}건(${share(a.junction,a.known)}), 일반주행 ${g.junction}/${g.known}건(${share(g.junction,g.known)})입니다.</p></section></div>
 ${lead('비율을 해석할 때 운행량을 함께 봐야 합니다.','교차로 통과 횟수와 시간대·날씨별 주행거리는 알려져 있지 않습니다. 이 표는 각 모드에서 보고된 사고의 구성을 보여 줍니다.')}
 ${['speed-detail','speed-modes','roads','intersection','hours','weather','seasons'].map(id=>detail(id)).join('')}`;
}
function actions(){
 const groups=direction.groups;
 const focus=[[2,3],[0,1,6],[0,1,2,3]].map((ids,i)=>sum(ids.map(k=>groups[i][k])));
 return `<h4>사고 직전 움직임과 충격방향 · 전체 ${d.total}건</h4>
 <p>자율주행모드와 일반주행모드를 합친 공개 통계입니다. 방향별 내역이 있는 세 가지 거동을 살펴봤습니다.</p>
 <div class="kr-cards">${['직진 중 전방 모서리','정차 중 후면부','차로변경 중 앞뒤 모서리'].map((label,i)=>metric(label,focus[i],movement.all[i])).join('')}</div>
 ${lead('거동별 총건수를 분모로 계산했습니다.',`직진 ${movement.all[0]}건 중 ${direction.unallocated[0]}건과 정차 ${movement.all[1]}건 중 ${direction.unallocated[1]}건은 방향별 표 합계와 차이가 납니다. 어느 방향에도 추가하지 않았습니다.`)}
 ${detail('movement',true)+detail('direction',true)}`;
}
function harm(){
 const r=d.raw;
 return `<div class="kr-twin"><section><h4>충돌대상별 구성비</h4>
 ${pairBars([0,3,4,1,2,5].map(i=>[target.labels[i],target.ads[i],target.general[i]]))}</section>
 <section><h4>자율주행모드의 승객 보호</h4><div class="kr-cards two">${metric('승객상해 유형',a.passenger,a.total)}${metric('내부충돌 부위',a.parts[8],a.total)}</div>
 <p>충돌대상 표에서 승객상해로 분류한 ${target.all[4]}건은 모두 자율주행모드입니다. 충돌부위 표의 내부충돌과 중복될 수 있습니다. 두 항목을 합산하거나 부상자 수로 해석하지 않습니다.</p>
 <p>급제동 여부와 승객의 자세 등은 사고 기록으로 별도 확인해야 합니다.</p></section></div>
 ${lead(`자율주행차 ${d.total}건 중 파손이 없거나 ‘하’인 경우는 ${sum([r.lossVInfo[0],r.lossVInfo[3]])}건(${share(r.lossVInfo[0]+r.lossVInfo[3],d.total)})입니다.`,`두 운행모드를 합한 값입니다. 상대차 파손 표는 ${d.otherDamage}건, 인명피해 표는 ${d.injury}건으로 집계 범위가 달라 따로 표시했습니다.`)}
 ${detail('target')+detail('damage')+detail('injuries')}`;
}
function trends(){
 return `<div class="kr-twin"><section><h4>연도별 사고 추이</h4>${annualPlot()}</section>
 <section><h4>자율주행모드 비중</h4>${table(['기간','전체','자율주행','비중'],d.annual.map(x=>[x.year===2026?'2026년 1~9월':x.year+'년',x.count,x.ads,share(x.ads,x.count)]))}</section></div>
 ${lead('2026년 사고는 9월까지, 운행거리는 6월까지 집계됐습니다.','2026년과 전년도 연간 건수의 단순 비교로 연간 증감률을 계산하지 않았습니다. 운행거리 기준 시점도 달라 사고율 비교에는 주의가 필요합니다.')}
 ${detail('mode-years')+detail('months')+detail('exposure')}`;
}
function compare(){
 const example=d.limits[3];
 return `<h4>한국과 미국에서 각각 무엇을 확인할까</h4>
 ${detail('comparison',true)}
 <div class="kr-twin"><section><h4>한국 · 자율주행 ${d.ads}건</h4><p>교차로 진입과 측방 간격, 승객 보호를 우선 검토합니다. 국내 차대차 ${a.cars}건만 추려 부위별로 분석하려면 사고별 연결 자료가 필요합니다.</p></section>
 <section><h4>미국 · 기존 검토 ${usSample.total}건</h4><p>후면만 표시된 ${usSample.rear}건을 중심으로 정지·감속 시 후방 접근 상황을 살펴봅니다. 미국의 주차장 제외 차대차 표본은 국내 전체 사고와 범위가 다릅니다.</p></section></div>
 <h4>국내 자율주행 사고에서 조건이 얼마나 겹칠까</h4>
 <p>각 조건의 합계만으로 가능한 최솟값과 최댓값을 구했습니다. 실제로 두 조건 이상을 함께 충족한 사고 건수는 공개되지 않았습니다. 저속에는 0km/h가 포함됩니다.</p>
 <div class="kr-ranges">${d.limits.map(v=>`<div><b>${v.label}</b><div class="kr-track"><i style="width:${share(v.min,d.ads)}"></i><i style="width:${share(v.max-v.min,d.ads)}"></i></div><strong>${v.min}~${v.max}건</strong></div>`).join('')}</div>
 <p class="kr-key">진한 구간은 계산상 최소 건수이고, 연한 구간은 추가로 겹칠 수 있는 범위입니다.</p>
 ${lead(`예시 · 전방 모서리 충돌과 저속 사고는 최소 ${example.min}건, 최대 ${example.max}건이 겹칩니다.`,`${a.corners}건 + ${a.slow}건 − ${d.ads}건 = ${example.min}건입니다. 두 조건 중 작은 쪽인 ${example.max}건을 넘을 수 없습니다. 세 조건은 합계에서 전체 건수의 두 배를 빼고, 음수가 나오면 하한을 0으로 둡니다.`)}
 ${detail('limits')}`;
}
const panels={contact:contacts,environment,movement:actions,harm,trend:trends,compare};
export function domesticPanel(){
 const checks=domesticAudit(),passed=checks.filter(x=>x.ok).length;
 return `<section class="support-panel kr-panel" aria-label="국내 사고 심층 분석">
 <div class="kr-title"><div><h3>국내 사고 심층 분석</h3><p>일반주행은 자율주행차를 사람이 운전한 경우입니다. 미국 필터와 별도로 집계합니다.</p></div>
 <button type="button" data-action="kr-full-csv">국내 상세 통계 CSV</button></div>
 <div class="kr-topics" role="group" aria-label="분석 주제">${topics.map(([key,title],i)=>`<button type="button" aria-controls="kr-topic-${key}" data-kr-topic="${key}" aria-pressed="${i===0}">${title}</button>`).join('')}</div>
 ${topics.map(([key,title],i)=>`<section class="kr-topic" id="kr-topic-${key}" aria-label="${title}" ${i?'hidden':''}>${panels[key]()}</section>`).join('')}
 <div class="kr-source"><span>${official(d.sourceUrl,'자율주행자동차 사고조사위원회')}　${d.period} · ${d.checked} 확인</span>
 <span class="${passed===checks.length?'':'kr-warn'}">검산 ${passed}/${checks.length} ${passed===checks.length?'통과':'확인 필요'}</span></div></section>`;
}
export function bindDomestic(panel,download){
 if(!panel)return;
 panel.addEventListener('click',ev=>{
  const btn=ev.target.closest('button');
  if(!btn||btn.disabled)return;
  const {krMode:mode,krTopic:topic,krDownload:key}=btn.dataset;
  if(mode&&modes.includes(mode)){
   panel.querySelectorAll('[data-kr-mode]').forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
   panel.querySelector('.kr-map').innerHTML=mapBody(mode);
  } else if(topic&&Object.hasOwn(panels,topic)){
   panel.querySelectorAll('[data-kr-topic]').forEach(b=>b.setAttribute('aria-pressed',String(btn===b)));
   panel.querySelectorAll('.kr-topic').forEach(p=>{p.hidden=p.id!=='kr-topic-'+topic});
  } else if(key&&modes.includes(key)){
   download(vehicleMap(key,true),`국내_충돌부위_${labels[key]}_${profiles[key].total}건.svg`,'image/svg+xml;charset=utf-8');
  }
 });
}
