import {plants as flora,markPlant,plantAt,shrubAt,named} from './plants29.js'
// Marine Drive, 2205 Lower Mall. Survey outlines and grade from world.json.
// Floor counts: Testing waste management interventions in Student Housing
// in Marine Drive Residence, UBC (study site, table 1). Roof profiles,
// windows and timber details estimated from B+H and UBC Properties Trust
// project photographs. All meshes generated here with existing materials.
import {triangulate} from './exchange-field.js';
const angle=28*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
function point(x,z){return [-622.4+c*x+s*z,652.6-s*x+c*z];}
function local([x,z]){return [c*(x+622.4)-s*(z-652.6),s*(x+622.4)+c*(z-652.6)];}
const blocks={
  VBL10319:{id:1,floors:18,tower:[64,-32.55,20.1,25.8],door:[67.5,-11.8,90]},
  VBL10317:{id:2,floors:5,door:[8.6,-36.43,0]},
  VBL10088:{id:3,door:[-2,0,90]},
  VBL10217:{id:4,floors:18,tower:[73.9,35.35,21.3,23.9],door:[56.35,34.2,-90]},
  VBL10089:{id:5,floors:17,tower:[77.6,101.05,19.8,23.2],door:[65.35,102.5,-90]},
  VBL10218:{id:6,floors:7,door:[10.4,48.35,180]}
};
export const marineArrivals=Object.values(blocks).map(({id,door:[x,z,a]})=>{
  const name='Marine Drive Residence - '+id+({1:' Simon Lee',3:' Commonsblock'}[id]||'');
  if(id===1)return [name,{pos:point(83.4,-11.86),center:point(67.5,-11.74)}];
  const d=id===3?16:10,r=a*Math.PI/180;
  return [name,{pos:point(x+Math.sin(r)*d,z+Math.cos(r)*d),center:point(x,z)}];
});
const zinc='#505457',coal='#323637',cedar='#bd7843',stone='#b5a997',sand='#d3c9b3';
const shades=['#7793a2','#788a93','#93a7ab','#637c8a','#839ca7','#678597'];
const seats=[[4,-2.8,3.8,.58],[11.7,-2.8,3.2,.58],[16.4,-2.8,4.5,.58],
  [22.1,-2.8,4.6,.58],[30.2,-2.8,3.7,.58],[74.2,-2.3,4.1,.55]];
export const marinePlaces=[
  {name:'Student Housing Main Office',pos:point(64,68),center:point(53,65.8)},
  {name:'The Point',pos:point(41,18.3),center:point(58,17.5)},
  {name:'Simon Lee Pond',pos:point(81.3,-4.1),center:point(72.8,-8.7)}
];
const posts=[];
for(const u of [-16.02,16.92]){
  for(let v=u>0?1.7:-2.95;v>-59;v-=5.2)posts.push([u,v]);
}
const racks=[6,6.87,7.74,8.61,9.48];
function rect(x,z,w,d){
  return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]].map(p=>point(...p));
}
// The site map includes the canopy in the footprint. Leave a walkable
// recess between its two piers and the double doors.
function commonsObstacles(){
  return [rect(-31.95,-6.75,53.9,13.5),rect(-40.5,-15.1,36.9,3.2),
    rect(-32.7,4.35,54.9,8.7),rect(-23.4,11.45,36.4,5.7),
    rect(-2.6,-8.1,5.2,10.8),rect(-3.55,0,3.1,5.4),
    rect(-3.45,-2.14,13.4,1.02),rect(3.25,2.65,.32,.32),
    ...posts.map(([u,v])=>rect(v,-u*.954,.46,.44)),
    ...racks.map(z=>rect(-3.25,z,1.02,.08)),...seats.map(p=>rect(...p))];
}
function frame(g,x,z,degrees=0){
  const a=degrees*Math.PI/180,A=angle+a,C=Math.cos(a),S=Math.sin(a);
  const xy=(u,v)=>point(x+C*u+S*v,z-S*u+C*v);
  function p(u,y,v){const [X,Z]=xy(u,v);return [X,y,Z];}
  const box=(u,y,v,w,h,d,col,kind='metal')=>g.box(p(u,y,v),[w,h,d],col,kind,A);
  const pane=(l,r,b,t,v,col,kind='metal')=>g.quad([p(l,b,v),p(r,b,v),p(r,t,v),p(l,t,v)],col,kind);
  const beam=(from,to,w,h,col,kind='wood')=>g.beam(p(...from),p(...to),w,h,col,kind);
  const sign=(text,u,y,v,w,h,fg,bg)=>g.sign(text,p(u,y,v),w,h,A,fg,bg);
  return {p,box,pane,beam,sign,grade:(u,v)=>g.ground(...xy(u,v))};
}

// The commons has three separate roof planes. Each fascia, soffit and
// purlin is tied to the same pair of eave heights as its roof.
function commons(g){
  const {box,p,beam,sign,grade}=frame(g,0,0,90);
  const y=83.02;
  function roof(l,r,hl,hr,back,front,step){
    const at=u=>y+hl+(hr-hl)*(u-l)/(r-l);
    const q=(u,v,h)=>p(u,at(u)+h,v);
    for(const [h,col,mat] of [[.25,'#737774','metal'],[-.06,'#ce9159','wood']]){
      g.quad([q(l,back,h),q(l,front,h),q(r,front,h),q(r,back,h)],col,mat);
    }
    for(const v of [front,back]){
      beam([l,at(l)+.1,v],[r,at(r)+.1,v],.21,.45,coal,'metal');
      beam([l,at(l)+.31,v],[r,at(r)+.31,v],.26,.055,'#99a19e','metal');
      beam([l,at(l)-.32,v-.53],[r,at(r)-.32,v-.53],.36,.46,cedar);
    }
    for(const u of [l,r])box(u,at(u)+.07,(back+front)/2,.23,.42,front-back+.1,zinc);
    const count=Math.ceil((front-back)/step);
    for(let i=0;i<=count;i++){
      const v=back+.4+i*(front-back-.8)/count;
      beam([l,at(l)-.24,v],[r,at(r)-.24,v],.24,.36,'#ac683c');
    }
    for(let u=l+.13;u<r;u+=.19)box(u,at(u)-.09,front-2.85,.048,.075,5.55,'#85512c','wood');
    return at;
  }
  const left=roof(-16.9,-2.55,3.86,6.33,-60.9,-2.25,4.8);
  const right=roof(2.55,17.9,6.28,3.62,-60.3,2.45,4.8);
  const crown=roof(-3.68,3.66,9.53,8.12,-59.9,4.8,4.75);
  function curtain(f,l,r,v,top,n){
    const pt=(u,h)=>f.p(u,h,v);
    for(let i=0;i<=n;i++){
      const a=l+(r-l)*i/n,h=top(a)-.19;
      f.box(a,(h+y-.79)/2,v,.088,h-y+.79,.14,coal);
      if(i===n)break;
      const b=l+(r-l)*(i+1)/n;
      g.quad([pt(a,y-.7),pt(b,y-.7),pt(b,top(b)-.18),pt(a,h)],'#8fa9ae','poolglass');
    }
    for(const h of [.15,.95,2.95])f.box((l+r)/2,y+h,v,r-l,.075,.15,coal);
    f.beam([l,top(l)-.21,v],[r,top(r)-.21,v],.17,.13,coal,'metal');
  }
  const front=frame(g,0,0,90);
  curtain(front,-14.3,-2.61,-5.19,left,6);
  curtain(front,2.63,13.5,0,right,6);
  curtain(front,-2.66,2.21,-2,crown,4);
  for(const [u,lo,hi,h] of [[-2.62,-5.2,-2,6.1],[13.5,-22,0,4.38],[16.7,-59,-22,3.81]]){
    box(u,y+h/2-.4,(lo+hi)/2,.21,h+.8,hi-lo,stone,'stone');
  }
  box(15.07,y+1.68,-22.1,3.26,5.1,.3,stone,'stone');
  box(-11.43,y+1.79,-41.6,5.8,5.05,.3,stone,'stone');
  curtain(frame(g,0,0),-41.6,-5.2,14.26,()=>y+4.28,19);
  curtain(frame(g,0,0),-60.1,-41.6,8.61,()=>y+5.31,9);
  box(0,y+2.46,-59.2,17.5,6.72,.44,stone,'stone');
  box(12.67,y+2,-58.9,8.12,5.85,.41,stone,'stone');
  for(const side of [-1,1]){
    const u=side*2.71,top=crown(u)-.23;
    box(u,(top+y+5.58)/2,-30.6,.12,top-y-5.58,57,'#56767d','warmglass');
    for(let v=-58.8;v<-1.9;v+=2.35)box(u,(top+y+5.5)/2,v,.2,top-y-5.5,.1,coal);
    box(u,y+6.32,-30.6,.25,.23,57,cedar,'wood');
  }
  // Granite spine, projecting glulam portal, slanted end posts and door rails.
  box(2.14,y+3.78,-3.45,1.02,9.05,13.4,stone,'stone');
  for(let j=0;j<23;j++)box(2.14,y+.04+j*.35,3.256,1.02,.015,.02,'#867e70','matte');
  box(-2.65,y+4.36,3.25,.32,9.22,.34,cedar,'wood');
  for(const u of [-2.65,2.12]){
    box(u,crown(u)-.44,0,.36,.57,8.18,cedar,'wood');
    for(const v of [-1.7,3.25])box(u,y+4.87,v,.4,.49,.39,cedar,'wood');
  }
  box(-.25,y+4.87,3.24,5.05,.49,.34,cedar,'wood');
  for(const u of [-1.85,1.1])for(const v of [3.04,.1])box(u,crown(u)-.18,v,.18,.08,.18,'#ffdb99','light');
  for(const [u,v] of posts){
    const at=u>0?right:left,start=u*.954;
    beam([start,grade(start,v)-.14,v],[u,at(u)-.31,v],.34,.38,cedar);
    box(start,grade(start,v)+.075,v,.44,.26,.46,zinc);
  }
  for(const u of [-1.23,0,1.23])box(u,y+1.19,-1.87,.102,2.58,.15,coal);
  for(const u of [-.6,.6]){
    box(u,y+1.2,-1.91,1.12,2.36,.041,'#6e858c','skyglass');
    box(u*.28,y+1.14,-1.73,.04,.61,.047,'#e3e1d6');
    box(u,y+.12,-1.81,1.16,.21,.07,zinc);
  }
  sign('Marine Drive',0,y+2.72,-1.84,2.85,.49,'#fff','#243a4e');
  // Shallow lounge scenes behind the glass, visible from the terrace.
  box(.9,y-.19,-23.37,30.4,.24,36.26,'#a2927e','wood');
  box(6.2,y-.15,-2.75,14.6,.18,5.5,'#9d8e7e','wood');
  box(0,y+2.46,-13.6,27.3,5.32,.24,'#be8b60','wood');
  for(const v of [-8,-14,-21,-28,-35,-40,-48,-55]){
    box(-4.9,y+2.1,v,.27,4.48,.24,cedar,'wood');
    box(-9,y+3.35,v,7.98,.12,.15,'#ffe0a2','light');
    box(-9.4,y+.41,v,3.55,.14,.87,'#ab563c','matte');
    box(-9.4,y+.65,v-.38,3.55,.56,.17,'#a54332','matte');
    box(-9.4,y+.19,v,3.19,.41,.73,coal);
  }
  for(const u of [-11.6,-8,-4,4,7,10.5]){
    box(u,y+1.71,-12.94,3.23,2.97,.08,'#af723a','light');
    box(u,y+.85,-7,2.34,.13,1.02,cedar,'wood');
    for(const k of [-.89,.89])box(u+k,y+.39,-7,.09,.84,.83,zinc);
    box(u,y+3.75,-6.5,2.28,.085,.18,'#ffe1a0','light');
  }
  for(const z of racks){
    const h=grade(-z,-3.25);
    for(const v of [-3.72,-2.78])beam([-z,h-.05,v],[-z,h+.75,v],.054,.054,zinc,'metal');
    beam([-z,h+.75,-3.72],[-z,h+.75,-2.78],.054,.054,zinc,'metal');
  }
  // The double-height rear fin and glazing close the clerestory at the west end.
  box(0,y+6.92,-59.14,5.49,2.35,.23,'#667981','warmglass');
  box(2.4,y+4.09,-57.5,.68,9.5,6.9,stone,'stone');
  for(const u of [-12,-6,6,12])box(u,y+3.61,-10.3,2.2,.13,.13,'#ffd99f','light');
  courtyard(g);
  planting(g);
}

