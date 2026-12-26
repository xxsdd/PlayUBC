// Norma Rose Point. The vaulted hall has its own grid, independent of
// the fan of two-storey classroom wings and the changing site level.
import {elevation,ribbon,lobbyDoors,streetFixtures} from './survey-faces.js';
import {ShapeUtils,Vector2} from 'three';
const zinc='#a6acaf',frame='#3c474b',ash='#817d72',cream='#dad9cf';
export function schoolObstacles(b){
  const hall=elevation({base:0},b[3][0],9),porch=elevation({base:0},b[3][0],11);
  return [...b[3],...streetFixtures(hall,[[-14,3,.14,.14],[26,3,.14,.14]]),
    ...streetFixtures(porch,[-1,1].map(s=>[porch.L/2+s*3.73,2.62,.29,.26]))];
}

function forecourt(g,f){
  const pt=(u,d)=>f.at(u,f.grade(u,d)+.042,d);
  for(let u=-18;u<43;u++){
    const lane=u>=-9&&u< -4,edge=u>=29||u< -12;
    const end=lane?46:edge?4:u<1?14:10;
    for(let d=u<0||u>=24?-5:0;d<end;d++){
      const color=d===9||d===3||u===-9||u===-5?'#918d87':'#bab8b0';
      g.quad([pt(u,d),pt(u,d+1),pt(u+1,d+1),pt(u+1,d)],color,'concrete');
    }
  }
  for(const u of [-14,26]){
    const y=f.grade(u,3);
    f.box(u,y+1.94,3,.107,3.92,.107,frame);
    f.box(u,y+3.95,3,.89,.129,.46,frame);
    f.box(u,y+3.876,3,.77,.045,.39,'#fff0d9','light');
  }
}

