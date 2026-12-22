import {book,snapshot} from './impact-data.mjs?v=20261222.11';
import {reportedContact} from './structured-collision.mjs?v=20261207.13';
export {book};
const clean=s=>String(s||'').replaceAll('’',"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').trim();
const cars=new Set(['Passenger Car','SUV','Pickup Truck','Heavy Truck','Van','Bus','First Responder Vehicle']);
const memo=new WeakMap();
const actorLabel=['충돌','피충돌','판단 불가','비접촉'];
export const rate=(v,n)=>n?(100*v/n).toFixed(1)+'%':'—';

// A changed source or a new report never inherits a decision from an earlier narrative.
function fresh(r){
 const t=clean(r.narrative),raw=r.raw||{},sv=raw['SV Pre-Crash Movement']||'',cp=raw['CP Pre-Crash Movement']||'',v=String(raw['SV Precrash Speed (MPH)']??'').trim(),p=r.counterpart||'';
 const left=reportedContact(r,'SV').faces.join(''),right=reportedContact(r,'CP').faces.join('');
 const before=t.split(/\b(?:following the collision|after (?:the )?(?:impact|collision)|made contact with|struck|hit|rear-ended|collided with)\b/i)[0];
 const no=/\b(?:no (?:physical )?contact (?:occurred|between|with)|there was no (?:collision|contact)|non-contact event|without making contact|did not (?:make )?contact (?:with )?the (?:waymo )?AV)\b/i.test(t);
 const solo=(sv==='Lane / Road Departure'||/ran off the road|road departure|rollover|rolled over|left the roadway/i.test(t))&&(no||/without striking|no external contact|no other vehicles or objects/i.test(t));
 const obj=['Other Fixed Object','Pole / Tree'].includes(p)||(['Other, see Narrative','Unknown',''].includes(p)&&/curb|bollard|barrier|debris|trash|bin|cone|tree|hydrant|pole|gate arm|pothole|dumpster|wall|signpost|road surface/i.test(t));
 const g=solo?2:no?7:obj?1:cars.has(p)?0:p==='Motorcycle'?3:p==='Animal'?6:p.includes('Pedestrian')||/pedestrian|shopping cart|wheelchair/i.test(t)?5:p.includes('Cyclist')||p.includes('Scooter')||/cyclist|scooter|skateboard/i.test(t)?4:7;
 const door=/open(?:ed)? (?:the |their |its )?(?:rear |passenger |driver |right |left )*door|door opened/i.test(t);
 const rear=/rear.ended|struck from behind|hit from behind|rear.end collision|struck the rear of/i.test(t);
 const opp=/opposite direction|oncoming|opposing lane|wrong.way/i.test(t);
 const turn=/turn/i.test(sv+cp)||/turning (?:right|left)|made a (?:right|left) turn/i.test(t);
 const cross=/perpendicular|cross traffic|crossed (?:in front|the path|the intersection)|across the path|crossing the (?:path|roadway|intersection)|from the (?:left|right)/i.test(t);
 const pass=/Passing|Changing Lanes|Merging/.test(sv+cp)||/sideswip|alongside|same direction|attempted to pass|overtaking|adjacent lane|changed lanes/i.test(t);
 const rev=cp==='Backing'||(sv!=='Backing'&&/(?:vehicle|truck|SUV|van|car) (?:reversed|backed|began backing)/i.test(t));
 const depart=solo||sv==='Lane / Road Departure'||/departed the roadway|ran off the road/i.test(t);
 const fg=sv!=='Stopped'&&sv!=='Parked'&&(left.includes('F')||sv==='Proceeding Straight'||/drove over|ran over|undercarriage|front bumper/i.test(t));
 const type=depart&&/right (?:curb|shoulder|edge)|off the right|to the right/i.test(t)?9:
  depart&&/left (?:curb|shoulder|edge)|off the left|to the left/i.test(t)?10:
  no||solo||sv==='Backing'||rev||door?2:fg&&(g===1||g===5||g===6||cp==='Parked')?3:
  [1,5,6].includes(g)?2:rear?0:turn&&(cross||opp)?6:
  [sv,cp].includes('Entering Traffic')||/turned onto|from a driveway|turned into the lane/i.test(t)?7:
  cross?5:opp&&left==='F'&&right==='F'&&!pass?8:opp?4:pass?1:turn&&(left+right).includes('S')?6:
  /head.on/i.test(t)?8:['RF','FR'].includes(left+right)&&left&&right?0:
  (left+right).includes('S')&&['Stopped','Parked','Proceeding Straight'].includes(sv)&&cp==='Proceeding Straight'?1:2;
 const sub=type===3?(cp==='Parked'?10:[5,6].includes(g)?9:8):type!==2?0:solo?2:no?3:
   sv==='Backing'&&cp==='Backing'?6:sv==='Backing'?4:rev?1:(!t||p==='Unknown')&&!left&&!right?5:2;
 const stop=sv==='Stopped'||sv==='Parked'||v==='0';
 const decel=/\b(?:AV|Ego|Zoox vehicle|subject vehicle|test driver|autonomous vehicle|vehicle operator) (?:braked|was slowing|began to slow|decelerated|was braking|applied the brakes|began braking|slowed|began to brake)\b/i.test(before);
 const accel=/\b(?:AV|Ego|Zoox vehicle|subject vehicle|test driver|autonomous vehicle|vehicle operator) (?:accelerated|was accelerating|began to accelerate|began accelerating|accelerates)\b/i.test(before);
 const motion=stop?0:decel&&accel?4:decel?1:accel?2:/\b(?:AV|ego|Zoox vehicle) maintained a (?:constant|steady) speed/i.test(before)?3:4;
 const role=sub===3||solo?3:sub===5||sub===6||door||/chain reaction|multiple collisions/i.test(t)?2:sub===1?1:sub===4?0:stop&&g!==7?1:
   sub===8||sub===10||g===1&&type>=9?0:
   /(?:struck|hit|rear-ended) the (?:Waymo )?AV|AV was (?:struck|hit|rear-ended)|made contact with the (?:rear|side) of the (?:Waymo )?AV/i.test(t)?1:
   /(?:AV|Zoox vehicle|subject vehicle|test driver) (?:struck the|made contact with|hit the)/i.test(t)?0:
   type===0&&left==='R'&&right==='F'?1:type===0&&left==='F'&&right==='R'?0:2;
 const eligible=r.schema==='archive'||raw['Engagement Status']==='Verified Engaged';
 const light=eligible&&!!raw.Make&&!/PETERBILT|KENWORTH|ISUZU|FREIGHTLINER|INTERNATIONAL|NAVYA|LOCAL MOTORS|OHMIO|KARSAN|EZ10|LIGIER/i.test(raw.Make);
 return {type,g,sub,motion,role,light,driver:r.decision==='include'?(r.driver==='None'||r.driver?.startsWith('Remote')?'무동승':r.driver?.startsWith('In-Vehicle')?'동승 작동':'미확정'):'미확정',
  typeReason:[sv,cp,left,right].filter(Boolean).join(' · ')||'신고 정보 부족',detail:sub===2?'추가 신고':'',movementReason:'신규·변경 보고의 속도와 동작 표현을 자동 판독',roleReason:'접촉 동사와 후진·접촉부위 단서로 자동 판독',moveClip:before.slice(-150),roleClip:'',source:'추가·변경 신고 자동분류'};
}
export function classify(r){
 if(memo.has(r))return memo.get(r);
 const s=Object.hasOwn(snapshot,r.id)?snapshot[r.id]:null;
 let d;
 // engagement is populated by the existing full raw and linked narrative fingerprint check.
 if(s&&r.engagement&&String(s[0])===String(r.version)&&String(s[1])===String(r.narrativeVersion)){
  const [,,type,g,sub,motion,role,mw,rw,tw,other,driver,light,m1,m2,h1,h2]=s;
  const text=clean(r.narrative),clip=(a,b)=>a<0?'':(a?'…':'')+text.slice(a,b)+(b<text.length?'…':'');
  d={type,g,sub,motion,role,light:!!light,driver:book.runGroup[driver],typeReason:book.explain[tw],detail:book.details[other],movementReason:book.moveReason[mw],roleReason:book.roleReason[rw],moveClip:clip(m1,m2),roleClip:clip(h1,h2),source:'보고 버전 대조'};
 }else d=fresh(r);
 const obj={...d,r,typeName:book.types[d.type],group:book.groups[d.g],subName:book.sub[d.sub],movement:book.motion[d.motion],contact:actorLabel[d.role]};
 memo.set(r,obj);return obj;
}
export function summarize(rows){
 const all=rows.map(classify);
 const counts=xs=>({n:xs.length,m:book.motion.map((_,i)=>xs.filter(x=>x.motion===i).length),r:book.role.map((_,i)=>xs.filter(x=>x.role===i).length),g:book.groups.map((_,i)=>xs.filter(x=>x.g===i).length)});
 const byType=book.types.map((label,i)=>({label,i,...counts(all.filter(o=>o.type===i))}));
 const sum={label:'합계',i:-1,...counts(all)};
 return {all,byType,sum,rows:[...byType,sum]};
}
export function impactFields(r){
 const o=classify(r);
 return {사고유형11종:o.typeName,세부유형:o.subName,충돌상대그룹:o.group,직전주행상태:o.movement,충돌역할:o.contact,주행판정근거:o.movementReason,역할판정근거:o.roleReason,유형판정근거:o.typeReason,기타사유:o.detail,운행군:o.driver,경량차30초대상:o.light?'Y':'N',주행근거발췌:o.moveClip,접촉근거발췌:o.roleClip,분류출처:o.source};
}
export function impactAudit(rows){
 const a=summarize(rows),sum=xs=>xs.reduce((n,v)=>n+v,0);
 return [['사고유형 11종',sum(a.byType.map(t=>t.n))],['충돌 상대 8그룹',sum(a.sum.g)],['주행 상태 5종',sum(a.sum.m)],['최초 접촉 역할 4종',sum(a.sum.r)]].map(([name,actual])=>({name,actual,expected:rows.length,ok:actual===rows.length&&a.byType.every(t=>[t.g,t.r,t.m].every(v=>sum(v)===t.n))}));
}

export const impactLabels = ['정지율','감속 확인율','충돌률','피충돌률'];
export const impactCounts = t => [t.m[0],t.m[1],t.r[0],t.r[1]];