function courtyard(g){
  const {box,grade}=frame(g,0,0);
  const path=(x,z,w,d,colour,offset=.105)=>triangulate(g,rect(x,z,w,d),colour,'pavers',offset);
  path(9.8,.53,23.5,6.92,'#aaa6a2');
  path(-21.5,16.41,39.8,4.3,'#b1aaa1');
  path(-3.3,14.9,3.9,6.8,'#b1aaa1');
  path(9.95,33.8,3.7,12.2,'#b8b3a8');
  path(36.78,.53,30.4,6.92,'#aaa6a2',.11);
  path(53,19.8,3.7,32,'#bcb5a8');
  path(52.5,34.13,8.1,3.39,'#bcb5a8',.12);
  for(const [x,z,w,d] of seats){
    const y=grade(x,z)+.04;
    const back=z< -2.5?-1:1;
    box(x,y+.94,z+back*.26,w*.69,.28,.095,'#a39483','wood');
    for(const a of [-.26,.26])box(x+a*w,y+.71,z+back*.26,.12,.57,.09,zinc);
    for(const u of [-1,1])box(x+u*w*.37,y+.23,z,.18,.53,d-.04,coal);
    for(let i=-2;i<=2;i++)box(x,y+.53,z+i*.113,w,.09,.104,'#ae9e88','wood');
  }
  for(const [x,z] of [[4.3,4.6],[4.3,-5.5],[14,4.6],[14,-5.5],[30,4.6],[41,4.6],[50,4.6],[13,26],[25,26],[37,26],[48,26]]){
    const y=grade(x,z);
    box(x,y+.35,z,.135,.84,.135,coal);
    box(x,y+.76,z,.148,.17,.148,'#ffde9f','light');
    box(x,y+.86,z,.166,.047,.166,zinc);
  }
  for(let i=0;i<7;i++)for(let j=0;j<3;j++)path(-38.9+1.18*i,19.1+j*.93,.87,.71,'#c4bdb0');
}

// Survey rings run clockwise in the ground plane. Generate each elevation
// along its actual edge, including the setbacks between pairs of rooms.
function windowBay(f,x,y,w,h,key,wide=false,deep=false){
  const {pane,box}=f,v=deep?.52:.108,l=x-w/2,r=x+w/2,top=y+h;
  const col=shades[key%shades.length],mat=key%7<2?'warmglass':'glass';
  pane(l-.08,r+.08,y-.075,top+.08,v-.025,coal);
  pane(l,r,y,top,v,col,mat);
  pane(l,r,y+.39*h,y+.39*h+.061,v+.019,zinc);
  if(wide||w>1.9){
    const count=wide?Math.max(2,Math.round(w/1.29)):2;
    for(let i=1;i<count;i++){
      const a=l+w*i/count;
      pane(a-.031,a+.031,y,top,v+.026,zinc);
    }
  }
  if(!deep&&!wide)box(x,y-.07,.107,w+.18,.083,.24,'#c6c1af');
  if(deep){
    box(x,y-.077,.31,w+.31,.18,.76,coal);
    for(const u of [l-.04,r+.04])box(u,y+h/2,.27,.1,h,.52,zinc);
    box(x,top+.03,.27,w+.09,.12,.54,zinc);
  }
}
function slab(g,ring,height){
  // Intersect pairs of edges in each vertical strip of a concave footprint.
  const xs=[...new Set(ring.map(p=>p[0]))].sort((a,b)=>a-b);
  for(let j=1;j<xs.length;j++){
    const l=xs[j-1],r=xs[j],mid=(l+r)/2,cuts=[];
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length];
      if((x<mid)===(X<mid))continue;
      cuts.push(u=>z+(u-x)*(Z-z)/(X-x));
    }
    cuts.sort((a,b)=>a(mid)-b(mid));
    for(let i=0;i<cuts.length;i+=2){
      const a=cuts[i],b=cuts[i+1];
      g.quad([[l,height,a(l)],[l,height,b(l)],[r,height,b(r)],[r,height,a(r)]],'#92918a','matte');
    }
  }
}
// Paired wings face one another across the passage. Lower Mall runs
// obliquely, so the south wing sits farther east along the same axis.
// Use one bay schedule for both sides, including the return at the stair.
function pairedWing(id,recess){
  const points=[
    [50.3,-27.7],[50.3,-18.05],[52.6,-18.05],[52.6,-14.5],
    [50.3,-14.5],[50.3,-4.6],[52.7,-4.6],[52.7,-2.4],
    ...(recess?[[61.7,-2.4],[61.7,-6.8]]:[[65.7,-2.4],[65.7,-6.8]]),
    [67.5,-6.8],[67.5,-16.8],[65.7,-16.8],[65.7,-18.7],
    [64.6,-18.7],[64.6,-27.7]
  ];
  return id===1?points:points.map(([x,z])=>[x+7.75,2.2-z]).reverse();
}
const southWing=[[72,39.7],[72,60.3],[74.4,60.3],[74.4,64.9],[87.4,64.9],
  [87.4,62.9],[89.8,62.9],[89.8,53.4],[87.5,53.4],[87.5,49.7],[90,49.7],[90,39.7]];
function wing(b,id){
  const ring=b[3][0];
  if(id===1||id===4)return pairedWing(id,false).map(p=>point(...p));
  if(id===5)return [...ring.slice(0,12),point(79.3,93.5),point(93.4,93.5),...ring.slice(31)];
  if(id===6)return [point(44.4,54.4),...ring.slice(2,61),point(19.8,69.7),
    point(19.8,71.1),point(29.5,71.1),point(29.5,68.9),point(33.5,68.9),
    point(33.5,71.1),point(44.4,71.1)];
  return ring;
}

const stairs={
  1:[63.7,-2.4,0],2:[40,-50.5,180],4:[71.45,4.6,180],
  5:[80.1,71,180],6:[-55.3,42.1,180]
};
// End bays seen from the path between Housing and the south wing of MD4.
const officeStair=[51.95,56.52,90],southStair=[76.5,64.9,0];
const marineDriveStair=[-41.6,-42.72,-90];
function stairRecess(ring,id){
  const p=ring.map(local);
  if(id===1||id===4)return pairedWing(id,true);
  if(id===2){
    // Glazing is inset in the end wall, with a brick return to the south.
    p[0]=[35.94,-50.5];
    p[1]=[35.94,-52.9];
    const [x,z]=marineDriveStair;
    return [...p.slice(0,9),[12.25,-50.3],[12.25,-53.47],[4.95,-53.47],
      ...p.slice(10,25),[x,z-2.1],[x+4.4,z-2.1],[x+4.4,z+2.1],[x,z+2.1],[x,-37.5],
      ...p.slice(26,51),[42.1,-46.1],[38,-46.1],[38,-50.5]];
  }
  if(id===5)return [p[0],p[1],[82.1,71],[82.1,75.4],[77.6,75.4],...p.slice(5)];
  return [[47.55,54.4],...p.slice(1,36),[-53.3,42.1],[-53.3,46.5],[-57.3,46.5],
    ...p.slice(37),[51.95,71.1],[51.95,58.62],[47.55,58.62]];
}

// A strip of opening windows, louvres and a door beside the stair.
// The broad blank brick panel beyond it is visible from the street.
// Thresholds follow local paving, including the rise at the western end of MD6.
function exitDoor(f,m,offset=0){
  const y=f.grade(m,.61)+.092;
  const box=(u,h,v,w,t,d,color,material)=>f.box(m+u,y+h,offset+v,w,t,d,color,material);
  box(0,1.07,.347,1.12,2.29,.151,'#c5c9c4');
  box(0,1.08,.44,1.004,2.19,.058,'#333f45');
  f.pane(m-.413,m+.413,y+.21,y+2.078,offset+.477,'#40555c','darkglass');
  box(0,.113,.485,.91,.164,.035,'#909b9d');
  box(.351,1.06,.549,.036,.44,.053,'#e3e3db');
  for(const h of [.88,1.24])box(.351,h,.508,.042,.035,.09,aluminium);
  box(-.315,2.046,.509,.21,.06,.041,aluminium);
  box(0,2.51,.35,.285,.285,.122,'#525b5f');
  box(0,2.51,.432,.214,.214,.058,'#fff4d2','light');
  box(0,3.44,.321,.771,.523,.111,'#3e4849');
  for(let k=0;k<7;k++)box(0,3.23+k*.07,.39,.745,.026,.083,'#989e99');
  box(0,-.067,.524,1.26,.135,.52,'#bcb9ac','concrete');
  for(let j=0;j<3;j++){
    const a=.72+j*.66,b=a+.65;
    // Follow the crossfall of the path outside each door.
    f.beam([m,f.grade(m,a)+.017,a],[m,f.grade(m,b)+.017,b],1.39,.104,'#b8b5ab','concrete');
  }
}
function stairReturn(g,x,z,a,sign,y,step,levels=5){

  const f=frame(g,x,z,a),H=levels*step;
  const grey='#b5b8b3',u=sign*4.13;
  f.box(sign*3.44,y+H/2-.68,.065,2.75,H+1.38,.39,grey);
  f.box(sign*2.17,y+H/2-.43,.264,.173,H+1.11,.61,'#939c9d');
  for(let k=0;k<levels;k++){
    const b=y+step*k;
    f.box(u,b+step/2,.3,1.16,step-.18,.16,coal);
    f.pane(u-.51,u+.51,b+.19,b+step-.21,.39,k?'#667985':'#38474d','darkglass');
    f.box(u,b+1.06,.402,1.12,.069,.065,zinc);
    f.box(u,b+.08,.36,1.23,.11,.34,grey);
  }
  exitDoor(f,sign*2.88);
}
function stairTower(g,id,y,step,location=stairs[id],levels=5){
  const [x,z,a]=location,f=frame(g,x,z,a),top=y+levels*step,steel='#343b42';
  const enclosed=location===marineDriveStair;
  if(enclosed){
    stairReturn(g,x,z,a,-1,y,step);
    f.box(2.16,(y+top)/2,.19,.29,top-y+.23,.48,'#9da4a2');
    f.box(0,y-.15,.47,4.8,.34,.62,'#aaa9a1','concrete');
  }else if(id===2){
    const slot=frame(g,36.96,-50.5,180);
    curtain(slot,1.96,y+step,step,4,3);
    slot.box(0,y+step/2-.28,.062,1.98,step+.56,.4,'#acb2b1');
    for(const u of [-.974,.974])slot.box(u,y+step*2.5,.21,.182,step*5,.57,'#a3a7a4');
    exitDoor(slot,0,.08);
  }else if(id===6&&location===stairs[6]){
    const end=frame(g,-57.3,47.97,-90);
    end.box(0,y+step*2.5,.08,2.81,step*5,.36,'#a6acaa');
    exitDoor(end,0);
    for(let j=2;j<5;j++)windowBay(frame(g,-57.60,47.97,-90),0,y+j*step+.19,1.6,step-.44,j);
  }else{
    const side=id===4?1:-1;
    stairReturn(g,x,z,a,side,y,step,levels);
  }
  // Recessed solid back and projecting light precast jambs.
  f.box(0,(y+top)/2-.25,-4.34,4.24,top-y+.6,.17,'#666969');
  f.box(0,top+.12,-2,5.19,.24,5.97,'#c5c4bc');
  f.box(0,y-.48,-1.99,4.25,1,4.93,'#818076','concrete');
  for(const side of [-1,1]){
    f.box(2.13*side,(y+top)/2,-4.04,.39,top-y+.18,1.1,'#a4a7a6');
    if(enclosed)continue;
    const X=2.065*side;
    g.quad([f.p(X,y,-4),f.p(X,y,.36),f.p(X,top,.36),f.p(X,top,-4)],'#48606c','poolglass');
    for(const v of [-3.48,-2.2,-.92,.36])f.box(X,(y+top)/2,v,.121,top-y,.088,steel);
  }
  f.pane(-2.06,2.06,y,top,.365,'#475d69','poolglass');
  for(const u of [-1.13,0,1.13])f.box(u,(y+top)/2,.37,.077,top-y,.124,steel);
  // Turn the flights parallel to the west window inside the brick walls.
  const run=enclosed?frame(g,x+2.03,z+1.995,0):f;
  for(let i=0;i<levels*2;i++){
    const h=y+i*step/2,side=i%2?-1:1,v=side>0?-.32:-3.67;
    f.box(0,h,.36,4.25,.095,.15,steel);
    if(!enclosed)for(const sign of [-1,1])f.box(2.07*sign,h,-1.79,.15,.095,4.28,steel);
    if(i===levels*2-1)break; // Last transom sits above the top landing.
    run.box(0,h-.08,v,3.86,.16,1.19,'#a4a6a4','concrete');
    run.box(0,h-.19,v,.44,.048,.36,'#ffecbb','light');
    run.box(0,h+.84,v+.49*side,3.78,.056,.055,zinc);
    for(const u of [-1.83,-.93,0,.93,1.83])run.box(u,h+.42,v+.49*side,.043,.84,.043,zinc);
    if(i===levels*2-2)continue;
    const flight=t=>-2+side*1.11*(1-2*t);
    for(let j=0;j<9;j++){
      run.box(.93*side,h+(j+1)*step/18-.065,flight((j+.5)/9),1.67,.14,.264,'#b6b8b2','concrete');
    }
    for(const u of [.14,1.72]){
      const ramp=offset=>[side*u,h+offset,flight(0)];
      const end=offset=>[side*u,h+step/2+offset,flight(1)];
      run.beam(ramp(-.06),end(-.06),.12,.19,'#636a6a','steel');
      run.beam(ramp(.89),end(.89),.055,.055,steel,'steel');
      for(const t of [0,.5,1])run.box(u*side,h+.45+step*t/2,flight(t),.047,.91,.047,steel);
    }
  }
}

