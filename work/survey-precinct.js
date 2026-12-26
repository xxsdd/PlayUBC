import {ShapeUtils,Vector2} from 'three';
import {ringId} from './survey-footprint.js';

// Survey snapshots, not the proposed buildings. Keep vehicles, hoarding
// and ground treatments inside the polygons that already block movement.
const steel='#676d6e',mesh='#44494b',white='#d5d4c9',rust='#9b6043',yellow='#dd9726';
export const precinctObstacles=b=>(b[6]==='VBL10458'||b[6]==='VBL10449')?[]:b[3];

// Each asset uses its own level datum on the sloping construction pad.
function local(g,x,z,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw),y=g.ground(x,z);
  const p=(u,h,d=0)=>[x+u*c+d*s,y+h,z+d*c-u*s];
  const B=(u,h,d,w,H,D,col,k='metal')=>g.box(p(u,h,d),[w,H,D],col,k,yaw);
  const A=(a,b,w,col=steel,d=w)=>g.beam(p(...a),p(...b),w,d,col,'metal');
  return {B,A,p};
}

// The Orchard child care proposal was deferred. Retain the original turf
// and limit the new planting to the two short beds along West Mall.
function verge(g){
  for(let j=0;j<28;j++){
    if(j>9&&j<19)continue;
    const t=.044+.034*j,x=-313.29+23*t,z=771.8+25.7*t;
    for(let k=0;k<2;k++){
      const a=x+.32*k+.074*Math.sin(j),b=z-.36*k+.07*Math.cos(j);
      const h=.41+.13*Math.sin(3*j+k);
      g.box([a,g.ground(a,b)+.4*h,b],[1.19,h,.69],k?'#465c2b':'#425632','boxwood',-.83+.15*Math.cos(j));
    }
  }
}

function pad(g,r){
  function patch(a,b,c){
    const l=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1]);
    const ab=l(a,b),bc=l(b,c),ac=l(a,c);
    if(Math.max(ab,bc,ac)>4.7){
      if(bc>ab&&bc>=ac)[a,b,c]=[b,c,a];
      else if(ac>ab)[a,b,c]=[c,a,b];
      const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      patch(a,m,c);patch(m,b,c);return;
    }
    const v=[a,c,b].map(([x,z])=>[x,g.ground(x,z)+.075,z]);
    g.tri(v,'#837b6e','stone');
  }
  for(const t of ShapeUtils.triangulateShape(r.map(v=>new Vector2(...v)),[]))patch(...t.map(i=>r[i]));
}

function enclose(g,r,screen){
  for(let j=0;j<r.length;j++){
    const [x,z]=r[j],[a,b]=r[(j+1)%r.length],dx=a-x,dz=b-z;
    const n=Math.ceil(Math.hypot(dx,dz)/3.7);
    const q=(u,h)=>{
      const X=x+dx*u/n,Z=z+dz*u/n;
      return [X,g.ground(X,Z)+h,Z];
    };
    for(let i=0;i<n;i++){
      const panel=(l,h,col)=>g.quad([q(i,l),q(i+1,l),q(i+1,h),q(i,h)],col,'metal');
      g.beam(q(i,-.12),q(i,2.2),.065,.065,mesh);
      g.beam(q(i,2.11),q(i+1,2.11),.053,.053,mesh);
      panel(.075,.47,'#98958d');
      if(screen)panel(.47,1.46,screen);
      const low=screen?1.46:.47;
      for(let k=0;k<6;k++){
        const u=i+k/6;
        g.quad([q(u,low),q(u+.009,low),q(u+.009,2.1),q(u,2.1)],mesh,'steel');
      }
      for(let k=1;k<5;k++){
        const h=low+k*(2.1-low)/5;
        panel(h,h+.019,mesh);
      }
      if(i%4===1){
        const a=i+.28,b=i+.72;
        const band=(h,t,col)=>g.quad([q(a,h),q(b,h),q(b,t),q(a,t)],col,'metal');
        band(1.51,1.77,yellow);band(1.77,1.91,'#283138');
      }
    }
  }
}

function trailer(g,x,z,yaw,col,office=false){
  const {B}=local(g,x,z,yaw);
  B(0,1.29,0,6.08,2.76,2.48,col);
  B(0,2.68,0,6.18,.115,2.6,steel);
  for(const s of [-1,1]){
    for(let i=-2.88;i<3;i+=.27)B(i,1.32,s*1.25,.069,2.39,.043,col);
    if(office)for(const u of [-1.53,1.53]){
      B(u,1.55,s*1.31,1.91,1.25,.092,white);
      for(const k of [-.45,.45])B(u+k,1.55,s*1.37,.84,1.09,.04,'#5e7e8c','darkglass');
    }
    B(3.08,1.29,s*.61,.095,2.48,1.16,col);
    B(3.17,1.31,s*.22,.058,2.18,.048,white);
  }
}

