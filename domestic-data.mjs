import raw from './domestic-values.mjs?v=20261221.5';
const sum=xs=>xs.reduce((s,x)=>s+x,0);
const ratio=(v,n)=>(100*v/n).toFixed(1)+'%';
const total=sum(raw.accInfo),ads=sum(raw.modeVInfo),general=sum(raw.modeV2Info);
const slow=raw.s24Info[0],midday=raw.hourV2Info[3]+raw.hourV2Info[4],clear=raw.weatherVInfo[0];
const injury=sum(raw.trafV2Info)+sum(raw.trafVInfo),otherDamage=sum(raw.lossV2Info);
const annual=raw.yearsInfo.map((year,i)=>({year,count:raw.accInfo[i],ads:raw.modeVInfo[i],general:raw.modeV2Info[i]}));
const latest=annual.at(-1);
const checked='2026-12-21',period='2022년~2026년 9월';
export const DOMESTIC={
 title:'국내 자율주행차 사고현황 및 운행 특성',
 source:'자율주행자동차 사고조사위원회 · 사고통계',
 sourceUrl:'https://avaib.katri.or.kr/web/cntnts/selectContents.do?cntnts_id=CNTS000040',
 checked,period,annual,total,ads,general,slow,injury,otherDamage,raw,
 adsPct:ratio(ads,total),slowPct:ratio(slow,ads),
 recent:`2026년 1~9월 ${latest.count}건 중 자율주행모드 ${latest.ads}건, 일반주행모드 ${latest.general}건`
};
export function domesticInsights(){
 return {title:'국내 사고에서 확인한 운행 특성',
  note:`운행량에 따라 건수가 달라질 수 있습니다. 인명피해 표는 합계 ${injury}건으로 별도 집계했습니다.`,
  items:[
   ['2026년 1~9월',`올해 9월까지 ${latest.count}건이 접수됐습니다. 자율주행모드와 일반주행모드가 각각 ${latest.ads}건입니다. 지난해 연간 집계는 ${annual.at(-2).count}건입니다.`],
   ['자율주행모드의 저속 사고',`자율주행모드 ${ads}건 중 시속 30km 이하가 ${slow}건(${ratio(slow,ads)})입니다. 정차와 저속 이동은 이 표에서 구분되지 않습니다.`],
   ['시간대와 날씨',`자율주행모드 사고 중 09~15시 구간은 ${midday}건(${ratio(midday,ads)}), 맑은 날은 ${clear}건(${ratio(clear,ads)})입니다. 두 조건은 서로 겹칠 수 있습니다.`]
 ]};
}
const pairs=[
 ['mode',raw.modeVInfo,raw.modeV2Info],['hour',raw.hourV2Info,raw.hourVInfo],
 ['month',raw.monthV2Info,raw.monthVInfo],['season',raw.seasonVInfo,raw.seasonV2Info],
 ['weather',raw.weatherVInfo,raw.weatherV2Info],['speed',raw.s24Info,raw.s23Info]
];
export function domesticAudit(){
 return pairs.map(([name,a,b])=>({name,ads:sum(a),general:sum(b),
  ok:ads+general===total&&a.length===b.length&&sum(a)===ads&&sum(b)===general&&
    (name!=='mode'||annual.every(y=>y.ads+y.general===y.count))}));
}
export function domesticFigures(){
 const n=`공식 집계 ${period} · ${checked} 확인 · 미국 필터와 별도`;
 const bar=(id,title,items,denominator,insight)=>({id,tab:'domestic',kind:'bar',title,items,denominator,note:n,insight});
 const table=(id,title,columns,rows,note,insight)=>({id,tab:'domestic',kind:'table',title,columns,rows,note,insight});
 const pair=(id,title,labels,a,b,note,insight)=>table(id,title,['구분','자율모드','일반모드','합계'],labels.map((x,i)=>[x,a[i],b[i],a[i]+b[i]]),note,insight);
 const speed=['30 이하','30 초과–50 이하','50 초과–70 이하','70 초과–90 이하','90 초과'];
 return [
  bar('domestic-years','국내 연도별 사고건수',annual.map(x=>({label:String(x.year),count:x.count})),null,`누적 ${total}건입니다. 2026년 ${latest.count}건은 1~9월 집계로 이전 연도와 기간이 다릅니다.`),
  bar('domestic-ads','국내 운행모드별 사고 구성',[{label:'자율주행모드',count:ads},{label:'일반주행모드',count:general}],total,`전체 ${total}건 중 자율주행모드는 ${ads}건(${DOMESTIC.adsPct})입니다. 모드별 주행거리는 반영하지 않았습니다.`),
  bar('domestic-speed','자율주행모드 사고 속도',speed.map((x,i)=>({label:x+' km/h',count:raw.s24Info[i]})),ads,`자율주행모드 ${ads}건 중 ${slow}건(${DOMESTIC.slowPct})이 시속 30km 이하에서 발생했습니다.`),
  pair('domestic-mode-years','연도별 운행모드',raw.yearsInfo,raw.modeVInfo,raw.modeV2Info,n,DOMESTIC.recent+'입니다.'),
  pair('domestic-hours','시간대별 사고건수',['00–03','03–06','06–09','09–12','12–15','15–18','18–21','21–24'],raw.hourV2Info,raw.hourVInfo,n,`자율주행모드 중 09~15시 구간에 ${midday}건(${ratio(midday,ads)})이 발생했습니다. 시간대별 운행량은 반영하지 않았습니다.`),
  pair('domestic-months','월별 사고건수 · 같은 달 누적',Array.from({length:12},(_,i)=>(i+1)+'월'),raw.monthV2Info,raw.monthVInfo,n,'여러 해의 같은 달을 합산했습니다. 1~9월은 5개 연도, 10~12월은 4개 연도가 포함됩니다.'),
  pair('domestic-seasons','계절별 사고건수',['봄','여름','가을','겨울'],raw.seasonVInfo,raw.seasonV2Info,n,`자율주행모드 ${ads}건 중 여름은 ${raw.seasonVInfo[1]}건입니다. 계절별 운행량과 집계기간에 차이가 있습니다.`),
  pair('domestic-weather','날씨별 사고건수',raw.weatherLInfo,raw.weatherVInfo,raw.weatherV2Info,n,`맑은 날은 자율주행모드 ${ads}건 중 ${clear}건(${ratio(clear,ads)})입니다. 날씨별 운행량은 반영하지 않았습니다.`),
  pair('domestic-speed-modes','속도대별 운행모드',['≤30','30–50','50–70','70–90','>90'],raw.s24Info,raw.s23Info,n+' · km/h · 상한 포함',`시속 30km 이하는 자율주행모드 ${slow}/${ads}건, 일반주행모드 ${raw.s23Info[0]}/${general}건입니다.`),
  table('domestic-damage','파손정도별 집계',['파손정도','자율차','상대차'],raw.lossLInfo.map((x,i)=>[x,raw.lossVInfo[i],raw.lossV2Info[i]]),n,`자율차 합계는 ${sum(raw.lossVInfo)}건, 상대차 합계는 ${otherDamage}건입니다. 상대차 값이 없는 사례의 피해 여부는 추정하지 않았습니다.`),
  pair('domestic-injuries','인명피해 유무 · 별도 집계',['피해 없음','피해 있음'],raw.trafV2Info,raw.trafVInfo,n+` · 표 합계 ${injury}건`,`‘피해 있음’은 자율모드 ${raw.trafV2Info[1]}/${sum(raw.trafV2Info)}건, 일반모드 ${raw.trafVInfo[1]}/${sum(raw.trafVInfo)}건입니다. 사고 ${total}건과 분모가 다르므로 별도로 표시합니다.`),
  table('domestic-exposure','운행대수·거리당 사고값 · 원문 별도 표시',['연도','운행대수','자율모드 값','일반모드 값'],raw.yearsInfo.map((y,i)=>[y,raw.fleetInfo[i],raw.per10kInfoV1[i],raw.per10kInfoV2[i]]),n+' · 2026년 운행거리 6월 기준','공식 표제는 100,000km, 차트 코드 주석은 10,000km로 단위가 다릅니다. 연도별 원문 값을 표시하고 사고율 비교는 보류합니다.')
 ];
}
