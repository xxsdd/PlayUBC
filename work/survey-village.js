// University Boulevard. The shop front and the upper residence have
// different axes. Use the 2025 roof corners for the second frame.
import {elevation,ribbon,lobbyDoors,streetFixtures} from './survey-faces.js';
const slate='#383c40',pearl='#dcded9',silver='#abb6b9',ash='#8b8980',amber='#ae6a28';

function rail(f,l,r,y,d){
  f.panel(l,r,y+.06,y+.96,d,'#97b5bc','poolglass');
  f.box((l+r)/2,y+.99,d,r-l,.053,.057,slate);
  const count=Math.ceil((r-l)/1.24);
  for(let i=0;i<=count;i++)f.box(l+(r-l)*i/count,y+.5,d,.04,1,.049,slate);
  for(const x of [l,r]){
    f.jamb(x,y+.08,y+.96,.04,d,'#89a6ab','poolglass');
    f.box(x,y+.99,d/2,.053,.055,d,slate);
  }
}

function tower(g,r,secondary){
  const f=elevation(g,r,secondary?6:5),x=secondary?10.15:4.08,z=secondary?-.42:-3.95;
  const w=secondary?44.92:45.8,depth=secondary?16.27:19.83;
  const pt=(u,d)=>{const [a,,b]=f.at(u,0,d);return [a,b]};
  const corners=[pt(x,z),pt(x+w,z),pt(x+w,z-depth),pt(x,z-depth)];
  for(let j=0;j<4;j++){
    const a=elevation(g,corners,j),L=a.L,ends=j%2;
    a.panel(0,L,4.01,17.29,0,pearl,'concrete');
    a.box(L/2,17.29,.04,L+.19,.15,.39,silver);
    if(ends){
      for(let k=0;k<4;k++){
        const y=4.81+3.04*k;
        for(const u of [2.43,L-2.43])ribbon(a,u-.96,u+.96,y,y+1.66,.057,.93,j+k,pearl);
      }
      for(let u=1.1;u<L;u+=1.1)a.panel(u-.012,u+.012,4.2,17.19,.014,'#b3b7b6');
      continue;
    }
    const m=L/2;
    for(const [l,h] of [[2.78,7.02],[m-7.76,m+7.76],[L-7.02,L-2.78]]){
      a.box((l+h)/2,10.75,.115,h-l,13.31,.31,slate);
      a.box((l+h)/2,17.49,.195,h-l+.13,.092,.53,ash);
    }
    a.box(m,16.16,.65,L+1.65,.17,1.64,pearl);
    for(let k=0;k<4;k++){
      const floor=4.13+k*3.04;
      a.panel(.04,L-.04,floor+.063,floor+.102,.29,ash);
      for(const s of [-1,1]){
        const t=n=>s<0?n:L-n;
        const unit=(u,width,h=2.16,sill=.24,d=.335)=>{
          const c=t(u);
          ribbon(a,c-width/2,c+width/2,floor+sill,floor+sill+h,d,width/2,Math.round(u+6*k),'#474f53');
        };
        unit(1.43,1.81,1.47,.83,.067);unit(5.03,3.13);
        unit(8.72,2.65,2.24,.12,.066);unit(12.8,2.23,1.57,.78,.066);
        unit(m-5.8,2.74);unit(m-1.76,1.77,1.92,.43);
        a.box(t(m-1.76),floor+.41,.371,1.86,.173,.14,'#ac402b');
        const l=t(s<0?7.06:m-7.86),h=t(s<0?m-7.86:7.06);
        if(k||j===0){
          a.box((l+h)/2,floor,1.02,h-l+.2,.18,2.12,silver,'concrete');
          rail(a,l,h,floor+.08,1.968);
          if(k%3===1){
            a.box(l+.66,floor+.35,1.45,.64,.5,.56,amber,'wood');
            a.box(l+.66,floor+.74,1.45,.69,.34,.59,'#536747','boxwood');
          }
        }
      }
    }
    if(j===2){
      a.box(m,4.03,1.67,L-5,.33,3.51,pearl,'concrete');
      rail(a,2.67,L-2.67,4.19,3.31);
      for(const u of [m-7.86,m,m+7.86])a.jamb(u,4.21,5.44,.17,3.32,slate);
    }
  }
  f.box(x+w/2,17.05,z-depth/2,w,.27,depth,'#89867c','concrete');
  f.box(x+w*.47,17.74,z-depth*.42,5.15,1.24,3.82,'#bdbeb6');
  for(let k=0;k<3;k++)f.box(x+17.2+k*1.47,17.54,z-depth*.63,1.15,.88,1.26,ash);
  const u=secondary?x+w-2.16:x-1.42,v=z-depth*.61;
  f.box(u,8.36,v,6.48,21.99,8.95,'#b74829');
  for(const s of [-1,1]){
    for(let y=1.6;y<19.26;y+=1.42)f.box(u,y,v+s*4.49,6.47,.039,.048,'#873821');
    for(let j=-2;j<3;j++)f.box(u+j*1.24,9.8,v+s*4.49,.035,18.88,.045,'#873821');
    f.box(u+3.26*s,10.49,v,.051,14.13,.87,'#6c909f','glass');
  }
  f.box(u,19.4,v,6.7,.17,9.11,pearl);
}

