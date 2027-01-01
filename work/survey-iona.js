import {elevation,lobbyDoors} from './survey-faces.js';

// Iona Building, 6000 Iona Drive. Union College of 1927, the tower of 1934
// and the 1962 stone facing. Exterior references:
// https://commons.wikimedia.org/wiki/File:Iona_Building,_University_of_British_Columbia.jpg
// https://blogs.ubc.ca/kevinmilligan/2014/01/07/the-iona-building-new-home-of-the-vancouver-school-of-economics/
// The outline is surveyed. Heights were scaled from the 12 m entrance front
// in street level views; the shoulders beside the tower are estimates.
const granite='#a5a8a8',ashlar='#d3d2ca',stucco='#b9bcb6',slate='#85898b',
  cream='#d9d4c4',lead='#aaa89c',shade='#7d8081',siding='#dfdfd8',deck='#8f8f89';
const odd=['#777a7c','#7e6f66','#8d8378','#c2c3bf','#868a8d','#74655d'];

// Heads are measured from the springing line; S runs from -1 to 1.
const heads={
  flat:()=>0,
  round:s=>1-s*s,
  point:s=>1-Math.abs(s)**1.65,
  gable:s=>1-Math.abs(s)
};
const win=(x,y,t,w,more={})=>({x,y,t,w,head:'flat',rise:0,cols:Math.max(1,Math.round(w/.72)),...more});
const arched=(x,y,t,w,rise,more)=>win(x,y,t,w,{head:'round',rise,...more});
const row=(n,pitch,start,make)=>Array.from({length:n},(_,i)=>make(start+i*pitch,i));
const mixed=n=>{const k=Math.imul(n^(n>>>15),0x2c1b3c6d);return ((k^(k>>>12))>>>0)/4294967296};

function head(o){
  const n=o.rise?o.head==='gable'?2:o.open?8:4:1,spring=o.t-o.rise;
  return Array.from({length:n+1},(_,i)=>{
    const s=2*i/n-1;return [o.x+s*o.w/2,spring+o.rise*heads[o.head](s)];
  });
}
const headAt=(o,x)=>o.t-o.rise+o.rise*heads[o.head](Math.max(-1,Math.min(1,2*(x-o.x)/o.w)));

// Dressed stone trim. Ends and the side against the wall are never in view,
// except on a coping, whose inner side shows from the roofs above.
function trim(g,f,x,y,d,w,h,depth,inner=false){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,a=d-depth/2,e=d+depth/2;
  f.panel(l,r,b,t,e,ashlar,'stone');
  f.shelf(l,r,t,a,e,ashlar,'stone');
  if(inner)f.panel(l,r,b,t,a,ashlar,'stone');else f.shelf(l,r,b,a,e,ashlar,'stone');
}
function window(g,f,o,d,seed){
  const e=d-(o.depth??.25),top=head(o),l=o.x-o.w/2,r=o.x+o.w/2,spring=o.t-o.rise;
  const dark=mixed(seed*97+13),glass=dark<.3?'warmglass':dark<.78?'glass':'darkglass';
  for(let i=1;i<top.length;i++){
    const [a,y]=top[i-1],[b,t]=top[i];
    g.quad([f.at(a,o.y,e),f.at(b,o.y,e),f.at(b,t,e),f.at(a,y,e)],'#71858d',glass);
    g.quad([f.at(a,y,d),f.at(b,t,d),f.at(b,t,e),f.at(a,y,e)],shade,'stone');
    // A dressed band follows an arch instead of a straight lintel.
    if(o.rise)g.quad([f.at(a,y,d+.03),f.at(b,t,d+.03),
      f.at(o.x+(b-o.x)*1.22,t+.25,d+.03),f.at(o.x+(a-o.x)*1.22,y+.25,d+.03)],ashlar,'stone');
  }
  for(const u of [l,r])f.jamb(u,o.y,spring,e,d,shade,'stone');
  f.shelf(l-.15,r+.15,o.y,e,d+.1,ashlar,'stone');
  f.panel(l-.15,r+.15,o.y-.17,o.y,d+.1,ashlar,'stone');
  f.shelf(l-.15,r+.15,o.y-.17,d,d+.1,ashlar,'stone');
  if(!o.rise)f.panel(o.x-o.w/2-.23,o.x+o.w/2+.23,o.t,o.t+.26,d+.02,ashlar,'stone');
  // Timber mullions and transoms, with leaded bars between them.
  const c=o.cols,w=o.w/c,rows=Math.max(1,Math.round((o.t-o.y)/1.25)),h=(spring-o.y)/rows;
  for(let i=0;i<=c;i++){
    const u=Math.max(l+.045,Math.min(r-.045,l+i*w));
    f.panel(u-.045,u+.045,o.y,headAt(o,u),e+.05,cream);
    if(i<c)f.panel(u+w/2-.014,u+w/2+.014,o.y,headAt(o,l+(i+.5)*w),e+.03,lead);
  }
  for(let j=0;j<=rows;j++){
    const y=Math.max(o.y+.045,Math.min(o.t-.045,o.y+j*h));
    if(j)f.panel(l,r,y-.04,y+.04,e+.045,cream);
    if(j<rows)f.panel(l,r,y+h/2-.013,y+h/2+.013,e+.028,lead);
  }
}

