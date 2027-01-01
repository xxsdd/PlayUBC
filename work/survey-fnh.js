import {plants as flora,markPlant} from './plants29.js';
import {elevation,ribbon,lobbyDoors,streetFixtures} from './survey-faces.js';
import {court,courtSteps,courtFloor} from './fnh-forecourt.js';

const taupe='#c0bdb2', ash='#b5b2a7', underside='#8b8981', dark='#292d2c';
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
  const y=wide&&steps?landing-g.base:Math.max(f.grade(x-w,d),f.grade(x+w,d),f.grade(x,d))+(steps?.33:.09);
  f.panel(x-w,x+w,y-.36,h,d-.03,dark);
  ribbon(f,x-w,x+w,y+.01,h-.19,d,1.08,8,dark,true);
  lobbyDoors(g,f,x,y,d+.09,'#aa9e8b');
  f.box(x,h-.19,d+.28,w*2,.25,.69,'#685b4d');
  for(let k=-1;k<=1;k++)f.box(x+k*1.68,h-.212,d+.89,1.18,.062,.16,'#fff0bc','light');
  const n=steps?4:1;
  for(let i=0;i<n;i++){
    const s=d+(i===0?.518:.868+i*.34);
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
const recess=-3.65,pier=21.32,landing=92.502;
export function foodEntryGrade(x,z,h){
  // Match the four treads in the surveyed entry reveal, including the slight yaw.
  if(x> -277.5 && x< -275 && z>264 && z<272){
    const u=293.68-z+.00155*(x+273.71),d=x+273.71-.00155*u;
    if(Math.abs(u-25.78)<3.31&&d>=recess&&d<recess+2.129){
      return Math.max(h,landing-.107*Math.max(0,Math.min(3,1+Math.floor((d-recess-1.108)/.34))));
    }
  }
  return h;
}
// The southern glazed lab folds around the corner. Deep blue ceramic bands
// alternate with teal vision panels, narrow pressure caps and shade ledges.
function glassLab(f,h,j){
  const w=f.L,n=j===17?13:j===18?5:2,post='#35585d',silver='#bfccca';
  f.panel(0,w,-2.8,h,0,'#275968','metal')
  f.panel(0,w,-2.69,-.32,.024,'#87877f','concrete');
  for(let k=0;k<3;k++){
    const a=k*5.132-.313,b=a+1.118,c=b+2.673,t=a+5.132;
    f.panel(0,w,a,b,.031,k===0?'#286781':'#277783','metal');
    f.panel(0,w,c,t,.031,'#24758b','metal');
    for(let i=0;i<n;i++){
      const u=w*i/n,v=w*(i+1)/n;
      f.panel(u+.024,v-.022,b,c,.04,['#138084','#176872','#1b666d','#17757a'][(i+k)%4],(i+k*3)%9===2?'warmglass':'glass');
      f.panel(u,u+.044,a,t,.067,post);
    }
    for(let y of [b,c,t])f.box(w/2,y,.096,w+.123,.069,.155,silver);
    if(k>0){
      f.box(w/2,c+.289,.217,w+.409,.075,.553,'#a6b8b8');
      for(let i=0;i<=n;i+=2)f.box(w*i/n,c+.196,.216,.045,.13,.379,post);
    }
  }
  f.panel(0,w,15.095,h,.048,'#287181','metal');
  f.box(w/2,h-.115,.144,w+.318,.247,.336,silver);
  f.box(0,h/2-.12,.078,.103,h+.684,.109,'#57797c');
}
function slot(f,h){
  const w=f.L;
  f.panel(0,w,-2.13,h,0,ash,'concrete');
  const a=w-.834,b=w-.153;
  f.panel(a,b,-1.233,h-.551,.034,'#1c606e','glass');
  for(let z of [a,b])f.box(z,7.129,.116,.081,17.443,.219,'#cecdc3');
  for(let k=0;k<9;k++)f.box((a+b)/2,-.335+k*1.949,.093,.713,.067,.077,'#abb4b8');
  for(let k=0;k<8;k++)f.panel(.01,a-.032,k*1.964,k*1.964+.031,.013,'#847e74');
}
export function fnhObstacles(b){
  const ring=b[3][0],f=elevation({base:0},ring,24),north=elevation({base:0},ring,street);
  const xy=(x,d)=>{const [u,,v]=f.at(x,0,d);return [u,v]};
  const wall=ring.slice(),r=f.L-3.22;
  wall.splice(25,0,xy(.4,0),xy(.4,recess),xy(r,recess),xy(r,0));
  return [wall,...streetFixtures(north,[-1,1].map(k=>[entry+k*fin,.68,.44,1.46])),...streetFixtures(north,courtBarriers),...streetFixtures(f,[[20.64,2.12,.09,.09],[19.96,2.12,.09,.09],[21.32,2.12,.09,.09],[22.59,-2.48,.055,1.685],[28.97,-2.48,.055,1.685]]),Array.from({length:16},(_,i)=>xy(pier+1.27*Math.cos(i*Math.PI/8),-2.29+1.27*Math.sin(i*Math.PI/8)))];
}

function eastMall(g,f,h){
  const r=f.L-3.22,x=25.78,a=1.244,b=4.431,c=6.903,d=10.014,e=h-3.471;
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
  band(a,b,-1.065,recess-.1);
  band(c,d,.724,-1.84);
  band(e,h,1.9,-.09,true);
  for(const [lo,hi,z] of [[-4,a,recess],[b,c,-1.74],[d,e,.07]]){
    f.panel(.396,r,lo,hi,z-.036,dark);
    const n=18,span=(r-.4)/n;
    for(let i=0;i<n;i++){
      const p=.4+i*span;
      f.panel(p+.032,p+span-.032,lo+.04,hi-.042,z,'#304348',i%7===4?'glass':'darkglass')
      if(i%3===0)f.box(p,(lo+hi)/2,z+.082,.132,hi-lo,.194,'#474845')
    }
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

  const u=x-5.14,y=f.grade(u,2.12);
  for(const t of [-.68,.68])f.box(u+t,y+.8,2.12,.07,1.68,.085,'#bdb7ad');
  g.sign('Food, Nutrition and Health',f.at(u,y+1.36,2.12),1.74,.56,f.yaw,'#f7f5e9','#183151');
  g.sign('2205 East Mall',f.at(x,a+.43,-1.046),2.3,.46,f.yaw,'#ffedcb',dark);
}
// Main entrance on Biological Sciences Road. The campus path, the mapped
// entrance and the photographs agree on this bay, a third of the way along.
const street=29,entry=19.1,fin=2.62;
function mainEntrance(g,f,a){
  const y=Math.max(f.grade(entry-2,.1),f.grade(entry,.1),f.grade(entry+2,.1))+.05,d=.06;
  const head=y+2.36,brown='#2d2724',amber='#f2bd68';
  for(const k of [-1,1]){
    const u=entry+k*fin;
    f.box(u,(a+y)/2-.3,.68,.44,a-y+.6,1.46,taupe,'concrete');
    // A single service door sits just outside each concrete fin.
    const s=u+k*.72;
    f.panel(s-.5,s+.5,y,head+.1,d,brown);
    f.panel(s-.35,s+.35,y+.85,head-.1,d+.02,'#1b2022','darkglass');
  }
  f.panel(entry-fin,entry+fin,y-.3,a,d,brown);
  f.panel(entry-fin+.28,entry-2.05,y+.1,a-.1,d+.012,amber,'warmglass');
  f.panel(entry+2.05,entry+fin-.28,y+.1,a-.1,d+.012,amber,'warmglass');
  for(const [l,r] of [[-2,-1.1],[-1.02,1.02],[1.1,2]])
    f.panel(entry+l,entry+r,head+.16,a-.1,d+.015,amber,'warmglass');
  for(const k of [-1,1]){
    const u=entry+k*1.55;
    f.panel(u-.31,u+.31,y+.85,head-.1,d+.02,amber,'warmglass');
    f.panel(u-.31,u+.31,y+.2,y+.7,d+.02,amber,'warmglass');
  }
  lobbyDoors(g,f,entry,y,d+.05,brown);
  for(const k of [-1,1])f.box(entry+k*1.1,a-.05,.8,.9,.05,.14,'#ffe3a1','light');
  f.box(entry,y-.1,.72,2*fin-.44,.24,1.36,'#9a5540','brick');
}
// Red brick runs along the wall and follows the slight fall of the ground.
function brickApron(g,f,l,r,depth){
  const n=Math.ceil((r-l)/1.2),m=Math.ceil(depth/1.2);
  const p=(i,k)=>{const u=l+(r-l)*i/n,d=.02+depth*k/m;return f.at(u,f.grade(u,d)+.045,d)};
  for(let i=0;i<n;i++)for(let k=0;k<m;k++)
    g.quad([p(i,k+1),p(i+1,k+1),p(i+1,k),p(i,k)],'#a05a45','brick');
}
// Retaining walls, rails, lamps and planting of the sunken forecourt.
const {left:west0,right:west1,mid,half,curb,foot}=court,slate='#5f7078';
const lamps=[[mid-half-.75,4.7],[mid+half+.85,5.3]];
const courtBarriers=[
  [west0-.3,3.5,.6,7],[west1+.3,3.5,.6,7],
  [(west0+mid-half)/2,curb,mid-half-west0,.16],[(west1+mid+half)/2,curb,west1-mid-half,.16],
  [mid-half-.06,(curb+foot)/2,.2,curb-foot],[mid+half+.06,(curb+foot)/2,.2,curb-foot],
  ...lamps.map(([u,d])=>[u,d,.46,.46])
];
function forecourt(g,f){
  const rel=y=>y-g.base,floor=rel(courtFloor),top=rel(court.top);
  const rail=(a,b)=>g.beam(f.at(...a),f.at(...b),.05,.05,slate);
  f.box(mid,top-.3,curb+court.apron/2,2*half,.6,court.apron,'#a5a198','concrete');
  for(const {from,to,y} of courtSteps){
    f.box(mid,rel(y)-.4,(from+to)/2,2*half,.8,from-to+.02,'#a5a198','concrete');
    f.box(mid,rel(y)-.018,to+.03,2*half,.04,.06,'#7d7a73','concrete');
  }
  // Sloping kerbs close the flights against the planted banks.
  for(const k of [-1,1]){
    const u=mid+k*(half+.1);
    g.beam(f.at(u,top-.12,curb),f.at(u,floor-.02,foot-.1),.2,.5,taupe);
    // Each flight has its own rail, turned down at both ends.
    for(const [a,b] of [[curb+.1,curb-1.6],[foot+1.6,foot-.1]]){
      const at=d=>d>foot+1.55?d>curb-1.55?top-(d<curb?6*.18:0):top-6*.18:floor;
      const ya=a>curb?top:top-6*.18,yb=at(b)===top?top-6*.18:at(b),v=mid+k*half;
      rail([v,ya+.92,a],[v,yb+.92,b]);
      rail([v,ya-.05,a],[v,ya+.92,a]);rail([v,yb-.05,b],[v,yb+.92,b]);
      rail([v,(ya+yb)/2-.2,(a+b)/2],[v,(ya+yb)/2+.92,(a+b)/2]);
    }
  }
  // A longer rail follows the sidewalk on each side of the opening.
  for(const [l,r] of [[west0+.3,mid-half-.35],[mid+half+.35,west1-.5]]){
    const n=Math.round((r-l)/2);
    for(let i=0;i<=n;i++){
      const u=l+(r-l)*i/n,y=f.grade(u,curb);
      rail([u,y-.1,curb],[u,y+.92,curb]);
      if(i<n){const v=l+(r-l)*(i+1)/n;rail([u,y+.92,curb],[v,f.grade(v,curb)+.92,curb])}
    }
  }
  for(const u of [west0-.3,west1+.3]){
    const y=Math.max(f.grade(u,.3),f.grade(u,curb+.1))+.4;
    f.box(u,(y+floor-.4)/2,3.45,.62,y-floor+.4,6.9,taupe,'concrete');
  }
  for(const [u,d] of lamps){
    const y=f.grade(u,d);
    f.box(u,y+.45,d,.42,1.1,.42,ash,'concrete');
    f.box(u,y+1.13,d,.38,.26,.38,'#e9e6d6','light');
    f.box(u,y+1.33,d,.5,.15,.5,taupe,'concrete');
  }
  // Ivy covers the banks between the brick and the sidewalk.
  const pitch=.42,soil=['#2c4a27','#2f4f2a','#294524'],leaf=['#3b5f30','#486e38','#31522b','#557a40'];
  let key=10082;
  const rand=()=>((key=(Math.imul(key,1664525)+1013904223)>>>0)/4294967296);
  for(const [l,r] of [[west0+.05,mid-half-.25],[mid+half+.25,west1-.05]]){
    const back=curb-.15,n=Math.round((r-l)/pitch),m=Math.round((back-foot)/pitch);
    const at=(u,d,lift)=>f.at(u,f.grade(u,d)+lift,d);
    const p=(i,k)=>at(l+(r-l)*i/n,foot+(back-foot)*k/m,.07+.06*((i*7+k*13+i*k)%5)/4);
    for(let i=0;i<n;i++){
      for(let k=0;k<m;k++)g.quad([p(i,k+1),p(i+1,k+1),p(i+1,k),p(i,k)],soil[(i*5+k*3+i*k)%3],'turf');
      const root=at(l+(r-l)*(i+.5)/n,(back+foot)/2,.1);
      markPlant(g,flora.ivy,root,'leaf',root,i%6===0);
      for(let q=0;q<46;q++){
        const u=l+(r-l)*(i+rand())/n,d=foot+.05+(back-foot-.1)*rand(),a=rand()*6.283,w=.07+.06*rand(),y=.13+.12*rand();
        const c=Math.cos(a)*w,s=Math.sin(a)*w;
        g.quad([at(u-c,d-s,y),at(u+s*.8,d-c*.8,y+.05),at(u+c,d+s,y+.02),at(u-s*.8,d+c*.8,y+.05)],leaf[Math.floor(rand()*4)],'turf');
      }
      g.cycle?.();
    }
  }
}
function longFace(g,f,h,j){
  const {L,box}=f;
  const court=j===2,front=j===street;
  const left=1.15,right=L-1.28;
  // The street side shows one storey more than East Mall, below the sidewalk.
  const low=courtFloor+3.05-g.base,sill=.75;
  const [a,b,c,d,e]=front?[2.7,5,6.903,10.014,h-3.471]:[2.41,5.4,7.81,10.65,h-2.74];
  concrete(f,0,left,-3.47,h,.64,ash);
  concrete(f,right,L,-3.47,h,.68,ash);
  const floor=(lo,hi,x)=>ribbon(f,left,right,lo,hi,x,1.94,j+Math.round(lo),dark);
  // Vertical return planes close the stepped reveals on each storey.
  if(front){
    // Ground-floor glass is almost black below the deep overhang.
    f.panel(left,right,-5.2,low,-.035,dark);
    const n=Math.round((right-left)/2.4),w=(right-left)/n;
    for(let i=0;i<n;i++)f.panel(left+i*w+.03,left+(i+1)*w-.03,-5.1,low-.05,-.013,'#20282b','darkglass');
    for(let i=0;i<n;i++){
      const l=left+i*w,r=l+w;
      if(r<entry-3.9||l>entry+3.9){
        const y=f.grade((l+r)/2,.1);
        f.box((l+r)/2,y+.27,.06,w,.8,.16,taupe,'concrete');
      }
    }
    mainEntrance(g,f,low);
    brickApron(g,f,west0,west1,foot-.02);
    forecourt(g,f);
    concrete(f,left,right,low,sill,1.41);
    // West of the forecourt the lower ribbon becomes small square windows.
    const solid=west1+1.6;
    ribbon(f,left,solid,sill,a,.125,1.94,j,dark);
    concrete(f,solid,right,sill,a,1.3);
    for(let u=solid+2;u<right-1.5;u+=4.4)ribbon(f,u,u+1.15,sill+.35,a-.35,1.33,.58,j,dark);
    // Stained boards line the soffit over the middle ribbon.
    f.shelf(left,right,c-.006,.125,1.25,'#917059','wood');
  }else floor(-3.53,a,-.035);
  concrete(f,left,right,a,b,1.41);
  floor(b,c,.125);
  concrete(f,left,right,c,d,1.26,ash);
  floor(d,e,.33);
  concrete(f,left,right,e,h,1.78);
  for(const u of [left,right])f.jamb(u,front?-5:-3.5,h,-.05,.66,ash,'concrete');
  box(L*.5,h+.061,.87,L+.14,.126,1.99,'#77736a');
  const n=Math.max(3,Math.round((right-left)/5.86));
  for(let k=0;k<=n;k++){
    const x=left+k*(right-left)/n;
    if(k>0&&k<n&&!front){
      box(x,a*.5-1.62,.351,.56,a+3.59,1.14,ash,'concrete');
      box(x,b-.085,.75,.101,.144,1.41,dark);
    }
    box(x,e-.09,1.06,.088,.156,1.59,dark);
    if(k<n)box(x+(right-left)/n/2,e-.098,.68,.99,.053,.088,'#ffe8bb','light');
  }

  if(court)box(L/2,c-.07,1.28,L-.72,.12,.14,'#65594d');
}

export function fnh(g,b){
  const ring=b[3][0],h=b[1];
  for(let j=0;j<ring.length;j++){
    const f=elevation(g,ring,j),L=f.L;
    if(j===17||j===18||j===19){glassLab(f,h,j);continue}
    if(j===20){slot(f,h);continue}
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