// The DEM drops by two metres across the glass room. Step the floor
// behind the mullions; a single sill would leave its east end in midair.
function sunroom(g,a){
  const l=.61*a.L,h=.973*a.L,w=(h-l)/7;
  for(let i=0;i<7;i++){
    const x=l+i*w,m=x+w/2,b=a.grade(m,2.82)+.27;
    a.box(m,b-.49,1.46,w,.98,2.87,'#878780','concrete');
    a.panel(x,x+w,b,2.13,2.82,'#82adbb','skyglass');
    for(const u of [x,x+w/2]){
      a.box(u,(b+2.14)/2,2.89,u===x?.12:.047,2.14-b,.135,silver);
      a.box(u,2.23,1.55,.053,.085,3.17,silver);
    }
    a.box(m,b+.85,2.89,w,.051,.1,silver);
    a.box(m,1.44,2.89,w,.11,.16,silver);
    a.box(m,b+.38,1.56,.12,.76,.12,slate);
    a.box(m,b+.79,1.56,1.06,.065,.76,amber,'wood');
    for(const s of [-1,1]){
      a.box(m+s*.84,b+.22,1.54,.45,.44,.49,'#594c42','wood');
      a.box(m+s*1.04,b+.65,1.54,.059,.54,.49,'#725338','wood');
    }
    a.box(m,2.04,1.48,.76,.076,.19,'#fff1cb','light');
    if(i===0||i===6)a.jamb(i?h:l,b,2.12,0,2.85,'#93abaf','skyglass');
  }
  const end=a.grade(h,2.82);
  a.box(h,(end+2.14)/2,2.89,.11,2.14-end,.135,silver);
  a.box((h+l)/2,2.16,1.53,h-l+.21,.114,3.1,silver);
}

const beds=[[18.5,8.1,4.72,1.95],[57.8,13.7,2.27,4.12]];
function border([u,d,w,h]){
  return Array.from({length:20},(_,j)=>{
    const t=j*Math.PI/10;
    return [u+w*Math.cos(t),d+h*Math.sin(t)];
  });
}

