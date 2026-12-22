import {book,classify,summarize,rate,impactFields} from './impact.mjs?v=20261222.10';
const fmt=n=>n.toLocaleString('ko-KR');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const modes=['주행·충돌 비율','충돌 상대','연도별 추이'];
const labels=['정지율','감속률','가속률','정속률','변화 미확인','충돌률','피충돌률','판단 불가','비접촉'];
const valKey=['motion','role','g'];
function cell(t,n,k='',i=-1,label='전체'){
 const v=rate(n,t.n),title=esc(t.label+' · '+label+' '+fmt(n)+'건 / '+fmt(t.n)+'건');
 const tone=k==='motion'?'move':k==='role'?'role':'group';
 if(!n)return `<td class="ip-zero">${t.n?'0':'—'}</td>`;
 return `<td class="${tone}"><button data-ip-list="${t.i}|${k}|${i}" title="${title}" aria-label="${title}" style="--ip-p:${v}"><b>${k?v:fmt(n)}</b>${k?`<small>${fmt(n)}건</small>`:''}</button></td>`;
}
function matrix(a,mode){
 const opp=mode===1;
 const header=opp?book.groups:labels;
 return `<div class="ip-scroll" tabindex="0"><table class="ip-table"><thead><tr><th rowspan="2">사고유형</th><th rowspan="2">전체 건수</th>${opp?'<th colspan="8">최초 충돌 상대</th>':'<th colspan="5" class="move">자율차의 직전 주행 상태</th><th colspan="4" class="role">자율차의 충돌 역할</th>'}</tr><tr>${header.map(l=>`<th>${l}</th>`).join('')}</tr></thead><tbody>${a.rows.map(t=>`<tr><th scope="row">${t.label}</th>${cell(t,t.n)}${(opp?[t.g]:[t.m,t.r]).map((xs,j)=>xs.map((n,i)=>cell(t,n,opp?'g':valKey[j],i,(opp?book.groups:j?book.role:book.motion)[i])).join('')).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function trends(rows){
 const years=[...new Set(rows.map(r=>r.month?.slice(0,4)||'불명'))].sort();
 const list=years.map(y=>({y,...summarize(rows.filter(r=>(r.month?.slice(0,4)||'불명')===y))}));
 return `<div class="ip-scroll" tabindex="0"><table class="ip-table"><thead><tr><th>발생연도</th><th>보고 건수</th>${labels.map(v=>`<th>${v}</th>`).join('')}</tr></thead><tbody>${list.map(({y,sum})=>`<tr><th scope="row">${y}년</th><td>${fmt(sum.n)}</td>${[...sum.m,...sum.r].map((n,i)=>`<td class="${i<5?'move':'role'}"><b>${rate(n,sum.n)}</b><small>${n}건</small></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function opts(names,selected){
 return names.map((s,i)=>`<option value="${i}" ${selected===i?'selected':''}>${s}</option>`).join('');
}
function select(rows,p){
 return rows.filter(r=>{
  const x=classify(r);
  return (!p.group||x.g+1===p.group)&&(!p.scope||x.light)&&(!p.type||x.type+1===p.type)&&(!p.engaged||r.decision==='include');
 });
}
function contents(rows,p){
 const filtered=select(rows,p),a=summarize(filtered),s=a.sum;
 const auto=a.all.filter(x=>x.source!=='보고 버전 대조').length;
 const metrics=[...s.m.slice(0,3),...s.r.slice(0,2)];
 return `<div class="ip-top"><div><div class="ip-tag">SGO · SAE 발표 11유형 재구성</div><h3>사고 직전 주행 상태와 충돌 역할</h3><p>자율차 기준 <strong>${fmt(s.n)}건</strong> · 상단 선택 @운행@ 중 현재 분석 범위</p></div>
 <div class="ip-actions"><button data-ip="table" ${s.n?'':'disabled'}>요약 CSV</button><button data-ip="evidence" ${s.n?'':'disabled'}>판정 근거 CSV</button></div></div>
 <div class="ip-tools"><label>분석 대상<select data-ip-key="scope">${opts(['선택 보고 전체','30초 작동 기준 경량차'],p.scope)}</select></label>
 <label>충돌 상대<select data-ip-key="group">${opts(['전체',...book.groups],p.group)}</select></label>
 <label>사고유형<select data-ip-key="type">${opts(['전체',...book.types],p.type)}</select></label>
 <label>사고 시점<select data-ip-key="engaged">${opts(['전체','ADS 운행'],p.engaged)}</select></label>
 <button data-ip="clear">분석 조건 초기화</button></div>
 <div class="ip-stats">${metrics.map((n,i)=>`<button data-ip-list="-1|${i<3?'motion':'role'}|${i<3?i:i-3}" ${n?'':'disabled'}><span>${labels[[0,1,2,5,6][i]]}</span><b>${rate(n,s.n)}</b><small>${fmt(n)}건</small></button>`).join('')}</div>
 <div class="ip-switch">${modes.map((label,i)=>`<button data-ip-mode="${i}" aria-pressed="${i===p.mode}">${label}</button>`).join('')}</div>
 <p class="ip-desc">${p.mode===2?'해당 발생연도 전체 건수를 분모로 계산합니다. 시작·종료 연도는 일부 월만 포함할 수 있습니다.':'각 행의 전체 건수가 분모입니다. 수치를 누르면 해당 보고번호와 원문을 볼 수 있습니다.'} ${p.mode===1?'연석이나 장벽에 닿으면 차대사물, 외부 접촉 없이 이탈·전복하면 차량단독입니다.':'정속·변화 미확인과 판단 불가·비접촉도 분모에 포함합니다.'}</p>
 ${!s.n?'<p class="ip-empty">선택 조건에 맞는 보고가 없습니다. 기간이나 충돌 상대를 변경하세요.</p>':p.mode===2?trends(filtered):matrix(a,p.mode)}
 <p class="ip-desc">충돌은 자율차가 상대를 친 경우, 피충돌은 상대가 자율차를 친 경우입니다. 사고 원인이나 법적 책임을 뜻하지 않습니다.</p>
 <details class="ip-def"><summary>정지·감속·가속과 충돌·피충돌 판정 기준</summary>
 <div><section><h4>주행 상태</h4><p>최초 접촉 직전 자율차의 마지막 동작을 봅니다. 제동 후 완전히 멈췄다면 정지, 속도를 줄이는 중이면 감속입니다. 주차도 정지에 포함합니다. 0 mph와 신고 동작이 경위와 충돌하면 접촉 시점이 명확한 경위를 우선합니다.</p><p>실제로 속도를 높였다는 근거가 있어야 가속입니다. 상대차 가속과 단순 출발은 제외합니다. 일정 속도 유지가 명시된 경우만 정속으로, 나머지는 변화 미확인으로 둡니다.</p></section>
 <section><h4>최초 접촉과 분모</h4><p>동사의 주어와 대상, 접촉부위, 진행 방향과 접촉 순서를 대조합니다. 연쇄 사고에서는 자율차에 처음 닿은 충격을 봅니다. 개문이나 동시 접촉 등으로 확인하기 어려우면 판단 불가, 자율차에 직접 닿지 않으면 비접촉입니다.</p><p>예를 들어 유형별 가속률은 가속 건수를 해당 유형 전체 건수로 나눈 값입니다. 주행 상태 5개와 역할 4개는 각각 100%이며 반올림 오차가 생길 수 있습니다.</p></section></div>
 <p>기본 3,429건의 보고별 경위에 규칙을 적용하고 일부 상충 사례를 보정했습니다. 새 보고와 변경된 버전에는 보수적인 자동 규칙을 적용합니다. 추가 자료는 엑셀 수식과 세부 판정이 다를 수 있습니다.</p></details>
 ${auto?`<p class="ip-desc">기존 원문과 달라 자동분류한 보고가 ${fmt(auto)}건 있습니다.</p>`:''}`.replace('@운행@',fmt(rows.length)+'건');
}
export function impactPanel(rows,light=false){
 return `<section id="impact" class="support-panel ip" aria-label="사고유형별 주행 및 충돌 분석">${contents(rows,{scope:+light,group:0,type:0,engaged:0,mode:0})}</section>`;
}
export function bindImpact(root,rows,{save,open,light=false}){
 if(!root)return;
 const p={scope:+light,group:0,type:0,engaged:0,mode:0};
 const refresh=()=>{root.innerHTML=contents(rows,p);};
 root.onchange=e=>{const k=e.target.dataset.ipKey;if(!Object.hasOwn(p,k))return;p[k]=Number(e.target.value);refresh();root.querySelector('[data-ip-key="'+k+'"]')?.focus({preventScroll:true});};
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const {ipMode,ip,ipList}=b.dataset;
  if(ipMode!==undefined){p.mode=Number(ipMode);refresh();return}
  if(ip==='clear'){Object.assign(p,{scope:+light,group:0,type:0,engaged:0,mode:0});refresh();return}
  const rs=select(rows,p);
  if(ipList){
   const [ii,k,jj]=ipList.split('|'),i=Number(ii),j=Number(jj);
   const label=[i<0?'선택 전체':book.types[i],k?({motion:book.motion,role:book.role,g:book.groups})[k][j]:''].filter(Boolean).join(' · ');
   open(label,rs.filter(r=>{const x=classify(r);return (i<0||x.type===i)&&(!k||x[k]===j)}));return
  }
  const context={분석대상:p.scope?'30초 기준 경량차':'선택 보고 전체',상대필터:book.groups[p.group-1]||'전체',유형필터:book.types[p.type-1]||'전체',시점필터:p.engaged?'ADS 운행':'전체'};
  if(ip==='evidence')save('주행_충돌_판정근거',rs.map(r=>({...context,보고번호:r.id,버전:r.version,경위버전:r.narrativeVersion,발생월:r.month,보고회사:r.company,상대원값:r.counterpart,사고직전속도mph:r.raw['SV Precrash Speed (MPH)'],자율차동작:r.raw['SV Pre-Crash Movement'],상대동작:r.raw['CP Pre-Crash Movement'],...impactFields(r)})));
  if(ip==='table'){
   const a=summarize(rs);
   const list=p.mode!==2?a.rows:[...new Set(rs.map(r=>r.month.slice(0,4)))].sort().map(y=>({...summarize(rs.filter(r=>r.month.startsWith(y))).sum,label:y}));
   save('주행_충돌_요약',list.map(t=>{
    const v={...context,[p.mode===2?'발생연도':'사고유형']:t.label,전체건수:t.n};
    for(const [keys,counts]of [[book.motion,t.m],[book.role,t.r],[book.groups,t.g]])keys.forEach((key,i)=>{v[key+' 건수']=counts[i];v[key+' 비율']=rate(counts[i],t.n)});
    return v;
   }));
  }
 };
}
export function impactRecord(r){
 const x=classify(r);
 return `<section class="ip-record"><h3>${x.typeName} · ${x.group}${x.subName?' · '+x.subName:''}</h3>
 <p>${esc(x.typeReason)} · ${x.source}</p><div><section><b>직전 상태　${x.movement}</b><p>${esc(x.movementReason)}</p>${x.moveClip?`<blockquote>${esc(x.moveClip)}</blockquote>`:''}</section>
 <section><b>충돌 역할　${x.contact}</b><p>${esc(x.roleReason)}</p>${x.roleClip?`<blockquote>${esc(x.roleClip)}</blockquote>`:''}</section></div><small>자율차 기준 최초 접촉입니다. 가해·피해나 과실을 뜻하지 않습니다.</small></section>`;
}
