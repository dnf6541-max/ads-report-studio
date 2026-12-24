import {impactPanel,bindImpact,impactRecord} from './impact-panel.mjs?v=20261224.2';
import {impactLabels,impactCounts,classify,impactFields,summarize,rate as impactRate} from './impact.mjs?v=20261222.11';
import {vruPanel,vruRecord} from './vru-panel.mjs?v=20261222.9';
import {vruKey,vruLabel,vruCSV} from './vru.mjs?v=20261222.9';
import {autoPanel,bindAuto} from './auto8-panel.mjs?v=20261224.1';
import {engagementPanel,bindEngagement,engagementCSV,evidenceBox,reviewFields} from './engagement-panel.mjs?v=20261222.2';
import {saePanel,saeAnalysis,saeCSV,saeAudit,studyPeriod,saeHighlights,saeEvidence,evidenceKeys} from './sae-performance.mjs?v=20261224.2';
import {monthlyTrend,trendPanel,bindTrend,trendSVG,trendCSV,trendPNG} from './monthly-trend.mjs?v=20261222.2';
import {monthlyGroups,monthlyPanel,monthlyCSV,monthlySVG} from './monthly-boxplot.mjs?v=20261221.4';
import {domesticSlide,domesticPanel,bindDomestic} from './domestic-view.mjs?v=20261222.1';
import {DOMESTIC,domesticDetailRows} from './domestic-data.mjs?v=20261222.1';
import {BASE_REVIEW_ID,REVIEW_ID,reviewFigures,reviewRows,sourceList,sourceCSV,sourceRecord,reviewedPanel,reviewedSummary,reviewAudit,reviewDialog,reviewEvidence} from './vehicle-review.mjs?v=20261222.8';
import {VEHICLE_SUMMARY_ID,VEHICLE_SUMMARY_TYPES,vehicleCollisionSummary,vehicleSummaryPanel,vehicleSummaryEvidence,vehicleSummaryAudit} from './vehicle-collision-summary.mjs?v=20261221.2';
import {APPROVAL_KEY,createApproval,applyApprovals} from './manual-review.mjs?v=20261222.2';
import {reportCases} from './case-analysis.mjs?v=20261218.3';
import {caseAnalysis,caseAnalysisMarkup,caseAnalysisDataRow,caseAnalysisRequest,caseAnalysisStatus,sourceFingerprint} from './case-analysis.mjs?v=20261218.3';
import scenarioAuditLog from './scenario-audit.mjs?v=20261125.27';
import {scenarioEvidence,scenarioReviewAudit,SCENARIO_REVIEW_STATUS,scenarioReviewMeta,contactAreas} from './scenario-review.mjs?v=20261125.27';
import {scenarioDiagramSVG} from './scenario-viz.mjs?v=20261203.02';
import {caseGalleryMarkup} from './case-gallery.mjs?v=20261218.3';
import {placeSummary,placeGroup,placeKey,placeStatus,roadwayOptions,roadwayFilterLabel,roadwaySelectionLabel} from './environment.mjs?v=20261203.02';
import {analysisRows,analysisBasis,reviewedRows,tabFilter,isReviewTab,ANALYSIS_BASES,scenarioKey,scenarioLabel,roadwayKeys} from './analysis.mjs?v=20261222.9';
import {COLLISION_AUDIT,CONTROL_AUDIT} from './review-data.mjs?v=20261124.10';
import {contributionSummary,contributionEvidence,contributionInsights,contributionAudit,TIERS,CONTRIBUTION_SCOPES,compactContributionItems} from './contribution.mjs?v=20261218.2';
import {sceneFor,sceneSVG,locationInfo} from './scenes.mjs?v=20261218.2';
import {STATUS,SEVERITY,SCENARIOS,CAR,VRU,COUNTERPART,MOVEMENT,DRIVER,LIGHTING,value,pct,parseCSV,selectFields,sha256,buildModel,filtered,countBy,aggregate,contactCounts,movementGroup,sample,audit,csvExport} from './analysis.mjs?v=20261222.9';
import {surfaceSummary,transitionSummary,timingEvidence,figureCatalog,figureDataRows,extraAudit} from './supplement.mjs?v=20261222.9';
import {environmentSummary,environmentEvidence,hasField,COVERAGE,ROADWAY,ENV_SOURCES} from './environment.mjs?v=20261203.02';
import {extendedAudit,insightSummary,operatingStateSummary,operatingStateKey,OPERATING_STATES,controlSummary,controlEvidence,collisionEvidence,caseEvidence,severeSummary,isHigh,CONTROL,REASONS,FORMS} from './extended.mjs?v=20261222.9';
import {buildPptx} from './export-pptx.mjs?v=20261222.11';

import {otherSituationKeys,situationItems,situationListRows,reportSituationType,situationGroupingNote,overviewSituationPage,paginateCollisionFigure,USER_OTHER_KEY} from './structured-collision.mjs?v=20261207.13';
import {groupingPanel,bindGroupingPanel} from './collision-grouping-ui.mjs?v=20261207.13';
import {movementHeatmap,REAR_END_NOTE,heatmapSelection,heatmapCellKeys,heatmapRatio,heatmapPercent} from './structured-collision.mjs?v=20261207.13';
import {heatmapTable,bindHeatmap,readHeatmapSelection,saveHeatmapSelection} from './movement-heatmap.mjs?v=20261207.13';
import {COLLISION_BASES,collisionBasis,structuredCollision,structuredSummary,compactStructuredItems,structuredDataRow,structuredAudit,censusComparison,previousCensus,STRUCTURED_NOTE} from './structured-collision.mjs?v=20261207.13';

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Number(n).toLocaleString('ko-KR');
const COLORS=['#148b82','#277eae','#5aaac8','#d58a3b','#83949e','#b3c1c8'];
const SEVCOL={none:'#148b82',minor:'#358ebc',moderate:'#df9f44',serious:'#cb6a40',fatal:'#ad4357',unknown:'#b4bfc8'};
const NAV=[['overview','01','사고유형·발생환경'],['cases','02','중상·사망 사례'],['status','03','ADS 운행상태'],['vru','04','취약도로이용자'],['domestic','05','국내 사고현황'],['contribution','06','자율차 과실 가능 사례'],['sae','07','SAE 운행 특성 분석'],['auto8','08','유형별 주행·충돌'],['audit','✓','검산·표본 검토'],['records','↗','사고별 원문'],['data','＋','데이터·분석 기준']];
const state={tab:'overview',roadwayOpen:false,filter:{from:'',to:'',company:'',roadway:[],basis:'basic',vehicleReview:'live',contribution:'all',collisionBasis:'structured',collisionOtherKeys:[],collisionPage:0,...heatmapSelection()},situationQuery:'',heatmapMode:'count',heatmapOpen:false,figurePage:0,query:'',scope:'selected',page:1,seed:20261124,full:false,pkg:null,model:null,sources:null,busy:false,figureId:'',approvals:[],approvalActive:[],approvalStale:[]};
const GROUPING_STORAGE='ads-collision-other-v1';
let resizeObserver,figureObserver,noticeTimer,renderFigures;
const notify=(msg)=>{const el=$('#notice');el.textContent=msg;el.classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.classList.remove('show'),5500);};
const selected=()=>analysisRows(state.model,state.filter);
const selectedADS=()=>reviewedRows(selected());
const trendPrefs={metric:'both',kind:'line'};
let trendInfo;
function monthlyOverview(){
 trendInfo=monthlyTrend(state.model,state.filter);
 return trendPanel(trendInfo,trendPrefs.metric,trendPrefs.kind)+monthlyPanel(monthly());
}
const monthly=()=>monthlyGroups(selected(),state.model.basic,state.filter);
const rowsFor=tab=>isReviewTab(tab)?selectedADS():selected();
const checksForSelection=()=>[...audit(state.model,selected()),...extraAudit(state.model,selected(),selectedADS()),...extendedAudit(state.model,selected(),selectedADS()),...contributionAudit(state.model,selectedADS(),state.filter),...scenarioReviewAudit(selected()),...structuredAudit(selected(),state.filter),...vehicleSummaryAudit(selected()),...saeAudit(saeAnalysis(selected())),...reviewAudit(reviewRows(state.filter,state.model),state.filter)];
const selectionLabel=(tab='overview')=>`${analysisBasis(tabFilter(state.filter,tab)).label} · ${state.filter.from||state.filter.to?`${state.filter.from||'자료 시작'} ~ ${state.filter.to||'자료 종료'}`:'전체 기간'} · ${state.filter.company||'전체 보고 회사'} · ${roadwayFilterLabel(state.filter)}`;
const periodLabel=rows=>{const m=rows.map(r=>r.month).filter(Boolean).sort();return m.length?`${m[0]} ~ ${m.at(-1)}`:'해당 기간 자료 없음';};
const exportName=(kind)=>kind==='domestic'||kind.startsWith('domestic-')?`국내_사고현황_${kind}_2022-202609`:`ADS_${analysisBasis(state.filter).key}_${kind}_${state.filter.company?state.filter.company.replace(/[^a-zA-Z0-9가-힣]/g,'_')+'_':''}${new Date().toISOString().slice(0,10)}`;
const link=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const NHTSA='https://www.nhtsa.gov/laws-regulations/standing-general-order-crash-reporting';

async function init(){
  try{
    try{state.filter.collisionOtherKeys=otherSituationKeys({collisionOtherKeys:JSON.parse(localStorage.getItem(GROUPING_STORAGE)||'[]')});}catch{}
    try{Object.assign(state.filter,readHeatmapSelection(localStorage));}catch{}
    if(!globalThis.DecompressionStream)throw new Error('데이터 압축 해제를 지원하는 최신 Chrome, Edge, Safari 또는 Firefox를 사용하세요.');
    // Text-encoded gzip is byte-identical to the source package, and can also
    // be committed through GitHub's browser editor without a binary uploader.
    const {default:encoded}=await import('./data-base64.mjs?v=85fa5aa9836c8972');
    const packed=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    state.pkg=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
    state.pkg.domestic=DOMESTIC;state.sources=state.pkg.sources;try{state.approvals=JSON.parse(localStorage.getItem(APPROVAL_KEY)||'[]');if(!Array.isArray(state.approvals))state.approvals=[];}catch{state.approvals=[];}await rebuildApproved();try{const saved=JSON.parse(localStorage.getItem('ads-scene-overrides-v1')||'{}');state.pkg.sceneOverrides=Object.fromEntries(Object.entries(saved).filter(([id,v])=>state.model.records.some(r=>r.id===id&&r.narrativeVersion===v.narrativeVersion&&v.sourceFingerprint===sourceFingerprint(r))));}catch{}
    if(location.hash==='#vru')state.tab='vru';
    if(['#auto8','#impact'].includes(location.hash))state.tab='auto8';
    if(isStudy()||location.hash==='#sae')state.tab='sae';
    if(location.hash==='#domestic')state.tab='domestic';
    if(['#status','#engagement'].includes(location.hash))state.tab='status';
    render();
    if(['#engagement','#monthly-trend','#monthly-box','#sgo-summary','#vehicle-review','#vehicle-analysis'].includes(location.hash))requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
  }catch(error){$('#app').innerHTML=`<main class="loading"><h1>데이터를 불러오지 못했습니다</h1><p>${esc(error.message)}</p><button id="reload">다시 시도</button><p>파일을 직접 여는 대신 GitHub Pages 또는 로컬 HTTP 서버에서 실행해 주세요.</p></main>`;$('#reload').onclick=()=>location.reload();}
}

function domesticKPIs(){
 const d=DOMESTIC,last=d.annual.at(-1);
 const items=[
  ['국내 사고 누계',d.total,d.period],
  ['자율주행모드',d.ads,'국내 사고의 '+d.adsPct],
  ['일반주행모드',d.general,'국내 사고의 '+pct(d.general,d.total)+'%'],
  ['2026년 1~9월',last.count,`자율 ${last.ads}건 · 일반 ${last.general}건`]
 ];
 return '<section class="kpis" aria-label="국내 사고 요약">'+items.map(([name,n,sub])=>
  `<article class="kpi"><div class="kpi-label">${name}</div><strong>${num(n)}<small>건</small></strong><p>${sub}</p></article>`).join('')+'</section>';
}
function domesticAnnualCSV(){
 return csvExport(DOMESTIC.annual.map(y=>({
  연도:y.year,기간:y.year===2026?'1~9월':'연간',전체:y.count,자율주행모드:y.ads,일반주행모드:y.general,
  출처:DOMESTIC.source,확인일:DOMESTIC.checked
 })));
}
const isStudy=()=>/^#sae-compare(?:\/|$)/.test(location.hash);
const studySwitch=active=>`<div class="study-switch" role="group" aria-label="SAE 분석 범위">
 <a href="#sae-compare" ${active?'aria-current="page"':''}>SAE 발표 비교</a>
 <a href="#sae" ${active?'':'aria-current="page"'}>선택 범위 분석</a></div>`;