// Spandrel panels cover the slab edges. The small opening lights sit
// below a transom within each storey, never across the floor joint.
function curtain(f,w,y,step,count,offset=0){
  const n=Math.max(2,Math.round(w/1.36)),l=-w/2,r=w/2;
  f.box(0,y+count*step/2,.077,w,count*step,.176,'#363a40');
  for(let i=0;i<count;i++){
    const bottom=y+i*step+.29,top=y+(i+1)*step-.22;
    f.pane(l+.08,r-.08,bottom,top,.18,shades[(i+offset)%6],i===0?'darkglass':'glass');
    f.pane(l,r,bottom+.77,bottom+.85,.226,zinc);
    f.pane(l,r,bottom-.44,bottom-.08,.19,'#45464c');
  }
  for(let i=0;i<=n;i++)f.box(l+w*i/n,y+step*count/2,.22,i%3?.075:.133,step*count,.124,coal);
}

function housing(g,b){
  const spec=blocks[b[6]],{tower,id,door:[dx,dz,da]}=spec;
  const y=({1:82.72,4:82.27,6:83.07})[id]??g.ground(...point(dx,dz))+.08;
  const levels=id===5?6:tower?5:spec.floors;
  const height=id===5?18.86:tower?15.72:b[1]-.31,step=height/levels,top=y+height;
  const outline=stairRecess(wing(b,id),id);
  if(id===2)stairTower(g,id,y,step,marineDriveStair);
  stairTower(g,id,y,step,stairs[id],id===6?5:levels);
  if(id===4)stairTower(g,id,y,step,southStair);
  if(id===6)stairTower(g,id,y,step,officeStair,levels);
  const brick=({1:'#bc8c63',2:'#c19265',4:'#c68c5a',5:'#bd916c',6:'#c58f67'})[id];
  drawWing(outline);
  if(id===4)drawWing([[72,39.7],[72,49.96],[74.4,49.96],[74.4,50.51],[71.65,50.51],
    [71.65,60.26],[74.4,60.26],[74.4,60.51],[78.60,60.51],[78.60,64.9],...southWing.slice(4)]);

  function drawWing(outline){
    const ring=outline.map(p=>point(...p));
    // The lawn elevation steps down to the west. Clip the roof at each
    // party wall instead of stretching the seven-storey return across B6.
    if(id===6){
      for(const [l,r,n] of [[-60,-27,5],[-27,19,6],[19,56,7]]){
        const clip=(arr,x,sign)=>arr.flatMap(([u,v],i)=>{
          const [U,V]=arr[(i+1)%arr.length],out=[];
          if(sign*(u-x)>=0)out.push([u,v]);
          if((u<x)!==(U<x))out.push([x,v+(V-v)*(x-u)/(U-u)]);
          return out;
        });
        const pts=clip(clip(ring.map(local),l,1),r,-1);
        slab(g,pts.map(([x,z])=>point(x,z)),y+step*n);
      }
      const block=frame(g,0,0);
      for(const [x,z,n] of [[-27,51,5],[19,60,6]])block.box(x,y+step*(n+.5),z,.23,step+.09,19,brick,'brick');
    }else slab(g,ring,top);
    for(let i=0;i<ring.length;i++){
      const [x,z]=local(ring[i]),[X,Z]=local(ring[(i+1)%ring.length]);
      const w=Math.hypot(X-x,Z-z),f=frame(g,(x+X)/2,(z+Z)/2,Math.atan2(z-Z,X-x)*180/Math.PI);
      const midX=(x+X)/2,midZ=(z+Z)/2;
      const storeys=id===6?(midX< -27?5:midX<19?6:7):levels;
      const roof=y+step*storeys,glassRows=(id===6&&midX> -27||id===5&&midX>90)?2:1;
      const h=roof-step*glassRows,nearDoor=Math.hypot(dx-(x+X)/2,dz-(z+Z)/2)<w/2+.4&&
        Math.abs((dx-x)*(Z-z)-(dz-z)*(X-x))/w<.42;
      // Keep the corner glazing clear on both sides of each new stair.
      const officeEnd=id===6&&midX>47.54&&midZ>=54.39;
      const southEnd=id===4&&midZ>60.49&&midX<87.39&&midX>74.39;
      if(officeEnd||southEnd){
        f.pane(-w/2,w/2,y-2,roof+.09,0,brick,'brick');
        f.box(0,roof+.11,.04,w+.11,.117,.29,'#929899');
        if(officeEnd&&midX>51.9&&w>10){
          f.box(-.49,y+step*3.5,.18,6.1,step*7+.42,.54,brick,'brick');
          for(let k=1;k<storeys;k++)f.pane(-3.51,2.55,y+k*step,y+k*step+.034,.46,'#9a785a');
        }
        if(southEnd&&midZ>64.8){
          for(let k=1;k<storeys;k++)f.pane(-w/2,w/2,y+k*step,y+k*step+.035,.016,'#976e4b');
        }
        continue;
      }
      if(id===6&&midX< -57&&midZ<55.7){
        f.pane(-w/2,w/2,y-2,roof,0,brick,'brick');
        f.box(0,roof,.1,w+.12,.18,.69,stone);
        continue;
      }
      const westEnd=id===2&&midX< -37.1&&midZ> -51.1;
      if(westEnd){
        f.pane(-w/2,w/2,y-2,roof+.18,0,brick,'brick');
        f.box(0,roof+.19,.03,w+.11,.105,.31,'#9b9e97');
        if(midX< -41.5){
          for(let k=1;k<storeys;k++)f.pane(-w/2,w/2,y+step*k,y+step*k+.035,.012,'#906848');
          if(midZ> -41)for(let k=0;k<storeys;k++)
            windowBay(f,-.79,y+step*k+.57,1.03,step-.94,5+k);
        }
        continue;
      }
      f.pane(-w/2,w/2,y-2,h,0,brick,'brick');
      f.pane(-w/2,w/2,h,roof,0,'#787b7b');
      f.box(0,roof,.24,w+.42,.166,1.63,'#adaea9');
      f.pane(-w/2,w/2,h-.095,h+.11,.018,'#beb5a2');
      f.pane(-w/2,w/2,y-1.91,y+.23,.019,'#777570','concrete');
      if((id===1||id===4)&&Math.abs(midZ-stairs[id][1])<.1&&Math.abs(X-x)>7){
        for(let k=1;k<5;k++)f.pane(-w/2,w/2,y+k*step,y+k*step+.034,.025,'#92694f');
        continue;
      }
      // The two short returns are the internal walls of the stair core.
      const [sx,sz,sa]=stairs[id],dir=sa===0?1:-1;
      if(Math.abs(midX-sx)<2.51&&(midZ-sz)*dir>=-4.41&&Math.abs(midZ-sz)<4.5)continue;
      if(id===2&&Math.abs(midX-36.96)<.12&&Math.abs(midZ+50.5)<.1)continue;
      if(id===2&&Math.abs(midX-dx)<.01&&Math.abs(midZ+53.47)<.01){
        const rear=frame(g,dx,midZ,180);
        const ground=rear.grade(0,0)+.08,canopy=y+step-.26;
        curtain(rear,w-.26,y+step,step,storeys-1,2);
        curtain(rear,w-.26,ground,y+step-ground,1,1);
        for(const side of [-1,1]){
          rear.box(side*(w/2-.07),(ground+roof)/2,.13,.28,roof-ground+.35,.67,'#b6b8b4');
          rear.box(side*3.06,(ground+canopy)/2,1.86,.17,canopy-ground+.31,.17,zinc);
          rear.box(side*3.06,ground+.12,1.86,.33,.45,.33,stone,'concrete');
          rear.box(side*1.59,canopy-.17,1.24,.68,.046,.22,'#ffebbc','light');
        }
        rear.box(0,canopy,1.03,w+.54,.22,2.89,'#c6c6c0');
        rear.box(0,canopy-.03,2.5,w+.55,.12,.087,aluminium);
        entry(rear,ground,4.89,'Marine Drive  ·  2');
        for(let k=0;k<12;k++){
          const at=(u,v)=>rear.p(u,rear.grade(u,v)+.07,v),v=k*.63;
          g.quad([at(-1.69,v),at(-1.69,v+.626),at(1.69,v+.626),at(1.69,v)],'#b6b5ab','concrete');
        }
        continue;
      }
      if(id===2&&nearDoor){
        curtain(f,w-.23,y,step,storeys,2);
        f.box(0,y+step,.98,w+.68,.22,2.85,'#c1c2bd');
        for(const side of [-1,1]){
          f.box(side*(w/2+.14),y+height/2,.08,.46,height+.44,1.14,side<0?'#abaea9':brick,side<0?'metal':'brick');
          f.box(side*4.81,y+step/2,1.93,.196,step,.196,zinc);
        }
        continue;
      }
      // Narrow return glazing and brick pier on the two sides of the court.
      if((id===1||id===4)&&Math.abs(w-2.2)<.01&&Math.abs(X-x)<.02&&Math.abs(midZ)<6){
        curtain(f,w-.28,y,step,5);
        f.box((id===1?1:-1)*(w/2-.095),y+height/2-.18,.17,.29,height+.88,.68,brick,'brick');
        continue;
      }
      if(w>3.1&&w<4.8){
        if(Math.min(Math.abs(X-x),Math.abs(Z-z))<.28&&
          ((id===1||id===4||id===5)?Math.abs(Z-z)>3:Math.abs(X-x)>3)){
          curtain(f,w-.14,y,step,storeys,i);
        }
        continue;
      }
      if(w<3.05)continue;
      if(id===6&&midX>1&&midX<19&&midZ>67&&w>6&&Math.abs(z-Z)<.3){
        curtain(f,w-.16,y,step,storeys,3);
        for(const side of [-1,1])f.box(side*(w/2-.04),y+step*storeys/2,.21,.29,step*storeys+.32,.61,ivory);
        if(midX>12)f.box(2.17,y+step*3.5,.45,2.18,step*7+.12,1.04,brick,'brick');
        continue;
      }
      if(id===6&&midX>1&&midX<1.4&&midZ>63&&w>5){
        f.box(0,y+step*3,.09,w,step*6,.28,ivory);
        continue;
      }
      // The narrower brick bay beside the end stair still has a two-storey
      // centre oriel flanked by two individual windows.
      const endBay=id===2&&midX>27&&midZ< -52&&w>8||id===5&&midX>93&&w>6;
      const bays=endBay?3:Math.max(1,Math.round(w/3.32)),pitch=w/bays;
      const lobby=nearDoor||id===6&&midX>19&&midZ<56&&Math.abs(X-x)>6;
      const arcade=(id===1&&midX<51||id===4&&midX>75&&midX<76)&&w>8&&Math.abs(Z-z)>8;
      const custom=arcade||id===1&&midX>65&&midZ> -19||id===4&&midX<62&&midZ<30.1||id===6&&midX>52.7;
      if(arcade&&id===1)colonnade(f,y,step,w,brick,Math.abs(midZ)<16);
      const atticStart=storeys-glassRows;
      for(let j=0;j<bays;j++){
        const u=-w/2+(j+.5)*pitch;
        for(let k=0;k<storeys;k++){
          const key=i*31+k*17+j*5+id,attic=k>=atticStart;
          if(k===0&&custom)continue;
          if(attic){
            if(j===0&&k===atticStart)curtain(f,w-.17,h,step,glassRows,i);
            continue;
          }
          const middle=j===1&&bays===3;
          const bay=middle&&(k===atticStart-1||k===atticStart-2);
          if(bay&&k===atticStart-2){
            const base=y+k*step;
            f.box(u,base+step,.206,pitch*.91,2*step-.08,.43,'#47494e');
            for(const row of [0,1]){
              const low=base+row*step+.255;
              windowBay(f,u,low,pitch*.84,step-.54,key+row,true,true);
              for(const side of [-1,1]){
                const a=u+side*pitch*.311;
                f.beam([a,low,.79],[a,low+step-.6,.56],.58,.042,'#798e94','glass');
                f.box(a,low-.017,.666,.59,.067,.28,coal);
              }
            }
            f.box(u,base+step,.55,pitch*.91,.397,.14,'#44444a');
            f.box(u,base+2*step,.33,pitch*.99,.11,.82,'#bbbcb4');
          }
          if(bay)continue;
          const full=k===0&&lobby||w>11&&nearDoor||middle;
          if(nearDoor&&k===0&&Math.abs(u)<3.1)continue;
          if(middle){
            f.box(u,y+step*k+step/2,.042,pitch*.86,step,.099,'#44454a');
            f.pane(u-pitch*.43,u+pitch*.43,y+step*k-.18,y+step*k+.22,.146,'#404148');
          }
          const low=full?.25:.76,high=full?.25:.58;
          windowBay(f,u,y+step*k+low,pitch*(full?(middle?.81:.93):.53),step-low-high,key,full);
        }
      }
      if(w>7){
        f.box(0,h+.015,.17,w+.12,.14,.58,coal);
        if(lobby)f.box(0,y+step-.06,.74,w,.17,1.75,zinc);
      }
    }
  }
  if(id===1||id===4)passageFront(g,id,y,step,brick);
  if(id===1)lee(g);
  if(id===4)restaurant(g);
  if(id===6){laneOffice(g);housingOffice(g);laneGround(g);officeDetails(g);}
  if(id===1)serviceBay(g);
  if(id===4)stairGarden(g);
  if(id===5)laneLobby(g);
  if(!tower){
    const f=frame(g,dx,dz,da),threshold=id===4?81.54:y;
    entry(f,threshold,4.89,'Marine Drive  ·  '+id,id===4?'#965040':cedar);
    if(id!==2){
      const width=id===6?16.73:6.2;
      f.box(0,threshold+3.04,.91,width,.21,2.38,id===6?'#dbd7ca':zinc);
      for(const u of [-2.04,0,2.04])f.box(u,threshold+2.91,1.41,1.03,.063,.115,'#ffe1ae','light');
    }
  }
  if(tower)highRise(g,spec,y,b[1]);
  else{
    const t=frame(g,id===6?32:dx,dz+(id===6?12:-7));
    t.box(0,top+.9,0,8.5,1.85,5.1,'#848780');
    t.box(0,top+1.89,0,8.97,.19,5.57,zinc);
  }
}

