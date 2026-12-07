import {CAR,MOVEMENT,value,pct,countBy} from './analysis.mjs?v=20261203.02';
import censusReference from './collision-census-reference.mjs?v=20261207.02';

// Reported contact locations and pre-crash states only. Narrative is never an input.
export const STRUCTURED_RULE_VERSION='2026-12-07.1';
export const SITUATION_RULE_VERSION='2026-12-07.5';
export const REAR_END_NOTE='후미추돌: ADS 정지·직진 + 상대차 직진 + ADS 후면–상대 전면의 단일 접촉 조합. ADS 차량 기준의 보고항목 표시명.';
export const REAR_END_TYPE_KEY='rear_end_straight_stopped';
export const REAR_END_MERGE_NOTE='정지 중·직진 중 후미추돌은 직진·정지 중 후미추돌로 합산. 상대차 직진과 ADS 후면–상대 전면이 함께 기재된 경우만 포함하며 세부 움직임은 보존.';
const rearEndDetailKeys=new Set(['Stopped','Proceeding Straight'].map(s=>JSON.stringify(['R_F',s,'Proceeding Straight'])));
export const HEATMAP_NOTE='가로축: ADS 사고 전 움직임 · 세로축: 상대차 사고 전 움직임. 접촉부위가 불명·복수인 보고도 포함하여 각 보고를 한 칸에 집계. 비율은 선택한 기준(전체 사고 또는 표시된 사고)을 분모로 계산. 기타 선택과 무관하게 보고된 움직임을 집계하며, 미기재·미상·기타 신고값을 구분합니다.';
export const MOVEMENT_DEFINITIONS={Merging:'합류(다른 도로에서): 다른 도로에서 현재 도로로 합쳐 들어오는 움직임.', 'Entering Traffic':'도로 진입(주차장 등에서): 주차장·건물 진출입로 등 도로가 아닌 공간에서 도로로 들어오는 움직임.',Parked:'주차(Parked): 사고 당시 주차 상태로 보고됨. 주차장에만 한정되지 않습니다.',Stopped:'정지(Stopped): 멈춰서 움직이지 않는 상태로 보고됨. 도로 위에만 한정되지 않으며, 장소는 Roadway Type에서 별도로 확인합니다.','Parking Maneuver':'주차 조작(Parking Maneuver): 전진·후진·평행주차 등 주차 공간으로 들어가는 움직임. 주차를 마친 Parked와 구분합니다.',LeftOrRightTurn:'회전: 좌회전과 우회전을 합친 표시 항목. 유턴은 별도로 유지하며 원자료의 회전 방향은 보존합니다.'};
export const HEATMAP_STORAGE='ads-movement-heatmap-selection-v2';
export const LEGACY_HEATMAP_STORAGE='ads-movement-heatmap-selection-v1';
export const HEATMAP_TURN_KEY='LeftOrRightTurn';
const heatmapTurns=['Making Left Turn','Making Right Turn'];
export function heatmapSelection(filter={}){
 return {...Object.fromEntries(['heatmapExcludeX','heatmapExcludeY','heatmapExcludeCells'].map(k=>[k,Array.isArray(filter?.[k])?[...new Set(filter[k].filter(x=>typeof x==='string'))]:[]])),heatmapMergeTurns:filter?.heatmapMergeTurns!==false,heatmapPercentBasis:filter?.heatmapPercentBasis==='visible'?'visible':'all'};
}
export function heatmapRatio(h){
 const visible=h.selection?.heatmapPercentBasis==='visible';
 return {key:visible?'visible':'all',label:visible?'표시된 사고 대비':'전체 사고 대비',denominator:visible?(h.visibleTotal??h.total):h.total};
}
export function heatmapPercent(count,h){
 const {denominator}=heatmapRatio(h);return denominator?pct(count,denominator)+'%':'—';
}
// Exclusions are always stored against the original axes, even in merged view.
export function heatmapCellKeys(key){
 try{const pair=JSON.parse(key);if(!Array.isArray(pair)||pair.length!==2||!pair.every(x=>typeof x==='string'))return [];
 const expand=k=>k===HEATMAP_TURN_KEY?heatmapTurns:[k];return expand(pair[0]).flatMap(x=>expand(pair[1]).map(y=>JSON.stringify([x,y])));
 }catch{return [];}
}
export function heatmapSelectionNote(h){
 const ratio=heatmapRatio(h);
 return `전체 자동차 상대 ${h.total}건 · 히트맵 표시 ${h.visibleTotal??h.total}건 · 제외 ${h.excludedTotal||0}건 · 비율 기준: ${ratio.label}, 분모 ${ratio.denominator}건.${ratio.denominator?'':' 비율 산출 대상 없음.'} ${h.selection?.heatmapMergeTurns?'회전은 좌·우회전 합계이며 유턴은 별도. 기존 제외 조건을 적용한 뒤 합산합니다. ':''}제외와 비율 기준은 히트맵·관련 내보내기에만 적용하며, 원자료와 다른 분석은 유지합니다.`;
}
export const MOVEMENT_MERGE_NOTE='통과·추월(Passing)과 차로변경(Changing Lanes)은 통과·차로변경으로 합산. 원자료 값은 그대로 보존.';
export const USER_OTHER_KEY='user_other';
export const USER_OTHER_LABEL='기타 (사용자 선택)';
export const otherSituationKeys=f=>Array.isArray(f?.collisionOtherKeys)?[...new Set(f.collisionOtherKeys.filter(x=>typeof x==='string'))]:[];
export const COLLISION_BASES={structured:'접촉부위·움직임 우선',legacy:'기존 원문 대조 기준'};
export const collisionBasis=f=>f?.collisionBasis==='legacy'?'legacy':'structured';
export const FACE_LABELS={F:'전면',S:'측면',R:'후면'};
export const AREA_LABELS={'Front Left':'좌전부',Front:'전면','Front Right':'우전부',Left:'좌측면',Right:'우측면','Rear Left':'좌후부',Rear:'후면','Rear Right':'우후부',Top:'상부',Bottom:'하부',Unknown:'불명'};
const areaFaces={'Front Left':'F',Front:'F','Front Right':'F',Left:'S',Right:'S','Rear Left':'R',Rear:'R','Rear Right':'R',Top:'V',Bottom:'V'};
export const PAIR_LABELS=Object.fromEntries(['F','S','R'].flatMap(s=>['F','S','R'].map(c=>[`${s}_${c}`,`ADS ${FACE_LABELS[s]}–상대 ${FACE_LABELS[c]}`])));
// Plain display names only: keys, source fields and aggregation rules stay unchanged.
// Every display name is from the ADS vehicle's perspective, never the counterpart's.
export const CONTACT_TITLES={F_F:'전면끼리 접촉',F_S:'전면·측면 접촉',F_R:'전면·후면 접촉',S_F:'측면·전면 접촉',S_S:'측면끼리 접촉',S_R:'측면·후면 접촉',R_F:'후면·전면 접촉',R_S:'후면·측면 접촉',R_R:'후면끼리 접촉'};
export const CONTACT_CLASSES={...Object.fromEntries(Object.entries(PAIR_LABELS).map(([key,pair])=>[key,`${CONTACT_TITLES[key]} (${pair})`])),multiple:'복수 방향의 접촉부위',vertical:'상·하부 포함 접촉',insufficient:'한쪽 이상 접촉부위 불명',field_conflict:'부위 체크값 상충·미지원'};
export const STRUCTURED_NOTE='사고 유형은 ADS 상태와 상대차 움직임으로 구분하고 괄호에 양측 접촉부위를 표시합니다. 직진·정지 중 후미추돌은 합산하되 세부 움직임은 보존합니다. 움직임·부위가 부족하면 접촉 정보만 보존. 같은 전면–후면 접촉도 상대차 후진·ADS 직진 등으로 구분하며 추돌로 일괄 치환하지 않습니다. 보고항목 기준이며 충돌 순서·각도·과실은 미확정. Narrative는 참고자료.';
const vehicleMovements=new Set(Object.keys(MOVEMENT).filter(k=>!k.startsWith('NM ')&&!['Other, see Narrative','Unknown'].includes(k)));
export function reportedContact(r,who){
 const prefix=`${who} Contact Area - `;
 const areas=Object.keys(r.raw||{}).filter(k=>k.startsWith(prefix)&&value(r.raw,k).toUpperCase()==='Y').map(k=>k.slice(prefix.length));
 const known=areas.filter(a=>areaFaces[a]),faces=[...new Set(known.map(a=>areaFaces[a]))];
 const unknown=areas.includes('Unknown'),unsupported=areas.filter(a=>!areaFaces[a]&&a!=='Unknown');
 const conflict=unsupported.length>0||(unknown&&known.length>0);
 return {areas,faces,unknown,unsupported,conflict,available:known.length>0&&!conflict,label:areas.map(a=>AREA_LABELS[a]||a).join(' · ')||'미기재'};
}
export function reportedMovement(r,who){
 const raw=value(r.raw,`${who} Pre-Crash Movement`),known=vehicleMovements.has(raw);
 const merged=['Passing','Changing Lanes'].includes(raw);
 return {raw,known,groupKey:merged?'PassingOrChangingLanes':raw,label:merged?'통과·차로변경':known?MOVEMENT[raw]:raw==='Other, see Narrative'?'기타로 신고':raw==='Unknown'?'미상으로 신고':raw.startsWith('NM ')?'자동차와 맞지 않는 행동 코드':raw?'미지원 행동값':'미기재'};
}
export function movementSituationTitle(sv,cp,contactKey=''){
 if(!sv.known||!cp.known)return '';
 if(contactKey==='R_F'&&['Stopped','Proceeding Straight'].includes(sv.raw)&&cp.raw==='Proceeding Straight')return `${sv.label} 중 후미추돌`;
 if((sv.groupKey||sv.raw)===(cp.groupKey||cp.raw)){
  if(sv.raw==='Stopped')return '양측 정지 상태 접촉';
  if(sv.raw==='Parked')return '양측 주차 상태 접촉';
  return `양측 ${sv.label} 중 접촉`;
 }
 if(['Stopped','Parked'].includes(cp.raw))return `${sv.label} 중 ${cp.label} 상대차 접촉`;
 return `${sv.label} 중 상대차 ${cp.label} ${cp.raw==='Backing'?'충돌':'접촉'}`;
}
export function structuredCollision(r){
 if(!CAR.has(r.counterpart))return null;
 const sv=reportedContact(r,'SV'),cp=reportedContact(r,'CP'),svMovement=reportedMovement(r,'SV'),cpMovement=reportedMovement(r,'CP');
 let key;
 if(sv.conflict||cp.conflict)key='field_conflict';
 else if(!sv.available||!cp.available)key='insufficient';
 else if(sv.faces.includes('V')||cp.faces.includes('V'))key='vertical';
 else if(sv.faces.length!==1||cp.faces.length!==1)key='multiple';
 else key=`${sv.faces[0]}_${cp.faces[0]}`;
 const single=Object.hasOwn(PAIR_LABELS,key),movementsKnown=svMovement.known&&cpMovement.known,complete=single&&movementsKnown;
 const title=complete?movementSituationTitle(svMovement,cpMovement,key):CONTACT_TITLES[key]||CONTACT_CLASSES[key],contactLabel=PAIR_LABELS[key]||'';
 return {key,label:contactLabel?`${title} (${contactLabel})`:title,title,contactLabel,contactClass:CONTACT_CLASSES[key],single,movementsKnown,complete,sv,cp,svMovement,cpMovement,
  motionLabel:`ADS ${svMovement.label} / 상대 ${cpMovement.label}`,ruleVersion:STRUCTURED_RULE_VERSION,situationRuleVersion:SITUATION_RULE_VERSION};
}
export function structuredSummary(rows){
 const details=rows.filter(r=>CAR.has(r.counterpart)).map(r=>({r,c:structuredCollision(r)}));
 const counts=countBy(details,x=>x.c.key,Object.keys(CONTACT_CLASSES)).map(x=>({...x,label:CONTACT_CLASSES[x.key],title:CONTACT_TITLES[x.key]||CONTACT_CLASSES[x.key],contactLabel:PAIR_LABELS[x.key]||''}));
 const pairs=counts.filter(x=>PAIR_LABELS[x.key]).sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key));
 const single=details.filter(x=>x.c.single).length,complete=details.filter(x=>x.c.complete).length;
 const combinations=new Map();
 for(const {r,c}of details){
  const item=situationFromCollision(c),k=item.key;
  if(!combinations.has(k))combinations.set(k,{...item,count:0,ids:[],svSources:[],cpSources:[]});
  const group=combinations.get(k);group.count++;group.ids.push(r.id);
  if(!group.svSources.includes(c.svMovement.raw))group.svSources.push(c.svMovement.raw);
  if(!group.cpSources.includes(c.cpMovement.raw))group.cpSources.push(c.cpMovement.raw);
 }
 const situations=[...combinations.values()].sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key));
 const movements=situations.filter(x=>x.complete);
 return {details,total:details.length,counts,pairs,single,complete,movementMissing:single-complete,remaining:details.length-single,movements,situations};
}
export function situationFromCollision(c){
 const contactKey=c.single?c.key:[c.key,[...c.sv.areas].sort(),[...c.cp.areas].sort()];
 const key=JSON.stringify([contactKey,c.svMovement.groupKey,c.cpMovement.groupKey]);
 const title=c.movementsKnown?movementSituationTitle(c.svMovement,c.cpMovement,c.key):`ADS ${c.svMovement.label} / 상대 ${c.cpMovement.label}`;
 const contactLabel=c.contactLabel||`ADS ${c.sv.label}–상대 ${c.cp.label}`;
 return {key,title,label:`${title} (${contactLabel})`,compactTitle:title.includes('후미추돌')?title:`${c.svMovement.label} / 상대 ${c.cpMovement.label}`,contactLabel,contact:contactLabel,sv:c.svMovement.label,cp:c.cpMovement.label,complete:c.complete,quality:c.complete?'양측 부위·움직임 기재':c.single?'움직임 정보 제한':CONTACT_CLASSES[c.key]};
}
export function movementHeatmap(summary,filter={}){
 const x=new Map(),y=new Map(),observed=new Map();
 const axis=(map,m)=>{
  if(!map.has(m.groupKey))map.set(m.groupKey,{key:m.groupKey,label:(!m.known&&m.raw&&!['Unknown','Other, see Narrative'].includes(m.raw))?`${m.label} (${m.raw})`:m.label,known:m.known,total:0,sources:[]});
  const a=map.get(m.groupKey);a.total++;if(!a.sources.includes(m.raw))a.sources.push(m.raw);
 };
 for(const {r,c} of summary.details){
  axis(x,c.svMovement);axis(y,c.cpMovement);
  const key=JSON.stringify([c.svMovement.groupKey,c.cpMovement.groupKey]);
  if(!observed.has(key))observed.set(key,{key,xKey:c.svMovement.groupKey,yKey:c.cpMovement.groupKey,count:0,ids:[],rearEndCount:0,xSources:[],ySources:[]});
  const cell=observed.get(key);cell.count++;cell.ids.push(r.id);if(!cell.xSources.includes(c.svMovement.raw))cell.xSources.push(c.svMovement.raw);if(!cell.ySources.includes(c.cpMovement.raw))cell.ySources.push(c.cpMovement.raw);if(c.title.includes('후미추돌'))cell.rearEndCount++;
 }
 const sort=(a,b)=>Number(b.known)-Number(a.known)||b.total-a.total||a.key.localeCompare(b.key);
 const xAxis=[...x.values()].sort(sort),yAxis=[...y.values()].sort(sort);
 const cells=yAxis.flatMap(yy=>xAxis.map(xx=>{
  const key=JSON.stringify([xx.key,yy.key]);return {...(observed.get(key)||{key,xKey:xx.key,yKey:yy.key,count:0,ids:[],rearEndCount:0,xSources:[],ySources:[]}),xLabel:xx.label,yLabel:yy.label,xTotal:xx.total,yTotal:yy.total};
 }));
 const selection=heatmapSelection(filter),excludeX=new Set(selection.heatmapExcludeX),excludeY=new Set(selection.heatmapExcludeY),excludeCells=new Set(selection.heatmapExcludeCells);
 const displayed=cells.filter(c=>!excludeX.has(c.xKey)&&!excludeY.has(c.yKey)&&!excludeCells.has(c.key));
 const visibleTotal=displayed.reduce((n,c)=>n+c.count,0),axisTotal=(axes,key)=>axes.map(a=>({...a,sourceTotal:a.total,total:displayed.filter(c=>c[key]===a.key).reduce((n,c)=>n+c.count,0)}));
 const result={xAxis:axisTotal(xAxis.filter(a=>!excludeX.has(a.key)),'xKey'),yAxis:axisTotal(yAxis.filter(a=>!excludeY.has(a.key)),'yKey'),allXAxis:xAxis,allYAxis:yAxis,cells:displayed,total:summary.total,visibleTotal,excludedTotal:summary.total-visibleTotal,selection,excludedCells:cells.filter(c=>excludeCells.has(c.key)).map(({key,xLabel,yLabel,count})=>({key,xLabel,yLabel,count})),maxCount:Math.max(0,...displayed.map(c=>c.count)),rearEndTotal:displayed.reduce((n,c)=>n+c.rearEndCount,0)};
 result.denominator=heatmapRatio(result).denominator;
 return selection.heatmapMergeTurns?mergeHeatmapTurns(result):result;
}
function mergeHeatmapTurns(h){
 const displayKey=k=>heatmapTurns.includes(k)?HEATMAP_TURN_KEY:k;
 const mergeAxis=axes=>{
  const groups=new Map();for(const a of axes){const key=displayKey(a.key);if(!groups.has(key))groups.set(key,{...a,key,label:key===HEATMAP_TURN_KEY?'회전':a.label,total:0,sourceTotal:0,sources:[]});const g=groups.get(key);g.total+=a.total;g.sourceTotal+=a.sourceTotal;g.sources=[...new Set([...g.sources,...a.sources])];}
  return [...groups.values()].sort((a,b)=>Number(b.known)-Number(a.known)||b.sourceTotal-a.sourceTotal||a.key.localeCompare(b.key));
 };
 const xAxis=mergeAxis(h.xAxis),yAxis=mergeAxis(h.yAxis),cells=new Map();
 for(const c of h.cells){
  const xKey=displayKey(c.xKey),yKey=displayKey(c.yKey),key=JSON.stringify([xKey,yKey]);
  if(!cells.has(key)){const x=xAxis.find(a=>a.key===xKey),y=yAxis.find(a=>a.key===yKey);cells.set(key,{key,xKey,yKey,xLabel:x.label,yLabel:y.label,xTotal:x.total,yTotal:y.total,count:0,ids:[],rearEndCount:0,xSources:[],ySources:[]});}
  const cell=cells.get(key);cell.count+=c.count;cell.ids.push(...c.ids);cell.rearEndCount+=c.rearEndCount;cell.xSources=[...new Set([...cell.xSources,...c.xSources])];cell.ySources=[...new Set([...cell.ySources,...c.ySources])];
 }
 const displayed=[...cells.values()];return {...h,xAxis,yAxis,cells:displayed,maxCount:Math.max(0,...displayed.map(c=>c.count))};
}
export function heatmapDataRows(f){
 const ratio=heatmapRatio(f),share=n=>({분모:ratio.denominator,구성비:ratio.denominator?pct(n,ratio.denominator):'',전체대비구성비:f.total?pct(n,f.total):''});
 const summary={비율기준:ratio.label,비율기준코드:ratio.key,전체자동차상대건수:f.total,히트맵표시건수:f.visibleTotal??f.total,히트맵제외건수:f.excludedTotal||0,제외항목코드:JSON.stringify(f.selection||heatmapSelection()),기준:heatmapSelectionNote(f)+' '+HEATMAP_NOTE};
 if(!f.cells.length)return [{항목:'표시 항목 없음',건수:0,...share(0),보고번호:'',...summary}];
 return f.cells.map(c=>({ADS움직임:c.xLabel,상대차량움직임:c.yLabel,ADS움직임코드:c.xKey,상대움직임코드:c.yKey,ADS움직임원값:c.xSources.join(';'),상대움직임원값:c.ySources.join(';'),건수:c.count,...share(c.count),ADS움직임합계:f.xAxis.find(a=>a.key===c.xKey).total,상대움직임합계:f.yAxis.find(a=>a.key===c.yKey).total,후미추돌표시건수:c.rearEndCount,보고번호:c.ids.join(';'),...summary}));
}
export function compactStructuredItems(summary,filter={}){
 return situationItems(summary,filter).map(x=>({...x,title:x.compactTitle||x.title}));
}
// Display aggregation only. Raw detail keys remain stable for saved Other selections.
export function reportSituationType(item,filter={}){
 if(otherSituationKeys(filter).includes(item.key))return {key:USER_OTHER_KEY,title:USER_OTHER_LABEL,label:USER_OTHER_LABEL};
 if(!rearEndDetailKeys.has(item.key))return item;
 const title='직진·정지 중 후미추돌';
 return {...item,key:REAR_END_TYPE_KEY,title,compactTitle:title,label:`${title} (${item.contactLabel})`,sv:'직진·정지'};
}
export function situationItems(summary,filter={}){
 const selected=new Set(otherSituationKeys(filter)),members=summary.situations.filter(x=>selected.has(x.key));
 const groups=new Map();
 for(const item of summary.situations.filter(x=>!selected.has(x.key))){
  const type=reportSituationType(item);
  if(!groups.has(type.key))groups.set(type.key,{...type,count:0,ids:[],members:[],svSources:[],cpSources:[]});
  const group=groups.get(type.key);group.count+=item.count;group.ids.push(...item.ids);group.members.push(item);
  group.svSources=[...new Set([...group.svSources,...item.svSources])];group.cpSources=[...new Set([...group.cpSources,...item.cpSources])];
 }
 return [...groups.values()].sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key)).concat(members.length?[{key:USER_OTHER_KEY,label:USER_OTHER_LABEL,title:USER_OTHER_LABEL,count:members.reduce((n,x)=>n+x.count,0),members,ids:members.flatMap(x=>x.ids),quality:'사용자 표시 선택'}]:[]);
}
export function situationGroupingNote(summary,filter={}){
 const members=summary.situations.filter(x=>otherSituationKeys(filter).includes(x.key));
 return `${REAR_END_MERGE_NOTE} ${MOVEMENT_MERGE_NOTE} ${members.length?`${members.length}개 세부 유형 ${members.reduce((n,x)=>n+x.count,0)}건을 먼저 사용자 선택 기타로 분리한 뒤 나머지를 대표 유형으로 합산.`:'자동으로 기타에 합산하지 않음.'} 분모는 자동차 상대 전체 ${summary.total}건.`;
}
export function situationListRows(summary,filter={}){
 const other=new Set(otherSituationKeys(filter));
 return summary.situations.map(x=>({유형코드:x.key,세부사고유형:x.label,대표유형코드:reportSituationType(x,filter).key,보고자료표시:reportSituationType(x,filter).label,기타선택:other.has(x.key)?'선택':'미선택',건수:x.count,분모:summary.total,구성비:pct(x.count,summary.total),정보상태:x.quality,ADS움직임원값:x.svSources.join(';'),상대움직임원값:x.cpSources.join(';'),보고번호:x.ids.join(';')}));
}
export function overviewSituationPage(summary,filter={}){
 const size=8,all=compactStructuredItems(summary,filter),pageCount=Math.max(1,Math.ceil(all.length/size)),page=Math.max(0,Math.min(pageCount-1,Math.trunc(Number(filter.collisionPage)||0)));
 return {items:all.slice(page*size,page*size+size),page,pageCount,total:all.length,note:`유형 ${all.length}개 · ${page+1}/${pageCount}쪽 · 한 번에 ${size}개 표시 · 전체 목록에서 모두 확인`};
}
export function paginateCollisionFigure(f){
 if(f.kind==='heatmap'){
  if(!f.xAxis.length||!f.yAxis.length)return [f];
  const nx=Math.ceil(f.xAxis.length/8),ny=Math.ceil(f.yAxis.length/8),pages=[];
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const xAxis=f.xAxis.slice(x*8,x*8+8),yAxis=f.yAxis.slice(y*8,y*8+8),xKeys=new Set(xAxis.map(a=>a.key)),yKeys=new Set(yAxis.map(a=>a.key));
   pages.push({...f,xAxis,yAxis,cells:f.cells.filter(c=>xKeys.has(c.xKey)&&yKeys.has(c.yKey)),pageInfo:{index:pages.length,count:nx*ny,total:f.cells.length},title:`${f.title} · ${pages.length+1}/${nx*ny}`,note:`ADS 축 ${x*8+1}–${Math.min((x+1)*8,f.xAxis.length)}/${f.xAxis.length} · 상대차 축 ${y*8+1}–${Math.min((y+1)*8,f.yAxis.length)}/${f.yAxis.length}. 모든 쪽에 동일한 색 범위·선택한 분모 적용. ${f.note||HEATMAP_NOTE}`});
  }
  return pages;
 }
 if(f.collisionBasis!=='structured'||!['collision-form','collision-movements'].includes(f.id))return [f];
 const field=f.kind==='bar'?'items':'rows',size=f.kind==='bar'?8:9,all=f[field],pages=Math.max(1,Math.ceil(all.length/size));
 return Array.from({length:pages},(_,i)=>({...f,[field]:all.slice(i*size,(i+1)*size),pageInfo:{index:i,count:pages,total:all.length},title:`${f.title} · ${i+1}/${pages}`,note:`표시 ${all.length?i*size+1:0}–${Math.min((i+1)*size,all.length)} / 전체 ${all.length}개 항목. 비율 분모는 전체 자동차 상대 보고. ${f.note}`}));
}
const censusMap=new Map(censusReference.records.map(x=>[x.id,x]));
export function previousCensus(r){
 const ref=censusMap.get(r.id);
 return ref&&ref.version===String(r.version)&&ref.narrativeVersion===String(r.narrativeVersion)&&ref.rawFingerprint===r.reviewRawFingerprint&&ref.narrativeFingerprint===r.reviewNarrativeFingerprint?ref:null;
}
export function censusComparison(rows){
 const matched=rows.filter(r=>CAR.has(r.counterpart)).map(r=>({r,old:previousCensus(r),c:structuredCollision(r)})).filter(x=>x.old);
 const held=matched.filter(x=>x.old.status!=='confirmed'),additional=held.filter(x=>x.c.single),complete=additional.filter(x=>x.c.complete);
 return {matched,held,additional,complete,remaining:held.filter(x=>!x.c.single),date:censusReference.reviewDate};
}
export function structuredDataRow(r,filter={}){
 const c=structuredCollision(r),old=previousCensus(r);if(!c)return {};
 const item=situationFromCollision(c),other=otherSituationKeys(filter).includes(item.key);
 return {보고항목분류규칙:STRUCTURED_RULE_VERSION,사고상황표시규칙:SITUATION_RULE_VERSION,유형코드:item.key,대표유형코드:reportSituationType(item,filter).key,보고자료분류:reportSituationType(item,filter).label,기타선택:other?'선택':'미선택',움직임통합기준:REAR_END_MERGE_NOTE+' '+MOVEMENT_MERGE_NOTE,보고접촉분류:c.contactClass,사고상황표시:item.label,쉬운유형명:item.title,접촉부위조합:item.contactLabel,접촉부위단일조합:c.single?'가능':'분리 보존',양측움직임기재:c.movementsKnown?'모두 구체적':'한쪽 이상 기타·불명',접촉움직임동시분류:c.complete?'가능':'제한 있음',ADS접촉원값:c.sv.areas.join(';'),상대접촉원값:c.cp.areas.join(';'),ADS움직임원값:c.svMovement.raw,상대움직임원값:c.cpMovement.raw,보고움직임조합:c.motionLabel,Narrative용도:'참고자료 · 보고항목 분류에 사용하지 않음',이전전수대조결과:old?({confirmed:'원문 대조 확인',conflict:'원문·변수 상충 보류',insufficient:'근거 부족 보류'})[old.status]:'해당 전수대조 범위 밖 또는 원문 변경',기존보류중추가분류:old&&old.status!=='confirmed'&&c.single?'접촉 조합 분류 가능':'',보고항목분류한계:STRUCTURED_NOTE};
}
export function structuredAnnual(rows){
 const s=structuredSummary(rows),years=[...new Set(s.details.map(x=>x.r.month?.slice(0,4)||'연도 불명'))].sort();
 const byYear=years.map(year=>({year,summary:structuredSummary(s.details.filter(x=>(x.r.month?.slice(0,4)||'연도 불명')===year).map(x=>x.r))}));
 const active=s.counts.filter(x=>x.count);
 return {columns:['접촉부위 조합',...years,'전체'],rows:[...active.map(x=>[x.label,...byYear.map(y=>{const n=y.summary.counts.find(v=>v.key===x.key).count;return `${n} (${pct(n,y.summary.total)}%)`;}),`${x.count} (${pct(x.count,s.total)}%)`]),['자동차 상대 합계',...byYear.map(y=>y.summary.total),s.total]],byYear,total:s.total};
}
export function structuredFigures(rows,filter={}){
 const s=structuredSummary(rows),annual=structuredAnnual(rows),barItems=situationItems(s,filter),grouping=situationGroupingNote(s,filter),heatmap=movementHeatmap(s,filter);
 const peak=[...heatmap.cells].filter(c=>c.count).sort((a,b)=>b.count-a.count)[0];
 const movements=barItems.map(x=>[x.label,x.sv||'선택한 유형 합산',x.cp||'전체 목록에서 확인',x.count,`${pct(x.count,s.total)}%`]);
 return [
 {id:'collision-form',tab:'overview',title:'자동차 사고 유형 · 양측 움직임과 접촉부위',kind:'bar',items:barItems,denominator:s.total,note:grouping,collisionBasis:'structured',groupingKeys:otherSituationKeys(filter),insight:`자동차 상대 ${s.total}건 · 단일 접촉 조합 ${s.single}건 (${pct(s.single,s.total)}%) · 양측 움직임도 구체적 ${s.complete}건. 전체 ${s.situations.length}개 세부 유형을 ${barItems.length}개 대표 유형으로 제시합니다. 기타는 사용자 선택만 합산합니다.`},
 {id:'collision-movements',tab:'overview',title:'자동차 사고 유형과 양측 움직임 · 전체 목록',kind:'table',columns:['사고 유형 (접촉부위)','ADS 사고 전 상태','상대차 사고 전 상태','건수','전체 대비'],rows:movements,denominator:s.total,dense:true,note:grouping,collisionBasis:'structured',groupingKeys:otherSituationKeys(filter),insight:`전체 유형을 건수순으로 표시합니다. 정보가 부족한 사례도 신고된 움직임·접촉부위별로 보존합니다. 접촉 순서·각도·과실을 확정하지 않습니다.`},
 {id:'collision-movement-heatmap',tab:'overview',title:'ADS·상대차량 움직임 히트맵',kind:'heatmap',...heatmap,denominator:heatmap.denominator,note:heatmapSelectionNote(heatmap)+' '+HEATMAP_NOTE,collisionBasis:'structured',insight:peak?`표시 ${heatmap.visibleTotal}건 · 제외 ${heatmap.excludedTotal}건. 최다 조합: ADS ${peak.xLabel} × 상대 ${peak.yLabel}, ${peak.count}건 (${heatmapRatio(heatmap).label} ${heatmapPercent(peak.count,heatmap)}). 표시된 후미추돌 ${heatmap.rearEndTotal}건.`:s.total?'표시할 보고가 없습니다. 히트맵 표시 항목 선택에서 제외를 해제해 주세요.':'선택한 범위에 자동차 상대 보고가 없습니다.'},
 {id:'collision-annual',tab:'overview',title:'자동차 접촉부위 조합 · 연도별 집계',kind:'table',columns:annual.columns,rows:annual.rows,denominator:s.total,dense:true,collisionBasis:'structured',note:'각 셀: 건수 (해당 연도 자동차 상대 보고 대비 %). 선택한 월·회사·장소·분석대상 기준을 적용. 복수·상하부·불명도 분모에 포함하며 부분연도는 연간 사고율로 비교하지 않음.',insight:`동일한 보고항목 기준으로 ${annual.byYear.length}개 연도의 자동차 상대 ${s.total}건을 비교합니다. 접촉 조합의 분포이며, 기존 원문 대조 유형과 합산하지 않습니다.`}
 ];
}
export function structuredAudit(rows,filter={}){
 const s=structuredSummary(rows),comparison=censusComparison(rows),checks=[];
 const check=(name,actual,expected)=>checks.push({name,actual,expected,ok:actual===expected});
 check('보고항목 접촉분류 합계',s.counts.reduce((n,x)=>n+x.count,0),s.total);
 check('단일접촉·움직임부족·부위분리 합계',s.complete+s.movementMissing+s.remaining,s.total);
 check('접촉·움직임 조합 합계',s.movements.reduce((n,x)=>n+x.count,0),s.complete);
 check('세부 사고 유형 목록 합계',s.situations.reduce((n,x)=>n+x.count,0),s.total);
 check('사용자 기타 적용 후 전체 합계',situationItems(s,filter).reduce((n,x)=>n+x.count,0),s.total);
 check('사용자 기타 구성 합계',situationItems(s,filter).find(x=>x.key===USER_OTHER_KEY)?.count||0,s.situations.filter(x=>otherSituationKeys(filter).includes(x.key)).reduce((n,x)=>n+x.count,0));
 const items=situationItems(s,filter),ids=items.flatMap(x=>x.ids).sort();
 check('대표 유형의 보고번호 누락·중복 없음',JSON.stringify(ids)===JSON.stringify(s.details.map(x=>x.r.id).sort()),true);
 const expectedRear=s.details.filter(({c})=>c.key==='R_F'&&['Stopped','Proceeding Straight'].includes(c.svMovement.raw)&&c.cpMovement.raw==='Proceeding Straight'&&!otherSituationKeys(filter).includes(situationFromCollision(c).key)).length;
 check('직진·정지 후미추돌 통합 합계',items.find(x=>x.key===REAR_END_TYPE_KEY)?.count||0,expectedRear);
 const h=movementHeatmap(s);
 check('움직임 히트맵 전체 합계',h.cells.reduce((n,c)=>n+c.count,0),s.total);
 check('움직임 히트맵 ADS 축 합계',h.xAxis.reduce((n,a)=>n+a.total,0),s.total);
 check('움직임 히트맵 상대차 축 합계',h.yAxis.reduce((n,a)=>n+a.total,0),s.total);
 check('움직임 히트맵 보고번호 중복 없음',new Set(h.cells.flatMap(c=>c.ids)).size,s.total);
 const visible=movementHeatmap(s,filter);
 check('히트맵 비율 기준의 분모',visible.denominator,filter.heatmapPercentBasis==='visible'?visible.cells.reduce((n,c)=>n+c.count,0):s.total);
 check('히트맵 표시·제외 합계',visible.visibleTotal+visible.excludedTotal,s.total);
 check('히트맵 표시 ADS 축 합계',visible.xAxis.reduce((n,a)=>n+a.total,0),visible.visibleTotal);
 check('히트맵 표시 상대차 축 합계',visible.yAxis.reduce((n,a)=>n+a.total,0),visible.visibleTotal);
 check('히트맵 표시 보고번호 중복 없음',new Set(visible.cells.flatMap(c=>c.ids)).size,visible.visibleTotal);
 check('기존 보류 추가분류·잔여 합계',comparison.additional.length+comparison.remaining.length,comparison.held.length);
 return checks;
}
