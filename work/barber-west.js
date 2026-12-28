import {stair as s,apron,tread,below} from './barber-steps.js';

// The west steps wrap the two corners of the landing. Both wells remain
// open to the sky, including the part of each below the surrounding plaza.
export function westCourt({box:B,quad:Q,rod:R,grade}){
 const {base,top,n,side,front,half,lip,back,rear,bottom,rail,post,north,south}=s;
 const stone='#b5afa2',pale='#d4cebd',joint='#746f65',steel='#c3caca',black='#282b2c',iron='#47453d';
 const block=(l,r,a,b,y,h,col,k='stone')=>B((l+r)/2,(h+y)/2,(a+b)/2,r-l,h-y,b-a,col,k);
 const bar=(p,q,w=.047,c=steel,k='steel')=>R(p,q,w,w,c,k);
 const upright=(x,d,y,t,w=.049)=>{
   bar([x,y-.037,d],[x,t,d],w);
   B(x,y+.014,d,.117,.027,.117,iron,'metal');
 };
 // The terrain is cut at the outer ring of this pavement. Render the same
 // transition as the walking surface, tied to the bare DEM at its four edges.
 function yard(l,r,a,b){
  const split=(u,v,m)=>[u,...m.filter(j=>j>u&&j<v),v];
  const xs=split(l,r,[-15.06,-14,-13,-11.98,-10,-7,-3,0,3,7,10,11.98,13,14,15.06]);
  const ds=split(a,b,[2.72,4.3,6,8,10,12,13.62,14.6,15.6,16.6,17.28]);
  const p=(x,d)=>[x,apron(x,d,grade(x,d))+.009,d];
  for(let i=1;i<xs.length;i++)for(let j=1;j<ds.length;j++){
   const x=xs[i-1],X=xs[i],d=ds[j-1],D=ds[j];
   Q(p(x,d),p(x,D),p(X,D),p(X,d),'#b5b3ac','pavers');
  }
 }
 yard(-15.22,15.22,2.53,rear);yard(-15.22,15.22,back,17.44);
 yard(-15.22,north.start,rear,back);yard(south.end,15.22,rear,back);
 // Bridge from the entry to the cross landing.
 block(-7.79,7.79,1.74,rear,bottom-.21,top-.012,stone);
 block(-1.57,1.57,-.22,1.76,base-.21,top,'#aca598','concrete');
 block(north.end,south.start,rear,back,bottom-.21,top-.01,stone);
 block(-7.79,7.79,1.76,rear,top-.085,top,'#bdb8a9','concrete');
 block(north.end,south.start,rear,back,top-.07,top,'#bdb8a9','concrete');
 for(let i=0;i<n;i++){
  const [a,d,y]=tread(i);
  // Continuous L-shaped joints prevent cracks, including at diagonal corners.
  block(-a,a,back,d,base-.17,y,'#b4ac9b','concrete');
  const z=i===0?back:d-front;
  block(-a,a,d-.04,d+.009,y-.03,y+.002,pale,'matte');
  block(-a,a,d-.001,d+.005,y-.144,y-.110,'#867e6e','matte');
  for(const t of [-1,1]){
   const x=a*t;
   B(x,y-.012,(back+d)/2,.024,.03,d-back,pale,'matte');
   B(x,y-.127,(back+d)/2,.01,.029,d-back,joint,'matte');
   for(const v of [.062,.078,.096]){
    B(0,y+.002,d-v,2*a-2*v,.004,.007,joint,'matte');
    B(x-t*v,y+.002,(back+d-v)/2,.007,.004,d-v-back,joint,'matte');
   }
   for(let f=back+1.21+(i%2)*.28;f<d;f+=1.72)
    B(x-t*side/2,y+.002,f,side,.004,.009,'#8e887d','matte');
  }
  for(let j=-5;j<=5;j++){
   const x=j*1.65+((i%2)?-.477:.346);
   if(Math.abs(x)>a-.29)continue;
   B(x,y+.002,(d+z)/2,.009,.004,d-z,'#8c8576','matte');
   B(x,y-.076,d+.011,.009,.15,.008,'#807866','matte');
  }
 }
 const [outer,toe]=tread(n-1);
 for(const t of [-1,1]){
  const x=rail*t;
  const p=(i,h)=>[x,tread(i)[2]+h,tread(i)[1]-.13];
  for(const j of [0,4,9]){
   const [a,y,z]=p(j,0); upright(a,z,y,y+.94);
  }
  for(const h of [.94,.77]){
   bar(p(0,h),p(n-1,h));
   bar(p(0,h),[x,top+h,lip-.56]);
   bar(p(n-1,h),[x,tread(n-1)[2]+h,toe+.42]);
  }
  upright(x,lip-.56,top,top+.94);
  upright(x,toe+.42,base,tread(n-1)[2]+.94);
  // Low stone cheeks behind the side stairs, with transparent screens
  // that follow their pitch. The front and both lateral approaches are open.
  for(let i=0;i<n;i++){
   const [a,,y]=tread(i),x=t*(i===0?(post+half)/2:a-side/2);
   const w=i===0?half-post:side;
   B(x,(bottom+y)/2,back,w,y-bottom+.18,.154,'#a29c90');
   B(x,y+.093,back,w,.096,.216,pale);
  }
  const f=(x,h)=>[x*t,h,back];
  const screen=(x,y,u,v)=>{
   Q(f(x,y+.12),f(u,v+.12),f(u,v+1.015),f(x,y+1.015),'#76a198','poolglass');
   bar(f(x,y+1.01),f(u,v+1.01),.056);
   bar(f(x,y+.814),f(u,v+.814),.04);
   bar(f(x,y+.105),f(u,v+.105),.023,'#526562');
  };
  screen(post,top,half,top);
  screen(half,top,outer+.25,base);
  bar(f(outer+.25,base+.12),f(outer+.25,base+1.01),.045);
  // The two lanterns are freestanding at the street edge of the bridge.
  const a=t*post;
  B(a,top+.49,back,.57,.98,.59,'#978f7e');
  for(const [y,w,h,col] of [[.1,.66,.19,pale],[.21,.62,.054,joint],[.92,.625,.104,pale],[1.012,.66,.08,'#9d9381']])
   B(a,top+y,back,w,h,w,col);
  for(const [y,w,h] of [[1.114,.35,.14],[1.305,.188,.256],[1.966,.108,1.24],[2.51,.176,.149],[2.625,.329,.091],[3.31,.481,.08],[3.42,.272,.145],[3.569,.092,.172]])
   B(a,top+y,back,w,h,w,black,'metal');
  B(a,top+2.955,back,.364,.616,.364,'#ffefcc','light');
  for(const b of [-1,1])for(const r of [-1,1]){
   bar([a+b*.169,top+2.65,back+r*.169],[a+b*.2,top+3.265,back+r*.2],.04,black);
   bar([a+b*.2,top+3.32,back+r*.2],[a,top+3.5,back],.045,black);
  }
  for(const r of [-1,1])for(let j=0;j<12;j++){
   const p=i=>[a+r*.128+.116*Math.cos(i*Math.PI/6),top+1.287+.162*Math.sin(i*Math.PI/6),back];
   bar(p(j),p(j+1),.028,black);
  }
 }
 // North starts on Learners' Walk. South starts upstairs at the lantern.
 for(const w of [north,south]){
  const ext=w===north,dir=ext?-1:1;
  const {start,end,level,pitch}=w;
  const heel=start+w.n*pitch;
  for(let j=0;j<w.n;j++){
   const a=start+j*pitch,y=below(w,j+1);
   block(a,a+pitch,rear,back,bottom-.22,y,'#a29f98','concrete');
   block(a,a+.048,rear,back,y-.026,y+.003,pale,'matte');
   block(a+.071,a+.088,rear,back,y-.008,y+.004,joint,'matte');
  }
  block(heel,end,rear,back,bottom-.2,bottom,'#928d81','concrete');
  const u=(end+heel)/2;
  B(u,bottom+.006,back-.28,1.11,.015,.158,'#302f2a','metal');
  for(let j=-6;j<=6;j++)B(u+j*.08,bottom+.018,back-.28,.021,.009,.155,'#78776e','steel');
  // Two retained walls terminate the stairs at sunken door landings.
  const cap=ext?top:base+.57;
  B(end,(cap+bottom)/2,6.19,.16,cap-bottom+.16,2.13,'#968f84');
  B(end,cap+.079,6.19,.246,.12,2.26,pale);
  const bridge=ext?-7.79:7.79;
  if(!ext)block(bridge,end,rear-.14,rear,bottom-.1,base+.54,stone);
  if(ext)block(start,bridge,rear-.14,rear,bottom-.1,base+.54,stone);
  const far=ext?start:end;
  const edge=dir*(outer-.06);
  block(Math.min(far,edge),Math.max(far,edge),back-.083,back+.087,bottom-.15,base+.51,'#989185');
  B((far+edge)/2,base+.525,back,Math.abs(far-edge),.12,.246,pale);
  bar([edge,base+1.02,back],[far,base+1.02,back],.053);
  for(const x of [edge,far])bar([x,base+.5,back],[x,base+1.02,back]);
  // Opaque cellar door recessed into the building-side retaining wall.
  B(u,bottom+1.11,rear+.016,1.35,2.22,.098,'#514d46','metal');
  B(u,bottom+1.04,rear+.074,1.125,2.06,.057,'#5c5548','metal');
  B(u,bottom+1.48,rear+.112,.735,.72,.025,'#263744','darkglass');
  B(u+.395,bottom+.927,rear+.158,.042,.3,.065,steel,'steel');
  B(u,bottom+2.258,rear+.09,1.51,.12,.237,pale);
  B(u,bottom+2.161,rear+.139,.46,.06,.111,'#ffe3ae','light');
  for(const z of [rear+.152,back-.152]){
   const p=(j,h)=>[start+j*pitch,below(w,j)+h,z];
   for(let h of [.92,.695]){
    bar(p(0,h),p(w.n,h));bar([start-.23,level+h,z],p(0,h));
    bar(p(w.n,h),[heel+.28,bottom+h,z]);
   }
   for(const j of [0,4,8,12,...(ext?[]:[16,21])])
    bar(p(j,-.15),p(j,.92),.042);
  }
  // The back path is separated from each opening by a glass guard.
  const a=ext?end:start,b=bridge;
  Q([a,top,rear],[b,top,rear],[b,top+.986,rear],[a,top+.986,rear],'#7da19f','poolglass');
  bar([a,top+1,rear],[b,top+1,rear],.058);
  for(const x of [a,b])upright(x,rear,top,top+1);
  if(ext){
   Q([a,top,rear],[a,top,back],[a,top+.986,back],[a,top+.986,rear],'#7da19f','poolglass');
   bar([a,top+1,rear],[a,top+1,back],.058);
   upright(a,back,top,top+1);
  }
 }
}

