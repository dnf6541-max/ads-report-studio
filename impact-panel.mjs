import {impactLabels,impactCounts,book,classify,summarize,rate,impactFields} from './impact.mjs?v=20261222.11';
const fmt=n=>n.toLocaleString('ko-KR');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const modes=['주행·충돌 비율','충돌 상대','연도별 추이'];
const labels=impactLabels;
const valKey=['motion','role','g'];
function cell(t,n,k='',i=-1,label='전체'){
 const v=rate(n,t.n),title=esc(t.label+' · '+label+' '+fmt(n)+'건 / '+fmt(t.n)+'건');
 const tone=k==='motion'?'move':k==='role'?'role':'group';
 if(!n)return `<td class="ip-zero">${t.n?'0.0%':'—'}</td>`;
 return `<td class="${tone}"><button data-ip-list="${t.i}|${k}|${i}" title="${title}" aria-label="${title}" style="--ip-p:${v}"><b>${k?v:fmt(n)}</b>${k?`<small>${fmt(n)}건</small>`:''}</button></td>`;
}
function matrix(a,mode){
 const opp=mode===1;
 const header=opp?book.groups:labels;
 return `<div class="ip-scroll" tabindex="0"><table class="ip-table${opp?'':' ip-four'}"><thead><tr><th rowspan="2">사고유형</th><th rowspan="2">전체 건수</th>${opp?'<th colspan="8">최초 충돌 상대</th>':'<th colspan="2" class="move">자율차의 직전 주행 상태</th><th colspan="2" class="role">자율차의 충돌 역할</th>'}</tr><tr>${header.map(l=>`<th>${l}</th>`).join('')}</tr></thead><tbody>${a.rows.map(t=>`<tr><th scope="row">${t.label}</th>${cell(t,t.n)}${(opp?[t.g]:[t.m.slice(0,2),t.r.slice(0,2)]).map((xs,j)=>xs.map((n,i)=>cell(t,n,opp?'g':valKey[j],i,(opp?book.groups:j?book.role:book.motion)[i])).join('')).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function trends(rows){
 const years=[...new Set(rows.map(r=>r.month?.slice(0,4)||'불명'))].sort();
 const list=years.map(y=>({y,...summarize(rows.filter(r=>(r.month?.slice(0,4)||'불명')===y))}));
 return `<div class="ip-scroll" tabindex="0"><table class="ip-table ip-four"><thead><tr><th>발생연도</th><th>보고 건수</th>${labels.map(v=>`<th>${v}</th>`).join('')}</tr></thead><tbody>${list.map(({y,sum})=>`<tr><th scope="row">${y}년</th><td>${fmt(sum.n)}</td>${impactCounts(sum).map((n,i)=>`<td class="${i<2?'move':'role'}"><b>${rate(n,sum.n)}</b><small>${n}건</small></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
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
const amended=x=>x.movementReason.startsWith('17건 재분류');
function contents(rows,p){
 const filtered=select(rows,p),a=summarize(filtered),s=a.sum;
 const auto=a.all.filter(x=>x.source!=='보고 버전 대조').length;
 const metrics=impactCounts(s);
 const revised=a.all.filter(x=>amended(x)).length;
 return `<div class="ip-top"><div><div class="ip-tag">SGO · SAE 발표 11유형 재구성</div><h3>사고 직전 주행 상태와 충돌 역할</h3><p>자율차 기준 <strong>${fmt(s.n)}건</strong> · 상단 선택 @운행@ 중 현재 분석 범위</p></div>
 <div class="ip-actions"><button data-ip="table" ${s.n?'':'disabled'}>요약 CSV</button><button data-ip="evidence" ${s.n?'':'disabled'}>판정 근거 CSV</button></div></div>
 <div class="ip-tools"><label>분석 대상<select data-ip-key="scope">${opts(['선택 보고 전체','30초 작동 기준 경량차'],p.scope)}</select></label>
 <label>충돌 상대<select data-ip-key="group">${opts(['전체',...book.groups],p.group)}</select></label>
 <label>사고유형<select data-ip-key="type">${opts(['전체',...book.types],p.type)}</select></label>
 <label>사고 시점<select data-ip-key="engaged">${opts(['전체','ADS 운행'],p.engaged)}</select></label>
 <button data-ip="clear">분석 조건 초기화</button></div>
 <div class="ip-stats">${metrics.map((n,i)=>`<button data-ip-list="-1|${i<2?'motion':'role'}|${i%2}" ${n?'':'disabled'}><span>${labels[i]}</span><b>${rate(n,s.n)}</b><small>${fmt(n)}건</small></button>`).join('')}</div>
 <div class="ip-switch">${modes.map((label,i)=>`<button data-ip-mode="${i}" aria-pressed="${i===p.mode}">${label}</button>`).join('')}</div>
 <p class="ip-desc">${p.mode===2?'해당 발생연도 전체 건수를 분모로 계산합니다. 시작·종료 연도는 일부 월만 포함할 수 있습니다.':'각 행의 전체 건수가 분모입니다. 수치를 누르면 해당 보고번호와 원문을 볼 수 있습니다.'} ${p.mode===1?'연석이나 장벽에 닿으면 차대사물, 외부 접촉 없이 이탈·전복하면 차량단독입니다.':'가속·정속·변화 미확인과 역할 판단 불가·비접촉도 분모에 포함합니다. 네 비율은 서로 합산하지 않습니다.'}</p>
 ${!s.n?'<p class="ip-empty">선택 조건에 맞는 보고가 없습니다. 기간이나 충돌 상대를 변경하세요.</p>':p.mode===2?trends(filtered):matrix(a,p.mode)}
 <p class="ip-desc">충돌은 자율차가 상대를 친 경우, 피충돌은 상대가 자율차를 친 경우입니다. 사고 원인이나 법적 책임을 뜻하지 않습니다.</p>
 <details class="ip-def"><summary>분류기준과 재분류 사례 보기</summary>
 <div><section><h4>정지율과 감속 확인율</h4>
 <p><b>정지율</b>은 첫 접촉 직전 자율차가 완전히 멈춰 있던 비율입니다. 주차를 포함합니다. 감속한 뒤 멈춘 차량은 정지로만 셉니다.</p>
 <p><b>감속 확인율</b>은 접촉 직전까지 자율차가 속도를 줄이거나 제동 중이던 비율입니다. 상대차의 감속과 접촉 뒤 제동은 제외합니다.</p>
 <p>경위의 주어와 사건 순서를 직전 속도와 신고 동작에 대조합니다. 시점이 다르면 첫 접촉 직전 행동이 분명한 경위를 우선합니다. 한 시점의 속도만으로 가속·감속·정속을 판단하지 않습니다.</p></section>
 <section><h4>충돌률과 피충돌률</h4>
 <p><b>충돌률</b>은 자율차가 상대를 친 비율이고, <b>피충돌률</b>은 상대가 자율차를 친 비율입니다. 자율차에 직접 닿은 첫 접촉을 기준으로 진행 방향과 접촉부위를 대조합니다.</p>
 <p>접촉 주체가 불분명하면 판단 불가로, 직접 닿지 않으면 비접촉으로 둡니다. 비접촉은 사건 직전의 주행 상태를 사용합니다.</p>
 <p>네 지표 모두 해당 행의 전체 건수로 나눕니다. 정지한 자율차가 뒤에서 추돌당하면 정지율과 피충돌률에 각각 한 번 포함됩니다.</p></section></div>
 <h4>기본 자료 3,429건 중 17건 재분류</h4>
 <p>속도 변화 미확인 1,070건 중 정지 4건, 감속 10건, 가속 3건을 확인했습니다. 미확인 1,053건은 그대로 두었습니다. 재분류한 17건 가운데 차단봉 접촉(30270-11594)과 밴의 좌후방 접촉(30413-7704)은 첫 접촉을 근거로 피충돌로 정정했습니다.</p>
 ${revised?`<button data-ip="amended">선택 범위의 재분류 사례 ${revised}건 보기</button>`:''}
 <p>추가·변경 신고는 자동 규칙으로 분류하므로 엑셀과 세부 판정이 다를 수 있습니다.</p></details>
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
  if(ip==='amended'){open('주행 상태 재분류',rs.filter(r=>amended(classify(r))));return}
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
    if(p.mode===1)book.groups.forEach((key,i)=>{v[key+' 건수']=t.g[i];v[key+' 비율']=rate(t.g[i],t.n)});
    else impactCounts(t).forEach((n,i)=>{v[['정지','감속 확인','충돌','피충돌'][i]+' 건수']=n;v[labels[i]]=rate(n,t.n)});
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
