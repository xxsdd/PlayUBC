// The west entrance of the Chan Centre and the garage share a lower court.
// The local +x axis points toward the entrance and +z toward Crescent Road.
import {edge,summit,plaza,landing,crescent,courtRuns,blends,upperWalk} from './rose-levels.js';

import {buildWoodland,woodlandObstacles} from './rose-woodland.js';
const rect=(l,b,r,t)=>[[l,b],[r,b],[r,t],[l,t]];
const ledge=[[edge,summit],[33.6,summit],[33.6,18.36],[33.6,25.16]];
const island=[[33.52,21.61],[35,21.53],[36.5,21.55],[37.9,21.66],[39.31,21.94],
  [40.24,22.41],[40.92,23.63],[40.92,25.06],[33.52,25.16]];
export function courtObstacles(){
  const shapes=[island,rect(30.07,19.31,33.4,23.51),rect(32.8,17.95,33.71,25.13),
    rect(33.52,28.75,55.75,32.53),rect(51,21.45,59.8,25.21),
    rect(59.5,24.68,65,25.28),...woodlandObstacles(),
    rect(29.08,18.42,30.16,23.42),rect(33.38,25.09,40.94,25.38),
    rect(33.48,12.28,34.85,14.1)];
  for(let i=1;i<ledge.length;i++){
    const [x,z]=ledge[i-1],[u,v]=ledge[i];
    const d=Math.hypot(x-u,z-v),a=.24*(v-z)/d,b=.24*(x-u)/d;
    shapes.push([[x-a,z-b],[u-a,v-b],[u+a,v+b],[x+a,z+b]]);
  }
  for(const {x,z,dx,dz,w,n,run} of courtRuns)for(const s of [-1,1]){
    const pts=rect(-.23,s*w/2-.145,n*run+.23,s*w/2+.145);
    shapes.push(pts.map(([u,v])=>[x+dx*u-dz*v,z+dz*u+dx*v]));
  }
  return shapes;
}

