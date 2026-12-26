import {elevation,ribbon} from './survey-faces.js';
import {ringId} from './survey-footprint.js';

const pine='#554536', trim='#443a34', white='#e0dfd5', ink='#333c43';
const beam=(g,a,b,w,c,m='metal')=>g.beam(a,b,w,w,c,m);

// The 2017 BCNET survey records the timber gable, louvre, recessed entry
// and sign. The darker standing-seam roof follows the 2025 orthophoto.
function farm(g,r){
  const f=elevation(g,r,3),w=f.L,d=elevation(g,r,0).L,m=w/2,e=1.87,h=4.07;
  const pt=(x,y,z)=>f.at(x,y,-z);
  const wall=(a,l,u,b,t)=>{
    a.panel(l,u,b,t,0,white,'concrete');
    for(let k=-6;k<14;k++){
      const y=k*.206-.86;
      if(y>b&&y<t)a.panel(l,u,y,y+.009,.005,'#bcb7ac','concrete');
    }
  };
  for(const j of [0,1,2]){
    const a=elevation(g,r,j);
    wall(a,0,a.L,-2,e);
  }
  const y=-.81,l=m-.52,u=m+.68;
  wall(f,0,l,-2,e);wall(f,u,w,-2,e);
  wall(f,l,u,-2,y);wall(f,l,u,y+2.23,e);
  for(const x of [l,u])f.jamb(x,y,y+2.23,0,-.81,'#bebfb4','concrete');
  for(const t of [y,y+2.23])f.shelf(l,u,t,0,-.81,'#999c95','concrete');
  f.panel(l,u,y,y+2.23,-.79,'#363d3b');
  f.panel(l+.1,u-.1,y+.15,y+2.1,-.74,'#58645c');
  f.panel(l+.18,u-.18,y+1,y+1.97,-.71,'#799093','warmglass');
  f.box(m,y-.18,.14,1.47,.35,.31,'#949189','concrete');
  f.box(l-.31,.36,.071,.025,2.79,.025,ink);
  f.box(l-.31,-.66,.114,.17,.19,.09,'#888886');
  f.box(u+.35,1.39,.114,.44,.28,.27,'#7f8280');
  f.box(u+.35,1.35,.228,.38,.16,.08,'#ffedbf','light');
  f.box(u+.35,1.65,.071,.22,.25,.09,'#686d71');
  const x=w-2.53;
  f.box(x,.59,.012,3.25,1.26,.13,trim);
  ribbon(f,x-1.56,x+1.56,.015,1.16,.092,1,0,trim,true);
  f.box(x,-.045,.109,3.37,.085,.22,'#b1b2ab','concrete');
  f.box(m-3.15,.78,.036,2.16,.87,.05,'#efeeea','matte');
  g.sign('Farm Centre',f.at(m-3.15,.89,.074),1.89,.48,f.yaw,'#302a21','#efeeea');
  g.sign('ubcfarm',f.at(m-3.62,.51,.074),.93,.236,f.yaw,'#728939','#efeeea');
  for(const j of [3,1]){
    const a=elevation(g,r,j),M=a.L/2;
    g.tri([a.at(0,e),a.at(a.L,e),a.at(M,h)],trim,'wood');
    for(const s of [-1,1]){
      for(let k=0;k<14;k++){
        // Diagonal boards meet at a narrow central grille.
        const line=v=>[a.at(M+s*M*(1-v),e,.036),a.at(M,e+(h-e)*(1-v),.036)];
        const [b,c]=line(k/14),[d,q]=line((k+.94)/14);
        g.quad([b,c,q,d],['#5a4b3e','#71604f','#615544'][k%3],'wood');
      }
    }
    a.box(M,e+.99,.084,.38,2.02,.11,'#342a24','wood');
    for(let k=0;k<19;k++)a.box(M,e+.1+k*.098,.145,.4,.039,.117,'#857365','wood');
    a.box(M,e,.077,a.L,.082,.14,pine,'wood');
  }
  for(const s of [-1,1]){
    const X=m+s*(m+.6),Y=e-.23;
    const roof=(x,y)=>[pt(x,y,-.64),pt(x,y,d+.64)];
    const [a,b]=roof(m,h),[c,v]=roof(X,Y);
    g.quad([a,b,v,c],'#54585b','metal');
    g.quad([pt(m,h-.14,-.64),pt(m,h-.14,d+.64),pt(X,Y-.14,d+.64),pt(X,Y-.14,-.64)],'#d1c7b6','wood');
    for(let k=0;k<37;k++){
      const z=-.61+(d+1.22)*k/36;
      beam(g,pt(m,h,z),pt(X,Y,z),.041,'#35393a');
    }
    for(const z of [-.64,d+.64]){
      beam(g,pt(m,h-.09,z),pt(X,Y-.09,z),.18,pine,'wood');
      beam(g,pt(m,h,z),pt(X,Y,z),.079,'#954e39');
    }
    beam(g,c,v,.14,'#504440');
  }
  for(const [a,z] of [[9.73,6.7],[7.64,3.63]]){
    const y=h-(h-e)*Math.abs(1-a/m);
    f.box(a,y+.21,-z,.2,.47,.2,'#cbcccb');
    f.box(a,y+.45,-z,.34,.094,.34,'#848480');
  }
  for(let i=0;i<29;i++){
    const x=7.26+i*.155,z=.32+.25*Math.sin(i*2.2),y=f.grade(x,z)-.09;
    for(let k=0;k<8;k++){
      const a=k*2.4+i,h=.48+.18*Math.cos(i*k),p=(u,b,d)=>f.at(x+u,y+b,z+d);
      const dx=.31*Math.cos(a),dz=.31*Math.sin(a);
      g.tri([p(-dz*.38,0,dx*.38),p(dz*.38,0,-dx*.38),p(dx,h,dz)],['#4e6039','#354e32','#63773e'][k%3],'matte');
    }
  }
}


