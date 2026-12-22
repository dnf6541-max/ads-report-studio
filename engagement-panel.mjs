import {levelNames} from './engagement-review.mjs?v=20261222.2';
import {STATUS,pct} from './analysis.mjs?v=20261222.2';
const num=n=>n.toLocaleString('ko-KR');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const source='https://static.nhtsa.gov/odi/ffdd/sgo-2021-01/SGO-2021-01_Data_Element_Definitions.pdf#page=10';
const rowStatus=r=>r.raw['Engagement Status']?.trim()||'항목 없음·미기재';
const states={include:'ADS 운행',non_ads:'수동·원격·해제',insufficient:'근거 부족',conflict:'기록 상충'};
const label=r=>states[r.decision]||STATUS[r.decision];
const prev=r=>r.engagement?.previous==='approved'?'일괄 승인 · 미판정':states[r.engagement?.previous]||'—';
const level=r=>levelNames[r.engagement?.level]||'별도 검토';
export function reviewFields(r){
 return {재검토일:r.engagement?'2026-12-22':'',재검토전:prev(r),운행분류:label(r),운행판단기준:level(r),운행판단원문:r.engagement?.quote||''};
}
export function engagementCSV(rows){
 return rows.map(r=>({보고번호:r.id,보고회사:r.company,사고발생월:r.month,최신버전:r.version,근거경위버전:r.narrativeVersion,
   연결보고:r.members.join(' · '),'Engagement Status':r.raw['Engagement Status']||'',...reviewFields(r),판단이유:r.reason,사고경위:r.narrative}));
}
export function evidenceBox(r){
 if(!r.engagement)return '';
 return `<section class="eng-proof"><strong>${esc(level(r))} · ${esc(rowStatus(r))}</strong>
 <p>재검토 전 ${esc(prev(r))} → 현재 ${esc(label(r))} · 경위 v${esc(r.narrativeVersion)} 발췌</p>
 <blockquote lang="en">${esc(r.engagement.quote)}</blockquote></section>`;
}
const count=(rows,key)=>rows.filter(r=>r.decision===key).length;
const byLevel=(rows,k)=>rows.filter(r=>r.engagement?.level===k).length;
const statusList=rows=>[...new Set(['Verified Engaged','Verified Not Engaged','Alleged Engaged','Unknown - see Narrative','항목 없음·미기재',...rows.map(rowStatus)])].filter(v=>rows.some(r=>rowStatus(r)===v));
const keys=[...Object.keys(states),'other'];
const select=(rows,status,decision)=>rows.filter(r=>(!status||rowStatus(r)===status)&&(!decision||decision===(states[r.decision]?r.decision:'other')));
export function engagementPanel(rows){
 const total=rows.length,active=count(rows,'include'),v=byLevel(rows,'V'),names=statusList(rows);
 const reviewed=rows.filter(r=>r.engagement),before=reviewed.filter(r=>r.engagement.previous==='include').length;
 const added=reviewed.filter(r=>r.engagement.previous==='approved');
 const revised=reviewed.filter(r=>r.engagement.previous!=='approved'&&r.engagement.previous!==r.decision);
 const other=rows.some(r=>!states[r.decision]),cols=keys.filter(k=>k!=='other'||other);
 const cell=(n,status='',decision='')=>n?`<button class="eng-count" data-eng-status="${esc(status)}" data-eng-decision="${decision}" aria-label="${esc(status||'모든 신고값')} · ${esc(states[decision]||(decision?'그 외':'전체'))} ${n}건">${num(n)}</button>`:'0';
 function line(status){
  const rs=select(rows,status);
  return `<tr><th scope="row">${esc(status||'합계')}</th>${cols.map(k=>`<td>${cell(select(rs,'',k).length,status,k)}</td>`).join('')}<td>${cell(rs.length,status)}</td></tr>`;
 }
 const cats=[['A','경위에 최초 접촉 또는 사고 당시 작동이 명시됨'],['B','주행 모드, 차량의 자동 조작, 개입 순서로 판단'],['V','사고 당시 작동 명시는 없고 사전 해제 근거도 없음']];
 return `<section class="support-panel eng-panel" id="engagement" aria-label="ADS 운행 재분류">
 <div class="eng-head"><div><div class="eyebrow">2026.12.22 · 신고값과 사고 경위 대조</div><h3>ADS 운행으로 분류한 근거</h3></div>
 <button type="button" class="primary" id="eng-export">선택 범위 ${num(total)}건 CSV</button></div>
 <p class="eng-result">선택한 ${num(total)}건 중 <strong>${num(active)}건${total?' ('+pct(active,total)+'%)':''}</strong>을 ADS 운행으로 분류했습니다.${reviewed.length===total&&total&&rows.some(r=>r.decision!=='include')?` 재검토 전에는 같은 보고 중 ${num(before)}건이 운행으로 분류됐습니다.`:''}</p>
 <div class="eng-evidence">${cats.map(([k,tip])=>`<button type="button" data-eng-level="${k}"><span>${levelNames[k]}</span><strong>${num(byLevel(rows,k))}<small>건</small></strong><small>${tip}</small></button>`).join('')}</div>
 ${reviewed.length!==total?`<p>이번 재검토와 원본 버전이 일치하는 보고는 ${num(reviewed.length)}건입니다. 나머지는 별도 검토 기록을 따릅니다. 이 중 ADS 운행은 ${num(active-count(reviewed,'include'))}건입니다.</p>`:''}
 ${added.length||revised.length?`<details class="eng-method"><summary>재검토로 바뀐 보고 보기</summary>
 ${added.length?`<p>기존 일괄 승인 <button class="text-button" data-eng-history="batch">${num(added.length)}건</button> 가운데 ${Object.entries(states).map(([key,name])=>[name,count(added,key)]).filter(([,n])=>n).map(([name,n])=>name+' '+num(n)+'건').join(', ')}으로 분류했습니다.</p>`:''}
 ${revised.length?`<p>기존 운행 판정이 달라진 ${num(revised.length)}건입니다. 보고번호를 누르면 원문을 볼 수 있습니다.</p>${revised.map(r=>`<p><button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button> · ${esc(prev(r))} → ${esc(label(r))}<br>${esc(r.reason)}</p>`).join('')}`:''}</details>`:''}
 <h4>신고값별 최종 분류</h4>
 <div class="table-scroll"><table class="eng-matrix" aria-label="Engagement Status와 최종 분류"><thead><tr><th scope="col">Engagement Status</th>${cols.map(k=>`<th scope="col">${states[k]||'그 외'}</th>`).join('')}<th scope="col">전체</th></tr></thead><tbody>${names.map(line).join('')}</tbody><tfoot>${line('')}</tfoot></table></div>
 <p class="data-help">표의 숫자나 위의 근거를 누르면 해당 보고를 아래에서 확인할 수 있습니다. 신고값 기준 추정 ${num(v)}건도 ADS 운행에 포함됩니다.</p>
 <details class="eng-method"><summary>사고 전후에 제어권이 바뀌면 어떻게 판정하나요?</summary>
 <p><a href="${source}" target="_blank" rel="noopener noreferrer">NHTSA SGO 항목 22 ↗</a>의 신고 범위는 충돌 시작 30초 전부터 충돌 종료까지입니다. Verified Engaged를 우선 적용하되 최초 접촉 전에 수동전환·원격 직접제어·ADS 해제가 확인되면 운행에서 제외했습니다. 접촉 후 전환은 최초 접촉 당시 분류에 영향을 주지 않습니다.</p>
 <p>원격 지원이나 운전자 탑승만으로는 제어권 인수로 보지 않았습니다. 개입 시점이 모호하면 근거 부족, Verified Not Engaged와 충돌 당시 작동 명시가 엇갈리면 기록 상충으로 구분했습니다. 구형 양식은 실제 주행 모드나 자동제어 정황이 있어야 포함했습니다.</p>
 <p>사고·차량별 대표 보고에 대해 경위 전체의 작동·해제 문구를 규칙으로 대조하고 예외를 별도로 검토했습니다. 비공개·불완전한 경위가 있으며 차량 로그로 확인한 결과나 과실 판단은 아닙니다. 최신 신고와 근거 경위의 버전이 다르면 두 버전을 원문 창에서 볼 수 있습니다.</p></details>
 <div class="eng-tools"><input type="search" id="eng-query" placeholder="보고번호 또는 회사 검색" aria-label="재분류 보고 검색"><button id="eng-reset" type="button">전체 보기</button><button id="eng-download" type="button">조회 결과 CSV</button></div>
 <div id="eng-list" aria-live="polite"></div></section>`;
}
export function bindEngagement(root,rows,save){
 if(!root)return;
 const q=s=>root.querySelector(s),result=q('#eng-list'),search=q('#eng-query');
 let base=rows,matched=rows,page=0,caption='전체',size=8;
 function draw(){
  const term=search.value.toLowerCase().trim();
  matched=term?base.filter(r=>(r.id+' '+r.company+' '+r.members.join(' ')).toLowerCase().includes(term)):base;
  const pages=Math.max(1,Math.ceil(matched.length/size));
  result.innerHTML=`<div class="pagination"><strong>${esc(caption)} · ${num(matched.length)}건</strong><div><button type="button" data-eng-step="-1" ${page?'':'disabled'}>이전</button> ${page+1} / ${pages} <button type="button" data-eng-step="1" ${page+1<pages?'':'disabled'}>다음</button></div></div>
  ${matched.length?`<div class="table-scroll"><table aria-label="보고별 운행상태 판정"><thead><tr><th>보고번호 · 원문</th><th>발생월 · 회사</th><th>신고값</th><th>최종 분류</th><th>판단 근거</th></tr></thead><tbody>${matched.slice(size*page,size*(page+1)).map(r=>`<tr><td><button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button></td><td>${esc(r.month)} · ${esc(r.company)}</td><td>${esc(rowStatus(r))}</td><td>${esc(label(r))}</td><td>${esc(level(r))}</td></tr>`).join('')}</tbody></table></div>`:'<p>해당하는 보고가 없습니다.</p>'}`;
  q('#eng-download').disabled=matched.length===0;
 }
 search.oninput=()=>{page=0;draw();};
 q('#eng-export').onclick=()=>save(rows);
 q('#eng-download').onclick=()=>save(matched);
 root.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  const {engStep,engLevel,engStatus,engDecision}=button.dataset;
  if(engStep){page+=+engStep;draw();return;}
  if(engLevel){base=rows.filter(r=>r.engagement?.level===engLevel);caption=levelNames[engLevel];}
  else if(button.dataset.engHistory==='batch'){base=rows.filter(r=>r.engagement?.previous==='approved');caption='기존 일괄 승인';}
  else if(engStatus!==undefined){base=select(rows,engStatus,engDecision);caption=[engStatus,states[engDecision]||(engDecision?'그 외':'')].filter(Boolean).join(' · ')||'전체';}
  else if(button.id==='eng-reset'){base=rows;caption='전체';}
  else return;
  root.querySelectorAll('[aria-pressed]').forEach(x=>x.removeAttribute('aria-pressed'));
  if(button.id!=='eng-reset')button.setAttribute('aria-pressed','true');
  page=0;search.value='';draw();
  if(button.id!=='eng-reset')result.scrollIntoView({block:'nearest'});
 });
 draw();
}
