import savedDates from './submission-months.mjs?v=20261221.5';
import {analysisRows,analysisBasis,parseMonth,CAR} from './analysis.mjs?v=20261222.2';
import {roadwayFilterLabel} from './environment.mjs?v=20261203.02';

// The last observation is censored only for this release. A later import
// must not inherit its 16 November cutoff.
const decemberRelease='0256261c37ca9149325205cd73afe8e84d9569a6b2d0c735736d082c6688c8f5';
const valid=x=>/^\d{4}-(0[1-9]|1[0-2])$/.test(x);
const ordinal=m=>12*Number(m.slice(0,4))+Number(m.slice(5))-1;
const monthName=n=>Math.floor(n/12)+'-'+String(n%12+1).padStart(2,'0');
const firstByModel=new WeakMap();
function firstSubmissions(model){
 if(firstByModel.has(model))return firstByModel.get(model);
 const map=new Map();
 // Submission metadata is separate from the signed review fields. Select
 // the earliest incident-bearing version, including the Ford correction.
 for(const source of model.sources){
  const dates=source.submissionDates??savedDates[source.sha256];
  for(const [i,raw] of source.rows.entries()){
   if(raw['Report Type']==='No New or Updated Incident Reports')continue;
   const id=raw['Report ID'].trim(),version=Number(raw['Report Version']);
   const date=parseMonth(raw['Report Submission Date']||(dates?.length===source.rows.length?dates[i]:''));
   if(!map.has(id)||version<map.get(id).version)map.set(id,{version,date});
  }
 }
 firstByModel.set(model,map);
 return map;
}
export function monthlyTrend(model,filter={}){
 const first=firstSubmissions(model);
 const dates=model.basic.flatMap(r=>[r.month,first.get(r.id)?.date]).filter(valid).sort();
 const release=model.sources.some(s=>s.era==='current'&&s.sha256===decemberRelease);
 const rows=[],label=[analysisBasis(filter).short,filter.company||'전체 보고 회사',roadwayFilterLabel(filter)].join(' · ');
 if(!dates.length)return {rows,label,release,missing:analysisRows(model,filter).length};
 const start=Math.max(ordinal(dates[0]),valid(filter.from)?ordinal(filter.from):0);
 const end=Math.min(ordinal(dates.at(-1)),valid(filter.to)?ordinal(filter.to):Infinity);
 for(let i=start;i<=end;i++)rows.push([monthName(i),0,0,0,0,0]);
 const index=new Map(rows.map(r=>[r[0],r]));
 let missing=0,missingSubmitted=0;
 // Keep the basis, reporting entity and roadway common. Apply the calendar
 // to each axis independently so late reports can cross a filter boundary.
 for(const r of analysisRows(model,{...filter,from:'',to:''})){
  const event=index.get(r.month),submission=index.get(first.get(r.id)?.date);
  if(event){
   event[1]++;
   if(CAR.has(r.counterpart))event[2]++;
   if(r.decision==='include')event[3]++;
   if(!['include','non_ads'].includes(r.decision))event[4]++;
  }else if(!valid(r.month)&&!filter.from&&!filter.to)missing++;
  if(submission)submission[5]++;
  if(!first.get(r.id)?.date)missingSubmitted++;
 }
 return {rows,label,missing,missingSubmitted,release,partial:release&&rows.at(-1)?.[0]==='2026-11'};
}
export function trendCSV({rows,label,release}){
 return rows.map(([m,total,cars,on,unknown,submitted])=>({
  분석범위:label,연월:m,'발생월 전체':total,'발생월 차대차':cars,'ADS 운행 분류':on,
  '운행 미확정':unknown,'최초 사고 제출월 전체':submitted,
  비고:release&&m==='2026-11'?'11월 16일 접수분까지 잠정':''
 }));
}
const format=n=>n.toLocaleString('ko-KR');
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const sum=(rows,i)=>rows.reduce((a,r)=>a+r[i],0);
const series={
 both:[[1,'전체','#11766e'],[2,'차대차','#3568ae']],
 total:[[1,'전체','#11766e']],cars:[[2,'차대차','#3568ae']],
 status:[[3,'ADS 운행 분류','#3568ae'],[4,'운행 미확정','#c45d23']],
 dates:[[1,'사고 발생월','#11766e'],[5,'최초 제출월','#804e92']]
};
const labels={both:'전체와 차대차',total:'전체',cars:'차대차',status:'ADS 운행과 미확정',dates:'발생월과 최초 제출월'};
function readout(row,sets,partial=false){
 return [row[0]+(partial?' (잠정)':''),...sets.map(([index,name])=>name+' '+format(row[index])+'건')].join('  ·  ');
}
export function trendSVG(info,metric='both',kind='line'){
 const {rows,label,partial,release}=info;
 if(!rows.length)return '';
 const sets=series[metric],bars=kind==='bar',n=rows.length;
 const L=64,R=1094,T=110,B=356,step=(R-L)/n,X=i=>L+(i+.5)*step;
 const peak=Math.max(1,...rows.map(r=>Math.max(...sets.map(([k])=>r[k]))));
 const tick=[1,2,3,4,5,6,8,10,12,15,20,25,30,40,50,60,75,100,150,200,250,500,1000].find(t=>4*t>=peak)||Math.ceil(peak/4);
 const Y=v=>B-v*(B-T)/(4*tick);
 const txt=(x,y,s,size=14,fill='#4f6879',anchor='start',weight=500)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${esc(s)}</text>`;
 const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
 const line=(x,y,u,v,c,attr='')=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${c}" ${attr}/>`;
 const title='미국 ADS 관련 사고  |  월별 추이';
 const desc=rows[0][0]+' – '+rows.at(-1)[0]+'   /   '+label;
 const pieces=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1140 462" width="1140" height="462" role="img" aria-label="'+esc(title+' '+desc)+'" font-family="Pretendard, Noto Sans CJK KR, Malgun Gothic, Apple SD Gothic Neo, sans-serif"><title>'+esc(title+' · '+desc)+'</title>',
  rect(0,0,1140,462,'#fff'),txt(24,35,title,22,'#133c50','start',750),txt(24,63,desc.length>94?desc.slice(0,92)+'…':desc,desc.length>72?12:15)];
 let right=1104;
 for(const [,name,color]of sets.slice().reverse()){
  const width=Array.from(name).reduce((n,c)=>n+(c.charCodeAt(0)>255?16:8),0);
  pieces.push(rect(right-width-22,26,12,12,color),txt(right-width,38,name,15,'#17384a','start',650));
  right-=width+55;
 }
 pieces.push(txt(L-10,T-20,'건',13,'#4f6879','end'));
 if(partial){
  const width=Math.max(28,step);
  pieces.push(rect(R-width,T-5,width,B-T+5,'#fff2df'),txt(R,85,'11월 잠정',14,'#9e4f0b','end',700));
 }
 for(let i=0;i<5;i++)pieces.push(line(L,Y(tick*i),R,Y(tick*i),i?'#d6e3e9':'#93aab6'),txt(L-10,Y(tick*i)+5,format(tick*i),14,'#4f6879','end'));
 if(!bars)for(const [idx,,color]of sets){
  const m=n-(partial?1:0);
  if(m>=2)pieces.push('<polyline points="'+rows.slice(0,m).map((r,i)=>X(i)+','+Y(r[idx])).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="3" stroke-linejoin="round"/>');
  if(partial&&n>1)pieces.push(line(X(n-2),Y(rows[n-2][idx]),X(n-1),Y(rows[n-1][idx]),color,'stroke-dasharray="6 5" stroke-width="2.5"'));
 }
 const every=n<=13?1:n<=25?3:n<=42?4:Math.ceil(80/step);
 const width=Math.min(step*.72,112)/sets.length;
 for(const [i,row] of rows.entries()){
  const x=X(i),last=partial&&i===n-1,tip=esc(readout(row,sets,last));
  pieces.push(`<g class="trend-point" tabindex="0" data-tip="${tip}" aria-label="${tip}"><title>${tip}</title>`);
  sets.forEach(([idx,,color],j)=>{
   const v=row[idx],y=Y(v),xx=x+(j-sets.length/2)*width;
   if(bars)pieces.push(rect(xx,y,Math.max(.25,width-1),B-y,color));
   else pieces.push(`<circle cx="${x}" cy="${y}" r="${last?5:n<20?4:2.6}" fill="${last?'#fff':color}" stroke="${color}" stroke-width="${last?2.4:1}"/>`);
   if(n<=12&&(bars||sets.length===1))pieces.push(txt(bars?xx+width/2:x,y-9,format(v),13,color,'middle',700));
  });
  if(i===n-1||(i%every===0&&(n-1-i)*step>=73))
   pieces.push(txt(x,384,row[0],n>13?13:14,last?'#a64b0d':'#4f6879','middle',last?700:500));
  pieces.push(rect(x-step/2,T,step,B-T,'transparent'),'</g>');
 }
 const foot=metric==='status'?'ADS 운행은 추정을 포함합니다. 미확정은 근거 부족·상충·미판정·검토 대기입니다.':metric==='dates'?'같은 대표 보고를 발생월과 최초 사고 제출월로 각각 집계했습니다.':'사고 발생월 기준 · 사고와 차량이 같은 보고는 한 번 집계했습니다.';
 const cutoff=partial?'2026년 11월 16일 접수분까지 잠정 집계. ':release?'2026년 11월 16일 접수분까지. ':'';
 pieces.push(line(24,408,1116,408,'#d6e3e9'),txt(24,438,cutoff+foot,14),txt(1110,438,'NHTSA · SGO',14,'#4f6879','end',700),'</svg>');
 return pieces.join('');
}
export function trendPanel(info,metric='both',kind='line'){
 const {rows,partial,label,missing}=info;
 if(!rows.length)return '<section class="support-panel monthly-panel" id="monthly-trend"><h3>월별 사고 추이</h3><p>선택한 기간에 표시할 사고 발생월이 없습니다. 위의 기간 필터를 조정하세요.</p></section>';
 const options=items=>Object.entries(items).map(([key,name])=>`<option value="${key}" ${key===metric||key===kind?'selected':''}>${name}</option>`).join('');
 const notes=[];
 if(partial)notes.push('2026년 11월은 16일까지 접수된 보고만 반영했습니다. 직전 달과의 차이를 사고 감소로 해석하기 어렵습니다.');
 if(metric==='dates')notes.push('최초 제출월은 무사고 정기 보고를 제외하고 대표 보고번호에 사고가 처음 기재된 달입니다. 두 날짜에 기간 필터를 각각 적용합니다.');
 if(metric==='status')notes.push('ADS 운행에는 신고값 기준 추정을 포함합니다. 미확정은 근거 부족·자료 상충·미판정·검토 대기이며, 수동·원격 제어 및 해제는 두 선에서 제외합니다.');
 if(info.missingSubmitted)notes.push('제출월이 없는 보고 '+format(info.missingSubmitted)+'건은 최초 제출월 시리즈에서 제외했습니다.');
 if(missing)notes.push('발생월 미상 '+format(missing)+'건은 발생월 집계에서 제외했습니다.');
 const sets=series[metric];
 const tr=(row,last)=>'<tr><td>'+esc(row[0])+(last?' (잠정)':'')+'</td>'+row.slice(1).map(x=>'<td>'+format(x)+'</td>').join('')+'</tr>';
 return `<section class="support-panel monthly-panel" id="monthly-trend">
  <div class="sae-head"><div><div class="sae-caption">사고 발생월 기준 · Incident Date</div><h3>월별 사고 추이</h3></div>
  <div class="panel-actions"><button data-action="trend-png">PNG</button><button data-action="trend-svg">SVG</button><button data-action="trend-csv">월별 CSV</button></div></div>
  <div class="trend-tools"><label>표시 항목<select id="trend-metric">${options(labels)}</select></label>
   <label>그래프<select id="trend-kind">${options({line:'꺾은선',bar:'막대'})}</select></label>
   <span>${esc(label)} · ${rows.length}개월</span></div>
  <div class="trend-stats">${sets.map(([k,s,c])=>`<span style="--series:${c}">${s} <b>${format(sum(rows,k))}건</b></span>`).join('')}</div>
  <div class="monthly-plot">${trendSVG(info,metric,kind)}</div>
  <output id="trend-tip" aria-live="polite">${esc(readout(rows.at(-1),sets,partial))}</output>
  ${notes.length?'<p class="trend-note">'+esc(notes.join(' '))+'</p>':''}
  <details><summary>월별 수치 보기 · ${rows.length}개월</summary>
   <p class="data-help">차대차와 ADS 운행 분류은 각각 전체에 포함되며 서로 겹칠 수 있습니다. 최초 제출월 열만 사고가 처음 신고된 달을 사용합니다.</p>
   <div class="table-scroll"><table aria-label="월별 사고와 최초 제출 건수"><thead><tr>${['연월','발생월 전체','차대차','ADS 운행','운행 미확정','최초 제출월 전체'].map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead>
   <tbody>${rows.slice().reverse().map((r,i)=>tr(r,partial&&i===0)).join('')}</tbody><tfoot>${tr(['합계',...[1,2,3,4,5].map(k=>sum(rows,k))])}</tfoot></table></div>
  </details></section>`;
}
export function bindTrend(info,preferences){
 const root=document.getElementById('monthly-trend');
 if(!root||!info.rows.length)return;
 for(const key of ['metric','kind']){
  const id='trend-'+key,control=root.querySelector('#'+id);
  control.onchange=()=>{
   preferences[key]=control.value;
   root.outerHTML=trendPanel(info,preferences.metric,preferences.kind);
   bindTrend(info,preferences);document.getElementById(id)?.focus({preventScroll:true});
  };
 }
 const readout=root.querySelector('#trend-tip');
 for(const el of root.querySelectorAll('[data-tip]')){
  const update=()=>{readout.textContent=el.dataset.tip;};
  el.onpointerenter=update;el.onfocus=update;el.onclick=update;
 }
}
export async function trendPNG(svg){
 const source=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
 try{
  const image=new Image();
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=source;});
  const canvas=document.createElement('canvas');canvas.width=3420;canvas.height=1386;
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  return await new Promise((resolve,reject)=>canvas.toBlob(v=>v?resolve(v):reject(new Error('PNG 저장 실패')),'image/png'));
 }finally{URL.revokeObjectURL(source)}
}
