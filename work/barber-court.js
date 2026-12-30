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
  B(a,top+.49,back,.76,.98,.76,'#8d897b');
  for(const [y,w,h,col] of [[.1,.88,.19,'#a08f78'],[.21,.82,.054,joint],[.95,.84,.12,pale],[1.05,.6,.09,'#9d9381']])
   B(a,top+y,back,w,h,w,col);
  for(const [y,w,h] of [[1.16,.3,.16],[1.34,.16,.22],[2.15,.1,1.5],[2.94,.15,.12],[3.05,.24,.1],[4.02,.05,.2]])
   B(a,top+y,back,w,h,w,black,'metal');
  // Round, tapered opal lantern in crossed straps under a pointed lid.
  const g=(k,r,y)=>[a+r*Math.cos(k*Math.PI/5),top+y,back+r*Math.sin(k*Math.PI/5)];
  for(let k=0;k<10;k++){
   Q(g(k,.17,3.12),g(k+1,.17,3.12),g(k+1,.235,3.68),g(k,.235,3.68),'#fff6e2','light');
   for(const [r,y] of [[.178,3.11],[.243,3.68]])bar(g(k,r,y),g(k+1,r,y),.04,black,'metal');
   if(k%2===0){bar(g(k,.176,3.13),g(k+2,.24,3.67),.016,black,'metal');bar(g(k+2,.176,3.13),g(k,.24,3.67),.016,black,'metal');}
   Q(g(k,.25,3.7),g(k+1,.25,3.7),g(k+1,.05,3.93),g(k,.05,3.93),'#5a666b','metal');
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
