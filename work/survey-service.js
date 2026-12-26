import {elevation,streetFixtures,ribbon} from './survey-faces.js';
import {pitched} from './survey-field.js';

// Local lengths in metres, referenced to the first edge. The height
// datum is the ground near the centre, not the highest corner of a slope.
const iron='#494e4d',sill='#94918a',chalk='#d4d2c8',trim='#c5c7c0';
const pads={
  VBL10203:[[2.73,-4.43,3.63,3.86],[2.58,-8.18,2.24,3.45]],
  VBL10123:[[9.1,-10.33,5.97,2.45],[2.96,-10.86,5.94,2.44]]
};
export function serviceObstacles(b){
  const id=b[6],r=b[3][0],f=elevation({base:0},r,0);
  if(id==='VBL10179')return [];
  const separate=streetFixtures(f,pads[id]);
  return id==='VBL10123'?[r,...separate]:separate;
}

function wall(f,t,base,color,kind='metal',pitch=.62){
  const m=f.L/2,n=Math.round(f.L/pitch),low=Math.min(base-.5,f.grade(0),f.grade(f.L))-.41;
  f.panel(0,f.L,low,t,0,color,kind);
  f.panel(0,f.L,low,base,.016,sill,'concrete');
  f.box(m,base+.04,.023,f.L,.069,.06,iron);
  for(let j=1;j<n;j++)f.panel(j*f.L/n-.012,j*f.L/n+.012,base+.07,t,.018,kind==='wood'?'#8d7d67':'#777b78',kind);
  for(const x of [.067,f.L-.067])f.box(x,(t+base)/2,.028,.137,t-base,.123,trim);
  f.box(m,t-.099,.054,f.L+.1,.187,.164,iron);
}
function loading(f,m,w,h,d=.092){
  const y=f.grade(m)+.025;
  f.panel(m-w/2,m+w/2,y,h,d,iron);
  const n=Math.ceil((h-y)/.47);
  for(let j=0;j<n;j++){
    const y0=y+j*(h-y)/n;
    f.panel(m-w/2+.071,m+w/2-.071,y0+.028,y0+(h-y)/n,d+.022,j%3?'#abb1af':'#b2b7b3');
    if(j===3)ribbon(f,m-w*.41,m+w*.41,y0+.061,y0+.32,d+.064,.7,2,iron);
  }
  for(const s of [-1,1])f.box(m+s*w/2,(h+y)/2,d+.065,.135,h-y,.185,iron);
  f.box(m,h+.071,d+.083,w+.2,.146,.22,iron);
  f.box(m,h+.169,d+.138,.72,.056,.15,'#ffefc4','light');
}
function small(f,u,d,w,l,h,c){
  const y=f.grade(u,d),top=y+h;
  f.box(u,y+(h-1)/2,d,w,h+1,l,c);
  f.box(u,top,d,w+.12,.138,l+.12,iron);
  f.box(u,top+.08,d,w+.08,.058,l+.08,c);
  for(const s of [-1,1]){
    for(const side of [-1,1])f.box(u+s*(w/2-.054),y+(h-.5)/2,d+side*l/2,.122,h+.5,.07,iron);
    for(let x=-w/2+.23;x<w/2-.12;x+=.245)f.box(u+x,y+(h-.38)/2,d+s*l/2,.055,h+.19,.046,c);
    for(let a=-l/2+.28;a<l/2-.13;a+=.256)f.box(u+s*w/2,y+(h-.38)/2,d+a,.044,h+.19,.061,c);
  }
}
function shed(g,b,faces,e,rise,roof,cap,panels,seam){
  const f=faces[0],bed=f.grade(f.L/2,-faces[1].L/2),y=bed+e,t=y+rise;
  for(const [j,side]of faces.entries()){
    const m=side.L/2;
    wall(side,y,bed+.42,panels);
    if(j%2){
      g.tri([side.at(0,y),side.at(side.L,y),side.at(m,t)],panels,'metal');
      for(let u=.4;u<side.L-.4;u+=.4)side.panel(u-.014,u+.014,y,y+rise*(1-Math.abs(1-u/m)),.019,trim);
    }
  }
  pitched(g,faces,t,rise,.178,roof,cap,seam);
  if(b[6]==='VBL10192'){
    for(const j of [0,2]){
      const wall=faces[j];
      for(let k=0;k<=5;k++)wall.box(.55+k*(f.L-1.1)/5,(y+bed)/2,.103,.268,e,.25,'#bcbab1','concrete');
    }
  }else if(b[6]==='VBL10123'){
    for(const [j,v] of pads[b[6]].entries())small(f,...v,2.54,j?'#51788f':'#718796');
    loading(faces[1],faces[1].L/2,3.63,bed+3.51);
  }else{
    for(const j of [0,2])for(let k=1;k<5;k++)faces[j].box(f.L*k/5,bed+e/2,.092,.19,e,.192,iron);
    loading(faces[3],faces[3].L/2,5.92,bed+4.66);
  }
}