// Cut real openings in a rectangular wall. Solid courses stay as one face.
function wall(g,f,l,r,y,t,d=0,openings=[],{col=granite,finish='stone',seed=1,plain=false}={}){
  // Compare only exact limits: rounding them here can drop the lowest course.
  const cuts=openings.flatMap(o=>[o.y,o.t]).filter(v=>v>y&&v<t);
  const levels=[y,...new Set(cuts),t].sort((a,b)=>a-b);
  for(let i=1;i<levels.length;i++){
    const lo=levels[i-1],hi=levels[i],m=(lo+hi)/2;
    let u=l;
    for(const o of openings.filter(o=>o.y<m&&o.t>m).sort((a,b)=>a.x-b.x)){
      f.panel(u,o.x-o.w/2,lo,hi,d,col,finish);u=o.x+o.w/2;
    }
    f.panel(u,r,lo,hi,d,col,finish);
  }
  openings.forEach((o,i)=>{
    const top=head(o);
    if(o.rise)for(let k=1;k<top.length;k++){
      const [a,h]=top[k-1],[b,H]=top[k];
      g.quad([f.at(a,h,d),f.at(b,H,d),f.at(b,o.t,d),f.at(a,o.t,d)],col,finish);
    }
    if(!o.open)window(g,f,o,d,seed*31+i);
  });
  if(plain)return;
  // The squared rubble mixes darker and rust coloured blocks into the grey.
  const n=Math.floor((r-l)*(t-y)/4);
  for(let i=0;i<n;i++){
    const k=seed*1009+i*17,w=.24+.3*mixed(k+1),h=.15+.1*mixed(k+2);
    const u=l+w+(r-l-2*w)*mixed(k+3),v=y+.2+(t-y-.4)*mixed(k+4);
    if(openings.some(o=>Math.abs(u-o.x)<o.w/2+w+.26&&v>o.y-.4&&v<o.t+.55))continue;
    f.panel(u-w/2,u+w/2,v-h/2,v+h/2,d+.008,odd[Math.floor(mixed(k+5)*odd.length)],finish);
  }
}
const coping=(g,f,l,r,y,d=0)=>trim(g,f,(l+r)/2,y+.07,d-.14,r-l+.12,.17,.46,true);
const course=(g,f,l,r,y,d=0)=>trim(g,f,(l+r)/2,y,d+.03,r-l+.04,.16,.14);

// Parapet gable above a wall. Flat shoulders meet the coping of each return.
function gable(g,f,l,r,y,peak,flat,d,col=granite,finish='stone'){
  const m=(l+r)/2,p=[[l,y],[l+flat,y+.02],[m,peak],[r-flat,y+.02],[r,y]];
  for(let i=1;i<p.length;i++){
    const [a,h]=p[i-1],[b,t]=p[i];
    g.quad([f.at(a,y,d),f.at(b,y,d),f.at(b,t,d),f.at(a,h,d)],col,finish);
    g.quad([f.at(a,y,d-.4),f.at(b,y,d-.4),f.at(b,t,d-.4),f.at(a,h,d-.4)],col,finish);
    g.beam(f.at(a,h+.05,d-.17),f.at(b,t+.05,d-.17),.5,.17,ashlar,'stone');
  }
}

