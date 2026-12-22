import {reviewKey,assignEngagement,normalizedNarrative} from './engagement-review.mjs?v=20261222.2';
import {approvedSource} from './approval-20261221.mjs?v=1';
import {DOMESTIC} from './domestic-data.mjs?v=20261222.1';
import restorations from './review-restorations.mjs?v=20261125.27';
import {scenarioClassification,SCENARIO_PENDING_LABELS} from './scenario-review.mjs?v=20261125.27';
/* Deterministic SGO aggregation. Shared by the browser and Node verification. */
export const STATUS = {include:'ADS 운행 분류',non_ads:'사고 당시 수동·원격·해제 상태',insufficient:'사고 당시 상태 확인 부족',conflict:'운행상태 자료 불일치',outside:'ADS 시스템 분석 밖',pending:'심층 검토 대기',approved:'일괄 승인 · 사고 당시 운행상태 미판정'};
export const SEVERITY = {none:'부상 보고 없음',minor:'경상 (Minor)',moderate:'중등도 (Moderate)',serious:'중상 (Serious)',fatal:'사망 (Fatality)',unknown:'불명'};
export const SCENARIOS = {'01':'정지 중 후미추돌','02':'주행·감속 중 후미추돌','03':'상대차 후진','04':'상대차 통과·추월','05':'상대차 회전','06':'상대차 진로변경·합류','07':'반대차로 진입·역주행','08':'상대차 도로 진입','R':'그 외 자동차 사고'};
export const CAR = new Set(['Passenger Car','SUV','Pickup Truck','Heavy Truck','Van','Bus','First Responder Vehicle']);
export const VRU = new Map([['Non-Motorist: Pedestrian','보행자'],['Non-Motorist: Cyclist','자전거'],['Motorcycle','이륜차'],['Non-Motorist: Scooter - Skateboard','스쿠터·스케이트보드']]);
export const COUNTERPART = {'Passenger Car':'승용차','SUV':'SUV','Pickup Truck':'픽업트럭','Heavy Truck':'대형 화물차','Van':'밴','Bus':'버스','First Responder Vehicle':'긴급차량','Other, see Narrative':'기타 상대 (경위 참고)','Other Fixed Object':'기타 고정물','Pole / Tree':'기둥·나무','Non-Motorist: Cyclist':'자전거','Motorcycle':'이륜차','Animal':'동물','Non-Motorist: Pedestrian':'보행자','Non-Motorist: Other':'기타 비자동차 이용자','Non-Motorist: Scooter - Skateboard':'스쿠터·스케이트보드','Unknown':'불명'};
export const MOVEMENT = {'Stopped':'정지','Parked':'주차','Proceeding Straight':'직진','Making Left Turn':'좌회전','Making Right Turn':'우회전','Making U-Turn':'유턴','Changing Lanes':'차로변경','Merging':'합류','Passing':'통과·추월','Backing':'후진','Entering Traffic':'도로 진입','Crossing into Opposing Lane':'반대차로 진입','Traveling Wrong Way':'역주행','Parking Maneuver':'주차 조작','Lane / Road Departure':'차로·도로 이탈','Other, see Narrative':'기타 (경위 참고)','Unknown':'불명','NM Crossing Roadway':'도로 횡단','NM Moving Alongside Roadway':'도로 옆 이동','NM Moving on Sidewalk':'보도 이동','NM in Roadway - Other':'도로 내 기타','NM Waiting to Cross Roadway':'횡단 대기'};
export const DRIVER = {'None':'운전업무 담당자 없음','In-Vehicle (Commercial / Test)':'차내 담당자','Remote (Commercial / Test)':'원격 담당자','In-Vehicle and Remote (Commercial / Test)':'차내＋원격 담당자','Consumer':'소비자 운전자','Other, see Narrative':'기타','Unknown':'불명','':'미기재'};
export const LIGHTING = {'Daylight':'주광','Dawn / Dusk':'새벽·황혼','Dark - Lighted':'어두움·조명 있음','Dark - Not Lighted':'어두움·조명 없음','Dark - Unknown Lighting':'어두움·조명 불명','Other, see Narrative':'기타 조명'};
const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
export const value = (r,k) => String(r?.[k] ?? '').trim();
export const pct = (n,d) => d ? (100*n/d).toFixed(1) : '—';
export function parseMonth(s) {
  const match = String(s||'').trim().toUpperCase().match(/^([A-Z]{3})-(\d{4})$/);
  if(match && MONTHS.includes(match[1])) return `${match[2]}-${String(MONTHS.indexOf(match[1])+1).padStart(2,'0')}`;
  const iso=String(s||'').match(/^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?$/);
  return iso && +iso[2]>=1 && +iso[2]<=12 ? `${iso[1]}-${iso[2].padStart(2,'0')}` : '';
}
export function dayNight(raw) {
  if(['Y','YES','TRUE','1'].includes(value(raw,'Incident Time - Unknown').toUpperCase())) return 'unknown';
  const m=value(raw,'Incident Time (24:00)').match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if(!m || +m[1]>23 || +m[2]>59) return 'unknown';
  const t=+m[1]*60 + +m[2]; return t>=360 && t<1080 ? 'day':'night';
}
export function severity(s) {
  s=String(s||'').trim();
  if(/^Fatality/.test(s)) return 'fatal';
  if(/^Serious/.test(s)) return 'serious';
  if(/^Moderate/.test(s)) return 'moderate';
  if(/^Minor/.test(s)) return 'minor';
  if(/^(No Injuries Reported|No Injured Reported|Property Damage\. No Injured Reported)$/.test(s)) return 'none';
  return 'unknown';
}
export function parseCSV(text) {
  text=String(text).replace(/^\uFEFF/,'');
  const records=[];let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++) {
    const c=text[i];
    if(c==='"') { if(quoted && text[i+1]==='"'){cell+='"';i++;} else if(quoted || cell==='') quoted=!quoted; else cell+=c; }
    else if(c===','&&!quoted){row.push(cell);cell='';}
    else if((c==='\n'||c==='\r')&&!quoted){ if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x!==''))records.push(row);row=[];cell=''; }
    else cell+=c;
  }
  if(quoted) throw new Error('따옴표가 닫히지 않은 CSV입니다. 원본 파일을 확인하세요.');
  if(cell!==''||row.length){row.push(cell);records.push(row);}
  if(!records.length)throw new Error('빈 CSV입니다.');
  const headers=records.shift();
  if(new Set(headers).size!==headers.length)throw new Error('중복된 열 이름이 있습니다.');
  const rows=records.map((r,i)=>{if(r.length!==headers.length)throw new Error(`${i+2}번째 CSV 레코드의 열 수가 다릅니다.`);return Object.fromEntries(headers.map((h,j)=>[h,r[j]]));});
  return {headers,rows};
}
export function selectFields(raw,fields) {
  return Object.fromEntries(fields.map(k=>[k,k==='Narrative'?String(raw[k]??'').replace(/\b[A-HJ-NPR-Z0-9]{17}\b/g,'[VIN 비식별]'):String(raw[k]??'')]));
}
export function canonical(raw){return JSON.stringify(Object.fromEntries(Object.keys(raw).sort().map(k=>[k,raw[k]])));}
export async function sha256(s){const b=typeof s==='string'?new TextEncoder().encode(s):s;const h=await crypto.subtle.digest('SHA-256',b);return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('');}
export function incidentVehicleKey(raw){
  const pair=['Same Incident ID','Same Vehicle ID'].map(k=>value(raw,k));
  return pair.every(usableLink)?JSON.stringify(pair):'';
}
// Match a reissued Same Incident ID to the original reviewed row. Never drop a
// field from the fingerprint or replace the value in the source/export.
const incidentKey='Same Incident ID';
const usableLink=x=>typeof x==='string'&&x.trim()!==''&&!/^(?:unknown|none|n\/?a|null|redacted|[-*]+)$/i.test(x.trim());
async function checkIncidentLinks(pkg,latest,versions){
  const previous=pkg.reviewIncidentIds||{};
  const before=new Map(),after=new Map(),changed=new Set(),blocked=new Set(),candidates=new Map();
  function add(map,key,id){
    if(!usableLink(key))return;
    if(!map.has(key))map.set(key,new Set());
    map.get(key).add(id);
  }
  for(const [id,key] of Object.entries(previous))add(before,key,id);
  for(const [id,r] of latest)add(after,r[incidentKey],id);
  // A split, merge or new association cannot be treated as a mere relabel.
  for(const [id,oldKey] of Object.entries(previous)){
    const raw=latest.get(id),newKey=raw?.[incidentKey];
    if(oldKey===newKey)continue;
    const prior=before.get(oldKey),current=after.get(newKey);
    if(!prior||!current||prior.size!==current.size||[...prior].some(k=>!current.has(k))){
      for(const k of prior||[])blocked.add(k);
      for(const k of current||[])blocked.add(k);
      continue;
    }
    if(usableLink(raw['Same Vehicle ID']))changed.add(id);
  }
  const keys=new Set();
  for(const g of pkg.reviews){
    if(g.userApproval)continue; // local approval remains bound to its exact source
    for(const id of g.members){
      if(!changed.has(id)||blocked.has(id))continue;
      keys.add(id+'|'+latest.get(id)['Report Version']);
      if(id===g.id)keys.add(id+'|'+g.narrativeVersion);
    }
  }
  await Promise.all([...keys].map(async key=>{
    const raw=versions.get(key);
    if(!raw)return;
    const id=value(raw,'Report ID');
    if(raw[incidentKey]!==latest.get(id)[incidentKey])return;
    candidates.set(key,await sha256(canonical({...raw,[incidentKey]:previous[id]})));
  }));
  return {blocked,candidates};
}
// A pending record always uses the current source. A withdrawn review cannot
// supply a scenario, quotation, control status or version for this record.
function pendingRecord(raw,reason,rawSource,sourceMeta,old){
  const id=value(raw,'Report ID');
  const r=normalize(raw,{id,members:[id],decision:'pending',reason,
    narrativeVersion:value(raw,'Report Version')},raw,rawSource,sourceMeta);
  if(old){
    r.previousNarrativeVersion=id===old.id?String(old.narrativeVersion):'';
    r.reviewLinked=old.members.length>1;
  }
  return r;
}
function basicRepresentatives(ads,pending){
  // Existing, validated review groups remain authoritative. Group the queue
  // before applying any filters. Missing identifiers never link two reports.
  const groups=new Map();
  for(const r of pending){
    if(r.system!=='ADS')continue;
    const pair=incidentVehicleKey(r.raw);
    const key=pair||'report:'+r.id;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(r);
  }
  const basicPending=[];
  for(const group of groups.values()){
    // Version numbers are local to a report ID. Prefer its prior representative,
    // then break ties by ID so changing CSV order cannot change which row wins.
    group.sort((a,b)=>Number(!!b.previousNarrativeVersion)-Number(!!a.previousNarrativeVersion)||a.id.localeCompare(b.id,'en'));
    const ids=group.map(r=>r.id);
    for(const r of group){
      r.members=ids;
      r.basicRepresentative=ids[0];
    }
    basicPending.push(group[0]);
  }
  const basic=[...ads,...basicPending];
  const narratives=new Map();
  for(const r of basic){
    const text=r.narrative.replace(/\s+/g,' ').trim();
    if(!text||/^(?:redacted|unknown|n\/?a|none|confidential|\[.*?\])$/i.test(text))continue;
    if(!narratives.has(text))narratives.set(text,[]);
    narratives.get(text).push(r);
  }
  for(const group of narratives.values()){
    if(group.length<2)continue;
    for(const r of group)if(r.decision==='pending'){
      r.sameNarrative=true;
      r.reason+=' · 다른 대표 보고와 경위가 동일해 사고·차량 식별번호와 발생 정보를 별도 확인해야 합니다.';
    }
  }
  return {basic,basicPending};
}
// The operator identifies the ADS. Both reports describe the same event and
// say autonomy was disengaged before contact. Keep the signed linkage intact.
function representative(g){
  const operator='30530-5289',maker='988-5310';
  if(g.id!==maker||g.userApproval||g.members.length!==2||!g.members.includes(operator)||
    !g.members.includes(maker)||String(g.narrativeVersion)!=='1'||g.decision!=='non_ads'||
    g.narrativeFingerprint!==g.fingerprints?.[maker]||
    g.fingerprints?.[maker]!=='0f42168fa1610789f80ad9ed3eb51867276231a10a6ac3d41ffb1c9bde681825'||
    g.fingerprints?.[operator]!=='43b9b7767fc656102cc3cf9cefdade4c9b3b867921bfafe487f502083501d2a5')return g;
  return {...g,id:operator,members:[operator,maker],narrativeFingerprint:g.fingerprints[operator],
    method:'2026-12-21 · 운영사와 제작사 원문 대조',
    reason:'Aurora 30530-5289와 PACCAR 988-5310은 사건·차량 식별값과 사고 경위가 일치합니다. ADS를 명시한 운영사 보고로 한 번 집계하며 충돌 전에 ADS를 해제해 충돌 시 작동 확인에서는 제외합니다.'};
}
export async function buildModel(pkg,sources=pkg.sources,{applyBatch=true,applyEngagement=true}={}) {
  pkg={...pkg,domestic:DOMESTIC,reviews:pkg.reviews.map(g=>representative(restorations.find(x=>x.id===g.id&&String(g.narrativeVersion)==='1'&&!g.userApproval)||g))};
  const latest=new Map(), versions=new Map(), rawSource=new Map(), sourceMeta=new Map(), duplicates=[];let rawCount=0,compliance=0;
  for(const s of sources)for(const raw of s.rows){
    rawCount++;
    if(value(raw,'Report Type')==='No New or Updated Incident Reports'){compliance++;continue;}
    const id=value(raw,'Report ID'),v=value(raw,'Report Version');
    if(!id || !/^\d+$/.test(v))throw new Error('보고번호 또는 버전이 없는 사고 기록이 있습니다.');
    const key=`${id}|${v}`,prev=versions.get(key);
    if(prev && canonical(prev)!==canonical(raw))duplicates.push(key);
    versions.set(key,raw);rawSource.set(key,s.name);sourceMeta.set(key,{era:s.era,headers:s.headers||[]});
    if(!latest.has(id)||+v>+latest.get(id)['Report Version']) latest.set(id,raw);
  }
  if(duplicates.length)throw new Error(`같은 보고번호·버전에 서로 다른 값이 있습니다 (${duplicates.slice(0,5).join(', ')}). 충돌을 해결한 뒤 불러오세요.`);
  const hashes=new Map(await Promise.all([...versions].map(async([k,r])=>[k,await sha256(canonical(r))])));
  const {blocked,candidates}=await checkIncidentLinks(pkg,latest,versions);
  const knownMembers=new Set(pkg.reviews.flatMap(g=>g.members));
  const newRows=[...latest].filter(([id])=>!knownMembers.has(id));
  const newRelations=new Set(newRows.map(([,r])=>incidentVehicleKey(r)).filter(Boolean));
  const records=[],pending=[],covered=new Set(),invalidReviews=[];
  for(const g of pkg.reviews) {
    const reasons=[];
    let carried=false;
    function matches(key,expected){
      if(!expected||!hashes.has(key))return false;
      if(hashes.get(key)===expected)return true;
      if(!g.userApproval&&candidates.get(key)===expected){carried=true;return true;}
      return false;
    }
    for(const id of g.members){
      const r=latest.get(id);
      if(!r){reasons.push(`연결 보고 ${id} 없음`);continue;}
      covered.add(id);
      if(blocked.has(id)&&!g.userApproval)reasons.push(`${id} 동일 사고 연결 관계 변경`);
      if(!matches(`${id}|${r['Report Version']}`,g.fingerprints[id]))reasons.push(`${id} 값 또는 버전 변경`);
      if(newRelations.has(incidentVehicleKey(r)))reasons.push('같은 사고·차량 식별자의 신규 보고 발견');
    }
    if(!matches(`${g.id}|${g.narrativeVersion}`,g.narrativeFingerprint))reasons.push('검수에 사용한 사고 경위 버전 변경 또는 누락');
    if(reasons.length){invalidReviews.push({id:g.id,reasons});for(const id of g.members){const raw=latest.get(id);if(raw)pending.push(pendingRecord(raw,reasons.join('; '),rawSource,sourceMeta,g));}continue;}
    const raw=latest.get(g.id),evidence=versions.get(`${g.id}|${g.narrativeVersion}`);
    const record=normalize(raw,g,evidence,rawSource,sourceMeta);
    record.incidentIdCarried=carried;
    if(carried&&candidates.get(g.id+'|'+record.version)===record.reviewRawFingerprint){
      record.incidentIdChange={reviewed:pkg.reviewIncidentIds[g.id],current:raw[incidentKey]};
    }
    records.push(record);
  }
  for(const [id,raw] of newRows){covered.add(id);pending.push(pendingRecord(raw,'심층 검토 이력이 없는 신규 보고',rawSource,sourceMeta));}
  // If a revised row now references another signed group, neither side can
  // keep its previous interpretation until the linkage is checked.
  const pendingPairs=new Set(pending.map(r=>incidentVehicleKey(r.raw)).filter(Boolean));
  for(let i=records.length-1;i>=0;i--){
    const r=records[i];
    if(!r.members.some(id=>pendingPairs.has(incidentVehicleKey(latest.get(id)))))continue;
    const reason='같은 사고·차량에 연결된 신고가 변경되어 검토 대기';
    invalidReviews.push({id:r.id,reasons:[reason]});
    records.splice(i,1);
    for(const id of r.members)pending.push(pendingRecord(latest.get(id),reason,rawSource,sourceMeta,r));
  }
  const ads=records.filter(r=>r.system==='ADS');
  const {basic,basicPending}=basicRepresentatives(ads,pending);
  // Approval is attached to an exact, single source revision. It does not
  // sign a narrative interpretation or insert the row into the impact set.
  const batchApproved=[];
  if(applyBatch&&basicPending.length){
    const links=new Map();
    for(const raw of latest.values()){
      const key=incidentVehicleKey(raw);
      if(key)links.set(key,(links.get(key)||0)+1);
    }
    const accepted=new Set();
    for(const r of basicPending){
      if(r.reviewLinked||r.members.length!==1||links.get(incidentVehicleKey(r.raw))!==1)continue;
      if(!approvedSource(hashes.get(r.id+'|'+r.version)))continue;
      r.decision='approved';
      r.approvalDate='2026-12-21';
      r.method='사용자 일괄 승인 · '+r.approvalDate;
      r.reason='신고값을 기준으로 분석에 포함했습니다. 사고 순간의 ADS 작동이나 과실은 별도 판정하지 않았습니다.'+
        (r.sameNarrative?' 동일한 경위가 있으나 사고·차량 식별번호가 달라 별도 집계했습니다.':'');
      accepted.add(r.id);
      batchApproved.push(r);
      records.push(r);
      ads.push(r);
    }
    for(const list of [basicPending,pending,invalidReviews]){
      for(let i=list.length-1;i>=0;i--)if(accepted.has(list[i].id))list.splice(i,1);
    }
  }
  // This separate review does not change group membership or the historical approval ledger.
  if(applyEngagement&&pkg.sourceSnapshot){
    const local=new Set(pkg.reviews.filter(g=>g.userApproval).map(g=>g.id));
    await Promise.all(ads.map(async r=>{
      if(!local.has(r.id))assignEngagement(r,await reviewKey(r,latest,hashes,sha256));
    }));
  }
  const impact=ads.filter(r=>r.decision==='include');
  // Mixed-system links are classified by the signed representative. Account
  // separately for ADS members attached to a non-ADS representative.
  const linkedOutsideADS=records.filter(r=>r.system!=='ADS').flatMap(r=>r.members)
    .filter(id=>value(latest.get(id),'Automation System Engaged?').split(',')[0]==='ADS');
  const model={basic,basicPending,batchApproved,linkedOutsideADS,pkg,sources,latest,versions,records,ads,impact,pending,invalidReviews,covered,rawCount,compliance,rawSource,sourceMeta};
  const baselineHashes=pkg.baselineHashes||Object.fromEntries(pkg.sources.map(s=>[s.era,s.sha256]));
  model.baseline=sources.length===Object.keys(baselineHashes).length && sources.every(s=>baselineHashes[s.era]===s.sha256) && pending.length===0 && !batchApproved.length;
  return model;
}
function normalize(raw,g,evidence,sourceNames,sourceMeta){
  const id=value(raw,'Report ID'),meta=sourceMeta?.get(`${id}|${raw['Report Version']}`);
  const r={id,raw,schema:meta?.era||'',sourceFields:meta?.headers||[],evidenceRaw:evidence,narrative:value(evidence,'Narrative'),members:g.members,
    version:value(raw,'Report Version'),narrativeVersion:String(g.narrativeVersion),autoReview:g.autoReview||null,
    source:sourceNames.get(`${id}|${raw['Report Version']}`),system:value(raw,'Automation System Engaged?').split(',')[0],
    decision:g.decision,reason:g.reason,method:g.method||'',scenarioLegacy:g.scenario||'',reviewRawFingerprint:g.fingerprints?.[id]||'',reviewNarrativeFingerprint:g.narrativeFingerprint||'',month:parseMonth(raw['Incident Date']),
    company:value(raw,'Reporting Entity'),counterpart:value(raw,'Crash With'),severity:severity(raw['Highest Injury Severity Alleged']),
    time:dayNight(raw),lighting:Object.hasOwn(LIGHTING,value(raw,'Lighting'))?value(raw,'Lighting'):'',
    roadway:value(raw,'Roadway Type'),driver:value(raw,'Driver / Operator Type')};
  r.scenarioReviewApplicable=CAR.has(r.counterpart);r.scenario=r.scenarioReviewApplicable?scenarioClassification(r):'';return r;
}
// Share the exact Roadway Type key with the environment charts and every filter consumer.
// Preserve an absent source column separately from a present but blank/Unknown value.
export function roadwayKey(r){
  const present=r.sourceFields?.length?r.sourceFields.includes('Roadway Type'):
    ['current','archive'].includes(r.schema)||Object.hasOwn(r.raw||{},'Roadway Type');
  return present?(value(r.raw||{},'Roadway Type')||'__blank'):'__absent';
}
// Empty selection means all locations. Keep legacy single-value filters compatible.
export function roadwayKeys(filter={}){
 const selected=Array.isArray(filter.roadway)?filter.roadway:[filter.roadway];
 return [...new Set(selected.filter(k=>typeof k==='string'&&k))];
}
export function filtered(rows,{from='',to='',company='',roadway=[]}={}){
 const places=new Set(roadwayKeys({roadway}));
 return rows.filter(r=>(!from||r.month&&r.month>=from)&&(!to||r.month&&r.month<=to)&&(!company||r.company===company)&&(!places.size||places.has(roadwayKey(r))));
}
export const ANALYSIS_BASES={
  basic:{label:'기본 통계 · 전체 ADS 보고',short:'기본 통계',description:'최신 신고를 사고·차량별로 한 번씩 집계합니다. 심층 검토 대기 건도 기본 통계와 신고 항목 기준 사고 유형에 포함합니다.',source:'basic'},
  reported:{label:'검토·승인 완료',short:'검토·승인',description:'검토·승인이 완료된 보고입니다. 운행 분류에는 신고값과 사고 경위를 사용하며 근거 부족과 자료 상충도 포함합니다.',source:'ads'},
  confirmed:{label:'ADS 운행 분류 · 추정 포함',short:'ADS 운행 분류',description:'사고 시점 명시, 운행 경위 판단, Verified Engaged 신고값 기준 추정을 포함합니다. 사고 전 수동·원격 직접제어와 해제, 근거 부족, 상충 사례는 제외합니다.',source:'impact'}
};
export function analysisBasis(filter={}){const key=filter.basis??'basic';if(!Object.hasOwn(ANALYSIS_BASES,key))throw new Error('유효하지 않은 분석 기준입니다.');return {key,...ANALYSIS_BASES[key]};}
export function analysisRows(model,filter={}){return filtered(model[analysisBasis(filter).source],filter);}
export const reviewedRows=rows=>rows.filter(r=>r.decision!=='pending');
export const isReviewTab=tab=>['cases','status','contribution'].includes(tab);
export function tabFilter(filter={},tab){
  return isReviewTab(tab)&&analysisBasis(filter).key==='basic'?{...filter,basis:'reported'}:filter;
}
export const scenarioKey=r=>Object.hasOwn({...SCENARIOS,...SCENARIO_PENDING_LABELS},r.scenario)?r.scenario:'U';
export const scenarioLabel=r=>CAR.has(r.counterpart)?(SCENARIOS[scenarioKey(r)]||SCENARIO_PENDING_LABELS[scenarioKey(r)]):'자동차 대표 유형 대상 밖';
export function countBy(rows,key,order=[]){const counts=new Map(order.map(k=>[k,0]));for(const r of rows){const k=typeof key==='function'?key(r):r[key];counts.set(k,(counts.get(k)||0)+1);}return [...counts].map(([key,count])=>({key,count}));}
export function counterpartGroup(r){
  const c=r.counterpart;
  if(['Passenger Car','SUV'].includes(c))return '승용차·SUV';
  if(['Pickup Truck','Heavy Truck','Van'].includes(c))return '화물차·밴';
  if(['Bus','First Responder Vehicle'].includes(c))return '버스·긴급차량';
  if(['Other Fixed Object','Pole / Tree'].includes(c))return '고정물';
  if(VRU.has(c))return '보행자·자전거·이륜차 등';
  if(c==='Animal')return '동물';
  if(c==='Non-Motorist: Other')return '기타 비자동차 이용자';
  return '기타·불명';
}
export function movementGroup(r){const m=value(r.raw,'SV Pre-Crash Movement');if(m==='Proceeding Straight')return '직진';if(['Making Right Turn','Making Left Turn','Making U-Turn'].includes(m))return '회전';if(['Changing Lanes','Merging'].includes(m))return '변경·합류';if(['Stopped','Parked'].includes(m))return '정지·주차';return '기타·불명';}
export function contactCounts(rows){const areas={전면:['Front Left','Front','Front Right'],측면:['Left','Right'],후면:['Rear Left','Rear','Rear Right'],상하부:['Top','Bottom']};const out=Object.entries(areas).map(([key,parts])=>({key,count:rows.filter(r=>parts.some(p=>value(r.raw,`SV Contact Area - ${p}`)==='Y')).length}));out.push({key:'미기재·불명',count:rows.filter(r=>!Object.values(areas).flat().some(p=>value(r.raw,`SV Contact Area - ${p}`)==='Y')).length});return out;}
export function aggregate(rows){
  const cars=rows.filter(r=>CAR.has(r.counterpart)),vru=rows.filter(r=>VRU.has(r.counterpart));
  const scenarios=countBy(cars,scenarioKey,[...Object.keys(SCENARIOS),...Object.keys(SCENARIO_PENDING_LABELS)]);
  return {n:rows.length,cars,vru,counterparts:countBy(rows,counterpartGroup).sort((a,b)=>b.count-a.count),
    scenarios:scenarios.map(x=>({...x,label:SCENARIOS[x.key]||SCENARIO_PENDING_LABELS[x.key]})),
    time:countBy(rows,'time',['day','night','unknown']),lighting:countBy(rows.filter(r=>r.lighting),'lighting'),
    severity:countBy(rows,'severity',Object.keys(SEVERITY)),roadway:countBy(rows,'roadway'),
    years:countBy(rows,r=>r.month.slice(0,4)).sort((a,b)=>a.key.localeCompare(b.key)),contact:contactCounts(rows)};
}
export function sample(rows,n=8,seed=20261124){let s=seed>>>0;const out=[...rows];for(let i=out.length-1;i>0;i--){s=(Math.imul(s,1664525)+1013904223)>>>0;const j=Math.floor(s/4294967296*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out.slice(0,n);}
export function audit(model,rows=model.impact){
  const a=aggregate(rows),checks=[];const check=(name,actual,expected,detail='')=>checks.push({name,actual,expected,ok:actual===expected,detail});
  check('원본 = 비사고 보고 + 사고 보고 버전',model.rawCount,model.compliance+[...model.sources].reduce((n,s)=>n+s.rows.filter(r=>value(r,'Report Type')!=='No New or Updated Incident Reports').length,0));
  check('최신 보고의 검수·재검토 추적',model.covered.size,model.latest.size);
  const allIDs=[...model.records.flatMap(g=>g.members),...model.pending.map(r=>r.id)];
  check('대표 보고의 연결 보고와 재검토 보고 합계',allIDs.length,model.latest.size);
  check('검수·재검토 보고번호 중복 없음',new Set(allIDs).size,allIDs.length);
  const basicIDs=model.basic.flatMap(r=>r.members).filter(id=>value(model.latest.get(id),'Automation System Engaged?').split(',')[0]==='ADS').concat(model.linkedOutsideADS);
  const adsIDs=[...model.latest.values()].filter(x=>value(x,'Automation System Engaged?').split(',')[0]==='ADS').length;
  check('최신 ADS 보고와 기본 집계 연결',basicIDs.length,adsIDs);
  check('기본 집계에 연결한 보고번호 중복 없음',new Set(basicIDs).size,basicIDs.length);
  check('기본 통계 = 검토·승인 완료 + 대기 대표 보고',model.basic.length,model.ads.length+model.basicPending.length);
  check('대기 보고의 최신 버전·원문 일치',model.basicPending.filter(r=>r.raw===model.latest.get(r.id)&&r.version===r.narrativeVersion&&r.evidenceRaw===r.raw&&!r.autoReview).length,model.basicPending.length);
  check('일괄 승인 원문·버전 및 별도 재검토 이력 대조',model.batchApproved.filter(r=>(r.engagement?.previous||r.decision)==='approved'&&r.raw===model.latest.get(r.id)&&r.version===r.narrativeVersion&&!r.autoReview).length,model.batchApproved.length);
  const reassessed=model.ads.filter(r=>r.engagement);
  check('운행상태 재검토 발췌문과 경위 일치',reassessed.filter(r=>r.engagement.quote&&normalizedNarrative(r.narrative).includes(r.engagement.quote)).length,reassessed.length);
  check('신고값 추정은 Verified Engaged로 한정',reassessed.filter(r=>r.engagement.level==='V'&&r.engagement.status!=='Verified Engaged').length,0);
  check('운행 분류와 근거별 합계 일치',reassessed.filter(r=>['A','B','V'].includes(r.engagement.level)).length,model.impact.filter(r=>r.engagement).length);
  check('ADS 상태별 건수 합계',countBy(model.ads,'decision').reduce((n,x)=>n+x.count,0),model.ads.length);
  check('사고 상대 분류 합계',a.counterparts.reduce((n,x)=>n+x.count,0),rows.length);
  check('주·야간·시간 불명 합계',a.time.reduce((n,x)=>n+x.count,0),rows.length);
  check('피해수준 분류 합계',a.severity.reduce((n,x)=>n+x.count,0),rows.length);
  check('자동차 확정 유형 + 자료 상충 + 근거 부족 + 미검토',a.scenarios.reduce((n,x)=>n+x.count,0),a.cars.length);
  check('보고번호 중복 없음',new Set(rows.map(r=>r.id)).size,rows.length);
  const selectedIds=new Map(model.impact.map(r=>[r.id,r]));
  const cited=model.pkg.cases.filter(c=>selectedIds.has(c.id));
  check('사례 인용문과 사용 경위 일치',cited.filter(c=>selectedIds.get(c.id).narrative.replace(/\s+/g,' ').includes(c.evidence.replace(/\s+/g,' ').trim())).length,cited.length);
  if(model.baseline){const e=model.pkg.expected;for(const [name,actual,expected]of[
    ['기준 원본 기록',model.rawCount,e.raw],['기준 비사고 보고',model.compliance,e.compliance],['기준 최신 보고',model.latest.size,e.latest],
    ['기준 검수 대표 기록',model.records.length,e.reviewedGroups],['기준 ADS 시스템',model.ads.length,e.adsSystem],['기준 사고 당시 ADS',model.impact.length,e.impact],
    ['기준 충돌 전 수동·원격 등',model.ads.filter(r=>r.decision==='non_ads').length,e.transition],['기준 상태 불충분',model.ads.filter(r=>r.decision==='insufficient').length,e.unclear],['기준 상태 불일치',model.ads.filter(r=>r.decision==='conflict').length,e.conflict],
    ['기준 중상·사망',model.impact.filter(r=>['serious','fatal'].includes(r.severity)).length,e.seriousOrFatal],['기준 시간 기준 주간',model.impact.filter(r=>r.time==='day').length,e.day],['기준 시간 기준 야간',model.impact.filter(r=>r.time==='night').length,e.night],['기준 조명 정보 기재',model.impact.filter(r=>r.lighting).length,e.lightingAvailable],['기준 자동차 상대',model.impact.filter(r=>CAR.has(r.counterpart)).length,e.car]
  ])check(name,actual,expected);}
  return checks;
}
export function csvExport(rows){if(!rows.length)return '\uFEFF';const keys=[...new Set(rows.flatMap(row=>Object.keys(row)))];const cell=s=>'"'+String(s??'').replaceAll('"','""')+'"';return '\uFEFF'+[keys,...rows.map(r=>keys.map(k=>r[k]))].map(r=>r.map(cell).join(',')).join('\r\n');}