// The towers stand on a recessed two-storey facade. The exposed piers
// support the first slab at the corners, outside the lower glazing.
function pier(g,f,u,v,y,top,r){
  const p=(i,h)=>f.p(u+r*Math.sin(i*Math.PI/6),h,v+r*Math.cos(i*Math.PI/6));
  for(let i=0;i<12;i++)g.quad([p(i,y),p(i+1,y),p(i+1,top),p(i,top)],'#b1b2ab','concrete');
}
function colonnade(f,y,step,w,brick,nearPassage){
  const n=4,spacing=(w-.55)/(n-1);
  f.box(0,y+step/2,.08,w,step,.19,coal);
  for(let i=0;i<n;i++){
    const x=(i-1.5)*spacing;
    f.box(x,y+step/2-.21,.68,.51,step+.44,1.38,brick,'brick');
    if(i===3)break;
    const u=x+spacing/2;
    f.pane(u-1.34,u+1.34,y+.05,y+step-.14,.19,'#50636a','darkglass');
    f.box(u,y+1.52,.22,.073,3,.086,coal);
    f.box(u,y+2.38,.22,2.73,.088,.085,coal);
  }
  if(nearPassage){
    f.box(0,y+1.18,.27,1.91,2.38,.105,cedar,'wood');
    for(const side of [-1,1])for(let j=0;j<3;j++){
      f.pane(.46*side-.385,.46*side+.385,y+.15+j*.73,y+.8+j*.73,.34,'#668089','darkglass');
    }
  }
  f.box(0,y+step-.04,.78,w,.16,1.64,'#807e75');
  f.box(0,y+2.59,1.54,w+.06,.12,1.19,coal);
  for(const u of [-3.15,0,3.15])f.box(u,y+2.5,1.69,.43,.036,.217,'#ffe6b5','light');
}

const lobbyPlan={
  1:{west:[48.6,-31.5],east:1.84},
  4:{west:[56.35,34.2],east:-.24},
  5:{west:[65.35,102.5],east:5.23}
};
const ivory='#d2d3cd',aluminium='#b8bfbc';
// Pale aluminium window surrounds have depth, a lower awning sash,
// and occasional tilted-out vents. Leave the opaque wall between units.
function sash(f,u,b,w,h,v,key,open=false){
  const l=u-w/2,r=u+w/2,k=b+h*.312;
  f.box(u,b+h/2,v,w+.125,h+.13,.124,'#858c89');
  f.pane(l,r,b,b+h,v+.07,shades[key%6],key%5?'glass':'warmglass');
  for(const q of [l,r])f.box(q,b+h/2,v+.114,.072,h+.095,.094,aluminium);
  for(const q of [b,k,b+h])f.box(u,q,v+.128,w+.056,.066,.104,ivory);
  f.box(u,b-.081,v+.14,w+.19,.084,.278,aluminium);
  if(open){
    f.beam([u,b+.05,v+.35],[u,k-.04,v+.18],w-.07,.036,'#556973','darkglass');
    f.box(u,b+.04,v+.35,w,.064,.06,ivory);
    for(const a of [l,r])f.beam([a,b+.02,v+.35],[a,k,v+.18],.042,.053,ivory,'metal');
  }
}

function streetDoor(f,u,y,h,id){
  // Transom lettering and timber double doors sit back under the slab.
  f.box(u,y+h/2-.19,.16,3.66,h+.5,.29,'#4d5556');
  f.pane(u-1.75,u+1.75,y+.06,y+h-.07,.32,'#4a6065','darkglass');
  for(const dx of [-1.76,-1.08,0,1.08,1.76])f.box(u+dx,y+h/2,.37,.079,h,.123,aluminium);
  for(const dy of [2.53,3.96,h-.1])f.box(u,y+dy,.365,3.54,.092,.099,aluminium);
  for(const side of [-1,1]){
    const x=u+.527*side;
    f.box(x,y+1.24,.391,1.034,2.46,.12,'#aa6941','wood');
    for(let j=0;j<3;j++)f.pane(x-.411,x+.411,y+.173+j*.76,y+.829+j*.76,.462,'#596a71','darkglass');
    f.box(u+side*.154,y+1.14,.51,.049,.51,.083,'#c7c6b9');
  }
  f.sign('Building '+id,u,y+3.39,.448,1.56,.36,'#f4f4ed','#344246');
  f.sign('2205 Lower Mall',u,y+3.02,.45,2.13,.318,'#f4f4ed','#344246');
  f.box(u-1.37,y+1.14,.46,.149,.241,.08,'#1d282c');
  f.box(u-1.37,y+1.21,.505,.075,.023,.015,'#a0dbc1','light');
  f.box(u,y-.148,1.35,3.63,.32,2.33,'#99998e','concrete');
}
function streetBase(g,spec,y,start){
  const {id,tower:[x,z,w,d]}=spec,h=start-y,door=lobbyPlan[id].east;
  const f=frame(g,x+d/2-1,z,90);
  const left=door-1.88,right=door+1.88;
  streetDoor(f,door,y,h,id);
  for(const side of [-1,1]){
    const edge=side<0?left:right;
    const outer=side*(w/2-1),len=Math.abs(outer-edge);
    const middle=(outer+edge)/2;
    f.box(middle,y+h/2-.58,.34,len,h+1.15,.78,ivory);
    const n=Math.max(1,Math.floor(len/1.96)),pitch=len/n;
    for(let k=0;k<n;k++){
      const u=edge+side*pitch*(k+.5);
      for(let row=0;row<2;row++){
        const service=k===0&&side<0&&row===0;
        const floor=y+h*row/2;
        if(service){
          f.box(u,floor+1.2,.787,1.16,2.45,.13,aluminium);
          f.pane(u-.47,u+.47,floor+.135,floor+2.26,.865,'#5a6667','darkglass');
          f.box(u+.38,floor+1.01,.9,.057,.26,.062,coal);
        }else sash(f,u,floor+(row?.37:.27),Math.min(1.56,pitch-.53),Math.min(h/2-.69,row?2.03:2.31),.786,3*k+row+id,row&&k===2);
      }
    }
    f.box(middle,y+h/2,.76,len,.048,.085,'#929994');
    f.box(edge,y+h/2-.54,1.14,.218,h+1.05,2.46,'#a5aaa6','concrete');
    f.box(edge,y+2.35,2.389,.245,.232,.068,'#ffebc8','light');
  }
  // The broad soffit returns down both cheeks. Keep the timber seat
  // against the wall at Building 1 clear of the door swing.
  f.box(0,start-.193,1.26,w+.8,.265,2.83,ivory);
  for(let i=0;i<9;i++)f.box(door,start-.338,.51+i*.232,3.67,.023,.025,'#82877f');
  if(id===1){
    for(const dy of [.45,.79])f.box(right-.36,y+dy,1.37,.48,.101,1.73,'#8c6753','wood');
    for(const v of [.77,1.97])f.box(right-.36,y+.23,v,.38,.52,.11,zinc);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,b=a+Math.PI/6;
      f.beam([right-.13,y+2.63+.24*Math.cos(a),1.28+.24*Math.sin(a)],
        [right-.13,y+2.63+.24*Math.cos(b),1.28+.24*Math.sin(b)],.05,.05,coal,'metal');
    }
  }
}

// At Oberlander Lane the centre of the end wall runs to grade.
// Only the glass corners are set back behind the two circular piers.
function endWall(f,id,y,h,length,bladeSide){
  const half=(length-9.6)/2;
  f.box(0,y+h/2-.54,.63,half*2,h+1.1,1.69,'#d1d2cc','matte');
  f.box(bladeSide*half*.252,y+h/2-.51,1.489,half*.88,h+1.04,.091,'#a4a8a5');
  f.box(bladeSide*(half-1.03),y+h/2-.6,1.22,2.06,h+1.2,2.53,'#d7ac84','matte');
  for(let row=0;row<2;row++){
    const b=y+row*h/2;
    for(const [u,w] of [[bladeSide*half*.412,1.26],[0,1.38],[-bladeSide*half*.514-.84,1.47],[-bladeSide*half*.514+.84,1.47]]){
      sash(f,u,b+(row?.49:.26),w,row?2.15:2.33,1.586,id+row+(u>0?1:3),row&&u>2);
    }
    f.box(0,b+.062,1.565,half*2,.054,.072,'#858c87');
    for(const side of [-1,1]){
      const span=length/2-1-half;
      for(let j=0;j<2;j++)sash(f,side*(half+span*(j+.5)/2),b+.21,span/2-.18,h/2-.44,.095,id+j+row);
    }
  }
}

function towerBase(g,spec,y,start){
  const {tower:[x,z,w,d],id}=spec;
  const core=frame(g,x,z),h=start-y;
  core.box(0,y+h/2-.96,0,d-2,h+1.93,w-2,'#a8aca8','concrete');
  core.box(0,start-.13,0,d+1.24,.28,w+1.23,'#979e99','concrete');
  for(const i of [-1,1])for(const j of [-1,1])pier(g,core,i*(d/2-.29),j*(w/2-.29),y-2,start,.235);
  streetBase(g,spec,g.ground(...point(x+d/2,z-lobbyPlan[id].east))+.035,start);
  for(const side of [-1,1]){
    const f=frame(g,x,z+side*(w/2-1),side===1?0:180);
    endWall(f,id,y,h,d,side*(id===1?1:-1));
  }
  if(id===5){
    // Continue the residential wall to the first floor over the shallow canopy.
    const west=frame(g,x-d/2,z,-90),split=y+3.02;
    const half=(w-8.25)/2;
    west.box(0,(split+start)/2,-.21,2*half,start-split,1.67,ivory);
    laneTower(west,half,split,start,start-split,1);
    for(const side of [-1,1]){
      const u=side*(w/2+half-.98)/2;
      for(const j of [0,1])for(const k of [-1,1])
        sash(west,u+k*.74,y+.39+j*h/2,1.32,h/2-.66,-.88,j+3+k);
    }
    return;
  }
  const west=frame(g,x-d/2+1,z,-90);
  for(let j=0;j<2;j++){
    const base=y+h*j/2,n=Math.round((w-2)/2.1);
    for(let k=0;k<n;k++){
      const u=(w-2)*((k+.5)/n-.5);
      sash(west,u,base+.34,(w-2)/n-.32,h/2-.57,.11,k+4*j);
    }
  }
  const [dx,dz]=lobbyPlan[id].west;
  const f=frame(g,dx,dz,-90),back=x-d/2+1-dx+.24;
  const ground=f.grade(0,0)+.034,lobbyHeight=start-ground;
  f.box(0,ground+lobbyHeight/2-.42,-back/2,7.68,lobbyHeight+.83,back,'#555958');
  curtain(f,7.64,ground,lobbyHeight/2,2,2);
  for(const side of [-1,1]){
    f.box(side*3.86,ground+lobbyHeight/2,-back/2,.14,lobbyHeight,back,'#627c83','darkglass');
    f.box(side*3.86,ground+lobbyHeight/2,-.16,.26,lobbyHeight,.49,'#acaea8');
    pier(g,f,side*3.33,1.34,ground-.96,ground+3.27,.173);
  }
  f.box(0,ground+3.24,.87,8.5,.21,2.53,'#c7c9c3');
  f.box(0,start-.03,-back/2,8.15,.18,back+.99,'#babbb3');
  entry(f,ground,4.38,id===1?'Simon K.Y. Lee House':'Marine Drive  ·  '+id);
}

// The street side has a lighter field toward the lane, with a full
// height window stack between ochre panels directly above the doors.
function streetStack(f,id,half,start,top,count,pitch,base){
  const axis=lobbyPlan[id].east;
  const center=Math.max(-half+2.13,Math.min(half-1.96,axis));
  const H=top-start;
  f.box(0,start+H/2,.625,2*half,H,.14,'#e0dfd6','matte');
  const width=3.18,l=center-width/2,r=center+width/2;
  for(const sign of [-1,1]){
    const edge=sign<0?l:r;
    const span=half-sign*edge;
    const band=Math.min(1.44,span);
    f.box(edge+sign*band/2,start+H/2,.728,band,H,.33,base,'matte');
    const gap=span-band;
    if(gap<1.32)continue;
    const n=Math.max(1,Math.round(gap/1.93));
    for(let k=0;k<count;k++)for(let j=0;j<n;j++){
      const u=edge+sign*(band+gap*(j+.5)/n);
      const low=start+k*pitch;
      const opening=Math.min(1.5,gap/n-.27);
      if(opening>.72)sash(f,u,low+.51,opening,pitch-.81,.781,id+k+j,(k+j)%4===1);
    }
  }
  for(let k=0;k<count;k++){
    const low=start+k*pitch;
    f.pane(l,r,low,low+pitch-.07,.752,shades[(k+id)%6],k%5?'glass':'warmglass');
    for(const u of [l,center-.29,center+.29,r])f.pane(u-.053,u+.053,low,low+pitch,.787,aluminium);
    f.pane(center-.231,center+.231,low,low+pitch,.809,'#a7afaf');
    for(const dy of [.03,.88,pitch-.24])f.pane(l,r,low+dy,low+dy+.111,.815,ivory);
    f.pane(-half,half,low,low+.035,.903,'#aca99f');
  }
}

