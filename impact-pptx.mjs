// Use the same vehicle geometry as the interactive report. Each SVG part becomes
// a native editable freeform or ellipse within a single PowerPoint group.
import {vehicleArt} from './impact-areas.mjs?v=20261224.2';
import {rate} from './impact.mjs?v=20261222.11';
const emu=n=>Math.round(n*914400), fmt=n=>n.toLocaleString('ko-KR');
const X=x=>8+(x-500)*.015, Y=y=>4.23+(y-260)*.015;
const hex=c=>c.slice(1).toUpperCase().replace(/^(.)(.)(.)$/,'$1$1$2$2$3$3');
function paint(color,opacity=1){
 if(!color||color==='none')return '<a:noFill/>';
 const alpha=opacity<1?`<a:alpha val="${Math.round(100000*opacity)}"/>`:'';
 const rgb=val=>`<a:srgbClr val="${val}">${alpha}</a:srgbClr>`;
 if(color.startsWith('#'))return `<a:solidFill>${rgb(hex(color))}</a:solidFill>`;
 const [angle,...colors]=({
  'url(#sv-paint)':[90,'96AEBB','F9FCFF','ECF3F7','DFEAF1','8FA7B6'],
  'url(#sv-glass)':[70,'0E2C46','2B5975','142D42'],
  'url(#sv-roof)':[5,'D8E6ED','F8FBFD','CEDFE9']
 })[color];
 return `<a:gradFill rotWithShape="1"><a:gsLst>${colors.map((c,i)=>`<a:gs pos="${Math.round(i*100000/(colors.length-1))}">${rgb(c)}</a:gs>`).join('')}</a:gsLst><a:lin ang="${angle*60000}" scaled="1"/></a:gradFill>`;
}