// Old East Mall pavilion. The low facade and narrow upper strip facing
// the field are visible in Brett Ryan's angled athletics-fields photograph.
function rugby(g,r){
  const f=elevation(g,r,3),W=f.L,D=elevation(g,r,0).L;
  f.box(W/2,2.63,-D/2,W+.56,.18,D+.56,'#484547');
  for(let j=0;j<4;j++){
    const a=elevation(g,r,j),w=a.L;
    a.panel(0,w,-1.6,2.59,0,'#c2c0b6','concrete');
    a.panel(0,w,-1.6,-.09,.014,'#858786','concrete');
    for(let k=1;k<w/2.1;k++)a.panel(k*2.1,k*2.1+.024,-.09,1.81,.018,'#948f85','concrete');
    a.box(w/2,2.713,.226,w+.58,.17,.12,'#deddd7');
    a.box(w/2,2.774,.237,w+.61,.051,.132,'#a5a7a8');
    a.box(w/2,2.44,.09,w,.18,.18,ink);
    if(j===3){
      ribbon(a,.19,w-.19,1.79,2.44,.079,2.19,3,ink);
      a.box(w/2,1.798,.044,w,.077,.16,'#949997');
      const x=.61*w,y=a.grade(x,.05);
      a.panel(x-1.16,x+1.16,y-.11,2.38,.136,ink);
      for(const s of [-1,1]){
        const p=x+s*.525;
        a.panel(p-.5,p+.5,y,1.78,.152,'#3a556d');
        a.box(x+s*.116,y+1,.186,.037,.29,.044,'#9a9c9b');
      }
      a.box(x,y,.17,2.31,.099,.34,'#81817b','concrete');
    }
  }
  for(let k=1;k<15;k++)f.shelf(.1,W-.1,2.727,-D*k/15,-D*k/15-.04,'#575454');
  for(const [u,v] of [[.21,.46],[.47,.57],[.75,.47]]){
    f.box(W*u,2.79,-D*v,.92,.18,.99,'#36363a');
    f.box(W*u,2.95,-D*v,.79,.25,.85,'#989894');
    f.box(W*u,3.11,-D*v,.85,.081,.909,'#b7b8b1');
  }
}

// Both Farm Centre polygons share one storey record. Under the trees only
// part of the north outline has a cluster of low returns (median 2.21 m).
// Continue that plane provisionally. Keep the signed gable on the main wing.
function farmAnnex(g,r){
  const f=elevation(g,r,0),w=f.L,d=elevation(g,r,1).L;
  const h=f.grade(w/2,-d/2)+2.21;
  for(let i=0;i<r.length;i++){
    const a=elevation(g,r,i),n=Math.ceil(a.L/.18);
    a.panel(0,a.L,-1.5,h-.055,0,'#574f42','wood');
    a.panel(0,a.L,-1.5,h-2.13,.005,'#77756b','concrete');
    for(let j=0;j<n;j++){
      const x=j*a.L/n;
      a.panel(x+.004,x+a.L/n-.004,h-2.13,h-.069,.016,
        ['#a8a193','#a19b8e','#aaa397','#a69f90'][(j*7+i)%4],'wood');
    }
    a.box(.038,h-1.092,.029,.076,2.058,.062,trim,'wood');
    a.box(a.L/2,h-.102,.042,a.L+.094,.119,.091,pine,'wood');
  }
  f.box(w/2,h-.041,-d/2,w+.26,.082,d+.29,'#515754','metal');
  for(let k=0;k<=14;k++)f.box(-.091+(w+.182)*k/14,h+.012,-d/2,.022,.027,d+.247,'#696f69');
}

export function garden(g,b){
  const r=b[3][0];
  if(b[6]==='VBL10055')rugby(g,r);
  else if(b[6]==='VBL10014'){
    if(ringId(r)===62967426)farmAnnex(g,r);
    else farm(g,r);
  }
}
