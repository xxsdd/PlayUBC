import {elevation} from './survey-faces.js';

// West Mall: KartaView 236732963, right-hand gable. The second shed
// is the pale corrugated one at the left of DP25024 Appendix D, p.3.
// Measured plans and ridge axes come from the 2025 orthophotos.
const coal='#3d454b',edge='#2b343a';

export function pitched(g,sides,H,rise,over,color,seam,pitch){
  const e=H-rise;
  for(const j of [0,2]){
    const f=sides[j],w=(sides[1].L+sides[3].L)*.25;
    const a=-over,b=f.L+over;
    const slant=(u,d,offset=0)=>f.at(u,e-d*rise/w+offset,d);
    // The two pitch faces meet at the ridge, and project beyond both
    // gables. The soffit has a separate finish from the exposed fascia.
    g.quad([slant(a,over),slant(b,over),slant(b,-w-.035),slant(a,-w-.035)],color,'metal');
    const outer=e-over*rise/w;
    f.shelf(a,b,outer-.165,0,over,'#79746d','wood');
    f.box(f.L/2,outer-.083,over,b-a,.198,.114,coal);
    f.box(f.L/2,outer-.129,over+.089,b-a,.124,.146,edge);
    for(const x of [a,b])g.beam(slant(x,over,-.084),slant(x,-w,-.084),.205,.139,coal,'metal');
    const count=Math.round(f.L/pitch);
    for(let i=0;i<count;i++){
      const x=(i+.5)*f.L/count;
      g.beam(slant(x,over,.016),slant(x,-w,.016),.042,.043,seam,'metal');
    }
    for(const u of [.28,f.L-.28]){
      const y=outer-.22;
      f.box(u,(y-1.18)*.5,.127,.09,y+1.18,.12,coal);
      g.beam(f.at(u,y+.044,over+.084),f.at(u,y-.156,.13),.103,.11,coal,'metal');
      for(let z=.29;z<y;z+=1.45)f.box(u,z,.13,.141,.048,.158,edge);
    }
    if(j===0)f.box(f.L*.5,H+.02,-w,b-a+.07,.127,.365,seam);
  }
}

function gables(g,sides,H,rise,wall,base){
  const e=H-rise;
  for(const j of [1,3]){
    const f=sides[j],m=f.L/2;
    g.tri([f.at(0,e),f.at(f.L,e),f.at(m,H)],wall,'metal');
    f.panel(0,f.L,-1.5,e,0,wall);
    f.panel(0,f.L,-1.5,base,.018,'#90918a','concrete');
    for(const u of [.063,f.L-.063])f.box(u,(e+base)/2,.041,.15,e-base,.137,coal);
  }
}

function lapSiding(f,e,rise,base){
  const h=.225;
  for(let i=0,y=base+.018;y<e+rise-.034;y+=h,i++){
    const t=Math.min(e+rise-.02,y+h);
    const l=rise?Math.max(0,(t-e)/rise)*f.L/2:0,r=f.L-l;
    f.panel(l,r,y,t-.017,.042,i%5?'#d6ceaf':'#d2caa9','wood');
    f.shelf(l,r,y,.004,.045,'#8b816b','wood');
  }
}

function westMall(g,b){
  const r=b[3][0],H=b[1],rise=2.51,e=H-rise,base=.23;
  const sides=r.map((_,i)=>elevation(g,r,i));
  gables(g,sides,H,rise,'#a99f84',base);
  for(const j of [1,3])lapSiding(sides[j],e,rise,base);
  for(const j of [0,2]){
    const f=sides[j],L=f.L;
    f.panel(0,L,-1.5,e,0,'#a8a087');
    f.panel(0,L,-1.5,base,.021,'#93928c','concrete');
    lapSiding(f,e,0,base);
    for(let k=0;k<=6;k++)f.box(k*L/6,(e-.21)/2,.064,.139,e-.21,.087,'#bdb69c','wood');
  }
  // The service court is hidden in the old street photo. These three
  // flush, closed panels suggest the scale only, with no openings.
  const f=sides[2];
  for(const k of [0,2,4]){
    const x=(k+.5)*f.L/6,y=f.grade(x)+.035;
    f.panel(x-1.88,x+1.88,y,3.5,.123,edge);
    for(let row=0;row<8;row++){
      const bot=y+row*(3.42-y)/8;
      f.panel(x-1.76,x+1.76,bot+.02,bot+(3.42-y)/8,.14,'#a1a7a4');
    }
    f.box(x,3.54,.179,3.94,.179,.392,coal);
    for(const side of [-1,1])f.box(x+side*1.82,(3.5+y)/2,.149,.126,3.5-y,.215,'#d3d0be');
  }
  pitched(g,sides,H,rise,.405,'#454c53','#5c6165',1.065);
}

function paleShed(g,b){
  const r=b[3][0],H=b[1],rise=1.58,e=H-rise;
  const sides=r.map((_,i)=>elevation(g,r,(i+1)%4));
  gables(g,sides,H,rise,'#c4c7bc',.145);
  for(const j of [0,2]){
    const f=sides[j],L=f.L;
    f.panel(0,L,-1.55,e,0,'#c1c5be');
    f.panel(0,L,-1.52,.145,.025,'#96968e','concrete');
    for(let u=.13;u<L-.11;u+=.206){
      f.panel(u,u+.048,.15,e-.033,.037,'#d6d6cc');
      f.jamb(u,.15,e-.033,0,.037,'#8d9799');
    }
    f.box(L/2,e-.366,.088,L,.081,.166,'#9da3a1');
    f.box(L/2,.175,.055,L,.077,.133,coal);
  }
  for(const j of [1,3]){
    const f=sides[j];
    for(let u=.17;u<f.L-.16;u+=.207){
      const h=e+(1-Math.abs(2*u/f.L-1))*rise-.061;
      f.panel(u,u+.048,.15,h,.035,'#d4d5cd');
    }
  }
  pitched(g,sides,H,rise,.228,'#9da9b0','#c9d0d0',.534);
}

export function field(g,b){
  if(b[6]==='VBL10432')westMall(g,b);
  if(b[6]==='VBL10035')paleShed(g,b);
}