function render(){
  renderFigures=null;
  const sidebar=`<aside class="sidebar"><div class="brand"><div class="brandmark">A</div><div><strong>ADS 리포트</strong><small>REPORT STUDIO</small></div></div><div class="nav-label">ANALYSIS REPORTS</div><nav class="nav" aria-label="분석 페이지">${NAV.slice(0,8).map(navButton).join('')}</nav><div class="nav-label">DATA & VERIFICATION</div><nav class="nav" aria-label="데이터와 검증">${NAV.slice(8).map(navButton).join('')}</nav><div class="sidebar-bottom"><span class="dot"></span>브라우저에서 직접 계산<br>SGO ADS · 독립형 리포트<br>자료 스냅샷 ${esc(state.pkg.sourceSnapshot)}${link(NHTSA,'NHTSA 원자료 안내 ↗')}</div></aside>`;
  if(state.tab==='sae'&&isStudy()){
    $('#app').innerHTML=`${sidebar}<main class="workspace" id="workspace">
      <header class="study-heading"><div><div class="eyebrow">07 &nbsp; / &nbsp; SAE GIM 2026</div><h1>SAE 운행 특성 분석</h1></div>${studySwitch(true)}</header>
      <div id="sae-study" aria-busy="true"><p>사고별 신고 이력을 불러오고 있습니다.</p></div></main>`;
    const root=$('#sae-study');
    import('./sae-study.mjs?v=20261224.3').then(mod=>mod.mount(root,state.pkg.sources,{download,csvExport,showReviewModal})).catch(err=>{
      console.error(err);root.textContent='비교 자료를 열지 못했습니다. 페이지를 새로 고쳐 주세요.';root.removeAttribute('aria-busy');
    });
    return;
  }
  const rows=selected(),ads=selectedADS(),pending=filtered(state.model.basicPending,state.filter),checks=checksForSelection(),failed=checks.filter(c=>!c.ok).length;
  const carried=rows.filter(r=>r.incidentIdCarried).length,batch=rows.filter(r=>r.decision==='approved').length;
  const companies=[...new Set(state.model.basic.map(r=>r.company))].filter(Boolean).sort();
  const roadwayRows=analysisRows(state.model,{...state.filter,roadway:''});
  const places=roadwayOptions(roadwayRows,state.filter.roadway),selectedPlaces=roadwayKeys(state.filter);
  const active=NAV.find(n=>n[0]===state.tab);
  $('#app').innerHTML=`
${sidebar}
    <main class="workspace" id="workspace"><header class="topbar"><div><div class="eyebrow">EVIDENCE BEFORE INSIGHT</div><h1>ADS 사고분석 리포트 스튜디오</h1><p>사고 집계에서 실제 경위까지, 같은 근거로 확인합니다.</p></div><div class="top-actions">${state.tab==='domestic'?'<button data-action="domestic-csv">국내 연도별 CSV</button>':'<button data-action="data">CSV 업데이트</button><button data-action="csv">분석대상 CSV</button>'}<button data-action="pdf-all">7페이지 PDF</button><button class="primary" data-action="pptx-all">7페이지 PPTX</button></div></header>
    ${state.tab==='sae'?`<div class="study-live">${studySwitch(false)}<span>아래는 선택한 보고의 분석입니다. 최초 신고월 마감을 적용한 1,493건은 SAE 발표 비교에서 확인하세요.</span></div>`:''}
    <form class="filter-panel" id="filters" ${state.tab==='domestic'?'hidden style="display:none"':''}><label class="basis-filter">분석 기준<select name="basis" aria-label="분석 기준">${Object.entries(ANALYSIS_BASES).map(([k,v])=>`<option value="${k}" ${analysisBasis(state.filter).key===k?'selected':''}>${esc(v.label)} · ${num(filtered(state.model[v.source],state.filter).length)}건</option>`).join('')}</select></label><label class="collision-basis-filter">자동차 분류 기준<select name="collisionBasis" aria-label="자동차 분류 기준">${Object.entries(COLLISION_BASES).map(([k,v])=>`<option value="${k}" ${collisionBasis(state.filter)===k?'selected':''}>${esc(v)}</option>`).join('')}</select></label><label>발생월 · 시작<input type="month" name="from" aria-label="발생월 시작" value="${esc(state.filter.from)}"></label><label>발생월 · 종료<input type="month" name="to" aria-label="발생월 종료" value="${esc(state.filter.to)}"></label><label>보고 회사<select name="company" aria-label="보고 회사"><option value="">전체 보고 회사</option>${companies.map(c=>`<option value="${esc(c)}" ${state.filter.company===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label><div class="roadway-filter"><span class="filter-label">사고 발생 장소 · Roadway</span><details id="roadway-options" class="roadway-multiselect" ${state.roadwayOpen?'open':''}><summary aria-label="사고 발생 장소 · Roadway 복수 선택" title="${esc(roadwaySelectionLabel(state.filter))}">${esc(roadwaySelectionLabel(state.filter))}</summary><div class="roadway-options" role="group" aria-label="사고 발생 장소 복수 선택"><button type="button" class="text-button" data-action="reset-roadway">전체 장소로 초기화 · ${num(roadwayRows.length)}건</button>${places.map((p,i)=>`<label class="roadway-choice" for="roadway-choice-${i}"><input id="roadway-choice-${i}" type="checkbox" name="roadway" value="${esc(p.key)}" ${selectedPlaces.includes(p.key)?'checked':''}><span>${esc(p.label)} · ${num(p.count)}건</span></label>`).join('')}<p class="roadway-help">여러 장소를 함께 선택합니다.<br>선택이 없으면 전체 장소를 포함합니다.</p></div></details></div><button type="submit">적용</button><button type="button" class="ghost" data-action="reset-filter">초기화</button><div class="filter-note">미국 분석: 사고·차량 보고 기준<br>국내 공식 통계는 별도 집계</div><p class="basis-description">${esc(analysisBasis(state.filter).description)}</p></form>
    ${state.tab==='domestic'?domesticKPIs():`<section class="kpis" aria-label="선택 범위 요약"><article class="kpi"><div class="kpi-label">선택한 분석대상 · ${esc(analysisBasis(state.filter).short)}</div><strong>${num(rows.length)}<small>건</small></strong><p>${esc(periodLabel(rows))}</p></article><article class="kpi"><div class="kpi-label">ADS 운행 분류 · 추정 포함</div><strong>${num(rows.filter(r=>r.decision==='include').length)}<small>건</small></strong><p>신고값 기준 추정 ${num(ads.filter(r=>r.engagement?.level==='V').length)}건 포함</p></article><article class="kpi"><div class="kpi-label">중상·사망 보고</div><strong>${num(rows.filter(r=>['serious','fatal'].includes(r.severity)).length)}<small>건</small></strong><p>최고 피해수준 · Serious / Fatality</p></article><article class="kpi"><div class="kpi-label">검산 / 심층 검토 대기</div><strong>${failed?'확인 필요':'통과'}<small>/ ${num(pending.length)}건</small></strong><p>같은 기간·회사·장소 기준</p></article></section>`}
    ${state.tab!=='domestic'&&(state.approvalActive.length||state.approvalStale.length)?`<div class="notice-strip">이 브라우저의 사용자 승인 ${state.approvalActive.length}건 반영 · 원문 변경 등으로 미적용 ${state.approvalStale.length}건. 공개 원본에는 자동 반영되지 않습니다. <button data-action="approval-history">승인 이력·취소</button></div>`:''}
    ${state.tab!=='domestic'&&(pending.length||carried||batch)?`<div class="warning-banner scope-note">
      ${pending.length?`<div><strong>기본 통계 ${num(filtered(state.model.basic,state.filter).length)}건</strong> · 검토·승인 완료 ${num(filtered(state.model.ads,state.filter).length)}건 + <button class="text-button" data-action="pending">검토 대기 ${num(pending.length)}건</button></div>
      <div>${isReviewTab(state.tab)?`이 페이지는 검토·승인을 마친 ${num(ads.length)}건을 기준으로 분석합니다.`:state.filter.basis==='basic'?'대기 건도 신고 항목 기준 사고 유형과 기본 통계에 포함했습니다. 운행상태·사례·과실 가능성은 검토·승인 후 반영합니다.':'현재 선택한 분석 기준에서는 대기 건을 제외합니다.'}</div>`:''}
      ${batch?`<div>선택한 보고 중 <button class="text-button" data-action="batch">일괄 승인 ${num(batch)}건</button>은 사고 당시 운행상태를 미판정으로 구분합니다.</div>`:''}
      ${carried?`사고 식별번호만 바뀐 <button class="text-button" data-action="carried">${num(carried)}건</button>은 기존 검토 결과를 유지했습니다. `:''}
      <button class="text-button" data-action="data">집계 과정 보기 →</button></div>`:''}
    <div class="panel-heading"><div><h2>${esc(active[2])}</h2><p>${state.tab==='domestic'?`사고조사위원회 공식 집계 · ${DOMESTIC.period} · 미국 필터와 별도`:esc(selectionLabel(state.tab))}</p></div><div class="panel-actions">${state.tab==='auto8'?'<button data-action="impact-ppt">상단 선택 기준 PPTX</button>':state.tab==='sae'?`<button data-action="png-one">요약 PNG</button><button data-action="pptx-one">요약 PPTX</button><button data-action="pdf-one">요약 PDF</button>`:['overview','cases','status','vru','domestic','contribution'].includes(state.tab)?`<span class="badge">${state.tab==='domestic'?'공식 통계·재집계':isReviewTab(state.tab)?'검토·승인 완료 기준':'SGO 신고 기준'}</span><button data-action="zoom">${state.full?'화면에 맞춤':'원본 크기'}</button><button data-action="png-one">페이지 PNG</button><button data-action="pptx-one">페이지 PPTX</button><button data-action="pdf-one">페이지 PDF</button>`:''}</div></div>
    ${state.tab==='contribution'?contributionSelector():''}<div id="content">${renderContent()}</div><footer class="app-footer">Automated Driving System (ADS): 자율주행시스템. 구성비는 보고된 사고의 분포이며 사고율·법적 과실·대책 효과를 뜻하지 않습니다.<br>기존 대시보드와 분리된 독립 앱 · 수치는 선택한 파일·검수표·필터에 따라 다시 계산됩니다.</footer></main>`;
  bind();fitSlide();fitFigure();
}
function navButton([id,n,label]){return `<button data-tab="${id}" class="${state.tab===id?'active':''}" ${state.tab===id?'aria-current="page"':''}><span class="nav-num">${n}</span>${label}</button>`;}
function impactRibbon(rows){
 const {sum:t}=summarize(rows);
 return `<div class="ip-ribbon"><a href="#impact">유형별 주행·충돌 분석 ↗</a>${impactLabels.map((label,i)=>`<span>${label} <b>${impactRate(impactCounts(t)[i],t.n)}</b></span>`).join('')}</div>`;
}
function sgoSummary(){
  const basis=state.sources.find(s=>s.era==='current')?.snapshot||'선택한 CSV';
  return `${impactPanel(selected())}<div id="sgo-summary"><div class="vr-nav"><span>종전 비교 · SGO 원자료 기반 집계 · ${esc(basis)}</span><a href="#monthly-trend">월별 사고 추이 ↓</a><a href="#vehicle-review">차대차 원자료 ↓</a><a href="#vehicle-analysis">사고 경위 반영 8유형 ↓</a></div>${vehicleSummaryPanel(selected())}</div>`;
}
function renderContent(){
  if(state.tab==='domestic')return `<div class="report-stage ${state.full?'full':''}"><div class="slide-shell">${domesticReport()}</div></div>${domesticPanel()}${figurePanel('domestic')}`;
  if(state.tab==='sae')return saePanel(saeAnalysis(selected()),state.filter);
  if(state.tab==='auto8')return impactPanel(selected())+'<h3 class="ip-legacy">종전 차대차 8유형 · 기존 자료 대조</h3>'+autoPanel(selected(),currentReview({...state.filter,vehicleReview:'live'}));
  if(state.tab==='audit')return auditPage();
  if(state.tab==='records')return recordsPage();
  if(state.tab==='data')return dataPage();
  return `${state.tab==='overview'?impactRibbon(selected()):''}${state.tab==='overview'&&collisionBasis(state.filter)==='structured'?overviewPagination():''}<div class="report-stage ${state.full?'full':''}"><div class="slide-shell">${report(state.tab)}</div></div>${state.tab==='overview'?sgoSummary()+monthlyOverview():''}${state.tab==='overview'&&collisionBasis(state.filter)==='structured'?groupingPanel(structuredSummary(selected()),state.filter,state.situationQuery,state.heatmapMode,state.heatmapOpen):''}${state.tab==='overview'?reviewedPanel(reviewRows(state.filter,state.model),state.filter,currentReview()):''}${state.tab==='status'?engagementPanel(selectedADS()):''}${figurePanel(state.tab)}${support(state.tab)}`;
}
function slide(title,subtitle,chip,body,page,foot=''){
  const tab=NAV.find(x=>x[1]===page)?.[0]||'overview',basis=analysisBasis(tabFilter(state.filter,tab));
  return `<article class="slide" aria-label="${esc(title)}"><header class="slide-header"><div><h2>${title}</h2><p class="slide-subtitle">${subtitle}</p></div><span class="slide-chip">${chip}</span></header><div class="slide-body">${body}</div><footer class="slide-footer"><div>${(foot?(page==='05'?foot:`${esc(basis.label)} · ${foot}`):'')||`자료: NHTSA SGO ADS 제공 CSV 2개 · ${isReviewTab(tab)?'검토·승인 완료 기준':'최신 신고·사고 및 차량 중복 정리 기준'}.<br>범위: ${esc(selectionLabel(tab))} · 차량별 사고보고 기준. 구성비로 사고위험·법적 과실을 판단하지 않음.`}</div><span class="page-no">${page}</span></footer></article>`;
}
function section(n,title,note=''){return `<div class="section-title"><span>${n}</span>${title}${note?`<small>${note}</small>`:''}</div>`;}
function bars(items,denominator,{compact=false,scale='count',colors=COLORS}={}){
  const max=scale==='percent'?denominator:Math.max(...items.map(x=>x.count),1);
  return `<div class="hbars ${compact?'compact':''}">${items.map((x,i)=>`<div class="hbar"><div class="hbar-label">${x.contactLabel?`${esc(x.title)} <small class="collision-contact">(${esc(x.contactLabel)})</small>`:esc(x.label??x.key)}</div><div class="track"><div class="fill" style="width:${max?Math.min(100,100*x.count/max):0}%;background:${x.color||colors[i%colors.length]}"></div></div><div class="hbar-value"><b>${num(x.count)}</b>건${denominator!=null?`<em>${pct(x.count,denominator)}%</em>`:''}</div></div>`).join('')}</div>`;
}
function stack(items,total,{legend=true}={}){
  return `<div class="stackbar">${items.filter(x=>x.count).map((x,i)=>`<div class="stackseg" style="width:${total?100*x.count/total:0}%;background:${x.color||COLORS[i%COLORS.length]}" title="${esc(x.label||x.key)} ${num(x.count)}건 (${pct(x.count,total)}%)">${total&&x.count/total>=.085?pct(x.count,total)+'%':''}</div>`).join('')}</div>${legend?`<div class="legend">${items.map((x,i)=>`<span><i style="background:${x.color||COLORS[i%COLORS.length]}"></i>${esc(x.label||x.key)} ${num(x.count)}</span>`).join('')}</div>`:''}`;
}
function insights(title,items,bottom){return `<aside class="insights"><div><div class="micro">PATTERNS & CONTEXT</div><h3>${title}</h3></div>${items.map(([title,text],i)=>`<div class="insight-item"><h4><span>${String(i+1).padStart(2,'0')}</span>${title}</h4><p>${text}</p></div>`).join('')}<div class="insight-bottom">${bottom}</div></aside>`;}
function insightBlock(tab){const x=insightSummary(state.model,state.filter,tab);return insights(esc(x.title),x.items.map(([t,b])=>[esc(t),esc(b)]),esc(x.note));}
function empty(){return `<div class="empty-report"><h3>선택 범위에 확인된 사고가 없습니다</h3><p>기간·회사·사고 발생 장소를 변경하거나 재검토 대상의 근거를 확인해 주세요.<br>자료가 없을 때 예시 수치를 채워 넣지 않습니다.</p></div>`;}
function report(tab){const rows=rowsFor(tab);if(tab==='sae')return saeSlide(rows);if(tab==='domestic')return domesticReport();if(tab==='status')return statusReport();if(tab==='contribution')return contributionReport(rows);if(!rows.length)return slide(NAV.find(x=>x[0]===tab)[2],'선택 범위의 실자료 분석','N = 0',empty(),String(NAV.findIndex(x=>x[0]===tab)+1).padStart(2,'0'));return tab==='overview'?overviewReport(rows):tab==='cases'?casesReport(rows):vruReport(rows);}

function saeSlide(rows){
  const a=saeAnalysis(rows);
  const metrics=saeHighlights(a).map(([label,n,d,note])=>`<div><h3>${label}</h3><strong>${d?pct(n,d)+'%':'—'}</strong> <b>${num(n)} / ${num(d)}건</b><p>${note}</p></div>`).join('');
  const body=`<div class="sae-slide"><div class="sae-slide-metrics">${metrics}</div><div class="sae-slide-ref"><h3>SAE GIM 2026 · 발표 기준</h3><p>2021.07~2025.06 고유 사고 1,493건 중 경량차는 1,437건입니다. 경량차 사고는 동일 방향 추돌 31%, 동일 방향 각도 충돌·스침 21%, 후진 등 기타 20% 순입니다.</p><p>선택 범위는 사고·차량별 대표 보고로 집계했습니다. 발표의 차종·분모와 구분합니다.</p></div></div>`;
  return slide('ADS 사고 직전 움직임과 충돌 특성','선택한 SGO 보고의 접촉 방향·후진 주체·속도와 발표 결과',`N=${num(rows.length)}`,body,'07',`${esc(selectionLabel())} · NHTSA SGO / Wiacek, SAE Government Industry Meeting, 2026.01.22, 3~14쪽`);
}
function overviewReport(rows){
  const a=aggregate(rows),car=a.cars.length,n=rows.length;
  const rear=a.scenarios.filter(x=>['01','02'].includes(x.key)).reduce((n,x)=>n+x.count,0);
  const mainTypes=[{label:'정지·주행·감속 후미추돌',count:rear},...['03','04','05'].map(k=>({...a.scenarios.find(x=>x.key===k),label:SCENARIOS[k]}))];
  mainTypes.push({label:'그 외 대조 확인',count:a.scenarios.filter(x=>['06','07','08','R'].includes(x.key)).reduce((n,x)=>n+x.count,0)},{label:'미확정·미검토',count:a.scenarios.filter(x=>['C','I','U'].includes(x.key)).reduce((n,x)=>n+x.count,0),color:'#a7b7c0'});
  const structured=collisionBasis(state.filter)==='structured',s=structuredSummary(rows);
  const situationPage=overviewSituationPage(s,state.filter);
  if(structured)mainTypes.splice(0,mainTypes.length,...situationPage.items);
  const place=placeSummary(rows);
  const time=a.time.map(x=>({...x,label:({day:'주간',night:'야간',unknown:'시간 불명'})[x.key],color:({day:'#148b82',night:'#267db0',unknown:'#b4bfc8'})[x.key]}));
  const lightN=a.lighting.reduce((n,x)=>n+x.count,0);
  const surface=surfaceSummary(rows),environment=environmentSummary(rows);
  const light=a.lighting.map(x=>({...x,label:LIGHTING[x.key],color:({Daylight:'#64b5a3','Dark - Lighted':'#287ea8','Dawn / Dusk':'#d6a655','Dark - Not Lighted':'#29465e'})[x.key]||'#a9bbc3'}));
  const body=`<div class="report-columns"><div class="report-main overview-main">${section('01','충돌대상별 사고 구성',`전체 ${num(n)}건`)}${bars(a.counterparts,n)}<div class="split-bottom"><section class="${structured?'overview-situations-eight':''}">${section('02',structured?'자동차 사고 유형':'자동차 상대 대표 상황')} ${bars(mainTypes,car,{compact:true})}<p class="small-note">${structured?`분모: 자동차 상대 ${num(car)}건 · 직진·정지 후미추돌 합산.<br>${esc(situationPage.note)}`:`분모: 자동차 상대 ${num(car)}건. 두 후미추돌 유형을 합산.<br>세부 8유형·연도별 집계는 아래 상세표에서 확인.`}</p></section><section>${section('03','발생환경')}<div class="stack-label"><b>장소</b><span>전체 ${num(n)}건</span></div>${stack(place.compact,n)}<div class="stack-label"><b>주·야간</b><span>신고 시각 기준</span></div>${stack(time,n)}<div class="stack-label"><b>기상</b><span>양식별 변수 연결</span></div>${stack(environment.weatherPattern.filter(x=>x.count),n)}<div class="stack-label"><b>도로조건</b><span>양식별 변수 연결</span></div>${stack(environment.roadPattern.filter(x=>x.count),n)}<p class="small-note">주간 06:00–17:59 / 야간 18:00–05:59.</p></section></div></div>${insightBlock('overview')}</div>`;
  return slide('ADS 사고유형 및 충돌특성','충돌대상 · 사고 유형 · 발생환경을 같은 분석대상에서 확인',`${analysisBasis(state.filter).short} · N=${num(n)}`,body,'01');
}

const caseTitles={'30412-6144':'교차로에서 긴급차량과 접촉','30270-15547':'정지 차량에 뒤차가 접근·접촉','30412-2588':'제동 뒤 자전거가 후부 접촉','30270-11713':'이륜차 접촉 후 후속 충격'};
function casesReport(rows){
  const serious=rows.filter(r=>['serious','fatal'].includes(r.severity));
  const byId=new Map(rows.map(r=>[r.id,r]));const available=reportCases(rows,state.pkg.cases).filter(c=>byId.has(c.id)&&['serious','fatal'].includes(byId.get(c.id).severity));
  const priority=['30412-6144','30270-15547','30412-2588','30270-11713'];
  const cases=[...priority.map(id=>available.find(c=>c.id===id)).filter(Boolean),...available.filter(c=>!priority.includes(c.id))].slice(0,4);
  const body=cases.length?`<div class="case-grid">${cases.map((c,i)=>{const r=byId.get(c.id);return `<section class="case-card"><header class="case-title"><span style="color:var(--blue)">${String(i+1).padStart(2,'0')}</span><button data-record="${esc(c.id)}" title="원문·변수 보기">${esc(caseTitles[c.id]||c.category)}</button><span class="severity-tag ${r.severity}">${esc(SEVERITY[r.severity])}</span></header><div class="case-content"><div class="case-diagram">${sceneSVG(r,state.pkg.sceneOverrides?.[r.id])}<div class="diagram-legend">청록: ADS 차량 · 회색: 상대 차량<br>주황: 접촉 · 경위의 개략 재구성</div></div><div class="case-copy"><div class="case-meta">${esc(r.company)} · ${esc(r.month)}<br>보고 ${esc(r.id)} · 경위 v${esc(r.narrativeVersion)}</div><h4>사고 상황</h4><p>${esc(c.summary)}</p><h4>확인할 점</h4><p class="case-caution">${esc(c.caution)}</p></div></div></section>`;}).join('')}${Array.from({length:4-cases.length},()=>`<section class="case-card"><div class="empty-report"><h3>추가 사례 없음</h3><p>선택 범위에서 검수된 실제 사례만 제시</p></div></section>`).join('')}</div>`:empty();
  return slide('ADS 중상·사망 사고 사례','사고 경위를 재구성하고, 원인 판단에 필요한 조건을 확인',`대표 ${cases.length}건 · 전체 ${num(serious.length)}건은 아래 개략도에서 확인`,body,'02',`자료: NHTSA SGO ADS · 현재 필터의 중상(Serious)·사망(Fatality) 보고. Moderate는 이 페이지의 중상에 포함하지 않음.<br>그림은 원문의 순서와 진로를 요약한 개략도이며 과실 판정·인명피해 인원 산정이 아님. 보고번호를 누르면 원문과 변수를 확인할 수 있음.`);
}

function statusReport(){
  const rows=selectedADS(),n=rows.length;
  if(!n)return slide('ADS 운행상태별 사고 특성','작동상태 · 보고된 인력 유형 · 피해수준','N=0',empty(),'03');
  const operating=operatingStateSummary(rows),compare=operating.groups,c=controlSummary(rows);
  const statusItems=compare.map((g,i)=>({key:g.key,label:g.label,count:g.total,color:COLORS[i]}));
  const driver=countBy(rows,'driver').sort((a,b)=>b.count-a.count).map(x=>({...x,label:DRIVER[x.key]||x.key}));
  const timing=transitionSummary(rows);
  const body=`<div class="report-columns"><div class="report-main status-main">${section('01','사고 당시 제어 방식',`검토·승인 완료 ${num(n)}건`)}${bars(statusItems,n)}<div class="notice-strip">ADS 운행 분류에는 신고값 기준 추정 ${num(rows.filter(r=>r.engagement?.level==='V').length)}건 포함</div><div class="split-bottom"><section>${section('02','보고된 운전·운영인력 유형')}${bars(driver,n,{compact:true})}<p class="small-note">Driver / Operator Type의 위치·구성 신고값.<br>차내＋원격은 원격 운전을 뜻하지 않음.<br>실제 제어 주체는 경위로 별도 확인.</p><div class="notice-strip amber">전환 시차 확인 ${timing.known.length}건 중<br>수동전환 후 5초 이내 충돌 ${timing.counts[0].count}건 (보고값 기준) · 약 표현 포함</div></section><section>${section('03','제어 방식별 사고 심각도')}<div class="severity-compare control-severity">${compare.map(g=>`<div class="severity-row"><div class="stack-label"><b>${esc(g.label)}</b><span>${num(g.total)}건</span></div>${stack(g.items.map(x=>({...x,color:SEVCOL[x.key]})),g.total,{legend:false})}<p class="small-note">중상·사망 ${g.high}건 · ${g.total?pct(g.high,g.total)+'%':'해당 자료 없음'}</p></div>`).join('')}</div><div class="legend">${Object.keys(SEVERITY).map(k=>`<span><i style="background:${SEVCOL[k]}"></i>${esc(SEVERITY[k])}</span>`).join('')}</div><p class="small-note control-note">각 상태 내 구성비 · 사고위험도와 구분.<br>원격: 운전 ${c.remoteDriving}건 + 기어 조작 ${c.remoteGear}건.</p></section></div></div>${insightBlock('status')}</div>`;
  return slide('ADS 운행상태별 사고 특성','사고 시점 작동상태 · 보고된 운전·운영인력 유형 · 피해수준 비교',`운행상태 비교 · N=${num(n)}`,body,'03');
}

function vruReport(all){
  const rows=all.filter(vruKey),n=rows.length;
  if(!n)return slide('보행자·자전거·이륜차 등 사고','취약도로이용자 유형 · 차량 행동 · 발생환경 · 피해수준','VRU N=0',empty(),'04');
  const counts=countBy(rows,r=>vruLabel(r),[...VRU.values()]);
  const sev=countBy(rows,'severity',Object.keys(SEVERITY));
  const high=rows.filter(r=>['serious','fatal'].includes(r.severity));
  const moves=['직진','회전','변경·합류','정지·주차','기타·불명'];
  const nighttime=rows.filter(r=>r.time==='night'),ixnight=nighttime.filter(r=>r.roadway==='Intersection');
  const table=`<table class="slide-table"><thead><tr><th>상대</th>${moves.map(m=>`<th>${m}</th>`).join('')}</tr></thead><tbody>${[...VRU.values()].map(v=>`<tr><td>${v.replace('스쿠터·스케이트보드','스쿠터 등')}</td>${moves.map(m=>`<td class="num">${rows.filter(r=>vruLabel(r)===v&&movementGroup(r)===m).length}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const env=`<table class="slide-table"><thead><tr><th>신고 시각</th><th>교차로</th><th>그 외 명시 장소</th><th>장소 미상·미기재</th></tr></thead><tbody>${[['day','주간'],['night','야간'],['unknown','시간 불명']].map(([k,label])=>`<tr><td>${label}</td><td class="num">${rows.filter(r=>r.time===k&&r.roadway==='Intersection').length}</td><td class="num">${rows.filter(r=>r.time===k&&placeGroup(r)==='other_known').length}</td><td class="num">${rows.filter(r=>r.time===k&&placeGroup(r)==='unavailable').length}</td></tr>`).join('')}</tbody></table>`;
  const body=`<div class="report-columns"><div class="report-main vru-main">${section('01','취약도로이용자 유형별 구성',`전체 ${num(n)}건`)}${bars(counts,n)}<div class="notice-strip amber">중상·사망 ${num(high.length)}건 (${pct(high.length,n)}%) · 부상 인원이 아닌 사고·차량 보고 건수</div><div class="split-bottom"><section>${section('02','ADS 행동·발생환경')}${table}<p class="small-note">SV Pre-Crash Movement 기준 · ‘정지·주차’는 정차 시작 동작을 뜻하지 않음.</p>${env}<p class="small-note">주간 06:00–17:59 / 야간 18:00–05:59.</p></section><section>${section('03','접촉부위·피해수준')}<div class="subsection-label">ADS 차량 접촉부위</div>${bars(contactCounts(rows),n,{compact:true})}<p class="small-note">복수 부위 가능. 합계는 ${num(n)}건을 초과할 수 있음.</p><div class="subsection-label">최고 피해수준</div>${stack(sev.map(x=>({...x,label:SEVERITY[x.key],color:SEVCOL[x.key]})),n)}<p class="small-note">Serious·Fatality를 중상·사망으로 구분.<br>Moderate는 별도 범주로 유지.</p></section></div></div>${insightBlock('vru')}</div>`;
  return slide('보행자·자전거·이륜차 등 사고','이륜차·기타 비자동차 신고는 사고 경위로 이용자 관여 여부를 판정',`취약도로이용자 · N=${num(n)}`,body,'04');
}

function domesticReport(){
 const d=DOMESTIC;
 return slide(d.title,`자율주행모드 ${d.ads}건 기준 · 네 가지 지표는 서로 겹칠 수 있습니다.`,d.period,
  domesticSlide(insightBlock('domestic')),'05',`출처 · ${link(d.sourceUrl,d.source)} · 확인 ${d.checked}<br>미국 SGO 필터와 별도 집계 · 일반주행은 자율주행차를 사람이 운전한 경우입니다.`);
}

function allFigures(){return renderFigures??=figureCatalog(state.model,state.filter);}
function currentFigures(){return allFigures().filter(f=>f.tab===state.tab);}
function chosenFigure(){const list=currentFigures();return list.find(f=>f.id===state.figureId)||list[0];}
function figurePanel(tab){
 const figs=currentFigures(),f=chosenFigure();if(!f)return '';
 return `<section class="support-panel export-panel"><h3>PPT에 넣을 그림 저장</h3><p>페이지 PNG는 3200 × 1800, 개별 그림 PNG는 2400 × 1350으로 저장합니다. PPTX의 글자·표·차트·개략도는 편집할 수 있습니다.</p><div class="figure-controls"><label for="figure-select">개별 그림</label><select id="figure-select">${figs.map(x=>`<option value="${esc(x.id)}" ${x.id===f.id?'selected':''}>${esc(x.kind==='case'?`${x.record.id} · ${x.record.company} · ${x.title}`:x.title)}</option>`).join('')}</select><button data-action="figure-png">그림 PNG</button><button data-action="figure-pptx">그림 PPTX</button><button data-action="figure-csv">그림 집계 CSV</button></div><div id="figure-pagination">${figurePagination(f)}</div><details id="figure-details"><summary>선택한 그림 미리보기</summary><div class="figure-stage"><div class="figure-shell" id="figure-preview">${figureMarkup(f)}</div></div></details><div class="bulk-exports"><button data-action="png-all">7페이지 PNG 묶음</button><button data-action="figures-pptx">전체 그림 PPTX</button><span>현재 필터를 적용합니다. 국내 분석에는 별도 집계 기준을 적용합니다.</span></div></section>`;
}
function figureMarkup(f){
 const pages=paginateCollisionFigure(f);f=pages[Math.min(state.figurePage,pages.length-1)];
 let body='';
 if(f.kind==='bar')body=f.items.some(x=>x.count)?bars(f.items,f.denominator):'<div class="empty-report"><h3>해당 자료 없음</h3></div>';
 else if(f.kind==='heatmap')body=heatmapTable(f)+`<p class="heatmap-export-legend">색상: 건수 0–${num(f.maxCount)} · 각 칸: 건수 / ${esc(heatmapRatio(f).label)} % · 분모 ${num(f.denominator)}건 · 모든 쪽에 같은 색 범위 적용</p>`;
 else if(f.kind==='table')body=`<table class="slide-table ${f.tab==='domestic'?'kr-data-table':''}"><thead><tr>${f.columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${f.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 else if(f.kind==='grouped')body=f.groups.map(g=>`<div class="figure-group"><h3>${esc(g.label)} · ${num(g.total)}건</h3>${stack(g.items.map(x=>({...x,color:SEVCOL[x.key]})),g.total,{legend:f.id!=='state-severity'})}${f.id==='state-severity'?`<p class="state-severity-values">${g.items.filter(x=>x.count).map(x=>`${esc(x.label)} ${num(x.count)}건 (${pct(x.count,g.total)}%)`).join(' · ')||'선택 범위에 해당 자료 없음'}</p>`:''}</div>`).join('');
 else if(f.kind==='scenario')body=`<div class="scenario-export">${scenarioDiagramSVG(f.code)}<h3>대조 확인 ${num(f.count)}건 (${pct(f.count,f.denominator)}%)</h3><p>청록: 보고 차량 · 회색: 상대차 · 주황: 경로·접촉 표시</p></div>`;
 else if(f.kind==='stat')body=`<div class="figure-stat"><strong>${esc(f.value)}</strong><p>${esc(f.description)}</p></div>`;
 else if(f.kind==='case'&&f.analysis){const c=f.analysis;body=`<div class="case-content analysis-figure"><div class="case-diagram">${sceneSVG(f.record,state.pkg.sceneOverrides?.[f.record.id])}<p class="diagram-legend">청록: ADS · 회색: 접촉 대상<br>상대 위치·간격은 설명용 배치</p></div><div class="case-copy"><div class="case-meta">${esc(f.record.company)} · ${esc(f.record.month)} · ${esc(f.record.id)}</div><h4>보고된 사고 순서</h4><p>${esc(c.facts.join(' '))}</p><h4>확인할 문제 가능성</h4><p>${esc(c.vehicleHypotheses[0])}<br>${esc(c.environmentHypotheses[0])}</p><p class="analysis-export-note">필요 자료와 개선 방향은 사례 상세·CSV·PPTX 2페이지에서 확인</p></div></div>`;}
 else if(f.kind==='case')body=`<div class="case-content"><div class="case-diagram">${sceneSVG(f.record,state.pkg.sceneOverrides?.[f.record.id])}<div class="diagram-legend">청록: ADS 차량 · 회색: 상대 차량 · 주황: 접촉</div></div><div class="case-copy"><div class="case-meta">${esc(f.record.company)} · ${esc(f.record.month)} · ${esc(f.record.id)}</div><h4>사고 상황</h4><p>${esc(f.case.summary)}</p><h4>확인할 점</h4><p>${esc(f.case.caution)}</p></div></div>`;
 return `<article class="figure-sheet ${f.kind==='heatmap'?'movement-heatmap-sheet':''} ${f.id==='state-severity'?'state-severity-sheet':''} ${f.id==='collision-form'&&f.collisionBasis==='structured'?'collision-form-sheet':''} ${f.id==='collision-movements'?'collision-movements-sheet':''}"><header><h2>${esc(f.title)}</h2><p>${f.denominator!=null?`분모 ${num(f.denominator)}건 · `:''}${f.tab==='domestic'?'국내 공식 통계·재집계':esc(selectionLabel(f.tab))}${f.collisionBasisLabel&&f.collisionBasisLabel!=='해당 없음'?` · 분류: ${esc(f.collisionBasisLabel)}`:''}</p></header><div class="figure-insight">${esc(f.insight)}</div><div class="figure-body ${f.dense||f.items?.length>9||f.groups?.length>3?'dense':''}">${body}</div><footer>${esc(f.note||'차량별 사고보고 기준. 보고 구성비는 사고율·과실을 뜻하지 않습니다.')}<br>자료: ${f.tab==='domestic'?`사고조사위원회 공식 통계 · ${DOMESTIC.checked} 확인`:'NHTSA SGO ADS 제공 CSV 및 검수 기록'}</footer></article>`;
}
function supportBase(tab){
  if(tab==='cases'){const rows=selectedADS().filter(r=>['serious','fatal'].includes(r.severity));return `<section class="support-panel"><h3>선택 범위의 중상·사망 보고 ${num(rows.length)}건</h3><p>최고 피해수준의 원문 값을 유지했습니다. 같은 사고의 피해 인원을 뜻하지 않습니다.</p>${recordTable(rows)}</section>`;}
  if(tab==='overview'){
    const rows=selected(),a=aggregate(rows),years=[...new Set(rows.map(r=>r.month.slice(0,4)))].filter(Boolean).sort();
    if(collisionBasis(state.filter)==='structured'){const f=allFigures().find(x=>x.id==='collision-annual');return `<section class="support-panel"><h3>${esc(f.title)}</h3><p class="data-help">${esc(f.note)}</p>${simpleTable(f.columns,f.rows.map(r=>r.map(esc)))}<p class="data-help">기존 8가지 상황의 연도별 표는 상단 자동차 분류 기준을 ‘기존 원문 대조 기준’으로 바꾸면 확인할 수 있습니다. 이 표는 개별 그림에서 CSV·PPTX·PNG로 저장할 수 있습니다.</p></section>`;}
    return `<section class="support-panel"><details open><summary>자동차 상대 8가지 상황 · 연도별 상세 집계 · 기존 원문 대조 기준</summary><p class="data-help">각 셀: 건수 (해당 연도 자동차 상대 사고 대비 %). 두 후미추돌은 표에서 구분하며 상단 그래프에서는 합산합니다. 전체 경위·양쪽 행동·접촉부위를 대조해 확인된 사례만 유형에 포함합니다. 자료 상충·근거 부족·미검토는 별도 표시하며 분모에는 포함합니다. 유형은 과실 판정이 아닙니다.</p><div class="table-scroll"><table><thead><tr><th>대표 상황</th>${years.map(y=>`<th>${y}</th>`).join('')}<th>전체</th></tr></thead><tbody>${a.scenarios.map(s=>`<tr><td>${esc(s.label)}</td>${years.map(y=>{const cr=a.cars.filter(r=>r.month.startsWith(y));const c=cr.filter(r=>scenarioKey(r)===s.key).length;return `<td>${num(c)} (${pct(c,cr.length)}%)</td>`;}).join('')}<td class="active-cell">${num(s.count)} (${pct(s.count,a.cars.length)}%)</td></tr>`).join('')}<tr><th>자동차 상대 합계</th>${years.map(y=>`<th>${num(a.cars.filter(r=>r.month.startsWith(y)).length)}</th>`).join('')}<th>${num(a.cars.length)}</th></tr></tbody></table></div></details></section>`;
  }
  if(tab==='vru')return `<section class="support-panel"><h3>분류 기준과 분모</h3><div class="definition-grid"><article><h4>이륜차와 스쿠터 구분</h4><p>전기자전거는 자전거에, 모페드와 오토바이형 스쿠터는 이륜차에 포함합니다. 그 외 스쿠터 이용자는 스케이트보드와 함께 집계합니다.</p></article><article><h4>접촉부위는 중복 가능</h4><p>앞·뒤 모서리를 전면·후면에 포함하고 좌·우를 측면으로 묶습니다. 한 사고에 여러 부위가 체크될 수 있습니다.</p></article><article><h4>행동 분류의 범위</h4><p>SV Pre-Crash Movement를 사용합니다. 정지·주차에는 Stopped와 Parked, 변경·합류에는 Changing Lanes와 Merging을 포함합니다.</p></article></div></section>`;
  const timing=transitionSummary(selectedADS());
  return `<section class="support-panel"><h3>사고 당시 ADS 여부를 확인하는 방법</h3><p><code>Automation System Engaged?</code>와 <code>Engagement Status</code>는 양식별 의미가 다릅니다. 사고 경위의 충돌 전·후 수동/원격 운행 전환을 확인한 검수 기록을 연결합니다. <code>Verified Engaged</code>는 우선 포함하되, 사고 시점의 직접 근거가 부족한 경우 신고값 기준 추정으로 표시합니다. 충돌 전 해제나 개입 시점이 불분명한 사례는 분리합니다.</p></section><section class="support-panel"><h3>제어권 전환 시차의 원문 근거</h3><p>차내 수동전환이 확인된 ${num(timing.base.length)}건 중 시차 구분 확인 ${timing.known.length}건. 수동전환 후 5초 이내 충돌 ${timing.counts[0].count}건 (보고값 기준), 5초 초과 ${timing.counts[1].count}건, 구분 미확인 ${timing.counts[2].count}건입니다. ‘약 5초’는 보고값에 따라 5초 이내로 분류하며, 실제 시각의 오차범위를 추정하지 않습니다. ‘직전’, ‘몇 초’만 쓰인 경우 숫자로 채우지 않습니다.</p><div class="table-scroll"><table><thead><tr><th>보고번호</th><th>발생월·회사</th><th>보고 시차</th><th>원문 근거</th></tr></thead><tbody>${timing.details.map(({r,t})=>`<tr><td><button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button><br>경위 v${esc(r.narrativeVersion)}</td><td>${esc(r.month)}<br>${esc(r.company)}</td><td>${esc(t.label)}${t.kind==='lower'?'<br>동작 이후 접촉, 정확한 시차 미상':''}</td><td class="wrap">${esc(t.evidence)}${t.secondEvidence?'<br>'+esc(t.secondEvidence):''}</td></tr>`).join('')||'<tr><td colspan="4">선택 범위에서 시차를 구분한 근거가 없습니다.</td></tr>'}</tbody></table></div><div class="panel-actions"><button data-action="timing-csv">전환 시차 근거 CSV</button></div><p class="data-help">전환 계기는 원문이 명시한 경우만 확인합니다. 예: 상대차의 차로 침범(988-6565), ODD 이탈(30610-1091). 이 사례를 전체 전환의 원인 비중으로 일반화하지 않습니다.</p></section>`;
}

function recordTable(rows){return `<div class="table-scroll"><table><thead><tr><th>보고번호</th><th>발생월·회사</th><th>사고 상대</th><th>최고 피해수준</th><th>운행상태 검수</th></tr></thead><tbody>${rows.map(r=>`<tr><td><button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button><br><span class="muted">v${esc(r.version)} / 경위 v${esc(r.narrativeVersion)}</span></td><td>${esc(r.month||'발생월 불명')}<br>${esc(r.company)}</td><td>${esc(COUNTERPART[r.counterpart]||r.counterpart)}</td><td>${esc(SEVERITY[r.severity])}</td><td>${esc(STATUS[r.decision]||r.decision)}</td></tr>`).join('')||'<tr><td colspan="5">해당 사고가 없습니다.</td></tr>'}</tbody></table></div>`;}

function auditPageBase(){
  const checks=checksForSelection(),passed=checks.filter(c=>c.ok).length;
  return `<section class="support-panel" style="margin-top:0"><h3>집계 검산</h3><p>현재 파일 전체의 검수 연결과 선택 필터의 분류 합계를 함께 검사합니다. 기준 데이터가 일치할 때는 사전 검산 건수도 대조합니다.</p><div class="audit-summary ${passed===checks.length?'':'bad'}">${passed===checks.length?'✓':'!'} ${passed} / ${checks.length} 검사 통과 ${state.model.baseline?'· 제공 원본의 기준 집계와 일치':'· 업데이트 파일은 불변 조건만 검사, 기준 건수 고정 검사 미적용'}</div><div class="table-scroll"><table><thead><tr><th>검사 항목</th><th>계산값</th><th>대조값</th><th>결과</th></tr></thead><tbody>${checks.map(c=>`<tr><td>${esc(c.name)}</td><td>${num(c.actual)}</td><td>${num(c.expected)}</td><td class="${c.ok?'check-pass':'check-fail'}">${c.ok?'통과':'불일치'}</td></tr>`).join('')}</tbody></table></div><div class="panel-actions" style="margin-top:15px"><button data-action="audit-json">검산 결과 JSON</button><button data-action="sample-csv">표본 검토 CSV</button></div></section><section class="support-panel"><h3>재현 가능한 무작위 표본</h3><p>선택한 분석대상에서 최대 8건을 추출합니다. 같은 시드와 필터는 같은 표본을 만듭니다. 아래 비교는 실제 변수·기존 검수 결과를 보여주며, 독립적인 사람의 재검토를 대신하지 않습니다.</p><div class="sample-tools"><label for="sample-seed">추출 시드</label><input id="sample-seed" type="number" value="${state.seed}"><button data-action="resample">다시 추출</button></div><div class="sample-grid">${sample(selected(),8,state.seed).map(sampleCard).join('')||'<p>추출할 사고가 없습니다.</p>'}</div></section>`;
}
function sampleCard(r){
  return `<article class="sample-card"><h4>${esc(r.id)} · ${esc(r.month)} · ${esc(r.company)}</h4><p>상대: ${esc(COUNTERPART[r.counterpart]||r.counterpart)}<br>ADS 행동: ${esc(value(r.raw,'SV Pre-Crash Movement'))}<br>상대 행동: ${esc(value(r.raw,'CP Pre-Crash Movement'))}<br>시스템: ${esc(value(r.raw,'Automation System Engaged?'))} / 상태: ${esc(value(r.raw,'Engagement Status')||'미기재')}<br>시각: ${esc(value(r.raw,'Incident Time (24:00)'))} → ${esc(({day:'주간',night:'야간',unknown:'시간 불명'})[r.time])}<br>분류: ${esc(scenarioLabel(r))}<br>판정: ${esc(STATUS[r.decision])}</p><blockquote>${esc(r.narrative)}</blockquote><p>근거: ${esc(r.reason)}</p><button data-record="${esc(r.id)}">전체 경위·모든 변수 확인</button></article>`;
}
function recordRows(){
  const base=state.scope==='selected'?selected():state.scope==='carried'?selected().filter(r=>r.incidentIdCarried):state.scope==='all'?[...state.model.records,...state.model.pending]:state.scope==='batch'?selected().filter(r=>r.approvalDate):state.scope==='pending'?state.model.basicPending:state.scope==='ads'?state.model.ads:state.model.impact;
  let rows=filtered(base,state.filter);const q=state.query.toLowerCase().trim();
  if(q)rows=rows.filter(r=>`${r.id} ${r.company} ${r.narrative} ${r.counterpart} ${COUNTERPART[r.counterpart]||''} ${r.reason} ${r.raw['Engagement Status']||''} ${r.method}`.toLowerCase().includes(q));
  return rows.sort((a,b)=>b.month.localeCompare(a.month)||a.id.localeCompare(b.id));
}
function recordsPage(){return `<section class="support-panel" style="margin-top:0"><h3>보고번호에서 원문까지 추적</h3><p>기본 집계에는 최신 신고값을 사용합니다. 재검토에 사용한 경위 버전을 표시하며 최신 버전과 다르면 두 경위를 비교할 수 있습니다.</p><div class="records-toolbar"><input class="search-input" id="record-search" type="search" placeholder="보고번호, 회사, 사고 상대 또는 영문 경위 검색" aria-label="사고 검색" value="${esc(state.query)}"><select id="record-scope" aria-label="원문 조회 범위">${[['selected','현재 분석 기준'],['impact','ADS 운행 분류 · 추정 포함'],['ads','검토·승인 완료'],['carried','선택 범위 · 사고 식별번호만 변경'],['batch','2026.12.21 일괄 승인 이력'],['pending','심층 검토 대기 · 대표 보고'],['all','전체 검수·재검토 기록']].map(([k,v])=>`<option value="${k}" ${state.scope===k?'selected':''}>${v}</option>`).join('')}</select><button data-action="records-csv">검색 결과 CSV</button><button data-action="approval-history">사용자 승인 이력</button></div><div id="records-result">${recordsResult()}</div></section>`;}
function recordsResult(){const rows=recordRows(),pageCount=Math.max(1,Math.ceil(rows.length/25));state.page=Math.min(state.page,pageCount);return `${recordTable(rows.slice((state.page-1)*25,state.page*25))}<div class="pagination"><span>총 ${num(rows.length)}건 · ${state.page} / ${pageCount} 페이지</span><div><button data-action="prev" ${state.page<=1?'disabled':''}>이전</button><button data-action="next" ${state.page>=pageCount?'disabled':''}>다음</button></div></div>`;}

function dataPage(){
  const m=state.model;
  const latestADS=[...m.latest.values()].filter(r=>value(r,'Automation System Engaged?').split(',')[0]==='ADS').length;
  const awaiting=m.basicPending.length;
  const outside=m.linkedOutsideADS.length,linked=latestADS-m.basic.length-outside;
  const carried=m.ads.filter(r=>r.incidentIdCarried).length;
  return `<section class="support-panel" style="margin-top:0"><h3>CSV 업데이트</h3><p>정기 갱신: 매월 15일 확인 · 18일 재확인. 신규·수정 신고는 중복 정리 후 기본 통계에 반영합니다. 심층 분석은 전체 경위와 양쪽 행동·접촉부위를 두 차례 대조하고 원문 근거·합계를 검증한 뒤 반영합니다. 사람의 검수 또는 과실 확정과는 구분합니다. 자동차의 접촉부위·움직임 우선 분류는 CSV의 보고값으로 즉시 다시 계산하며 별도 API 호출을 하지 않습니다.</p><p><a href="automation/latest-run.json" target="_blank" rel="noopener noreferrer">최근 자동 실행 당시의 집계·비용·검산 기록</a> · <a href="https://github.com/dnf6541-max/ads-report-studio/actions/workflows/sgo-update.yml" target="_blank" rel="noopener noreferrer">연결 및 실행 상태</a></p><p>최신 양식과 이전 양식의 ADS CSV를 최대 2개 선택합니다. 양식에 따라 해당 파일만 교체하고 나머지는 유지합니다. 파일은 현재 브라우저에서 처리하며 서버로 업로드하지 않습니다.</p><div class="panel-actions" style="margin-top:16px"><button class="primary" data-action="upload">ADS CSV 선택</button><button data-action="restore">제공 원본으로 복원</button><button data-action="package">현재 데이터 패키지 저장</button></div><input type="file" id="csv-upload" accept=".csv,text/csv" multiple hidden><p class="data-help">사고 식별번호(Same Incident ID)만 새로 부여된 경우 연결된 보고번호와 차량, 버전, 사고 경위 등 나머지 항목이 모두 일치해야 기존 검수 결과를 유지합니다. 신규 보고나 내용·연결 관계가 달라진 보고는 최신 신고 항목을 집계하고 심층 검토를 대기합니다. 화면 새로고침 시 사이트의 기본 데이터로 돌아갑니다. 영구 갱신은 검수표를 갱신한 데이터 패키지를 encode-package.mjs로 변환한 뒤 새 저장소에 배포하는 방식입니다.</p><div class="dataset-cards">${state.sources.map(s=>`<article class="dataset-card"><h4>${s.era==='current'?'최신 양식':'이전 양식'} · ${esc(s.name)}</h4><p>원본 기록 ${num(s.rows.length)}개 · ${esc(s.snapshot||'사용자 업데이트')}</p><code>SHA-256 ${esc(s.sha256)}</code></article>`).join('')}</div></section>
    <section class="support-panel"><h3>원자료에서 분석대상까지</h3>
    <p>전체 기간의 최신 ADS 신고 <b>${num(latestADS)}건</b>에서 같은 사고·차량의 추가 신고 ${num(linked)}건을 대표 신고에 합쳤습니다. ${outside?`대표 신고의 시스템이 ADS로 분류되지 않은 연결 신고 ${num(outside)}건은 별도로 구분했습니다. `:''}기본 통계는 <b>${num(m.basic.length)}건</b>입니다.</p>
    <div class="flow-strip"><div><strong>${num(m.rawCount)}</strong>CSV 원본 기록</div><div><strong>${num(m.latest.size)}</strong>보고번호별 최신</div><div><strong>${num(latestADS)}</strong>최신 ADS 신고</div><div><strong>${num(m.basic.length)}</strong>기본 통계</div><div><strong>${num(m.ads.length)}</strong>검토·승인 완료</div></div>
    <p class="data-help">비사고 정기보고 ${num(m.compliance)}개를 제외하고 보고번호별로 최신 버전을 사용합니다. 동일 사고·차량 연결은 검토된 대표 신고를 우선하고, 새 신고는 Same Incident ID와 Same Vehicle ID가 모두 유효하고 일치할 때 한 건으로 집계합니다. 사고 경위만 같으면 별도 신고로 유지합니다.</p>
    <p>기본 통계 ${num(m.basic.length)}건 중 <b>검토·승인 완료 ${num(m.ads.length)}건</b>과 <b>대기 ${num(awaiting)}건</b>을 구분합니다. 개별 검토 ${num(m.ads.length-m.batchApproved.length)}건과 2026.12.21 일괄 승인 ${num(m.batchApproved.length)}건을 합산했습니다. 일괄 승인은 보고번호·버전·신고값과 연결 관계가 그대로일 때만 적용합니다. 전체 중 ADS 운행으로 분류한 보고는 ${num(m.impact.length)}건입니다. 2026.12.22 재검토와 자료 버전이 일치하는 보고는 ${num(m.ads.filter(r=>r.engagement).length)}건입니다. 사고 식별번호만 달라져 기존 검토를 유지한 보고는 ${num(carried)}건입니다.</p></section>
    <section class="support-panel"><h3>분석 기준</h3><ol class="method-list"><li><b>선택 범위</b> 기본 통계에는 검토 대기를 포함합니다. 신고 항목에 따른 사고 유형과 발생환경은 바로 집계합니다. 중상·사망 사례, 운행상태, 과실 가능성은 검토·승인 완료 건만 분석합니다. 기존 차대차 검토 표본과 국내 공식 통계는 별도로 유지합니다.</li><li><b>사고 발생 장소:</b> 상단의 ‘사고 발생 장소 · Roadway’에서 일반도로·교차로·주차장 등 CSV의 <code>Roadway Type</code> 값을 여러 개 선택합니다. 선택한 장소 중 하나에 해당하는 사고를 합산하고, 기간·보고 회사 조건과 함께 적용하며 ‘미상으로 신고’, ‘미기재’, ‘양식에 항목 없음’은 구분합니다. CSV를 교체하면 해당 자료의 장소 값으로 선택 항목을 갱신합니다.</li><li><b>집계 단위:</b> 사고·차량별 대표 보고입니다. 하나의 물리적 사고에 여러 보고 차량이 있을 수 있으므로 고유 사고 건수·피해 인원과 동일하지 않습니다.</li><li><b>운행상태:</b> <code>Automation System Engaged?</code>, 양식별 <code>Engagement Status</code>, <code>Narrative</code>를 함께 대조했습니다. Verified Engaged는 우선 포함하고 최초 접촉 전 수동·원격 직접제어 또는 해제는 제외합니다. 개입 시점이 불분명하거나 기록이 상충하면 별도 분류합니다. <a href="#engagement">운행 분류 근거 보기</a></li><li><b>주·야간:</b> 신고된 <code>Incident Time (24:00)</code> 기준 주간 06:00–17:59, 야간 18:00–05:59입니다. 시간대 변환이나 일출·일몰 계산을 하지 않습니다. 미기재·유효하지 않은 값은 불명입니다.</li><li><b>발생환경:</b> CSV의 실제 열 목록을 보존합니다. 최신 양식에는 Lighting·Roadway Surface 열이 없으므로 ‘양식에 열 없음’으로 구분합니다. 기상은 Weather 항목, 도로조건은 Roadway- 체크값과 이전 Roadway Description을 연결합니다. 체크값은 복수 가능하며 공란을 ‘없음’으로 해석하지 않습니다.</li><li><b>피해수준:</b> <code>Highest Injury Severity Alleged</code>를 사용합니다. 중상·사망은 Serious/Fatality, Moderate는 중등도로 별도 보존합니다. ‘부상 보고 없음’이 반드시 물적피해만 발생했다는 확정을 뜻하지는 않습니다.</li><li><b>자동차 분류:</b> 기본값은 ‘접촉부위·움직임 우선’입니다. 양측 <code>Contact Area</code>와 <code>Pre-Crash Movement</code>를 사용하며 Narrative는 참고로만 표시합니다. 전·측·후면 조합과 양측 행동을 함께 계산하고 복수 부위·상하부·불명을 보존합니다. 통과·추월과 차로변경을 합산하며, 전체 목록에서 선택한 유형만 기타로 묶습니다. 전면–후면 조합만으로 직접 후미추돌, 전면–전면만으로 정면충돌이라고 확정하지 않습니다. 상단에서 ‘기존 원문 대조 기준’으로 전환하면 기존 8가지 대표 상황과 충돌 형태를 비교할 수 있습니다. 두 기준의 건수를 합산하지 않습니다.</li><li><b>검수 결과 보호:</b> 연결 보고의 최신 분석 필드와 사용한 경위 버전의 SHA-256이 모두 일치해야 판정을 재사용합니다. 같은 사고·차량 식별자의 신규 보고가 추가되어도 기존 연결을 재검토합니다.</li><li><b>원문 접근:</b> 공개 보고 경위를 포함하되 불필요한 VIN 형식 문자열은 비식별 처리했습니다. 공식 조사 결론이나 법적 과실 비율을 산출하지 않습니다.</li></ol></section>
    <section class="support-panel"><h3>출처와 한계</h3><p>${link(NHTSA,'NHTSA Standing General Order 사고보고 자료')} · 제공된 ADS CSV 2개와 기존 검수 기록을 사용합니다. 운행거리·운행시간 분모가 없어 회사별 사고율을 비교하지 않습니다. 수치는 보고 및 갱신 시점에 영향을 받습니다.<br><br>${link(state.pkg.domestic.sourceUrl,'국내 통계: 사고조사위원회 공식 통계')} · ${DOMESTIC.checked} 확인. 국내 자료는 공식 발표 스냅샷이며 미국 CSV로 자동 갱신하지 않습니다.</p></section>`;
}

function showVehicleSummaryRecords(key){
 const type=VEHICLE_SUMMARY_TYPES.find(x=>x.key===key);if(!type)return;
 const s=vehicleCollisionSummary(selected()),details=s.details.filter(x=>x.key===key),d=$('#record-dialog');
 d.innerHTML=`<header class="dialog-header"><div><div class="eyebrow">ADS 차량 기준 차대차 요약</div><h2 id="record-title">${esc(type.label)} · ${num(details.length)}건</h2></div><button data-close aria-label="차대차 상세 닫기">닫기 ×</button></header><div class="dialog-content"><p class="notice-strip">${esc(selectionLabel())} · 자동차 상대 ${num(s.total)}건 대비 ${s.total?pct(details.length,s.total)+'%':'—'}</p><p>${esc(type.rule)}</p><p class="data-help">접촉부위는 항상 ADS → 상대 순서입니다. 보고번호를 누르면 Narrative와 원변수를 확인합니다. 과실이나 충돌의 선후관계를 확정하지 않습니다.</p>${key==='other'?simpleTable(['기타로 분류한 이유','건수'],s.reasons.map(x=>[esc(x.label),num(x.count)])):''}${simpleTable(['보고번호','발생월·회사','접촉부위 (ADS → 상대)','ADS 움직임','상대차 움직임','분류 근거','심층 검토'],details.map(({r,c,reason})=>[`<button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button>`,`${esc(r.month||'불명')}<br>${esc(r.company)}`,esc(`${c.sv.label} → ${c.cp.label}`),esc(c.svMovement.label),esc(c.cpMovement.label),esc(reason),r.decision==='pending'?'대기':r.decision==='approved'?'일괄 승인':'완료']))}<div class="panel-actions"><button data-action="vehicle-summary-evidence">차대차 분류 근거 CSV</button></div></div>`;
 d.querySelector('[data-close]').onclick=()=>d.close();d.showModal();
}

function showRecord(id){
  const r=[...state.model.records,...state.model.pending].find(r=>r.id===id);if(!r)return notify('해당 보고를 현재 자료에서 찾을 수 없습니다.');
  const c=state.pkg.cases.find(c=>c.id===r.id),d=$('#record-dialog');
  d.innerHTML=`<header class="dialog-header"><div><div class="eyebrow">SOURCE RECORD</div><h2 id="record-title">${esc(r.id)} · ${esc(r.company)}</h2></div><button data-close aria-label="원문 닫기">닫기 ×</button></header><div class="dialog-content"><div class="dialog-meta"><article><strong>집계 변수</strong>최신 v${esc(r.version)} · ${esc(r.source)}<br>발생월 ${esc(r.month||'불명')} / 시각 ${esc(value(r.raw,'Incident Time (24:00)')||'불명')}<br>상대 ${esc(COUNTERPART[r.counterpart]||r.counterpart)}<br>피해수준 ${esc(value(r.raw,'Highest Injury Severity Alleged'))}</article><article><strong>심층 검토</strong>${esc(STATUS[r.decision])}<br>${['pending','approved'].includes(r.decision)?'최신':'검토'} 경위 v${esc(r.narrativeVersion)}<br>자동차 유형: ${esc(scenarioLabel(r))}<br>연결 보고: ${esc(r.members.join(', '))}</article></div>${vruRecord(r,esc)}${r.incidentIdCarried?'<p class="data-help"><b>기존 검수 유지</b> · 사고 식별번호(Same Incident ID)만 변경됐습니다. 연결된 보고번호와 차량, 보고 버전, 사고 경위를 포함한 나머지 항목은 검수 당시와 일치합니다.</p>':''}<h3>${r.decision==='pending'?'심층 검토 대기 사유':r.decision==='approved'?'자료 포함 근거':'작동상태 판단의 근거'}</h3><p class="data-help">${esc(r.reason)}<br>${r.decision==='pending'?(r.system!=='ADS'?'ADS 기본 통계 범위 밖입니다.':r.basicRepresentative!==r.id?`대표 보고 ${esc(r.basicRepresentative)}에 합산했습니다.`:'기본 통계와 신고 항목 기준 분류에 반영했습니다. 사고 당시 운행상태와 과실 가능성 판단은 보류합니다.'):esc(r.method)}</p>${evidenceBox(r)}${c&&r.decision==='include'?`<h3>사례 설명과 원문 근거</h3><p class="data-help">${esc(c.summary)}</p><blockquote class="narrative">${esc(c.evidence)}</blockquote><p class="data-help">${esc(c.caution)}</p>`:''}<h3>분류에 직접 쓰이는 변수</h3><table><tbody>${['Automation System Engaged?','Engagement Status','Driver / Operator Type','SV Pre-Crash Movement','CP Pre-Crash Movement','Incident Time (24:00)','Lighting','Roadway Type'].map(k=>`<tr><th>${esc(k)}</th><td>${esc(hasField(r,k)?(value(r.raw,k)||'열은 있으나 미기재'):'해당 양식에 열 없음')}</td></tr>`).join('')}</tbody></table>${recordEvidence(r)}<h3>사고 경위 원문 · v${esc(r.narrativeVersion)}</h3><div class="narrative">${esc(r.narrative||'경위 미기재')}</div><details><summary>최신 보고의 분석 변수 전체</summary><table><tbody>${Object.entries(r.raw).filter(([k])=>k!=='Narrative').map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(hasField(r,k)?(String(v).trim()||'열은 있으나 미기재'):'해당 양식에 열 없음')}</td></tr>`).join('')}</tbody></table></details>${r.narrativeVersion!==r.version?`<details><summary>최신 버전의 사고 경위와 비교</summary><div class="narrative">${esc(value(r.raw,'Narrative'))}</div></details>`:''}</div>`;
  if(r.system==='ADS')d.querySelector('.dialog-content').insertAdjacentHTML('afterbegin',impactRecord(r));
  d.querySelector('.dialog-content').insertAdjacentHTML('beforeend',approvalForm(r));bindApprovalForm(r,d);d.querySelector('[data-close]').onclick=()=>d.close();d.showModal();
}

// Cache by both model identity and selection. Uploads can change a row without changing a filter.
let reviewCache;
function currentReview(filter=state.filter){
 const key=JSON.stringify([filter.basis,filter.from,filter.to,filter.company,filter.roadway,filter.vehicleReview]);
 if(reviewCache?.model!==state.model||reviewCache?.key!==key)reviewCache={model:state.model,key,summary:reviewedSummary(reviewRows(filter,state.model),filter)};
 return reviewCache.summary;
}
function showReviewModal(html){
 if(!html)return;
 const d=$('#record-dialog');
 d.innerHTML=html;
 d.querySelector('[data-close]').onclick=()=>d.close();
 if(!d.open)d.showModal();
 d.scrollTop=0;
 d.querySelector('[data-close]').focus({preventScroll:true});
}
function updateSourceList(page){
 $('#vr-source-list').innerHTML=sourceList(currentReview(),$('#vr-search').value,page);
}
function bindReview(){
 if(!$('#vr-cohort'))return;
 $('#vr-cohort').onchange=changeReviewCohort;
 if($('#vr-add')){
  $('#vr-add').onclick=()=>$('#vr-add-file').click();
  $('#vr-add-file').onchange=async e=>{
   const files=[...e.target.files];e.target.value='';
   if(files.length&&await importCSV(files,true))$('#vehicle-review')?.scrollIntoView({block:'start'});
  };
 }
 $('#vr-search').oninput=()=>updateSourceList(0);
}
function changeReviewCohort(e){
 const filter={...state.filter,vehicleReview:e.currentTarget.value};
 const rows=reviewRows(filter,state.model),panel=$('#vehicle-review');
 const open=panel.querySelector('details')?.open;
 const updates=reviewFigures(rows,filter);
 const markup=reviewedPanel(rows,filter,currentReview(filter));
 const figures=allFigures().map(f=>{
  const replacement=updates.find(g=>g.id===f.id);
  return replacement?{...f,...replacement}:f;
 });
 state.filter.vehicleReview=filter.vehicleReview;
 renderFigures=figures;
 panel.outerHTML=markup;
 if(open)$('#vehicle-review details').open=true;
 bindReview();
 $('#vr-cohort').focus({preventScroll:true});
 for(const figure of updates){
  const option=$('#figure-select option[value="'+figure.id+'"]');
  if(option)option.textContent=figure.title;
  if(state.figureId===figure.id){state.figurePage=0;refreshFigure();}
 }
}

function bind(){
  if($('#impact'))bindImpact($('#impact'),selected(),{
   light:state.tab==='sae',
   saveAreas:async(summary,options)=>{
    const selection=selectionLabel(state.tab);
    const file=exportName('주요_손상부위_'+summary.n+'건')+'.pptx';
    try{
     const {areaPptx}=await import('./impact-pptx.mjs?v=20261224.2');
     const bytes=await areaPptx(summary,{...options,selection});
     download(bytes,file,'application/vnd.openxmlformats-officedocument.presentationml.presentation');
     notify('차량과 부위별 건수, 비율을 각각 편집할 수 있는 PPTX를 저장했습니다.');
    }catch(error){
     console.error(error);
     notify('손상 부위 PPTX를 저장하지 못했습니다. 페이지를 새로 고친 뒤 다시 시도해 주세요.');
    }
   },
   save:(label,rows)=>download(csvExport(rows.map(r=>({상단선택:selectionLabel(),...r}))),exportName(label)+'.csv','text/csv;charset=utf-8'),
   open:(label,rows)=>{
    const list=rows.map(r=>{const x=classify(r);return `<tr><td><button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button></td><td>${esc(r.month)} · ${esc(r.company)}</td><td>${x.typeName}</td><td>${x.group}</td><td>${x.movement}</td><td>${x.contact}</td></tr>`}).join('');
    showReviewModal(`<header class="dialog-header"><h2 id="record-title">${esc(label)} · ${num(rows.length)}건</h2><button data-close>닫기 ×</button></header><div class="dialog-content"><p>보고번호를 눌러 주행·역할 판정 근거와 경위 전문을 확인하세요.</p><div class="table-scroll"><table><thead><tr><th>보고번호</th><th>발생월 · 보고사</th><th>사고유형</th><th>충돌 상대</th><th>주행 상태</th><th>충돌 역할</th></tr></thead><tbody>${list}</tbody></table></div></div>`);
   }
  });
 if(state.tab==='auto8'){
  const live=currentReview({...state.filter,vehicleReview:'live'});
  bindAuto($('#auto8'),selected(),live,{
   csv:data=>download(csvExport(data),exportName('종전_8유형_자동분류_'+data.length+'건')+'.csv','text/csv;charset=utf-8'),
   upload:async(files)=>{if(await importCSV(files,true))$('#auto8')?.scrollIntoView({block:'start'})},
   pptx:()=>exportPPTX({scope:'figures',figureId:REVIEW_ID}),
   open:(id,car)=>car?showReviewModal(sourceRecord(live,id)):showRecord(id)
  });
 }
  if(state.tab==='status')bindEngagement($('#engagement'),selectedADS(),rows=>{
    download(csvExport(engagementCSV(rows)),exportName('운행재분류')+'.csv','text/csv;charset=utf-8');
    notify('운행상태 판정과 원문 '+num(rows.length)+'건을 저장했습니다.');
  });
  if(state.tab==='domestic')bindDomestic($('.kr-panel'),download);
  if(state.tab==='overview'&&trendInfo)bindTrend(trendInfo,trendPrefs);
  $('#filters').onsubmit=e=>{e.preventDefault();if(state.busy)return;const data=new FormData(e.currentTarget),f={...Object.fromEntries(data),roadway:data.getAll('roadway')};if(f.from&&f.to&&f.from>f.to)return notify('시작월이 종료월보다 늦습니다.');state.filter={...state.filter,...f};state.roadwayOpen=$('#roadway-options').open;state.page=1;state.filter.collisionPage=0;state.figurePage=0;render();};
  $('#filters select[name="basis"]').onchange=()=>$('#filters').requestSubmit();
  $('#filters select[name="collisionBasis"]').onchange=()=>$('#filters').requestSubmit();
  $('#roadway-options').ontoggle=e=>{state.roadwayOpen=e.currentTarget.open;};
  $('#roadway-options').onkeydown=e=>{if(e.key==='Escape'){e.currentTarget.open=false;state.roadwayOpen=false;e.currentTarget.querySelector('summary').focus();}};
  $$('#roadway-options input[name="roadway"]').forEach(input=>{input.onchange=()=>{const id=input.id;$('#filters').requestSubmit();document.getElementById(id)?.focus({preventScroll:true});};});
  bindReview();
  if($('#contribution-scope'))$('#contribution-scope').onchange=e=>{state.filter.contribution=e.target.value;render();};
  if($('#record-search'))$('#record-search').oninput=e=>{state.query=e.target.value;state.page=1;$('#records-result').innerHTML=recordsResult();};
  if($('#record-scope'))$('#record-scope').onchange=e=>{state.scope=e.target.value;state.page=1;$('#records-result').innerHTML=recordsResult();};
  if($('#csv-upload'))$('#csv-upload').onchange=e=>importCSV([...e.target.files]);
  if($('#figure-select'))$('#figure-select').onchange=e=>{state.figureId=e.target.value;state.figurePage=0;refreshFigure();};
  bindGroupingPanel({summary:structuredSummary(selected()),filter:state.filter,onQuery:q=>{state.situationQuery=q;},onApply:keys=>{state.filter.collisionOtherKeys=otherSituationKeys({collisionOtherKeys:keys});state.filter.collisionPage=0;state.figurePage=0;let saved=true;try{localStorage.setItem(GROUPING_STORAGE,JSON.stringify(state.filter.collisionOtherKeys));}catch{saved=false;}const y=window.scrollY;render();window.scrollTo(0,y);notify(saved?'기타 선택을 저장하고 차트·내보내기에 반영했습니다.':'현재 화면에는 반영했으나 브라우저 저장에 실패했습니다.');}});
  if($('#heatmap-mode'))bindHeatmap(movementHeatmap(structuredSummary(selected()),state.filter),{onMode:mode=>{state.heatmapMode=mode;},onApply:applyHeatmapSelection,onBasis:selection=>applyHeatmapSelection(selection,state.heatmapOpen),onToggle:open=>{state.heatmapOpen=open;}});
}
function openSaeSection(){
  if(!state.model)return;
  if(isStudy()||location.hash==='#sae'){
    state.tab='sae';state.full=false;render();window.scrollTo(0,0);return;
  }
  if(!location.hash&&$('#sae-study')){state.tab='overview';render();window.scrollTo(0,0);return;}
  if(!['#auto8','#impact','#sae','#domestic','#status','#engagement','#monthly-trend','#monthly-box','#vehicle-review','#vehicle-analysis'].includes(location.hash))return;
  const next=['#auto8','#impact'].includes(location.hash)?'auto8':location.hash==='#sae'?'sae':location.hash==='#domestic'?'domestic':['#status','#engagement'].includes(location.hash)?'status':'overview';
  if(state.tab!==next){state.tab=next;state.full=false;render();}
  if(next==='auto8'||next==='domestic'||location.hash==='#status')window.scrollTo(0,0);
  else requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
}
globalThis.addEventListener?.('hashchange',openSaeSection);
document.addEventListener('click',async e=>{
  if(!e.target.closest('#roadway-options')){const menu=$('#roadway-options');if(menu?.open){menu.open=false;state.roadwayOpen=false;}}
  const target=e.target.closest('button');if(!target)return;
  if(state.busy)return;
  if(target.dataset.tab){
    state.tab=target.dataset.tab;state.page=1;state.full=false;
    if(isStudy()||state.tab==='auto8'||state.tab==='sae'||state.tab==='domestic'||state.tab==='status'||['#auto8','#impact','#sae','#domestic','#status','#engagement','#monthly-trend','#monthly-box','#sgo-summary','#vehicle-analysis','#vehicle-review'].includes(location.hash)){
      history.replaceState(null,'',location.pathname+location.search+(state.tab==='auto8'?'#impact':state.tab==='sae'?'#sae-compare':state.tab==='domestic'?'#domestic':state.tab==='status'?'#status':''));
    }
    render();window.scrollTo(0,0);return;
  }
  if(target.dataset.saeGroup){
    const key=target.dataset.saeGroup,rows=saeEvidence(saeAnalysis(selected()),key);
    if(!Object.hasOwn(evidenceKeys,key))return;
    showReviewModal(`<header class="dialog-header"><h2 id="record-title">${esc(evidenceKeys[key])} · ${num(rows.length)}건</h2><button data-close>닫기 ×</button></header><div class="dialog-content"><p>${esc(selectionLabel())}</p>${recordTable(rows)}</div>`);
    return;
  }
  if(target.dataset.scene){editScene(target.dataset.scene);return;}
  if(target.dataset.sceneSvg){const r=state.model.records.find(x=>x.id===target.dataset.sceneSvg);if(r)download(sceneSVG(r,state.pkg.sceneOverrides?.[r.id]),'ADS_개략도_'+r.id+'.svg','image/svg+xml');return;}
  if(target.dataset.casePptx){await exportPPTX({scope:'figures',figureId:target.dataset.casePptx});return;}
  if(target.dataset.revoke){const id=target.dataset.revoke;try{await saveApprovals([...state.approvals,{id,revoked:true,revokedAt:new Date().toISOString()}]);$('#record-dialog').close();render();notify('승인을 취소했습니다.');}catch(err){notify(err.message);}return;}
  if(target.hasAttribute('data-vr-page')){updateSourceList(Number(target.dataset.vrPage));return;}
  if(target.dataset.record){
    if(target.closest('#vehicle-review,[data-review-list]'))showReviewModal(sourceRecord(currentReview(),target.dataset.record));
    else showRecord(target.dataset.record);
    return;
  }
  if(target.dataset.situation){showSituationRecords(target.dataset.situation);return;}
  if(target.dataset.reviewKey){showReviewModal(reviewDialog(currentReview(),target.dataset.reviewKey));return;}
  if(target.dataset.vehicleSummary){showVehicleSummaryRecords(target.dataset.vehicleSummary);return;}
  if(target.dataset.heatCell){showMovementCell(target.dataset.heatCell);return;}
  if(target.dataset.heatHide){const draft=heatmapSelection(state.filter);draft.heatmapExcludeCells.push(...heatmapCellKeys(target.dataset.heatHide));$('#record-dialog').close();applyHeatmapSelection(draft);return;}
  if(target.dataset.heatRestore){const draft=heatmapSelection(state.filter);const restore=new Set(heatmapCellKeys(target.dataset.heatRestore));draft.heatmapExcludeCells=draft.heatmapExcludeCells.filter(k=>!restore.has(k));applyHeatmapSelection(draft);return;}
  const action=target.dataset.action;if(!action)return;
  if(action==='vru-csv'){
    const rows=vruCSV(rowsFor('vru'));
    if(rows.length)download(csvExport(rows),exportName('VRU_판정근거_'+rows.length+'건')+'.csv','text/csv;charset=utf-8');
    return;
  }
  if(['trend-csv','trend-svg','trend-png'].includes(action)&&trendInfo?.rows.length){
    const name=exportName('월별_사고추이_'+trendPrefs.metric);
    if(action==='trend-csv')download(csvExport(trendCSV(trendInfo)),name+'.csv','text/csv;charset=utf-8');
    else{
      const svg=trendSVG(trendInfo,trendPrefs.metric,trendPrefs.kind);
      if(action==='trend-svg')download(svg,name+'.svg','image/svg+xml;charset=utf-8');
      else try{download(await trendPNG(svg),name+'.png','image/png');}catch{notify('PNG를 저장할 수 없습니다. SVG로 저장해 주세요.');}
    }
    return;
  }
  if(action==='impact-ppt'){await exportPPTX({tab:'impact',scope:'main'});return;}
  if(action==='monthly-csv'||action==='sae-csv'){
    const list=action==='monthly-csv'?monthlyCSV(monthly()):saeCSV(saeAnalysis(selected()));
    download(csvExport(list.map(r=>({분석범위:selectionLabel(),...r}))),exportName(action==='monthly-csv'?'회사별_사고발생월':'SAE_운행특성')+'.csv','text/csv;charset=utf-8');return;
  }
  if(action==='monthly-svg'){download(monthlySVG(monthly()),exportName('회사별_월별_상자수염그림')+'.svg','image/svg+xml;charset=utf-8');return;}
  if(action==='sae-period'||action==='sae-all'){
    Object.assign(state.filter,action==='sae-period'?studyPeriod:{from:'',to:''});
    state.page=1;state.figurePage=0;state.filter.collisionPage=0;render();return;
  }
  if(action==='situation-list-csv'){download(csvExport(situationListRows(structuredSummary(selected()),state.filter).map(x=>({분석범위:selectionLabel(),...x}))),exportName('사고유형_세부목록')+'.csv','text/csv;charset=utf-8');}
  else if(action==='situation-report-csv'){const f=allFigures().find(x=>x.id==='collision-form');download(csvExport(figureDataRows(f)),exportName('사고유형_보고자료집계')+'.csv','text/csv;charset=utf-8');}
  else if(action==='situation-pptx'){await exportPPTX({scope:'figures',figureId:'collision-form'});}
  else if(action==='heatmap-reset'){applyHeatmapSelection({heatmapPercentBasis:state.filter.heatmapPercentBasis});}
  else if(action==='movement-heatmap-csv'){const f=allFigures().find(x=>x.id==='collision-movement-heatmap');download(csvExport(figureDataRows(f)),exportName('ADS_상대차_움직임_히트맵')+'.csv','text/csv;charset=utf-8');}
  else if(action==='movement-heatmap-pptx'){await exportPPTX({scope:'figures',figureId:'collision-movement-heatmap'});}
  else if(action==='review-pptx'||action==='review-base-pptx'){
    await exportPPTX({scope:'figures',figureId:action==='review-pptx'?REVIEW_ID:BASE_REVIEW_ID});
  }
  else if(action==='review-raw'){
    const rows=sourceCSV(currentReview());
    download(csvExport(rows),exportName((currentReview().live?'SGO_원자료_전체_':'SGO_원자료_20261215_')+rows.length+'건')+'.csv','text/csv;charset=utf-8');
  }
  else if(['review-totals','review-evidence','review-base-totals'].includes(action)){
    const summary=currentReview(),evidence=action==='review-evidence',base=action==='review-base-totals';
    const rows=evidence?reviewEvidence(summary,true):figureDataRows(allFigures().find(x=>x.id===(base?BASE_REVIEW_ID:REVIEW_ID)));
    const label=base?'기존집계':evidence?'추가분석_근거':'추가분석_요약';
    download(csvExport(rows.map(r=>({분석범위:selectionLabel(),...r}))),exportName('차대차_8유형_'+label+'_'+summary.total+'건')+'.csv','text/csv;charset=utf-8');
  }
  else if(action==='vehicle-summary-pptx'){await exportPPTX({scope:'figures',figureId:VEHICLE_SUMMARY_ID});}
  else if(action==='vehicle-summary-csv'){const f=allFigures().find(x=>x.id===VEHICLE_SUMMARY_ID);download(csvExport(figureDataRows(f)),exportName('차대차_유형_요약')+'.csv','text/csv;charset=utf-8');}
  else if(action==='vehicle-summary-evidence'){download(csvExport(vehicleSummaryEvidence(selected()).map(r=>({분석범위:selectionLabel(),...r}))),exportName('차대차_분류_근거')+'.csv','text/csv;charset=utf-8');}
  else if(action==='overview-prev'||action==='overview-next'){const p=overviewSituationPage(structuredSummary(selected()),state.filter);state.filter.collisionPage=Math.max(0,Math.min(p.pageCount-1,p.page+(action==='overview-next'?1:-1)));const y=window.scrollY;render();window.scrollTo(0,y);}
  else if(action==='figure-prev'||action==='figure-next'){const pages=paginateCollisionFigure(chosenFigure());state.figurePage=Math.max(0,Math.min(pages.length-1,state.figurePage+(action==='figure-next'?1:-1)));refreshFigure();}
  else if(action==='approval-history'){showApprovalHistory();}
  else if(action==='approval-export'){download(JSON.stringify({schemaVersion:1,history:state.approvals},null,2),'ADS_사용자승인이력.json','application/json');}
  else if(action==='data'){state.tab='data';render();}
  else if(action==='reset-roadway'){state.filter.roadway=[];state.roadwayOpen=true;state.page=1;render();$('#roadway-options summary').focus();}
  else if(action==='reset-filter'){state.roadwayOpen=false;state.filter={from:'',to:'',company:'',roadway:[],basis:'basic',vehicleReview:'live',contribution:'all',collisionBasis:'structured',collisionOtherKeys:state.filter.collisionOtherKeys,collisionPage:0,...heatmapSelection(state.filter)};state.figurePage=0;state.page=1;render();}
  else if(action==='zoom'){state.full=!state.full;render();}
  else if(action==='pdf-one'||action==='pdf-all')await exportPDF(action==='pdf-all');
  else if(action==='png-one'||action==='png-all')await exportPNG(action==='png-all'?'all':'one');
  else if(action==='figure-png')await exportPNG('figure');
  else if(action==='pptx-one'||action==='pptx-all')await exportPPTX({scope:'pages',...(action==='pptx-one'?{tab:state.tab}:{})});
  else if(action==='figure-pptx')await exportPPTX({scope:'figures',figureId:chosenFigure()?.id});
  else if(action==='figures-pptx')await exportPPTX({scope:'figures'});
  else if(action==='cases-pptx')await exportPPTX({scope:'cases',tab:state.tab});
  else if(action==='cases-pdf'||action==='cases-png')await exportCases(action==='cases-pdf'?'pdf':'png');
  else if(action==='figure-csv'){const f=chosenFigure();if(f)download(csvExport(figureDataRows(f)),exportName(f.id)+'.csv','text/csv;charset=utf-8');}
  else if(action==='timing-csv'){const t=transitionSummary(selectedADS());download(csvExport(t.details.map(({r,t})=>({보고번호:r.id,경위버전:r.narrativeVersion,발생월:r.month,보고회사:r.company,보고시차:t.label,구분:t.bucket,원문근거:t.evidence,추가근거:t.secondEvidence}))),exportName('전환시차_원문근거')+'.csv','text/csv;charset=utf-8');}
  else if(action==='kr-full-csv')download(csvExport(domesticDetailRows()),'국내_자율주행차_상세통계_2022-202609.csv','text/csv;charset=utf-8');
  else if(action==='domestic-csv')download(domesticAnnualCSV(),'국내_자율주행차_연도별_사고_2022-202609.csv','text/csv;charset=utf-8');
  else if(action==='csv')downloadCSV(selected(),'분석대상');
  else if(action==='records-csv')downloadCSV(recordRows(),'검색결과',state.scope==='selected'?analysisBasis(state.filter).label:({impact:'원문 조회 · ADS 운행 분류 · 추정 포함',ads:'원문 조회 · 검토·승인 완료',carried:'원문 조회 · 사고 식별번호만 변경',batch:'원문 조회 · 일괄 승인',pending:'원문 조회 · 심층 검토 대기',all:'원문 조회 · 전체 검수·재검토 기록'})[state.scope]);
  else if(action==='prev'||action==='next'){state.page+=action==='prev'?-1:1;$('#records-result').innerHTML=recordsResult();}
  else if(action==='resample'){const n=Number($('#sample-seed').value);if(!Number.isFinite(n))return notify('유효한 정수 시드를 입력하세요.');state.seed=n>>>0;render();}
  else if(action==='sample-csv')downloadCSV(sample(selected(),8,state.seed),'표본검토_seed'+state.seed);
  else if(action==='contribution-csv')downloadCSV(contributionSummary(selectedADS(),state.filter).selected.map(x=>x.r),'자율차_과실가능_사례검토');
  else if(action==='case-analysis-json')download(JSON.stringify(caseAnalysisRequest(contributionSummary(selectedADS(),state.filter).selected.map(x=>x.r)),null,2),exportName('사례분석_입력과_검토초안')+'.json','application/json');
  else if(action==='scenario-audit')download(JSON.stringify(scenarioAuditLog,null,2),'ADS_대표상황_원문표본_검토기록.json','application/json');
  else if(action==='scenario-csv')downloadCSV(selected().filter(r=>CAR.has(r.counterpart)),'자동차상황_전수대조');
  else if(action==='scenario-sample')downloadCSV(scenarioStratifiedSample(selected(),state.seed),'자동차상황_층화표본_seed'+state.seed);
  else if(action==='control-csv')download(csvExport(selectedADS().filter(r=>r.decision==='non_ads').map(exportRow)),exportName('수동_원격_근거')+'.csv','text/csv;charset=utf-8');
  else if(action==='environment-csv')download(csvExport(selected().map(exportRow)),exportName('발생환경_근거')+'.csv','text/csv;charset=utf-8');
  else if(action==='collision-csv')downloadCSV(selected().filter(r=>CAR.has(r.counterpart)),'충돌형태_근거');
  else if(action==='severe-csv')downloadCSV(rowsFor(state.tab).filter(isHigh),'중상사망_상대_피해자',analysisBasis(tabFilter(state.filter,state.tab)).label);
  else if(action==='review-audit')download(JSON.stringify({control:CONTROL_AUDIT,collision:COLLISION_AUDIT},null,2),'ADS_원문_분류_검토기록.json','application/json');
  else if(action==='audit-json')download(JSON.stringify({created:new Date().toISOString(),filter:state.filter,seed:state.seed,baseline:state.model.baseline,checks:checksForSelection(),sources:state.sources.map(({rows,submissionDates,...s})=>s),sample:sample(selected(),8,state.seed).map(exportRow)},null,2),exportName('검산')+'.json','application/json');
  else if(action==='upload')$('#csv-upload').click();
  else if(action==='restore'){state.pkg.domestic=DOMESTIC;state.sources=state.pkg.sources;try{state.approvals=JSON.parse(localStorage.getItem(APPROVAL_KEY)||'[]');if(!Array.isArray(state.approvals))state.approvals=[];}catch{state.approvals=[];}await rebuildApproved();try{const saved=JSON.parse(localStorage.getItem('ads-scene-overrides-v1')||'{}');state.pkg.sceneOverrides=Object.fromEntries(Object.entries(saved).filter(([id,v])=>state.model.records.some(r=>r.id===id&&r.narrativeVersion===v.narrativeVersion&&v.sourceFingerprint===sourceFingerprint(r))));}catch{}render();notify('제공 원본으로 복원하고 유효한 사용자 승인을 다시 적용했습니다.');}
  else if(action==='package')await exportPackage();
  else if(action==='pending'||action==='batch'||action==='carried'){state.tab='records';state.scope=action;state.query='';state.page=1;render();}
});

function fitSlide(){
  resizeObserver?.disconnect();const shell=$('.slide-shell');if(!shell)return;
  const fit=()=>{const s=state.full?1:Math.min(1,shell.clientWidth/1600);shell.style.height=(900*s)+'px';shell.querySelector('.slide').style.transform=`scale(${s})`;};
  resizeObserver=new ResizeObserver(fit);resizeObserver.observe(shell);fit();
}
function fitFigure(){figureObserver?.disconnect();const shell=$('.figure-shell');if(!shell)return;const fit=()=>{const scale=Math.min(1,shell.clientWidth/1200);shell.style.height=675*scale+'px';shell.querySelector('.figure-sheet').style.transform=`scale(${scale})`;};figureObserver=new ResizeObserver(fit);figureObserver.observe(shell);fit();}
function exportRow(r){const waiting=r.decision==='pending',c=controlEvidence(r),f=collisionEvidence(r),k=caseEvidence(r),con=contributionEvidence(r);return {...impactFields(r),...caseAnalysisDataRow(r),...(waiting||r.decision==='approved'?{사례상세_상태:STATUS[r.decision]}:{}),심층검토:waiting?'대기':r.decision==='approved'?'일괄 승인 · 상태 미판정':'완료',일괄승인일:r.approvalDate||'',동일경위확인:r.sameNarrative?'확인 필요':'',...structuredDataRow(r,state.filter),자동차분류기준:COLLISION_BASES[collisionBasis(state.filter)],분석기준:analysisBasis(state.filter).label,발생장소필터:roadwayFilterLabel(state.filter),보고번호:r.id,최신버전:r.version,경위버전:r.narrativeVersion,연결보고:r.members.join(';'),발생월:r.month,보고회사:r.company,시스템:value(r.raw,'Automation System Engaged?'),상태변수:value(r.raw,'Engagement Status'),사용자승인:state.approvalActive.find(a=>a.id===r.id)?.reviewer||'',검수판정:STATUS[r.decision],검수근거:r.reason,...reviewFields(r),사고상대:r.counterpart,장소유형원값:value(r.raw,'Roadway Type'),장소유형:placeSummary([r]).counts[0]?.label||'',장소기재상태:COVERAGE[placeStatus(r)],도시:value(r.raw,'City'),주:value(r.raw,'State'),차량행동:value(r.raw,'SV Pre-Crash Movement'),상대행동:value(r.raw,'CP Pre-Crash Movement'),자동차유형:scenarioLabel(r),자동차상황검수상태:SCENARIO_REVIEW_STATUS[scenarioEvidence(r)?.status||'unreviewed'],자동차상황검토이유:scenarioEvidence(r)?.reasonKo||'',자동차상황원문근거:scenarioEvidence(r)?.evidence.join('\n')||'',보고차접촉부위:contactAreas(r,'SV').join(';'),상대차접촉부위:contactAreas(r,'CP').join(';'),이전상황분류:r.scenarioLegacy,시각:value(r.raw,'Incident Time (24:00)'),주야간:r.time,조명:value(r.raw,'Lighting'),피해수준원값:value(r.raw,'Highest Injury Severity Alleged'),피해수준:SEVERITY[r.severity],심각도비교_제어방식:r.decision==='approved'?STATUS.approved:waiting?STATUS.pending:OPERATING_STATES[operatingStateKey(r)],사고경위:r.narrative,양식:r.schema,세부운행상태:c?CONTROL[c.controlCategory]:'',운행상태세부분류:c?.controlDetail||'',수동전환사유:c?.reasonCategories.map(k=>REASONS[k]).join(';')||'',세부운행근거:(c?.controlEvidence||c?.evidence||[]).join('\n'),충돌형태:collisionBasis(state.filter)==='structured'?(structuredDataRow(r,state.filter).보고자료분류||'자동차 상대 아님'):(f?FORMS[f.form]:'충돌 형태 미검토'),충돌형태근거:collisionBasis(state.filter)==='structured'?JSON.stringify(structuredDataRow(r,state.filter)):(f?JSON.stringify(f.evidence):''),...structuredDataRow(r,state.filter),기존원문충돌형태:f?FORMS[f.form]:'',피해당사자:k?JSON.stringify(k.injuredParties):'',중상사망귀속:k?JSON.stringify(k.highestSeverityAttribution):'',발생환경항목:JSON.stringify(environmentEvidence(r)),필요자료:k?JSON.stringify(k.recommendedMaterials):'',기여검토유형:con?.typeLabelKo||'',기여검토범위:r.decision==='approved'?'일괄 승인 · 과실 미판정':waiting?STATUS.pending:con?TIERS[con.tier]:'검토 후보로 선정되지 않음',기여검토근거:con?.evidence.join('\n')||'',예방검토가설:con?JSON.stringify(con.prevention):''};}
function downloadCSV(rows,label,basisLabel=analysisBasis(state.filter).label){download(csvExport(rows.map(r=>({...exportRow(r),분석기준:basisLabel}))),exportName(label)+'.csv','text/csv;charset=utf-8');notify(`${num(rows.length)}건을 CSV로 저장했습니다.`);}
function download(body,name,type){const url=URL.createObjectURL(new Blob([body],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);}
async function importCSV(files,append=false){
  if(!files.length)return;if(files.length>2)return notify('최신 양식과 이전 양식 CSV를 최대 2개 선택하세요.');
  try{
    notify('파일 구조와 기존 검수 결과를 대조하고 있습니다.');
    const changes=[],eras=new Set();
    for(const f of files){
      if(f.size>40*1024*1024)throw new Error('파일은 개당 40MB 이하를 사용하세요.');
      const bytes=await f.arrayBuffer(),parsed=parseCSV(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
      for(const required of ['Report ID','Report Version','Report Type','Automation System Engaged?','Incident Date','Narrative','Crash With'])if(!parsed.headers.includes(required))throw new Error(`${f.name}: 필수 열 ${required}가 없습니다. ADS 원본 CSV를 선택하세요.`);
      const era=parsed.headers.includes('Engagement Status')?'current':'archive';if(eras.has(era))throw new Error('같은 양식의 파일을 두 개 선택했습니다. 최신·이전 양식을 각각 하나씩 사용하세요.');eras.add(era);
      changes.push({era,name:f.name,snapshot:'사용자 업데이트',sha256:await sha256(bytes),rowCount:parsed.rows.length,headers:parsed.headers,submissionDates:parsed.rows.map(r=>r['Report Submission Date']||''),rows:parsed.rows.map(r=>selectFields(r,state.pkg.fields))});
    }
    if(append){
      const {mergeReports}=await import('./vehicle-live.mjs?v=20261222.8');
      for(const [i,c] of changes.entries())changes[i]=await mergeReports(state.sources.find(s=>s.era===c.era),c);
    }
    const sources=state.sources.map(s=>changes.find(c=>c.era===s.era)||s);
    const approved=await applyApprovals(state.pkg,sources,state.approvals);const model=approved.model;
    state.filter.vehicleReview='live';state.sources=sources;state.model=model;state.effectivePkg=approved.pkg;state.approvalActive=approved.active;state.approvalStale=approved.stale;state.page=1;render();notify(`기본 통계 ${num(model.basic.length)}건 · 검토·승인 완료 ${num(model.ads.length)}건 · 대기 ${num(model.basicPending.length)}건`);
    return true;
  }catch(error){notify(`불러오지 않았습니다: ${error.message}`);if($('#csv-upload'))$('#csv-upload').value='';}
}
async function exportPackage(){
  try{const body=JSON.stringify({...state.effectivePkg,sceneOverrides:state.pkg.sceneOverrides,sources:state.sources});const stream=new Blob([body]).stream().pipeThrough(new CompressionStream('gzip'));download(await new Response(stream).arrayBuffer(),'data.json.gz','application/gzip');notify('데이터 패키지를 저장했습니다. 검수 후 encode-package.mjs로 변환해 새 앱 저장소에 반영하세요.');}catch(e){notify(e.message);}
}
function lockExport(){
 if(state.busy)return null;
 if(checksForSelection().some(x=>!x.ok)){notify('검산에서 불일치를 발견했습니다. 검산 페이지를 확인한 뒤 저장해 주세요.');return null;}
 state.busy=true;const controls=$$('button,input,select').map(el=>[el,el.disabled]);controls.forEach(([el])=>el.disabled=true);
 return ()=>{state.busy=false;controls.forEach(([el,disabled])=>{if(el.isConnected)el.disabled=disabled;});};
}
async function exportPPTX(options){
 const unlock=lockExport();if(!unlock)return;
 try{
  if(!window.PptxGenJS)throw new Error('PPTX 모듈을 아직 불러오지 못했습니다. 잠시 후 다시 시도하세요.');
  notify('편집 가능한 PPTX를 만들고 있습니다.');
  const pptx=buildPptx(window.PptxGenJS,state.model,state.tab==='auto8'?{...state.filter,vehicleReview:'live'}:state.filter,{...options,includeSAE:true});
  await pptx.writeFile({fileName:exportName(options.scope==='figures'?(options.figureId||'전체그림'):options.scope==='cases'?'전체사례_'+options.tab:(options.tab||'7페이지_리포트'))+'.pptx',compression:true});
  notify('PPTX를 저장했습니다. PowerPoint에서 글자·표·차트·개략도를 편집할 수 있습니다.');
 }catch(e){notify(`PPTX 생성 실패: ${e.message}`);}finally{unlock();}
}
async function renderPNG(markup,width,height){
 if(!window.html2pdf)throw new Error('이미지 모듈을 아직 불러오지 못했습니다. 잠시 후 다시 시도하세요.');
 const root=$('#export-root');root.innerHTML=markup;await document.fonts.ready;
 const worker=window.html2pdf().set({margin:0,html2canvas:{scale:2,backgroundColor:'#fff',logging:false,windowWidth:1600},jsPDF:{unit:'px',format:[width,height],orientation:'landscape',hotfixes:['px_scaling']}}).from(root.firstElementChild).toCanvas();
 const canvas=await worker.get('canvas');return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('이미지를 만들지 못했습니다.')),'image/png'));
}
async function exportPNG(scope){
 const unlock=lockExport();if(!unlock)return;
 try{
  notify(scope==='all'?'7페이지 PNG 묶음을 만들고 있습니다.':'PNG 그림을 만들고 있습니다.');
  if(scope==='all'){
   if(!window.JSZip)throw new Error('묶음 저장 모듈을 아직 불러오지 못했습니다.');
   const zip=new window.JSZip();for(const [i,[tab,,label]]of NAV.slice(0,7).entries()){const blob=await renderPNG(report(tab),1600,900);zip.file(`${String(i+1).padStart(2,'0')}_${label}.png`,await blob.arrayBuffer());}
   zip.file('읽어주세요.txt',`자료: NHTSA SGO ADS 제공 자료와 검수 기록\n분석 범위: ${selectionLabel()}\n선택 분석대상: ${selected().length}건\n운행상태·중상 및 사망 사례·과실 가능성 분석은 검토·승인 완료 ${selectedADS().length}건 기준\n국내 통계는 한국교통안전공단의 별도 공식 발표값\n페이지 이미지: 3200 × 1800 px\n검산: ${checksForSelection().length}개 통과\n`);
   download(await zip.generateAsync({type:'blob',compression:'DEFLATE'}),exportName('7페이지_PNG')+'.zip','application/zip');
  }else if(scope==='figure'){
   const f=chosenFigure();if(!f)throw new Error('저장할 그림이 없습니다.');download(await renderPNG(figureMarkup(f),1200,675),exportName(f.id)+'.png','image/png');
  }else download(await renderPNG(report(state.tab),1600,900),exportName(state.tab)+'.png','image/png');
  notify(scope==='all'?'7페이지 PNG 묶음을 저장했습니다.':'PNG 그림을 저장했습니다.');
 }catch(e){notify(`이미지 저장 실패: ${e.message}`);}finally{$('#export-root').innerHTML='';unlock();}
}
async function exportPDF(all){
  const unlock=lockExport();if(!unlock)return;
  const root=$('#export-root');
  try{
    if(!window.html2pdf)throw new Error('PDF 모듈을 아직 불러오지 못했습니다. 잠시 후 다시 시도하세요.');
    notify(all?'7페이지 PDF를 만들고 있습니다.':'페이지 PDF를 만들고 있습니다.');
    const tabs=all?NAV.slice(0,7).map(x=>x[0]):[state.tab];
    // Render each page independently to avoid the browser's maximum canvas height.
    let pdf;
    for(let i=0;i<tabs.length;i++){
      root.innerHTML=report(tabs[i]);
      const worker=window.html2pdf().set({margin:0,filename:exportName('리포트')+'.pdf',image:{type:'jpeg',quality:.95},html2canvas:{scale:1.4,backgroundColor:'#fff',logging:false,windowWidth:1600},jsPDF:{unit:'px',format:[1600,900],orientation:'landscape',hotfixes:['px_scaling']}}).from(root.firstElementChild).toPdf();
      if(!pdf)pdf=await worker.get('pdf');
      else{const canvas=await worker.get('canvas');pdf.addPage([1600,900],'landscape');pdf.addImage(canvas.toDataURL('image/jpeg',.95),'JPEG',0,0,1600,900);}
    }
    pdf.save(exportName(all?'7페이지_리포트':state.tab)+'.pdf');notify(`${tabs.length}페이지 PDF를 저장했습니다.`);
  }catch(e){notify(`PDF 생성 실패: ${e.message}`);}finally{root.innerHTML='';unlock();}
}
async function exportCases(format){
 const cases=allFigures().filter(f=>f.tab===state.tab&&f.kind==='case');
 if(!cases.length)return notify('선택 범위에 내보낼 사례가 없습니다.');
 const unlock=lockExport();if(!unlock)return;const root=$('#export-root');
 try{
  let pdf;const zip=format==='png'?new window.JSZip():null;
  for(const [i,f] of cases.entries()){
   notify(`전체 사례 ${format.toUpperCase()} 생성 · ${i+1}/${cases.length}건`);
   if(zip){const blob=await renderPNG(figureMarkup(f),1200,675);zip.file(`${String(i+1).padStart(2,'0')}_${f.record.id}.png`,await blob.arrayBuffer());}
   else{
    root.innerHTML=figureMarkup(f);await document.fonts.ready;
    const worker=window.html2pdf().set({margin:0,html2canvas:{scale:1.4,backgroundColor:'#fff',logging:false,windowWidth:1600},jsPDF:{unit:'px',format:[1200,675],orientation:'landscape',hotfixes:['px_scaling']}}).from(root.firstElementChild).toPdf();
    if(!pdf)pdf=await worker.get('pdf');else{const canvas=await worker.get('canvas');pdf.addPage([1200,675],'landscape');pdf.addImage(canvas.toDataURL('image/jpeg',.95),'JPEG',0,0,1200,675);}
   }
  }
  if(zip){zip.file('분석기준.txt',`${selectionLabel(state.tab)}\n${cases.length}건의 개별 사례 개략도. 실제 도로의 실측 복원이 아님.\n${cases.map(f=>f.record.id).join('\n')}`);download(await zip.generateAsync({type:'blob',compression:'DEFLATE'}),exportName('전체사례_'+state.tab)+'.zip','application/zip');}
  else pdf.save(exportName('전체사례_'+state.tab)+'.pdf');
  notify(`전체 사례 ${cases.length}건의 개략도를 저장했습니다.`);
 }catch(e){notify(`사례 저장 실패: ${e.message}`);}finally{root.innerHTML='';unlock();}
}
init();

function simpleTable(columns,rows){return `<div class="table-scroll"><table><thead><tr>${columns.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${columns.length}">선택 범위의 자료가 없습니다.</td></tr>`}</tbody></table></div>`;}
function support(tab){
 if(tab==='contribution')return contributionSupport();
 const rows=rowsFor(tab),ads=selectedADS(),figs=allFigures(),figure=id=>figs.find(f=>f.id===id);
 const tableFigure=id=>{const f=figure(id);return f?`<h4>${esc(f.title)}</h4>${simpleTable(f.columns,f.rows.map(r=>r.map(esc)))}<p class="data-help">${esc(f.note)}</p>`:'';};
 if(tab==='overview'){
  const e=environmentSummary(rows),p=placeSummary(rows),f=figure('collision-form'),structured=collisionBasis(state.filter)==='structured';
  return `${structured?structuredSupport(rows):scenarioSupport(rows)+`<section class="support-panel"><h3>사고 형태 · 기존 원문 대조 기준</h3><p>${esc(f.note)}</p><div class="detail-chart">${bars(f.items,f.denominator)}</div><p class="data-help">8가지 대표 상황은 경위·양쪽 움직임·접촉부위의 대조 결과입니다. 후미추돌·측면충돌·측면 스침은 별도의 충돌 형태이며, 접촉부위만으로 단정하지 않습니다. 보수적인 규칙에 따른 분류이며 개별 원문으로 검토할 수 있습니다. 기존 충돌 형태 검토가 없는 보고는 미검토로 구분합니다.</p><button data-action="collision-csv">충돌 형태와 근거 CSV</button></section>`}
  ${severePanel(rows)}
  <section class="support-panel"><h3>발생환경 항목 확인 · 미상과 양식 차이 구분</h3><h4>사고 발생 장소 · Roadway Type</h4><p>장소 유형 기재 ${num(p.known)}건 · 미상 신고 ${p.unknown}건 · 미기재 ${p.blank}건 · 양식에 항목 없음 ${p.absent}건. 주소·좌표 비공개 여부와 장소 유형은 구분합니다.</p>${simpleTable(['원자료 값','장소 유형','건수','전체 대비'],p.counts.map(x=>[esc(x.key),esc(x.label),num(x.count),pct(x.count,rows.length)+'%']))}${tableFigure('place-by-year')}${tableFigure('environment-coverage')}${simpleTable(['항목',...Object.values(COVERAGE)],Object.entries(e.coverage).map(([key,x])=>[esc(({place:'도로 유형',weather:'기상',road:'도로조건',lighting:'조명',surface:'기존 노면 항목'})[key]),...x.map(v=>num(v.count))]))}<p class="data-help">새 양식의 도로조건·기상 체크값도 집계합니다. ‘특이조건 없음’을 ‘건조 노면’으로 바꾸지 않습니다. 구·신 양식에서 젖은 노면이 명시된 보고는 ${e.wet.length}건입니다.</p><div class="definition-grid"><article><h4>기상 · 복수 응답</h4>${simpleTable(['기상','건수','전체 대비'],e.weather.filter(x=>x.count).map(x=>[esc(x.label),num(x.count),pct(x.count,rows.length)+'%']))}</article><article><h4>도로조건 · 복수 응답</h4>${simpleTable(['조건','건수','전체 대비'],e.road.filter(x=>x.count).map(x=>[esc(x.label),num(x.count),pct(x.count,rows.length)+'%']))}</article></div><p class="data-help">복수 체크로 합계가 전체 사고 건수를 넘을 수 있습니다. 이전 도로조건 단일 선택에는 젖은 노면이 별도 변수로 있어, 신·구 젖음 통합 건수와 이 표의 체크 건수는 다릅니다.</p><div class="panel-actions"><button data-action="environment-csv">발생환경 변수와 기재 여부 CSV</button>${link(ENV_SOURCES.current,'최신 양식 변수 정의 ↗')}${link(ENV_SOURCES.archive,'이전 양식 변수 정의 ↗')}</div></section>${supportBase(tab)}`;
 }
 if(tab==='cases')return `${caseGalleryMarkup(figs.filter(f=>f.tab==='cases'),state.pkg.sceneOverrides)}${severePanel(rows)}<section class="support-panel"><h3>사건별 접촉 순서 · 피해 당사자 · 확인 자료</h3><p>신고된 상대와 실제 피해자를 구분합니다. 원문이 피해자와 중상·사망 수준을 연결하지 않으면 귀속을 확정하지 않습니다.</p>${rows.filter(isHigh).map(r=>`<details class="evidence-case"><summary>${esc(r.id)} · ${esc(r.company)} · ${esc(COUNTERPART[r.counterpart]||r.counterpart)} · ${esc(SEVERITY[r.severity])}</summary>${caseDetail(r)}<button class="text-button" data-record="${esc(r.id)}">전체 원문·변수 확인</button></details>`).join('')||'<p>선택 범위에 해당 사고가 없습니다.</p>'}</section>${supportBase(tab)}`;
 if(tab==='status'){
  const c=controlSummary(ads);
  const groups=operatingStateSummary(selectedADS()).groups;
  return `<section class="support-panel"><h3>제어 방식별 사고 심각도 · 건수와 구성비</h3><p>ADS 운행은 사고 시점 명시, 운행 경위 판단과 신고값 기준 추정을 합산했습니다. 원격 제어는 원격 운전과 기어 조작을 포함하며, 원격 지원이나 운영자 유형만으로 분류하지 않습니다.</p>${simpleTable(['제어 방식','전체',...Object.values(SEVERITY),'중상·사망 비율'],groups.map(g=>[esc(g.label),num(g.total),...g.items.map(x=>`${num(x.count)}건 (${g.total?pct(x.count,g.total)+'%':'—'})`),g.total?pct(g.high,g.total)+'%':'—']))}<p class="data-help">현재 분석 기준·기간·회사에 맞춰 집계합니다. 수동전환·원격 제어를 함께 비교하려면 상단에서 ‘검토·승인 완료’을 선택하세요. 아래 개별 그림의 ‘제어 방식별 사고 심각도’에서 CSV·PPTX·PNG로 저장할 수 있습니다.</p></section><section class="support-panel"><h3>차내 수동전환과 원격 제어를 구분</h3><div class="detail-chart">${bars(c.counts,c.base.length)}</div><p class="data-help">원격 직접 제어 ${c.remote.length}건 = 원격 운전 ${c.remoteDriving}건 + 기어 조작만 확인 ${c.remoteGear}건. 원격 운영자가 있거나 지원을 받는 것만으로 원격 운전으로 분류하지 않습니다.</p><h4>차내 수동전환의 명시된 계기 · 분모 ${c.manual.length}건</h4>${simpleTable(['명시된 사유','건수','차내 전환 내 비율'],c.reasons.map(x=>[esc(x.label),num(x.count),pct(x.count,c.manual.length)+'%']))}<p class="data-help">복수 사유 가능. 인접 문장에 위험요인이 나온다는 이유만으로 전환 이유를 추정하지 않습니다. ADS 문제에 대한 보고는 신고자의 서술이며 결함·법적 과실을 확정한 결과가 아닙니다.</p><details><summary>전체 ${c.base.length}건의 세부 판정과 원문 근거</summary>${simpleTable(['보고번호','구분','명시된 계기','원문 근거'],c.details.map(({r,c})=>[`<button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button>`,esc(c?CONTROL[c.controlCategory]:'세부 검토 필요'),esc(c?.reasonCategories.map(k=>REASONS[k]).join(' · ')||'해당 없음'),`<div class="evidence-excerpt">${esc(c?.controlEvidence.join('\n')||'')}</div>`]))}</details><button data-action="control-csv">수동·원격 판정 근거 CSV</button></section>${supportBase(tab)}`;
 }
 if(tab==='vru')return `${vruPanel(rows,esc)}<section class="support-panel">${tableFigure('vru-high-severity')}${tableFigure('vru-night-severity')}</section>${supportBase(tab)}`;
 return supportBase(tab);
}
function severePanel(rows){const h=severeSummary(rows);return `<section class="support-panel"><h3>중상·사망 사고는 누구와 충돌했나</h3><p>중상 ${h.serious}건 · 사망 ${h.fatal}건 · 전체 ${num(rows.length)}건 중 ${pct(h.rows.length,rows.length)}%. 최고 피해수준이 Serious·Fatality인 보고만 포함합니다.</p>${simpleTable(['신고된 사고 상대','중상','사망','합계','중상·사망 내 비율'],h.types.map(x=>[esc(x.label),num(x.serious),num(x.fatal),num(x.count),pct(x.count,h.rows.length)+'%']))}<p class="data-help">Crash With는 신고된 충돌 상대입니다. 사고 전체의 최고 피해수준이 그 상대의 부상이라는 뜻은 아닙니다. ‘중상·사망 사례’ 페이지에서 첫 충돌과 후속 접촉, 피해 당사자를 확인할 수 있습니다.</p><button data-action="severe-csv">중상·사망 상대·피해자 CSV</button></section>`;}
function caseDetail(r){
 const c=caseEvidence(r);if(r.autoReview&&caseAnalysis(r))return `${sceneDetail(r)}${caseAnalysisMarkup(r)}<p class="data-help">피해 당사자는 위 보고된 사실과 원문에서 확인합니다. Crash With와 최고 피해수준만으로 피해자를 지정하지 않습니다.</p>`;if(!c)return '<p>추가 사례 검토 기록이 없습니다.</p>';
 return `<div class="case-evidence">${sceneDetail(r)}<h4>신고된 상대 · ADS 직접 접촉 상대</h4><p>${esc(COUNTERPART[r.counterpart]||r.counterpart)} · ${esc(c.directAdsCounterpart?.label||'원문 확인 필요')}</p><ol>${(c.collisionSequence||[]).map(x=>`<li><b>${esc(x.stage)}</b> ${esc(x.description)}<details><summary>원문 근거</summary><blockquote>${esc((x.evidence||[]).join('\n'))}</blockquote></details></li>`).join('')}</ol><h4>피해 당사자</h4><ul>${(c.injuredParties||[]).map(x=>`<li>${esc(x.party)}: ${esc(x.outcome)} <small>(${esc(({fatal_explicit:'사망 명시',fatal_explicit_with_unoccupied_ADS_context:'사망 명시 · ADS 무탑승 문맥',injury_explicit:'부상 명시',minor_explicit:'경상 명시',moderate_explicit:'중등도 부상 명시',serious_explicit:'중상 명시',treatment_or_transport_only:'치료·이송만 확인',unknown:'확인 부족',unknown_grade:'부상 등급 미확인'})[x.certainty]||'원문 확인 필요')})</small></li>`).join('')||'<li>피해 당사자가 명시되지 않음</li>'}</ul><p><b>최고 피해수준 귀속:</b> ${esc(c.highestSeverityAttribution?.party||'특정 당사자에게 확정하지 않음')} · ${esc(c.highestSeverityAttribution?.note||'')}</p><h4>원자료에서 제공 가능하다고 신고한 자료</h4><p>${esc((c.availableReported||[]).join(' · ')||'명시된 자료 없음')}</p><p class="data-help">자료 존재 여부에 관한 신고입니다. 실제 파일을 확보·검증했다는 뜻은 아니며, 공란도 자료가 없다는 확정이 아닙니다.</p><h4>사례별 추가 확인 권장 자료</h4>${simpleTable(['자료','확인 목적'],(c.recommendedMaterials||[]).map(x=>[esc(x.material),esc(x.purpose)]))}<p class="data-help">${esc((c.notes||[]).join(' '))}</p></div>`;
}
function recordEvidence(r){const c=controlEvidence(r),f=collisionEvidence(r);return `${structuredRecordMarkup(r)}${caseAnalysis(r)?`<h3>${r.autoReview&&!contributionEvidence(r)?'사례별 사고 상황 검토':'자율차 과실 가능 사례 검토'}</h3>${sceneDetail(r)}${caseAnalysisMarkup(r)}`:''}${scenarioEvidenceMarkup(r)}${c?`<h3>수동·원격 세부 판정</h3><p>${esc(CONTROL[c.controlCategory])} · ${esc(c.controlDetail)}</p><blockquote class="narrative">${esc(c.controlEvidence.join('\n'))}</blockquote><p>${esc(c.reasonCategories.map(k=>REASONS[k]).join(' · '))}</p><p>${esc(c.uncertaintyNote)}</p>`:''}${f?`<h3>충돌 형태 판정과 근거</h3><p>${esc(FORMS[f.form])}</p><blockquote class="narrative">${esc(typeof f.evidence==='string'?f.evidence:JSON.stringify(f.evidence))}</blockquote>`:''}${isHigh(r)&&r.decision!=='pending'?caseDetail(r):''}<details><summary>발생환경 변수와 실제 열 존재 여부</summary>${simpleTable(['변수','원값','기재 상태'],environmentEvidence(r).map(x=>[esc(x.field),esc(x.value),x.inSchema?(x.value?'기재':'열은 있으나 미기재'):'해당 양식에 열 없음']))}</details>`;}
function contributionSelector(){const s=contributionSummary(selectedADS(),state.filter);return `<section class="support-panel candidate-selector"><label>과실 가능 사례 검토 범위 <select id="contribution-scope" aria-label="과실 가능 사례 검토 범위">${Object.entries(CONTRIBUTION_SCOPES).map(([k,v])=>`<option value="${k}" ${s.scope===k?'selected':''}>${v} · ${k==='all'?s.details.length:k==='priority'?s.priority.length:s.broad.length}건</option>`).join('')}</select></label><p>선택한 후보의 유형·피해수준·사고 상대·사례와 내보내기가 함께 바뀝니다. 우선검토 0건이어도 확장 후보를 선택할 수 있습니다.</p></section>`;}
function contributionReport(rows){
 const s=contributionSummary(rows,state.filter),i=contributionInsights(rows,state.filter),n=s.n;
 const body=`<div class="report-columns"><div class="report-main">${section('01',s.label+' · 상황 유형',`${n}건`)}${bars(compactContributionItems(s.types),n,{compact:true})}<div class="notice-strip">${esc(s.label)} ${n}건 · 전체 후보 ${s.details.length}건 (우선 ${s.priority.length} / 확장 ${s.broad.length})</div><div class="split-bottom"><section>${section('02','최고 피해수준')}${bars(s.severity,n,{compact:true})}</section><section>${section('03','신고된 사고 상대')}${bars(compactContributionItems(s.counterparts,4),n,{compact:true})}</section></div></div>${insights(i.title,i.items,i.note)}</div>`;
 return slide('자율차 과실 가능 사례 검토','선택 후보의 사고 상황 · 피해수준 · 차량·외부환경·운영의 예방 검토',`${esc(s.label)} · N=${n}`,body,'06');
}
function contributionSupport(){
 const s=contributionSummary(selectedADS(),state.filter),ready=s.selected.filter(x=>caseAnalysis(x.r)).length;
 return `<section class="support-panel"><h3>${esc(s.label)} · 사고 상황에서 확인 자료와 개선안까지</h3><p>선택 후보 ${s.n}건 중 사례별 검토 초안 ${ready}건. 각 카드의 ‘사례별 상세 분석’을 열면 보고 사실, 차량·환경의 문제 가능성, 필요한 자료, 개선 방향을 확인할 수 있습니다.</p><p>‘과실 가능’은 검토 대상이라는 뜻입니다. 우선검토는 문제가 원문에 명시된 사례, 확장 후보는 기동·접촉 경위를 추가 확인할 사례이며, 법적 과실이나 확정 원인으로 집계하지 않습니다.</p><div class="panel-actions"><button data-action="contribution-csv">사례별 상세 분석 CSV</button><button data-action="case-analysis-json">사례 분석 입력·초안 JSON</button><a href="./case-analysis-audit.json" download="사례검토_검산기록.json">사례 검토·검산 기록 JSON</a></div><details><summary>지속 업데이트 방식</summary><p>집계·검산은 계산 코드가 수행합니다. 현재 사례 해석은 원문을 읽고 작성한 검토 초안이며 자동 LLM 서버는 연결하지 않았습니다. 원문·변수가 바뀐 사례는 이전 해석을 숨기고 재검토 대상으로 표시합니다. 향후 서버가 같은 형식의 초안을 만들면 출처 검증과 검토를 거쳐 반영할 수 있습니다.</p></details></section>${caseGalleryMarkup(allFigures().filter(f=>f.tab==='contribution'),state.pkg.sceneOverrides)}`;
}
function sceneDetail(r){const o=state.pkg.sceneOverrides?.[r.id]||{},l=locationInfo(r,o);return `<h4>발생 위치와 사고 개략도</h4><p>${esc(l.city+' '+l.state)} · ${esc(l.level)}${l.address?'<br>'+esc(l.address):''}</p><div class="scene-preview">${sceneSVG(r,o)}</div><p class="data-help">도로 모양·차량 간격·방향은 보고 경위를 설명하는 재구성입니다. 실제 위치 확인과 별개이며, 지도·영상의 실측 복원이 아닙니다.</p><div class="panel-actions">${l.exact?link(`https://www.openstreetmap.org/?mlat=${encodeURIComponent(l.latitude)}&mlon=${encodeURIComponent(l.longitude)}#map=19/${encodeURIComponent(l.latitude)}/${encodeURIComponent(l.longitude)}`,'확인 위치 지도 ↗'):link('https://www.openstreetmap.org/search?query='+encodeURIComponent(l.city+' '+l.state),'도시 지도 검색 · 사고 지점 아님 ↗')}<button data-scene="${esc(r.id)}">위치·개략도 편집</button><button data-scene-svg="${esc(r.id)}">개략도 SVG 저장</button></div>`;}
function editScene(id){const r=state.model.records.find(x=>x.id===id);if(!r)return;const o=state.pkg.sceneOverrides?.[id]||{},s=sceneFor(r,o),l=locationInfo(r,o),d=$('#record-dialog');d.innerHTML=`<header class="dialog-header"><h2>위치·개략도 편집 · ${esc(id)}</h2><button data-close>닫기 ×</button></header><div class="dialog-content"><p>SGO 위치: ${esc(l.city+' '+l.state)} · ${esc(l.level)}. 실제 지점은 확인 출처 URL과 함께 저장합니다. 좌표를 찾지 못한 경우 빈칸으로 둡니다.</p><form id="scene-editor"><div class="definition-grid"><label>도로 배치<select name="layout">${[...(caseAnalysis(r)?[['reconstruction','원문 기반 상황도']]:[]),['contact','신고 접촉부위'],['street','일반도로'],['intersection','교차로'],['parking','주차장·출입구'],...(s.sequence?[['sequence','사고 단계별 개략도']]:[])].map(([k,v])=>`<option value="${k}" ${s.layout===k?'selected':''}>${v}</option>`).join('')}</select></label><label>확인 위도<input name="latitude" value="${esc(o.latitude||'')}" placeholder="확인된 좌표만 입력"></label><label>확인 경도<input name="longitude" value="${esc(o.longitude||'')}"></label><label>위치 확인 출처 URL<input name="locationSource" type="url" value="${esc(o.locationSource||'')}" placeholder="https://..."></label></div><label>상황 설명<input name="context" maxlength="85" value="${esc(s.context)}"></label><div class="definition-grid">${[['ads','ADS 차량'],['cp','사고 상대']].map(([k,label])=>`<fieldset><legend>${label} · 그림 좌표</legend>${['X','Y','각도'].map((axis,j)=>`<label>${axis}<input name="${k}${j}" type="number" value="${s[k][j]}"></label>`).join('')}</fieldset>`).join('')}</div><p class="data-help">원문 기반 상황도는 검토된 사건 순서를 사용하며 아래 그림 좌표를 적용하지 않습니다. 좌표를 직접 조정하려면 일반도로·주차장 등 수동 배치로 바꿉니다. 화살표·접촉점을 직접 조정하려면 SVG를 내려받아 편집할 수 있습니다.</p><button type="submit" class="primary">편집 내용 저장</button></form></div>`;d.querySelector('[data-close]').onclick=()=>d.close();d.querySelector('form').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));if(f.latitude||f.longitude){if(!f.latitude.trim()||!f.longitude.trim()||!/^https:\/\//.test(f.locationSource)||!Number.isFinite(+f.latitude)||!Number.isFinite(+f.longitude)||Math.abs(+f.latitude)>90||Math.abs(+f.longitude)>180)return notify('유효한 위·경도와 https 출처 URL을 함께 입력해 주세요.');}const next={layout:f.layout,context:f.context,latitude:f.latitude,longitude:f.longitude,locationSource:f.locationSource,ads:[+f.ads0,+f.ads1,+f.ads2],cp:[+f.cp0,+f.cp1,+f.cp2],narrativeVersion:r.narrativeVersion,sourceFingerprint:sourceFingerprint(r)};state.pkg.sceneOverrides={...state.pkg.sceneOverrides,[id]:next};try{localStorage.setItem('ads-scene-overrides-v1',JSON.stringify(state.pkg.sceneOverrides));}catch{}d.close();render();notify('위치·개략도 편집을 저장했습니다. 데이터 패키지 저장에도 포함됩니다.');};d.showModal();}

function auditPage(){return `${scenarioAuditPanel()}<section class="support-panel"><h3>추가 원문 검토 · 재현 가능한 표본 기록</h3><p>2026.12.22 신고값과 경위를 재검토한 ${num(state.model.ads.filter(r=>r.engagement).length)}건 중 수동·원격 제어 등은 ${num(state.model.ads.filter(r=>r.engagement&&r.decision==='non_ads').length)}건입니다. 아래 표본은 이전 검토 이력입니다. 충돌 형태는 모호·부정·복합 표현 166건을 별도 검토하고, 두 차례의 층화 난수 표본 96회(고유 82건)를 대조했습니다.</p><p>명시적인 근거가 있어도 보수적인 규칙에서 빠졌던 9건은 개별 검토로 보완했습니다. 표본은 품질 확인용이며 분류 정확도의 통계적 추정값은 아닙니다.</p><button data-action="review-audit">검토·층화 표본 결과 JSON</button></section>${auditPageBase()}`;}

function scenarioEvidenceMarkup(r){if(!CAR.has(r.counterpart))return '';const c=scenarioEvidence(r);return `<section class="scenario-evidence"><h3>자동차 대표 상황 · 경위와 접촉부위 대조</h3><p><b>${esc(scenarioLabel(r))}</b> · ${esc(SCENARIO_REVIEW_STATUS[c?.status||'unreviewed'])}</p>${simpleTable(['확인 항목','보고 차량 (SV)','상대 (CP)'],[['사고 전 행동',esc(value(r.raw,'SV Pre-Crash Movement')),esc(value(r.raw,'CP Pre-Crash Movement'))],['신고 접촉부위',esc(contactAreas(r,'SV').join(' · ')||'미기재'),esc(contactAreas(r,'CP').join(' · ')||'미기재')]])}<p>${esc(c?.reasonKo||'신규·변경 자료는 대조 검토 후 분류합니다.')}</p>${c?`<blockquote class="narrative">${esc(c.evidence.join('\n'))}</blockquote><p class="data-help">경위 v${esc(c.narrativeVersion)} · 최신 변수 v${esc(c.version)}. 전체 경위 대조 결과이며 법적 과실 판정은 아닙니다.</p>`:''}</section>`;}
function scenarioStratifiedSample(rows,seed=20261125){const cars=rows.filter(r=>CAR.has(r.counterpart));return [...Object.keys(SCENARIOS),'C','I','U'].flatMap((key,i)=>sample(cars.filter(r=>scenarioKey(r)===key),3,(seed+i*7919)>>>0));}
function scenarioSupport(rows){const a=aggregate(rows),unresolved=a.scenarios.filter(x=>['C','I','U'].includes(x.key));return `<section class="support-panel"><h3>자동차 상대 8가지 대표 상황 · 대조 확인 사례</h3><p>검토한 경위와 양쪽 움직임·접촉부위를 대조한 결과입니다. 대기 보고는 미검토로 구분합니다. 아래 그림은 유형을 설명하는 예시이며 개별 사고의 실측 재현이 아닙니다. 분모: 선택 자동차 상대 ${a.cars.length}건.</p><div class="scenario-grid">${Object.keys(SCENARIOS).filter(k=>k!=='R').map(k=>{const c=a.scenarios.find(x=>x.key===k);return `<article><h4>${k} ${esc(SCENARIOS[k])}</h4>${scenarioDiagramSVG(k)}<strong>${num(c.count)}건 (${pct(c.count,a.cars.length)}%)</strong></article>`;}).join('')}</div><div class="notice-strip">${unresolved.map(x=>esc(x.label)+' '+num(x.count)+'건').join(' · ')} · 그 외 대조 확인 ${a.scenarios.find(x=>x.key==='R').count}건</div><p>상충·근거 부족은 유형에 억지로 포함하지 않습니다. 신규·수정 보고는 근거 버전이 일치해야 분류가 유지됩니다.</p><button data-action="scenario-csv">자동차 전체 대조 결과 CSV</button></section>`;}
function scenarioAuditPanel(){const cars=selected().filter(r=>CAR.has(r.counterpart)),sampled=scenarioStratifiedSample(selected(),state.seed);return `<section class="support-panel"><h3>자동차 대표 상황 · 전수 대조와 층화 표본</h3><p>검토 스냅샷 ${esc(scenarioReviewMeta.date)} · 전체 대조 기록 ${num(scenarioReviewMeta.count)}건. 현재 선택 자동차 상대 ${num(cars.length)}건 중 근거가 연결된 ${cars.filter(r=>scenarioEvidence(r)).length}건. 모든 경위를 읽은 AI 보조 검토이며, 인용·버전 검증은 의미 판단의 무오류를 보장하지 않습니다.</p><p>추가 검토: ${scenarioAuditLog.draws}회 추출, 고유 ${scenarioAuditLog.uniqueReports}건을 다시 읽어 대조했고, 판단 차이가 있었던 1건은 원문의 시간 순서를 확인해 보완했습니다. 이 검토 이력과 아래의 재추출 표본은 구분합니다.</p><button data-action="scenario-audit">완료한 무작위 표본·보완 이력 JSON</button><p>유형·미확정 상태별 최대 3건을 시드 ${state.seed}로 추출했습니다. 아래에서 전체 원문과 양쪽 접촉부위를 직접 확인할 수 있습니다.</p><div class="panel-actions"><button data-action="scenario-sample">층화 표본·분류 근거 CSV</button><button data-action="scenario-csv">전체 자동차 대조 결과 CSV</button></div>${sampled.map(r=>`<details class="evidence-case"><summary>${esc(r.id)} · ${esc(scenarioLabel(r))}</summary>${scenarioEvidenceMarkup(r)}<blockquote class="narrative">${esc(r.narrative)}</blockquote><button data-record="${esc(r.id)}">모든 변수 확인</button></details>`).join('')}</section>`;}

async function rebuildApproved(){const a=await applyApprovals(state.pkg,state.sources,state.approvals);state.model=a.model;state.effectivePkg=a.pkg;state.approvalActive=a.active;state.approvalStale=a.stale;}
async function saveApprovals(history){const a=await applyApprovals(state.pkg,state.sources,history);localStorage.setItem(APPROVAL_KEY,JSON.stringify(history));state.approvals=history;state.model=a.model;state.effectivePkg=a.pkg;state.approvalActive=a.active;state.approvalStale=a.stale;}
function approvalForm(r){
 const approved=state.approvalActive.find(a=>a.id===r.id);
 if(approved)return `<section class="support-panel"><h3>사용자 승인 적용 중</h3><p>${esc(approved.reviewer)} · ${esc(approved.approvedAt)}<br>${esc(approved.reason)}</p><button data-revoke="${esc(r.id)}">승인 취소</button></section>`;
 if(r.decision==='approved')return '<p class="data-help">2026.12.21 일괄 승인 · 신고값이나 연결 관계가 변경되면 이 승인은 자동으로 해제됩니다.</p>';
 if(r.decision!=='pending')return '';
 if(r.reviewLinked||r.members.length!==1||/신규 보고 발견/.test(r.reason))return '<p>연결 보고의 중복 관계 검토가 필요하여 개별 승인을 제한합니다.</p>';
 const old=r.previousNarrativeVersion&&state.model.versions.get(`${r.id}|${r.previousNarrativeVersion}`),changes=old?Object.keys(r.raw).filter(k=>old[k]!==r.raw[k]):[];
 return `<section class="support-panel"><h3>심층 검토 결과 승인</h3><p>기본 통계에는 이미 반영되어 있습니다. 심층 검토 결과는 이 브라우저에 저장합니다. 공개 사이트 전체의 데이터는 바뀌지 않습니다.</p>${old?`<details><summary>기존 검수 버전과 변경 항목 (${changes.length})</summary>${simpleTable(['변수','이전','최신'],changes.map(k=>[esc(k),esc(old[k]),esc(r.raw[k])]))}</details>`:'<p>이전 검수 버전이 없는 신규 보고입니다.</p>'}<form id="approval-form"><label>승인자<input name="reviewer" required maxlength="80"></label><label>포함 방식<select name="decision"><option value="insufficient">보고된 ADS 분석 대상에 포함 · 사고 당시 운행상태 미확정</option><option value="include">사고 당시 ADS 운행을 원문으로 확인하고 포함</option></select></label><label>검토 의견<textarea name="reason" required maxlength="2000" rows="3"></textarea></label><label>ADS 운행 확인 근거 · 최신 영문 경위에서 그대로 복사<textarea name="quote" maxlength="5000" rows="3"></textarea></label><label><input type="checkbox" name="checked" required> 최신 경위와 변수를 확인했으며, 포함 승인이 사고 유형·과실 확정을 의미하지 않음을 확인했습니다.</label><p><button class="primary" type="submit">승인하고 분석에 반영</button></p><p id="approval-error" role="alert"></p></form></section>`;
}
function bindApprovalForm(r,d){const form=d.querySelector('#approval-form');if(!form)return;form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button');button.disabled=true;try{const f=Object.fromEntries(new FormData(form));const a=await createApproval(state.pkg,state.sources,r.id,{...f,checked:f.checked==='on'});await saveApprovals([...state.approvals,a]);d.close();render();notify('사용자 승인을 반영했습니다. 현재 분석 기준에 따라 집계·PPTX에 적용됩니다.');}catch(err){form.querySelector('#approval-error').textContent=err.message;}finally{button.disabled=false;}};}
function showApprovalHistory(){const d=$('#record-dialog');d.innerHTML=`<header class="dialog-header"><h2>사용자 승인 이력</h2><button data-close>닫기 ×</button></header><div class="dialog-content"><p>공개 리포트의 일괄 승인 ${num(state.model.batchApproved.length)}건은 원문 조회에서 별도로 확인할 수 있습니다. 아래는 이 브라우저의 개별 승인입니다. 개별 승인 이력 JSON과 데이터 패키지를 내려받아 보관할 수 있습니다. 원문·버전이 바뀌면 승인은 자동으로 적용되지 않습니다. 로그인 기반의 신원 인증은 제공하지 않습니다.</p><button data-action="approval-export">승인 이력 JSON 저장</button>${simpleTable(['보고번호','승인자','판정 / 취소','시각'],state.approvals.map(a=>[esc(a.id),esc(a.reviewer||''),esc(a.revoked?'취소':STATUS[a.decision]),esc(a.revokedAt||a.approvedAt)]))}<h3>현재 적용된 승인</h3>${state.approvalActive.map(a=>`<p>${esc(a.id)} · ${esc(a.reviewer)} <button data-revoke="${esc(a.id)}">승인 취소</button></p>`).join('')||'<p>없음</p>'}</div>`;d.querySelector('[data-close]').onclick=()=>d.close();d.showModal();}

function structuredRecordMarkup(r){
 const c=structuredCollision(r);if(!c)return '';
 const old=previousCensus(r);
 return `<h3>보고항목 기준 · 접촉부위와 움직임</h3><p><b>${esc(c.label)}</b> · ${esc(c.motionLabel)}</p>${simpleTable(['구분','접촉부위 원값','사고 전 움직임 원값'],[['ADS',esc(c.sv.areas.join(' / ')||'미기재'),esc(c.svMovement.raw||'미기재')],['상대차',esc(c.cp.areas.join(' / ')||'미기재'),esc(c.cpMovement.raw||'미기재')]])}<p class="data-help">${c.complete?'단일 접촉 조합과 양측 움직임이 모두 기재되어 있습니다.':c.single?'접촉 조합은 분류 가능하지만 한쪽 이상 움직임은 기타·불명입니다.':'접촉부위를 단일 전·측·후면 조합으로 줄이지 않고 별도 보존합니다.'} ${old&&old.status!=='confirmed'?'이전 원문 대조에서는 보류된 보고입니다. 그 이력은 유지하며 보고항목 기준으로 따로 분류합니다.':''}<br>${esc(STRUCTURED_NOTE)}</p>`;
}
function structuredSupport(rows){
 const s=structuredSummary(rows),comp=censusComparison(rows),examples=sample(s.details,12,20261207);
 const currentFigure=allFigures().find(f=>f.id==='collision-movements'),situationFigure=allFigures().find(f=>f.id==='collision-form');
 return `<section class="support-panel structured-collision"><h3>자동차 접촉부위·움직임 분류</h3><p>${esc(STRUCTURED_NOTE)}</p><div class="notice-strip">자동차 상대 ${num(s.total)}건 → 단일 접촉 조합 ${num(s.single)}건 · 이 중 양측 움직임도 구체적 ${num(s.complete)}건</div><h4>양측 움직임으로 구분한 사고 유형</h4><div class="detail-chart"><p>${esc(situationGroupingNote(s,state.filter))}</p><p>위 전체 목록에서 유형을 선택하고, 개별 그림의 이전·다음으로 전체 차트를 확인하세요.</p></div><h4>접촉부위 구성 · 움직임과 별도 집계</h4><div class="detail-chart">${bars([...s.pairs,...s.counts.filter(x=>!s.pairs.some(p=>p.key===x.key))].filter(x=>x.count),s.total)}</div><p class="data-help">좌·우 모서리는 해당 전면 또는 후면으로 묶되 원값을 보존합니다. 예: ADS 후면–상대 전면은 신고된 부위 조합이며, 차로변경·연쇄충돌에서도 나타날 수 있습니다. 실제 충돌 각도나 직접 후미추돌 여부를 자동 확정하지 않습니다.</p>
 ${currentFigure?`<h4>${esc(currentFigure.title)}</h4><p>전체 유형은 위 목록과 ‘전체 유형 PPTX’에서 확인할 수 있습니다.</p><p class="data-help">${esc(currentFigure.note)}</p>`:''}
 ${comp.matched.length?`<h4>앞선 전수대조 보류 사례와 비교</h4><p>2026.12.03 전수대조 501건 중 현재 선택 범위·원자료 버전과 일치하는 ${comp.matched.length}건을 비교합니다.</p>${simpleTable(['이전 대조 결과','이번 보고항목 기준','건수'],[['기존 보류','단일 접촉 조합 + 양측 움직임 구체적',comp.complete.length],['기존 보류','접촉 조합만 분류 가능 · 움직임 기타·불명 포함',comp.additional.length-comp.complete.length],['기존 보류','복수 부위·상하부·부위 불명 등으로 분리',comp.remaining.length],['기존 보류 합계','위 세 항목 합계',comp.held.length]])}<p class="data-help">기존 보류 ${comp.held.length}건 중 ${comp.additional.length}건이 접촉 조합으로 추가 분류됩니다. 기존 대조 판정을 수정한 것이 아니라 분류 기준을 바꾼 결과입니다. 기존 확인 건수와 이번 건수를 더하지 않습니다.</p>`:''}
 <div class="panel-actions"><button data-action="collision-csv">충돌 형태와 근거 CSV</button><a href="automation/reviews/2026-12-07-structured-collision/README.md" target="_blank" rel="noopener noreferrer">전체 검산·분류 기준</a><a href="collision-review-20261203.html" target="_blank" rel="noopener noreferrer">이전 원문 대조 이력</a></div>
 <details><summary>보고별 원값 표본 ${examples.length}건 · 고정 난수 20261207</summary>${simpleTable(['보고번호','세부 사고 유형 (접촉부위)','ADS 움직임','상대차 움직임','양측 부위 원값'],examples.map(({r,c})=>[`<button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button>`,esc(c.label),esc(c.svMovement.raw||'미기재'),esc(c.cpMovement.raw||'미기재'),esc(`ADS: ${c.sv.areas.join('/')} / 상대: ${c.cp.areas.join('/')}`)]))}<p class="data-help">선택 범위에서 추출한 확인용 표본입니다. 전체 보고별 분류와 원값은 CSV로 내려받을 수 있습니다.</p></details>
 <details><summary>기존 8가지 대표 상황 · 원문 대조 기준 비교</summary>${scenarioSupport(rows)}</details></section>`;
}


function overviewPagination(){
 const p=overviewSituationPage(structuredSummary(selected()),state.filter);
 return `<div class="report-pagination"><b>요약 화면의 사고 유형 · 8개씩</b><span>${p.page+1}/${p.pageCount}쪽 · 전체 ${p.total}개 표시 항목</span><button data-action="overview-prev" ${p.page===0?'disabled':''}>이전 유형</button><button data-action="overview-next" ${p.page===p.pageCount-1?'disabled':''}>다음 유형</button><small>요약 페이지 저장은 현재 쪽 / 전체 유형은 아래 전체 유형 PPTX</small></div>`;
}
function figurePagination(f){
 const pages=paginateCollisionFigure(f),index=Math.min(state.figurePage,pages.length-1);if(pages.length===1)return '';
 return `<div class="report-pagination"><b>그림 ${index+1}/${pages.length}쪽</b><button data-action="figure-prev" ${index===0?'disabled':''}>이전 그림</button><button data-action="figure-next" ${index===pages.length-1?'disabled':''}>다음 그림</button><small>PNG는 현재 쪽 · 그림 PPTX와 CSV는 전체 항목</small></div>`;
}
function refreshFigure(){const f=chosenFigure();$('#figure-preview').innerHTML=figureMarkup(f);$('#figure-pagination').innerHTML=figurePagination(f);fitFigure();}
function showSituationRecords(key){
 const x=structuredSummary(selected()).situations.find(x=>x.key===key);if(!x)return;
 const d=$('#record-dialog'),ids=new Set(x.ids),rows=selected().filter(r=>ids.has(r.id));
 d.innerHTML=`<header class="dialog-header"><h2>${esc(x.title)} · ${x.count}건</h2><button data-close>닫기 ×</button></header><div class="dialog-content"><p>${esc(x.contactLabel)} · ${esc(x.quality)}</p><p>보고자료: ${esc(reportSituationType(x,state.filter).label)}</p>${simpleTable(['보고번호','발생월','보고 회사','ADS 움직임 원값','상대 움직임 원값'],rows.map(r=>[`<button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button>`,esc(r.month),esc(r.company),esc(value(r.raw,'SV Pre-Crash Movement')),esc(value(r.raw,'CP Pre-Crash Movement'))]))}</div>`;
 d.querySelector('[data-close]').onclick=()=>d.close();d.showModal();
}
function applyHeatmapSelection(selection,open=true){
 Object.assign(state.filter,heatmapSelection(selection));state.figurePage=0;state.heatmapOpen=open;
 let saved=false;try{saved=saveHeatmapSelection(localStorage,state.filter);}catch{}
 const y=window.scrollY;render();window.scrollTo(0,y);
 notify(saved?'히트맵 표시 선택과 비율 기준을 저장했습니다. 히트맵 CSV·PPTX에도 반영됩니다.':'현재 히트맵에는 반영했으나 브라우저 저장에 실패했습니다.');
}
function showMovementCell(key){
 const selectedRows=selected(),h=movementHeatmap(structuredSummary(selectedRows),state.filter),cell=h.cells.find(c=>c.key===key);if(!cell?.count)return;
 const ids=new Set(cell.ids),rows=selectedRows.filter(r=>ids.has(r.id)),s=structuredSummary(rows),d=$('#record-dialog');
 d.innerHTML=`<header class="dialog-header"><h2>ADS ${esc(cell.xLabel)} × 상대 ${esc(cell.yLabel)} · ${num(cell.count)}건</h2><button data-close>닫기 ×</button></header><div class="dialog-content"><p>${esc(heatmapRatio(h).label)} ${heatmapPercent(cell.count,h)} · 분모 ${num(h.denominator)}건. 전체 ${num(h.total)}건 중 표시 ${num(h.visibleTotal)}건. 이 칸에는 여러 접촉부위 조합이 포함될 수 있습니다.</p><p>${esc(REAR_END_NOTE)} 이 칸의 해당 보고: ${num(cell.rearEndCount)}건.</p><div class="panel-actions"><button type="button" data-heat-hide="${esc(cell.key)}">이 조합을 히트맵에서 제외</button><small>히트맵 표시만 바뀌며 전체 사고 건수와 다른 분석은 유지됩니다.</small></div><h3>접촉부위별 세부 유형</h3>${simpleTable(['세부 사고 유형 · 접촉부위','건수','이 칸 대비'],s.situations.map(x=>[esc(x.label),num(x.count),pct(x.count,cell.count)+'%']))}<h3>실제 보고 목록</h3>${simpleTable(['보고번호','발생월','보고 회사','세부 사고 유형 · 접촉부위','ADS 움직임 원값','상대 움직임 원값'],rows.map(r=>[`<button class="text-button" data-record="${esc(r.id)}">${esc(r.id)}</button>`,esc(r.month),esc(r.company),esc(structuredDataRow(r).사고상황표시),esc(value(r.raw,'SV Pre-Crash Movement')),esc(value(r.raw,'CP Pre-Crash Movement'))]))}</div>`;
 d.querySelector('[data-close]').onclick=()=>d.close();d.showModal();
}
