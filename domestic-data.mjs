import {contact,target,road,speed as fineSpeed,movement,direction,profiles,regionLabels,highlights,jointLimits,usSample,sourceChart,modes,sum,share as ratio} from './domestic-breakdown.mjs?v=20261222.1';
import raw from './domestic-values.mjs?v=20261221.5';
const total=sum(raw.accInfo),ads=sum(raw.modeVInfo),general=sum(raw.modeV2Info);
const slow=raw.s24Info[0],clear=raw.weatherVInfo[0];
const injury=sum(raw.trafV2Info)+sum(raw.trafVInfo),otherDamage=sum(raw.lossV2Info);
const annual=raw.yearsInfo.map((year,i)=>({year,count:raw.accInfo[i],ads:raw.modeVInfo[i],general:raw.modeV2Info[i]}));
const latest=annual.at(-1);
const checked='2026-12-22',period='2022년~2026년 9월';
export const DOMESTIC={
 title:'국내 자율주행차 사고현황 및 운행 특성',
 source:'자율주행자동차 사고조사위원회 · 사고통계',
 highlights:highlights(),profiles,limits:jointLimits(raw),sourceUrl:'https://avaib.katri.or.kr/web/cntnts/selectContents.do?cntnts_id=CNTS000040',
 checked,period,annual,total,ads,general,slow,injury,otherDamage,raw,
 adsPct:ratio(ads,total),slowPct:ratio(slow,ads),
 recent:`2026년 1~9월 ${latest.count}건 중 자율주행모드 ${latest.ads}건, 일반주행모드 ${latest.general}건`
};
const a=profiles.ads,g=profiles.general;
const day=sum(raw.hourV2Info.slice(3,6));
export function domesticInsights(){
 return {title:'자율주행모드에서 살펴볼 점',
  note:'각 항목은 서로 겹칠 수 있습니다. 운행량과 사고 원인은 이 비율로 판단할 수 없습니다.',
  items:[
   ['저속 이동 중 사고',`시속 30km 이하 ${slow}건 중 ${a.moving}건은 1~30km/h, ${fineSpeed.ads[0]}건은 0km/h로 기록됐습니다.`],
   ['교차로와 전방 모서리',`교차로 관련 사고는 ${a.junction}건, 전방 모서리 충돌은 ${a.corners}건입니다. 두 조건이 겹치는 건수는 공개되지 않았습니다.`],
   ['승객 보호',`승객상해 유형 ${a.passenger}건은 모두 자율주행모드입니다. 내부충돌 ${a.parts[8]}건과 겹칠 수 있어 따로 봐야 합니다.`]
 ]};
}
const pairs=[
 ['mode',raw.modeVInfo,raw.modeV2Info],['hour',raw.hourV2Info,raw.hourVInfo],
 ['month',raw.monthV2Info,raw.monthVInfo],['season',raw.seasonVInfo,raw.seasonV2Info],
 ['weather',raw.weatherVInfo,raw.weatherV2Info],['speed',raw.s24Info,raw.s23Info],
 ...[contact,road,target,fineSpeed].map((r,i)=>[['contact','road','target','speedDetail'][i],r.ads,r.general,r.all])
];
export function domesticAudit(){
 const checks=pairs.map(([name,a,b,all])=>({name,ads:sum(a),general:sum(b),
  ok:ads+general===total&&a.length===b.length&&sum(a)===ads&&sum(b)===general&&
    a.every((v,i)=>Number.isInteger(v)&&v>=0&&Number.isInteger(b[i])&&b[i]>=0&&(!all||v+b[i]===all[i]))&&
    (name!=='mode'||annual.every(y=>y.ads+y.general===y.count))}));
 const same=(x,y)=>x.length===y.length&&x.every((v,i)=>v===y[i]);
 const collapse=xs=>[sum(xs.slice(0,3)),...xs.slice(3)];
 return [...checks,
  {name:'speedBands',ok:same(collapse(fineSpeed.ads),raw.s24Info)&&same(collapse(fineSpeed.general),raw.s23Info)},
  {name:'regions',ok:modes.every(k=>sum(profiles[k].regions)===profiles[k].total)},
  {name:'movement',ok:sum(movement.all)===total&&same(direction.unallocated,[3,2,0])},
  {name:'damage',ok:sum(raw.lossVInfo)===total},
  {name:'bounds',ok:DOMESTIC.limits.every(x=>x.min>=0&&x.min<=x.max&&x.max<=ads)}
 ];
}
export function domesticFigures(){
 const n=`공식 집계 ${period} · ${checked} 확인 · 미국 필터와 별도`;
 const bar=(id,title,items,denominator,insight)=>({id,tab:'domestic',kind:'bar',title,items,denominator,note:n,insight});
 const table=(id,title,columns,rows,note,insight)=>({id,tab:'domestic',kind:'table',title,columns,rows,note,insight});
 const pair=(id,title,labels,a,b,note,insight)=>table(id,title,['구분','자율모드','일반모드','합계'],labels.map((x,i)=>[x,a[i],b[i],a[i]+b[i]]),note,insight);
 const derived=n+' · 일반주행은 전체에서 자율주행을 뺀 값';
 const compare=(id,title,p,insight,order=p.labels.map((_,i)=>i))=>({
  ...pair(id,title,order.map(i=>p.labels[i]),order.map(i=>p.ads[i]),order.map(i=>p.general[i]),derived,insight),charts:p.charts
 });
 const parts={labels:regionLabels,ads:a.regions,general:g.regions,charts:contact.charts};
 const speed=['30 이하','30 초과–50 이하','50 초과–70 이하','70 초과–90 이하','90 초과'];
 const figures=[
  bar('domestic-years','국내 연도별 사고건수',annual.map(x=>({label:x.year===2026?'2026년 1~9월':String(x.year),count:x.count})),null,`누적 ${total}건입니다. 2026년 ${latest.count}건은 1~9월 집계로 이전 연도와 기간이 다릅니다.`),
  bar('domestic-ads','국내 운행모드별 사고 구성',[{label:'자율주행모드',count:ads},{label:'일반주행모드',count:general}],total,`전체 ${total}건 중 자율주행모드는 ${ads}건(${DOMESTIC.adsPct})입니다. 모드별 주행거리는 반영하지 않았습니다.`),
  bar('domestic-speed','자율주행모드 사고 속도',speed.map((x,i)=>({label:x+' km/h',count:raw.s24Info[i]})),ads,`자율주행모드 ${ads}건 중 ${slow}건(${DOMESTIC.slowPct})이 시속 30km 이하입니다. 이 중 ${a.moving}건은 1~30km/h입니다.`),
  pair('domestic-mode-years','연도별 운행모드',raw.yearsInfo.map(y=>y===2026?'2026년 1~9월':y+'년'),raw.modeVInfo,raw.modeV2Info,n,DOMESTIC.recent+'입니다.'),
  pair('domestic-hours','시간대별 사고건수',['00–03','03–06','06–09','09–12','12–15','15–18','18–21','21–24'],raw.hourV2Info,raw.hourVInfo,n,`자율주행모드 중 09~18시 구간에 ${day}건(${ratio(day,ads)})이 발생했습니다. 시간대별 운행량은 반영하지 않았습니다.`),
  pair('domestic-months','월별 사고건수 · 같은 달 누적',Array.from({length:12},(_,i)=>(i+1)+'월'),raw.monthV2Info,raw.monthVInfo,n,'여러 해의 같은 달을 합산했습니다. 1~9월은 5개 연도, 10~12월은 4개 연도가 포함됩니다.'),
  pair('domestic-seasons','계절별 사고건수',['봄','여름','가을','겨울'],raw.seasonVInfo,raw.seasonV2Info,n,`자율주행모드 ${ads}건 중 여름은 ${raw.seasonVInfo[1]}건입니다. 계절별 운행량과 집계기간에 차이가 있습니다.`),
  pair('domestic-weather','날씨별 사고건수',raw.weatherLInfo,raw.weatherVInfo,raw.weatherV2Info,n,`맑은 날은 자율주행모드 ${ads}건 중 ${clear}건(${ratio(clear,ads)})입니다. 날씨별 운행량은 반영하지 않았습니다.`),
  pair('domestic-speed-modes','속도대별 운행모드',['30 이하','31~50','51~70','71~90','90 초과'],raw.s24Info,raw.s23Info,n+' · km/h · 상한 포함',`시속 30km 이하는 자율주행모드 ${slow}/${ads}건, 일반주행모드 ${raw.s23Info[0]}/${general}건입니다.`),
  table('domestic-damage','파손정도별 집계',['파손정도','자율차','상대차'],raw.lossLInfo.map((x,i)=>[x,raw.lossVInfo[i],raw.lossV2Info[i]]),n,`자율차 합계는 ${sum(raw.lossVInfo)}건, 상대차 합계는 ${otherDamage}건입니다. 상대차 값이 없는 사례의 피해 여부는 추정하지 않았습니다.`),
  pair('domestic-injuries','인명피해 유무 · 별도 집계',['피해 없음','피해 있음'],raw.trafV2Info,raw.trafVInfo,n+` · 표 합계 ${injury}건`,`‘피해 있음’은 자율모드 ${raw.trafV2Info[1]}/${sum(raw.trafV2Info)}건, 일반모드 ${raw.trafVInfo[1]}/${sum(raw.trafVInfo)}건입니다. 사고 ${total}건과 분모가 다르므로 별도로 표시합니다.`),
  table('domestic-exposure','운행대수와 10만 km당 사고 건수 · 공시값',['연도','운행대수','자율주행(건/10만 km)','일반주행(건/10만 km)'],raw.yearsInfo.map((y,i)=>[y,raw.fleetInfo[i],raw.per10kInfoV1[i],raw.per10kInfoV2[i]]),n+' · 2026년 사고 9월 · 운행거리 6월 기준','공식 표제는 100,000km, 차트 코드 주석은 10,000km로 단위가 다릅니다. 연도별 원문 값을 표시하고 사고율 비교는 보류합니다.'),
  table('domestic-highlights','자율주행모드 주요 특징',['항목','건수','분모','구성비'],DOMESTIC.highlights.map(x=>[x.label,x.count,ads,x.pct]),n+' · 같은 사고가 여러 항목에 포함될 수 있음','서로 다른 표에서 뽑은 지표입니다. 네 비율을 합산하지 않습니다.'),
  pair('domestic-speed-detail','기록 속도 세부 분포 · km/h',fineSpeed.labels,fineSpeed.ads,fineSpeed.general,n+' · 공개 속도 입력값 재집계',`자율주행 중 0km/h는 ${fineSpeed.ads[0]}건, 1~30km/h는 ${a.moving}건입니다. 속도 중앙값은 자율 ${fineSpeed.median.ads}km/h, 일반 ${fineSpeed.median.general}km/h입니다.`),
  compare('domestic-regions','충돌부위 · 방향별 합계',parts,`모서리를 포함한 전면부는 자율주행 ${a.regions[0]}건(${ratio(a.regions[0],ads)}), 일반주행 ${g.regions[0]}건(${ratio(g.regions[0],general)})입니다.`),
  compare('domestic-contact','충돌부위 · 세부 위치',contact,`자율주행모드의 전방 좌우 모서리 충돌은 ${a.corners}건입니다. 충돌부위만으로 사고 원인이나 과실을 판단할 수 없습니다.`,[5,0,4,3,2,7,1,6,8,10,9]),
  compare('domestic-roads','도로 형태별 사고',road,`교차로 내·부근·횡단보도에서 자율주행 사고 ${a.junction}건이 발생했습니다. 교차로 통과 횟수는 반영하지 않았습니다.`,[6,3,2,1,4,5,7,0]),
  table('domestic-intersection','교차로 비중과 분모의 차이',['운행모드','교차로 관련','전체 대비','기타·불명 제외 후'],
   [[a,'자율주행'],[g,'일반주행']].map(([v,name])=>[name,v.junction,`${v.junction}/${v.total} (${ratio(v.junction,v.total)})`,`${v.junction}/${v.known} (${ratio(v.junction,v.known)})`]),derived,'기타·불명 건수가 운행모드별로 달라 분모를 두 가지로 표시합니다.'),
  compare('domestic-target','충돌대상과 승객상해 유형',target,`승객상해 유형은 총 ${target.all[4]}건이며 자율주행모드에서 ${a.passenger}건입니다. 피해 인원이나 내부충돌과의 중복 여부는 확인되지 않습니다.`,[0,3,4,1,2,5]),
  {...table('domestic-movement','사고 직전 차량 거동 · 전체',['거동','건수','전체 대비'],movement.labels.map((label,i)=>[label,movement.all[i],ratio(movement.all[i],total)]),n+' · 전 운행모드 합계',`직진은 ${movement.all[0]}건입니다. 정차와 정지는 위원회의 분류를 유지했습니다.`),charts:movement.charts},
  {...table('domestic-direction','사고 직전 거동별 충격방향 · 전체',['충격방향',...movement.labels.slice(0,3)],
   [...direction.labels.map((label,i)=>[label,...direction.groups.map(group=>group[i])]),['방향표와의 차이',...direction.unallocated],['거동별 합계',...movement.all.slice(0,3)]],
   n+' · 전 운행모드 합계 · 차이는 특정 방향에 배분하지 않음',
   '직진 86건 중 83건, 정차 25건 중 23건, 차로변경 24건 중 24건에 충격방향이 표시됩니다.'),charts:direction.charts},
  table('domestic-limits','두 가지 이상 조건을 만족할 수 있는 범위',['조건','최소 건수','최대 건수','최소 비중'],
   DOMESTIC.limits.map(v=>[v.label,v.min,v.max,ratio(v.min,ads)]),
   `자율주행 ${ads}건 · 저속은 0~30km/h · 하한과 상한은 계산값`,
   '사고별 연결 정보가 없어 정확한 교집합은 알 수 없습니다. 조건별 합계로 가능한 범위만 계산했습니다.'),
  table('domestic-comparison','한국과 미국의 분석 범위',['구분','한국 자율주행모드','미국 SGO 기존 표본'],[
   ['기간','2022년~2026년 9월','2026년 발생 · 12월 15일 자료'],
   ['대상',`모든 유형 ${ads}건`,`주차장 제외 차대차 ${usSample.total}건`],
   ['관찰한 특징',`전면부 ${a.regions[0]}건 · ${ratio(a.regions[0],ads)}`,`후면만 기재 ${usSample.rear}건 · ${ratio(usSample.rear,usSample.total)}`],
   ['검토할 상황','전방 모서리 접촉과 교차로 진입','정지·감속 시 후방 접근']
  ],'한국 사고조사위원회 · 미국 SGO 기존 검토 표본 고정 · 미국 필터와 별도',
   `국내 차대차 ${a.cars}건만의 부위별 통계가 공개되지 않았습니다. 두 표본으로 국가별 위험도와 우열을 비교할 수 없습니다.`)
 ];
 return figures.map(f=>({...f,dense:f.rows?.length>=9,sourceUrls:f.id==='domestic-comparison'?[DOMESTIC.sourceUrl,'https://www.nhtsa.gov/laws-regulations/standing-general-order-crash-reporting']:(f.charts||[]).map(sourceChart)}));
}

// Each CSV row represents one published or computed table entry, never an inferred accident record.
export function domesticDetailRows(){
 return domesticFigures().filter(f=>f.kind==='table').flatMap(f=>f.rows.map(row=>({
  표:f.title,항목:row[0],...Object.fromEntries([1,2,3].flatMap(i=>[[`열${i}`,f.columns[i]||''],[`값${i}`,row[i]??'']])),
  집계기준:f.note,해석:f.insight,출처:f.sourceUrls.join(' | ')||DOMESTIC.sourceUrl,확인일:checked
 })));
}
