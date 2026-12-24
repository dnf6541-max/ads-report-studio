import {hydrateStudy,exclusions,seriesRows,caseRows,eventRows,paper,archive} from './sae-study-model.mjs?v=20261224.3';

const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=x=>Number(x).toLocaleString('ko-KR');
const diff=(v,p=false)=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(p?1:0)+(p?'%p':'건');
const pct=(a,b)=>(100*a/b).toFixed(1)+'%';
const year=y=>String(y)==='2021'?'2021 하반기':String(y)==='2025'?'2025 상반기':y;
const ext=(url,label)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`;
const tabNames={annual:'연도·차종',groups:'운행군',types:'사고유형',detail:'충돌·직전 행동',speed:'속도',gaps:'5%p 이상 차이',audit:'표본 검증',records:'사례 조회'};
const go=(key,label)=>`<a href="#sae-compare/${key}">${label} →</a>`;
const report=(id,v='')=>`<button class="sc-id" data-sc-id="${esc(id)}" data-ver="${v}">${esc(id)}${v?' · v'+v:''}</button>`;
const table=(heads,rows,cls='')=>`<div class="sc-wrap"><table class="${cls}"><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((x,i)=>i?`<td>${x}</td>`:`<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const legend=(sent=false,occur=true)=>`<div class="sc-legend">${occur?'<span>우리 집계 · 발생연도</span>':''}${sent?'<span class="sent">우리 집계 · 최초 신고연도</span>':''}<span class="paper">SAE 발표</span></div>`;
const panel=(title,sub,body,extra='')=>`<section class="sc-card"><div class="sc-heading"><div><h3>${title}</h3><p>${sub}</p></div>${extra}</div>${body}</section>`;
const split=body=>`<div class="sc-grid">${body}</div>`;
const note=text=>`<p class="sc-note">${text}</p>`;
const result=(r,label)=>`<button class="sc-id" data-sc-point="${r.id}" data-label="${esc(r.label)}" title="해당 사고 목록 열기">${label}</button>`;
const delta=r=>`<span class="sc-delta ${r.large?'sc-alert':''}">${diff(r.gap,!!r.denominator)}</span>`;
const summary=(title,text)=>`<div class="sc-intro"><h3>${title}</h3><p>${text}</p></div>`;
function barChart({id,title,rows}){
 const rate=!!rows[0].denominator;
 const max=rate?(id===7?35:id===5||id===6?35:100):40;
 const item=r=>`<div class="sc-series"><div style="width:${100*r.value/max}%"></div><div style="width:${100*r.ref/max}%"></div></div>`;
 return `<section class="sc-card sc-plot" data-plot="${id}"><h4>${title}</h4>
 <div class="sc-row sc-hd"><span>구분</span><span>0 – ${max}${rate?'%':'건'}</span><span>우리 집계</span><span>SAE</span><span>차이</span></div>
 ${rows.map(r=>`<div class="sc-row"><b>${esc(year(r.label))}</b>${item(r)}
  <div>${result(r,rate?r.value.toFixed(1)+'%':r.n+'건')}${rate?`<small>${fmt(r.n)} / ${fmt(r.denominator)}</small>`:''}</div>
  <span>${r.ref}${rate?'%':'건'}</span>${delta(r)}</div>`).join('')}
 </section>`;
}
const plots=(m,from,to)=>split(m.charts.slice(from-1,to).map(barChart).join(''));
function annual(m,basis){
 const showAll=basis==='all',showSent=basis!=='occurred',showOcc=basis!=='sent';
 const col=(r,code)=>`<div class="sc-stick ${code}" style="height:${r.n/6}%"><strong>${r.n}</strong></div>`;
 const block=m.annual.map(({year:y,occurred:o,sent:s})=>`<div class="sc-col ${y==='2023'?'sc-2023':''}">
 <div class="sc-bars">${showOcc?col(o,''):''}${showSent?col(s,'sent'):''}${col({n:o.ref},'paper')}</div>
 <div class="sc-year">${year(y)}</div><div class="sc-annual-diff">${showOcc?`<span>${diff(o.gap)}</span>`:''}${showSent?`<span class="sent">${diff(s.gap)}</span>`:''}</div></div>`).join('');
 const controls=`<div class="sc-toggle" role="group" aria-label="연도 집계 기준">${[['occurred','발생연도'],['sent','최초 신고연도'],['all','함께 보기']].map(([b,label])=>`<button data-sc-base="${b}" aria-pressed="${b===basis}">${label}</button>`).join('')}</div>`;
 const chart=panel('연도별 경량차 사고 건수','연도 아래의 차이는 우리 집계에서 SAE 발표 건수를 뺀 값입니다.',
 legend(showSent,showOcc)+`<div class="sc-wrap"><div class="sc-annual ${showAll?'triple':''}" data-plot="${showSent?29:1}">
 <div class="sc-axis"><span>600</span><span>450</span><span>300</span><span>150</span><span>0</span></div>${block}</div></div>`+
 note(`<b>2023년은 발생 기준 267건, 최초 신고 기준 260건입니다.</b> 전년도 사고 6건이 들어오고 13건이 다음 해로 넘어가면서 발표 295건과의 차이는 28건에서 35건으로 커집니다. ${go('audit','제외 9건과 중복 확인')}`)+
 `<details class="sc-more"><summary>연도별 건수·차이와 연결된 사고 보기</summary>${table(['연도','우리 발생','SAE 발표','발생 기준 차이','우리 최초 신고','신고 기준 차이'],m.annual.map(a=>[year(a.year),result(a.occurred,a.occurred.n),a.occurred.ref,delta(a.occurred),result(a.sent,a.sent.n),delta(a.sent)]))}<p>경량차 85건의 발생연도와 최초 신고연도가 다릅니다. 연도별 차이의 절댓값 합은 발생 기준 76건, 신고 기준 152건입니다. 이 합계로 개별 사고의 중복이나 누락을 판단할 수 없습니다.</p></details>`,controls);
 return chart+split(barChart(m.charts[1])+panel('전체 1,493건의 차종 구성','차체와 모델명, 사고 경위를 기준으로 구분했습니다.',table(['차종','우리 집계','SAE','차이'],[['경량차','1,445','1,437','+8건'],...m.charts[1].rows.map(r=>[r.label,r.n,r.ref,diff(r.gap)]),['합계','1,493','1,493','0건']])+`<p>May Mobility 8건을 셔틀로 옮기면 경량차는 1,437건이 되지만 대형차는 5건 적고 셔틀은 5건 많습니다. 기존 분류를 유지했습니다.</p>`))+
 panel('비교 표본을 어떻게 정했나요?','SGO 신고 기준과 SAE 발표의 분석 범위를 아래와 같이 맞췄습니다.',
 `<div class="sc-flow">${[['1,542','기간 내 대표 사고'],['1,540','30초 작동 기준'],['1,493','6월까지 최초 신고'],['1,445','경량차']].map(([n,l])=>`<div><strong>${n}건</strong>${l}</div>`).join('')}</div>
 <p>구양식 ADS 또는 현행 Verified Engaged 기준을 적용했습니다. 30초 구간의 작동과 충돌 순간의 작동은 따로 판단합니다. 2025년 7월에 처음 신고된 47건을 뺐고 주차장 사고는 포함했습니다.</p>
 <p>최초 신고월을 2025년 6월까지로 제한한 것은 우리 비교 조건입니다. SAE 발표에 개별 보고번호 목록과 추출일이 없어 총수가 같아도 동일한 사고 구성인지 확정할 수 없습니다. ${go('audit','검증 결과')}</p>`);
}
function panels(m,k){
 const key=legend()+`<p class="sc-help">우리 집계 비율을 누르면 해당 사고를 확인할 수 있습니다. 비율 아래는 해당 건수 / 분모이고, 차이는 우리 집계 − SAE 발표입니다.</p>`;
 if(k==='groups')return summary('충돌 시점의 ADS 작동과 안전운전자 동승 여부','발표 11쪽과 같은 네 운행군을 비교합니다. 미확정 31건은 각 연도 경량차 분모에 포함했습니다.')+
 panel('연도별 운행군 건수','기존 미확정 44건 중 12건을 재분류했습니다. 6월까지 최초 신고된 경량차 중 미확정은 31건입니다.',
 table(['발생연도','경량차',...m.groups],[...m.annual.map(a=>[year(a.year),result(a.occurred,a.occurred.n),...a.groups]),['전체','1,445','1,051','237','99','27','31']]))+
 key+plots(m,3,6)+note('동승 해제는 운전자가 의도적으로 제어권을 인수한 경우입니다. 무동승은 안전운전자가 없는 집단이며 모든 사고가 충돌 당시 ADS 작동으로 확인된 것은 아닙니다.');
 if(k==='types')return summary('경량차 사고유형 11종','우리 1,445건과 발표 1,437건의 구성비입니다. 발표 6쪽의 정수 백분율은 반올림 때문에 합이 100%와 다를 수 있습니다.')+key+barChart(m.charts[6])+
 summary('안전운전자 무동승 · 연도별 주요 4유형','해당 연도 무동승 사고가 분모입니다. 2021년 하반기는 3건이라 한 건이 33.3%p에 해당합니다.')+plots(m,8,11)+
 summary('안전운전자 동승 및 ADS 작동 · 연도별 주요 4유형','해당 연도 동승 작동 사고가 분모입니다. 2024년 동일방향 추돌은 26/55건으로 47.3%이며 발표보다 17.3%p 높습니다.')+plots(m,12,15);
 if(k==='detail')return summary('첫 접촉 역할과 세부 유형','발표 7~10쪽과 비교합니다. 접촉 역할은 과실을 뜻하지 않습니다. 방향 불명과 양측 후진 등 그래프에 없는 항목도 분모에 포함합니다.')+key+plots(m,16,19)+
 summary('ADS 작동이 확인된 피충돌 사고','무동승과 동승 작동을 나눠서 충돌 직전 상황을 비교했습니다. 경위상 이동 중 속도 변화가 불분명한 경우와 발표의 저속 정속은 정의가 다릅니다.')+plots(m,20,25)+note('발표의 추돌 합계와 세부 셀의 합, 직전 행동과 정지 배경의 분모가 일부 다릅니다. 발표 그래프의 비율을 그대로 표시하고 미기재 건수는 역산하지 않았습니다.');
 if(k==='speed')return summary('사고 직전 속도와 도로 제한속도의 차이','발표 13쪽과 비교합니다. 두 속도가 확인되는 구양식 경량차를 대상으로, 정지 차량을 먼저 분리한 뒤 직전 속도에서 제한속도를 뺀 값을 mph 단위로 구분했습니다.')+key+plots(m,26,28)+note('음수는 제한속도보다 느렸다는 의미입니다. 비율은 각 운행군에서 두 속도를 비교할 수 있는 사고를 분모로 합니다.');
 return panel('5%p 이상 차이 나는 '+m.discrepancies.length+'개 항목','전체 비율 133쌍 중 절대 차이가 큰 순서입니다. 같은 사고가 여러 지표에 포함되므로 건수는 합산하지 않습니다.',
 table(['비교 지표','구분','우리 집계','SAE','차이','건수 / 분모'],m.discrepancies.map(r=>[m.charts[r.id-1].title,esc(year(r.label)),result(r,r.value.toFixed(1)+'%'),r.ref+'%',delta(r),r.n+' / '+r.denominator]))+note('5%p는 차이를 찾아보기 위한 표시 기준입니다. 통계적 유의성이나 사고 위험도 차이를 뜻하지 않습니다.'));
}

function audit(m){
 const a=m.annual[2];
 const flow=[['545행','2023년 발생월 기재'],['546행','최초 공란 1행 포함'],['443개','최신 신고번호'],['434개','비교 대상 연결'],['279건','사고 ID 기준'],['278건','경위 대조 후'],['267건','경량차']];
 const excluded=table(['보고번호','신고기관','작동 신고','경위와 제외 근거'],m.out.map(e=>{
   const {why,dmv}=exclusions.get(e.id);
   return [report(e.id),esc(e.company),e.raw['Automation System Engaged?']==='ADAS'?'ADAS':'미상',why+(dmv?' '+ext(dmv,'DMV'):'')];
 }),'sc-review');
 return panel('2023년 신고 443개가 경량차 사고 267건이 되기까지','같은 보고번호는 최신 버전만 사용하고, 다른 보고번호로 접수된 동일 사고는 한 건으로 묶었습니다.',
 `<div class="sc-flow">${flow.map(([n,label])=>`<div><strong>${n}</strong>${label}</div>`).join('')}</div>
 <p>434개는 ADS로 신고된 433개와 기존 ADS 사고에 연결된 미상 신고 1개입니다. PACCAR ${report('988-5310')}은 Aurora 30530-5289와 같은 사고입니다. 사고·차량 ID, 시각과 경위를 대조했습니다.</p>
 <p>단독 신고 124건에 두 개씩 묶인 152건, 세 개씩 묶인 2건을 더하면 278건입니다. 이 중 대형차 6건, 셔틀 4건, L3 후보 1건을 분리했습니다.</p>
 ${note('SAE 발표는 경량차 295건입니다. 공개된 중복 및 발생월 이력으로 28건 차이를 설명할 근거는 찾지 못했습니다. 특정 28건이 누락됐다고 볼 수 없습니다.')}`)+
 panel('비교 대상에서 제외한 신고 9개','ADAS 3개와 미상 6개입니다. 공개된 15개 버전을 모두 대조했습니다. 경위에 자율주행이 언급되더라도 작동 신고값은 변경하지 않았습니다.',
 excluded+`<p>보고번호를 누르면 사고 경위와 이전 버전을 볼 수 있습니다. ADS 장착 여부와 실제 작동 여부는 별개입니다. 9개 모두 비교 표본과 연결되는 중복 근거는 발견되지 않았습니다.</p>`,
 '<button data-sc-export="excluded">제외 내역 CSV</button>')+
 panel('2023년 중복 처리 방법별 차이','다른 기준을 적용했을 때의 가정입니다. 현재 집계에는 첫 행을 적용했습니다.',
 table(['중복 기준','경량차','SAE 대비'],[['사고 ID와 경위 대조 · 적용','267건','−28건'],['같은 사고 ID만 통합','268건','−27건'],['경위에 duplicate가 있는 묶음만 통합','274건','−21건'],['신고번호별 최신 버전만 유지','415개 신고','사고 수와 비교 불가']])+
 `<p>통합 154건 중 143건은 경위에 중복 표시가 있습니다. 나머지 11건은 차량·사고 ID, 발생월, 사고 상대와 경위를 대조했습니다. Cruise ${report('30412-6145')}와 GM ${report('540-6151')}은 사고 ID가 달라도 GM의 중복 명시와 차량·시각이 일치합니다.</p>
 <details class="sc-more"><summary>중복 표현이 없는 11개 묶음</summary>
 ${table(['대표 보고번호','차종','연결 신고번호','대조 결과'],a.merged.filter(c=>!c.explicit).map(c=>[report(c.id),c.vehicle,c.ids.join(' · '),esc(c.merge)]),'sc-review')}</details>
 <p>전체 기간에 사고 ID만 적용하면 9건이 늘어납니다. ID 공란은 신고번호로 구분했습니다. 2023년 제외한 9개와는 다른 수치입니다.</p>`)+
 panel('발생월 정정 4개 · 공란 보완 3개','1,493건에 연결된 신고번호 1,878개, 공개 버전 2,263행을 대조했습니다. 기존에 적힌 발생연도가 변경된 사례는 없었습니다.',
 table(['보고번호','최초 신고월','첫 발생월','최종 발생월','구분'],m.changes.map(e=>{
   const first=m.history.get(e.id)[0];return [report(e.id),first.submitted,first.month,e.final,e.change];
 }))+
 `<p>${report('31101-7044')}은 2024년 1월에 신고됐고 v2에서 2023년 10월로 보완됐습니다. ${report('502-2973')}의 최초 신고월은 v1에 따라 2022년 5월로 계산했습니다.</p>
 <p>${report('30414-3650')}은 v2만 공개돼 최초 기록과 비교할 수 없습니다. ${report('30270-7310')}과 Transdev 30531-7368은 같은 사고의 발생월을 각각 2월과 3월로 신고했습니다. 두 경위에 따라 2024년 2월 한 건으로 집계했습니다.</p>
 <p>기간 밖을 포함한 공개 4,303행에서도 같은 신고번호에 기재된 발생연도가 달라진 경우는 없었습니다. 월 단위 자료라 같은 달 안의 일자 정정은 확인할 수 없습니다.</p>`)+
 panel('기간과 보관본 대조','2025년 5월 2일 공개 사본에서 보고번호와 버전이 하나 이상 일치하는 사고를 확인했습니다.',
 table(['발생연도','전 차종','경량차','통합 묶음','사고 ID 기준','5월 사본 확인'],[...m.annual.map(q=>[year(q.year),q.all.length,q.occurred.n,q.merged.length,q.ids,q.old.length]),['전체','1,493','1,445','368','1,502','1,091']])+
 `<p>보관본은 2025년 2월 신고까지 1,845행입니다. 나머지 402건은 이 보관본으로 일치 여부를 알 수 없습니다. 2023년 관련 546행의 신고번호·버전, 발생월, 사고 ID가 모두 일치했습니다. 이 중 1행은 발생월이 공란이었습니다.</p>
 <p>경위 4행은 공백을 통일하면 같습니다. 차량 ID 표기와 에어백 신고값에 각각 한 행 차이가 있습니다. 공개 사본이 발표팀이 사용한 파일인지는 확인되지 않았습니다.</p>
 <p>별도 Waymo 목록의 2023년 85개도 모두 확인했습니다. ${report('30270-7021')}은 이 목록에서 2024년 1월로 분류됐지만 사고일과 SGO 경위에 따라 2023년 12월로 집계했습니다.</p>
 <p>${ext('https://github.com/gasoto04/mdi-spring-2025-ads-randomforest/blob/b715a249ec84c9aaaa4f10b125e3131ed4144b7f/input/SGO-2021-01_Incident_Reports_ADS.csv','5월 공개 사본')} · ${ext('https://github.com/Ajit-KBehera/Waymo_DA/tree/c6d03684ee2ca16816e8a15d499244e5f7111a8f','Waymo 보조 목록')} · ${ext(archive,'SGO 구양식 정의')} · ${go('records','전체 신고 이력')}</p>`);
}
function dialog(m,id,v){
 const c=m.byId.get(id),excluded=exclusions.get(id);
 const history=c?c.versions:m.history.get(id);
 const key=id+'/'+(v||m.history.get(id)?.at(-1)?.v);
 const sorted=[...history].sort((x,y)=>Number(y.id===id)-Number(x.id===id)||y.v-x.v);
 return `<header class="dialog-header"><h2 id="record-title">${esc(id)} · 신고 이력</h2><button data-close>닫기 ×</button></header>
 <div class="dialog-content sc-dialog">${c?`<h3>${c.vehicle} · ${c.group} · ${c.type}</h3><p>대표 ${c.id} · 발생 ${c.month} · 최초 신고 ${c.first} · ${c.impact}</p><p>${esc(c.merge)}</p>`:`<h3>${esc(history[0].scope)} · 비교 표본 제외</h3><p>${esc(excluded?.why)}</p>`}
 ${sorted.map(q=>{
    const r=q.raw;
    return `<details ${q.id+'/'+q.v===key?'open':''}><summary>${q.id} · v${q.v}　${esc(q.company)} · ${q.version}</summary>
      <p>신고 ${q.submitted} · 발생 ${q.month} · ${q.change} · 작동 신고 ${esc(r['Automation System Engaged?']||r['Engagement Status']||'미기재')}</p>
      <p>${esc(r.Make)} ${esc(r.Model)} · ${esc(r.City)} · ${esc(r['Incident Time (24:00)'])} · ${esc(r['Crash With'])}</p>
      <p>사고 ID ${esc(r['Same Incident ID']||'미기재')} · 차량 ID ${esc(r['Same Vehicle ID']||'미기재')}</p>
      <p>5월 보관본 대조　발생월 ${q.oldMonth} · 사고 ID ${q.oldID}</p>
      <blockquote lang="en">${esc(r.Narrative||'공개 경위가 없습니다.')}</blockquote></details>`;
 }).join('')}</div>`;
}
const options=(items,selected)=>items.map(([k,v])=>`<option value="${k}" ${selected===k?'selected':''}>${v}</option>`).join('');
function recordsBox(){
 return panel('사고별 연결과 신고 이력','보고번호를 누르면 해당 사고에 연결된 신고와 원문을 볼 수 있습니다. 2,357행에는 비교에서 제외된 버전도 포함됩니다.',
 `<div class="sc-filters"><select id="sc-list" aria-label="자료 구분">${options([['cases','대표 사고 1,493건'],['light','경량차 1,445건'],['merged','통합 묶음 368건'],['versions','전체 신고 이력 2,357행'],['linked','비교 포함 이력 2,263행'],['excluded','2023년 제외 9개'],['changed','발생월 변경·보완 7개']],'cases')}</select>
 <select id="sc-year" aria-label="최종 발생연도">${options([['','모든 발생연도'],...['2021','2022','2023','2024','2025'].map(y=>[y,year(y)])],'')}</select>
 <input id="sc-search" aria-label="보고번호 또는 회사" type="search" placeholder="보고번호 또는 회사 검색"><button data-sc-export="current">조회 결과 CSV</button></div>
 <div id="sc-results" aria-live="polite"></div>`);
}
function listHtml(rows,isCase,page){
 const slice=rows.slice(page*15,page*15+15);
 const view=isCase?table(['대표 보고번호','발생월','최초 신고','보고 회사','차종','운행군','사고유형','연결 ID 수'],slice.map(c=>[report(c.id),c.month,c.first,esc(c.company),c.vehicle,c.group,c.type,c.ids.length])):
 table(['보고번호 · 버전','신고월','당시 발생월','최종 발생월','보고 회사','변동','범위'],slice.map(e=>[report(e.id,e.v),e.submitted,e.month,e.final,esc(e.company),e.change,e.scope]));
 return rows.length?`<div class="sc-pager"><b>${fmt(rows.length)}${isCase?'건':'행'}</b><button data-sc-page="-1" ${page===0?'disabled':''}>이전</button> ${page+1} / ${Math.ceil(rows.length/15)} <button data-sc-page="1" ${(page+1)*15>=rows.length?'disabled':''}>다음</button></div>${view}`:'<p>일치하는 사고가 없습니다.</p>';
}

let loaded;
export async function mount(root,sources,{download,csvExport,showReviewModal}){
 const m=await (loaded??=hydrateStudy(sources));
 if(!root.isConnected)return;
 const tab=location.hash.split('/')[1];
 const key=Object.hasOwn(tabNames,tab)?tab:'annual';
 let basis='occurred',rows=[],page=0,isCase=true;
 const node=s=>root.querySelector(s);
 const content=()=>key==='annual'?annual(m,basis):key==='audit'?audit(m):key==='records'?recordsBox():panels(m,key);
 const header=`<section class="sc-top"><div class="sc-heading"><div><h2>SAE 발표와 SGO 재집계</h2>
 <p>2021.07 – 2025.06 발생 · 2025년 6월까지 최초 신고 · 기간·회사 필터와 CSV 업로드에 영향받지 않는 고정 표본</p></div>
 <div class="sc-actions"><button data-sc-export="compare">비교 수치 CSV</button><button data-sc-export="cases">1,493건 CSV</button></div></div>
 <div class="sc-kpi">${[['전체 사고','1,493','SAE 1,493건'],['경량차','1,445','SAE 1,437건 · +8건'],['2023년 경량차','267','SAE 295건 · −28건'],['2024년 경량차','517','SAE 495건 · +22건']].map(([l,n,p])=>`<div><span>${l}</span><b>${n}<small>건</small></b><span>${p}</span></div>`).join('')}</div></section>
 <nav class="sc-nav" aria-label="비교 항목">${Object.entries(tabNames).map(([k,title])=>`<a href="#sae-compare/${k}" ${key===k?'aria-current="page"':''}>${title}</a>`).join('')}</nav>`;
 root.innerHTML=header+`<div id="sc-body">${content()}</div>
 <footer class="sc-foot">우리 분석은 공개 SGO 자료를 재구성한 결과입니다. SAE의 개별 사고 목록은 확인되지 않았습니다. 사고 구성비는 주행거리당 위험을 나타내지 않습니다.<br>
 ${ext(paper,'Wiacek · SAE GIM 2026')}　${ext('https://www.nhtsa.gov/sites/nhtsa.gov/files/2026-03/16935%20SAE%20GIM%202026%20Espeland%20Crash%20Scenarios%20SupervisedAutomation%20HF%20Concerns%20L4L5%20tag.pdf','Espeland · 연도별 건수')}　${ext('https://www.nhtsa.gov/laws-regulations/standing-general-order-crash-reporting','NHTSA 원자료')}　기준일 2026.12.24</footer>`;
 root.removeAttribute('aria-busy');
 function results(){
   const y=node('#sc-year').value,q=node('#sc-search').value.trim().toLowerCase(),list=node('#sc-list').value;
   isCase=['cases','light','merged'].includes(list);
   const all={cases:()=>m.cases,light:()=>m.light,merged:()=>m.cases.filter(c=>c.ids.length>1),
      versions:()=>m.events,linked:()=>m.events.filter(c=>c.scope==='비교 포함'),excluded:()=>m.out,changed:()=>m.changes}[list]();
   rows=all.filter(r=>(!y||r.year===y)&&(!q||(isCase?r.versions:[r]).some(v=>(v.id+' '+v.company+' '+v.primary).toLowerCase().includes(q))));
   node('#sc-results').innerHTML=listHtml(rows,isCase,page);
   node('[data-sc-export=current]').disabled=!rows.length;
 }
 if(key==='records'){
   for(const sel of ['#sc-list','#sc-year','#sc-search'])node(sel).oninput=()=>{page=0;results()};
   results();
 }
 const save=(items,name)=>{
   const clean=items.map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,typeof v==='string'&&/^\s*[=+\-@]/.test(v)?"'"+v:v])));
   download(csvExport(clean),'SAE_202107_202506_'+name+'.csv','text/csv;charset=utf-8');
 };
 const show=(id,v)=>showReviewModal(dialog(m,id,v));
 function showCases(id,label){
   const chart=id===29?{title:'최초 신고연도',rows:m.annual.map(a=>a.sent)}:m.charts[id-1];
   const selected=chart.rows.find(r=>r.label===label);
   showReviewModal(`<header class="dialog-header"><h2 id="record-title">${esc(chart.title)} · ${esc(label)}</h2><button data-close>닫기 ×</button></header>
    <div class="dialog-content sc-dialog"><p>우리 집계 ${fmt(selected.n)}건 ${selected.denominator?' / '+fmt(selected.denominator)+'건 중 '+selected.value.toFixed(1)+'%':''} · SAE 발표 ${selected.ref}${selected.denominator?'%':'건'}</p>
    <button id="sc-point-csv" ${selected.n?'':'disabled'}>해당 사고 CSV</button><div id="sc-point-list"></div></div>`);
   const body=document.querySelector('#sc-point-list');
   let p=0;
   const draw=()=>body.innerHTML=listHtml(selected.rows,true,p);
   draw();
   body.onclick=e=>{
     const b=e.target.closest('button');if(!b)return;
     if(b.dataset.scPage){p+=Number(b.dataset.scPage);draw()}
     if(b.dataset.scId){show(b.dataset.scId);const h=document.querySelector('#record-dialog .sc-dialog');
       const back=document.createElement('button');back.textContent='← 해당 사고 목록';back.onclick=()=>showCases(id,label);h.prepend(back);}
   };
   document.querySelector('#sc-point-csv').onclick=()=>save(caseRows(selected.rows),'사례_'+id+'_'+label);
 }
 root.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const d=b.dataset;
   if(d.scBase){basis=d.scBase;node('#sc-body').innerHTML=content();node('[aria-pressed=true]').focus({preventScroll:true});}
   else if(d.scId)show(d.scId,d.ver);
   else if(d.scPoint)showCases(Number(d.scPoint),d.label);
   else if(d.scPage){page+=Number(d.scPage);results()}
   else if(d.scExport==='cases')save(caseRows(m.cases),'대표사고_1493');
   else if(d.scExport==='compare')save(seriesRows(m),'비교수치');
   else if(d.scExport==='excluded')save(eventRows(m.out),'2023_제외신고_9');
   else if(d.scExport==='current')save(isCase?caseRows(rows):eventRows(rows),'조회_'+rows.length);
 };
}