function vault(g,f){
  const c=f.L/2,seg=26;
  const at=(i,d,h=0)=>{
    const t=(i/seg-.5)*2;
    return f.at(c+13.55*t,11.29-6.27*t*t-1.84*t**6+h,d);
  };
  for(let i=0;i<seg;i++){
    g.quad([at(i,1.98),at(i+1,1.98),at(i+1,-33.6),at(i,-33.6)],zinc,'metal');
    g.quad([at(i,1.97,-.34),at(i+1,1.97,-.34),at(i+1,.04,-.34),at(i,.04,-.34)],'#90603c','wood');
    for(const d of [1.98,-33.6]){
      g.quad([at(i,d),at(i+1,d),at(i+1,d,-.38),at(i,d,-.38)],cream,'metal');
      const a=at(i,d<0?d:.042,-.19),b=at(i+1,d<0?d:.042,-.19);
      const base=p=>[p[0],g.base+(d<0?2.71:2.53),p[2]];
      g.quad([base(a),base(b),b,a],d<0?'#92928c':'#638393',d<0?'metal':'glass');
    }
    g.beam(at(i,.97,-.32),at(i+1,.97,-.32),.19,.28,'#82512e','wood');
    g.beam(at(i,2,-.345),at(i+1,2,-.345),.05,.081,frame);
    g.beam(at(i,2,.018),at(i,-33.6,.018),.042,.059,silverGrey);
    const top=at(i,.09,-.27);
    g.beam([top[0],g.base+2.53,top[2]],top,.072,.115,frame);
  }
  for(const s of [-1,1]){
    f.jamb(c+s*13.55,2.57,3.19,-33.6,1.98,zinc);
    f.jamb(c+s*11.98,2.46,4.91,-4.53,.045,frame);
    const u=s===1?f.L-.23:.23,y=f.grade(u,.13);
    f.box(u,(y+4.42)/2,.19,.41,4.42-y,.47,frame);
    f.box(u,y+.44,.23,.5,1.03,.57,'#99958b','concrete');
  }
  for(const [y,w] of [[4.1,24.7],[5.88,22.5],[7.59,19.41],[9.33,13.8]])
    f.box(c,y,.119,w,.087,.11,frame);
  f.box(c,3.03,.26,f.L+.1,1.02,.45,'#754a32','wood');
  f.box(c,3.58,.74,f.L+.39,.185,1.64,frame);
  f.box(c,2.48,.55,f.L+.22,.12,1.16,silverGrey);
  f.panel(0,f.L,-4,2.8,0,frame);
  for(let i=0;i<6;i++){
    const m=(i+.5)*f.L/6,y=f.grade(m,.1);
    ribbon(f,m-1.77,m+1.77,y+.21,2.44,.086,1.07,i,frame);
    f.box(m,1.01,.14,3.56,.084,.104,frame);
    f.box(m,2.39,.94,.74,.05,.12,'#ffdea8','light');
    if(i===2||i===3)lobbyDoors(g,f,m,y,.2,frame);
  }
}
const silverGrey='#858f96';
export function school(g,b){
  const r=b[3][0];
  // Stop the flat cap at the classroom line. Its original projection
  // would cut through the glazing on both sides of the vaulted end.
  const roof=r.filter((_,i)=>i!==9&&i!==10);
  for(const face of ShapeUtils.triangulateShape(roof.map(p=>new Vector2(...p)),[]))
    g.tri(face.map(i=>[roof[i][0],g.base+6.6,roof[i][1]]),'#9e9b92','concrete');
  for(let i=0;i<r.length;i++){
    const f=elevation(g,r,i),L=f.L;
    if(i===9){vault(g,f);forecourt(g,f);continue}
    if(i===8||i===10){
      f.panel(0,L,-4.89,4.23,0,frame);
      ribbon(f,.18,L-.18,-1.12,3.15,.068,1.09,i,frame);
      continue;
    }
    f.panel(0,L,-6.9,6.62,0,i%4===0?'#959686':ash,'concrete');
    f.box(L/2,6.56,.28,L+.23,.23,.74,cream);
    if(L<3.5)continue;
    const n=Math.max(1,Math.round(L/5.81));
    for(let j=0;j<n;j++){
      const w=L/n,m=(j+.5)*w,l=m-w*.5+.26,h=m+w*.5-.26,y=f.grade(m,.1);
      f.panel(l-.23,h+.23,y+.1,2.07,.024,j%2?'#b8b5a6':'#d2d0bf','stone');
      f.panel(l-.21,h+.21,2.12,3.39,.021,['#867963','#878e7a','#805849'][(j+i)%3]);
      f.box(l-.22,1.21,.04,.176,10.53,.26,cream,'concrete');
      ribbon(f,l,h,y+.65,1.59,.089,1.11,i+j,frame);
      ribbon(f,l,h,3.39,5.54,.083,1.03,i+j+5,frame);
      for(const t of [1.64,3.37,5.56])f.box(m,t,.192,w-.32,.125,.44,cream);
      f.panel(l,h,4.96,5.05,.114,frame);
    }
    if(i>=3&&i<=18){
      f.box(L/2,6.09,.75,L+.47,.21,1.54,frame);
      f.box(L/2,6.18,1.53,L+.47,.15,.18,zinc);
    }
    if(i===11){
      const m=L/2,y=f.grade(m,1);
      lobbyDoors(g,f,m,y,.26,frame);
      for(const s of [-1,1]){
        const u=m+s*3.73;
        for(const a of [-1,1])g.beam(f.at(u,f.grade(u,2.62),2.62),f.at(u+a*.83,2.86,2.68),.15,.16,frame);
        g.beam(f.at(u,2.33,0),f.at(u,3.17,4.16),.22,.31,frame);
        f.box(u,2.53,1.34,1.72,.05,.16,'#ffebcf','light');
      }
      for(let j=0;j<6;j++){
        const x=m-4.92+1.64*j;
        g.quad([f.at(x,2.53,0),f.at(x+1.63,2.53,0),f.at(x+1.63,3.38,4.19),f.at(x,3.38,4.19)],'#b48153','wood');
      }
      f.box(m,3.33,4.18,9.91,.23,.15,zinc);
    }
  }
  for(const [x,z] of [[1069,629],[1069,644],[1090,644],[1080,637],[1052,630]]){
    g.box([x,g.base+7.16,z],[7.85,1.16,6.42],'#667e80','darkglass');
    g.box([x,g.base+7.81,z],[8.43,.27,7.14],'#925d4b','metal');
    g.box([x,g.base+7.96,z],[7.32,.12,6.07],'#aba99f','metal');
  }
}
