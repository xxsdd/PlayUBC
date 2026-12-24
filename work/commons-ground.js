import {stops} from './boulevard-plan.js';
import {at as gardenPoint,mast} from './rose-levels.js';
import {marineArrivals,marinePlaces} from './commons-marine.js';
import {choiGarden,choiDoor} from './commons-choi.js';
import {polePlace} from './rings-pole.js';
import data from './commons-ground.json';
const yaw=28*Math.PI/180, c=Math.cos(yaw), s=Math.sin(yaw);
export const spot=(u,v)=>[u*c+v*s,-u*s+v*c];
// West-facing approach to the north cantilever, estimated from UCOM08.
// Keep the through route along Life clear and tie both ends into the plaza.
const toe=-201.6,run=.55,rise=.16,steps=8,north=-32.5,south=-14.5;
// The plaza slopes across the flight. Cast the treads level and let the
// lower steps disappear into the higher paving at the Knoll end.
const datum=88.31;
const unit=t=>Math.max(0,Math.min(1,t));
const taper=(u,v)=>unit(Math.min((v-north+4)/4,(south+4-v)/4,(-187-u)/5));
export function commonsStepHeight(x,z,terrain){
  if(x< -198||x> -168||z<54||z>88)return 0;
  const u=x*c-z*s,v=x*s+z*c;
  if(u<toe-1||u> -186||v<north-5||v>south+5)return 0;
  const apron=unit(Math.min(u-toe+1,-186-u,v-north+5,south+5-v));
  // Round each nosing over a shoe length to avoid a camera snap at every riser.
  const index=Math.floor((u-toe+.12)/run);
  const level=Math.max(0,Math.min(steps,index+unit((u-toe-index*run+.12)/.24)));
  return .113*apron+Math.max(0,datum+level*rise-terrain)*taper(u,v);
}
function commonsSteps(g){
  const point=(u,v,h)=>{
    const [x,z]=spot(u,v);
    const base=g.ground(x,z);
    return [x,base+.113+(datum+h-base)*taper(u,v),z];
  };
  const strip=(u,w,a,b,y,Y,tint,finish='stone')=>
    g.quad([point(u,a,y),point(u,b,y),point(w,b,Y),point(w,a,Y)],tint,finish);
  for(let i=0;i<26;i++){
    const v=north-4+i,V=v+1;
    for(let j=0;j<steps;j++){
      const u=toe+j*run,y=(j+1)*rise;
      strip(u,u,v,V,y-rise,y,'#938b7f','concrete');
      strip(u,u+.055,v,V,y,y,'#e4dfcf');
      strip(u+.055,u+run,v,V,y,y,(i+j)%3?'#c4beb2':'#bcb8ae','concrete');
      if(i%2===0)strip(u+.06,u+run,v,v+.014,y+.003,y+.003,'#787169');
    }
    const y=rise*steps;
    for(const [a,b] of [[toe+steps*run,-195],[-195,-192],[-192,-189.5],[-189.5,-187]]){
      strip(a,b,v,V,y,y,'#b7b2aa','plaza');
    }
  }
}
// Arrival and look-at direction on a clear public path, independent of footprint order.
export const arrivals=new Map([
  ['Brock Hall',-277.9739,-113.8224,332],
  ['Music Building',-619.318,23.1636,332],
  ['Frederic Lasserre Building',-590.9423,.4877,332],
  ['Nitobe Memorial Garden',-817.5928,96.08336,241],
  ['Henry Angus Building',-397.56,255.56,242],
  ['Beaty Biodiversity Centre',-235.6087,434.467,152],
  ['AERL (Aquatic Ecosystems Research Laboratory)',...spot(-402,267),332],
  ['Fred Kaiser Building',-170.26335,589.31448,62],
  ['Hector J. MacLeod Building',-121.05027,662.70033,62],
  ['Engineering Student Centre',-85.31852,605.08078,332],
  ['AMS Student Nest',-69.17,175.5,322],
  ['Museum of Anthropology',-816.4,-190.44,291.8],
  ['Chan Centre for the Performing Arts',-562.98,-215.3,57.1],
  ['Forest Sciences Centre',-85.465,770.448,84.12],
  ['Allard Hall',-371.03,-256.88,327],
  ['Asian Centre',-737.894,50.876,245.98],
  ['UBC Life Building',-120.987,23.929,295.14],
].map(([name,x,z,heading])=>{
  const r=heading*Math.PI/180;
  return [name,{pos:[x,z],center:[x+22*Math.sin(r),z-22*Math.cos(r)]}];
}));
arrivals.set('Leon and Thea Koerner University Centre',{pos:gardenPoint(-37.16,32.4),center:gardenPoint(-51,21)});
for(const [name,arrival] of marineArrivals)arrivals.set(name,arrival);
arrivals.set('C.K. Choi Building for the Institute of Asian Research',choiDoor);
export const commonsPlaces=[
  ...stops,
  ...marinePlaces,
  {name:'Leon and Thea Koerner University Centre',pos:gardenPoint(-37.16,32.4),center:gardenPoint(-51,21)},
  choiGarden,
  polePlace,
  {name:'Tower Beach',pos:[-969,-437],center:[-968,-468]},
  {name:'UBC Rose Garden',pos:gardenPoint(0,5.1),center:gardenPoint(0,-14.5)},
  {name:'UBC Flag Pole',pos:gardenPoint(-2,60),center:gardenPoint(...mast)},
  {name:'Rose Garden Parkade',pos:gardenPoint(10,-49),center:gardenPoint(0,-35)},
  {name:'Sopron Gate',pos:[-37.487,838.977],center:[-39.634,835.604]},
  {name:'Engineering Cairn',pos:[-195.30,586.05],center:[-199.056817,578.98439]},
  {name:'Great Trek Cairn',pos:[-415.532,190.35],center:[-409.19825,185.52218]},
  {name:'Millennial Time Machine',pos:[-488.041,-2.927],center:[-476.175,-13.675]},
  {name:'Monkey and the Bearded Man',pos:[-385.743,9.483],center:[-374,3.22]},
  {name:'University Commons',pos:spot(-236,53),center:spot(-197,14)},
  {name:'The Knoll',pos:spot(-205,13),center:spot(-238,1)},
  {name:'The Shadow',pos:spot(-234,45),center:spot(-236,-20)}
];
// Smooth, compact hill inside campus landscape polygon 2729. Zero height and
// gradient at its perimeter let a bicycle cross any edge without a step.
export function knollRise(x,z){
  if(x< -212||x> -138||z<72||z>140)return 0;
  const u=x*c-z*s,v=x*s+z*c;
  if(u< -224||u> -186||v< -10||v>31)return 0;
  let inside=false,nearest=Infinity;
  for(let i=0;i<data.lawn.length;i++){
    const [a,b]=data.lawn[i],[d,e]=data.lawn[(i+1)%data.lawn.length];
    if((b>v)!==(e>v)&&u<a+(d-a)*(v-b)/(e-b))inside=!inside;
    const h=d-a,j=e-b,t=Math.min(1,Math.max(0,((u-a)*h+(v-b)*j)/(h*h+j*j)));
    nearest=Math.min(nearest,(u-a-h*t)**2+(v-b-j*t)**2);
  }
  if(!inside)return 0;
  const f=Math.min(1,Math.sqrt(nearest)/13.2);
  return 3.36*f*f*(3-2*f)*Math.exp(-(((u+201)/19)**2+((v-10)/26)**2)*.47);
}
const benches=[[-264,30,6.1],[-264,40.3,7.4],[-263.5,-22,6.1],[-263.5,-32,6.1],
 [-224.4,60.4,5.9],[-229.5,60.7,2.9]];
