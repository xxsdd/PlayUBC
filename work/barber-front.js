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
 // The terrace over the porch is open between the two stone wings.
 B(0,7.6,-2.05,9.436,4.46,2.42,'#a49f97');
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
