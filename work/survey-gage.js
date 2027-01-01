import {elevation,lobbyDoors} from './survey-faces.js';

// Walter H. Gage Residence, three towers of 1972 by Reno C. Negrin.
// https://www.library.ubc.ca/archives/bldgs/waltergageresid.htm
// The outline is surveyed. Bay order, window divisions and the seventeen
// rows follow street level photographs; storey height is fitted to the map
// height. The ground floor and the rooftop plant room are estimates.
const concrete='#b4ac9d',spandrel='#aaa294',shade='#7f796e',joint='#7c766c',bronze='#453733',cap='#4b4742',deck='#99948a';
const rows=17,ground=3.6;
const mixed=n=>{const k=Math.imul(n^(n>>>15),0x2c1b3c6d);return ((k^(k>>>12))>>>0)/4294967296};

// Each side repeats the same ten walls, turning a quarter each time. The map
// omits one splayed corner on the south tower, so later walls move up by one.
export const wallKind=(ring,j)=>(j+(ring.length===39&&j>30?9:8))%10;

function pane(g,f,l,r,y,t,d,n,back=d,shaded=false){
  const k=mixed(n*53+7),pts=[f.at(l,y,d),f.at(r,y,back),f.at(r,t,back),f.at(l,t,d)];
  g.quad(pts,shaded?'#68757a':k<.55?'#c3ccc6':'#71858d',k<.3?'warmglass':k<.8?'glass':'darkglass');
}
// Strip windows alternate wide fixed lights with narrow casements.
function strip(g,f,l,r,y,t,d,parts,n){
  const sum=parts.reduce((a,b)=>a+b,0);
  let u=l;
  f.panel(l,r,y,y+.07,d+.05,bronze);f.panel(l,r,t-.07,t,d+.05,bronze);
  f.panel(l,l+.07,y,t,d+.05,bronze);
  parts.forEach((part,i)=>{
    const e=u+(r-l)*part/sum;
    pane(g,f,u,e,y,t,d,n*7+i);f.panel(e-.07,e+.05,y,t,d+.05,bronze);u=e;
  });
}

