// Rose Garden east edge. Local +x runs towards the Chan foyer.
// Two distinct openings: a paved diagonal and the east end of the arbour.
import {edge,roof,verge,forestEdge,parkingEdge,woodlandAxis as Z,summit} from './rose-levels.js';

const mix=(a,b,t)=>a+(b-a)*t;
const bank=(x)=>forestEdge(x)-.28;
const wallStart=31,wallEnd=55;
const profile=Array.from({length:61},(_,i)=>{
  const x=mix(wallStart,wallEnd,i/60);
  return [x,bank(x)];
});
// The trees start inside the woodland, behind the low stone margin.
// Leave room for the crown as well as the trunk on the path side.
export const forestTrees=[
  [24.86,-25.4,19,6,8],[25.1,-19.6,22,2,8],[25.5,-8.76,18,6,8],
  [28.6,-23,18,6,7],[29.4,-6.3,17,6,7],[30.1,-10.2,24,2,7],
  [33.4,-26,22,6,10],[33.8,-18.7,18,6,8],[34.2,-8.9,20,2,8],
  [34.7,-4.6,17,6,8],[37.5,-1.8,19,6,7.4],[38,-8.8,21,2,9],
  [37.9,-22.4,20,6,9],[40.15,-18.6,19,2,7],[41.2,-5.04,22,6,10],
  [42.35,.54,19,6,8.2],[43.7,-10.6,20,6,7.9],[43.8,-25.5,18,2,8],
  [45.4,-2.1,16,2,8],[46.2,3.21,21,6,8],[46.1,-18.6,19,6,7],
  [48.1,-14.3,26,2,10],[48.8,-7.65,23,6,10],[49.5,.91,18,2,9],
  [50.4,5.12,21,6,8.1],[52.6,-3.7,20,6,8],[53.2,3.27,19,2,7],
  [52.8,-11.2,21,6,8],[52,-22,18,2,8],[39,-28.8,17,6,8]
];
export function woodlandObstacles(){
  const shapes=[];
  // Only the exposed stone face blocks movement. The grove is enterable.
  for(let j=1;j<profile.length;j++){
    const [x,z]=profile[j-1],[u,v]=profile[j];
    shapes.push([[x,z+.13],[u,v+.13],[u,v-.24],[x,z-.24]]);
  }
  for(const s of [-1,1])shapes.push([[23.6,Z+s*1.47],[31.9,Z+s*1.47],
    [31.9,Z+s*3.81],[23.6,Z+s*3.81]]);
  for(const [x,z] of forestTrees)shapes.push([[x-.19,z-.19],[x+.19,z-.19],[x+.19,z+.19],[x-.19,z+.19]]);
  return shapes;
}
export function buildWoodland({B,Q,T,bush,cylinder,hedge,random,ground}){
  const h=(x,z)=>verge(x,z,ground);
  const P=(x,z,d=0)=>[x,h(x,z)+d,z];
  // Tessellate the entire slope, including the paving edges, in one frame.
  // This covers the legacy crossing paths without leaving strips of grass.
  const N=106;
  for(let i=0;i<N;i++){
    const x=mix(edge,55,i/N),u=mix(edge,55,(i+1)/N);
    const band=(a,b,n,col,m)=>{
      const point=(x,j)=>P(x,mix(a(x),b(x),j/n));
      for(let j=0;j<n;j++)Q(point(x,j),point(u,j),point(u,j+1),point(x,j+1),col,m);
    };
    band(()=>roof,forestEdge,86,'#514435','matte');
    band(forestEdge,parkingEdge,29,'#b2aca1','courtTile');
    if(parkingEdge(x)<summit)band(parkingEdge,()=>summit,21,'#54683a','boxwood');
  }
  // A narrow border along the stair cheek, below eye level throughout.
  for(let i=0;i<31;i++){
    const x=23.74+i*.364,z=parkingEdge(x)+.8+.34*random();
    if(z<12.04)bush(x,h(x,z)-.07,z,.39+.21*random(),.31+.27*random(),2,i%6===0?2:0);
  }
  // Split-face granite follows only the exposed side of the bank.
  for(let i=1;i<profile.length;i++){
    const [x,z]=profile[i-1],[u,v]=profile[i];
    const ht=a=>.72*Math.min(1,(a-wallStart)/3,(wallEnd-a)/2.5);
    const R=(a,r,off=0)=>{const l=mix(x,u,a);return P(l,mix(z,v,a)+off,ht(l)*r)};
    Q(R(0,-.15),R(1,-.15),R(1,1),R(0,1),'#524d42','stone');
    Q(R(0,1),R(1,1),P(u,v-1.75),P(x,z-1.75),'#494331','matte');
    for(let j=0;j<2;j++){
      const mid=R(.37+random()*.25,j*.5+.25,.093+.058*random());
      const pts=[[0,.12],[.18,.01],[.81,.01],[.99,.09],[.99,.39],[.8,.49],[.13,.49],[0,.37]]
        .map(([a,b])=>R(a,j*.5+b,.017+random()*.025));
      const tone=['#827e72','#999388','#706b5e','#999281','#7d796d'][Math.floor(random()*5)];
      for(let k=0;k<8;k++)T(pts[k],mid,pts[(k+1)%8],tone,'stone');
    }
    for(let j=0;j<3;j++){
      const a=mix(x,u,random()),d=.23+.54*j,b=bank(a)-d;
      bush(a,h(a,b)+ht(a)*(1-d/1.75)-.07,b,.39+random()*.19,.35+.34*random(),0,i%5?0:1);
    }
  }
  for(let j=0;j<156;j++){
    const x=25+random()*29,z=bank(x)-1.7-random()*14;
    if(Math.abs(z-Z)<3.8||x<27&&z> -4)continue;
    bush(x,h(x,z)-.11,z,.4+random()*.73,.36+.92*random(),3,0);
  }
  // Flush threshold and a fine gravel walk between low boxwood returns.
  const path=(x,t)=>P(x,Z+t,.025);
  for(let i=0;i<39;i++){
    const x=edge+i*.34;
    for(let j=-4;j<4;j++){
      const t=j*.36;
      Q(path(x,t),path(x+.34,t),path(x+.34,t+.36),path(x,t+.36),i<29?'#79746c':'#615849','matte');
    }
    for(let j=0;j<12;j++){
      const a=x+random()*.34,t=(random()-.5)*2.8,r=.008+.018*random();
      T(P(a,Z+t,.03),P(a+r,Z+t+r,.03),P(a-r,Z+t+r,.03),j%2?'#aea38d':'#4c4536');
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<9;i++){
      const x=24.06+.89*i;
      for(const [offset,width,height,col] of [[1.68,.43,.33,'#6b813c'],[3.32,.93,.88,'#395632']]){
        const z=Z+s*offset;
        hedge(x,z,h(x,z)-.13,.91,width,height+.13,col);
      }
      const z=Z+s*2.37;
      bush(x,h(x,z)-.035,z,.43,.41+random()*.35,2,i%3?2:4);
    }
    for(let j=0;j<17;j++){
      const x=30.1+random()*5.57,z=Z+s*(2.63+random()*2.13);
      bush(x,h(x,z)-.04,z,.61+random()*.44,.94+.92*random(),s<0?2:0,j%2?3:0);
    }
  }
  const y=h(31.41,Z+1.48);
  cylinder(31.41,Z+1.48,y,.091,.62,'#304149','metal');
  cylinder(31.41,Z+1.48,y+.62,.092,.112,'#fff6d8','light');
  cylinder(31.41,Z+1.48,y+.73,.098,.066,'#304149','metal');
  B(23.33,h(edge,Z)+.02,Z,.26,.048,2.95,'#aaa69f','stone');
}