// Only the path commands used by the vehicle artwork. Reflected handles keep
// the lower half of the body and the rear bumper smooth after conversion.
function freeform(d,mirror){
 const parts=d.match(/[a-z]|-?(?:\d*\.)?\d+/gi),steps=[],points=[];
 let i=0,x=0,y=0,c,handle;
 const n=()=>Number(parts[i++]),pt=()=>[n(),n()];
 while(i<parts.length){
  if(/[a-z]/i.test(parts[i]))c=parts[i++];
  let op='lnTo',a=[];
  switch(c){
   case 'M':op='moveTo';c='L';a=[pt()];break;
   case 'L':a=[pt()];break;
   case 'H':a=[[n(),y]];break;
   case 'h':a=[[x+n(),y]];break;
   case 'V':a=[[x,n()]];break;
   case 'Q':op='quadBezTo';a=[pt(),pt()];break;
   case 'C':op='cubicBezTo';a=[pt(),pt(),pt()];break;
   case 'S':op='cubicBezTo';a=[handle?[2*x-handle[0],2*y-handle[1]]:[x,y],pt(),pt()];break;
   case 'Z':steps.push(['close',[]]);c=null;continue;
   default:throw new Error('지원되지 않는 차량 윤곽선');
  }
  handle=op==='cubicBezTo'?a[1]:null;
  [x,y]=a.at(-1);
  const xy=a.map(([u,v])=>[u,mirror?520-v:v]);
  points.push(...xy);steps.push([op,xy]);
 }
 const xs=points.map(a=>a[0]),ys=points.map(a=>a[1]);
 const l=Math.min(...xs),t=Math.min(...ys),w=Math.max(1,Math.max(...xs)-l),h=Math.max(1,Math.max(...ys)-t);
 const instructions=steps.map(([op,a])=>a.length?`<a:${op}>${a.map(([u,v])=>`<a:pt x="${u-l}" y="${v-t}"/>`).join('')}</a:${op}>`:'<a:close/>').join('');
 const geom=`<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="l" t="t" r="r" b="b"/><a:pathLst><a:path w="${w}" h="${h}">${instructions}</a:path></a:pathLst></a:custGeom>`;
 return {l,t,w,h,geom};
}
function carGroup(){
 let mirror=false,index=0;
 const pieces=[];
 for(const [tag] of vehicleArt.matchAll(/<path [^>]*>|<circle [^>]*>|<g transform="[^"]+">|<\/g>/g)){
  if(tag.startsWith('<g ')){mirror=true;continue}
  if(tag==='</g>'){mirror=false;continue}
  const a=Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]+)"/g)].map(m=>[m[1],m[2]]));
  const {l,t,w,h,geom}=a.d?freeform(a.d,mirror):{l:+a.cx-a.r,t:+a.cy-a.r,w:2*a.r,h:2*a.r,geom:'<a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>'};
  const line=`<a:ln w="${Math.round(13716*Number(a['stroke-width']||1))}" cap="rnd">${paint(a.stroke,a.opacity)}<a:round/></a:ln>`;
  const title=index===0?'차체':!a.d?'지붕 센서':index<33?(mirror?'좌측':'우측')+' 외장':'유리와 차체';
  pieces.push(`<p:sp><p:nvSpPr><p:cNvPr id="${1001+index}" name="${title} ${++index}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${l}" y="${t}"/><a:ext cx="${w}" cy="${h}"/></a:xfrm>${geom}${paint(a.fill,a.opacity)}${line}</p:spPr></p:sp>`);
 }
 return `<p:grpSp><p:nvGrpSpPr><p:cNvPr id="1000" name="자율차 평면도" descr="전면은 왼쪽, 차량 우측은 위쪽"/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="${emu(X(200))}" y="${emu(Y(115))}"/><a:ext cx="${emu(9)}" cy="${emu(4.35)}"/><a:chOff x="200" y="115"/><a:chExt cx="600" cy="290"/></a:xfrm></p:grpSpPr>${pieces.join('')}</p:grpSp>`;
}
export async function areaPptx(summary,{label,type,scope,engaged,selection},PptxGenJS=globalThis.PptxGenJS,Zip=globalThis.JSZip){
 if(!summary.n)throw new Error('선택한 사고가 없습니다.');
 if(!PptxGenJS||!Zip)throw new Error('PPTX 저장 기능을 불러오지 못했습니다. 페이지를 새로고침해 주세요.');
 const ppt=new PptxGenJS();
 ppt.defineLayout({name:'REPORT_16_9',width:16,height:9});ppt.layout='REPORT_16_9';
 const title=label==='선택 전체'?'자율차 주요 손상 부위':label+' 사고 주요 손상 부위';
 ppt.title=title;ppt.author='ADS Report Studio';
 const slide=ppt.addSlide(),navy='133A51',muted='476479',teal='006C65',blue='2F6386',gray='A3B6C2';
 const txt=(objectName,value,x,y,w,h,fontSize,color=navy,bold=false,align='center')=>{
  slide.addText(value,{objectName,x,y,w,h,fontFace:'Malgun Gothic',fontSize,margin:0,align,valign:'middle',paraSpaceAfter:0,paraSpaceBefore:0,bold,color,lang:'ko-KR',wrap:false,fit:'shrink'});
 };
 const line=(objectName,x,y,w,h,color,width=1.25)=>slide.addShape('line',{objectName,x,y,w,h,line:{color,width}});
 txt('슬라이드 제목',title,.48,.17,11.3,.55,30,navy,true,'left');
 txt('전체 사고 건수',`자율차 기준  ${fmt(summary.n)}건`,11.82,.22,3.68,.46,20,teal,true,'right');
 const detail=[selection,scope?'30초 기준 경량차':'',type?type:'',engaged?'충돌 시 ADS 운행':''].filter(Boolean).join('   ·   ');
 txt('선택 조건',detail,.5,.8,15,.35,detail.length>90?12:14,muted,false,'left');
 line('상단 구분선',.5,1.22,15,0,'C9D9E0',1);
 // This placeholder establishes the correct layer beneath the editable pins.
 slide.addShape('rect',{objectName:'SV_CAR',x:X(200),y:Y(115),w:9,h:4.35});
 const peak=Math.max(...summary.parts.slice(0,8).map(p=>p.rows.length));
 for(const p of summary.parts){
  const {i,name,rows}=p,n=rows.length,percent=rate(n,summary.n);
  if(i>=8){
   const left=.55+3.76*(i-8);
   txt(name+' 명칭',name,left,7.72,1.04,.37,15,muted,true);
   txt(name+' 건수',fmt(n)+'건',left+1.05,7.72,1.1,.37,16,navy,true,'right');
   txt(name+' 비율',percent,left+2.28,7.72,1.2,.37,16,muted,false,'left');
   continue;
  }
  const front=i===3,side=front||i===4,bottom=i>4;
  const cx=side?(front?1.6:14.4):X(p.x*10);
  const px=side?X(front?201:799):cx,py=side?Y(260):Y(bottom?520-p.y:p.y);
  const y=side?3.76:bottom?6.57:1.32;
  const accent=n&&n===peak?teal:n?blue:gray;
  if(side)line(name+' 지시선',Math.min(px,front?3:13),py,Math.abs(px-(front?3:13)),0,accent);
  else line(name+' 지시선',px,bottom?py:2.16,0,bottom?6.5-py:py-2.16,accent);
  slide.addShape('ellipse',{objectName:name+' 위치',x:px-.084,y:py-.084,w:.168,h:.168,fill:{color:accent},line:{color:'FFFFFF',width:1.8}});
  txt(name+' 명칭',name+'  '+p.code,cx-1.34,y,2.68,.34,16,n?accent:muted,true);
  txt(name+' 건수',fmt(n)+'건',cx-1.34,y+.36,1.33,.44,21,navy,true,'right');
  txt(name+' 비율',percent,cx+.09,y+.36,1.28,.44,20,n?accent:muted,true,'left');
 }
 line('보조 부위 구분선',.5,7.55,15,0,'C9D9E0',1);
 txt('부위 집계 기준','NHTSA SGO의 SV Contact Area 기준입니다. 손상 없이 접촉만 한 사례도 포함하며, 한 사고에 여러 부위를 표시할 수 있습니다.',.52,8.32,14.98,.42,14,muted,false,'left');
 const zip=await Zip.loadAsync(await ppt.write({outputType:'arraybuffer'}));
 const path='ppt/slides/slide1.xml',xml=await zip.file(path).async('string');
 const token=xml.match(/<p:sp>(?:(?!<\/p:sp>)[\s\S])*?name="SV_CAR"[\s\S]*?<\/p:sp>/)?.[0];
 if(!token)throw new Error('차량 도형을 생성할 수 없습니다.');
 zip.file(path,xml.replace(token,carGroup()));
 return zip.generateAsync({type:'uint8array',compression:'DEFLATE'});
}