function highRise(g,spec,y,height){
  const {id,tower:[x,z,width,depth],floors}=spec;
  const lower=2;
  const core=frame(g,x,z),top=y+height,start=y+6.18;
  towerBase(g,spec,y,start);
  const pitch=(top-start)/(floors-lower);
  core.box(0,(top+start)/2-.19,0,depth,top-start+.42,width,'#d5cbb6','concrete');
  core.box(0,top+.02,0,depth+.6,.22,width+.6,zinc);
  core.box(0,top+.94,0,9.32,1.91,6.55,'#898984');
  core.box(0,top+1.96,0,9.64,.2,6.87,zinc);
  for(const a of [-90,90,0,180]){
    const long=a%180===0,w=long?depth:width,d=(long?width:depth)/2;
    const f=frame(g,x+d*Math.sin(a*Math.PI/180),z+d*Math.cos(a*Math.PI/180),a);
    const central=long?w-9.6:w-8.25,half=central/2;
    const base=long?'#e6e6df':id===1?'#d5a575':id===4?'#d79a5c':'#dbb792';
    f.box(0,(top+start)/2,.26,central,top-start+.2,.63,base,'matte');
    f.box(0,top+.34,.78,central+1.73,.192,4.21,'#d1cec2');
    f.box(0,top+.44,2.86,central+1.75,.086,.13,'#909188');

    // Silver-grey frames wrap the tower corners to the first exposed slab.
    const bladeSide=(id===1?1:-1)*(a===180?-1:1);
    // One ochre fin on the broad face, faded cream on its returns.
    if(id===5&&a===-90)laneTower(f,half,start,top,pitch,floors-lower);
    if(a===90)streetStack(f,id,half,start,top,floors-lower,pitch,base);
    if(long){
      const at=bladeSide*(half-1.03);
      f.box(at,(top+start)/2+.18,.72,2.06,top-start+.61,1.56,'#d9af87','matte');
      f.box(bladeSide*half*.252,(top+start)/2,.589,half*.88,top-start,.04,'#b3b7b4');
      for(let j=1;j<floors-lower;j++)f.pane(at-1.03,at+1.03,start+j*pitch,start+j*pitch+.027,1.51,'#ae876e');
    }
    const span=(w-central)/2;
    for(const side of [-1,1]){
      const u=side*(half+span/2);
      f.box(side*(half-.087),(top+start)/2,.55,.195,top-start+.62,.82,base,'matte');
      f.box(u+side*.49,top-.23,.52,span+1.24,.16,2.38,'#b1b3ab');
      for(let i=0;i<floors-lower;i++){
        const b=start+i*pitch,seed=id*37+i*17+a+250+(side+1)*3;
        // The glazing wraps the turn. The projecting light-coloured slabs
        // continue around the corner and meet the side elevation.
        const l=side<0?-w/2-.55:half,r=side>0?w/2+.55:-half;
        const mullion='#d6d9d4',t=b+pitch-.12;
        f.pane(l,r,b+.07,t,.55,shades[seed%6],seed%5===2?'warmglass':'glass');
        for(let j=0;j<=3;j++){
          const q=l+(r-l)*j/3;
          f.pane(q-.064,q+.064,b+.08,t,.592,mullion);
        }
        f.pane(l,r,b+.81,b+.915,.595,mullion);
        f.pane(l,r,b+pitch-.23,b+pitch-.12,.59,'#858c8b');
        f.pane(l,r,b+.12,b+.27,.58,'#78878b');
        f.box(u+side*.58,b,.58,span+1.35,.21,1.49,'#ceccc0');
        f.pane(l,r,b+.1,b+.158,.61,zinc);
        if(a===90||id===5&&a===-90)continue;
        const narrow=long&&side===bladeSide;
        const panelWidth=long?(narrow?1.29:3.28):side<0?2.83:3.58;
        const m=side*half*(narrow?.412:.514),low=b+(!long&&side>0?.1:narrow?.81:.52);
        const left=m-panelWidth/2,right=m+panelWidth/2;
        f.pane(left-.09,right+.09,low-.09,t+.063,.59,'#c2c4be');
        f.pane(left,right,low,t,.626,shades[(seed+2)%6],seed%4===1?'warmglass':'glass');
        for(const q of narrow?[left,right]:[left,m,right])f.pane(q-.047,q+.047,low,t,.652,'#d8d8d1');
        for(const h of [b+.91,b+1.27])f.pane(left,right,h,h+.092,.658,'#d0d1cd');
        if(side>0&&!long){
          f.pane(m-.43,m+.43,low,t,.66,'#a3a9a6');
          f.pane(m-.32,m+.32,low+.13,t-.13,.667,'#c0c6c7');
        }
        if(long){
          f.pane(side<0?-half:0,side<0?0:half,b,b+.038,.603,'#b5b7b3');
        }
        if(long&&side>0){
          f.pane(-.88,.88,b+.78,b+pitch-.39,.626,'#83939c','glass');
          f.pane(-.9,.9,b+1.16,b+1.29,.66,mullion);
        }
      }
    }
  }
}
export const marineSites=Object.fromEntries(Object.keys(blocks).map(key=>[
  key,key==='VBL10088'?[commons,commonsObstacles,false]:[housing,b=>obstacles(blocks[key],b),false]
]));

// Local elevations in metres. The pond is level even where the DEM falls
// away. The same strip boundaries drive stepping-stone meshes and collision.
const crossing=[-11.4,-11.72,-12.07,-12.3,-12.1,-11.9,-11.57,-11.32];
const ledges=Array.from({length:8},(_,i)=>[70.2+i*.96,crossing[i]]);
const cafeSeats=[9,12.7,16.1,21.7,25.2,28.2];
function obstacles({id,tower},b){
  const [sx,sz,sa]=stairs[id];
  const extra=[rect(sx,sz+(sa===0?-1:1)*1.96,4.28,4.89)];
  if(id===2||id===6)extra.push(stairRecess(wing(b,id),id).map(p=>point(...p)));
  if(id===6){
    extra.push(rect(49.95,56.52,4.89,4.3));
    for(const [l,r,z] of offices){
      const back=l>41?61.6:68;
      extra.push(rect((l+r)/2,(z+back)/2,r-l,z-back));
    }
  }
  if(id===4)extra.push(rect(76.5,62.87,4.29,4.94),rect(71.82,55.4,.36,9.74));
  for(const [n,x,z,w,d] of fixtures)if(n===id)extra.push(rect(x,z,w,d));
  if(tower){
    const [x,z,w,d]=tower,{west:[dx,dz],east}=lobbyPlan[id];
    const back=x-d/2+1-dx;
    extra.push(wing(b,id),rect(x,z,d-2,w-2),rect(dx+back/2,dz,back,7.86));
    const xf=x+d/2-1;
    for(const i of [-1,1]){
      if(id!==5)extra.push(rect(dx-1.34,dz+3.33*i,.35,.35));
      for(const j of [-1,1])extra.push(rect(x+i*(d/2-.29),z+j*(w/2-.29),.47,.47));
      const edge=east+i*1.88,outer=i*(w/2-1);
      extra.push(rect(xf+.39,z-(edge+outer)/2,.78,Math.abs(edge-outer)),
        rect(xf+1.14,z-edge,2.46,.218),rect(x,z+i*(w/2-.26),d-9.6,1.52),
        rect(x+(id===1?1:-1)*((d-9.6)/2-1.03),z+i*(w/2+.38),2.06,2.18));
    }
    extra.push(rect(xf+.21,z-east,.43,3.7));
    if(id===1)extra.push(rect(xf+1.37,z-east-1.52,1.73,.48));
    if(id===4)extra.push(southWing.map(p=>point(...p)));
    if(id===1||id===4){
      const [px,pz]=passageAxis(id);
      for(const u of passagePiers)extra.push(rect(px+1.04,pz-u,.48,.49));
      if(id===1)for(const [center,width] of [[-9.55,9.9],[-22.875,9.65]])for(let k=0;k<4;k++)
        extra.push(rect(49.62,center+(k-1.5)*(width-.55)/3,1.38,.51));
    }
  }
  if(id===2){
    extra.push(rect(marineDriveStair[0]+1.96,marineDriveStair[1],4.89,4.28),
      rect(8.6,-52,7.3,3.44),rect(8.6,-53.68,4.89,.39));
    for(const side of [-1,1])extra.push(rect(8.6+side*3.06,-55.33,.33,.33));
  }
  if(id===1){
    const rings=[...extra,rect(74.2,-2.3,4.1,.59),rect(79,-5.5,.44,.44),rect(79,-11.4,.46,.46)];
    for(const [x,z] of ledges){
      rings.push(rect(x,(-15.77+z-.86)/2,.96,z-.86+15.77),rect(x,(z+.86-4.31)/2,.96,-4.31-z-.86));
    }
    return rings;
  }
  if(id===2)for(const x of [3.79,13.41])extra.push(rect(x,-34.5,.21,.21));
  if(id===4)return extra.concat(cafeSeats.map(z=>rect(55.37,z,1.96,1.93)));
  if(id===5)extra.push(rect(64.35,104.33,.91,1.56),rect(66.15,102.86,1.97,11.55),rect(64.28,106.14,1.88,2.12),rect(60.7,95.02,1.72,5.34),
    rect(58.51,95.45,.17,1.66),rect(57.35,90.1,.82,.82),rect(57.35,91.48,.82,.82));
  if(id===6)return [...extra,...parkedBays.map(([x,z])=>rect(x,z,1.86,4.57)),
    rect(47.45,83.78,10.92,.24),rect(54.51,78.66,.24,7.12),rect(16.84,71.05,8.76,2.8),
    rect(14.88,73.53,.26,.26),rect(18.8,73.53,.26,.26),rect(37.49,90.24,.12,.12),
    rect(-.53,65.8,2.42,.08),rect(32.53,86.73,.34,.32),rect(55.6,63.73,.43,.43),rect(55.6,67.86,.43,.43),rect(12.04,40,.09,15.8)];
  return extra;
}
const entrySteps=[32.85,34.65,36.46,38.27,40.1,42,43.98,45.82];
export function marineHeight(x,z,y){
  if(x< -615||x> -515||z<590||z>708)return y;
  const u=c*(x+622.4)-s*(z-652.6),v=s*(x+622.4)+c*(z-652.6);
  if(u>=68.8&&u<79.4&&v> -13.4&&v< -10.28){
    return Math.max(y,82.93-Math.max(0,69.7-u,u-77.88)*.36);
  }
  if(u>=51.6&&u<=58.25&&v>6.85&&v<30.12){
    return Math.max(y,82.38-.16*Math.max(0,Math.ceil((54-u)/.4)));
  }
  if(u>=7.98&&u<=12.05&&v>32.8&&v<48.5){
    return Math.max(y,82.23+.11*entrySteps.filter(t=>v>=t).length);
  }
  return y;
}