export function iona(g,b){
  const ring=b[3][0],faces=ring.map((_,j)=>elevation(g,ring,j));
  // U follows the building from west to east, V points to the south lawn.
  const o=ring[31],q=ring[32],L=Math.hypot(q[0]-o[0],q[1]-o[1]);
  const c=(q[0]-o[0])/L,s=(q[1]-o[1])/L;
  const plan=(u,v)=>[o[0]+c*u-s*v,o[1]+s*u+c*v];
  const at=(u,y,v)=>{const [x,z]=plan(u,v);return [x,g.base+y,z]};
  const outline=points=>{const r=points.map(p=>plan(...p));return r.map((_,j)=>elevation(g,r,j))};
  const lid=(points,y,col=deck)=>g.quad(points.map(([u,v])=>at(u,y,v)),col,'concrete');
  const low=f=>Math.min(f.grade(0),f.grade(f.L/2),f.grade(f.L))-.5;
  let seed=3;
  const stand=(f,top,openings=[],more={})=>wall(g,f,0,f.L,more.from??low(f),top,0,openings,{seed:seed++,...more});
  // A freestanding volume. Openings are listed south, east, north, west.
  function block(u0,u1,v0,v1,y,t,openings=[]){
    const points=[[u0,v1],[u1,v1],[u1,v0],[u0,v0]];
    outline(points).forEach((f,j)=>{
      wall(g,f,0,f.L,y,t,0,openings[j],{seed:seed++});coping(g,f,0,f.L,t);
    });
    lid(points,t-.3);
  }

  // Residence wing. Three rows of windows and timber dormers above the eaves.
  const eaves=11.3,ridge=15.7,wingRows=(n,pitch,start,cellar)=>[
    ...row(n,pitch,start,x=>arched(x,.95,3.95,1.95,.55)),
    ...row(n,pitch,start,x=>win(x,5.2,6.9,1.5)),
    ...row(n,pitch,start,x=>arched(x,8,9.85,1.5,.42)),
    ...(cellar?row(n,pitch,start,x=>win(x,-.72,.08,1.2)):[])];
  function dormers(f,n,pitch,start){
    for(let i=0;i<n;i++){
      const x=start+i*pitch,w=2.15,y=eaves+.12,t=y+1.42,d=-.5;
      const back=-3.1,l=x-w/2,r=x+w/2;
      f.panel(l,r,y,t,d,siding);
      for(const u of [l,r])f.jamb(u,y,t,back,d,siding);
      f.panel(x-.7,x+.7,y+.2,t-.14,d+.03,cream);
      for(const k of [-1,1])f.panel(x+.33*k-.27,x+.33*k+.27,y+.28,t-.22,d+.05,'#71858d','glass');
      for(const k of [-1,1])f.panel(x+.33*k-.015,x+.33*k+.015,y+.28,t-.22,d+.06,lead);
      // Shallow hipped cap running back into the slates.
      const a=f.at(l-.16,t,d+.18),e=f.at(r+.16,t,d+.18),m=f.at(x,t+.85,d-1.25);
      const p=f.at(l-.16,t,back-.5),v=f.at(r+.16,t,back-.5),z=f.at(x,t+.85,back-1.1);
      g.tri([a,e,m],slate,'matte');g.quad([p,a,m,z],slate,'matte');g.quad([e,v,z,m],slate,'matte');
      f.box(x,t-.02,d+.15,w+.36,.09,.1,siding);
    }
  }
  const gutter=(g,f,l,r,y)=>trim(g,f,(l+r)/2,y,.06,r-l,.16,.26);
  const pipe=(f,u,y)=>{
    f.box(u,(y+f.grade(u))/2,.12,.11,y-f.grade(u),.11,'#5f8a80');
    f.box(u,y,.15,.36,.24,.24,'#5f8a80');
  };
  const sw=faces[29],core=17.1;
  wall(g,sw,0,core,low(sw),eaves,0,wingRows(5,core/5,core/10),{seed:seed++});
  course(g,sw,0,core,7.55);gutter(g,sw,0,core,eaves);dormers(sw,5,core/5,core/10);pipe(sw,core*.6,10.3);
  stand(faces[23],eaves,wingRows(3,3.4,1.9));
  gutter(g,faces[23],0,faces[23].L,eaves);dormers(faces[23],3,3.4,1.9);
  stand(faces[28],eaves);
  const nw=faces[15],bay=nw.L/7;
  stand(nw,eaves,wingRows(7,bay,bay/2,true));
  course(g,nw,0,nw.L,.55);gutter(g,nw,0,nw.L,eaves);dormers(nw,7,bay,bay/2);pipe(nw,bay*3,10.4);

  // End pavilions and the two gabled ends.
  const cottage=(f,w,cellar)=>[
    ...(cellar?[win(f.L/2,-.95,.15,w*.9)]:[]),win(f.L/2,1.1,3.7,w),
    win(f.L/2,5.3,7.2,w),win(f.L/2,9.5,10.9,w*.7)];
  for(const [j,w] of [[17,2.7],[3,2.3]]){
    const f=faces[j];
    stand(f,12.3,cottage(f,w,true));course(g,f,0,f.L,4.55);
    gable(g,f,0,f.L,12.3,13.1,f.L*.2,0);
  }
  for(const j of [1,2,4,16,18,19,21,22,48,49])stand(faces[j],j>20&&j<40?eaves:12.3,[],{plain:true});
  const west=faces[20],east=faces[0];
  const ends=f=>[1.6,4.1,6.5,8.9,11.3].flatMap((x,i)=>x>f.L-.8?[]:[
    win(x,-.55,.75,.85),win(x,1.9,3.5,.85),win(x,5.2,6.8,i===2?1.2:.85),win(x,8.3,9.9,i===2?1.2:.85)]);
  for(const f of [west,east]){
    const top=f===west?eaves:12.2,peak=f===west?16.5:17.1;
    stand(f,top,ends(f));course(g,f,0,f.L,4.55);
    gable(g,f,0,f.L,top,peak,.7,0);
    f.box(f.L*.5,peak-.1,-.5,1.5,1.7,.85,granite,'stone');
    f.box(f.L*.5,peak+.79,-.5,1.72,.16,1.06,ashlar,'stone');
  }

  // Rendered stair tower added on the lawn, over a stone ground floor.
  const stairs=4.55,lift=14.5;
  for(const j of [24,25,26,27]){
    const f=faces[j],front=j===25,m=f.L/2;
    const columns=front?[[m,2.95]]:j===24?[[2.1,1.2],[5.1,1.2]]:j===26?[[m,1.3]]:[];
    stand(f,stairs,columns.map(([x,w])=>win(x,front?.75:1.2,front?3.85:3.3,w)));
    wall(g,f,0,f.L,stairs,lift,0,columns.flatMap(([x,w])=>[
      win(x,5.35,7.55,w),win(x,8.45,10.55,w),arched(x,11.75,13.45,w*.84,front?.34:.01)]),
      {col:stucco,finish:'concrete',seed:seed++,plain:true});
    f.box(f.L/2,stairs,.03,f.L+.06,.15,.14,ashlar,'stone');
    for(const y of [8,11])f.panel(0,f.L,y-.025,y+.025,.012,'#8f928d','concrete');
    if(front||j===27)gable(g,f,0,f.L,lift,lift+1.15,f.L*.12,0,stucco,'concrete');
    else coping(g,f,0,f.L,lift);
  }
  const corners=[24,25,26,27].map(j=>ring[j]),mid=(p,r,y)=>[(p[0]+r[0])/2,g.base+y,(p[1]+r[1])/2];
  const up=(p,y)=>[p[0],g.base+y,p[1]];
  const [A,B,C,D]=corners,back=mid(A,D,lift+1),front=mid(B,C,lift+1);
  g.quad([up(A,lift),up(B,lift),front,back],slate,'matte');
  g.quad([up(C,lift),up(D,lift),back,front],slate,'matte');

  // Entrance front on the lawn and the flat roofed core behind it.
  const main=13.4,f=faces[31],m=f.L/2;
  wall(g,sw,core,sw.L,low(sw),main,0,[
    win(18.5,8.5,11.9,.95),win(18.5,5.3,6.9,.95),win(21.8,10.3,11.9,1.5),win(21.8,7.4,8.9,1.15),
    win(21.8,4.5,6,1.15),win(20.5,1.1,2.4,.55),win(22.3,1.1,2.4,.55)],{seed:seed++});
  const porch={...arched(m,f.grade(m)+.04,3.95,3.5,.95),open:true};
  stand(f,main,[porch,
    win(m-3.8,10.7,12.15,1.3),win(m+3.9,10.7,12.15,1.3),win(m,10.7,12.15,3.9,{cols:6}),
    win(m-3.9,5.4,8.05,1.2),win(m+3.9,5.4,8.05,1.2),win(m,5.4,8.05,2.5,{cols:4}),
    win(m-3.9,1.2,3.4,1.1),win(m+3.9,1.2,3.4,1.1)]);
  function portal(f,o,name){
    const y=o.y,e=-1.15,top=head(o);
    for(let i=1;i<top.length;i++){
      const [a,h]=top[i-1],[b,t]=top[i];
      g.quad([f.at(a,y,e),f.at(b,y,e),f.at(b,t,e),f.at(a,h,e)],shade,'stone');
      g.quad([f.at(a,h,.02),f.at(b,t,.02),f.at(b,t,e),f.at(a,h,e)],ashlar,'stone');
      g.quad([f.at(a,h,.05),f.at(b,t,.05),f.at(o.x+(b-o.x)*1.3,t+.42,.05),f.at(o.x+(a-o.x)*1.3,h+.42,.05)],ashlar,'stone');
    }
    for(const k of [-1,1]){
      const u=o.x+k*o.w/2;
      f.jamb(u,y,o.t-o.rise,e,.05,ashlar,'stone');
      f.panel(Math.min(u,u+k*.44),Math.max(u,u+k*.44),y,o.t-o.rise,.05,ashlar,'stone');
      // Iron lanterns either side of the arch.
      f.box(o.x+k*(o.w/2+.78),y+2.45,.2,.2,.42,.2,'#f4dfae','light');
      f.box(o.x+k*(o.w/2+.78),y+2.71,.17,.27,.09,.3,'#252a2c');
    }
    f.shelf(o.x-o.w/2,o.x+o.w/2,y+.01,e,.1,ashlar,'concrete');
    f.panel(o.x-1.07,o.x+1.07,y+2.42,y+2.85,e+.05,'#71858d','warmglass');
    lobbyDoors(g,f,o.x,y,e+.06,cream);
    g.sign(name,f.at(o.x+o.w/2+1.15,y+1.55,.06),.95,.36,f.yaw,'#ffffff','#1d2f5c');
  }
  portal(f,porch,'Iona Building');
  for(const j of [30,32])stand(faces[j],main);
  stand(faces[33],main,[1.45,3.75].flatMap((x,i)=>[
    win(x,10.6,12.1,1.55),win(x,7.9,9.45,1.1),win(x,5.1,6.6,1.1),win(x,1.2,2.8,i?1.1:.8)]));
  coping(g,sw,core,sw.L,main);
  for(const j of [30,31,32,33])coping(g,faces[j],0,faces[j].L,main);
  pipe(faces[30],.35,main-1);
  block(-7.35,18.75,-15.4,-3.35,10.4,main-.02);
  lid([[0,-3.4],[12,-3.4],[12,0],[0,0]],main-.3);lid([[12,-3.4],[17.1,-3.4],[17.1,-1.8],[12,-1.8]],main-.3);

  // Offices towards Iona Drive: a low pitched hall between two higher blocks.
  const north=faces[10],nm=north.L/2,wing=14.8;
  const gate={...arched(nm,north.grade(nm)+.04,3.25,2.5,1.1),open:true};
  stand(north,11.4,[gate,win(nm,5.9,9.6,3.3,{head:'gable',rise:.55,cols:5}),
    win(nm-3.1,6.1,7.6,.6),win(nm+3.1,6.1,7.6,.6),win(nm-3.9,.9,2.9,1.9),win(nm+3.9,.9,2.9,1.9)]);
  portal(north,gate,'6000 Iona Drive');
  gable(g,north,0,north.L,11.4,12.5,north.L*.16,0);
  g.quad([at(.5,11.3,-19.1),at(11.6,11.3,-19.1),at(11.6,13.6,-14.6),at(.5,13.6,-14.6)],slate,'matte');
  for(const j of [6,7,8,9,11,12,13,14]){
    const f=faces[j],x=f.L/2,wide=j===8||j===12,pair=wide?[x-1.1,x+1.1]:f.L>2.4?[x]:[];
    stand(f,wing,[...(wide?[win(x,.9,3.35,2.5)]:[]),
      ...pair.flatMap(u=>[win(u,5.2,6.75,.95),win(u,8.1,9.65,.95),win(u,11.5,13.05,.95)]),
      ...(f.L<2.4&&f.L>1.2?[win(x,11.5,13.05,.6)]:[])]);
    coping(g,f,0,f.L,wing);
  }
  block(-6.65,.45,-17.2,-12.2,11,wing-.02);block(11.65,18.75,-16.9,-12.2,11,wing-.02);
  const edge=(a,z)=>Array.from({length:z-a+1},(_,i)=>{const [x,w]=ring[a+i],dx=x-o[0],dz=w-o[1];return [c*dx+s*dz,c*dz-s*dx]});
  lid([...edge(11,14),[-6.7,-16.5],[.5,-16.5]],wing-.3);lid([...edge(7,10),[11.6,-16.5],[18.8,-16.5]],wing-.3);

  // Library. Tall lights rise through the eaves under small stone gables.
  const hall=12.1,peak=16.5,pitch=2.95;
  const reading=(x,more={})=>win(x,9.2,hall,1.3,{cols:2,...more});
  function gablets(f,xs){
    for(const x of xs){
      const w=.96,t=hall+.62,p=t+.55;
      // Carry the glazing into the gable, flush with the recessed window.
      g.quad([f.at(x-.65,hall,-.25),f.at(x+.65,hall,-.25),f.at(x+.65,t,-.25),f.at(x-.65,t,-.25)],'#71858d','glass');
      g.tri([f.at(x-.65,t,-.25),f.at(x+.65,t,-.25),f.at(x,p-.14,-.25)],'#71858d','glass');
      for(const k of [-1,0,1])f.panel(x+.605*k-.045,x+.605*k+.045,hall,k?t+.02:p-.2,-.2,cream);
      for(const k of [-1,1]){
        f.panel(Math.min(x+k*.65,x+k*w),Math.max(x+k*.65,x+k*w),hall,t,.02,ashlar,'stone');
        g.quad([f.at(x+k*.65,t,.02),f.at(x+k*w,t,.02),f.at(x,p+.3,.02),f.at(x,p-.12,.02)],ashlar,'stone');
        f.jamb(x+k*.65,hall,t,-.25,.02,ashlar,'stone');f.jamb(x+k*w,hall,t,-1.1,.02,granite,'stone');
        g.quad([f.at(x+k*(w+.1),t-.05,.1),f.at(x,p+.33,.1),f.at(x,p+.33,-2.4),f.at(x+k*(w+.1),t-.05,-1.25)],ashlar,'concrete');
      }
    }
  }
  const south=faces[47],first=20.3-24.05;
  const bays=row(9,pitch,first,x=>x),lit=bays.filter(x=>x>1);
  stand(south,hall,[...lit.map(x=>reading(x)),
    ...lit.filter(x=>x>4.5).flatMap(x=>[win(x,4.6,6.3,1.4),win(x,1.1,2.9,1.4)]),
    win(south.L-2.5,9.2,10.8,1.2),win(south.L-2.5,5,6.7,1.2),win(south.L-2.5,1.3,3,1.2)]);
  const [upper]=outline([[18.8,-3.32],[24.1,-3.32],[24.1,-9],[18.8,-9]]),hidden=bays.filter(x=>x<1).map(x=>x+5.25);
  wall(g,upper,0,upper.L,6.2,hall,0,hidden.map(x=>reading(x)),{seed:seed++});
  gablets(south,lit);gablets(upper,hidden);
  course(g,south,0,south.L,8.75);course(g,upper,0,upper.L,8.75);gutter(g,south,south.L-4.5,south.L,hall);
  const street=faces[5],start=1.75,rows=row(9,pitch,start,x=>x),side=1;
  const door={...arched(rows[side],street.grade(rows[side])+.04,2.95,2.2,.5),open:true};
  stand(street,hall,[...rows.map(x=>reading(x)),
    ...rows.filter((_,i)=>i!==side).flatMap(x=>[arched(x,1.15,3.85,1.9,.55),win(x,-.95,.05,1.5)]),
    ...rows.map(x=>win(x,5.3,7.2,1.6)),door]);
  gablets(street,rows);course(g,street,0,street.L,4.5);course(g,street,0,street.L,8.75);
  portal(street,door,'Iona Building');
  {
    // Stone oriel over the side entrance.
    const x=rows[side],l=x-1.25,r=x+1.25,y=4.7,t=7.75,d=.75;
    for(const [a,p,z,e] of [[l,0,l+.5,d],[l+.5,d,r-.5,d],[r-.5,d,r,0]]){
      const put=(u,v,out)=>{const k=(u-a)/(z-a);return street.at(u,v,p+(e-p)*k+out)};
      g.quad([put(a,y,0),put(z,y,0),put(z,t,0),put(a,t,0)],ashlar,'stone');
      const i=(z-a)*.14;
      g.quad([put(a+i,y+.85,.03),put(z-i,y+.85,.03),put(z-i,t-.4,.03),put(a+i,t-.4,.03)],'#71858d','glass');
      if(z-a>1)for(const k of [1,2]){const u=a+(z-a)*k/3;street.panel(u-.05,u+.05,y+.85,t-.4,d+.05,cream)}
    }
    for(const v of [y,t])g.quad([street.at(l,v,0),street.at(l+.5,v,d),street.at(r-.5,v,d),street.at(r,v,0)],ashlar,'stone');
  }

  // Two storey annex with canted bays beside the library.
  const annex=6.8;
  for(let j=34;j<=46;j++){
    const f=faces[j],x=f.L/2;
    const w=f.L>4?1.3:f.L>1.75?1.15:f.L>1?.5:0,xs=f.L>4&&j!==46?[x-1.1,x+1.1]:[x];
    stand(f,annex,w&&j!==34?xs.flatMap(u=>[win(u,3.75,5.35,w),win(u,1,2.6,w)]):[],{plain:f.L<3});
    coping(g,f,0,f.L,annex);
  }
  lid([...edge(34,46),[24.1,-3.3],[18.8,-3.3]],annex-.3);

  // Slate roofs. The ridge follows the middle of each wing.
  function pitched(u0,u1,v0,v1,y,top){
    const v=(v0+v1)/2;
    g.quad([at(u0,y,v1+.12),at(u1,y,v1+.12),at(u1,top,v),at(u0,top,v)],slate,'matte');
    g.quad([at(u1,y,v0-.12),at(u0,y,v0-.12),at(u0,top,v),at(u1,top,v)],slate,'matte');
    g.beam(at(u0,top+.03,v),at(u1,top+.03,v),.3,.1,'#6b7072','matte');
  }
  const W=edge(20,23),E=edge(0,0)[0];
  pitched(W[1][0]+.2,-7.35,-16,W[3][1]-.8,eaves,ridge);
  pitched(18.75,E[0]-.2,-16.7,-3.3,hall,peak);

  // The tower sets back behind the entrance front, with lower shoulders.
  const u0=.25,u1=11.75,v0=-14.7,v1=-3.2,base=main-.4,cap=28.3,spire=32.3,pier=2.8;
  block(-5.3,-3,-12.8,-6.4,base,23.2,[[win(1.15,21,22.3,1.15),win(1.15,17.6,18.9,1.15)],[],[win(1.15,20,21.4,1)],
    [win(1.6,21,22.3,1),win(1.6,17.6,18.9,1),win(4.6,21,22.3,1)]]);
  block(-3.05,.4,-13.3,-5.9,base,24.7,[[win(1.6,22.1,23.4,.55),win(1.6,18,19.6,.55)],[],[win(1.7,20.6,22.2,1)]]);
  block(-7.2,-1.6,-9.5,-3.7,base,16.4,[[win(3.4,14.2,15.3,1.15)]]);
  block(11.6,16.5,-13.1,-6.1,base,26.6,[[win(1.15,22.4,24.9,1.25),win(1.15,18.5,20.5,1.25)],[win(2,21.5,23.2,.6),win(2,18,19.6,.6)],
    [win(2.4,22.6,24.2,1.1),win(2.4,18.6,20.2,1.1)]]);
  block(16.4,17.3,-12.5,-7,base,24.3);
  block(13.5,18.7,-9.5,-3.4,base,16.5,[[win(2.55,14,15.55,1.9)]]);
  const shaft=outline([[u0+.3,v1-.3],[u1-.3,v1-.3],[u1-.3,v0+.3],[u0+.3,v0+.3]]);
  shaft.forEach((f,j)=>{
    const m=f.L/2,half=f.L/2-pier+.35,face=j%2===0;
    wall(g,f,m-half,m+half,base,cap,0,[win(m,face?21.7:24.3,26.9,2.55,{cols:3}),
      ...(face?[win(m,main+.1,18.7,2.55,{head:'point',rise:1.75,cols:3}),
        win(m-2.35,main+.1,17.4,.5,{cols:1}),win(m+2.35,main+.1,17.4,.5,{cols:1})]:[])],{seed:seed++});
    course(g,f,m-half,m+half,21.45);coping(g,f,m-half,m+half,cap);
    // Open stone tracery between the corner turrets and two pinnacles.
    for(const k of [-1,1]){
      f.box(m+k*1.5,(cap+31.4)/2,-.3,.66,31.4-cap,.66,granite,'stone');
      f.box(m+k*1.5,31.5,-.3,.5,.3,.5,ashlar,'stone');
      for(const y of [29.5,30.55])f.box(m+k*2.3,y,-.3,1.15,.17,.2,ashlar,'stone');
      f.box(m+k*2.32,(cap+30.5)/2,-.3,.16,30.5-cap,.18,ashlar,'stone');
      for(const y of [29.9,30.75])g.beam(f.at(m+k*1.3,y,-.3),f.at(m,y+.5,-.3),.17,.17,ashlar,'stone');
      for(const x of [.4,.85])f.box(m+k*x,(cap+31.1-x*.35)/2,-.3,.13,31.1-x*.35-cap,.18,ashlar,'stone');
    }
    f.box(m,(cap+31.2)/2,-.3,.13,31.2-cap,.18,ashlar,'stone');
  });
  lid([[u0+.4,v1-.4],[u1-.4,v1-.4],[u1-.4,v0+.4],[u0+.4,v0+.4]],cap-.7);
  for(const [u,v,i,k] of [[u0,v1,-1,1],[u1,v1,1,1],[u1,v0,1,-1],[u0,v0,-1,-1]]){
    // Each pier steps in twice on its way up; outer corners are splayed.
    let y=base;
    for(const [t,grow] of [[16.5,.3],[22.3,.15],[spire,0]]){
      const a=u+i*grow,z=v+k*grow,p=u-i*pier,r=v-k*pier,n=.62;
      const points=[[p,r],[a,r],[a,z-k*n],[a-i*n,z],[p,z]];
      outline(points).forEach(f=>{
        wall(g,f,0,f.L,y,t,0,[],{seed:seed++,plain:f.L<1});
        f.box(f.L/2,t,-.04,f.L+.02,.18,t===spire?.26:.2,ashlar,'stone');
      });
      lid(points,t+.05,t===spire?shade:ashlar);y=t;
    }
  }
}
