import {reference,types,groups,frozenRows} from './sae-study-data.mjs?v=20261224.3';

export const paper = 'https://www.nhtsa.gov/sites/nhtsa.gov/files/2026-03/16935%20SAE%20GIM%202026%20Wiacek%20Characterization%20of%20ADS%20Performance%20tag.pdf';
export const archive = 'https://static.nhtsa.gov/odi/ffdd/sgo-2021-01/Archive-2021-2025/SGO-2021-01_Data_Element_Definitions.pdf';
export const exclusions = new Map([
  ['30410-5003','자율주행 모드에서 택시에 양보하려고 정지한 뒤 추돌당했다. 경위와 ADAS 신고값이 서로 다르다.'],
  ['855-5058','L3 ADS를 해제하고 약 10초 뒤 후방에서 추돌당했다. 신고란은 미상으로 남아 있다.','mercedes-benz_020923'],
  ['30413-6257','수동으로 전환한 뒤 주차 차량에 센서가 닿았다. 해제부터 접촉까지의 시간은 기록되지 않았다.'],
  ['30450-6116','자율주행 중 운전자가 제동하고 ADS를 해제했다. 정차 후 파편에 맞은 것으로 추정되며 시간 간격은 확인되지 않는다.','ghostautonomy_08142023'],
  ['33495-6725','이중주차 차량 앞에서 정지한 후 운전자가 조향해 수동으로 전환했다. 측면 접촉까지 몇 초가 지났는지는 알 수 없다.','apollo_autonomous_driving_09062023'],
  ['669-5206','최초 신고에는 레벨 2 운전자 보조 기능인 HDA 사용이 적혀 있다. 후속 경찰 기록에도 자율주행 기능 작동은 확인되지 않았다.'],
  ['28349-5694','최신 v5의 경위는 비공개다. v1~4의 제동·조향 기록에서도 ADS 작동 근거를 확인할 수 없다.'],
  ['30792-6114','주차 중 상대 차량이 후진해 접촉했다. 경위에 ADS가 작동하지 않았다고 적혀 있다.'],
  ['33495-6726','안전운전자가 수동운전 중 연석과 접촉했다. 사고 전 30초 내 ADS가 작동했다는 근거가 없다.']
].map(([id,why,dmv])=>[id,{why,dmv:dmv?'https://www.dmv.ca.gov/portal/file/'+dmv+'-pdf/':''}]));

function metric(id,label,ref,rows,base){
  const n=rows.length, denominator=base?.length??null;
  const value=denominator===null?n:denominator?n*100/denominator:null;
  const gap=value===null?null:Math.round((value-ref)*1e8)/1e8;
  return {id,label,ref,n,denominator,value,gap,rows,large:!!denominator&&Math.abs(gap)>=5};
}

// The published denominators vary by figure. Keep the unclassified records in each relevant base.
function comparisons(cases,light){
  return reference.map(([title,labels],index)=>{
    const id=index+1;
    const rows=labels.map(([label,ref])=>{
      const inYear=()=>light.filter(c=>c.year===label);
      const count=rows=>metric(id,label,ref,rows);
      const pct=(pool,field,code=label)=>metric(id,label,ref,pool.filter(c=>c[field]===code),pool);
      if(id===1)return count(inYear());
      if(id===2)return count(cases.filter(c=>c.vehicle===label));
      if(id<=6)return pct(inYear(),'group',groups[id-3]);
      if(id===7)return pct(light,'type');
      if(id<=15)return pct(inYear().filter(c=>c.group===groups[id<12?0:1]),'type',types[(id-8)%4]);
      if(id<=19)return pct(light.filter(c=>c.type===types[id-16]),id<18?'role':'sub');
      if(id<=25){
        const pool=light.filter(c=>c.type===types[id<24?0:1]&&c.group===groups[id%2]&&c.role==='피충돌'&&c.impact==='ADS 운행');
        return pct(pool,id<22?'reason':id<24?'motion':'side');
      }
      return pct(light.filter(c=>c.group===groups[id-26]&&c.speed!=='비교 불가'),'speed');
    });
    return {id,title,rows};
  });
}

