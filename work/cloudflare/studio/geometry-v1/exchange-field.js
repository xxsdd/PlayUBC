// MacInnes Field sits ABOVE the University Boulevard Lot, VBL10355.
// See UBC Campus + Community Planning's 2025 location map, photo set and
// DP17025 sheet A-2.03. The turf edge comes from UBC soft landscape 3656.
// Dimensions in metres, in the same axes as the neighbouring aquatic centre.
const yaw=Math.atan2(42.5,79.9), cos=Math.cos(yaw), sin=Math.sin(yaw);
function site(b){
  const [x,z]=b[3][0][0];
  return (u,v)=>[x+cos*(u+5.23149)+sin*(v-77.97642),z-sin*(u+5.23149)+cos*(v-77.97642)];
}
const NE=[-10.67,77.66,-6.06,80.46], east=[-7.70,139.30,-6.14,145.52];
const west=[-60.45,121.83,-59.08,130.72];
const poles=[89.4,121,151.6,171.2];
const seats=[88.8,93.4,98,109.5,114.1,118.7];
const rampWalls=[-66.41,-60.46];
const start=80.48,end=175.03, pier=-6.56, wall=-7.14;
export function fieldObstacles(b){
  const xy=site(b);
  const rect=([x,z,X,Z])=>[xy(x,z),xy(x,Z),xy(X,Z),xy(X,z)];
  // Only above-grade structure. Leave both ends of the pitch and both
  // long pedestrian aisles clear, including the path under the trellis.
  return [
    NE,[west[0]-.18,west[1],west[2],west[3]],[-7.70,start-.265,-6.20,end+.265],
    [-6.20,east[1],east[2]+.18,east[3]],
    ...seats.map(z=>[-61.14,z-1.1,-60.49,z+1.1]),
    ...rampWalls.map(x=>[x-.17,141.25,x+.17,164.15]),
    [-66.56,141.15,-60.31,146.20]
  ].map(rect);
}

