import {value,STATUS,analysisBasis} from './analysis.mjs?v=20261222.2';
import {impactLabels,impactCounts,classify,impactAudit,impactFields,book,summarize} from './impact.mjs?v=20261222.11';
import {impactPanel} from './impact-panel.mjs?v=20261224.2';

// Fixed study and locally filtered observations deliberately have different units.
export const studyPeriod={from:'2021-07',to:'2025-06'};
const driverLabels={none:'운전업무 담당자 없음',onboard:'차내 담당자 포함',remote:'원격 담당자만',other:'기타·미상'};
const keys=['rear_end','side','backing','forward','opposite','cross','through','enter','head_on','right','left'];
const typeNames=Object.fromEntries(keys.map((k,i)=>[k,book.types[i]]));
const directions={rear:'자율차 피충돌',front:'자율차 충돌',unknown:'판단 불가'};
const speedNames={zero:'0 mph',slow:'0 초과~5 mph',city:'5 초과~15 mph',travel:'15 초과~30 mph',fast:'30 mph 초과',missing:'속도 미기재·불명'};
const actorNames={cp:'상대차만 후진',sv:'ADS만 후진',both:'양측 후진'};
const forwardNames={fixed:'물체·노면·장애물 등',living:'보행자·동물',parked:'주차 차량'};
const moves={stopped:'정지',parked:'주차',straight:'직진',turn:'회전·유턴',lane:'차로변경·통과·합류',rest:'기타·미상'};
const moveKey=s=>s==='Stopped'?'stopped':s==='Parked'?'parked':s==='Proceeding Straight'?'straight':s.startsWith('Making ')?'turn':['Changing Lanes','Passing','Merging'].includes(s)?'lane':'rest';
const driverKey=s=>s==='None'?'none':s==='In-Vehicle (Commercial / Test)'||s==='In-Vehicle and Remote (Commercial / Test)'?'onboard':s==='Remote (Commercial / Test)'?'remote':'other';
const speedKey=n=>n===null?'missing':n===0?'zero':n<=5?'slow':n<=15?'city':n<=30?'travel':'fast';
const speed=x=>/^\d+(?:\.\d+)?$/.test(x)&&Number.isFinite(+x)?+x:null;
const nfmt=n=>Number(n).toLocaleString('ko-KR');
const rate=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—';
const fraction=(a,b)=>b?`${nfmt(a)} / ${nfmt(b)}건 (${rate(a,b)})`:'해당 자료 없음';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const count=(xs,fn)=>xs.filter(fn).length;
const zero=x=>x.mph===0,known=x=>x.mph!==null,engaged=x=>x.r.decision==='include';
const stood=x=>classify(x.r).motion===0;
const driveNone=x=>x.driver==='none';
const byType=key=>x=>x.type===key;
const shareZero=xs=>fraction(count(xs,zero),count(xs,known));
function collect(r){
 const x=classify(r),type=keys[x.type];
 const sv=value(r.raw,'SV Pre-Crash Movement'),cp=value(r.raw,'CP Pre-Crash Movement');
 const mph=speed(value(r.raw,'SV Precrash Speed (MPH)'));
 const direction=type==='rear_end'?(['front','rear','unknown'][x.role]||'unknown'):'';
 const actor=({1:'cp',4:'sv',6:'both'})[x.sub]||'';
 const forward=({8:'fixed',9:'living',10:'parked'})[x.sub]||'';
 return {r,year:r.month.slice(0,4)||'미상',mph,bin:speedKey(mph),move:moveKey(sv),sv,cp,driver:driverKey(r.driver),type,actor,direction,forward};
}
export function saeAnalysis(rows){
 const all=rows.map(collect),cars=all.filter(x=>classify(x.r).g===0),rear=all.filter(byType('rear_end')),lead=rear.filter(x=>x.direction==='rear');
 const side=all.filter(byType('side')),back=all.filter(byType('backing')),actor=all.filter(x=>x.actor),forward=all.filter(x=>x.forward);
 const impact=all.filter(engaged),leadOn=lead.filter(engaged),sideOn=side.filter(engaged);
 const annual=[...new Set(all.map(x=>x.year))].sort().map(year=>{
   const ys=all.filter(x=>x.year===year),months=[...new Set(ys.map(x=>x.r.month).filter(Boolean))].sort();
   return {year,xs:ys,span:months.length?months[0].slice(5)+'–'+months.at(-1).slice(5):'—'};
 });
 const same=all.filter(x=>x.r.month>=studyPeriod.from&&x.r.month<=studyPeriod.to);
 return {all,cars,rear,lead,side,back,actor,forward,impact,leadOn,sideOn,annual,same};
}
export function saeCSV(data){
 return data.all.map(x=>({...impactFields(x.r),보고번호:x.r.id,버전:x.r.version,발생월:x.r.month,보고회사:x.r.company,운행상태:STATUS[x.r.decision],
  승인일:x.r.approvalDate||'',발표기간해당:x.r.month>=studyPeriod.from&&x.r.month<=studyPeriod.to?'Y':'N',
  상대원값:x.r.counterpart,재구성유형:typeNames[x.type],추돌역할:directions[x.direction]||'',후진판정주체:actorNames[x.actor]||'',
  단독전방세부유형:forwardNames[x.forward]||'',보고차행동:x.sv,상대행동:x.cp,속도mph:x.mph??'',속도구간:speedNames[x.bin],
  운전담당원값:x.r.driver,운전담당구분:driverLabels[x.driver],시스템신고:value(x.r.raw,'Engagement Status'),발생장소:x.r.roadway}));
}
export function saeAudit(a){
 const checks=impactAudit(a.all.map(x=>x.r)),check=(name,actual,expected)=>checks.push({name,actual,expected,ok:actual===expected});
 check('운행 특성 · 연도별 합계',a.annual.reduce((n,g)=>n+g.xs.length,0),a.all.length);
 check('운행 특성 · 속도 구간 합계',Object.keys(speedNames).reduce((n,k)=>n+count(a.all,x=>x.bin===k),0),a.all.length);
 check('운행 특성 · 차대차 유형 합계',Object.keys(typeNames).filter(k=>k!=='outside').reduce((n,k)=>n+count(a.cars,byType(k)),0),a.cars.length);
 check('운행 특성 · 추돌 접촉 방향',a.lead.length+count(a.rear,x=>x.direction!=='rear'),a.rear.length);
 check('운행 특성 · 후진 주체 합계',Object.keys(actorNames).reduce((n,k)=>n+count(a.actor,x=>x.actor===k),0),a.actor.length);
 check('별도 재검토 없이 일괄 승인만 한 보고의 운행 분류 없음',count(a.impact,x=>x.r.approvalDate&&!(x.r.engagement?.previous==='approved'&&['A','B','V'].includes(x.r.engagement.level)&&x.r.engagement.quote)),0);
 return checks;
}
const tag=(n,title,ref)=>`<header class="sae-head"><h3><span>${n}</span>${title}</h3><small>발표 ${ref}쪽</small></header>`;
function bars(xs,names,field){
 return Object.entries(names).map(([k,label])=>{
   const n=count(xs,x=>x[field]===k),v=xs.length?100*n/xs.length:0;
   return `<div class="sae-bar"><span>${label}</span><div><i style="width:${v}%"></i></div><b>${nfmt(n)}건</b><span>${rate(n,xs.length)}</span></div>`;
 }).join('');
}
function table(names,rows){
 return `<div class="table-scroll"><table><thead><tr>${names.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${names.length}">선택한 범위에 해당 보고가 없습니다.</td></tr>`}</tbody></table></div>`;
}
const numberShare=(xs,p)=>`${nfmt(count(xs,p))} (${rate(count(xs,p),xs.length)})`;
function driverRows(xs){
 return Object.entries(driverLabels).map(([key,label])=>{
  const rs=xs.filter(x=>x.driver===key);
  return [label,nfmt(rs.length),numberShare(rs,stood),numberShare(rs,x=>x.move==='parked'),numberShare(rs,x=>x.move==='straight'),shareZero(rs)];
 });
}
function speedRows(a){
 return [['전체',a.all],['ADS 운행 분류',a.impact],['수동·원격·해제 확인',a.all.filter(x=>x.r.decision==='non_ads')],['근거 부족·상충 등',a.all.filter(x=>!['non_ads','include'].includes(x.r.decision))]].map(([name,rs])=>[name,nfmt(rs.length),count(rs,known),shareZero(rs),count(rs,stood),count(rs,x=>x.move==='parked'),count(rs,x=>known(x)&&stood(x)&&!zero(x))]);
}
function yearDrivers(a){
 return ['무동승','동승 작동'].map(label=>`<h4>${label} · 30초 작동 기준 경량차</h4>${table(['발생연도','보고 수',...book.types.slice(0,4),'나머지 유형'],a.annual.map(g=>{
  const rs=g.xs.filter(x=>{const v=classify(x.r);return v.light&&v.driver===label});
  return [g.year,rs.length,...keys.slice(0,4).map(type=>numberShare(rs,byType(type))),numberShare(rs,x=>!keys.slice(0,4).includes(x.type))];
 }))}`).join('');
}
function matchingTable(a){
 const {byType,sum}=summarize(a.same.filter(x=>classify(x.r).light).map(x=>x.r));
 return panel(`<h3 class="sae-by-type">발표기간 경량차 · 사고유형 11종</h3><p>2021.07~2025.06 중 상단 필터와 겹치는 기간에서 30초 작동 기준을 충족한 경량차 ${nfmt(sum.n)}건입니다. 오른쪽 발표값은 전체 기간의 경량차 1,437건 기준입니다.</p>
  ${table(['사고유형','보고 수','구성비',...impactLabels,'SAE 발표 구성비'],byType.map((t,i)=>[t.label,t.n,rate(t.n,sum.n),...impactCounts(t).map(n=>rate(n,t.n)),refClassification[i][1]+'%']))}
  <p>신고 당시 경위로 재구성한 분류입니다. 발표자의 개별 사고 코드를 알 수 없어 발표값과 차이가 납니다. 주행과 접촉 비율은 해당 행 전체가 분모입니다.</p>`);
}
function matchingNames(xs){
 const counts=new Map();
 for(const x of xs){
  const model=value(x.r.raw,'Model').toUpperCase()||'미상';
  counts.set(model,(counts.get(model)||0)+1);
 }
 return [...counts].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,n])=>[name,nfmt(n),rate(n,xs.length)]);
}
function details(label,inside,open=false){
 return `<details${open?' open':''}><summary>${label}</summary>${inside}</details>`;
}
const panel=body=>`<section class="support-panel sae-block">${body}</section>`;
const refClassification=[['동일 방향 추돌',31],['동일 방향 각도 충돌·스침',21],['후진 등 기타',20],['단독 전방 충돌',10],['반대 방향 각도 충돌·스침',6],['직진 경로 교차',4],['상대 진로를 가로질러 회전',3],['상대 진로로 회전 진입',2],['반대 방향 정면충돌',1],['우측 도로 이탈',1],['좌측 도로 이탈',1]];
function referenceDetails(){
  return `<h4>추돌 전 무엇에 대응하고 있었나 · 7쪽</h4>
  ${table(['상황','안전운전자 없음','동승·ADS 작동'],[['적색 신호','39%','32%'],['정체','19%','4%'],['정지 표지','13%','8%'],['교차 차량 등에 양보','10%','24%'],['다른 차량·보행자 대응 감속','9%','19%'],['기타','11%','13%']])}
  <p>행동을 구분한 별도 그래프에서 정지·저속 정속·감속은 각각 78%·13%·9%와 68%·15%·17%였습니다. 발표의 양보와 감속 사유는 사고 원인을 판정한 값이 아닙니다.</p>
  <h4>동일 방향 각도 충돌·스침의 직전 움직임 · 8쪽</h4>
  ${table(['유형','정지','승객 탑승','직진','주차','차로변경','우회전','기타'],[['안전운전자 없음','43%','24%','18%','10%','3%','1%','3%'],['동승·ADS 작동','24%','0%','48%','0%','10%','7%','10%']])}
  <h4>충돌 당시 속도와 제한속도의 차이 · 13쪽</h4>
  ${table(['조건','정지','20 mph 초과 낮음','10~20 낮음','5~10 낮음','차이 5 미만','5~10 높음'],[
   ['안전운전자 없음','63%','15%','14%','4%','4%','0%'],
   ['동승·작동','58%','21%','9%','6%','7%','0%'],
   ['동승·의도적 해제','23%','32%','30%','6%','9%','1%'],
   ['동승·미작동','27%','34%','27%','7%','5%','0%']])}
  <p>발표 그래프의 정수 백분율을 옮겼습니다. 반올림으로 행·열 합이 100%와 다를 수 있습니다. 신고 차량의 실제 속도 구간은 아래 04에서 확인할 수 있습니다.</p>`;
}
function paperNotes(){
 return `<div class="sae-grid"><div><h4>경량차 1,437건의 11개 유형</h4>${refClassification.map(([label,v])=>`<div class="sae-refbar"><span>${label}</span><div><i style="width:${100*v/31}%"></i></div><b>${v}%</b></div>`).join('')}</div>
 <div><h4>발표의 분류 방식</h4><p>분석팀이 충돌 전 30초 이내에 ADS가 작동한 사고의 신고값과 경위를 읽고 충돌 형태, 진로, 우선통행권, 교통 통제, 발생 장소와 차량 종류를 판단했습니다. 충돌 시점의 ADS 작동 여부와 안전운전자 탑승 여부도 따로 판정했습니다.</p>
 <p>경량차 1,437건, 대형차 37건, 셔틀 15건, 레벨 3 시제차 4건입니다. 경량차 11개 유형의 비율은 발표에서 반올림한 값입니다.</p>
 <p>11개 유형에는 도로 이탈과 차량 단독 사고가 포함됩니다. 아래 리포트의 종전 차대차 분류와 일대일로 대응하지 않습니다.</p></div></div>
 <h4>안전운전자와 충돌 순간 작동 여부 · 경량차</h4>
 ${table(['연도','발표 건수','안전운전자 없음','동승·ADS 작동','동승·의도적 해제','동승·미작동'],[['2021 하반기',65,'5%','57%','28%','11%'],[2022,148,'14%','66%','13%','8%'],[2023,295,'70%','20%','6%','3%'],[2024,495,'84%','10%','4%','2%'],['2025 상반기',434,'89%','6%','3%','1%']])}
 <p>발표 12쪽은 안전운전자 없는 1,033건과 안전운전자가 동승하고 ADS가 작동한 272건을 분리했습니다. 2025년 상반기 각 집단 내 추돌 비중은 26%와 61%였습니다. 운행 지역·시기와 노출량이 달라 두 집단의 위험도 차이로 해석할 수 없습니다.</p>
 <h4>발표 표와 그래프에서 확인한 분모 차이</h4>
 <p>7쪽의 추돌 총계는 446건이지만 세부 셀의 합은 447건입니다. 같은 쪽의 정지 배경과 직전 움직임은 각각 412건, 411건을 사용합니다. 8쪽의 충격을 받은 ADS 두 집단의 합은 263건(234+29)이며, 하단 그래프에는 272건이 표시되어 있습니다. 발표 수치는 그대로 인용하고 불일치하는 셀에서 추가 비율을 역산하지 않았습니다.</p>`;
}

const casesButton=(key,label)=>`<button class="text-button" data-sae-group="${key}">${label} 원문 보기 →</button>`;
export const evidenceKeys={lead:'동일방향 추돌 중 피충돌',side:'동일방향 각도·스침',actor:'실제 후진',forward:'단독 전방충돌',impactZero:'ADS 운행 분류 · 0 mph'};
export function saeEvidence(a,key){
 if(!Object.hasOwn(evidenceKeys,key))return [];
 return (key==='impactZero'?a.impact.filter(zero):a[key]).map(x=>x.r);
}
export function saeHighlights(a){
 const backing=a.actor.filter(x=>x.actor==='cp');
 return [
  ['동일방향 추돌 중 피충돌',a.lead.length,a.rear.length,'접촉 방향을 구분해 뒤차의 접근 경위를 확인합니다.'],
  ['추돌 피충돌 시 정지',count(a.lead,stood),a.lead.length,'신호 대기·정체·양보 등 멈춘 배경은 경위 확인이 필요합니다.'],
  ['후진 중 상대차만 후진',backing.length,a.actor.length,'후진 주체와 주차 목적은 별도입니다. 노상 주차 여부는 원문에서 확인합니다.'],
  ['ADS 운행 분류 중 0 mph',count(a.impact,zero),count(a.impact,known),'사고 당시 ADS 운행으로 분류되고 속도가 기재된 보고만 집계합니다.']
 ];
}
export function saePanel(a,filter){
 const {all,cars,lead,rear,side,actor,back,forward,impact,annual,leadOn,sideOn}=a;
 const cp=actor.filter(x=>x.actor==='cp'),cpStop=count(cp,stood),leadStop=count(lead,stood);
 const onPeriod=filter.from===studyPeriod.from&&filter.to===studyPeriod.to;
 const metric=saeHighlights(a).map(([label,v,n,note])=>`<div class="sae-stat" title="${esc(note)}"><span>${label}</span><b>${rate(v,n)}</b><small>${nfmt(v)} / ${nfmt(n)}건</small></div>`).join('');
 const defs='https://static.nhtsa.gov/odi/ffdd/sgo-2021-01/SGO-2021-01_Data_Element_Definitions.pdf';
 const fixed=panel(`<div class="sae-head"><div><div class="sae-caption">SAE GOVERNMENT INDUSTRY MEETING  ·  2026.01.22</div><h3>발표에서 본 ADS 사고의 세 가지 특징</h3></div><span class="sae-source">발표 원문 · 고정값</span></div>
 <div class="sae-paper"><div><b>31%</b><p>경량차 사고 1,437건 중 같은 방향 추돌이 가장 많았습니다. 같은 방향 각도 충돌·스침 21%, 후진 등 기타 20%가 뒤를 이었습니다.</p></div>
 <div><b>약 60%</b><p>ADS 작동 중 사고의 약 60%는 정지 상태였습니다. 안전운전자 없이 운행한 경우 63%, 동승하고 ADS가 작동한 경우 58%였습니다.</p></div>
 <div><b>5% → 89%</b><p>안전운전자 없이 운행한 차량의 사고 구성비입니다. 2021년 하반기에서 2025년 상반기까지 운행 형태가 달라졌습니다.</p></div></div>
 <p>발표는 2021년 7월~2025년 6월 고유 사고 1,493건을 분석했습니다. 이 리포트는 사고·차량별 최신 대표 보고를 사용합니다. 선택 범위와 발표 기간이 겹치는 보고는 <b>${nfmt(a.same.length)}건</b>입니다. 두 자료는 차종, 집계 단위와 판정 방식이 다릅니다.</p>
 ${details('발표의 11개 사고 유형, 연도별 비율과 원표 검증 결과 · 3~12쪽',paperNotes())}
 ${details('발표의 추돌 배경과 측면 접촉 직전 움직임, 제한속도 대비 속도 · 7~8, 13쪽',referenceDetails())}
 <p class="sae-credit">Christopher J. Wiacek, NHTSA · Characterization of ADS Performance by Pre-Crash Movement and Crash Type Using the SGO Data · SAE GIM 2026, 3~14쪽</p>`);
 const hero=`<section class="sae-hero"><div class="sae-head"><div class="sae-caption">SGO  /  ${esc(analysisBasis(filter).label)}  ·  ${nfmt(all.length)}건</div><div class="panel-actions"><button data-action="sae-period" aria-pressed="${onPeriod}">발표 기간 적용</button><button data-action="sae-all">전체 기간</button><button data-action="sae-csv" ${all.length?'':'disabled'}>분석 근거 CSV</button></div></div>
 <h3>${rear.length?`추돌 ${nfmt(rear.length)}건 중 ${nfmt(lead.length)}건에서 ADS 차량이 충격을 받았습니다`:all.length?'선택 범위에서 추돌로 분류된 보고가 없습니다':'선택한 범위에 해당하는 보고가 없습니다'}</h3>
 <p>${lead.length?`이 가운데 ${nfmt(leadStop)}건(${rate(leadStop,lead.length)})은 사고 직전 ADS 차량이 정지한 것으로 분류됐습니다. `:''}${cp.length?`상대차만 후진한 ${nfmt(cp.length)}건 중 ADS 차량의 정지는 ${nfmt(cpStop)}건입니다.`:''}</p>
 <div class="sae-stats">${metric}</div>
 <p class="sae-fine">상단의 기간·회사·장소·분석 기준에 따라 다시 계산합니다. 발표 기간 버튼은 발생월만 바꿉니다. 상단 지표와 아래 01~05는 선택 보고 전체, 주행·충돌 표는 기본적으로 30초 작동 기준 경량차를 사용합니다.</p></section>`;
 if(!all.length)return `<div id="sae">${hero}${impactPanel(all.map(x=>x.r),true)}${matchingTable(a)}${fixed}</div>`;
 const block1=panel(`${tag('01','같은 방향 추돌과 측면 접촉에서 ADS는 어떻게 움직였나','6~8')}
 <p>발표에서 같은 방향 추돌의 97%, 같은 방향 각도 충돌·스침의 94%는 ADS 차량이 충격을 받은 경우였습니다. 이 리포트는 사고 경위의 주체와 대상, 접촉 순서 및 양측 동작을 대조합니다.</p>
 <div class="sae-grid"><div><h4>추돌 · ${nfmt(rear.length)}건</h4>${bars(rear,directions,'direction')}
 <p>ADS 운행으로 분류된 후면 접촉 ${nfmt(leadOn.length)}건에서 정지 판정은 ${fraction(count(leadOn,stood),leadOn.length)}입니다.</p>${casesButton('lead','후면 접촉')}</div>
 <div><h4>동일방향 각도·스침 직전 ADS 움직임 · ${nfmt(side.length)}건</h4>${bars(side,moves,'move')}${casesButton('side','동일방향 각도·스침')}</div></div>
 ${details('ADS 작동이 확인된 사고의 운전업무 담당자별 비교',`<h4>동일방향 추돌 중 피충돌</h4>${table(['운전업무 담당자','합계','정지','주차','직진','0 mph / 속도 기재'],driverRows(leadOn))}<h4>동일방향 각도·스침</h4>${table(['운전업무 담당자','합계','정지','주차','직진','0 mph / 속도 기재'],driverRows(sideOn))}<p>발표 7쪽의 정지 비중은 안전운전자 없음 78%, 안전운전자 동승·ADS 작동 68%입니다. 정지 배경 중 적색 신호 비중은 각각 39%, 32%입니다. 8쪽에서 같은 방향 각도 충돌·스침 직전 정지 비중은 43%, 24%입니다. 승하차 목적 및 감속 여부는 리포트의 정지·주차 값만으로 추정하지 않습니다.</p>`)}
 ${details('리포트 차대차 유형과 ADS 차량 모델 구성',`<div class="sae-grid"><div><h4>선택 차대차 ${nfmt(cars.length)}건</h4>${bars(cars,Object.fromEntries(Object.entries(typeNames).filter(([k])=>k!=='outside')),'type')}</div><div><h4>보고 차량 모델 상위 5개 · 전체 보고 기준</h4>${table(['신고 모델','건수','비율'],matchingNames(all))}</div></div><p>모델명은 대소문자만 통합했습니다. 상대차의 차종으로 ADS 차량의 등급을 추정하지 않습니다.</p>`)}`);
 const block2=panel(`${tag('02','어느 차량이 후진했고 무엇과 접촉했나','9~10')}
 <div class="sae-grid"><div><h4>실제 후진 · 전체 ${nfmt(actor.length)}건</h4>${bars(actor,actorNames,'actor')}
 <p>후진·기타 ${nfmt(back.length)}건에서 기타 사고·비접촉·불명을 제외해 실제 후진만 집계합니다.</p>${casesButton('actor','후진')}</div>
 <div><h4>단독 전방충돌 · ${nfmt(forward.length)}건</h4>${bars(forward,forwardNames,'forward')}
 <p>주차 차량과 도로 위 장애물, 보행자·동물 등에 전진하며 접촉한 경우입니다. 실제 충돌 상대는 따로 표시합니다.</p>${casesButton('forward','전방충돌')}</div></div>
 <p class="sae-note">발표의 ‘후진 등 기타’ 287건 중 상대 차량·물체가 후진한 유형은 191건(67%)입니다. ADS 자체 후진 10건, 기타 사고 71건, 비접촉 12건, 유형 미상 3건도 포함됩니다. 단독 전방 충돌 144건은 고정물 등 111건, 보행자·동물 21건, 주차 차량 12건입니다. 후진은 후진·기타에 포함됩니다.</p>`);
 const block3=panel(`${tag('03','운전업무 담당자와 ADS 운행 분류 비율의 연도별 변화','11~12')}
 <p>‘담당자 없음’은 Driver / Operator Type에 None으로 신고된 경우입니다. 탑승 인원이나 안전운전자 유무를 직접 표시하지 않습니다. 차내 담당자는 차내와 원격 인력이 함께 신고된 경우까지 포함합니다.</p>
 ${table(['연도 · 발생월 범위','전체','담당자 없음','차내 포함','원격만','기타·미상','ADS 운행 분류','운행 미확정'],annual.map(({year,xs,span})=>[year+' · '+span,nfmt(xs.length),...Object.keys(driverLabels).map(k=>numberShare(xs,x=>x.driver===k)),numberShare(xs,engaged),count(xs,x=>!['include','non_ads'].includes(x.r.decision))]))}
 <p class="data-help">단위는 건(연도 내 %)입니다. 담당자 4개 항목이 전체를 구성하며, 뒤의 두 열은 별도로 읽습니다. 처음과 마지막 연도는 일부 월만 포함할 수 있습니다.</p>
 ${details('운행군별 주요 4유형의 연도별 구성비 · Trends by Crash Type',yearDrivers(a)+`<p>분모는 해당 연도·운행군의 30초 기준 경량차 전체 보고입니다. 발표와 같은 범위를 보려면 발표 기간을 적용하세요.</p>`,true)}
 `);
 const block4=panel(`${tag('04','속도 0 mph와 정지 판정은 얼마나 겹치나','13')}
 <p>현재 선택한 조건에서 발표 기간에 해당하는 ADS 운행 분류 보고 중 0 mph는 ${shareZero(a.same.filter(engaged))}입니다. 발표의 경량차 표본과 비교할 때는 차량 범위와 운전 인력 구분 차이를 고려해야 합니다.</p>
 <div class="sae-grid"><div><h4>사고 당시 ADS 운행 분류 · ${nfmt(impact.length)}건</h4>${bars(impact,speedNames,'bin')}</div><div>
 <h4>정지와 주차를 구분해 읽기</h4>
 <p>속도를 기재한 ADS 운행 분류 보고 중 0 mph는 <b>${shareZero(impact)}</b>입니다. 이 중 정지(Stopped)는 ${nfmt(count(impact,x=>zero(x)&&stood(x)))}건, 주차(Parked)는 ${nfmt(count(impact,x=>zero(x)&&x.move==='parked'))}건입니다.</p>
 <p>행동은 SV Pre-Crash Movement, 속도는 SV Precrash Speed (MPH)를 사용했습니다. 속도 미기재는 0으로 처리하지 않았습니다.</p>${casesButton('impactZero','0 mph')}</div></div>
 ${details('운행상태별 속도 기재율과 정지 판정 대조',table(['구분','전체','속도 기재','0 mph / 기재 건수','정지 판정','주차 신고','정지 판정·양수 속도'],speedRows(a))+`<p>첫 행은 나머지 네 집단의 합계입니다. 정지 판정과 0 mph의 기준 시점이 다를 수 있습니다.</p>`)}
 <p class="sae-note">발표의 속도 분석 1,426건은 평균 제한속도 30 mph였습니다. 정지 비중은 안전운전자 없음 63%, 동승·작동 58%, 의도적 해제 23%, 미작동 27%였습니다. 구양식의 도로 제한속도는 엑셀의 SAE 속도에서만 비교합니다. 여기서는 사고 직전 차량 속도를 표시합니다.</p>`);
 const takeaways=panel(`${tag('05','추가 확인이 필요한 장면','14')}
 <div class="sae-steps"><div><b>추돌 전 정지 배경</b><p>후면 접촉 중 정지 판정 ${nfmt(leadStop)}건의 신호·정체·보행자 양보 여부와 정지 전 감속 과정을 원문에서 확인해야 합니다.</p></div>
 <div><b>측면 접촉과 후진 공간</b><p>동일방향 각도·스침의 정지·주차 신고는 ${fraction(count(side,x=>stood(x)||x.move==='parked'),side.length)}입니다. 옆 차로 통과와 주차 동작은 별도로 확인해야 합니다.</p></div>
 <div><b>운행 규모와 사고 구성</b><p>담당자 없음은 ${fraction(count(all,driveNone),all.length)}입니다. 회사·연도별 보고가 늘어난 원인을 판단하려면 운행거리와 노선별 노출 자료가 필요합니다.</p></div></div>
 <p class="sae-credit">신고 변수는 <a href="${defs}" target="_blank" rel="noopener noreferrer">NHTSA SGO 항목 정의 18·22·90번 ↗</a>을 따릅니다. Engagement Status는 충돌 시작 전 30초부터 종료까지를 포괄합니다. ADS 운행 분류에는 신고값 기준 추정이 포함됩니다. 03 ADS 운행상태에서 판단 근거를 확인할 수 있습니다.</p>`);
 return `<div id="sae">${hero}${impactPanel(all.map(x=>x.r),true)}${matchingTable(a)}${fixed}${block1}${block2}${block3}${block4}${takeaways}</div>`;
}