const lamps=[[-255.3,-32],[-255.3,-2],[-255.3,29],[-254.5,59],[-217,47.5],[-215,-19.5]];
export function plazaObstacles(){
  const rings=[];
  function add(u,v,w,d){rings.push([spot(u-w,v-d),spot(u+w,v-d),spot(u+w,v+d),spot(u-w,v+d)]);}
  for(const [u,v,l] of benches)add(u,v,v>60?l/2:.48,v>60?.48:l/2);
  for(const [u,v] of lamps)add(u,v,.16,.16);
  return rings;
}
export function square(g){
  commonsSteps(g);
  const Y=(u,v)=>g.ground(...spot(u,v));
  const P=(u,v,y)=>{const [x,z]=spot(u,v);return [x,g.ground(x,z)+y,z]};
  const B=(u,v,y,w,h,d,col,k='concrete')=>g.box(P(u,v,y),[w,h,d],col,k,yaw);
  const bar=(a,b,w,h,col,k)=>g.beam(P(...a),P(...b),w,h,col,k);
  for(const [key,col,mat,h] of [['pavers','#cac3b6','plaza',.113],['court','#afa994','court',.115],
    ['turf','#78924e','turf',.127],['edge','#bfb9a9','stone',.14]]){
    const t=data[key];
    for(let i=0;i<t.length;i+=3)g.tri(t.slice(i,i+3).map(([x,z])=>[x,g.ground(x,z)+h,z]),col,mat);
  }
  // Curved concrete kerb and seating tiers cut into the foot of the knoll.
  const p=data.lawn;
  for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length];
    if(a[0]>-188||b[0]>-188)continue;
    bar([...a,.18],[...b,.18],.295,.142,'#b7b3a9','concrete');
    if(a[0]<-209&&a[1]>1)bar([...a,.233],[...b,.233],.332,.045,'#d4d1c4','stone');
  }
  for(let i=0;i<4;i++){
    const span=8.12-i*.86;
    const left=-194.13-.34*i;
    const start=29.85-i*1.22;
    for(let j=0;j<14;j++){
      const rim=t=>[left+span*t,start-4.58*t+.32*t*t];
      const a=rim(j/14),b=rim((j+1)/14);
      const P0=(p,h)=>{const [x,z]=spot(...p);return [x,Y(-192,31)+i*.35+h,z]};
      g.beam(P0(a,.195),P0(b,.195),1.08,.61,'#b9b5aa','concrete');
      g.beam(P0(a,.51),P0(b,.51),1.13,.07,'#d1ccbd','stone');
      g.beam(P0([a[0]+.245,a[1]+.474],.399),P0([b[0]+.245,b[1]+.474],.399),.052,.042,'#fff1ba','light');
    }
  }
  // Linear seating at the grove, genuine slatted tops above recessed plinths.
  for(const [u,v,l] of benches){
    const along=v>60;
    const q=(f,r,h)=>[u+(along?f:r),v+(along?r:f),h];
    const run=(r,h,w,d,color,k)=>bar(q(-l*.5,r,h),q(l*.5,r,h),w,d,color,k);
    run(0,.21,.72,.37,'#85807b','stone');
    run(0,.431,1.01,.117,'#bbb7ae','concrete');
    for(let j=-5;j<=5;j++)run(j*.081,.541,.073,.073,j%3?'#996440':'#af7953','wood');
    for(const side of [-1,1])run(side*.425,.356,.034,.04,'#ffe6ab','light');
  }
  for(const [u,v] of lamps){
    B(u,v,.265,.37,.47,.37,'#626466','steel');
    B(u,v,6.04,.137,11.94,.137,'#414846','steel');
    for(let j=0;j<4;j++)for(const f of [-1,1]){
      const h=11.64-j*.735;
      B(u+f*.182,v,h,.31,.058,.061,'#52514b','steel');
      B(u+f*.355,v,h+.023,.215,.189,.333,'#393e3c','steel');
      B(u+f*.355,v,h-.076,.192,.038,.298,'#fff0d7','light');
    }
  }
  // Dark drainage channels have a continuous brass lip and cross joints.
  for(const u of [-249.7,-229.7])for(let j=0;j<23;j++){
    const v=-44+j*4.5;
    bar([u,v,.119],[u,v+4.49,.119],.113,.021,'#4e514a','steel');
    bar([u+.083,v,.125],[u+.083,v+4.49,.125],.027,.022,'#bdbcb3','metal');
  }
  for(const u of [-259,-253])for(const v of [-11.3,14.4]){
    const dir=v<0?1:-1;
    B(u,v,1.71,.089,3.43,.089,'#394141','steel');
    B(u,v+dir*.53,3.216,.084,.086,1.12,'#414744','steel');
    B(u,v+dir*1.10,3.40,1.52,.92,.06,'#e1dbce','matte');
    B(u,v+dir*1.06,3.29,.61,.4,.055,'#a44d33','metal');
    for(let j=0;j<18;j++){
      const hoop=a=>[u+.224*Math.cos(a),v+dir*1.347+.224*Math.sin(a),3.061];
      bar(hoop(j*.349066),hoop((j+1)*.349066),.029,.03,'#ae4a2e','metal');
    }
  }
}
