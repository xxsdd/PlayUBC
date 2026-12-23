// VBL10093. Follow the surveyed footprint, separating the garden wing
// from the higher, light-coloured block on the Crescent Road side.
import {ShapeUtils,Vector2} from 'three';
import {angle,at,local,paving,universityPaths} from './rose-levels.js';

const shelters=[[-32.4,26.8,10.4],[-32.4,47,13.2]];
function supports([x,z,d]){
  return [-1,1].flatMap(s=>[0,1,2,3].map(i=>[x+s*1.89,z+(i/3-.5)*(d-1.05)]));
}
const corners=(x,z,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>at(x+u*w*.5,z+v*d*.5));
const pillars=[[-69.7,29.8],[-61.48,29.8],[-69.7,32.6],[-61.48,32.6]];
const signs=[[-32.43,26.8],[-32.43,47]];
const bollards=Array.from({length:10},(_,i)=>[-24.8,20.5+i*3.62]);
export function koernerObstacles(){
  return [...[...shelters.flatMap(supports),...pillars,...bollards,[-34.1,33.18]].map(p=>corners(...p,.35,.35)),
    ...signs.map(p=>corners(...p,.32,2.86)),corners(-35.48,-7.51,21.99,1.35)];
}

export function koerner(g,building){
  const P=([x,h,z])=>{const [a,b]=at(x,z);return [a,h,b]};
  const box=(x,h,z,w,b,d,c,m='concrete',a=0)=>g.box(P([x,h,z]),[w,b,d],c,m,angle+a);
  const beam=(a,b,w,h,c,m='steel')=>g.beam(P(a),P(b),w,h,c,m);
  const face=(a,b,c,d,col,m='concrete')=>g.quad([a,b,c,d].map(P),col,m);
  const base=(x,z)=>paving(x,z,g.ground(...at(x,z)));
  const label=(text,x,h,z,w,b,yaw=0,bg='#263844')=>g.sign(text,P([x,h,z]),w,b,angle+yaw,'#f7f6ef',bg);
  const cream='#d7d3c6',stone='#b8b7b0',white='#efeee7',iron='#38464b',trim='#788682';
  const plan=building[3][0].map(p=>local(...p));
  // The north gallery stops at the inner elbow of the original outline.
  const gallery=[...plan.slice(0,4),...plan.slice(39)],main=plan.slice(3,40);
  function envelope(points,roof,dark){
    const edges=points.map(([x,z])=>new Vector2(x,z));
    for(const ids of ShapeUtils.triangulateShape(edges,[])){
      g.tri(ids.map(i=>P([points[i][0],roof,points[i][1]])),'#898c88','matte');
    }
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i],[u,v]=points[(i+1)%points.length];
      const pt=(t,h)=>[x+(u-x)*t,h,z+(v-z)*t];
      const length=Math.hypot(x-u,z-v);
      face(pt(0,79),pt(1,79),pt(1,roof),pt(0,roof),dark?'#54463e':cream,dark?'wood':'concrete');
      beam(pt(0,roof-.14),pt(1,roof-.14),dark?.71:1.15,.32,dark?'#483e37':stone,'stone');
      beam(pt(0,roof+.065),pt(1,roof+.065),dark?.81:1.25,.093,white);
      if(length<3.6)continue;
      if(dark){
        for(let j=0;j<length*4;j++)beam(pt(j/(length*4),84.6),pt(j/(length*4),roof-.24),.031,.036,'#393632','wood');
      }else{
        for(let j=1;j<length/3.42;j++){
          const t=j*3.42/length;
          beam(pt(t,82),pt(t,roof-.24),.026,.026,'#96998f','stone');
        }
      }
    }
  }
  envelope(main,95.48,false);
  envelope(gallery,92.53,true);
  // North-facing suites. The continuous balcony has an open balustrade,
  // deep roof, partition blades and stepped-back window bands.
  for(const h of [85.95,89.11,92.26]){
    box(-35.49,h,-7.52,22.28,.22,1.58,'#68594f','wood');
    box(-35.49,h+.086,-8.31,22.38,.062,.083,stone);
  }
  for(let j=0;j<7;j++){
    const x=-44.9+j*3.14;
    for(const y of [86.08,89.24]){
      box(x,y+1.19,-7.014,2.79,2.36,.103,'#385156','darkglass');
      for(const dx of [-1.36,-.5,.51,1.36])box(x+dx,y+1.19,-7.102,.054,2.41,.092,trim,'metal');
      for(const h of [.02,1.98,2.36])box(x,y+h,-7.11,2.8,.06,.081,trim,'metal');
      box(x+1.48,y+1.37,-7.495,.14,2.79,1.17,'#55443b','wood');
      box(x-.77,y+2.66,-7.45,.38,.05,.29,'#fee1af','light');
      if(y>89){
        for(let k=-6;k<=6;k++)box(x+k*.229,y+.495,-8.207,.029,.98,.034,trim,'metal');
        for(const h of [.08,.99])box(x,y+h,-8.208,3.16,.059,.065,'#a3a49c','steel');
      }
    }
  }
  for(let j=0;j<8;j++)box(-46.47+j*3.14,87.02,-8.19,.183,4.26,.201,'#998c7e');
  // Garden end. An inset window and louvres break the timber gable.
  box(-24.433,90.45,-3.03,.11,1.17,1.68,stone);
  box(-24.36,90.45,-3.03,.055,.94,1.44,'#283e43','darkglass');
  for(let i=0;i<9;i++)box(-24.32,87.46+.079*i,-.93,.054,.042,1.08,iron,'metal');
  for(let j=0;j<3;j++)box(-24.35,88,-4.7+j*.74,.15,.21,.36,'#f1deb4','light');
  // Facade frames run in one of four directions, normal facing out.
  function ribbon(x,z,side,len,n,level,H){
    const dx=Math.cos(side),dz=-Math.sin(side);
    const panel=(u,h,v,w,b,d,c,m='metal')=>box(x+dx*u-dz*v,h,z+dz*u+dx*v,w,b,d,c,m,side);
    const bay=len/n;
    panel(0,level+H/2,.066,len,H,.132,'#364a4e','darkglass');
    for(let j=0;j<n;j++){
      const c=(j+.5)*bay-len/2;
      panel(c,level+H*.48,.151,bay-.17,H*.9,.036,j%4===1?'#536a71':'#425c63','glass');
      panel(c,level+H*.79,.195,bay,.052,.093,trim);
      panel(c+bay*.5,level+H/2,.19,.118,H+.2,.24,white);
      if(j%4===0)panel(c-bay*.5,level+H/2,.173,.231,H+.25,.273,cream,'stone');
    }
    for(const h of [level-.067,level+H+.058])panel(0,h,.17,len+.23,.139,.395,white,'stone');
    panel(0,level+H+.174,.164,len+.42,.083,.54,iron);
  }
  for(const [y,h] of [[87.84,2.58],[92.14,1.94]]){
    ribbon(-41.61,14.21,Math.PI/2,15.98,12,y,h);
    ribbon(-53.45,27.22,0,15.77,12,y,h);
    ribbon(-78.04,27.15,0,15.48,12,y,h);
    ribbon(-65.91,1.31,Math.PI,35.62,24,y,h);
    ribbon(-93.56,-23.64,Math.PI,15.84,11,y,h);
    ribbon(-103.46,-3,-Math.PI/2,16.86,10,y,h);
    ribbon(-81.14,-10.04,Math.PI/2,10.9,8,y,h);
  }
  ribbon(-65.91,1.31,Math.PI,35.61,24,85.12,1.94);
  ribbon(-65.62,30.64,0,6.34,5,92.1,1.92);
  box(-63,95.9,15.4,15,.86,6.6,stone);
  box(-63,96.36,15.4,15.41,.12,6.86,white);
  for(let i=0;i<22;i++)box(-68+i*.48,95.97,18.73,.31,.46,.06,iron,'metal');
  // South drop-off: low porte-cochere, glass doors, and lettering.
  box(-65.62,88.87,30.68,6.77,4,.21,'#273b40','darkglass');
  for(let j=0;j<5;j++){
    const x=-67.88+1.14*j;
    for(const t of [-1,1])box(x+t*.536,88.37,30.83,.064,2.87,.113,trim,'metal');
    box(x+.36,88.54,30.923,.038,.68,.095,white,'steel');
    box(x,89.79,30.824,1.127,.077,.11,white,'steel');
  }
  box(-65.62,90.64,30.65,9.4,.32,5.98,cream);
  box(-65.62,90.89,30.65,9.52,.23,6.02,trim,'steel');
  for(const [x,z] of pillars){
    const y=base(x,z);
    box(x,(90.65+y)*.5,z,.31,91.02-y,.32,cream);
  }
  label('LEON AND THEA KOERNER UNIVERSITY CENTRE',-65.62,90.669,33.68,8.43,.374,0,'#3d4a48');
  // Pair of barrel-roof shelters seen from the flag circle.
  for(const [x,z,d] of shelters){
    const y=base(x,z)+3.17,r=2.59;
    const arch=(i,v)=>[x+r*Math.sin(i*Math.PI/24),y+.86*Math.cos(i*Math.PI/24),z+v];
    for(let i=-12;i<12;i++){
      face(arch(i,-d/2),arch(i+1,-d/2),arch(i+1,d/2),arch(i,d/2),z>40?'#b5c5c3':'#465b70','steel');
      for(let j=0;j<=6;j++)beam(arch(i,d*(j/6-.5)),arch(i+1,d*(j/6-.5)),.054,.061,iron);
    }
    for(const p of [-r,r])box(x+p,y-.063,z,.145,.218,d,iron,'metal');
    for(const [a,b] of supports([x,z,d])){
      const h=base(a,b);
      box(a,(y+h)/2,b,.241,y-h+.91,.242,iron,'metal');
      box(a,h+.124,b,.438,.39,.438,stone);
      box(x,y-.12,b,5.12,.153,.144,iron,'metal');
    }
    box(x,y-1.27,z,.193,2.57,2.72,iron,'metal');
    for(const t of [-1,1]){
      box(x+.11*t,y-1.29,z,.046,1.47,2.49,'#baccc8','matte');
      label('UBC   /   CAMPUS MAP',x+.15*t,y-.43,z,2.62,.285,t*Math.PI/2,'#213555');
      for(let j=0;j<10;j++)box(x+.142*t,y-1.74+(j%3)*.44,z-1+j*.217,.026,.275,.168,j%2?'#73948b':'#dcd4bb','matte');
    }
  }
  for(const [x,z] of bollards){
    const y=base(x,z);
    box(x,y+.394,z,.157,.81,.157,iron,'metal');
    box(x,y+.723,z,.164,.105,.164,white,'metal');
  }
  // Local pavers have the same height as the pedestrian surface.
  function walkway(x0,x1,z0,z1,c){
    for(let x=x0;x<x1;x+=.66)for(let z=z0;z<z1;z+=.66){
      const u=Math.min(x1,x+.66),v=Math.min(z1,z+.66),p=(a,b)=>[a,base(a,b)+.105,b];
      face(p(x,z),p(u,z),p(u,v),p(x,v),c,'gardenTile');
    }
  }
  for(const path of universityPaths)walkway(...path);
  // Trimmed lawn and garden edging inside the drop-off.
  for(let i=0;i<33;i++){
    const x=-60.5+i*.66;
    for(let j=0;j<4;j++){
      const z=28.01+j*.64;
      const P=(a,b)=>[a,base(a,b)+.14,b];
      face(P(x,z),P(x+.66,z),P(x+.66,z+.64),P(x,z+.64),'#769042','turf');
    }
    box(x+.33,base(x+.33,30.56)+.09,30.56,.66,.145,.18,stone);
    box(x+.33,base(x+.33,28.12)+.29,28.12,.683,.55,.62,'#496033','boxwood');
  }
  const signY=base(-34.1,33.18);
  box(-34.1,signY+1.62,33.18,.265,3.38,.73,'#24456e','metal');
  label('UBC',-33.951,signY+2.83,33.18,.654,.277,Math.PI/2,'#24456e');
  label('UCLL',-33.951,signY+1.67,33.18,.654,.209,Math.PI/2,'#24456e');
}
