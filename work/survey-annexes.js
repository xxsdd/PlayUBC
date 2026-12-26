import {elevation} from './survey-faces.js';
import {ringId} from './survey-footprint.js';

// Orthophoto outlines in the same metre grid as world.json. Wall offsets
// and open space between volumes must match in the renderer and simulation.
const revised={
  VBL10053:[[[1357.1,2338.9],[1359.2,2351.1],[1362.3,2350.6],[1360.1,2338.5]]],
  VBL10023:[[[1291.9,2287],[1283.3,2288.6],[1283.9,2291.1],[1292.4,2289.5]]],
  'way/98678000':[
    [[1324.9,2301.5],[1327.2,2315.9],[1330.1,2315.5],[1328.1,2301]],
    [[1330.5,2300.5],[1331.6,2306],[1335.4,2305.3],[1334.7,2299.9]],
    [[1332,2308],[1332.8,2313.4],[1337.1,2312.9],[1336.3,2307.3]]
  ],
  'way/571468963':[],
  'way/571468962':[[[1369.4,2293.6],[1370.1,2297.2],[1385.7,2294.1],[1385,2290.4]]]
};
export function annexesObstacles(b){return revised[b[6]]??b[3]}

const chalk='#d8dad5',zinc='#b5bcb9',ash='#606970',ink='#40494f',wine='#854e42';
// Finish, roof, number of cross seams, number of longitudinal seams.
// Only the roof colours and coarse panel pattern resolve on the orthophoto.
const finishes={
  VBL10057:[chalk,ink,2,1],
  VBL10056:[zinc,'#854c40',8,1],
  VBL10053:[chalk,'#7d443e',12,1],
  VBL10050:['#c0c2b9','#d3d2ca',17,1],
  VBL10033:['#bdbbb3',wine,1,2],
  VBL10030:['#acad9f','#6a6b66',1,1],
  VBL10026:['#ced1cc','#c4c5be',8,1],
  VBL10023:['#d0d4d0',ink,1,1],
  'way/571468962':[chalk,'#41484b',1,5]
};

