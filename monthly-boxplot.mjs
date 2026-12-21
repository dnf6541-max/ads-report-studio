// Calendar-month count distributions. Grouping is based on Reporting Entity.
const sum=xs=>xs.reduce((s,x)=>s+x,0);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>Number(x).toLocaleString('ko-KR',{maximumFractionDigits:2});
const meanFormat=x=>x.toFixed(2);
const isWaymo=name=>/^waymo(?:\s|,|$)/i.test(name);
const valid=m=>/^\d{4}-(?:0[1-9]|1[0-2])$/.test(m||'');
function numberOfMonth(m){const [y,n]=m.split('-').map(Number);return y*12+n-1;}
function monthName(n){return Math.floor(n/12)+'-'+String(n%12+1).padStart(2,'0');}
export function distribution(values){
 if(!values.length)return null;
 const sorted=[...values].sort((a,b)=>a-b);
 const q=p=>{const index=(sorted.length-1)*p,i=Math.floor(index);return sorted[i]+(index-i)*((sorted[i+1]??sorted[i])-sorted[i]);};
 const q1=q(.25),median=q(.5),q3=q(.75),iqr=q3-q1;
 const low=sorted.find(x=>x>=q1-1.5*iqr),high=sorted.findLast(x=>x<=q3+1.5*iqr);
 return {total:sum(sorted),mean:sum(sorted)/values.length,q1,median,q3,low,high,
   peak:sorted.at(-1),outliers:values.filter(x=>x<low||x>high),zero:values.filter(x=>!x).length};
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
 const companies=[...series].map(([name,values])=>({name,values,count:sum(values)})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'en'));
 const group=(name,members)=>{
   const values=months.map((_,i)=>sum(members.map(x=>x.values[i])));
   return {name,members:members.map(x=>x.name),values,waymo:members.length===1&&isWaymo(name),...distribution(values)};
 };
 const groups=companies.slice(0,3).map(x=>group(x.name,[x]));
 if(companies.length>3)groups.push(group('기타',companies.slice(3)));
 return {months,groups,unknown};
}
export function monthlyCSV({months,groups}){
 return months.flatMap((m,i)=>groups.map(g=>({발생월:m,구분:g.name,보고건수:g.values[i],월평균:g.mean,중앙값:g.median,
  제1사분위:g.q1,제3사분위:g.q3,하단수염:g.low,상단수염:g.high,이상치:g.values[i]<g.low||g.values[i]>g.high?'Y':'N',
  전체개월:months.length,신고없는개월:g.zero,기간합계:g.total,포함회사:g.members.join(' / ')})));
}
const niceMax=n=>{
 const step=10**Math.floor(Math.log10(Math.max(1,n/4)));
 return 4*step*([1,1.5,2,2.5,3,4,5,6,8,10].find(x=>step*x>=n/4)||10);
};
export function monthlySVG({months,groups}){
 if(!groups.length)return '';
 const sets=[groups.filter(g=>g.waymo),groups.filter(g=>!g.waymo)].filter(rs=>rs.length);
 const L=182,R=695,W=1000;
 const parts=[];
 const text=(x,y,s,size=14,fill='#284755',anchor='start',bold=false)=>parts.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${fill}" font-weight="${bold?700:500}">${esc(s)}</text>`);
 const line=(x,y,X,Y,c='#cddfe4',w=1)=>parts.push(`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}"/>`);
 let y=32;
 text(10,y,'월별 사고 신고 건수',18,'#153a4b','start',true);
 text(986,y,months[0]+' – '+months.at(-1)+'  ·  '+months.length+'개월',14,'#496370','end');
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
   const short=g.name==='기타'?'기타 '+g.members.length+'개사':g.name.length>19?g.name.slice(0,18)+'…':g.name;
   parts.push(`<g><title>${esc(g.name)} · 하단 수염 ${g.low}, Q1 ${num(g.q1)}, 중앙값 ${num(g.median)}, Q3 ${num(g.q3)}, 상단 수염 ${g.high} · 월평균 ${meanFormat(g.mean)}건</title>`);
   text(12,mid+5,short,14,'#153a4b','start',true);
   line(x(g.low),mid,x(g.high),mid,ink,2);
   for(const v of [g.low,g.high])line(x(v),mid-8,x(v),mid+8,ink,2);
   parts.push(`<rect x="${x(g.q1)}" y="${mid-13}" width="${Math.max(1,x(g.q3)-x(g.q1))}" height="26" fill="${pale}" stroke="${ink}" stroke-width="1.5" rx="2"/>`);
   line(x(g.median),mid-13,x(g.median),mid+13,'#122f45',3);
   for(const v of new Set(g.outliers)){
    const labels=months.filter((m,i)=>g.values[i]===v);
    parts.push(`<circle cx="${x(v)}" cy="${mid}" r="4.7" stroke="${ink}" stroke-width="1.7" fill="white"><title>${labels.join(', ')} · ${v}건</title></circle>`);
   }
   parts.push(`<path d="M${x(g.mean)} ${mid-8}l8 8-8 8-8-8Z" fill="#c95a17" stroke="white" stroke-width="1.4"/>`);
   text(770,mid+6,meanFormat(g.mean),18,'#a34812','middle',true);
   text(875,mid+5,num(g.median),15,'#233d52','middle');text(980,mid+5,num(g.total),15,'#233d52','end',true);
   parts.push('</g>');y+=60;
  }
  y+=15;
 }
 text(10,y+10,'상자  25~75백분위     │  중앙값     ◆  월평균     ○  이상치     수염  사분위 범위의 1.5배 이내 관측값',13,'#495e6c');
 text(10,y+33,'신고가 없는 달도 0건으로 집계합니다. 기타는 각 달의 나머지 회사 합계입니다. 축의 숫자를 기준으로 비교하세요.',13,'#495e6c');
 return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="회사별 월별 사고 신고 건수 가로 상자수염그림" width="1000" height="${y+50}" viewBox="0 0 1000 ${y+50}" font-family="Pretendard, Noto Sans KR, Malgun Gothic, sans-serif"><rect width="100%" height="100%" fill="#fff"/>${parts.join('')}</svg>`;
}
export function monthlyPanel(info){
 const {months,groups,unknown}=info;
 const title='<h3>회사별 월별 사고 건수</h3>';
 if(!groups.length)return `<section class="support-panel" id="monthly-box">${title}<p>선택한 범위에 발생월이 기재된 보고가 없습니다.</p></section>`;
 const other=groups.find(g=>g.name==='기타');
 const table=(labels,rows)=>`<div class="table-scroll"><table><thead><tr>${labels.map(s=>`<th>${esc(s)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 return `<section class="support-panel monthly-panel" id="monthly-box">
  <div class="sae-head"><div><div class="sae-caption">REPORTING ENTITY  /  월별 분포</div>${title}</div><div class="panel-actions"><button data-action="monthly-csv">월별 건수 CSV</button><button data-action="monthly-svg">그림 SVG</button></div></div>
  <p>선택 기간 합계 상위 3개사와 기타를 표시합니다. ${groups.some(g=>g.waymo)&&groups.some(g=>!g.waymo)?'Waymo와 다른 회사의 가로축 범위가 다릅니다. ':''}운행거리·운행기간을 보정한 사고율은 산출하지 않습니다.</p>
  <div class="monthly-plot">${monthlySVG(info)}</div>
  <details><summary>분포 수치와 월별 원표 보기 · ${months.length}개월</summary>
  ${table(['보고 회사','평균','하단 수염','Q1','중앙값','Q3','상단 수염','월 최대','0건인 달','이상치 월'],groups.map(g=>[g.name,meanFormat(g.mean),g.low,num(g.q1),num(g.median),num(g.q3),g.high,g.peak,g.zero,g.outliers.length]))}
  <p class="data-help">모든 회사에 같은 달력 기간을 적용했습니다. 0건은 해당 조건에 맞는 신고가 없다는 뜻입니다. 운행 여부는 알 수 없습니다. ${other?'기타 '+other.members.length+'개사에 포함된 회사는 '+esc(other.members.join(' · '))+'입니다.':''} ${unknown?'발생월 미상 '+unknown+'건은 제외했습니다.':''}</p>
  ${table(['발생월',...groups.map(g=>g.name),'합계'],months.map((m,i)=>[m,...groups.map(g=>g.values[i]),sum(groups.map(g=>g.values[i]))]).reverse())}
  </details></section>`;
}