// The exposed rocks in the pool.
function mound(g,f,x,y,z,w,h,d,col,kind,n=7){
  const row=(v,r,turn)=>Array.from({length:n},(_,j)=>{
    const a=j*Math.PI*2/n+turn,k=r*(1+.09*Math.sin(j*32+x*1.7+z));
    return f.p(x+w*k*Math.cos(a),y+v*h,z+d*k*Math.sin(a));
  });
  const a=row(-.7,.8,.15),b=row(.26,1,0),t=row(.79,.69,.13),peak=f.p(x,y+h,z);
  for(let j=0;j<n;j++){
    const k=(j+1)%n;
    g.quad([a[j],b[j],b[k],a[k]],col,kind);
    g.quad([b[j],t[j],t[k],b[k]],col,kind);
    g.tri([t[j],peak,t[k]],col,kind);
    g.tri([a[j],a[k],f.p(x,y-h,z)],col,kind);
  }
}
// Dense leaf cutouts share the garden material. Keep the centre of the
// quadrangle open, with planting confined to the photographed edges.
function spray(g,f,x,y,z,r,h,seed){
  const pt=f.p(x,y,z)
  markPlant(g,flora.box,pt)
  for(let i=0;i<11;i++){
    const a=seed+i*2.4,c=Math.cos(a),s=Math.sin(a),k=.35+.16*(i%4);
    const tip=h*(1.13-.43*k+.07*Math.sin(seed+i));
    const p=(u,v)=>f.p(x+r*(u*c+s*v*k),y+v*tip,z+r*(u*s-c*v*k));
    g.quad([p(-.56,0),p(.56,0),p(.62,1),p(-.62,1)],['#809553','#537345','#6c8744','#9aa962'][i%4],'maple');
  }
  g.cycle?.()
}
function planting(g){
  const f=frame(g,0,0);
  const beds=[
    [-24,-34,-14,-34,.53],[-10,-34,0,-34,.48],[17,-33,39,-33,.56],
    [-39,38,-29,38,.65],[-25,44,-3,44,.74],[16,46.8,30,49,.64],[32,49,43,49,.78],
    [77,-16.7,79,-13.8,.74],[79,-9.3,79,-5.2,.47],[54.6,72,54.6,79,.38],
    [66.6,111.6,69.3,112.95,.64],[69.3,112.95,76.3,113.17,.71],[76.3,113.17,82,113.17,.68],
    [84,112.6,89,111.9,.51],[90.4,109,90.4,102,.71],
    [79.1,-40.5,79.1,-37.2,.68],[78.1,-30.3,78.1,-25.1,.49],
    [96.6,40.8,96.6,59.3,1.03],[96.1,21,96.1,29.1,.95],
    [91.4,38.1,91.4,46.8,.73],[91.4,47.8,91.4,58.6,.73],
    [92,40,92,62.9,1.12],[95,74,95,91,.97],[89.3,24.2,89.3,31.3,.76],
    [77.1,10.3,78,16.8,.47],[74.8,7.3,76.3,8.7,.59],
    [45.8,-26,45.8,-13,.41],[45.8,-11.5,45.8,-7.9,.45],
    [-43.7,-50.7,-43.7,-46.78,.56],[-42.7,-50.7,-42.7,-46.68,.86],
    [68.3,113.8,77.9,113.95,.52],[82.8,113.19,87.8,112.53,.48],
    [-44,-44.2,-44,-42.3,.42],[-44,-39.1,-44,-37.9,.44],
    [51,-44,59,-44,.82],[66,-44.5,74,-44.5,.79],[39,-52,42,-52,.49]
  ];
  for(const [x,z,X,Z,h] of beds){
    const n=Math.ceil(Math.hypot(X-x,Z-z)/.32);
    for(let i=0;i<=n;i++){
      const u=x+(X-x)*i/n,v=z+(Z-z)*i/n;
      spray(g,f,u,f.grade(u,v)+.03,v,.47,h*(1+.09*Math.sin(i*5)),i*2.731);
    }
  }
  for(let i=0;i<7;i++){
    const x=29.1+i*1.12,z=-54.1,y=f.grade(x,z),h=1.54+.12*Math.cos(i);
    for(let j=0;j<4;j++)spray(g,f,x,y+.31*j,z,.62-.04*j,h-.28*j,i+j);
  }
  for(let j=0;j<entrySteps.length;j++){
    const l=entrySteps[j],r=entrySteps[j+1]??48.6,t=82.34+.11*j;
    f.box(10.02,t-.58,(l+r)/2,4.07,1.16,r-l,'#b4b0a4','concrete');
    f.box(10.02,t-.028,l,4.1,.055,.09,'#ddd9c9');
    if(j%2===0)f.box(12.04,t+.455,l,.063,.93,.065,zinc);
  }
  f.beam([12.04,83.25,32.83],[12.04,84.08,47.6],.078,.078,zinc,'steel');
  f.box(12.04,83.59,47.6,.063,.99,.063,zinc);
  for(const x of [-6,26.6])f.box(x,f.grade(x,28.7)+.09,28.7,6.3,.45,.61,'#aea79e','concrete');
}

function entry(f,y,width,title,wood=cedar){
  const {box,pane,sign}=f;
  box(0,y+1.39,.13,width,3.04,.31,coal);
  for(const side of [-1,1]){
    const u=side*.54;
    box(u,y+1.2,.33,1.078,2.37,.09,wood,'wood');
    for(let i=0;i<3;i++)pane(u-.46,u+.46,y+.19+i*.727,y+.83+i*.727,.386,'#74969a','darkglass');
    box(.14*side,y+1.19,.424,.04,.65,.062,sand);
    pane(Math.min(side*1.13,side*(width/2-.06)),Math.max(side*1.13,side*(width/2-.06)),y+.04,y+2.41,.329,'#71878c','glass');
  }
  sign(title,0,y+2.705,.339,width-.18,.417,'#f6f4e6','#28383b');
}
function blossom(g,f,x,z,seed){
  const y=f.grade(x,z),root=f.p(x,y,z),m=named.get('Prunus x yedoensis')
  plantAt(root[0],root[2],m,'Courtyard estimate','Yoshino cherry')
  // Branching sprays frame the pool without covering the central crossing.
  for(let i=0;i<6;i++){
    const a=i*2.4+seed,dx=Math.sin(a),dz=Math.cos(a),p=[x,y+2.32-.1*i,z];
    const fork=[x+dx*1.7,y+3.94+.47*Math.cos(i),z+dz*1.7];
    f.beam(p,fork,.13,.145,'#5a4237');
    for(let j=-1;j<=1;j++){
      const u=fork[0]+dx*1.23+dz*.96*j,v=fork[2]+dz*1.23-dx*.96*j,h=fork[1]+.69+.48*Math.sin(i+4*j);
      f.beam(fork,[u,h,v],.061,.067,'#715343');
      for(let k=0;k<18;k++){
        const t=2.4*k+i,r=.62+.26*Math.cos(i+3*j+k);
        const p=(a,b)=>f.p(u+r*(Math.cos(t)*a-Math.sin(t)*b),
          h-.21+.026*k+b*(.38+.31*Math.sin(k)),v+r*(Math.sin(t)*a+Math.cos(t)*b));
        markPlant(g,m,p(0,.5),'petalSpray',root,false)
        g.quad([p(-.67,0),p(.67,0),p(.79,1),p(-.79,1)],
          ['#ffb8cb','#ffe0f8','#ffdee8','#ffd8e8','#fff1ff'][k%5],'maple');g.cycle?.();
      }
    }
  }
}
// Same bay, column centres and soffit on either side of the passage.
// The restaurant and the pond retain their separate ground treatments.
const passagePiers=[-4.58,-1.53,1.53,4.58];
function passageFront(g,id,y,step,brick){
  const [x,z]=passageAxis(id),f=frame(g,x,z,90);
  const ground=f.grade(0,0)+.082,roof=y+step-.03;
  f.box(0,y+step/2-.09,.065,9.97,step+.18,.156,coal);
  for(const u of passagePiers)
    f.box(u,y+step/2-.21,1.04,.49,step+.45,.48,brick,'brick');
  for(const sign of [-1,1]){
    const u=sign*3.45;
    f.pane(u-1.51,u+1.51,y+.04,roof-.08,.174,'#65767a','darkglass');
    f.box(u,y+step/2,.21,.074,step,.09,coal);
    f.box(u,roof-.56,.21,3.04,.073,.09,coal);
    f.box(u,roof-.12,1.22,.52,.065,.25,'#ffde9a','light');
  }
  entry(f,ground,3.98,String(id),id===1?cedar:'#ac4942');
  f.box(0,roof,.81,9.98,.165,2.02,coal);
  f.box(0,roof+.066,1.84,10,.055,.105,'#918d84');
  if(id===1)f.sign('Simon K.Y. Lee House',0,roof+.08,1.92,4.6,.43,'#f5f5f2','#343635');
}
function passageAxis(id){return id===1?[67.5,-11.8]:[75.25,14];}
function lee(g){
  const f=frame(g,0,0);
  // Reflected highlights around the bubblers.
  for(let i=0;i<145;i++){
    const x=70+7.17*(.5+.5*Math.sin(i*27)),z=-15.5+10.8*(.5+.5*Math.sin(2.053*i));
    if(z> -13.25&&z< -10.15)continue;
    const r=.037+.088*(.5+.5*Math.cos(i*12));
    g.tri([f.p(x-r,82.825,z),f.p(x,82.825,z+.028),f.p(x+r,82.825,z-.013)],i%3?'#82918d':'#b4b8a8','matte');
  }
  const edge='#a39c89';
  const water=82.818;
  f.box(73.57,82.19,-10.04,7.91,1.18,11.66,'#585647','matte');
  g.quad([[69.68,-15.77],[69.68,-4.31],[77.47,-4.31],[77.47,-15.77]].map(([x,z])=>f.p(x,water,z)),'#566955','pond');
  for(const z of [-15.84,-4.24])f.box(73.58,82.46,z,8.17,.879,.22,edge,'concrete');
  for(const x of [69.66,77.49])f.box(x,82.46,-10.04,.22,.88,11.63,edge,'concrete');
  for(const [x,z] of ledges){
    f.box(x,82.854,z,.935,.175,1.86,'#aaa18b','concrete');
    f.box(x,82.848,z+.99,.77,.15,.09,edge);
  }
  f.box(78.15,82.61,-11.35,1.65,.655,2.25,stone,'concrete');
  f.box(78.99,82.56,-11.35,.64,.4,2.05,stone,'concrete');
  f.box(69.29,82.596,-11.32,.78,.588,2.82,stone,'concrete');
  mound(g,f,72.99,83.21,-7.93,.89,.94,.78,'#514c46','stone');
  mound(g,f,73.51,83.03,-7.61,.62,.46,.46,'#665d51','stone');
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+.26,x=73.1+1.98*Math.sin(a),z=-7.95+2.02*Math.cos(a);
    const h=.32+i%3*.096;
    for(let k=0;k<4;k++){
      const dx=.049*Math.sin(k*1.57),dz=.049*Math.cos(k*1.57);
      f.beam([x+dx,water,z+dz],[x+dx*.46,water+h-k*.037,z+dz*.46],.061,.066,'#dceeee','matte');
    }
    for(let j=0;j<16;j++){
      if(j%5!==0){
        const a=j*Math.PI/8;
        f.beam([x+.43*Math.cos(a),water+.013,z+.43*Math.sin(a)],[x+.43*Math.cos(a+.34),water+.013,z+.43*Math.sin(a+.34)],.013,.018,'#a5bfbe','matte');
      }
      const t=j*Math.PI/8;
      f.beam([x+.26*Math.cos(t),water+.012,z+.26*Math.sin(t)],[x+.26*Math.cos(t+.34),water+.012,z+.26*Math.sin(t+.34)],.024,.021,'#d2ddda','matte');
    }
  }
  for(const [x,z] of [[79.1,-5.5],[79,-11.4],[75.5,-17.4]])blossom(g,f,x,z,z);
  const stop=frame(g,78.93,-3.87,90);
  stop.box(0,83.69,0,.066,2.31,.066,zinc);
  stop.sign('UBC',0,84.61,.049,.57,.38,'#fff','#183656');
  stop.sign('Shuttle 8',0,84.314,.049,.57,.212,'#183656','#eeeedd');
  for(const x of [80,80.7,81.4])f.box(x,83.09,1.95,.26,.61,.26,stone,'concrete');
  bikeSpiral(g,65.85,-1.23,90,6,.537,.455);
}
function restaurant(g){
  const f=frame(g,0,0),y=82.38;
  // Two brick bays face the lawn over a continuous glazed patio.
  f.box(56.21,y-.69,18.46,4.44,1.38,23.25,'#afa897','concrete');
  for(let i=0;i<6;i++)f.box(53.8-i*.4,y-.16*(i+1)-.55,18.46,.405,1.1,23.25,'#b9b19c','concrete');
  f.box(58.17,y+1.44,18.45,.44,2.89,23.17,coal);
  for(let j=0;j<16;j++){
    const z=7.56+j*1.445;
    f.box(57.9,y+1.38,z,.055,2.67,1.35,j%3?'#85796a':'#615c51','warmglass');
    f.box(57.82,y+2.26,z,.11,.084,1.448,coal);
  }
  const front=frame(g,57.85,18.37,-90);
  entry(front,y,3.53,'The Point');
  front.sign('THE POINT',0,y+3.42,3.88,4.74,.57,'#ffefd0','#283535');
  for(let i=0;i<=16;i++){
    const z=6.96+i*1.44;
    f.box(56.21,y+3.14,z,4.47,.17,.085,'#677374');
    if(i<16)f.box(56.22,y+3.18,z+.72,4.35,.063,1.408,'#8fb0b4','poolglass');
    if(i%2===0&&i!==8){
      f.box(54.42,y+2.57,z,.027,1.12,.027,zinc);
      f.box(54.42,y+2.03,z,.37,.28,.37,'#885438','matte');
      mound(g,f,54.42,y+2.16,z,.42,.26,.39,'#697537');
      for(let k=0;k<6;k++)mound(g,f,54.42+.31*Math.cos(k),y+2.13+.119*Math.sin(k*7),z+.31*Math.sin(k),.11,.093,.11,k%2?'#e3a090':'#d6ad48','matte',4);
    }
  }
  f.box(54.07,y+3.14,18.46,.15,.19,23.35,'#afb7b5');
  for(const z of cafeSeats){
    f.box(55.37,y+.76,z,.93,.085,.81,cedar,'wood');
    f.box(55.37,y+.37,z,.13,.77,.13,zinc);
    for(const k of [-1,1]){
      f.box(55.37,y+.42,z+k*.71,.49,.079,.47,zinc);
      f.box(55.37,y+.69,z+k*.92,.49,.51,.063,'#856e4e','wood');
      for(const a of [-1,1])f.box(55.37+a*.19,y+.21,z+k*.71,.045,.42,.46,coal);
    }
    f.box(54.24,y+.54,z,.061,1.08,2.62,'#a8c0c1','poolglass');
    for(const a of [-1,1])f.box(54.24,y+.55,z+1.31*a,.064,1.13,.064,'#a3a49b');
  }
}
function housingOffice(g){
  const f=frame(g,53,65.8,90),y=83.087;
  f.box(3.3,y+1.97,.095,1.753,4.3,.27,'#78898e','darkglass');
  f.box(0,y+2.36,.18,5.02,4.9,.5,coal);
  for(let i=-2;i<=2;i++)f.pane(i-.456,i+.456,y+2.95,y+4.65,.46,'#9bb5b9','glass');
  entry(frame(g,53.29,65.8,90),y,4.55,'Student Housing Main Office');
  for(const v of [1.12,2.6]){
    for(const a of [-2.06,2.06]){
      f.box(a,y+2.51,v,.123,5.43,.134,coal);
      f.box(a,y+.15,v,.42,.49,.42,stone,'concrete');
    }
    f.box(0,y+5.21,v,4.27,.14,.136,coal);
  }
  for(const a of [-2,-1,0,1,2])f.box(a,y+3.66,1.65,.117,.151,3.51,zinc);
  f.box(0,y+3.8,1.65,4.22,.062,3.52,'#9ebcbf','poolglass');
  for(const u of [-3.7,3.41])f.box(u,y+.36,1.8,.37,.89,.37,stone,'concrete');
  f.box(4.76,y+.41,1.42,.81,.94,.81,'#45504a');
  f.box(4.76,y+1.73,1.42,.083,1.87,.083,'#635140','wood');
  for(let i=0;i<4;i++)spray(g,f,4.76,y+1.48+i*.31,1.42,.94-.107*i,1.28-.13*i,i);
}

