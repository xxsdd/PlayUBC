import {elevation,ribbon,lobbyDoors} from './survey-faces.js';

const taupe='#b6a79a', ash='#aca093', underside='#8f8171', dark='#352e2b';
function concrete(f,l,r,y,t,d,c=taupe){
  f.panel(l,r,y,t,d,c,'concrete');
  f.shelf(l,r,y,-.02,d,underside,'concrete');
  f.shelf(l,r,t,-.02,d,ash,'concrete');
  f.jamb(l,y,t,-.02,d,ash,'concrete');
  f.jamb(r,y,t,-.02,d,ash,'concrete');
  f.panel(l,r,y,y+.072,d+.006,'#605850');
  f.panel(l,r,t-.052,t,d+.006,'#827b72');
}

function doorway(g,f,x,d,h,steps,wide=false){
  const w=wide?3.12:2.07;
  const y=Math.max(f.grade(x-w,d),f.grade(x+w,d),f.grade(x,d))+(steps?.33:.09);
  f.panel(x-w,x+w,y-.36,h,d-.03,dark);
  ribbon(f,x-w,x+w,y+.01,h-.19,d,1.08,8,dark,true);
  lobbyDoors(g,f,x,y,d+.09,'#aa9e8b');
  f.box(x,h-.19,d+.28,w*2,.25,.69,'#685b4d');
  for(let k=-1;k<=1;k++)f.box(x+k*1.68,h-.212,d+.89,1.18,.062,.16,'#fff0bc','light');
  const n=steps?4:1;
  for(let i=0;i<n;i++){
    const s=d+.54+i*.34;
    const t=y-i*.107;
    const bottom=Math.min(t-.19,f.grade(x-w,s),f.grade(x+w,s))-.26;
    f.box(x,(t+bottom)/2,s,2*w+.38,t-bottom,i?.337:1.03,taupe,'concrete');
    f.box(x,t-.03,s+(i?.16:.51),2*w+.37,.036,.041,'#6a6256');
  }
  if(steps)for(const k of [-1,1]){
    const u=x+k*(w+.07);
    g.beam(f.at(u,y+.973,d+.23),f.at(u,y+.601,d+1.81),.051,.052,dark);
    for(const a of [0,1])f.box(u,y+.45-a*.343,d+.29+a*1.46,.045,.96,.048,dark);
  }
}

// The East Mall frontage has deep ribbon glazing and exposed edges of
// slabs. The courtyard link is lower and has a sloping glass roof.
function link(g,f,h){
  const L=f.L;
  ribbon(f,0,L,-2.65,2.49,.012,1.19,8,dark);
  doorway(g,f,L*.5,.081,2.49,false);
  concrete(f,0,L,2.49,4.52,.73);
  ribbon(f,0,L,4.52,6.91,.58,1.63,6,dark);
  f.box(L/2,6.97,.6,L,.136,.25,dark);
  g.quad([f.at(0,6.98,.59),f.at(L,6.98,.59),f.at(L,8.35,-.71),f.at(0,8.35,-.71)],'#668494','glass');
  for(let i=0;i<=5;i++)g.beam(f.at(i*L/5,7,.63),f.at(i*L/5,8.39,-.67),.065,.069,dark);
  f.panel(0,L,6.9,h,-.76,ash,'concrete');
  for(const x of [0,L])f.jamb(x,7,h,-.76,0,ash,'concrete');
}
// East Mall. Use the setback of the solid bands in the oblique and
// frontal photos. The depth estimate on mirrored glass is unstable.
const recess=-3.65,pier=21.32;
export function fnhObstacles(b){
  const ring=b[3][0],f=elevation({base:0},ring,24);
  const xy=(x,d)=>{const [u,,v]=f.at(x,0,d);return [u,v]};
  const wall=ring.slice(),r=f.L-3.22;
  wall.splice(25,0,xy(.4,0),xy(.4,recess),xy(r,recess),xy(r,0));
  return [wall,Array.from({length:16},(_,i)=>xy(pier+1.27*Math.cos(i*Math.PI/8),-2.29+1.27*Math.sin(i*Math.PI/8)))];
}