export async function hydrateStudy(sources){
  const frozen=await frozenRows();
  const raw=new Map();
  for(const s of sources)for(const q of s.rows)raw.set(q['Report ID']+'/'+q['Report Version'],q);
  const history=new Map();
  const events=frozen.events.map(([id,v,submitted,month,final,change,version,primary,scope,oldMonth,oldID])=>{
    const r=raw.get(id+'/'+v)||{};
    const e={id,v,submitted,month,final,year:final.slice(0,4),change,version,primary,scope,oldMonth,oldID,raw:r,company:r['Reporting Entity']||'원문 미연결'};
    if(!history.has(id))history.set(id,[]);
    history.get(id).push(e);
    return e;
  });
  const byId=new Map();
  const cases=frozen.cases.map(([id,month,first,vehicle,group,type,sub,role,reason,motion,side,speed,impact,ids,merge,incidentCount,explicit,archived])=>{
    const versions=ids.flatMap(key=>history.get(key));
    const e=history.get(id).at(-1);
    const c={id,month,year:month.slice(0,4),first,vehicle,group,type,sub,role,reason,motion,side,speed,impact,ids,merge,incidentCount,explicit,archived,versions,company:e.company,v:e.v};
    for(const key of ids)byId.set(key,c);
    return c;
  });
  const light=cases.filter(c=>c.vehicle==='경량차'),charts=comparisons(cases,light);
  const annual=charts[0].rows.map((r,i)=>{
    const all=cases.filter(c=>c.year===r.label);
    const sent=metric(29,r.label,r.ref,light.filter(c=>c.first.startsWith(r.label)));
    const versions=events.filter(e=>e.year===r.label);
    return {year:r.label,all,occurred:r,sent,versions,latest:versions.filter(e=>e.version==='최신'),
      merged:all.filter(c=>c.ids.length>1),old:all.filter(c=>c.archived),
      ids:all.reduce((n,c)=>n+c.incidentCount,0),
      groups:groups.map(g=>r.rows.filter(c=>c.group===g).length)};
  });
  const out=annual[2].latest.filter(e=>e.scope==='ADS 대표 외');
  const changes=events.filter(e=>['월 정정','공란 보완'].includes(e.change));
  const discrepancies=charts.flatMap(s=>s.rows.filter(r=>r.large)).sort((a,b)=>Math.abs(b.gap)-Math.abs(a.gap));
  if(cases.length!==1493||light.length!==1445||byId.size!==1878||history.size!==1959||
     events.length!==2357||charts.length!==28||out.length!==9||out.some(e=>!exclusions.has(e.id)||byId.has(e.id))||
     annual[2].occurred.n!==267||annual[2].sent.n!==260||changes.length!==7||discrepancies.length!==26)
    throw new Error('비교 표본의 건수 또는 연결 정보가 일치하지 않습니다.');
  return {cases,light,charts,annual,events,byId,history,out,changes,discrepancies,groups};
}

export function seriesRows(model){
 const list=[...model.charts,{id:29,title:'경량차 사고 건수 · 최초 신고연도별',rows:model.annual.map(a=>a.sent)}];
 return list.flatMap(({id,title,rows})=>rows.map(r=>({
  비교번호:id,항목:title,구분:r.label,단위:r.denominator?'%':'건',우리집계:+r.value.toFixed(4),
  SAE발표:r.ref,차이:+r.gap.toFixed(4),차이단위:r.denominator?'%p':'건',해당건수:r.n,
  우리분모:r.denominator??'',발생기간:'2021.07~2025.06',최초신고마감:'2025-06'
 })));
}
export function caseRows(rows){
 return rows.map(c=>({대표보고번호:c.id,버전:c.v,보고회사:c.company,발생연월:c.month,최초신고월:c.first,차종:c.vehicle,
   운행군:c.group,사고유형:c.type,세부유형:c.sub,충돌시점:c.impact,접촉역할:c.role,추돌배경:c.reason,추돌직전:c.motion,
   스침직전:c.side,제한속도차이구간:c.speed,신고번호수:c.ids.length,연결신고번호:c.ids.join(' / '),공개버전행:c.versions.length,
   연결근거:c.merge,보관본:c.archived?'확인':'미수록'}));
}
export function eventRows(rows){
 return rows.map(e=>({보고번호:e.id,버전:e.v,보고회사:e.company,신고월:e.submitted,당시발생월:e.month,최종발생월:e.final,변경:e.change,버전구분:e.version,
  대표번호:e.primary,기준:e.scope,작동신고:e.raw['Automation System Engaged?']||e.raw['Engagement Status']||'미기재',
  제외근거:exclusions.get(e.id)?.why||'',보관본발생월:e.oldMonth,보관본사고ID:e.oldID}));
}