// Two hip ridges at right angles. Their eave levels differ by about 1.35 m.
function station(g,faces){
  const f=faces[0],base=f.grade(-3,-3);
  const hip=(l,r,a,b,y,h)=>{
    const mid=(l+r)/2,side=(a+b)/2,c='#51433f',edge='#352f2e';
    const p=[[l,b],[r,b],[r,a],[l,a]].map(([u,d])=>f.at(u,base+y,d));
    const d=Math.min((r-l)/2,(b-a)/2);
    const A=f.at(Math.min(mid,l+d),base+h,Math.min(side,a+d));
    const B=f.at(Math.max(mid,r-d),base+h,Math.max(side,b-d));
    const across=r-l>b-a;
    for(let j=0;j<4;j++){
      const m=p[j],n=p[(j+1)%4],peak=(across?j===0||j===1:j===0||j===3)?B:A;
      if((j%2===0)===across)g.quad([m,n,peak,peak===A?B:A],c,'stone');
      else g.tri([m,n,peak],c,'stone');
      g.beam(m,n,.148,.165,edge,'wood');
      g.beam(n,peak,.089,.077,c,'metal');
    }
    g.beam(A,B,.14,.103,edge);
    f.box(mid,base+y-.086,side,r-l,.154,b-a,'#837265','wood');
  };
  hip(-9.04,6.75,-10.55,.32,3.96,6.24);
  hip(-14.65,-6.06,-6.12,8.96,2.62,4.37);
  hip(-8.84,.26,-4.74,3.84,2.63,4.39);
  for(const [j,side]of faces.entries()){
    const upper=j<=2||j===3;
    wall(side,base+(upper?3.91:2.58),base+.27,'#c9bba4','wood',.29);
    if([2,5,6,7,8].includes(j)){
      const n=Math.ceil(side.L/4.2);
      for(let k=0;k<n;k++){
        const u=(k+.5)*side.L/n;
        ribbon(side,u-.85,u+.85,base+.97,base+2.11,.069,.58,k,iron);
        side.box(u,base+.946,.09,1.85,.078,.17,trim);
        side.box(u,base+2.169,.095,1.84,.114,.168,iron);
      }
    }
  }
  for(const u of [2.59,7.62])loading(faces[1],u,4.01,base+3.45);
  const entry=faces[9],m=entry.L*.48,y=entry.grade(m);
  entry.panel(m-.67,m+.67,y,base+2.21,.07,iron);
  entry.panel(m-.54,m+.54,y+.08,base+2.12,.093,'#5d685f');
  entry.panel(m-.42,m+.42,base+.92,base+1.99,.112,'#7c999d','warmglass');
  entry.box(m+.45,base+.85,.153,.035,.38,.068,trim);
  entry.box(m,base+2.28,.49,2.19,.13,1.06,iron);
  entry.box(m,base+2.195,.51,.52,.041,.177,'#ffde9a','light');
  entry.box(m,y+.018,.415,1.73,.108,.86,sill,'concrete');
  for(const [u,d]of [[.5,-7.4],[-5.2,-6.3],[-3.3,-3.4]]){
    const top=base+6.24-.42*Math.abs(d+5.1)+.4;
    f.box(u,top-.45,d,.32,.9,.32,iron);
    f.box(u,top,d,.45,.129,.45,trim);
  }
}
function laboratory(faces){
  const f=faces[0],y=f.grade(9.3,-7.6),h=y+5.36;
  for(const [j,side]of faces.entries()){
    wall(side,h,y+.9,'#c0bcb1','concrete',1.42);
    side.box(side.L/2,h+.162,0,side.L+.076,.36,.18,iron);
    side.box(side.L/2,h+.35,0,side.L+.18,.066,.28,trim);
    if(j===2)loading(side,side.L/2,3.73,y+3.68);
    if(j===0||j===3){
      for(let i=0;i<3;i++){
        const u=(i+.5)*side.L/3;
        ribbon(side,u-1.64,u+1.64,y+3.78,y+4.65,.059,1.1,i);
        side.box(u,y+3.74,.065,3.38,.105,.16,iron);
      }
    }
  }
  f.box(9.3,h-.081,-7.63,18.58,.162,15.23,'#dddcd4','concrete');
  for(let u=.57;u<18.54;u+=.67)f.box(u,h+.008,-7.61,.032,.02,14.92,trim);
  for(const [u,d,w,l,t]of [[14.8,-5.2,.52,.54,.83],[6.9,-3.1,.46,.46,.72],[1.9,-12.6,.72,.41,.51],[4.1,-5.3,.91,.62,.55],[16.3,-2.1,1.71,.88,1.07]]){
    f.box(u,h+t/2,d,w,t,l,iron);
    f.box(u,h+t,d,w+.18,.147,l+.19,trim);
  }
}
export function service(g,b){
  const ring=b[3][0],faces=ring.map((_,j)=>elevation(g,ring,j)),f=faces[0];
  switch(b[6]){
    case 'VBL10192':return shed(g,b,faces,3.79,.48,'#d8d8d1','#ebeae0','#bbb9b0',.54);
    case 'VBL10123':return shed(g,b,faces,4.25,1.39,'#736761','#9a9390','#aba397',.49);
    case 'VBL10364':return shed(g,b,faces,5.81,1.12,'#b8bab7','#d1d4cf','#949f9a',.46);
    case 'VBL10285':return laboratory(faces);
    case 'VBL10186':return station(g,faces);
    case 'VBL10203':
      for(const [j,v]of pads[b[6]].entries())small(f,...v,j?2.07:3.26,j?'#47585a':'#6b7e78');
      break;
    case 'VBL10416':{
      const y=f.grade(1.5,-2.1);
      for(const side of faces)wall(side,y+2.75,y+.21,'#a49883','wood',.218);
      for(const s of [-1,1]){
        const edge=1.5+1.69*s;
        g.quad([f.at(edge,y+2.69,.21),f.at(edge,y+2.69,-4.54),f.at(1.5,y+3.29,-4.54),f.at(1.5,y+3.29,.21)],'#665f54','metal');
        for(const d of [.21,-4.54]){
          g.tri([f.at(edge,y+2.69,d),f.at(1.5,y+2.69,d),f.at(1.5,y+3.29,d)],chalk,'wood');
          g.beam(f.at(edge,y+2.67,d),f.at(1.5,y+3.26,d),.124,.119,iron);
        }
      }
      f.box(1.5,y+3.28,-2.16,.16,.106,4.84,iron);
      break;
    }
    case 'VBL10179':{
      // The visible lid is nearly flush with the bank. Follow the terrain
      // mesh to avoid an invisible wall and keep feet on the surface.
      const point=(u,d)=>f.at(u,f.grade(u,d)+.047,d);
      for(let k=0;k<6;k++)for(let j=0;j<8;j++){
        const u=.37+k*.75,d=-2.24-j*.74;
        g.quad([point(u,d),point(u+.75,d),point(u+.75,d-.74),point(u,d-.74)],
          (k*7+j)%3?'#908574':'#968b7a','stone');
      }
    }
  }
}