function eastMall(g,f,h){
  const r=f.L-3.22,x=25.78,a=1.44,b=4.16,c=6.98,d=9.75,e=h-2.74;
  for(const [l,u] of [[0,.4],[r,f.L]])concrete(f,l,u,-4,h,1.87,ash);
  for(const u of [.4,r])f.jamb(u,-4,h,recess-.1,1.86,taupe,'concrete');
  function band(y,t,depth,back,top){
    f.panel(.4,r,y,t,depth,taupe,'concrete');
    f.panel(.4,r,t-.073,t,depth+.009,'#776d65');
    f.shelf(.4,r,t,back,depth,ash,'concrete');
    f.shelf(.4,r,y,back,depth,'#917059',top?'concrete':'wood');
    for(let i=1;i<12;i++){
      const u=.4+(r-.4)*i/12;
      f.panel(u,u+.023,y,t,depth+.012,'#89796b');
    }
  }
  band(a,b,-1.68,recess-.1);
  band(c,d,.14,-1.84);
  band(e,h,1.9,-.09,true);
  for(const [lo,hi,z] of [[-4,a,recess],[b,c,-1.74],[d,e,.07]]){
    ribbon(f,.4,r,lo,hi,z,1.78,6,dark);
    if(lo>0)f.panel(.4,r,hi-.79,hi-.733,z+.02,dark);
  }
  for(let i=0;i<10;i++){
    const u=.4+(r-.4)*i/10;
    f.box(u,e-.096,.98,.107,.187,1.84,dark);
    f.box(u+1.5,e-.04,1.38,.76,.094,.153,'#ffe3a1','light');
  }
  const edge=i=>[pier+1.27*Math.cos(i*Math.PI/10),-2.29+1.27*Math.sin(i*Math.PI/10)];
  for(let i=0;i<20;i++){
    const [u,v]=edge(i),[s,t]=edge(i+1);
    g.quad([f.at(u,-4,v),f.at(s,-4,t),f.at(s,a,t),f.at(u,a,v)],taupe,'concrete');
  }
  doorway(g,f,x,recess+.07,a,true,true);
  doorway(g,f,pier-4.4,recess+.07,a,false,true);
  const u=x-5.14,y=f.grade(u,2.12);
  for(const t of [-.68,.68])f.box(u+t,y+.8,2.12,.07,1.68,.085,'#bdb7ad');
  g.sign('Food, Nutrition and Health',f.at(u,y+1.36,2.12),1.74,.56,f.yaw,'#f7f5e9','#183151');
  g.sign('2205 East Mall',f.at(x,a+.43,-1.64),2.3,.46,f.yaw,'#ffedcb',dark);
}
function longFace(g,f,h,j){
  const {L,box}=f;
  const court=j===2,door=j===17;
  const left=1.15,right=L-1.28;
  const a=2.41,b=a+2.99,c=b+2.41,d=c+2.84,e=h-2.74;
  concrete(f,0,left,-3.47,h,.64,ash);
  concrete(f,right,L,-3.47,h,.68,ash);
  const floor=(lo,hi,x)=>ribbon(f,left,right,lo,hi,x,1.94,j+Math.round(lo),dark);
  // Vertical return planes close the stepped reveals on each storey.
  floor(-3.53,a,-.035);
  concrete(f,left,right,a,b,1.41);
  floor(b,c,.125);
  concrete(f,left,right,c,d,1.26,ash);
  floor(d,e,.33);
  concrete(f,left,right,e,h,1.78);
  for(const u of [left,right])f.jamb(u,-3.5,h,-.05,.66,ash,'concrete');
  box(L*.5,h+.061,.87,L+.14,.126,1.99,'#77736a');
  const n=Math.max(3,Math.round((right-left)/5.86));
  for(let k=0;k<=n;k++){
    const x=left+k*(right-left)/n;
    if(k>0&&k<n){
      box(x,a*.5-1.62,.351,.56,a+3.59,1.14,ash,'concrete');
      box(x,b-.085,.75,.101,.144,1.41,dark);
    }
    box(x,e-.09,1.06,.088,.156,1.59,dark);
    if(k<n)box(x+(right-left)/n/2,e-.098,.68,.99,.053,.088,'#ffe8bb','light');
  }
  if(door)doorway(g,f,left+(Math.floor(n/2)+.5)*(right-left)/n,.042,a,false);
  if(court)box(L/2,c-.07,1.28,L-.72,.12,.14,'#65594d');
}

export function fnh(g,b){
  const ring=b[3][0],h=b[1];
  for(let j=0;j<ring.length;j++){
    const f=elevation(g,ring,j),L=f.L;
    if(j===10){link(g,f,h);continue}
    if(j===24){eastMall(g,f,h);continue}
    if(L>18){longFace(g,f,h,j);continue}
    const y=-3.65;
    f.panel(0,L,y,h,0,ash,'concrete');
    f.box(L*.5,h+.047,0,L+.036,.099,.171,'#74716d');
    if(L<5.8)continue;
    for(const lo of [2.75,8.11]){
      const x=L*.41;
      ribbon(f,x,x+1.12,lo,lo+2.59,.045,.58,j,dark);
      f.box(x+.56,lo-.065,.1,1.37,.118,.29,taupe,'concrete');
    }
  }
}