// The station DEM has a 20 m lattice, with its NW origin at (-1460,-1060).
// Slice every convex patch at all three families of triangle edges. Linear
// interpolation then stays exactly 9 cm above the terrain, even on a crease.
export function triangulate(g,poly,color,finish,offset){
  let pieces=[poly];
  for(const coord of [p=>p[0],p=>p[1],p=>p[0]+p[1]]){
    const q=poly.map(coord),max=Math.max(...q);
    for(let line=Math.floor(Math.min(...q)/20)*20+20;line<max-1e-7;line+=20){
      const next=[];
      for(const ring of pieces){
        const lo=[],hi=[];
        for(let i=0;i<ring.length;i++){
          const p=ring[i],r=ring[(i+1)%ring.length],a=coord(p)-line,b=coord(r)-line;
          if(a<=1e-7)lo.push(p);
          if(a>=-1e-7)hi.push(p);
          if((a<-1e-7&&b>1e-7)||(a>1e-7&&b<-1e-7)){
            const t=a/(a-b),cut=[p[0]+t*(r[0]-p[0]),p[1]+t*(r[1]-p[1])];
            lo.push(cut);hi.push(cut);
          }
        }
        if(lo.length>=3)next.push(lo);
        if(hi.length>=3)next.push(hi);
      }
      pieces=next;
    }
  }
  for(const ring of pieces){
    const pts=ring.map(([x,z])=>[x,g.ground(x,z)+offset,z]);
    for(let i=2;i<pts.length;i++){
      const a=pts[0], b=pts[i-1], c=pts[i];
      const y=(b[2]-a[2])*(c[0]-a[0])-(c[2]-a[2])*(b[0]-a[0]);
      if(Math.abs(y)>2e-6)g.tri(y>0?[a,b,c]:[a,c,b],color,finish);
    }
  }
}
export function field(g,b){
  const xy=site(b);
  const grade=(u,v)=>g.ground(...xy(u,v));
  const P=([u,h,v])=>{const [x,z]=xy(u,v);return [x,g.ground(x,z)+h,z];};
  const B=(u,h,v,w,t,d,c,mat='steel')=>g.box(P([u,h,v]),[w,t,d],c,mat,yaw);
  const beam=(a,b,w,c,mat='steel',d=w)=>g.beam(P(a),P(b),w,d,c,mat);
  const Q=(a,b,c,d,col,mat='metal')=>g.quad([a,b,c,d].map(P),col,mat);
  const surface=(ring,col,mat='concrete',h=.09)=>triangulate(g,ring.map(p=>xy(...p)),col,mat,h);
  const flat=(u,v,U,V,col,mat,h)=>surface([[u,v],[u,V],[U,V],[U,v]],col,mat,h);
  const zinc='#a9b4b5', dark='#263234',steel='#435254',slate='#6f7977',concrete='#b5b6ad';
  const glass='#86adb6', light='#fff4db';
  // UBC's three 45 x 27 m activity zones are bookable areas. The actual
  // artificial turf is continuous, with no permanent soccer stripes.
  const turf=['#609044','#5f8d45','#5d8b43','#618f46'];
  function roll(u,U,z,Z,n){
    for(let i=0;i<n;i++){
      const a=i/n,d=(i+1)/n,v=z+(Z-z)*a,V=z+(Z-z)*d;
      surface([[u+(U-u)*a,v],[u+(U-u)*d,V],[-7.70,V],[-7.70,v]],turf[i%4],'turf');
    }
  }
  roll(-59.729,-59.714,start,136.358,16);
  roll(-59.714,-57.426,136.358,139.449,1);
  roll(-57.426,-57.442,139.449,end,10);
  // Cast concrete strip, paver apron and the narrower west return at the
  // garage. Joints are colour breaks at grade, not coplanar overlay decals.
  const paving=['#b3b2ab','#b6b6ae','#b1b2ab','#bab9b2'];
  const pave=(x,z,X,Z,n)=>{
    for(let i=0;i<n;i++){
      const a=i/n,c=(i+1)/n;
      if(X-x>Z-z)flat(x+(X-x)*a,z,x+(X-x)*c,Z,paving[i%4],'pavers');
      else flat(x,z+(Z-z)*a,X,z+(Z-z)*c,paving[i%4],'pavers');
    }
  };
  pave(-61.52,77.94,-7.70,80.02,18);
  flat(-61.52,80.02,-7.70,start,'#c7c7bc');
  pave(-59.76,end,-7.70,176.48,17);
  pave(-61.52,start,-59.73,136.358,19);
  surface([[-61.52,136.358],[-60.06,139.449],[-57.426,139.449],[-59.73,136.358]],'#bab9b2');
  pave(-60.06,139.449,-57.45,end,12);
  pave(-7.70,77.94,-5.275,176.48,33);
  // Plaza elevator and two stair headhouses, with a separate fixed level
  // for each short enclosure to keep the door headers horizontal.
  function entry([l,a,r,c],height,turn){
    const u=(l+r)/2,v=(a+c)/2,w=r-l,d=c-a,base=grade(u,v);
    const side=Math.sin(turn),front=Math.cos(turn);
    const width=Math.abs(side)>.5?w:d;
    function box(dx,h,dz,W,H,D,col,mat='steel'){
      const [x,z]=xy(u+front*dx+side*dz,v-side*dx+front*dz);
      g.box([x,base+h,z],[W,H,D],col,mat,yaw+turn);
    }
    const len=Math.abs(side)>.5?d:w;
    box(0,.09,0,len,.48,width,concrete,'concrete');
    box(0,height/2+.12,0,len-.16,height-.14,width-.16,'#4c646e','glass');
    box(0,height+.07,0,len+.23,.22,width+.23,dark);
    box(0,height+.19,0,len+.29,.045,width+.29,zinc,'metal');
    const n=Math.ceil(len/1.28);
    for(let k=0;k<=n;k++){
      for(const z of [-1,1])box((k/n-.5)*(len-.10),height/2,z*(width/2-.055),.09,height,.12,dark);
    }
    for(const x of [-1,1])box(x*(len/2-.012),height/2,0,.11,height,.54,'#9ca6a5','metal');
    const face=width/2;
    for(const s of [-1,1]){
      box(s*.49,1.32,face+.003,.95,2.34,.065,'#627d86','warmglass');
      for(const x of [.03,.98])box(s*x,1.34,face+.038,.064,2.46,.09,zinc);
      box(s*.135,1.24,face+.12,.035,.67,.04,zinc);
      box(s*.482,1.05,face+.04,.88,.08,.026,zinc);
    }
    box(0,2.55,face+.055,2.18,.13,.19,dark);
    box(0,2.60,face+.148,1.99,.035,.049,light,'light');
    box(1.36,1.52,face+.018,.48,.52,.12,'#164771','metal');
    const [x,z]=xy(u+front*1.36+side*(face+.09),v-side*1.36+front*(face+.09));
    g.sign('P',[x,base+1.52,z],.39,.39,yaw+turn,'#f3f6ef','#164771');
  }
  entry(NE,3.35,Math.PI);
  entry(east,2.94,Math.PI/2);
  entry(west,2.95,-Math.PI/2);

  // The east-edge sheltered walk is a separate structure from the bus
  // platforms. Concrete buttresses taper away from the field. Use blank
  // bronze plaques in lieu of reproducing the artist's reliefs.
  const bays=24,spacing=(end-start)/bays;
  const screen=-6.68,bronze='#aa7140';
  function rib(v,i){
    const z=v-.265,Z=v+.265,x=-7.7,X=-6.205,y=3.05;
    const A=[x,.07,z],D=[x+.47,y,z],B0=[X,.07,z],C=[X,y,z];
    const a=[x,.07,Z],d=[x+.47,y,Z],b=[X,.07,Z],c=[X,y,Z];
    if(v<east[1]||v>east[3]){
      Q(A,D,C,B0,concrete,'concrete');Q(a,b,c,d,concrete,'concrete');
      Q(B0,C,c,b,'#cbc9bc','concrete');Q(A,a,d,D,'#abab9f','concrete');
      Q(D,d,c,C,slate,'concrete');
    }
    if(i%2===1&&!(v>138&&v<146)&&i!==1){
      B(X+.009,1.59,v,.038,1.93,.402,'#594534');
      B(X+.034,1.59,v,.016,1.846,.34,bronze);
    }
    B(-6.62,3.115,v,.79,.13,.59,dark);
    B(-6.62,3.213,v,.56,.12,.32,zinc);
    // Paired steel outriggers with tapered nose plates below the glass.
    for(const at of [v-.124,v+.124]){
      beam([-7.75,3.28,at],[-.46,3.38,at],.09,dark,'steel',.115);
      Q([-6.65,3.23,at],[-.58,3.32,at],[-.58,3.26,at],[-6.65,2.91,at],steel,'steel');
    }
    beam([-5.72,3.116,v],[-3.74,3.23,v],.053,light,'light');
  }
  for(let i=0;i<=bays;i++){
    const v=start+spacing*i;
    rib(v,i);
    if(i===bays)break;
    const next=v+spacing;
    const a=v>=east[1]&&v<east[3]?east[3]:v+.264,c=next-.264;
    const at=(x,z)=>[x,3.40+.014*(x+7.75),z];
    for(const u of [-7.75,-6.15,-4.65,-3.15,-1.65,-.15]){
      beam(at(u,v),at(u,next),.047,steel);
    }
    for(let k=0;k<3;k++){
      const m=v+spacing*k/3,n=v+spacing*(k+1)/3;
      Q(at(-7.75,m),at(-7.75,n),at(-.15,n),at(-.15,m),glass,'skyglass');
      if(k)beam(at(-7.75,m),at(-.15,m),.038,steel);
    }
    // Leave the stair core clear of the seat and the grille.
    if(c>a)seatWall(a,c);
    for(const h of [3.52,5.32])beam([screen,h,v],[screen,h,next],.069,dark);
    for(const z of [v,v+spacing/2]){
      const w=z+spacing/2;
      B(screen,4.37,z,.097,1.98,.097,dark);
      beam([screen,3.55,z],[screen,5.30,w],.019,steel);
      beam([screen,5.30,z],[screen,3.55,w],.019,steel);
    }
  }
  // Thin ribbons keep the welded mesh open while limiting triangle count.
  function seatWall(a,c){
    beam([wall,.281,a],[wall,.281,c],.72,'#b9b9b2','concrete',.456);
    beam([wall,.556,a],[wall,.556,c],.77,'#d0d0c4','concrete',.11);
    for(const h of [.66,2.85])beam([screen,h,a],[screen,h,c],.074,dark,'steel',.079);
    const n=Math.round((c-a)/.155);
    for(let j=1;j<n;j++){
      const q=a+(c-a)*j/n;
      Q([screen,.68,q],[screen,2.83,q],[screen,2.83,q+.012],[screen,.68,q+.012],dark,'matte');
    }
    for(let j=1;j<14;j++){
      const h=.66+(2.19/14)*j;
      Q([screen,h,a],[screen,h+.012,a],[screen,h+.012,c],[screen,h,c],dark,'matte');
    }
  }
  B(screen,4.37,end,.097,1.98,.097,dark);
  // North return over the lift at the plaza end.
  for(const u of [-7.74,-6.17,-4.65,-3.15,-1.65,-.15]){
    const y=3.4+.014*(u+7.75);
    beam([u,y,77.95],[u,y,start],.055,steel);
  }
  Q([-7.75,3.4,77.95],[-7.75,3.4,start],[-.15,3.5064,start],[-.15,3.5064,77.95],glass,'skyglass');
  for(const v of poles){
    B(pier,4.71,v,.136,9.42,.136,dark);
    B(pier,8.98,v,.22,.18,1.18,dark);
    for(const z of [-.43,0,.43]){
      B(pier-.12,9.16,v+z,.52,.135,.36,steel);
      B(pier-.22,9.083,v+z,.32,.04,.29,'#e1e8dd','light');
    }
  }
  // Six bench positions along the west walk follow the aerial photo.
  for(const v of seats){
    for(const s of [-1,1])B(-60.82,.26,v+s*.76,.57,.46,.21,concrete,'concrete');
    for(let i=0;i<6;i++)B(-61.085+i*.105,.532,v,.093,.105,2.18,'#9e7755','wood');
  }
  // The west retaining walls frame the garage entry. The player stays
  // outdoors: represent the portal and rails at grade, no cut in the DEM.
  flat(-66.25,141.25,-60.62,164.15,'#757976','busway');
  for(const x of rampWalls){
    for(let i=0;i<12;i++){
      const a=141.25+i*22.9/12,c=141.25+(i+1)*22.9/12;
      beam([x,.255,a],[x,.255,c],.327,concrete,'concrete',.41);
      for(const h of [.52,.91,1.33])beam([x,h,a],[x,h,c],.046,steel);
      B(x,.869,a,.063,.94,.063,steel);
    }
    B(x,.869,164.15,.063,.94,.063,steel);
  }
  const m=-63.43;
  B(m,1.49,143.59,6.24,3.05,4.89,concrete,'concrete');
  B(m,3.048,143.59,6.46,.157,5.12,zinc,'metal');
  B(m,1.31,146.066,5.61,2.54,.084,'#1a272d','matte');
  for(let i=0;i<20;i++)B(m,.221+i*.121,146.126,5.53,.021,.036,'#3b4548','steel');
  B(m,2.801,146.123,5.98,.355,.155,'#234660','metal');
  g.sign('P    University Boulevard Lot',P([m,2.804,146.223]),4.17,.292,yaw,'#eef4f0','#234660');
  for(const u of [-65.82,-61.04])B(u,2.55,146.166,.59,.055,.076,light,'light');
}
