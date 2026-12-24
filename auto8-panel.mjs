import {VRU,vruDecision} from './vru.mjs?v=20261222.9';
import {names,definitions,otherKinds} from './auto8-rules.mjs?v=20261222.8';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n.toLocaleString('ko-KR');
const pct=(n,total)=>total?(100*n/total).toFixed(1)+'%':'—';
const narrow=(s,n)=>s.length<=n?s:s.slice(0,n)+'…';
function button(key,label,n){
 return `<button class="a8-chip" data-a8-group="${esc(key)}" aria-pressed="${key==='all'}">${esc(label)} <b>${fmt(n)}</b></button>`
}
export function autoPanel(rows,s){
 const changed=s.details.filter(d=>d.reclassified).length,other=rows.length-s.total;
 const moved=s.items.map(d=>({...d,prior:s.details.filter(x=>x.priorName===d.label).length}));
 const fresh=s.details.some(d=>!d.priorName);
 const byOther=perTarget(rows,s);
 return `<section class="support-panel a8" id="auto8">
 <div class="a8-title"><div><h3>사고 경위로 분류한 차대차 8유형</h3>
 <p>사고 발생월 ${esc(s.range)} · ${esc(s.basis)} · 상단 필터 적용</p></div>
 <div class="panel-actions"><button id="a8-import" class="a8-blue">SGO CSV 추가</button><input type="file" multiple accept=".csv,text/csv" id="a8-input" hidden>
 <button id="a8-slides" ${s.total?'':'disabled'}>8유형 PPTX</button></div></div>
 <div class="a8-columns"><div>
 <div class="a8-sub"><b>차대차 ${fmt(s.total)}건</b><span>비율 기준 · 자동차 상대 7종</span></div>
 <div class="a8-scale" aria-hidden="true"><span>사고 유형</span><span>구성비</span><span>건수</span><span>비율</span><span>${fresh?'':'증감'}</span></div>
 ${moved.map(d=>`<button class="a8-bar" data-a8-group="${d.key}" aria-pressed="false"><span>${esc(d.label)}</span>
 <span class="a8-track"><i style="width:${s.total?100*d.count/s.total:0}%"></i></span><b>${fmt(d.count)}</b><span>${pct(d.count,s.total)}</span><small>${fresh?'':(d.count>d.prior?'+':'')+fmt(d.count-d.prior)}</small></button>`).join('')}
 <p class="a8-hint">${fresh?'새 신고가 포함돼 이전 집계와의 증감은 표시하지 않습니다.':'증감은 같은 보고번호의 이전 8유형 대비 순변동입니다.'} 유형을 누르면 아래 목록에서 판정 근거를 볼 수 있습니다.</p></div>
 <div class="a8-notes">
 <h4>후진 신고 ${fmt(s.backing.length)}건의 충돌 경로</h4>
 <p>차량 한 대 이상이 후진으로 신고된 사고를 충돌 당시 움직임에 따라 구분했습니다.</p>
 <div class="a8-back">${[['K','후진충돌',s.finalBacking.length],['A','교차충돌',s.crossing.length],['X','기타',s.other.length]].map(([k,l,n])=>`<button data-a8-group="back-${k}" aria-pressed="false"><span>${l}</span><b>${fmt(n)}건</b></button>`).join('')}</div>
 <p>옆 진입로에서 후진해 진로가 교차하면 교차충돌로, 차량 밀림이나 후진 시점이 불분명하면 기타로 분류합니다.</p>
 <h4>자동차 외 상대 ${fmt(other)}건 · 원신고 기준</h4><p>취약도로이용자 여부와 유형은 04 탭에서 사고 경위에 따라 별도 집계합니다.</p>
 <div class="a8-chips">${byOther.map(([label,n])=>button('t-'+label,label,n)).join('')||'<span>선택한 자료에는 없습니다.</span>'}</div>
 </div></div>
 <details class="a8-criteria"><summary>분류기준과 판정 순서 보기</summary><p>양쪽 움직임, 접촉 부위와 사고 경위의 표현을 차례로 대조합니다. 방위는 접근 방향을 추정하는 단서이며 실제 충돌각과 다를 수 있습니다. 원문과 신고 버전이 일치하는 기존 개별 판정 842건은 그 판정을 우선합니다. 새 신고에는 아래 판정 순서를 적용합니다.</p>
 <p>유형별로 묶은 규칙입니다. 여러 조건에 해당하면 번호가 작은 규칙을 먼저 적용합니다.</p>
 <div class="a8-by-type">${Object.entries(names).map(([key,label])=>`<section><h4>${label}</h4>
 <ol>${definitions.filter(t=>t.key===key).map(t=>`<li value="${t.no}">${esc(t.why)}</li>`).join('')}</ol></section>`).join('')}</div></details>
 <div class="a8-title"><div><h3>사고별 판정과 원문</h3><p>보고번호를 누르면 신고 항목과 영문 사고 경위를 확인할 수 있습니다.</p></div>
 <button id="a8-csv">목록 CSV</button></div>
 <div class="a8-chips">${button('all','전체',rows.length)}${button('cars','차대차',s.total)}${button('other','자동차 외',other)}${button('changed','유형 변경',changed)}${button('back','후진 신고',s.backing.length)}</div>
 <div class="a8-search"><label>사례 검색 <input id="a8-query" type="search" placeholder="보고번호, 회사, 경위, 분류 근거"></label><strong id="a8-count" aria-live="polite"></strong></div>
 <div id="a8-list"></div>
 <p class="a8-hint">CSV를 추가하면 현재 브라우저에서만 합산합니다. 같은 보고번호의 최신 버전을 사용하며 새로고침하면 기본 자료로 돌아갑니다. 이 분류는 과실이나 법적 책임의 판정에 쓰지 않습니다.</p></section>`
}
function perTarget(rows,s){
 const ids=new Set(s.details.map(x=>x.r.id)),count=new Map();
 for(const r of rows)if(!ids.has(r.id)){const name=otherKinds[r.counterpart]||'기타 신고 대상';count.set(name,(count.get(name)||0)+1)}
 return [...count].sort((a,b)=>b[1]-a[1]);
}
export function autoRecords(rows,s){
 const byId=new Map(s.details.map(d=>[d.r.id,d]));
 return rows.map(r=>{
 const d=byId.get(r.id),ty=d?names[d.key]:otherKinds[r.counterpart]||'기타 신고 대상';
 const v=vruDecision(r);
 const reason=d?d.reason:v?('VRU '+v.status+(v.key?' · '+VRU.get(v.key):'')+' / '+v.reason):'신고된 충돌 상대가 '+r.counterpart+'로, '+ty+' 항목에 집계합니다.';
 const data={'Report ID':r.id,'Report Version':r.version,사고발생월:r.month,보고회사:r.company,분류범위:d?'차대차':'그 외',최종유형:ty,판정근거:reason,이전유형:d?.priorName||'',규칙단독:d?names[d.algorithm.key]:'',자동규칙번호:d?.algorithm.rule||'',규칙근거:d?.algorithm.reason||'',상대종류:r.counterpart,VRU판정:v?.status||'',이용자유형:VRU.get(v?.key)||'',자율차동작:r.raw['SV Pre-Crash Movement'],상대동작:r.raw['CP Pre-Crash Movement'],자율차접촉:d?.c?.sv.label||'',상대접촉:d?.c?.cp.label||'',경위버전:r.narrativeVersion,사고경위:r.narrative};
 return {r,d,ty,reason,data,hay:Object.values(data).join(' ').toLowerCase()}
 }).sort((a,b)=>b.r.month.localeCompare(a.r.month)||b.r.id.localeCompare(a.r.id,'en',{numeric:true}));
}
export function bindAuto(el,rows,s,actions){
 const all=autoRecords(rows,s),get=k=>el.querySelector('#a8-'+k);let group='all',label='전체',page=0,filtered=[];
 const draw=()=>{
  const word=get('query').value.trim().toLowerCase();
  filtered=all.filter(({d,hay,ty})=>hay.includes(word)&&(group==='all'||(group==='cars'&&!!d)||(group==='other'&&!d)||(group==='changed'&&d?.reclassified)||(group==='back'&&d?.backing)||(group==='back-'+d?.key&&d?.backing)||d?.key===group||!d&&group==='t-'+ty));
  const total=filtered.length;get('count').textContent=label+' · '+fmt(total)+'건';get('csv').disabled=!total;
  el.querySelectorAll('[data-a8-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.a8Group===group)));
  get('list').innerHTML=total?`<div class="table-scroll"><table><thead><tr><th>보고번호</th><th>발생월</th><th>보고 회사</th><th>사고 유형·상대</th><th>판정 근거</th></tr></thead><tbody>
   ${filtered.slice(page*12,page*12+12).map(({r,d,ty,reason})=>`<tr><td><button class="text-button" data-a8-id="${esc(r.id)}">${esc(r.id)}</button></td><td>${esc(r.month)}</td><td title="${esc(r.company)}">${esc(narrow(r.company,21))}</td><td><strong>${esc(ty)}</strong>${d?.reclassified?`<small>변경 전 · ${esc(d.priorName)}</small>`:''}</td><td>${esc(reason)}</td></tr>`).join('')}
   </tbody></table></div><div class="a8-pager"><button data-a8-page="-1" ${page?'':'disabled'}>이전</button><span>${page+1} / ${Math.ceil(total/12)}</span><button data-a8-page="1" ${page*12+12>=total?'disabled':''}>다음</button></div>`:'<p>선택한 조건에 맞는 사례가 없습니다.</p>';
 };
 get('query').oninput=()=>{page=0;draw()};
 get('import').onclick=()=>get('input').click();get('input').onchange=e=>{const f=[...e.target.files];e.target.value='';if(f.length)actions.upload(f)};
 get('slides').onclick=()=>actions.pptx();
 get('csv').onclick=()=>actions.csv(filtered.map(x=>Object.fromEntries(Object.entries(x.data).map(([k,v])=>[k,typeof v==='string'&&/^[\s]*[=+@-]/.test(v)?"'"+v:v]))));
 el.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 if(btn.dataset.a8Id){const row=all.find(x=>x.r.id===btn.dataset.a8Id);if(row)actions.open(row.r.id,!!row.d)}
 if(btn.dataset.a8Group){group=btn.dataset.a8Group;label=btn.querySelector('span')?.textContent||btn.firstChild.textContent.trim();if(group.startsWith('back-'))label='후진 신고 중 '+label;
 get('query').value='';page=0;draw();if(!btn.classList.contains('a8-chip')||group.startsWith('t-'))get('query').closest('.a8-search').scrollIntoView({block:'start'});}
 if(btn.dataset.a8Page){page+=Number(btn.dataset.a8Page);draw();get('count').scrollIntoView({block:'center'})}
 });draw();
}