export function buildCourt({g,B,Q,T,beam,grid,bush,cylinder,hedge,lamp,terrain,random,pt,angle}){
  const grey='#96938a',concrete='#aaa69c',steel='#35404a',iron='#30373a',cap='#b6b1a3',white='#f3f2e9';
  const low=(x,z)=>blends(x,z,terrain(x,z));
  const upper=(x,z)=>upperWalk(x,z,terrain(x,z));
  const tint='#b2aca1';
  const k=(a,b,t)=>a+(b-a)*t;
  buildWoodland({B,Q,T,beam,bush,cylinder,hedge,random,terrain,ground:g.ground});
  grid(33.6,55,summit,21.65,low,tint,'courtTile',.38);
  // Finish the 40 mm change of material at the theatre sill. The
  // forecourt and the door apron otherwise render at the same depth.
  for(let z=summit;z<21.65;z+=.38){
    const v=Math.min(21.65,z+.38);
    const sill=(a,h)=>[55,low(55,a)+h,a];
    Q(sill(z,0),sill(v,0),sill(v,-.14),sill(z,-.14),grey,'stone');
  }
  grid(33.6,41,21.65,25,low,tint,'courtTile',.48);
  grid(51,55,21.65,25,low,tint,'courtTile',.5);
  grid(39.6,51,25,29,()=>landing,concrete,'concrete');
  // The landing is open at both ends. Each upper flight runs away
  // from it along the road. Its far end is flush with its own sidewalk.
  grid(edge,33.6,29,38,upper,'#a69d90','courtTile',.48);
  grid(33.6,55.8,32.2,38,upper,tint,'courtTile',.4);
  grid(55.8,65,25,38,upper,tint,'courtTile',.4);
  for(let i=0;i<23;i++){
    const x=55.8+i*.4;
    Q([x,upper(x,25),25],[x+.4,upper(x+.4,25),25],[x+.4,86.6,25],[x,86.6,25],grey,'stone');
    for(const dy of [.32,.93])beam([x,upper(x,25)+dy,25],[x+.4,upper(x+.4,25)+dy,25],.04,.04,iron);
    if(i%3===0)B(x,upper(x,25)+.475,25,.05,.95,.05,iron,'metal');
  }
  // Rectilinear roof above the parkade doors with two flat returns.
  B(28.4,plaza-.14,(summit+29)/2,10.4,.28,29-summit,'#b6b2a8');
  for(let i=1;i<ledge.length;i++){
    const [x,z]=ledge[i-1],[u,v]=ledge[i],d=Math.hypot(u-x,v-z);
    const L=(t,y)=>[k(x,u,t),y,k(z,v,t)];
    const opening=i===ledge.length-1,base=opening?88.79:84.97;
    Q(L(0,base),L(1,base),L(1,plaza),L(0,plaza),i===1?'#85847e':'#777871','concrete');
    beam(L(0,plaza-.035),L(1,plaza-.035),.24,.15,cap,'stone');
    for(let j=0;j<d;j+=2.1)beam(L(j/d,base),L(j/d,plaza),.018,.028,'#545450');
    for(const h of [.14,1.06])beam(L(0,plaza+h),L(1,plaza+h),.045,.048,iron);
    const n=Math.ceil(d/.145);
    for(let j=0;j<n;j++){
      const r=j%11===0?.055:.023;
      beam(L(j/n,plaza),L(j/n,plaza+1.13),r,r,steel);
    }
  }
  B(33.02,88.77,21.76,1.27,.16,6.84,iron);
  B(32.79,87.14,21.71,.21,3.29,6.79,'#183138','darkglass');
  for(const z of [18.55,24.77])B(33.18,87.05,z,.91,3.55,.62,grey);
  for(let j=0;j<6;j++){
    const z=19.14+j*1.034;
    B(32.94,87.16,z,.097,3.25,.075,iron);
    if(j===0||j===1){
      B(33.016,87.03,z+.13,.048,.66,.044,cap);
      B(32.984,87.72,z+.41,.06,.34,.31,'#e5d7a4');
    }
  }
  B(32.96,88.33,21.76,.09,.086,5.98,iron);
  B(33.53,87.26,18.94,.24,2.02,.18,'#295b8c');
  for(let i=0;i<6;i++)B(33.1,88.653,19.24+i*.96,.23,.046,.09,'#fff3cb','light');
  g.sign('ROSE GARDEN PARKADE',pt([33.62,89.06,21.61]),3.13,.34,angle+Math.PI/2,white,'#243848');

  // Glazed lift enclosure, transom and sheltered entrance at plaza level.
  const tower=(x,h,z,w,H,d,c,m='metal')=>B(x,plaza+h,z,w,H,d,c,m);
  tower(31.78,2.36,21.92,2.82,4.72,2.79,'#526d76','darkglass');
  for(const x of [30.32,33.24])for(const z of [20.46,23.38])
    tower(x,2.4,z,.196,4.8,.196,steel);
  for(const h of [.13,2.78,4.51,4.78]){
    tower(31.78,h,21.92,3.15,.128,3.17,steel);
  }
  for(const x of [30.51,33.05])tower(x,3.58,23.36,.081,1.62,.115,iron);
  for(const side of [-1,1]){
    tower(31.78+side*.49,1.222,23.38,.951,2.4,.082,'#a1a9a6','steel');
    tower(31.78+side*.49,1.62,23.435,.235,.21,.036,iron);
    tower(31.78+side*1.09,1.22,23.44,.135,2.57,.19,steel);
  }
  tower(31.78,2.51,23.45,2.32,.19,.18,iron);
  tower(30.54,1.32,23.51,.128,.37,.058,'#dee0dc');
  tower(29.84,2.72,21.86,2.62,.122,2.95,'#536572','glass');
  for(const z of [20.48,23.29]){
    tower(28.55,1.41,z,.135,2.82,.135,steel);
    tower(29.91,2.8,z,2.88,.145,.151,steel);
  }
  tower(29.14,2.85,21.83,.14,.17,2.89,steel);
  g.sign('Rose Garden',pt([29.65,2.48+plaza,23.404]),1.82,.295,angle,white,'#283759');
  g.sign('P   Parkade',pt([29.65,2.2+plaza,23.404]),1.82,.258,angle,white,'#283759');
  for(let j=0;j<17;j++)bush(30+random()*3.1,plaza-.012,19.46+random()*.49,.56,.38+.61*random(),2,j%3);

  // Three runs meet on a single clear landing. Rail and tread offsets
  // are calculated in the same frame as the pedestrian surface.
  for(const {x,z,dx,dz,w,n,run,lo,hi} of courtRuns){
    const P=(u,v,y)=>[x+dx*u-dz*v,y,z+dz*u+dx*v];
    const y=i=>k(lo,hi,i/n);
    const slab=(u,v,h,d,width,height,c,m)=>B(...P(u,v,h),dx?d:width,height,dx?width:d,c,m);
    for(let j=0;j<n;j++){
      const h=y(j+1),base=lo-.37;
      slab((j+.5)*run,0,(h+base)/2,run,w,h-base,j%3?grey:'#918f87','concrete');
      slab(j*run+.027,0,h-.013,.066,w+.01,.032,'#c0baad','stone');
      slab(j*run-.002,0,h-.054,.008,w,.021,'#5c5c56','metal');
    }
    for(const s of [-1,1]){
      const v=s*(w/2-.068);
      const L=(i,h)=>P((i-.5)*run,v,y(i)+h);
      for(let j=0;j<=n;j+=1)if(j%4===0||j===n)beam(L(j,-.1),L(j,.927),.047,.048,iron);
      beam(L(0,.927),L(n,.927),.052,.052,steel);
      beam(L(0,-.037),L(n,-.037),.152,.27,grey,'stone');
      for(const i of [0,n]){
        const end=P((i-.5)*run+(i?.46:-.27),v,y(i)+.927);
        beam(L(i,.927),end,.052,.052,steel);
        beam(end,[end[0],end[1]-.14,end[2]],.046,.051,steel);
      }
    }
  }
  // Stone faced island below the west flight. Irregular joints and
  // small planting groups follow the bend rather than forming tiers.
  function rocks(poly,h,base){
    for(let i=1;i<poly.length;i++){
      const [x,z]=poly[i-1],[u,v]=poly[i],n=Math.ceil(Math.hypot(u-x,v-z)/.48);
      for(let j=0;j<n;j++){
        const a=j/n,b=(j+1)/n;
        const R=(t,y,d=0)=>[k(x,u,t)+d*(v-z)/n,y,k(z,v,t)-d*(u-x)/n];
        const top=h+random()*.058,mid=R((a+b)/2,top-.31-random()*.22,.26);
        const pts=[R(a,base),R(b,base),R(b,top-.16),R(b-.15/n,top),R(a+.08/n,top),R(a,top-.09)];
        for(let l=0;l<6;l++)T(pts[l],pts[(l+1)%6],mid,['#716e60','#777363','#858177','#68665c'][Math.floor(random()*4)],'stone');
        Q(R(a,base),R(b,base),R(b,h),R(a,h),'#4a483e','stone');
      }
    }
  }
  rocks(island,87.79,85.84);
  for(let i=1;i<island.length;i++){
    const H=([x,z])=>[x,87.77,z];
    T(H(island[i-1]),H(island[i]),[36.6,88.51,23.91],'#4e6836','boxwood');
  }
  for(let i=0;i<86;i++){
    const x=33.93+random()*6.57,z=21.91+Math.pow((x-34)/6.5,3)*1.59;
    const v=k(z,24.73,random());
    bush(x,87.64+.19*(v-z),v,.39+.39*random(),.29+.47*random(),i%4?2:3,i%3?0:3);
  }
  // Planted bank between the two stairs, backed by the long railing.
  const rearY=(x,z)=>k(88.85,upper(x,32.2),Math.min(1,Math.max(0,(z-29)/3.2)));
  grid(33.6,55.8,29,32.2,rearY,'#466134','boxwood',.34);
  rocks([[33.6,29],[55.8,29]],88.87,87.9);
  for(const x of [33.6,55.8])Q([x,88,29],[x,88,32.2],[x,rearY(x,32.2),32.2],[x,88.87,29],grey,'stone');
  for(let i=0;i<16;i++){
    const A=(j,h)=>[33.6+j*1.3875,upper(33.6+j*1.3875,32.31)+h,32.31];
    for(const h of [.24,.61,1])beam(A(i,h),A(i+1,h),.042,.044,iron);
    beam(A(i,0),A(i,1.015),.065,.057,steel);
    if(i===15)beam(A(16,0),A(16,1.015),.065,.057,steel);
  }
  for(let j=0;j<148;j++){
    const x=33.95+random()*21.37,z=29.38+random()*2.29;
    bush(x,rearY(x,z)-.12,z,.51+random()*.36,.38+random()*.54+.22*(z-29),2,j%6?0:4);
  }
  // Wedge of planting adjacent to the theatre's entrance glazing.
  const eastBed=[[51,25],[51,23.73],[51.35,22.84],[52.11,22.12],[53.3,21.63],[59.65,21.63],[59.65,25]];
  rocks(eastBed,87.63,86.18);
  for(let i=1;i<eastBed.length;i++){
    const P=([x,z])=>[x,87.6,z];
    T(P(eastBed[i-1]),P(eastBed[i]),[55.7,88.99,25],'#496534','boxwood');
  }
  for(let j=0;j<75;j++){
    const x=51.55+random()*7.65,z=22.02+random()*2.58;
    if(x<53&&z<23.78-(x-51.55))continue;
    bush(x,87.46+.38*(z-21.75),z,.53+random()*.26,.39+random()*.43,3,j%6?0:3);
  }
  // Only a low pocket beside the jamb. Keep the paved approach open.
  for(let j=0;j<13;j++){
    const x=33.75+random()*.89,z=12.68+random()*1.37;
    bush(x,low(x,z)-.073,z,.32+random()*.24,.28+random()*.49,2,0);
  }
  lamp(34.38,25.02,90.18);
  lamp(54.9,29.5,89.03);
  lamp(38.2,32.85,upper(38.2,32.85));
  // Poster blade facing the forecourt, set beside the Crescent Road stairs.
  B(52.32,91.31,30.18,1.42,5.81,.57,'#ccd0cb','metal');
  B(52.32,91.81,29.864,1.23,3.83,.083,'#233441','metal');
  for(let j=0;j<25;j++){
    const x=51.8+j*.043;
    B(x,92.28,29.806,.027,1.24+.61*Math.cos(j*.36),.048,j%3?'#c59062':'#8e5449','metal');
  }
  for(const [h,t] of [[93.48,'UBC'],[91.1,'CHAN'],[90.81,'CENTRE']])
    g.sign(t,pt([52.32,h,29.77]),1.16,.261,angle+Math.PI,white,'#233441');
}