function pile(g,x,z,yaw){
  const {B}=local(g,x,z,yaw);
  for(let k=0;k<5;k++){
    for(let s of [-1,1])B(s*1.28,.093+.23*k,0,.21,.119,1.69,rust,'wood');
    B(.057*Math.cos(k*12),.209+.23*k,0,4.31,.144,1.64,k%2?'#b99572':'#bca07d','wood');
  }
  for(let s of [-1,1])B(1.41*s,.629,0,.069,1.24,1.67,mesh);
}

function spoil(g,x,z,R,H){
  const p=(j,s,y)=>{
    const a=j*Math.PI/6,r=R*s*(.94+.1*Math.sin(3*a+x));
    return [x+r*Math.cos(a),g.ground(x,z)+y*(1+.151*Math.sin(a*4+z)),z+r*Math.sin(a)*.8];
  };
  for(let j=0;j<12;j++){
    const a=p(j,.32,H),b=p(j+1,.32,H);
    g.quad([p(j,1,-.43),p(j+1,1,-.43),b,a],'#786b5b','stone');
    g.tri([a,b,p(0,0,H*1.1)],'#8e7d69','stone');
  }
}

// Ross Drive excavation. Dark tracks, glazed cab, articulated stick,
// hydraulic rods and a steel bucket rather than a finished tower.
function digger(g,x,z,yaw,col){
  const {B,A}=local(g,x,z,yaw),dark='#282e31';
  for(const s of [-1,1]){
    B(0,.39,s*1.16,4.52,.78,.74,dark);
    B(0,.41,s*1.54,3.88,.44,.03,steel);
    for(let k=-2;k<=2;k++)B(.89*k,.42,s*1.57,.52,.38,.038,dark);
    for(let t=-2.11;t<=2.2;t+=.29)B(t,.82,s*1.16,.195,.11,.76,mesh);
  }
  B(-.46,1.13,0,4.57,.57,2.8,dark);
  B(-1.46,1.9,0,2.69,1.18,2.69,col);
  B(-1.71,2.53,0,1.86,.119,2.33,dark);
  for(let k=0;k<8;k++)B(-1.28+k*.109,1.93,1.35,.062,.67,.034,mesh);
  B(.82,2.27,1,1.81,1.86,1.21,dark);
  B(.82,2.44,1,1.85,1.29,1.25,'#56707a','darkglass');
  for(const u of [-.05,1,1.67])B(u,2.3,1,.061,1.7,1.28,dark);
  B(.82,3.23,1,2.03,.11,1.33,col);
  B(0,3.41,1,.19,.25,.19,'#ffb237','light');
  const a=[.66,1.49],b=[3.47,4.76],c=[6.41,5.47],d=[5.85,1.19];
  for(const [u,v,w] of [[a,b,.71],[b,c,.52],[c,d,.41]])A(u,v,.54,col,w);
  A([2,1.32],[3.81,4.33],.23,steel);
  A([3,5.15],[6.69,6.14],.16,white);
  A([6.69,6.14],d,.24,col);
  A([6.61,4.91],[6.49,1.43],.13,white);
  B(5.86,.87,0,1.05,1.14,1.53,mesh);
  B(5.34,.31,0,1.65,.23,1.56,steel);
  for(let t=-.62;t<.71;t+=.31)B(4.47,.24,t,.46,.16,.14,dark);
}

