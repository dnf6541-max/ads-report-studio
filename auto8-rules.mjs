// A single ordered rule list drives Excel formulas and the public, offline browser report.
// "Approach" is a narrative cue. It is never interpreted as a measured impact angle.
export const version='2026.12.22-R2';
export const names={R:'추돌',S:'동일 방향 스침',A:'교차충돌',K:'후진충돌',O:'반대 방향 스침',H:'정면충돌',B:'후면 간 충돌',X:'기타'};
export const otherKinds={'Other, see Narrative':'기타 신고 대상','Other Fixed Object':'기타 고정물','Non-Motorist: Cyclist':'자전거','Motorcycle':'이륜차','Animal':'동물','Non-Motorist: Other':'기타 비자동차 이용자','Pole / Tree':'기둥·나무','Non-Motorist: Pedestrian':'보행자','Non-Motorist: Scooter - Skateboard':'킥보드·스케이트보드','Unknown':'불명'};
export const directions=['north','northeast','east','southeast','south','southwest','west','northwest'];
export const verbs=['traveling','travelling','travelled','proceeding','approaching','moving','facing','heading','headed','going','driving','drove','driven','faced','proceeded'];
const hints={"roll":["rolled back","rolling back","roll back","rolled down","drifted backward","before reversing","prior to reversing"],"door":["opened the door","opened a door","door opened","open door","door was open","opening the door","no direct contact","did not make contact","detached tire","loading ramp","liftgate"],"rear":["rear-ended","rear ended","struck from behind","hit from behind","rear-end collision"],"pass":["pass the","passed the","passing the","overtak","adjacent lane","changing lanes","changed lanes","merging","alongside","same direction","parallel to"],"back":["revers","backing","backed","back up","backs up"],"behind":["from behind","directly behind","stopped behind","following the"],"approach":["opposite direction","opposing direction","oncoming","from the front","head-on","head on","wrong way"],"enter":["driveway","perpendicular","cross traffic","t-boned","cross street","parking space","parking spot","parking stall","parking lot exit","exiting a parking lot","from a parking lot","out of a parking lot","from an alley","from a side street","crossed the path","across the path","ran a red light","ran the red light","ran a stop sign"]};
const cue={
 roll:hints.roll,door:[...hints.door,'door contacted','door struck','door made contact','swung open','activated its doors','bicycle rack','open lift gate','extended ramp','contact with the open','contact with an open','open front left door','open rear left door','open front right door','open rear right door','open left rear door','open right rear door','opening door','opened the driver','opened their door','door of the parked','door swung','the open door','swinging door','open cargo door','opening the rear','raised lift gate','open tailgate','opened his door','opened her door','wheelchair ramp'],
 rear:hints.rear, pass:hints.pass,back:hints.back,behind:[...hints.behind,'from the rear','approached the rear','approaching the rear','traveling behind','directly to the rear'],approach:hints.approach,enter:hints.enter,
 next:['adjacent left','adjacent right','in the lane to the','in an adjacent','in the adjacent','in the next lane','adjacent to the','left turn lanes','right turn lanes','parallel lane','side-by-side','side by side','in the lane immediately','changed to the','moved into the lane','began to change lanes','to change lanes','making a lane change','lane to the right','lane to the left'],
 exit:['exited the parking lot','exit the parking garage','exiting the parking garage','exiting a garage','exited a parking lot','emerged from a parking','pulling out of a parking lot','exited a driveway','exit of a parking garage','driving out of a parking lot'],
 reverse:['rolled','rolls backward','moved backward','drifted back','rolling','traveled backward','moving backward','knocked back','pushed back','drove backward','in reverse','reversed','began to reverse','began reversing','reverse gear','began backing','was backing','to back up','slid back','no contact','could not be determined'],
 crossBack:['backed out','backing out','reverse out','reversing out','reversed out','back out','reversing from','backing from','reversed from','backed from','out of a driveway','out of the driveway','out of a parking','out of the parking','reversed into the intersection','perpendicular','across the path','driveway on the opposite side','reversing into the lane','backing into the lane'],
};
export const ruleCues=cue;
const clean=v=>String(v??'').trim();
function faces(raw,p){
 const y=x=>clean(raw[p+' Contact Area - '+x]).toUpperCase()==='Y';
 const a=x=>y(x)||y(x+' Left')||y(x+' Right');
 return (a('Front')?'F':'')+(a('Rear')?'R':'')+(y('Left')||y('Right')?'S':'');
}
// Cells in the "판정" sheet. All references are relative unless explicitly anchored.
function calculate(raw={},text='',i=0,source='') {
 const fx=!!i,vals={},fo={},rules=[],q=v=>typeof v==='number'?v:JSON.stringify(v);
 const args=(fn,l)=>fn+'('+l.join(',')+')';
 const A=(...a)=>fx?args('AND',a):a.every(Boolean),O=(...a)=>fx?args('OR',a):a.some(Boolean),N=a=>fx?'NOT('+a+')':!a;
 const ref=c=>fx?c+i:vals[c],put=(c,v)=>{if(fx)fo[c]=v;else vals[c]=v;return ref(c)};
 const is=(c,...a)=>O(...a.map(v=>fx?ref(c)+'='+q(v):ref(c)===v)),mv=(...a)=>O(is('T',...a),is('U',...a));
 const find=(x,t)=>fx?'IFERROR(SEARCH('+q(x)+','+t+'),0)>0':t.includes(x);
 const has=(...xs)=>O(...xs.map(x=>find(x,ref('AU')))),test=n=>has(...cue[n]);
 const add=(k,why,when)=>rules.push({key:k,why,when,no:rules.length+1});
 if(!fx)Object.assign(vals,{S:clean(raw['Roadway Type']),T:clean(raw['SV Pre-Crash Movement']),U:clean(raw['CP Pre-Crash Movement']),V:faces(raw,'SV'),W:faces(raw,'CP')});
 const cleanText=String(text||'').toLowerCase().replace(/[\r\n]/g,' ').replace(/ +/g,' ').trim();
 put('AU',fx?'LOWER(TRIM(SUBSTITUTE(SUBSTITUTE('+source+',CHAR(10)," "),CHAR(13)," ")))':cleanText);
 const sub=(r,a,b)=>fx?'SUBSTITUTE('+r+','+q(a)+','+q(b)+')':r.replaceAll(a,b);
 let t=fx?'" "&AU'+i+'&" "':' '+ref('AU')+' ';
 for(const x of ['#','|','-bound','bound','.',',',':',';'])t=sub(t,x,x==='bound'||x==='-bound'?'':' ');
 for(const x of verbs)t=sub(t,' '+x+' ',' |');
 put('AV',t);
 let u=ref('AV');
 for(const x of ['in the ','in an ','in a ','in ','directly ','the ','towards ','toward '])u=sub(u,'|'+x,'|');
 for(const [ix,x] of directions.entries())u=sub(u,'|'+x+' ','#'+ix+' ');
 put('AW',u);
 const one=(r)=>fx?'IFERROR(VALUE(MID('+r+',FIND("#",'+r+')+1,1)),-1)':Number((r.match(/#([0-7])/)||[])[1]??-1);
 put('AX',one(ref('AW')));
 put('AY',one(fx?'IFERROR(MID(AW'+i+',FIND("#",AW'+i+')+2,32767),"")':u.includes('#')?u.slice(u.indexOf('#')+2):''));
 put('AZ',fx?'IF(OR(AX'+i+'<0,AY'+i+'<0),-1,MIN(ABS(AX'+i+'-AY'+i+'),8-ABS(AX'+i+'-AY'+i+')))':vals.AX<0||vals.AY<0?-1:Math.min(Math.abs(vals.AX-vals.AY),8-Math.abs(vals.AX-vals.AY)));
 const f=(c,x)=>find(x,ref(c)),sf=f('V','F'),sr=f('V','R'),cf=f('W','F'),cr=f('W','R');
 const roll=put('AF',test('roll')),door=put('AG',test('door')),rear=put('AH',test('rear')),same=put('AI',O(test('pass'),mv('Passing','Merging','Changing Lanes'))),back=put('AJ',test('back')),behind=put('AK',test('behind')),opp=put('AL',O(test('approach'),mv('Crossing into Opposing Lane','Traveling Wrong Way'))),cross=put('AM',O(test('enter'),A(mv('Entering Traffic'),N(same))));
 const fr=put('AN',O(A(sr,cf),A(sf,cr))),rr=put('AO',A(is('V','R'),is('W','R'))),ff=put('AP',A(sf,cf));
 const side=put('BA',O(f('V','S'),f('W','S'))),parallel=put('BB',test('next')),turn=put('BC',mv('Making Left Turn','Making Right Turn')),outside=put('BD',test('exit')),reverse=put('BE',test('reverse')),outback=put('BF',test('crossBack'));
 const bk=mv('Backing'),thru=mv('Proceeding Straight'),straight=['Proceeding Straight','Stopped','Parked'];
 const pass=mv('Passing'),sameTurn=A(turn,fx?'T'+i+'=U'+i:vals.T===vals.U);
 const before=has('before moving in reverse','before the vehicle began to reverse','before beginning to reverse','before the av began to reverse','prior to backing');
 const confirm=put('BG',A(has('front of the'),has('rear of the')));
 const oncoming=put('BH',fx?'IF(AX'+i+'<0,FALSE,IFERROR(SEARCH("onto "&CHOOSE(AX'+i+'+1,"south","southwest","west","northwest","north","northeast","east","southeast"),AU'+i+'),0)>0)':vals.AX>=0&&cleanText.includes('onto '+directions[(vals.AX+4)%8]));
 const simple=put('BI',A(fr,O(behind,A(is('T',...straight),is('U',...straight),thru))));
 const opened=put('BJ',A(has('opened','opening'),has('door'),O(pass,has('open rear','open front','with the open')),N(has('closed the door','door closed'))));
 const crossed=put('BK',A(behind,sr,cf,N(pass),N(mv('Changing Lanes')),O(is('U','Proceeding Straight'),confirm),O(N(has('to pass the','to pass on the')),confirm)));
 const vector=put('BL',A(is('AZ',4),N(behind),O(side,pass),N(mv('Changing Lanes','Merging'))));
 const path=put('BM',A(is('AZ',2),O(N(is('T','Stopped','Parked')),A(cf,N(ff))),O(turn,A(side,O(is('S','Intersection'),has('intersection','parking lot')))),N(A(ff,parallel))));
 const clash=put('BN',O(has('was pushed','was struck','was hit','spun','then collided','subsequent contact','pushed into'),A(is('V','F'),is('W','R'),is('U','Other, see Narrative'))));
 add('X','차량 밀림 또는 후진 시작 전 접촉이 기재됨',O(roll,A(bk,before)));
 add('X','후진 신고는 있으나 실제 충돌 시점의 후진 근거가 없음',A(bk,N(back)));
 add('K','같은 차로에서 후진하거나 두 차의 후면이 후진 중 접촉함',A(bk,O(rr,has('parallel park'),A(is('T','Backing'),is('U','Backing'),has('directly in front of')),A(has('cross traffic'),N(has('driveway','parking','alley','perpendicular')),has('came to a stop in-lane','stopped in front')))));
 add('A','후진 출차 또는 진입 중 다른 차량의 진로를 가로지름',A(bk,O(A(cross,outback),A(has('driveway','from a side street','exiting a parking lot','from an alley'),N(has('back into a driveway','backing into a driveway','reverse into a driveway'))),A(mv('Entering Traffic'),cross))));
 add('K','사고 전 후진 신고와 경위의 후진 동작이 일치함',bk);
 add('X','열린 문이나 부속물의 접촉 또는 직접 접촉이 불명확함',O(door,opened));
 add('B','후진 신고 없이 양쪽의 후면 또는 뒤 모서리만 접촉함',rr);
 add('R','경위에 뒤에서 추돌한 사실이 명시됨',rear);
 add('X','주차 조작 중 후방 이동으로 기재됐으나 후진 신고가 없음',A(mv('Parking Maneuver'),has('to reverse','reversed','backing','in reverse')));
 add('R','상대차의 직진과 경위의 자율차 뒤 범퍼 충격이 함께 기재됨',A(is('U','Proceeding Straight'),cf,O(sr,behind),has('rear bumper','contact with the rear of','struck the rear of','contact with the rear driver','collided with the rear'),N(O(same,turn,cross,opp))));
 add('A','좌회전 차량이 직진 차량의 경로를 가로질러 진입함',A(thru,mv('Making Left Turn'),has('unprotected left turn','illegal left turn','prohibited left turn','turning left from','left turn across','turned left in front','left turn in front'),N(O(same,parallel,behind))));
 add('X','한쪽 이상의 전면·후면·측면 접촉 정보가 부족함',O(is('V',''),is('W','')));
 add('R','차로 변경이 끝난 뒤 앞차 후면과 뒤차 전면이 접촉함',A(sr,cf,has('after changing lanes','after completing a lane change','after completing the lane change','after the lane change'),has('rear of the','front of the'),N(side)));
 add('R','뒤에서 접근한 차량의 전면이 자율차 후면에 닿음',crossed);
 add('R','맞은편 교통에 양보하던 중 뒤차가 접근해 앞뒤로 접촉함',A(opp,has('oncoming traffic'),fr,behind,N(same)));
 add('A','주차장 또는 진출입로에서 회전하며 진로가 교차함',A(outside,turn));
 add('O','두 진행 방향이 반대이고 통과 중 측면이나 모서리가 접촉함',vector);
 add('S','후방에서 접근한 차량이 추월 또는 차로 변경 중 접촉함',A(same,behind));
 add('H','마주 오는 방향과 두 차량의 전면 접촉이 함께 확인됨',A(opp,ff,N(same),N(cross)));
 add('A','진입로 또는 교차 경로를 통과하거나 대향차와 회전 경로가 겹침',O(cross,A(opp,mv('Making Left Turn'),N(same)),A(opp,is('AZ',2),turn,N(pass),N(behind))));
 add('O','맞은편에서 접근하거나 반대 차로로 넘어가며 접촉함',opp);
 add('X','주차 차량을 지나는 방향을 경위에서 구분하기 어려움',A(pass,mv('Parked'),is('AZ',-1),N(behind),N(has('same direction','adjacent lane','alongside','overtak'))));
 add('S','차로 변경·합류 또는 같은 방향의 추월 중 접촉으로 분류함',same);
 add('R','직진 또는 뒤차 접근과 전면·후면 접촉이 함께 확인됨',simple);
 add('X','후방 이동 또는 주차 조작의 충돌 순서가 불명확함',O(reverse,mv('Parking Maneuver')));
 add('S','두 차가 같은 방향으로 나란히 회전하며 진로가 겹침',sameTurn);
 add('H','회전한 차량이 정지한 차의 맞은편으로 진입해 전면끼리 접촉함',A(ff,is('T','Stopped'),turn,is('AZ',2),oncoming));
 add('A','대향하던 직진차와 좌회전 차량의 경로가 교차함',A(is('AZ',4),mv('Making Left Turn'),thru));
 add('O','서로 반대 방향으로 진행하다 측면 또는 모서리가 접촉함',A(is('AZ',4),O(side,has('passed','as it passed','oncoming'))));
 add('A','서로 직교하는 진행 방향과 회전 또는 교차 지점 접촉이 확인됨',path);
 add('X','다른 차량의 선행 충격으로 접촉 순서를 특정하기 어려움',A(mv('Other, see Narrative'),has('a second','initial contact','came to rest','a third','multiple vehicles')));
 add('S','인접 차로나 같은 방향의 회전·측방 이동 중 접촉함',A(O(parallel,A(is('AZ',0),O(turn,side,mv('Lane / Road Departure')))),N(clash)));
 add('A','두 직진차가 교차로에 진입하며 한쪽 측면에 접촉함',A(has('intersection'),is('T','Proceeding Straight'),is('U','Proceeding Straight'),side,has('entered the intersection','a red light','red traffic light')));
 add('A','교차로에서 직진 경로와 다른 차량의 진입·회전 경로가 만남',A(is('S','Intersection'),thru,N(parallel),N(behind),N(is('AZ',0)),O(A(turn,has('left turn','turning left','turned left','across the','turning right','right turn from')),A(is('AZ',2),has('green light','red light','intersection','stop sign')))));
 add('H','두 전면이 접촉했고 경위의 진행 방향이 서로 반대임',A(is('AZ',4),ff,N(behind),N(turn)));
 add('X','진행 방향·충돌 순서 또는 접촉 경로를 특정할 근거가 부족함',fx?'TRUE':true);
 if(fx){fo.AQ=rules.slice(0,-1).reduceRight((s,x)=>'IF('+x.when+','+x.no+','+s+')',String(rules.length));return {fo,rules}}
 const r=rules.find(r=>r.when);
 return {key:r.key,reason:r.why,rule:r.no,sv:vals.V,cp:vals.W,dir:[vals.AX,vals.AY],gap:vals.AZ};
}
export const buildFormula=(i,source)=>calculate({},'',i,source);
export const analyze=(raw,narrative)=>calculate(raw,narrative);
export const definitions=buildFormula(7,"'원문'!$DL8").rules.map(({key,why,no})=>({key,why,no}));