// 2022 Metro Vancouver LiDAR: roof plane above local grade, in metres.
// Sample the perimeter because the terrain mesh dips inside some footprints.
const height={
  VBL10057:3.8,VBL10056:3.24,VBL10053:3.86,VBL10050:3.69,
  VBL10033:5.32,VBL10030:2.71,VBL10026:3.18,VBL10023:3.28,'way/571468962':3.2
};
function volume(g,r,H,id,[paint,roof,rows,cols]){
  const grade=r.map(([x,z])=>g.ground(x,z)).reduce((a,b)=>a+b)/4;
  const aged=id==='VBL10033',rise=aged ? .58:0,e=H+grade-g.base-rise-.06;
  const line=(a,b,u)=>a.map((v,k)=>v+(b[k]-v)*u);
  // Piecewise roof following the surveyed corners, including non-square ends.
  function at(u,v,y=0){
    const [x,z]=line(line(r[0],r[1],u),line(r[3],r[2],u),v);
    return [x,g.base+e+rise*(1-Math.abs(2*v-1))+y,z];
  }
  const strip=(a,b,l,h,c)=>g.quad([at(a,l),at(b,l),at(b,h),at(a,h)],c,'metal');
  const edge=aged?'#d4d0c3':chalk;
  for(let i=0;i<4;i++){
    const f=elevation(g,r,i),L=f.L;
    f.panel(0,L,-4,.11,0,'#777b77','concrete');
    f.panel(0,L,.11,e,0,paint);
    f.panel(0,L,.166,.244,.009,'#989c97');
    if(id==='VBL10049'){
      // The two pads sit on noticeably sloping terrain.
      for(let u=1.95;u<L-.04;u+=1.95)
        f.panel(u,u+.023,-4,.1,.014,'#686d68','concrete');
      f.panel(0,L,-.012,.084,.016,'#535b5b','concrete');
    }
    f.box(L*.5,.12,.018,L,.09,.1,ash);
    f.panel(0,L,e-.22,e-.041,.015,ash);
    f.box(L*.5,e-.006,.024,L+.13,.129,.17,edge);
    for(const u of [.046,L-.046])f.box(u,e/2,.013,.09,e,.094,zinc);
    // Folded cladding with real returns to catch low-angle light.
    const n=Math.ceil(L/(aged ? .39:.64));
    for(let j=1;j<n;j++){
      const x=j*L/n;
      g.quad([f.at(x-.046,.18),f.at(x,.18,.036),f.at(x,e-.2,.036),f.at(x-.046,e-.2)],paint,'metal');
      f.panel(x,x+.042,.18,e-.2,.036,j%4===0?zinc:paint);
      f.jamb(x+.042,.18,e-.2,0,.036,ash);
    }
    if(aged&&(i===1||i===3)){
      g.tri([f.at(0,e),f.at(L,e),f.at(L/2,e+rise)],paint,'metal');
      for(const u of [0,1])g.beam(f.at(L*u,e),f.at(L/2,e+rise),.105,.11,edge,'metal');
    }
  }
  if(aged){
    // Northern red oxide, southern chalking and irregular long streaks.
    // Split the surface into strips instead of layering coincident decals.
    for(let j=0;j<92;j++){
      const t=(j*37)%89,a=j/92,b=(j+1)/92;
      for(let k=0;k<2;k++){
        const s=k/2,end=s+.5;
        const rust=t%7<2?'#995f4c':wine,cream=t%5<2?'#dad8cf':'#c2bdb0';
        const u=s+.035+.39*((j*29)%41)/41;
        const v=s+.09+.35*((j*47)%53)/53;
        if(j<46){
          strip(a,b,s,u,k||t%4?cream:'#997665');
          strip(a,b,u,end,k||t%7?cream:'#865b4b');
        }else{
          strip(a,b,s,v,!k&&(t%3===0||j===51)?'#c29983':rust);
          strip(a,b,v,end,t%11===2?'#b68b75':rust);
        }
      }
    }
    g.beam(at(0,.5,.032),at(1,.5,.032),.19,.068,'#b69a86','metal');
  }else{
    strip(0,1,0,1,roof);
    const flat=(u,v,w,d)=>{
      const yaw=elevation(g,r,1).yaw;
      g.box(at(u,v,.063),[w,.125,d],ash,'metal',yaw);
      g.box(at(u,v,.147),[w+.06,.054,d+.06],zinc,'metal',yaw);
    };
    if(id==='VBL10030')for(const u of [.36,.57])flat(u,.47,.6,.64);
    if(id==='VBL10049'){
      if(cols===5)for(const u of [.48,.66])for(const v of [.32,.51])flat(u,v,.86,.84);
      else flat(.84,.66,.5,.5);
    }
    if(id==='VBL10056'){
      for(let j=0;j<6;j++){
        const u=.82+j*.03;
        g.beam(at(u,.02,.024),at(u,j%2 ? .78:.43,.024),.148,.037,'#c4ae9c','metal');
      }
    }
    for(let j=1;j<rows;j++)
      g.beam(at(j/rows,0,.016),at(j/rows,1,.016),rows===2 ? .075:.036,id==='VBL10050' ? .026:.054,
        id==='VBL10056'?chalk:id==='VBL10053'?'#865853':id==='VBL10049'?'#514542':
        rows===2?ash:zinc,'metal');
    for(let j=1;j<cols;j++)
      g.beam(at(0,j/cols,.025),at(1,j/cols,.025),.067,.055,ash,'metal');
  }
}

// The outdated rectangular outline crosses a newer footprint. Both the
// point cloud and 2025 image show paving. Keep this strip at walkable grade.
function paving(g,r){
  const f=elevation(g,r,0),L=f.L;
  const p=(u,v)=>{
    const [x,,z]=f.at(u*L,0,-v);
    const lift=u===0||u===1||v===2||v===9?-.018:.048;
    return [x,g.ground(x,z)+lift,z];
  };
  // Feather into existing paving and leave narrow expansion gaps.
  const us=[0,.008,...Array.from({length:11},(_,i)=>(i+1)/12),.992,1];
  const vs=[2,2.1,3,4,5,5.5,6,7,8,8.9,9];
  for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){
    const a=us[i-1]+(i>2&&i<13&&i%3===2 ? .002:0),b=us[i],c=vs[j-1]+(j===6 ? .025:0),d=vs[j];
    g.quad([p(a,c),p(b,c),p(b,d),p(a,d)],i>7?'#898d88':'#888b87','concrete');
  }
}

export function annexes(g,b){
  const id=b[6],rings=annexesObstacles(b);
  if(id==='way/571468963')return paving(g,b[3][0]);
  if(id==='way/98678000'){
    for(const [i,r] of rings.entries())
      volume(g,r,i?6.72:4.9,id,i?['#95a2a7','#899598',1,2]:[ash,ink,4,1]);
    return;
  }
  const r=rings[0],pair=id==='VBL10049';
  const west=pair&&ringId(r)===975457783;
  const finish=pair?(west?
    ['#b6b1a5','#594741',4,1]:['#c1c2b8','#777872',1,5]):finishes[id];
  volume(g,r,pair?(west?3.93:4.04):height[id],id,finish);
}