export function gage(g,b){
  const ring=b[3][0],faces=ring.map((_,j)=>elevation(g,ring,j));
  const crown=b[1]-1,roof=crown-2.3,storey=(roof-.85-ground)/rows;
  const floor=i=>ground+i*storey;
  const coping=(f,y)=>f.box(f.L/2,y+.04,-.12,f.L+.04,.1,.36,cap);
  const joints=(f,l,r,d=.012)=>{for(let i=0;i<=rows;i++)f.panel(l,r,floor(i)+.28,floor(i)+.33,d,joint,'concrete')};

  function windows(f,parts,top,seed,left,right){
    const r=f.L-right,foot=Math.min(f.grade(0),f.grade(f.L))-.5;
    if(left)f.panel(0,left,foot,top,0,concrete,'concrete');
    f.panel(r,f.L,foot,top,0,concrete,'concrete');
    f.panel(left,r,foot,.25,-.1,concrete,'concrete');
    f.jamb(left,.25,top,-.4,0,shade,'concrete');f.jamb(r,.25,top,-.4,0,shade,'concrete');
    strip(g,f,left,r,.25,ground-.55,-.4,parts,seed*40+30);
    for(let i=0;i<=rows;i++){
      // One precast spandrel per floor, then the glass up to the next one.
      const y=i?floor(i):ground-.55,t=i===rows?top:floor(i)+1.18;
      f.panel(left,r,y,t,-.06,spandrel,'concrete');
      f.shelf(left,r,y,-.4,-.06,shade,'concrete');
      if(i===rows)continue;
      f.shelf(left,r,t,-.4,-.06,concrete,'concrete');
      strip(g,f,left,r,t,floor(i+1),-.35,parts,seed*40+i);
    }
    if(right>.3)joints(f,r,f.L);
    coping(f,top);
  }
  function blank(f,top,l=0){
    f.panel(l,f.L,Math.min(f.grade(0),f.grade(f.L))-.5,top,0,concrete,'concrete');
    joints(f,l,f.L);coping(f,top);
  }
  // Stair glazing in the cleft between a balcony pier and the next wall.
  function cleft(f,l,r){
    for(let i=0;i<rows;i++){
      const y=floor(i),m=y+storey*.52;
      f.panel(l,r,y,m,.03,'#2c2725');pane(g,f,l+.05,r-.05,m,y+storey-.06,.04,i*19+5);
      f.panel(l,r,y+storey-.06,y+storey,.045,bronze);
    }
  }
  // Triangular balconies: the glazed wall runs back from the facade to a
  // splayed end pier. The screen above the top one is open to the sky.
  function balconies(f,seed,splayed){
    const L=f.L,a=.3,m=L*.42,e=L-.42,depth=1.5,x=e-(splayed?depth*.68:.1);
    const foot=Math.min(f.grade(0),f.grade(L))-.5;
    const slab=(y,col)=>g.tri([f.at(m,y,-.06),f.at(e,y,-.06),f.at(x,y,-depth)],col,'concrete');
    f.panel(0,a,foot,crown,0,concrete,'concrete');f.panel(e,L,foot,crown,0,concrete,'concrete');
    f.panel(a,e,foot,ground,0,concrete,'concrete');
    joints(f,e,L);
    for(let i=0;i<rows;i++){
      const y=floor(i),s=y+1.18,t=y+storey,rim=y+.72;
      f.panel(a,m,y,s,-.06,spandrel,'concrete');f.panel(m,e,y,rim,-.06,spandrel,'concrete');
      f.shelf(a,m,s,-.35,-.06,concrete,'concrete');f.shelf(a,m,y,-.35,-.06,shade,'concrete');
      strip(g,f,a,m,s,t,-.35,[.8,.5,1.5],seed*40+i);
      slab(y+.12,deck);slab(y,'#625d55');
      g.quad([f.at(m,y+.12,-.06),f.at(x,y+.12,-depth),f.at(x,t,-depth),f.at(m,t,-.06)],'#71858d','darkglass');
      const q=(u,v)=>[m+(x-m)*u,v,-.03+(.03-depth)*u];
      for(const u of [0,.48,.96])g.quad([f.at(...q(u,y+.12)),f.at(...q(u+.04,y+.12)),f.at(...q(u+.04,t)),f.at(...q(u,t))],bronze,'metal');
      pane(g,f,m+(x-m)*.06,m+(x-m)*.46,y+.3,t-.08,-depth*.06+.04,seed*90+i,-depth*.46+.04,true);
      g.quad([f.at(e,y,-.06),f.at(x,y,-depth),f.at(x,t,-depth),f.at(e,t,-.06)],shade,'concrete');
      f.panel(m+.3,e-.12,rim+.1,rim+.46,-.08,bronze);
      f.shelf(m,e,rim,-.24,-.06,concrete,'concrete');
    }
    const y=floor(rows);
    f.panel(a,e,y,y+.95,-.06,concrete,'concrete');f.shelf(a,e,y,-.4,-.06,shade,'concrete');
    f.panel(a,e,y+1.35,crown,-.06,concrete,'concrete');
    for(const v of [y+.95,y+1.35])f.shelf(a,e,v,-.3,-.06,shade,'concrete');
    f.jamb(a,y+.95,y+1.35,-.3,0,shade,'concrete');f.jamb(e,y+.95,y+1.35,-.3,0,shade,'concrete');
    slab(y,shade);coping(f,crown);
  }
  faces.forEach((f,j)=>{
    const kind=wallKind(ring,j);
    if(kind===2)windows(f,[1.5,1.5,.5,.5],roof,j,0,.34);
    else if(kind===4)windows(f,[1.6,.5,.5],roof-.45,j,0,.3);
    else if(kind===6)windows(f,[.5,1.5,1.5,.5,.5],roof,j,.12,.12);
    else if(kind===8)balconies(f,j,wallKind(ring,(j+1)%ring.length)===9);
    else{
      blank(f,kind===3||kind===5?roof:crown);
      if(kind===9)cleft(f,f.L-.8,f.L-.06);
      else if(kind===0&&f.L>4.6)cleft(f,.5,1.2);
    }
  });

  // Entrance below the narrow bay closest to the Commonsblock.
  const hall=[-166,-218],doors=faces.map((f,j)=>[f,j]).filter(([,j])=>wallKind(ring,j)===4);
  const near=([f])=>{const p=f.at(f.L/2,0,2);return Math.hypot(p[0]-hall[0],p[2]-hall[1])};
  const [door]=doors.sort((a,c)=>near(a)-near(c))[0];
  const sill=Math.max(door.grade(door.L/2,.5),door.grade(door.L/2-1,.5),door.grade(door.L/2+1,.5))+.03;
  lobbyDoors(g,door,door.L/2,sill,.02,bronze);
  door.box(door.L/2,2.98,.55,door.L-.3,.22,1.5,concrete,'concrete');
  g.sign(b[0].split(' - ')[1],door.at(door.L/2,3.3,-.03),2.1,.34,door.yaw,'#f3f0e6','#453733');

  // Lift and plant room in the middle of the roof.
  const c=ring.reduce((s,p)=>[s[0]+p[0]/ring.length,s[1]+p[1]/ring.length],[0,0]);
  const yaw=faces[wallKind(ring,0)===8?0:10].yaw,y=g.base+roof-1.4;
  g.box([c[0],(y+g.base+b[1])/2,c[1]],[10,g.base+b[1]-y,8],concrete,'concrete',yaw);
  g.box([c[0],g.base+b[1]+.04,c[1]],[10.3,.12,8.3],cap,'metal',yaw);
}