function plaza(g,f){
  // Give adjacent tiles identical boundary vertices, including the
  // alternating pale and dark zigzags across the middle of the plaza.
  const p=(u,d,h=.046)=>f.at(u,f.grade(u,d)+h,d);
  function shrub(u,d,r,h,seed){
    const v=(j,radius,y)=>{
      const t=j*Math.PI/4,k=radius*r*(1+.13*Math.sin(3*t+seed));
      return p(u+k*Math.cos(t),d+k*Math.sin(t),y+.06*Math.cos(seed+2*t));
    };
    for(let j=0;j<8;j++){
      const a=v(j,.94,.37),b=v(j+1,.94,.37),c=v(j,.8,.38+h*.66),e=v(j+1,.8,.38+h*.66);
      g.quad([a,c,e,b],seed%2?'#537031':'#3e5e24','boxwood');
      g.tri([c,p(u,d,.38+h),e],seed%3?'#749448':'#66813b','boxwood');
    }
  }
  for(let i=-3;i<65;i++){
    const n=Math.max(11,Math.ceil(.47*i+3.6));
    for(let j=0;j<n;j++){
      const band=j>=6&&j<15&&i>=27&&i<49;
      const x=(i-27)%6;
      const a=Math.min(x,6-x),b=Math.min(x+1,5-x);
      const shade=k=>!band?'#b2a49a':['#dbd7c9','#938e89','#837f7b','#c1bbb0'][(j+k)%4];
      const A=p(i,j),B=p(i+1,j),C=p(i+1,j+1),D=p(i,j+1);
      if(!band)g.quad([A,D,C,B],j<2?'#807672':shade(0),'pavers');
      else if(a<b){
        g.tri([A,D,C],shade(a),'pavers');g.tri([A,C,B],shade(a+1),'pavers');
      }else{
        g.tri([A,D,B],shade(b+1),'pavers');g.tri([D,C,B],shade(b),'pavers');
      }
    }
  }
  for(const bed of beds){
    const [u,d,w,h]=bed,ring=border(bed);
    for(let j=0;j<ring.length;j++){
      const [x,z]=ring[j],[t,v]=ring[(j+1)%ring.length];
      g.quad([p(x,z,0),p(t,v,0),p(t,v,.48),p(x,z,.48)],'#925937','wood');
      g.beam(p(x,z,.49),p(t,v,.49),.51,.095,'#ae7045','wood');
      g.tri([p(u,d,.38),p(t,v,.38),p(x,z,.38)],'#4d4934','matte');
      const a=u+(x-u)*.64,b=d+(z-d)*.64;
      shrub(a,b,.7+.11*Math.cos(j),.85+.28*Math.sin(j*2.4),j);
    }
    for(let i=-1;i<=1;i++)shrub(u+(w>h?i:0),d+(w<h?i:0),1.32,1.91-.68*Math.abs(i),8+i);
  }
}

function market(g,r,side){
  for(let i=0;i<r.length;i++){
    const a=elevation(g,r,i),L=a.L;
    a.panel(0,L,-4.89,4.05,0,i===1?amber:'#969588','concrete');
    a.box(L/2,4.06,.11,L+.4,.24,.46,slate);
    if(i!==1){
      if(L>9)ribbon(a,.63,L-.63,.57,2.87,.064,1.6,i,slate);
      continue;
    }
    // Deep timber canopy with independent seams above the shop glazing.
    const n=12,w=L/n;
    for(let j=0;j<n;j++){
      const x=j*w,m=x+w*.5,y=a.grade(m,.19)+.071;
      a.box(x+.16,(y+3.65)/2,.71,.32,3.65-y,.36,'#cd8a42','wood');
      a.box(x+.16,y+.14,.71,.38,.98,.45,'#979896','concrete');
      a.box(x+.16,3.48,1.14,.36,.47,2.88,'#bd7735','wood');
      if(side||j<3||j>6||j===4)ribbon(a,x+.34,x+w-.036,y+.24,3.08,.104,1.18,j,'#596065',j%3===1);
      else {
        a.box(m,1.52,.125,2.76,.47,.15,'#342f27','wood');
        a.box(m,1.8,.225,2.82,.048,.096,'#ffdc9e','light');
        for(let k=-3;k<=3;k++)a.box(m+k*.35,1.52,.219,.031,.43,.049,amber,'wood');
      }
      a.panel(x+.35,x+w-.06,1.82,1.903,.15,slate);
      if(j===2||j===4||j===10){
        lobbyDoors(g,a,m,y,.18);
        a.box(m,3.23,.672,1.65,.059,.189,'#fff0d3','light');
      }
    }
    a.box(L/2,3.81,1.24,L+.66,.24,2.75,'#856041','wood');
    a.box(L/2,3.96,2.52,L+.69,.35,.29,slate);
    for(let u=.25;u<L;u+=.51)a.box(u,4.11,2.02,.035,.061,1.23,ash);
    if(!side){sunroom(g,a);plaza(g,a)}
  }
  tower(g,r,side);
}

export function village(g,b){market(g,b[3][0],b[6]==='way/1130828891')}

export function villageObstacles(b){
  const f=elevation({base:0},b[3][0],1);
  const posts=streetFixtures(f,Array.from({length:12},(_,j)=>[j*f.L/12+.16,.71,.38,.45]));
  if(b[6]==='way/1130828891')return [...b[3],...posts];
  const pt=([u,d])=>{const [x,,z]=f.at(u,0,d);return [x,z]};
  const l=.61*f.L,h=.973*f.L;
  return [...b[3],...posts,[[l,0],[h,0],[h,2.91],[l,2.91]].map(pt),...beds.map(bed=>border(bed).map(pt))];
}