// Paired white lattice cranes visible from Lower Mall in November 2026.
function crane(g,x,z,yaw,H,col){
  const {B,A}=local(g,x,z,yaw);
  B(0,.36,0,4.6,1.3,4.6,'#b4afa5','concrete');
  for(const s of [-1,1]){
    for(const t of [-1,1])B(s,H/2,t,.17,H,.17,white);
    for(let i=0;i<16;i++){
      const y=H*i/16,b=H*(i+1)/16,k=i%2?1:-1;
      A([k,y,s],[-k,b,s],.097,white);
      A([s,y,-k],[s,b,k],.097,white);
    }
    B(12,H,s*.77,53,.25,.23,col);
    for(let i=0;i<26;i++){
      const a=2*i-13.5;
      A([a-1,H,s*.77],[a,H+1.54],.101,col);
      A([a+1,H,s*.77],[a,H+1.54],.101,col);
    }
  }
  B(12,H+1.54,0,53,.18,.18,col);
  B(0,H-.56,0,4.22,1.13,3,'#385983');
  B(1.83,H+.38,1.84,1.7,2.38,1.64,white);
  B(1.86,H+.66,1.85,1.75,1.41,1.69,'#496579','darkglass');
  for(let j=0;j<5;j++)B(-13.63+j*.74,H-.91,0,.69,2.47,1.66,steel,'concrete');
  for(const u of [-1.07,1.07])A([u,H],[0,H+6.13],.25,col);
  for(const u of [-13,23,35])A([u,H+1.57],[0,H+6.13],.057,mesh);
  A([19,H],[19,H-16],.066,mesh);
  B(19,H-16,0,.48,.81,.45,yellow);
  B(0,H+6.2,0,.32,.31,.32,'#ff471c','light');
}

function stem(g,x,z,yaw,n){
  const {B}=local(g,x,z,yaw);
  B(0,.6,0,n*2,1.39,.6,'#aaa49b','concrete');
  for(let i=0;i<n;i++){
    const t=i*2-n+1;
    B(t,1.41,0,1.15,.33,1.3,'#b5aca0','concrete');
    for(const u of [-.27,.27])for(const d of [-.27,.27])B(t+u,2.52,d,.068,2.27,.068,rust);
    for(let k=0;k<5;k++)B(t,1.84+k*.37,0,.61,.064,.61,steel);
  }
}

export function precinct(g,b){
  const r=b[3][0],id=b[6],k=ringId(r);
  if(id==='VBL10458'){verge(g);return;}
  if(id==='VBL10449')return;
  pad(g,r);
  enclose(g,r,id==='VBL10462'?'#294556':id==='VBL10451'?null:'#bbbdb6');
  switch(id){
    case 'VBL10462':
      trailer(g,65,21,.486,mesh,true);trailer(g,70.63,18.03,.486,mesh,true);
      for(let i=0;i<5;i++)pile(g,79+i*3.1,14-i*1.57,2.06);
      stem(g,85,23,.485,6);stem(g,62,35,.485,4);break;
    case 'VBL10463':
      digger(g,-744,550,-1.08,yellow);spoil(g,-733,568,5,2.61);break;
    case 'VBL10464':
      crane(g,-695,581,.49,37,white);stem(g,-716,593,.49,5);break;
    case 'VBL10465':
      stem(g,-721,523,.49,8);pile(g,-699,510,.48);pile(g,-698,513,.48);break;
    case 'VBL10466':
      stem(g,-590,532,-1.08,7);pile(g,-595,519,.5);break;
    case 'VBL10467':
      crane(g,-638,566,.52,44,yellow);stem(g,-623,559,.49,5);break;
    case 'VBL10469':
      trailer(g,-617,503,.49,white,true);spoil(g,-615,516,4.6,2.44);break;
    case 'VBL10451':
      digger(g,912,1781,-1.18,'#e96730');digger(g,925,1805,1.95,yellow);
      spoil(g,914,1795,5.84,3.78);spoil(g,921,1800,3.21,1.51);
      spoil(g,910,1792,3.36,1.82);spoil(g,915,1790,3.37,1.45);
      pile(g,906,1769,-.68);pile(g,906,1772,-.68);break;
    case 'VBL10452':
      if(k===3081435521){trailer(g,919,1754,-.698,'#b74031');pile(g,930,1763,-.698);}
      else {trailer(g,955,1804,-1.33,'#b74031');pile(g,949,1787,-1.133);}
      break;
    case 'VBL10459':
      trailer(g,1091,1763,1.78,steel,true);spoil(g,1107,1761,5.53,2.81);
      spoil(g,1104,1763,3.41,1.52);pile(g,1096,1756,.21);pile(g,1100,1754,.21);
      pile(g,1103,1769,.23);pile(g,1098,1770,.23);break;
    case 'VBL10460':
      for(let i=0;i<5;i++)pile(g,1084+i*4.5,1727-i*.93,.208);
      trailer(g,1089,1734,.208,steel);break;
    case 'VBL10461':
      if(k===2216535114)pile(g,1144.3,1729,1.779);
      if(k===2917603627)spoil(g,1156,1713,5.67,2.24);
      if(k===1312277890)for(let i=0;i<4;i++)pile(g,1119+i*5.3,1719-i*1.12,.209);
      if(k===2096366218){pile(g,1133,1760,.215);trailer(g,1152,1748,.882,mesh);}
  }
}
