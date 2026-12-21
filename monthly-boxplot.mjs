// Incident months and Reporting Entity. Each company in Other contributes one mean.
const sum=xs=>xs.reduce((s,x)=>s+x,0);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>Number(x).toLocaleString('ko-KR',{maximumFractionDigits:2});
const meanFormat=x=>x.toFixed(2);
const isWaymo=name=>/^waymo(?:\s|,|$)/i.test(name);
const valid=m=>/^\d{4}-(?:0[1-9]|1[0-2])$/.test(m||'');
function numberOfMonth(m){const [y,n]=m.split('-').map(Number);return y*12+n-1;}
function monthName(n){return Math.floor(n/12)+'-'+String(n%12+1).padStart(2,'0');}
// With a common calendar, dividing every company's count by the same number of
// months preserves quartiles and fences. Compare in counts to keep exact ties.
export function distribution(values,monthsPerSample=1){
 if(!values.length)return null;
 const sorted=[...values].sort((a,b)=>a-b);
 const q=p=>{const index=(sorted.length-1)*p,i=Math.floor(index);return sorted[i]+(index-i)*((sorted[i+1]??sorted[i])-sorted[i]);};
 const q1=q(.25),median=q(.5),q3=q(.75),iqr=q3-q1;
 const low=sorted.find(x=>x>=q1-1.5*iqr),high=sorted.findLast(x=>x<=q3+1.5*iqr);
 const total=sum(sorted),scale=x=>x/monthsPerSample;
 return {total,mean:total/(values.length*monthsPerSample),q1:scale(q1),median:scale(median),q3:scale(q3),
   low:scale(low),high:scale(high),peak:scale(sorted.at(-1)),
   outliers:values.filter(x=>x<low||x>high).map(scale),zero:values.filter(x=>!x).length};
}
export function monthlyGroups(rows,universe=rows,filter={}){
 const dates=universe.map(r=>r.month).filter(valid).sort();
 const months=[],unknown=rows.filter(r=>!valid(r.month)).length;
 if(!dates.length)return {months,groups:[],unknown};
 const from=valid(filter.from)&&filter.from>dates[0]?filter.from:dates[0];
 const to=valid(filter.to)&&filter.to<dates.at(-1)?filter.to:dates.at(-1);
 for(let i=numberOfMonth(from);i<=numberOfMonth(to);i++)months.push(monthName(i));
 const series=new Map(),lookup=new Map(months.map((m,i)=>[m,i]));
 for(const r of rows){
   if(!lookup.has(r.month))continue;
   const name=r.company||'보고 회사 미기재';
   if(!series.has(name))series.set(name,Array(months.length).fill(0));
   series.get(name)[lookup.get(r.month)]++;
 }
 const companies=[...series].map(([name,values])=>{
   const count=sum(values);
   return {name,values,count,mean:count/months.length,zero:values.filter(x=>!x).length};
 }).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'en'));
 const group=(name,items,byCompany=false)=>{
   const counts=byCompany?items.map(c=>c.count):items[0].values;
   const values=byCompany?items.map(c=>c.mean):counts;
   return {name,byCompany,companies:items,members:items.map(c=>c.name),values,
     waymo:!byCompany&&isWaymo(name),...distribution(counts,byCompany?months.length:1)};
 };
 const groups=companies.slice(0,3).map(x=>group(x.name,[x]));
 if(companies.length>3)groups.push(group('기타',companies.slice(3),true));
 return {months,groups,unknown};
}
const isOutlier=(g,v)=>v<g.low||v>g.high;
const sampleKind=g=>g.byCompany?'회사별 월평균':'월별 건수';
const groupName=g=>g.byCompany?'기타 '+g.members.length+'개사':g.name;
export function monthlyCSV({months,groups}){
 // One row per company and incident month, including zeroes. In Other, a single
 // company's distribution value is repeated across its months for traceability.
 return months.flatMap((m,i)=>groups.flatMap(g=>g.companies.map(c=>{
   const sample=g.byCompany?c.mean:c.values[i];
   return {발생월:m,구분:g.name,보고회사:c.name,보고건수:c.values[i],회사월평균:c.mean,
    전체개월:months.length,신고없는개월:c.zero,회사기간합계:c.count,
    분포기준:sampleKind(g),표본수:g.values.length,표본값:sample,월평균:g.mean,중앙값:g.median,
    제1사분위:g.q1,제3사분위:g.q3,하단수염:g.low,상단수염:g.high,이상치:isOutlier(g,sample)?'Y':'N',기간합계:g.total};
 })));
}
const niceMax=(n,fractional=false)=>{
 const step=10**Math.floor(Math.log10(fractional&&n>0?n/4:Math.max(1,n/4)));
 return 4*step*([1,1.5,2,2.5,3,4,5,6,8,10].find(x=>step*x>=n/4)||10);
};
export function monthlySVG({months,groups}){
 if(!groups.length)return '';
 const sets=[groups.filter(g=>g.waymo),groups.filter(g=>!g.waymo)].filter(rs=>rs.length);
 const L=182,R=695,W=1000;
 const parts=[];
 const text=(x,y,s,size=14,fill='#284755',anchor='start',bold=false)=>parts.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${fill}" font-weight="${bold?700:500}">${esc(s)}</text>`);
 const line=(x,y,X,Y,c='#cddfe4',w=1)=>parts.push(`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}"/>`);
 const drawBox=(g,x,mid,ink,pale)=>{
   line(x(g.low),mid,x(g.high),mid,ink,2);
   for(const v of [g.low,g.high])line(x(v),mid-8,x(v),mid+8,ink,2);
   parts.push(`<rect x="${x(g.q1)}" y="${mid-13}" width="${Math.max(1,x(g.q3)-x(g.q1))}" height="26" fill="${pale}" stroke="${ink}" stroke-width="1.5" rx="2"/>`);
   line(x(g.median),mid-13,x(g.median),mid+13,'#122f45',3);
   for(const v of new Set(g.outliers)){
    const labels=(g.byCompany?g.members:months).filter((_,i)=>g.values[i]===v);
    parts.push(`<circle cx="${x(v)}" cy="${mid}" r="4.7" stroke="${ink}" stroke-width="1.7" fill="white"><title>${esc(labels.join(', '))} · ${g.byCompany?'월평균 '+meanFormat(v):v}건</title></circle>`);
   }
   parts.push(`<path d="M${x(g.mean)} ${mid-8}l8 8-8 8-8-8Z" fill="#c95a17" stroke="white" stroke-width="1.4"/>`);
 };
 const other=groups.find(g=>g.byCompany);
 let y=32;
 text(10,y,'회사별 월간 사고 건수',18,'#153a4b','start',true);
 text(986,y,'사고 발생월  '+months[0]+' – '+months.at(-1)+'  ·  '+months.length+'개월',14,'#496370','end');
 y+=19;
 for(const rs of sets){
  const ceiling=niceMax(Math.max(...rs.map(r=>r.peak))),x=n=>L+(R-L-6)*n/ceiling;
  const waymo=rs[0].waymo,ink=waymo?'#126f68':'#265e93',pale=waymo?'#bde8de':'#cce3f6';
  parts.push(`<rect x="0" y="${y}" width="${W}" height="36" rx="6" fill="${waymo?'#eaf6f3':'#eff5fb'}"/>`);
  text(12,y+23,(waymo?'Waymo 전용 축':sets.length===1?'공통 축':'그 외 공통 축')+'  ·  건/월',13,ink,'start',true);
  for(const [idx,col] of ['월평균','중앙값','기간 합계'].entries())text(770+idx*105,y+23,col,13,ink,idx===2?'end':'middle',true);
  for(let i=0;i<=4;i++){
   const v=ceiling*i/4;
   text(x(v),y+23,num(v),13,ink,'middle',true);line(x(v),y+36,x(v),y+36+rs.length*60,'#e3ebef');
  }
  y+=36;
  for(const g of rs){
   const mid=y+30;
   line(6,y+60,994,y+60,'#e3ebef');
   const name=groupName(g),short=name.length>19?name.slice(0,18)+'…':name;
   parts.push(`<g><title>${esc(name)} · ${sampleKind(g)} · 하단 수염 ${num(g.low)}, Q1 ${num(g.q1)}, 중앙값 ${num(g.median)}, Q3 ${num(g.q3)}, 상단 수염 ${num(g.high)} · 월평균 ${meanFormat(g.mean)}건</title>`);
   text(12,mid-3,short,14,'#153a4b','start',true);
   text(12,mid+16,sampleKind(g),12,'#526e7c');
   drawBox(g,x,mid,ink,pale);
   text(770,mid+6,meanFormat(g.mean),18,'#a34812','middle',true);
   text(875,mid+5,num(g.median),15,'#233d52','middle');text(980,mid+5,num(g.total),15,'#233d52','end',true);
   parts.push('</g>');y+=60;
  }
  // Keep the non-Waymo axis comparable and magnify the same small distribution.
  if(other&&rs.includes(other)&&other.peak<ceiling*.4){
   const max=niceMax(other.peak,true),zoom=v=>L+(R-L-6)*v/max;
   parts.push(`<rect x="0" y="${y}" width="${W}" height="80" rx="6" fill="#f3f7fb"/>`);
   text(12,y+33,'기타 확대',14,ink,'start',true);
   text(12,y+54,'회사별 월평균 · 건/월',12,'#526e7c');
   for(let i=0;i<=4;i++){
    const v=max*i/4;
    text(zoom(v),y+21,String(+v.toPrecision(4)),12,ink,'middle',true);
    line(zoom(v),y+28,zoom(v),y+72,'#dbe5ef');
   }
   drawBox(other,zoom,y+50,ink,pale);
   text(735,y+33,'가장 높은 월평균  '+meanFormat(other.peak)+'건',14,ink,'start',true);
   text(735,y+55,'이상치  '+other.outliers.length+'개사',13,'#526e7c');
   y+=80;
  }
  y+=15;
 }
 text(10,y+10,'상자  25~75백분위     │  중앙값     ◆  월평균     ○  이상치     수염  사분위 범위의 1.5배 이내 관측값',13,'#495e6c');
 text(10,y+33,(other?'상위 3개사는 월별 건수, 기타는 '+other.members.length+'개사의 개별 월평균으로 분포를 그립니다. ':'')+'사고 기록이 없는 달은 0건으로 계산합니다.',13,'#495e6c');
 return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="회사별 월별 사고 신고 건수 가로 상자수염그림" width="1000" height="${y+50}" viewBox="0 0 1000 ${y+50}" font-family="Pretendard, Noto Sans KR, Malgun Gothic, sans-serif"><rect width="100%" height="100%" fill="#fff"/>${parts.join('')}</svg>`;
}
export function monthlyPanel(info){
 const {months,groups,unknown}=info;
 const title='<h3>회사별 월별 사고 건수</h3>';
 if(!groups.length)return `<section class="support-panel" id="monthly-box">${title}<p>선택한 범위에 발생월이 기재된 보고가 없습니다.</p></section>`;
 const other=groups.find(g=>g.byCompany);
 const companyCount=other?.members.length;
 const detail=x=>Number(x).toLocaleString('ko-KR',{maximumFractionDigits:3});
 const table=(labels,rows)=>`<div class="table-scroll"><table><thead><tr>${labels.map(s=>`<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 const companyDetail=other?`<details><summary>기타 ${companyCount}개사 월평균과 이상치 보기 · 회사당 평균 ${meanFormat(other.mean)}건</summary>
   <p>회사별 사고 건수를 각각 ${months.length}개월로 나눴습니다. 각 회사의 월평균이 분포에 한 번씩 들어갑니다. 중앙값은 ${meanFormat(other.median)}건이고, 수염 범위를 벗어난 회사는 ${other.outliers.length}개사입니다.</p>
   ${table(['보고 회사','월평균(건)','기간 합계(건)','월 최대(건)','0건인 달','이상치'],other.companies.map(c=>[c.name,meanFormat(c.mean),num(c.count),num(Math.max(...c.values)),c.zero,isOutlier(other,c.mean)?'해당':'—']))}
  </details>`:'';
 const raw=months.map((m,i)=>{
   const counts=groups.map(g=>sum(g.companies.map(c=>c.values[i])));
   return [m,...counts,sum(counts)];
 });
 return `<section class="support-panel monthly-panel" id="monthly-box">
  <div class="sae-head"><div><div class="sae-caption">사고 발생월 기준 · Incident Date</div>${title}</div><div class="panel-actions"><button data-action="monthly-csv">월별 건수 CSV</button><button data-action="monthly-svg">그림 SVG</button></div></div>
  <p>${other?`사고 건수 상위 3개사는 각 회사의 월별 변동을 보여줍니다. <b>기타 ${companyCount}개사</b>는 회사별 월평균을 비교합니다.`:'각 회사의 월별 사고 건수 분포입니다.'} ${groups.some(g=>g.waymo)&&groups.some(g=>!g.waymo)?'Waymo와 다른 회사의 가로축 범위가 다릅니다.':''}</p>
  <div class="monthly-plot">${monthlySVG(info)}</div>
  ${companyDetail}
  <details><summary>분포 수치와 월별 원표 보기 · ${months.length}개월</summary>
  ${table(['보고 회사','표본','평균','하단 수염','Q1','중앙값','Q3','상단 수염','최댓값','이상치 수'],groups.map(g=>[groupName(g),g.values.length+(g.byCompany?'개사':'개월'),meanFormat(g.mean),...[g.low,g.q1,g.median,g.q3,g.high,g.peak].map(detail),g.outliers.length]))}
  <p class="data-help">아래 원표는 사고 발생월별 실제 건수입니다. ${other?'기타 소계는 전체 건수 검산용입니다. 월별 건수 CSV에는 기타 회사도 한 곳씩 표시합니다. ':''}${unknown?'발생월 미상 '+unknown+'건은 제외했습니다.':''}</p>
  ${table(['사고 발생월',...groups.map(g=>g.byCompany?'기타 소계':g.name),'전체 합계'],raw.reverse())}
  </details>
  <p class="data-help">모든 회사에 같은 기간을 적용합니다. 0건은 선택한 조건의 사고 기록이 없는 달을 뜻합니다. 운행거리와 실제 운행기간은 반영하지 않습니다.</p>
 </section>`;
}
