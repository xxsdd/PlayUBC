// OSM 671959052, 2025 orthophoto. U runs across the bays, V along the
// divider. Keep both service-road axes open at the existing terrain grade.
const yaw=Math.atan2(17,32.6),c=Math.cos(yaw),s=Math.sin(yaw);
const xy=(u,v)=>[436.8+c*u+s*v,236.8-s*u+c*v];
const rails=[
  [18.4,.16,36.8,.32],[36.64,1.7,.32,3.1],[36.64,34.1,.32,42.9],
  [34.1,55.4,5.4,.32],[31.36,60,.32,9.3],[25,64.46,13,.32],
  [18.66,63.3,.32,2.5],[16.5,62.06,4.5,.32],[2.62,62.06,5.24,.32],
  [.16,57.2,.32,9.8],[.16,28.5,.32,38],[.16,2.7,.32,5.4],
  [18.35,25.7,.3,44],[20.9,12.1,5.4,.29],[18.35,47.6,9.8,.29],
  [34.22,12.1,4.64,.29],[34.22,6,4.64,.29]
];
const paint=['#343f4c','#596369','#21303e','#9fa8ac','#eee9dd','#a13c37','#de7643','#4484af'];
const cars=[
  [15.33,31.32,6],[15.33,40,1],[33.77,4.1,7],[3.07,57.74,4],
  [15.4,57.9,3],[15.4,60.54,4],[21.34,57.9,1],[21.34,60.54,2],
  ...[2,1,0,2,-1,1,0,2,1,0,1,2].map((k,i)=>[21.34,13.99+2.9*i,k]),
  ...[5,2,3,4,0,-1,-1,-1,1,0,2,-1,0,2].map((k,i)=>[33.77,13.99+2.9*i,k])
].filter(row=>row[2]>=0);

export function deckObstacles(b){
  return [...rails,...cars.map(([u,v])=>[u,v,4.44,1.86])].map(([u,v,w,d])=>{
    const x=w/2,z=d/2;
    return [xy(u-x,v-z),xy(u+x,v-z),xy(u+x,v+z),xy(u-x,v+z)];
  });
}

function parked(g,at,[u,v,k],i){
  const color=paint[k],ink='#23272b',glaze='#31414e';
  const direction=i%3?1:-1,high=i%4===0;
  const p=(x,h,z)=>at(u+x*direction,v+z*direction,h);
  const block=(x,h,z,w,t,d,col)=>g.box(p(x,h,z),[w,t,d],col,'matte',yaw);
  const face=(points,col)=>g.quad(points,col,'matte');
  const lamp=(x,h,z,t,d,col)=>{
    const corners=[p(x,h,z),p(x,h+t,z),p(x,h+t,z+d),p(x,h,z+d)];
    face(x>0?corners:corners.reverse(),col);
  };
  // Sloping windshield and rear hatch. The two profiles share their sill.
  const H=high?1.64:1.43,l=high?-1.64:-1.03,r=.58;
  block(0,.59,0,4.4,.57,1.79,color);
  block(0,.309,0,4.34,.114,1.81,ink);
  face([p(-2.11,.029,.843),p(2.11,.029,.843),p(2.11,.029,-.843),p(-2.11,.029,-.843)],'#54565a');
  for(const x of [-1.4,1.4])block(x,.23,0,.379,.477,1.8,ink);
  block((l+r)*.5,H,0,r-l+.09,.075,1.5,color);
  face([p(-1.93,.86,.87),p(l,H,.73),p(l,H,-.73),p(-1.93,.86,-.87)],glaze);
  face([p(r,H,.73),p(1.35,.86,.87),p(1.35,.86,-.87),p(r,H,-.73)],glaze);
  for(const a of [-1,1]){
    block(.59,1.011,a*.918,.148,.114,.207,color);
    block(.513,1.011,a*.918,.024,.086,.164,'#899cae');
    for(const x of [-.98,.046])block(x,.747,a*.903,.194,.037,.043,'#a4b2b7');
    block(2.222,.487,0,.039,.238,.642,ink);
    block(2.25,.46,0,.028,.118,.33,'#e2e6e4');
    const side=[p(-1.93,.86,a*.87),p(1.35,.86,a*.87),p(r,H,a*.73),p(l,H,a*.73)];
    face(a>0?side:side.reverse(),glaze);
    g.beam(p(-.32,.86,a*.87),p(-.32,H,a*.73),.09,.055,ink,'matte');
    g.beam(p(-1.93,.86,a*.87),p(l,H,a*.73),.105,.089,color,'matte');
    g.beam(p(1.35,.86,a*.87),p(r,H,a*.73),.084,.077,color,'matte');
    lamp(2.223,.655,a*.621-.225,.141,.45,'#e3e4db');
    lamp(-2.223,.619,a*.61-.235,.169,.47,'#9e2926');
    for(const x of [-1.4,1.4]){
      const center=p(x,.314,.924*a);
      const rim=t=>p(x+.302*Math.cos(t),.314+.302*Math.sin(t),.924*a);
      for(let n=0;n<10;n++)g.tri([center,rim(n*a*.62831853),rim((n+1)*a*.62831853)],ink,'matte');
      const hub=(x1,h)=>p(x+x1*a,h,.942*a);
      face([hub(-.185,.314),hub(0,.129),hub(.185,.314),hub(0,.499)],'#889197');
      face([hub(-.128,.186),hub(.128,.186),hub(.128,.442),hub(-.128,.442)],'#889197');
    }
  }
  lamp(2.221,.433,-.418,.222,.837,ink);
}

export function deck(g,b){
  const at=(u,v,h=0)=>{
    const [x,z]=xy(u,v);
    return [x,g.ground(x,z)+.07+h,z];
  };
  const sheet=(u,v,x,z,col,h=0)=>{
    const n=Math.ceil((x-u)/2),m=Math.ceil((z-v)/2),du=(x-u)/n,dv=(z-v)/m;
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const a=u+i*du,d=v+j*dv;
      g.quad([at(a,d,h),at(a,d+dv,h),at(a+du,d+dv,h),at(a+du,d,h)],col,h?'matte':'concrete');
    }
  };
  sheet(0,0,36.8,55.55,'#b3b2ac');
  sheet(0,55.55,31.52,62.2,'#b3b2ac');
  sheet(18.5,62.2,31.52,64.62,'#b3b2ac');
  const line=(u,v,w,d)=>sheet(u,v,u+w,v+d,'#eee9db',.022);
  for(const x of [.43,12.68,18.7,31.04]){
    const count=x>31?14:12;
    for(let n=0;n<=count;n++)line(x,12.49+n*2.9,5.28,.092);
    line(x<2||x===18.7?x+5.21:x,12.49,.085,count*2.9);
  }
  for(const x of [.43,12.68,18.7])for(let n=0;n<3;n++)line(x,56.54+n*2.68,5.28,.09);
  for(const [u,v,w,d] of rails){
    const n=Math.ceil(Math.max(w,d)/2.8),along=w>d;
    const pt=(i,h)=>at(u+(along?w:0)*(i/n-.5),v+(along?0:d)*(i/n-.5),h);
    for(let j=0;j<n;j++){
      g.beam(pt(j,.178),pt(j+1,.178),Math.min(w,d),.819,'#a5a29a','concrete');
      g.beam(pt(j,.949),pt(j+1,.949),.075,.073,'#4d575b','steel');
      g.box(pt(j,.746),[.062,.442,.062],'#4d575b','steel',yaw);
    }
    g.box(pt(n,.746),[.064,.442,.064],'#4d575b','steel',yaw);
  }
  cars.forEach((a,i)=>parked(g,at,a,i));
}
