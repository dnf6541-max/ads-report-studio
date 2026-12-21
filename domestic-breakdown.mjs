// AVAIB, 2026-09 edition. Source order in each published chart is preserved.
// These marginals have no common record key. Never pair entries by array index across charts.
export const sourceChart = id => `https://avaib.katri.or.kr/common/images/summary/202609/${String(id).padStart(2,'0')}.png`;
export const sum = xs => xs.reduce((s,x)=>s+x,0);
export const share = (value,base) => base ? (100*value/base).toFixed(1)+'%' : '—';
const subtract = (all,part) => all.map((n,i)=>n-part[i]);
const split = (labels,all,ads,charts) => ({labels,all,ads,general:subtract(all,ads),charts});
export const contact=split(
 ['전방 중앙','후방 중앙','우측면','좌측면','우측 전방','좌측 전방','우측 후방','좌측 후방','내부충돌','충돌 없음','상부'],
 [12,53,14,13,58,44,16,14,13,1,3],[1,21,7,3,23,26,4,5,11,0,1],[5,6]);
export const target=split(
 ['차대차','차대이륜차','차대보행자','차량단독','승객상해','기타'],
 [164,9,3,52,10,3],[64,6,2,18,10,2],[7,8]);
export const road=split(
 ['기타·불명','교차로 횡단보도 내','교차로 부근','교차로 내','교량','지하차도','일반도로','고가도로'],
 [44,11,27,32,4,5,115,3],[2,8,15,22,3,3,48,1],[9]);
export const speed={
 labels:['0','1~10','11~30','31~50','51~70','71~90','90 초과'],
 // Recounted the individual integer speed inputs of the official speed chart.
 ads:[24,31,30,16,1,0,0],general:[36,60,29,9,4,1,0],median:{ads:10,general:5}
};
speed.all=speed.ads.map((n,i)=>n+speed.general[i]);
export const movement={
 labels:['직진','정차','차로변경','감속','정지','주차 중','후진','우회전','좌회전','유턴'],
 all:[86,25,24,27,21,5,24,20,7,2],charts:[1]
};
export const direction={
 labels:['좌측 후방','우측 후방','좌측 전방','우측 전방','좌측면','우측면','후방 중앙','전방 중앙'],
 // Only these three pre-crash movements have a published direction breakdown (all modes).
 groups:[[3,5,21,27,8,10,2,7],[1,2,3,4,3,0,10,0],[3,3,5,7,1,5,0,0]],
 charts:[2,3,4]
};
direction.unallocated=direction.groups.map((group,i)=>movement.all[i]-sum(group));

// Fixed original 2026 SGO review sample. Regenerated from reviewRows() in the regression check.
export const usSample={total:790,front:202,rear:449,side:117,mixed:20,unknown:2};
export const modes=['ads','general','all'];
export const labels={ads:'자율주행',general:'일반주행',all:'전체'};
export const regionLabels=['전면부','후면부','측면부','내부충돌','상부·충돌 없음'];
export function profile(mode){
 const parts=contact[mode],roads=road[mode],speeds=speed[mode],objects=target[mode];
 const total=sum(parts),corners=parts[4]+parts[5];
 const regions=[parts[0]+corners,parts[1]+parts[6]+parts[7],parts[2]+parts[3],parts[8],parts[9]+parts[10]];
 const junction=sum(roads.slice(1,4)),known=total-roads[0],moving=speeds[1]+speeds[2];
 return {mode,total,parts,regions,corners,junction,known,moving,slow:moving+speeds[0],passenger:objects[4],cars:objects[0]};
}
export const profiles=Object.fromEntries(modes.map(k=>[k,profile(k)]));
export function highlights(mode='ads'){
 const v=profiles[mode];
 return [['30 km/h 이하',v.slow],['전방 양 모서리',v.corners],['교차로 관련',v.junction],['승객상해 유형',v.passenger]]
  .map(([label,count])=>({label,count,pct:share(count,v.total)}));
}
// Sharp counts consistent with the published marginals. No independence assumption.
export function bounds(counts,n){
 return {min:Math.max(0,sum(counts)-(counts.length-1)*n),max:Math.min(...counts)};
}
export function jointLimits(raw){
 const {total,slow,corners,junction}=profiles.ads;
 const clear=raw.weatherVInfo[0],day=sum(raw.hourV2Info.slice(3,6));
 return [
  ['맑음 · 저속',[clear,slow]],['09~18시 · 저속',[day,slow]],
  ['맑음 · 09~18시 · 저속',[clear,day,slow]],
  ['전방 모서리 · 저속',[corners,slow]],['교차로 관련 · 저속',[junction,slow]]
 ].map(([label,counts])=>({label,counts,...bounds(counts,total)}));
}