// Oberlander Lane. The survey records the top-down outline of the
// office, including the low, stepped wings below the residence.
const offices=[[12.45,21.2,72.45,88.15],[21.2,31.2,74.8,88.67],
  [31.2,41.9,78.7,88.99],[41.9,53,82.15,89.46]];
function officeWall(f,w,b,t,corner){
  const h=t-b,mid=(b+t)*.5,edge=w/2;
  const jamb=corner?1.1:.49;
  const count=Math.round((w-2*jamb)/1.31);
  f.box(0,mid-.53,.019,w,h+1.06,.18,'#455456');
  // Three horizontal lights, thin dark caps, curtains behind the transoms.
  for(let j=0;j<count;j++){
    const pitch=(w-jamb*2)/count,u=-edge+jamb+(j+.5)*pitch;
    for(let k=0;k<3;k++){
      const heights=[b+.09,b+h*.36,b+h*.71,t-.08];
      const left=u-pitch*.5+.027,right=u+pitch*.5-.027;
      f.pane(left,right,heights[k]+.03,heights[k+1]-.022,.125,
        k===2?'#678583':j%4===1?'#839594':'#92a59e',k===2?'darkglass':'glass');
      f.box(u,heights[k],.162,pitch,.069,.10,'#3c4846');
    }
    f.box(u-pitch/2,mid,.164,.069,h,.133,'#354745');
  }
  for(const side of [-1,1]){
    const u=side*(edge-jamb/2);
    f.box(u,mid-.56,.05,jamb,h+1.07,.42,'#c39973','brick');
    f.box(u,t-.54,.101,jamb,1.08,.36,'#a9b0a9');
  }
  f.box(0,t,.42,w+.19,.16,1.88,'#d7d5c9');
  f.box(0,t-.112,1.31,w+.14,.075,.067,zinc);
  f.box(0,b-.12,.096,w,.32,.48,'#a6a69c','concrete');
}
function laneOffice(g){
  const f=frame(g,0,0);
  for(let i=0;i<offices.length;i++){
    const [l,r,z,t]=offices[i],u=(l+r)/2,back=i===3?61.6:68;
    const b=f.grade(u,z)+.08;
    f.box(u,(t+81)/2,(back+z)/2,r-l,t-81,z-back,'#b98d64','brick');
    f.box(u,t,(back+z)/2,r-l+.03,.16,z-back+.21,'#b9bcb6');
    officeWall(frame(g,u,z),r-l,b,t,i===3);
    const start=i?offices[i-1][2]:67.9;
    const side=frame(g,l,(start+z)/2,-90);
    if(z-start>3.1)officeWall(side,z-start,b,t,false);
    else side.box(0,t-.05,.45,z-start+.32,.18,1.77,ivory);
    if(i>0){
      for(let j=0;j<(r-l)*3;j++){
        const x=l+.28+j*.31;
        spray(g,f,x,f.grade(x,z+.84),z+.84,.48,.52+.09*Math.sin(j),j);
      }
    }
  }
  officeWall(frame(g,53,76.36,90),11.58,83.44,89.46,true);
  const side=frame(g,16.84,72.45);
  side.box(0,85.4,.14,3.2,3.63,.15,coal);
  entry(frame(g,16.84,72.67),84.26,3.08,'6');
  side.box(0,87.45,1.13,5.8,.17,2.42,ivory);
  for(const u of [-1.96,1.96])pier(g,side,u,1.08,83.5,87.4,.13);
  // Raised edging at the plaza and a narrow bed beside the corner.
  for(const [x,z,w,d] of [[47.45,83.78,10.92,.24],[54.51,78.66,.24,7.12]]){
    f.box(x,f.grade(x,z)-.04,z,w,.79,d,'#aeaba0','concrete');
    f.box(x,f.grade(x,z)+.36,z,w+.035,.064,d+.035,'#d6d3c4');
  }
  for(let k=0;k<24;k++){
    const v=75.21+k*.29;
    spray(g,f,53.9,f.grade(53.9,v),v,.48,.52+.15*Math.sin(k),k*3.2);
  }
}

// A continuous, pale window stack over the west entrance, flanked by
// a cool grey bay on the north and a wider apricot panel on the south.
function laneTower(f,half,start,top,pitch,count){
  const H=top-start,axis=1.18,l=axis-1.52,r=axis+1.52;
  f.box(0,start+H/2,.692,half*2,H,.13,'#dbb291','matte');
  f.box(-half+1.71,start+H/2,.787,3.42,H,.21,'#bfc5bf','matte');
  for(let k=0;k<count;k++){
    const b=start+k*pitch;
    for(const [m,v] of [[-half+1.71,.924],[4.17,.8]]){
      for(const s of [-1,1])sash(f,m+s*.66,b+.42,1.17,pitch-.69,v,k+s+3,k%4===2&&s>0);
    }
    for(const s of [-1,1])sash(f,axis+s*.83,b+.14,1.21,pitch-.29,.825,k+3+s,k%3===1&&s<0);
    f.box(axis,b+pitch/2,.883,.42,pitch,.125,'#cdd3ce');
    f.box(axis,b,.943,r-l,.16,.124,ivory);
    f.pane(-half,half,b,b+.029,.93,'#ae927c');
    f.box(-half+1.72,b,.94,3.48,.127,.82,ivory);
  }
}
function laneLobby(g){
  const f=frame(g,65.35,102.5,-90),y=f.grade(0,0)+.035;
  // One storey only. The timber doors sit to the left of the stair.
  const width=11.55;
  f.box(.36,y+1.03,-.81,width,3.89,1.67,'#777d77');
  f.box(.63,y+2.92,.53,9.12,.156,2.32,'#d6d6ce');
  f.box(.63,y+2.894,1.71,9.15,.102,.076,ivory);
  f.box(.63,y+2.815,1.52,9.04,.054,.13,zinc);
  for(const side of [-1,1]){
    f.box(1.28+side*3.67,y+1.29,.19,.28,3.1,.47,'#c0a081');
    f.box(side*.54,y+1.158,.23,1.075,2.32,.115,cedar,'wood');
    for(let k=0;k<3;k++)f.pane(side*.54-.46,side*.54+.46,y+.15+.721*k,y+.78+.721*k,.30,'#4b5659','darkglass');
    f.box(.135*side,y+1.08,.34,.052,.64,.067,sand);
    f.box(side*1.55,y+2.812,1.01,.61,.044,.19,'#ffecc9','light');
  }
  for(const [l,r] of [[-2.21,-1.1],[1.1,2.31],[2.39,3.61],[3.69,4.73]]){
    f.pane(l,r,y+.09,y+2.47,.19,'#4d6367','darkglass');
    f.box(l,y+1.29,.205,.082,2.54,.098,coal);
    f.box((l+r)/2,y+.82,.21,r-l,.065,.092,coal);
  }
  f.sign('Marine Drive  ·  5',0,y+2.563,.28,2.69,.33,'#f6f4e6','#28383b');
  f.box(-3.93,y+1.24,.08,2.93,3.22,.19,'#a2aaa2');
  for(const j of [-1,1])sash(f,-3.93+j*.62,y+.44,1.05,1.98,.21,j+4);
  f.box(5.49,y+1.25,.12,1.18,3.27,.23,'#d1a581');
  for(const v of [.3,.72,1.14,1.56])f.box(3.64,y+.32-.18*v,v,1.96,.14,.42,'#bcbcb4','concrete');
  for(const x of [2.64,4.64]){
    f.beam([x,y+1.38,.27],[x,y+.93,1.94],.061,.066,aluminium,'steel');
    for(const z of [.28,1.93])f.box(x,y+.58,z,.065,1.14,.061,aluminium);
  }
  const garden=frame(g,0,0);
  for(let i=0;i<8;i++){
    const u=1.35+.31*(i%4),v=.76+.48*Math.floor(i/4);
    spray(g,f,u,y+.08,v,.43,.66+.11*Math.sin(i*2),i);
  }
  garden.box(60.82,y+.09,95.02,1.27,.59,5.34,'#b3b2a9','concrete');
  garden.box(60.11,y+.43,95.02,.42,.097,5.42,'#c6b6a2','wood');
  for(let j=0;j<16;j++)spray(g,garden,61,y+.38,92.8+j*.29,.64,.58,j);
  const map=frame(g,58.51,95.45,-90);
  for(const u of [-.71,.71])map.box(u,y+.79,0,.075,1.73,.075,zinc);
  map.box(0,y+1.3,0,1.66,1.26,.12,'#203e58');
  map.pane(-.72,.71,y+.77,y+1.57,.07,'#dae2de');
  map.sign('Marine Drive',0,y+1.74,.075,1.45,.24,'#f0f5fa','#193758');
  for(let j=0;j<3;j++)map.box(-.39+j*.39,y+1.16,.085,.31,.43-.09*j,.018,'#8bb0a7');
  for(const z of [90.1,91.48]){
    const x=57.35,b=garden.grade(x,z);
    pier(g,garden,x,z,b,b+.79,.41);
    for(let j=0;j<8;j++){
      const a=j*2.4,dx=.27*Math.sin(a),dz=.27*Math.cos(a);
      garden.beam([x,b+.73,z],[x+dx,b+1.12,z+dz],.021,.021,'#586949');
      mound(g,garden,x+dx,b+1.13,z+dz,.108,.127,.108,j%2?'#ea9354':'#c44930','matte',5);
    }
  }
  for(const [x,z] of [[59.3,90.9],[56,94.7],[49.8,86.3]]){
    blossom(g,garden,x,z,1.2);
  }
}

