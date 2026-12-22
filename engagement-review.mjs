import decisions from './engagement-snapshot.mjs?v=20261222.2';

// A decision is valid only for the same representative, every linked latest
// report and the exact narrative version. Single reports reuse the raw hash.
export async function reviewKey(r,latest,hashes,sha256){
 const key=hashes.get(r.id+'|'+r.version);
 if(r.members.length===1&&r.members[0]===r.id&&r.narrativeVersion===r.version)return key;
 return sha256(JSON.stringify([key,hashes.get(r.id+'|'+r.narrativeVersion),...r.members.map(id=>hashes.get(id+'|'+latest.get(id)['Report Version']))]));
}
export const levelNames={A:'사고 시점 작동 명시',B:'운행 경위로 판단',V:'신고값 기준 추정',N:'수동·원격 제어 또는 해제',U:'근거 부족',X:'신고값과 경위 상충'};
const explanations={
 A:'최초 접촉 또는 사고 시점의 ADS 작동을 경위에 명시했습니다.',
 B:'경위에 나타난 자율주행 모드, 시스템의 주행 조작 또는 개입 순서로 ADS 운행을 판단했습니다.',
 V:'Verified Engaged 신고를 우선 적용했습니다. 사고 전 수동전환이나 해제 근거가 없으나 사고 순간의 작동은 직접 확인되지 않습니다.',
 M:'접촉 전에 차내 운전자가 제어권을 인수했고 수동 운전 상태에서 접촉했습니다.',
 R:'원격 운영자가 직접 우회전 조향과 가속을 하던 중 전신주와 접촉했습니다.',
 S:'후방에서 추돌당할 당시 수동 모드로 정차 중이었습니다. 앞선 30초 이내의 ADS 작동은 별도로 구분했습니다.',
 D:'구체적인 수동 조작은 불명확하지만 트레일러와 접촉하기 직전에 운전자가 ADS를 해제했습니다.',
 X:'신고값은 Verified Not Engaged이지만 경위에 충돌 당시 ADS 작동이 명시되어 있어 운행 여부를 확정할 수 없습니다.'
};
const notes={
 '30414-3903':'사고 직전에 원인 미상의 비상정지가 발생했습니다. 정지 후 충돌 시점까지 ADS가 유지됐는지 불분명합니다.',
 '30413-1207':'시험 중 목표 차로 위치 설정 오류는 설명하지만 접촉 시점의 운행 모드나 자동 조작은 확인되지 않습니다.',
 '30413-6032':'설계대로 감속·정지했다고만 서술해 사고 당시 누가 제어했는지 판단하기 어렵습니다.',
 '30413-9723':'운영자가 회피 조향을 시도했지만 실제로 조향권을 인수했는지, ADS가 해제됐는지 불분명합니다.',
 '30270-9476':'초기 신고의 ADS 작동 기재가 이후 정정됐습니다. 최종 경위에서 충돌 직전 수동 전환과 충돌 당시 ADS 미작동을 명시했습니다.',
 '30270-14702':'첫 접촉 시 ADS 작동을 명시했습니다. 뒤이은 수동 전환과 후속 접촉은 같은 건으로 처리했습니다.',
 '30270-5817':'첫 접촉 시 ADS 작동을 명시했습니다. 이후 운전자가 수동 제어를 인수했습니다.',
 '30413-11489':'ADS 운행 중 최초 연석을 접촉했고, 이후 운영자가 개입해 두 번째 접촉이 있었습니다.',
 '30711-2666':'도로 위 표지판과 최초 접촉한 뒤 운전자가 제어권을 넘겨받아 연석에 접촉했습니다.',
 '30412-9204':'비접촉 사고입니다. 자전거 이용자가 넘어진 후 안전운전자가 제어권을 인수했습니다.',
 '30413-6684':'운전자가 조향에 영향을 줬지만 자율주행 모드가 해제되지 않았다고 서술했습니다.',
 '30530-13119':'원격 지원을 받던 중 방호벽에 접촉한 뒤 차내 운영자가 ADS를 해제했습니다. 원격 직접 운전은 기재되지 않았습니다.',
 '30610-17194':'원격 안내 지원만 기재되어 직접 제어로 보지 않았습니다. Verified Engaged를 근거로 추정했습니다.',
 '34966-17064':'의자와 접촉할 당시 ADS 작동을 명시했고 접촉 후 운전자가 제어권을 인수했습니다.',
 '30410-16824':'표지판 접촉과 충돌 감지 이후 안전운전자가 자율주행 모드를 해제했습니다.',
 '30610-17762':'운영자가 자율주행을 해제하고 좌회전을 이어가다 맞은편 SUV와 충돌했습니다.',
 '30291-17388':'운영자가 정차 중 ADS를 해제하고 페달을 잘못 조작해 수동 후진 중 사고가 났습니다.',
 '30270-17574':'고인 물과 먼저 접촉한 뒤 수동으로 전환했습니다. 최초 접촉 당시 ADS 작동이 명시돼 있습니다.',
 '30270-17485':'접촉 직후 수동 모드로 전환했습니다. 접촉 순간에는 ADS 작동이 명시돼 있습니다.'
};
const modes={M:['on_board_transition','explicit_on_board_manual_transition'],S:['manual_ongoing','manual_mode'],R:['remote_direct','remote_human_driving'],D:['control_unclear','disengagement_only']};
export const normalizedNarrative=s=>String(s||'').replace(/\s+/gu,' ').trim();
export function assignEngagement(r,key){
 const item=decisions[key];
 if(!item)return;
 const [code,a,b,previous]=item;
 if(previous!==r.decision)return;
 const quote=normalizedNarrative(r.narrative).slice(a,b);
 if(!quote||quote.length!==b-a)throw Error('ADS 근거 원문 대조 실패 '+r.id);
 const level=modes[code]?'N':code;
 const status=String(r.raw['Engagement Status']||'').trim();
 const decision=({U:'insufficient',X:'conflict',N:'non_ads'})[level]||'include';
 const reason=notes[r.id]||explanations[code]||r.reason;
 const control=modes[code]&&{
  id:r.id,narrativeVersion:r.narrativeVersion,controlCategory:modes[code][0],controlDetail:modes[code][1],
  transitionExplicit:code==='M',controlEvidence:[quote],reasonCategories:code==='M'?['not_specified']:[],reasonEvidence:[],uncertaintyNote:''
 };
 r.engagement={level,status,quote,previous,control,previousMethod:r.method,previousReason:r.reason};
 r.decision=decision;r.reason=reason;
 r.method='2026.12.22 신고값·경위 재검토 · '+levelNames[level];
}