// Old Library. All dimensions are estimated in the survey frame of the doors.
// The upper hall, two stone wings and projecting bays are separate volumes.
const grey='#b7b1a7',ash='#c5bfb1',cap='#d2cdbf',shade='#787670',deep='#4c504e',lead='#393e3c';
const granite=['#aba79d','#a5a297','#b3b0a5','#9e9b95','#c2bfb4','#a09d92'];
const face=2.74,soffit=5.0;
export function westMasonry(f){
 const {box:B,rod:R,quad:Q,tri:T}=f;
 const block=(x,w,d,D,y,Y,c,k='stone')=>B(x,(Y+y)/2,(D+d)/2,w,Y-y,D-d,c,k);
 function checkers(x,y,d,cols,rows,pitch){
  for(let j=0;j<cols;j++)for(let i=0;i<rows;i++){
   const t=x+pitch*(j-(cols-1)*.5),v=y+pitch*i;
   B(t,v,d,pitch-.006,pitch-.006,.058,(j+i)%2?'#8f8676':cap);
  }
  B(x,y-.145,d,cols*pitch+.5,.082,.12,ash);
 }
 // The six west lights have narrow stone mullions, leaded panes and a
 // full-width transom. The side lights turn the corner on both returns.
 function readingBay(x){
  const w=5.30;
  block(x,w,face-.02,soffit,-1.92,11.1,grey);
  for(let j=0;j<5;j++)B(x,-1.089+.41*j,soffit+.049,w+.069,.402,.145,j===4?ash:grey);
  for(const [h,a,t,c] of [[.818,.19,.163,ash],[.968,.25,.111,cap],[9.885,.21,.16,ash],[10.037,.524,.159,deep],[10.182,.562,.137,shade],[10.297,.572,.116,ash],[10.761,.114,.873,grey],[11.25,.312,.135,cap]]){
   B(x,h,(face+soffit)/2,w+a,t,soffit-face+a,c);
  }
  for(let i=-3;i<=3;i++)B(x+i*.741,10.775,soffit+.056,.725,.559,.023,granite[(i+9)%6]);
  function glass(side,n,width,y,h,upper){
   const pitch=width/n;
   const p=(a,v,d)=>side===0?[x+a,v,soffit+d]:[x+side*(w/2+d),v,3.896+a];
   const piece=(a,v,d,W,H,D,c,k='stone')=>B(...p(a,v,d),side?D:W,H,side?W:D,c,k);
   piece(0,y+h/2,.025,width+.17,h+.197,.062,deep);
   for(let j=0;j<n;j++){
    const a=(j-(n-1)*.5)*pitch;
    piece(a,y+h/2,.064,pitch-.117,h,.022,'#53606a','darkglass');
    for(const t of [-1,1])piece(a+t*pitch*.141,y+h/2,.085,.018,h,.019,lead,'metal');
    for(let k=1;k<(upper?10:5);k++)piece(a,y+h*k/(upper?10:5),.085,pitch-.119,.019,.024,lead,'metal');
   }
   for(let j=0;j<=n;j++)
    piece((j-n/2)*pitch,y+h*.5,.152,j===0||j===n?.173:.119,h+.14,.278,cap);
   piece(0,y-.087,.135,width+.394,.174,.368,ash);
   piece(0,y+h+.153,.107,width+.45,.301,.249,cap);
   if(upper)piece(0,y+h/2,.153,width+.081,.14,.256,ash);
  }
  for(const [y,h,upper] of [[1.232,2.079,false],[5.985,3.529,true]]){
   glass(0,6,4.516,y,h,upper);
   for(const sign of [-1,1])glass(sign,2,1.503,y,h,upper);
  }
  for(const sign of [-1,1]){
   for(let j=0;j<15;j++)B(x+sign*2.478,1.258+.59*j,soffit+.066,.365,.581,.163,j%5?ash:grey);
   for(let j=0;j<2;j++){
    const t=x+sign*(.576+j*.845);
    B(t,-.475,soffit+.111,.517,.863,.076,'#434549','darkglass');
    B(t,-.942,soffit+.14,.611,.083,.197,cap);
   }
  }
  for(let i=-2;i<=2;i++)
   B(x+i*.984,4.49+(i%2)*.31,soffit+.01,.273,.134,.029,'#918f88');
 }
 for(const t of [-1,1]){
  // Each bay occupies about half its supporting wall. The strips either
  // side remain solid and are not glazed by the former model.
  const x=10.33*t;
  block(x,11.24,-14.86,face,-3.18,12.57,grey);
  block(x,11.39,-14.86,face+.069,12.567,12.712,ash);
  block(x,11.496,-14.86,face+.124,12.711,12.80,cap);
  block(x,11.02,-14.7,face-.14,12.78,12.845,'#787b78','metal');
  B(x,1.015,face+.039,11.28,.107,.158,ash);
  for(let j=0;j<3;j++)B(x,-.444+j*.514,face+.033,11.246,.503,.118,ash);
  for(const [a,z,w] of [[4.931,face,.5],[15.49,face,.794]]){
   for(let j=0;j<23;j++){
    B(t*a,.601+j*.515,z+.082,w-(j%2)*.127,.505,.194,j%3===0?ash:grey);
   }
   for(const y of [.368,5.201,11.622])B(t*a,y,z+.1,w+.14,.117,.37,ash);
   B(t*a,12.05,z+.104,w,.754,.27,grey);
   B(t*a,12.618,z+.128,w+.115,.176,.317,cap);
   checkers(t*a,11.93,z+.226,3,3,.19);
  }
  checkers(t*6.91,11.976,face+.031,6,3,.214);
  B(t*6.14,6.213,face+.039,.069,12.24,.132,'#847f77','metal');
  B(t*13.29,5.506,face+.116,.098,11.036,.123,'#73685a','metal');
  for(let j=0;j<5;j++)B(t*13.29,1.204+j*2.138,face+.164,.155,.064,.111,deep,'metal');
  R([t*15.53,11.27,face],[t*15.56,11.074,face+.75],.116,.131,deep,'metal');
  readingBay(t*10.439);
 }
 upperRoom(f,checkers);
}
// Central rear reading room, visibly taller than both projecting blocks.
function upperRoom({box:B,quad:Q,tri:T,rod:R,path},checkers){
 const wall=-2.27,g=-.83,edge=4.58,high=20.296,ridge=22.67;
 const shaft=(x,y,z,a,h,d,col,k='stone')=>B(x,y+h/2,z,a,h,d,col,k);
 const strip=(p,q,w,t,col,k='stone')=>R(p,q,w,t,col,k);
 B(0,12.59,-9.696,29.56,14.25,14.852,'#b1aca3');
 B(0,13.738,-5.415,edge*2,12.92,9.17,grey);
 B(0,8.65,-.964,9.436,2.36,4.713,'#a49f97');
 B(0,9.84,-.961,9.462,.172,4.926,ash);
 // Vertical upper section and the slate roof of the long east-west hall.
 T([-edge,20.17,g],[edge,20.17,g],[0,ridge,g],grey);
 T([-edge,20.17,-10],[0,ridge,-10],[edge,20.17,-10],grey);
 for(const t of [-1,1]){
  const end=t*14.88;
  Q([end,19.72,wall],[end,19.72,-16.71],[end,21.011,-9.22],[end,21.011,-8.6],ash);
  Q([end,19.725,wall],[end,21.011,-8.76],[0,21.011,-8.76],[0,19.725,wall],'#575b5e','metal');
  Q([end,21.011,-8.76],[end,19.71,-16.71],[0,19.71,-16.71],[0,21.011,-8.76],'#5f6368','metal');
  for(let j=0;j<8;j++){
   const d=wall-.794*j;
   B(t*9.64,19.766+j*.158,d,10.18,.049,.061,'#787973','metal');
  }
  for(const d of [wall,-16.69])strip([end,19.85,d],[end,21.25,-8.7],.234,.218,cap);
  strip([end,19.85,wall],[end,21.25,-8.7],.31,.103,ash);
  const slope=(r,h,z)=>[t*edge*r,ridge-(ridge-high)*r+h,z];
  Q(slope(0,0,g),slope(1,0,g),slope(1,0,-10),slope(0,0,-10),'#686762','metal');
  Q(slope(0,0,g+.01),slope(1,0,g+.01),slope(1,-.38,g+.01),slope(0,-.38,g+.01),grey);
  for(const [h,d,w,c] of [[.044,.122,.204,ash],[-.33,.13,.156,deep],[-.49,.195,.212,cap],[-.771,.12,.29,ash]]){
   strip(slope(0,h,g+d),slope(1,h,g+d),.319,w,c);
  }
  for(let j=1;j<5;j++){
   const a=j/5;
   B(...slope(a,-.675,g+.286),.139,.147,.127,shade);
  }
  // High checker frieze, two small paired windows and blind stone panels.
  B(t*9.726,19.632,wall+.07,10.34,.235,.361,cap);
  B(t*9.836,16.759,wall+.056,10.11,.141,.208,shade);
  for(const x of [6.38,12.737])B(t*x,16.83,wall+.122,3.704,.144,.304,ash);
  checkers(t*9.66,18.915,wall+.022,13,3,.305);
  B(t*9.66,18.624,wall+.145,4.443,.134,.323,cap);
  for(const x of [4.64,14.53]){
   shaft(x*t,12.02,wall+.069,.39,7.685,.306,ash);
   for(const y of [16.781,19.71])B(x*t,y,wall+.153,.618,.145,.542,cap);
  }
  for(const d of [1,-1]){
   const x=t*9.66+d*2.437;
   B(x,15.52,wall+.058,.427,.488,.137,ash);
   T([x-.216,15.29,wall+.129],[x,15.13,wall+.129],[x+.216,15.29,wall+.129],ash);
  }
  // Side lights of the great window and the smaller pairs above the stone wings.
  for(const [x,y,h,w,z,count] of [[t*9.66,13.974,2.18,1.52,wall,1],[t*3.59,9.88,5.45,1.36,g,3]]){
   shaft(x,y,z+.044,w+.125,h+.03,.09,deep);
   shaft(x,y,z+.108,w-.082,h,.044,'#59636a','warmglass');
   for(let i=-1;i<=1;i++)shaft(x+i*w/2,y-.065,z+.182,i===0?.093:.152,h+.127,.24,ash);
   for(let i=1;i<8;i++)if(i!==4)shaft(x+(i-4)*w/8,y,z+.141,.019,h,.018,lead,'metal');
   for(let j=1;j<h/.296;j++)B(x,y+.296*j,z+.144,w,.018,.026,lead,'metal');
   B(x,y-.046,z+.159,w+.35,.155,.261,cap);
   B(x,y+h+.099,z+.158,w+.32,.223,.266,ash);
   for(let j=1;j<count;j++)B(x,y+j*h/count,z+.172,w+.041,.103,.216,ash);
   if(count===1){
    const hood=[-1,-.5,0,.5,1].map(i=>[x+i*.926,y+h+.32+.174*(1-i*i),z+.185]);
    path(hood,.089,.092,deep);path(hood.map(([x,y,z])=>[x,y+.115,z+.008]),.239,.134,cap);
   }
  }
  for(const x of [2.487,4.425]){
   const y=x<3?14.054:15.328;
   shaft(t*x,9.85,g+.27,.543,y-9.85,.565,grey);
   B(t*x,y,g+.238,.593,.137,.652,ash);
   B(t*x,y+.324,g+.181,.441,.535,.504,ash);
   T([x*t-.265,y+.571,g+.446],[x*t+.265,y+.571,g+.446],[x*t,y+1.21,g+.446],cap);
   B(x*t,y+1.176,g+.354,.115,.192,.204,shade);
  }
  shaft(t*4.352,16.004,g+.059,.311,4.184,.197,ash);
 }
 // Five lights under a pointed arch. The tracery follows the same curve as
 // the glazing instead of being painted onto a rectangular backing.
 const arch=x=>16.957-.461*Math.abs(x)-.228*x*x;
 const W=1.923,low=9.796;
 for(let i=0;i<30;i++){
  const a=W*(i/15-1),b=W*((i+1)/15-1);
  Q([a,low,g+.044],[b,low,g+.044],[b,arch(b),g+.044],[a,arch(a),g+.044],'#596369','warmglass');
 }
 for(let i=1;i<20;i++){
  const x=W*(i/10-1);
  if(i%4)shaft(x,low,g+.078,.017,arch(x)-low,.021,lead,'metal');
 }
 for(let j=1;j<24;j++){
  const y=low+.293*j,w=Math.min(W,(-.461+Math.sqrt(.461**2+.912*(16.957-y)))/.456);
  B(0,y,g+.074,2*w,.018,.023,lead,'metal');
 }
 for(let i=0;i<=5;i++){
  const x=W*(i/2.5-1),outside=i===0||i===5,top=outside?arch(x):15.133;
  shaft(x,low,g+.174,outside?.179:.103,top-low,.236,cap);
 }
 for(const y of [9.87,11.461,13.035])B(0,y,g+.174,2*W+.177,.112,.245,ash);
 for(const t of [-1,1]){
  const curve=Array.from({length:12},(_,j)=>[t*W*j/11,arch(W*j/11),g+.162]);
  path(curve,.249,.201,cap);
  path(curve.map(([x,y,d])=>[x*1.057,y+.15,d+.021]),.263,.087,ash);
  const lacing=pts=>path(pts.map(([x,h])=>[x*t,h,g+.181]),.176,.111,cap);
  lacing([[0,16.24],[.684,15.687],[1.453,15.15],[W,14.491]]);
  lacing([[.385,15.09],[.385,15.91],[.385,arch(.385)]]);
  lacing([[1.153,15.08],[1.153,arch(1.153)]]);
  lacing([[.385,14.493],[1.153,15.338]]);
  lacing([[1.153,14.493],[.385,15.338]]);
  lacing([[1.153,14.16],[1.53,14.677],[W,14.16]]);
  lacing([[1.53,14.662],[1.53,arch(1.53)]]);
  lacing([[0,15.348],[.385,14.891]]);
  for(const x of [.77,1.606])B(t*x,12.591,g+.13,.208,.241,.082,'#445259','metal');
 }
 shaft(0,15.352,g+.171,.114,1.56,.181,ash);
 B(0,9.866,g+.171,8.939,.158,.503,cap);
 // Carved ridge finial and stepped corbel.
 for(const [y,w,h,d,c] of [[20.11,.806,.135,.504,shade],[20.276,1.034,.195,.633,cap],[20.595,.93,.45,.544,grey],[21.204,.738,.893,.541,ash],[21.783,.882,.247,.671,shade],[21.952,1.069,.193,.793,cap],[22.345,.847,.634,.822,ash],[22.747,1.014,.146,.901,cap],[22.887,.806,.145,.78,shade],[23.06,.594,.214,.547,ash],[23.243,.345,.161,.363,cap],[23.374,.136,.165,.195,ash]]){
  B(0,y,g+.385,w,h,d,c);
 }
 for(let i=-1;i<=1;i++)B(i*.239,22.373,g+.807,.102,.274,.047,shade);
}