// Parking faces the residence, clear of the bend and the walk to the west.
const parkedBays=[[-6.3,78.36,'#e8ebea',0],[4.5,78.36,'#c2c8c7',180],[9.9,78.36,'#ecece9',0]];
export const laneParking=parkedBays.map(([u,v])=>({pos:point(u,v)}));
function laneGround(g){
  const f=frame(g,0,0);
  for(const car of parkedBays)laneSedan(g,...car);
  // Fit the paint and paving to the surveyed crossfall.
  function strip(l,r,a,b,h,col,mat){
    const p=(x,z)=>f.p(x,f.grade(x,z)+h,z);
    const n=Math.ceil((r-l)/1.25),m=Math.ceil((b-a)/1.25);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const x=l+(r-l)*i/n,z=a+(b-a)*j/m,X=x+(r-l)/n,Z=z+(b-a)/m;
      g.quad([p(x,z),p(x,Z),p(X,Z),p(X,z)],col,mat);
    }
  }
  strip(-10.35,11.45,75.47,81.66,.084,'#777977','matte');
  for(let i=0;i<=8;i++){
    const x=-10.35+i*2.7;
    strip(x,x+.095,75.55,80.84,.11,'#e3dfcf','matte');
    if(i<8)f.box(x+1.35,f.grade(x+1.35,75.98)+.139,75.98,1.69,.135,.20,'#bcbdaf','concrete');
  }
  for(const [x,z] of [[-10,75.23],[-4,75.23],[2,75.23],[8,75.23]]){
    f.beam([x,f.grade(x,z)+.115,z],[x+5.98,f.grade(x+5.98,z)+.115,z],.22,.19,'#b7b6ac','concrete');
  }
  for(const [a,b,z] of [[-24,-2.6,65.12],[1.34,11.45,69.33],[20.4,29.8,76.21]]){
    for(let x=a;x<b;x+=.31)spray(g,f,x,f.grade(x,z),z,.57,.68+.06*Math.cos(x*5),x*2);
  }
  // West gate, hydrant, and convex mirror on the planted point.
  for(let i=0;i<17;i++)f.box(-1.65+i*.14,84.91,65.8,.042,2.1,.045,zinc);
  for(const y of [84.12,85.81])f.box(-.53,y,65.8,2.42,.068,.066,zinc);
  const x=32.53,z=86.73,y=f.grade(x,z);
  f.box(x,y+.43,z,.26,.84,.26,'#b53827');
  f.box(x,y+.68,z,.54,.16,.16,'#a63426');
  f.box(x,y+.88,z,.32,.13,.32,'#e2af45');
  const mirror=frame(g,37.49,90.24,13),base=mirror.grade(0,0);
  mirror.box(0,base+1.46,0,.086,2.98,.088,zinc);
  for(let j=0;j<24;j++){
    const p=(i,r,v)=>mirror.p(Math.sin(Math.PI*i/12)*r,base+2.94+Math.cos(Math.PI*i/12)*r,v);
    g.tri([p(j+1,.51,.12),p(j,.51,.12),p(j,0,.268)],'#92a3a9','skyglass');
    g.quad([p(j,.56,.11),p(j,.51,.125),p(j+1,.51,.125),p(j+1,.56,.11)],coal,'metal');
    g.tri([p(j,.56,.11),p(j+1,.56,.11),p(j,0,-.044)],j>5&&j<18?'#abc4d3':'#596565','metal');
  }
  // A clear concrete forecourt connecting the two entrances.
  const end=x=>Math.min(109.1,92.35+(x-41.4)*1.075);
  for(let j=0;j<40;j++){
    const x=41.4+.47*j,X=x+.47;
    const at=(u,v)=>f.p(u,f.grade(u,v)+.068,v);
    for(let k=0;k<24;k++){
      const pt=(u,i)=>at(u,84.17+(end(u)-84.17)*i/24);
      g.quad([pt(x,k),pt(x,k+1),pt(X,k+1),pt(X,k)],'#b0afa6','concrete');
    }
    if(j%5===0)strip(x,x+.034,84.17,end(x),.083,'#87857f','matte');
  }
  strip(60.19,65.6,96.37,108.8,.068,'#b0afa6','concrete');
  strip(56,60.2,103.8,108.8,.091,'#acaea3','concrete');
}
// Static cars in the photographed pull-in. Build the sections normal
// to the parking stripes, with all four tyres on the sloping asphalt.
function laneSedan(g,x,z,paint,turn){
  const f=frame(g,x,z,turn),rubber='#282b2f',glass='#374650',rim='#b1b6b7';
  const y=f.grade(0,0)+.087,du=(f.grade(1,0)-f.grade(-1,0))/2,dv=(f.grade(0,2)-f.grade(0,-2))/4;
  const p=(u,h,v)=>f.p(u,y+h+du*u+dv*v,v);
  // Section values are length, waist half-width, sill, belt and roof height.
  const body=[[-2.24,.65,.27,.75,.82],[-2.12,.84,.18,.88,.94],
    [-1.56,.89,.17,.92,.975],[-1.28,.90,.17,.918,1.08],
    [-.78,.9,.17,.914,1.41],[-.49,.91,.17,.897,1.48],
    [.35,.91,.17,.875,1.465],[.64,.903,.17,.855,1.385],
    [1.32,.9,.17,.806,.897],[1.76,.87,.17,.774,.829],
    [2.11,.831,.19,.68,.728],[2.22,.66,.28,.633,.67]];
  const sections=body.map(([v,w,h,b,t],i)=>{
    const side=s=>[p(s*(w-.08),h,v),p(s*w,h+.19,v),p(s*w,b-.12,v),
      p(s*(w-.037),b,v),p(s*(w-.069-.26*(t-b)),t-.036,v)];
    return [...side(-1),p(0,t,v),...side(1).reverse()];
  });
  for(let i=1;i<sections.length;i++){
    const l=sections[i-1],r=sections[i];
    for(let k=0;k<10;k++){
      const pane=(k===3||k===6)&&i>=4&&i<=8||(k===4||k===5)&&[4,8].includes(i);
      g.quad([l[k],l[k+1],r[k+1],r[k]],pane?glass:paint,'metal');
    }
  }
  for(const side of [-1,1]){
    const row=sections[side<0?0:sections.length-1];
    for(let i=0;i<5;i++)g.quad([row[i],row[i+1],row[9-i],row[10-i]],paint,'metal');
    const beam=(a,b,w,h,col)=>g.beam(p(...a),p(...b),w,h,col,'metal');
    beam([side*.874,.88,-.17],[side*.697,1.447,-.21],.081,.073,rubber);
    beam([side*.871,.91,-1.25],[side*.866,.803,1.29],.032,.038,rim);
    for(const v of [-.98,.046])beam([side*.915,.758,v],[side*.915,.758,v+.16],.035,.033,rim);
    const box=(u,h,v,w,a,d,col)=>g.box(p(u,h,v),[w,a,d],col,'metal',angle+turn*Math.PI/180);
    box(side*.927,.937,.918,.204,.112,.166,paint);
    box(side*.59,.613,2.16,.389,.116,.094,'#e4e8de');
    box(side*.586,.697,-2.195,.411,.136,.097,'#a82d2c');
    box(0,.403,2.225,1.09,.188,.054,rubber);
    box(0,.452,side*2.26,.375,.119,.046,'#ddddce');
    for(const v of [-1.39,1.38]){
      const at=(i,r,w)=>p(side*w,.337+r*Math.cos(i*Math.PI/10),v+r*Math.sin(i*Math.PI/10));
      for(let j=0;j<20;j++){
        g.quad([at(j,.342,.78),at(j+1,.342,.78),at(j+1,.342,.932),at(j,.342,.932)],rubber,'matte');
        for(const [a,b,w,col] of [[.342,.233,.933,rubber],[.233,.18,.94,rim],[.18,.061,.941,j%4<2?'#4b5357':rim]]){
          g.quad([at(j,a,w),at(j+1,a,w),at(j+1,b,w),at(j,b,w)],col,'metal');
        }
        g.tri([at(j,.061,.945),at(j+1,.061,.945),at(j,0,.945)],rim,'metal');
      }
    }
  }
  g.quad([p(-.87,.019,-2.12),p(-.87,.019,2.12),p(.87,.019,2.12),p(.87,.019,-2.12)],'#424241','matte');
}
// Avoid planting the generic district shrubs through the office paving.
export function inLaneCourt(x,z){
  if(x>=-562&&x<=-510&&z>=658&&z<701){
    const [u,v]=local([x,z]);
    if((u>51&&u<58&&v>=58&&v<=70)||(u>74&&u<85&&v>=64&&v<=72))return true;
  }
  if(x> -649&&x< -635&&z>590&&z<606){
    const [u,v]=local([x,z]);
    return Math.abs(u-8.6)<2&&v> -62&&v< -53;
  }
  if(x< -566||x> -510||z<687||z>740)return false;
  const [u,v]=local([x,z]);
  return u>=40&&u<=65.6&&v>79&&v<110&&v<92.8+(u-41.4)*1.075;
}

// Ground furniture. Coordinates are in the same metre grid as the doors.
const fixtures=[
  [6,54.82,70.65,1.75,1.05],[6,57.19,63.05,.64,.77],
  [6,54.42,61.04,.83,.83],[6,54.8,62.39,.46,.4],
  [6,54.12,63.74,.41,.41],[6,54.12,67.86,.41,.41],
  [1,61.47,-52.6,5.15,2.34],[1,57.65,-52.55,1.95,1.07],
  [1,65.85,-1.23,3.63,1.08]
];
// A coiled tubular rack, photographed left of Student Housing.
function bikeSpiral(g,x,z,a,turns,pitch,radius){
  const f=frame(g,x,z,a),y=f.grade(0,0)+.085;
  const length=turns*pitch;
  function p(i){
    const theta=i*Math.PI/12;
    return [radius*Math.sin(theta),y+radius*(1-Math.cos(theta)),i*pitch/24-length/2];
  }
  for(let i=0;i<turns*24;i++)f.beam(p(i),p(i+1),.043,.043,'#bcc5c3','steel');
  for(const u of [-.265,.265])f.box(u,y-.034,0,.055,.061,length+.31,'#999c9a');
  for(let k=0;k<=turns;k++)f.box(0,y-.017,pitch*k-length/2,.65,.042,.067,aluminium);
}
function officeDetails(g){
  bikeSpiral(g,54.82,70.65,90,5,.31,.451);
  const f=frame(g,57.19,63.05,69),y=f.grade(0,0)+.082;
  // Freestanding, weighted foot, aluminium clips and a two-sided panel.
  f.box(0,y+.028,0,.59,.089,.49,'#4f5758');
  f.box(0,y+.079,0,.53,.052,.46,'#818988');
  for(const u of [-.154,.154])f.box(u,y+.162,0,.041,.156,.044,zinc);
  f.box(0,y+.637,0,.59,.845,.075,'#c1c8c6');
  for(const a of [69,249]){
    const panel=frame(g,57.19,63.05,a);
    panel.pane(-.268,.268,y+.246,y+1.032,.048,'#28668b');
    panel.sign('Student Housing',0,y+.939,.056,.478,.096,'#f9fbfb','#28668b');
    panel.sign('Main Office',.052,y+.59,.058,.356,.093,'#f9fbfb','#28668b');
    const d=a===69?-1:1;
    panel.box(d*.157,y+.721,.059,.156,.017,.011,ivory);
    for(const side of [-1,1])panel.beam([d*.228,y+.721,.062],[d*.177,y+.721+side*.05,.062],.016,.016,ivory);
    panel.box(0,y+.3,.056,.47,.024,.014,'#82baa8');
  }
  const door=frame(g,53,65.8,90);
  for(const u of [-1.96,-.985,0,.985,1.96]){
    door.beam([u,88.22,2.6],[u,86.92,3.27],.032,.032,aluminium);
    door.box(u,86.84,3.35,.091,.108,.13,coal);
  }
  door.box(0,86.87,3.39,4.29,.108,.114,coal);
  door.box(0,83.074,1.12,2.27,.05,.81,'#444a48','matte');
  for(const u of [-.53,.53])door.box(u,84.34,.701,.71,.062,.04,'#b7bbad');
  const pad=frame(g,54.8,62.39);
  const h=pad.grade(0,0);
  pad.box(0,h+.519,0,.449,1.18,.382,'#b9b6aa','concrete');
  pad.box(.224,h+.946,0,.052,.225,.147,'#404748');
  pad.box(.26,h+.98,0,.03,.045,.082,'#c4dec6','light');
}
function stairGarden(g){
  const f=frame(g,0,0);
  // Two low, offset hedges below the glass, leaving the exit apron clear.
  for(const [x0,z,n,r,h] of [[74.31,65.32,12,.48,.87],[73.8,66.13,11,.45,.53],[80.61,65.47,16,.42,.54]]){
    for(let j=0;j<n;j++){
      const x=x0+j*.295;
      for(const d of [-.09,.12])spray(g,f,x,f.grade(x,z)+.01,z+d,r,h+.05*Math.sin(j*1.8),.83*j+d);
    }
  }
  for(let j=0;j<13;j++){
    const z=55.5+j*.35;
    spray(g,f,70.87,f.grade(70.87,z),z,.48,.47,j);
  }
  for(const [x,z] of [[74,65.74],[77.92,66.07]]){
    const y=f.grade(x,z);
    f.box(x,y+.186,z,.29,.54,.84,'#a7a8a1','concrete');
  }
}
function serviceBay(g){
  // North of Simon Lee. Screen with open front, a pair of lift bins,
  // and smaller wheeled carts, facing the service lane.
  const f=frame(g,61.47,-52.6,180),y=f.grade(0,0)+.118;
  f.box(0,y-.186,0,5.29,.372,2.61,'#a6a599','concrete');
  f.box(0,y+1,-1.07,4.98,2.03,.16,'#88887d','concrete');
  for(const side of [-1,1]){
    f.box(2.452*side,y+1,0,.203,2.04,2.28,'#99998f','concrete');
    f.box(2.452*side,y+1,1.128,.232,2.08,.14,'#bab8a8','concrete');
    f.box(2.463*side,y+1.03,-.37,.239,.065,1.32,zinc);
  }
  f.box(0,y+2.079,0,5.23,.204,2.5,'#b0ac9e','concrete');
  f.box(0,y+1.99,1.142,4.76,.043,.122,'#7d7d70');
  for(const [u,col,name] of [[-1.15,'#284c69','CARDBOARD'],[1.15,'#356148','GARBAGE']]){
    f.box(u,y+.707,.079,2.012,1.11,1.38,col);
    f.box(u,y+1.24,.071,2.11,.094,1.46,'#282e33');
    for(const side of [-1,1]){
      const x=u+side*.505;
      f.beam([x,y+1.291,.815],[x,y+1.61,-.606],.991,.075,'#33383d');
      for(let j=-2;j<=2;j++)f.beam([x+j*.162,y+1.347,.741],[x+j*.162,y+1.646,-.534],.031,.036,'#505454');
      f.box(x,y+1.294,.838,.295,.053,.08,'#141a21');
      f.box(u+side*.76,y+.104,.53,.138,.215,.197,'#282926');
      f.box(u+side*.91,y+.77,.8,.19,.19,.21,'#22272b');
      f.box(u+side*.91,y+.77,.913,.132,.124,.023,'#10161c');
    }
    f.sign(name,u,y+.819,.786,.972,.17,'#faf9ee',col);
    f.box(u,y+.643,.783,.436,.033,.021,'#b4baaf');
  }
  for(let j=0;j<2;j++){
    const u=3.47+j*.714,b=f.grade(u,.01);
    f.box(u,b+.522,.01,.627,.912,.689,'#335740');
    f.box(u,b+.997,.01,.689,.09,.74,'#203e32');
    for(const side of [-1,1])f.box(u+.265*side,b+.112,-.249,.095,.23,.214,'#262d2c');
    f.box(u,b+.93,.402,.301,.052,.075,coal);
  }
}
