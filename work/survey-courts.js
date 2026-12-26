import {elevation,lobbyDoors} from './survey-faces.js';

// Western Parkway → Toronto → Agronomy. The four signed street fronts use
// different bay orders; side/court openings are approximate. A C = balcony,
// W = brick, P = siding, D = the recessed entry with an inset bay above.
const sites={
  'way/328507949':[1,4,'CWPWADPPAWPC','WINSLOW','2338','#cba987','#e3dacc','#a3a6a3',1],
  'way/328507950':[4,1,'CWPAPDAPWPC','westcott','2388','#b99b83','#dfdace','#655f5b',-1],
  'way/328507951':[5,2,'CWPADPWC','GLENLLOYD','5740','#c3a38d','#d5d3ca','#655f5e',-1],
  'way/328507952':[3,1,'CWPAWPPAPWDAPWC','GLENLLOYD','5725','#ccac85','#d4d1c9','#676261',1]
};
const E=11.7,dark='#3d3836',metal='#343535',stone='#c1b8a9',both=[-1,1];

function roof(g,ring,corner,tone){
  const r=ring.map(([x,z])=>[x,g.base+E,z]);
  // Winslow's short step at the end of its north wing has a lower hip.
  if(r.length===8){
    const [b,c,d]=r.slice(5);
    const end=b.map((v,k)=>v+d[k]-c[k]);
    const t=b.map((v,k)=>(v+d[k])/2+(k===1?1.17:0));
    for(const [u,v] of [[end,b],[b,c],[c,d],[d,end]])g.tri([u,v,t],tone,'matte');
    r.splice(5,3,end);
  }
  // The two ridges meet above the elbow of each L-shaped footprint.
  const [a,b,c,d,e,f]=Array.from({length:6},(_,i)=>r[(corner+i)%6]);
  const dist=(x,z)=>Math.hypot(x[0]-z[0],x[2]-z[2]);
  const o=a.map((v,i)=>(v+d[i])*.5+(i===1?2.6:0));
  const peak=(x,y)=>{
    const w=Math.min(.76,dist(x,y)*.48/dist(y,d));
    return x.map((v,i)=>(v+y[i])*.5+(i===1?2.6:w*(d[i]-y[i])));
  };
  const p=peak(b,c),q=peak(f,e);
  for(const [u,v,w,z] of [[a,b,c,p],[a,f,e,q]]){
    g.tri([v,w,z],tone,'matte');
    g.quad([u,v,z,o],tone,'matte');
    g.quad([w,d,o,z],tone,'matte');
  }
}

function portico(g,f,m,street,brick,name,address,side){
  const arch=side===1,steps=address==='5740'?6:0;
  const y=f.grade(m,.16)+.065,h=y+steps*.163,back=-1.1-steps*.297;
  const L=m-1.44,R=m+1.44,spring=h+(arch?1.72:2.39);
  f.panel(L,R,h,h+2.7,back,dark,'wood');
  lobbyDoors(g,f,m,h,back+.02,metal);
  f.shelf(L,R,h,-steps*.297,back,stone,'concrete');
  f.shelf(L,R,h+2.46,0,back,'#8e7c67','wood');
  f.panel(L,R,y-.44,y,-.001,stone,'concrete');
  f.box(m,h+2.419,back+.54,.52,.06,.25,'#ffdea8','light');
  for(let k=0;k<steps;k++){
    f.box(m,y+k*.163-.036,-k*.297-.132,2.92,.406,.323,stone,'concrete');
  }
  for(const s of both){
    const x=m+s*1.44;
    f.jamb(x,y-.32,h+2.48,.134,back,brick,'brick');
    f.box(x+s*.146,y+1.18,.066,.292,3.12,.132,brick,'brick');
    f.box(x+s*.36,h+2.05,.092,.23,.42,.17,metal);
    f.box(x+s*.36,h+2.05,.182,.164,.293,.041,'#ffe4c3','light');
    if(steps){
      const p=(u,t)=>f.at(m+s*1.277,y+t,-u);
      g.beam(p(.04,.94),p(1.79,1.85),.049,.049,metal);
      for(const k of [0,5])g.beam(p(.13+k*.297,.15+k*.163),p(.13+k*.297,.98+k*.153),.041,.041,metal);
    }
  }
  if(arch){
    const a=(k,v,d)=>f.at(m+1.44*v*Math.cos(k*Math.PI/18),spring+.95*v*Math.sin(k*Math.PI/18),d);
    for(let k=0;k<18;k++){
      const u=a(k,1,.132),v=a(k+1,1,.132);
      g.quad([u,v,a(k+1,1,back),a(k,1,back)],'#816a54','brick');
      g.quad([u,v,a(k+1,1.196,.132),a(k,1.196,.132)],k%2?brick:'#bd9976','brick');
      const top=p=>[p[0],g.base+street,p[2]];
      g.quad([a(k,1,0),a(k+1,1,0),top(a(k+1,1,0)),top(a(k,1,0))],brick,'brick');
    }
  }else{
    f.panel(L,R,spring,street,0,brick,'brick');
    f.box(m,spring+.089,.111,3.51,.18,.25,stone,'concrete');
  }
  const x=m+side*3.01,t=f.grade(x,.2);
  f.box(x,t+.56,.137,2.46,1.68,.262,brick,'brick');
  f.box(x,t+1.405,.152,2.55,.072,.29,stone,'concrete');
  for(const s of both)f.box(x+s*1.118,t+.56,.175,.155,1.68,.225,stone,'concrete');
  g.sign(name,f.at(x,t+.984,.281),2.083,.43,f.yaw,'#eadcc3',metal);
  g.sign(address,f.at(x,t+.652,.282),.732,.218,f.yaw,'#eee6cb',metal);
}

function cap(g,f,x,w,col){
  const y=E+.022,b=w/2+.44,d=2.01,t=f.at(x,y+1.23,-2.35);
  const a=f.at(x-b,y,d),c=f.at(x+b,y,d);
  g.tri([a,c,t],col,'matte');
  for(const s of both){
    const p=x+s*b;
    g.tri([f.at(p,y,d),f.at(p,y,-4.66),t],col,'matte');
    f.jamb(p,y-.18,y,.86,d,dark);
  }
  f.panel(x-b,x+b,y-.18,y,d,dark);
  f.shelf(x-b,x+b,y-.168,-.1,d,'#c2b49d','wood');
}

function terrace(f,x,w,y,h,brick,top,solid){
  const b=w/2-.29,l=x-b,r=x+b,d=1.41,t=y+1.06;
  f.box(x,y-.035,d*.5,w-.17,.2,d,stone,'concrete');
  f.panel(l,r,t-.069,t,d,metal);
  f.panel(l,r,y+.11,y+.15,d,metal);
  const count=Math.round((r-l)/.129);
  for(let i=0;i<=count;i++){
    const u=l+(r-l)*i/count;
    f.panel(u-.012,u+.012,y+.14,t,d-.017,metal);
  }
  for(const s of both){
    const u=x+s*b;
    f.jamb(u,t-.069,t,.07,d,metal);
    for(let j=1;j<=10;j++)f.jamb(u,y+.081,t,.132*j,.132*j+.024,metal);
    if(top||!solid)f.box(u,y+h*.5,d-.17,.166,h,.166,top?'#645b50':'#b6a48e');
    else{
      f.box(u,y+h*.5,d-.192,.344,h,.364,brick,'brick');
      f.box(u,y+h-.104,d-.192,.428,.14,.461,stone,'concrete');
    }
  }
}

// Clip the front planting beds into short sections so that the hedges
// follow Western Parkway's slope without moving the door thresholds.
function planting(f,l,r){
  const n=Math.ceil((r-l)/1.24);
  for(let i=0;i<n;i++){
    const x=l+(r-l)*(i+.5)/n,y=f.grade(x,.23),w=(r-l)/n;
    f.box(x,y-.025,.119,w,.59,.236,'#998673','brick');
    f.box(x,y+.277,.133,w,.061,.251,stone,'concrete');
    const h=.57+.046*Math.sin(i*4+x);
    f.box(x,y+.262+h/2,.146,w+.018,h,.243,['#526645','#475d3c','#50613a'][i%3],'boxwood');
  }
}

function pane(f,x,y,w,h,d,frame,lit,k){
  const l=x-w/2,r=x+w/2,t=y+h;
  f.panel(l-.076,r+.076,y-.072,t+.069,d,frame);
  f.panel(l,r,y,t,d+.021,'#94a8b1',lit?'warmglass':'glass');
  f.panel(l,r,y+h*.735,y+h*.735+.044,d+.036,frame);
  const n=k?3:w>2.48?2:1;
  for(let i=1;i<=n;i++){
    const u=k?l+w*i/4:n===2?l+w*(i===1?.201:.799):l+w*.695;
    f.panel(u-.029,u+.029,y,t,d+.037,frame);
  }
  f.shelf(l-.125,r+.125,y-.091,d-.079,d+.145,stone,'concrete');
  f.panel(l-.125,r+.125,y-.144,y-.088,d+.145,stone,'concrete');
}

export function courts(g,b){
  const [front,corner,row,name,address,brick,pale,tone,side]=sites[b[6]];
  const r=b[3][0],entrance=elevation(g,r,front);
  const mid=entrance.L*(row.indexOf('D')+.5)/row.length;
  const floor=Math.max(-1.03,entrance.grade(mid,.1)+(address==='5740'?1.03:.13)),h=(E-floor)/4;
  roof(g,r,corner,tone);
  for(let j=0;j<r.length;j++){
    const f=elevation(g,r,j),W=f.L,main=j===front;
    const n=main?row.length:Math.max(1,Math.round(W/4)),w=W/n;
    f.box(W/2,E-.105,.357,W+1.58,.196,.88,'#c7b9a0','wood');
    f.shelf(-.793,W+.793,E,.021,.796,tone,'matte');
    f.box(W/2,E-.023,.79,W+1.62,.136,.079,dark);
    f.box(W/2,floor+h,.063,W,.131,.171,'#b6aa96','concrete');
    for(let i=0;i<n;i++){
      const role=main?row[i]:W<9?'W':'WPAPWWP'[(i+j*2)%7];
      const x=w*(i+.5),l=i*w,u=l+w,desk=role==='D',balc=role==='C'||role==='A',siding=role==='P';
      if(desk){
        f.panel(l,x-1.44,-4.3,floor+h,.001,brick,'brick');
        f.panel(x+1.44,u,-4.3,floor+h,.001,brick,'brick');
        portico(g,f,x,floor+h,brick,name,address,side);
      }else{
        f.panel(l,u,-4.3,floor+h,.001,brick,'brick');
      }
      const stoneBay=role==='W'||desk;
      const atSign=main&&i===row.indexOf('D')+side;
      if(main&&!desk&&!atSign)planting(f,l+.03,u-.03);
      f.panel(l,u,floor+h, E-h,0,siding?pale:brick,siding?'wood':'brick');
      f.panel(l,u,E-h,E,0,'#746d61','wood');
      f.panel(l+.159,u-.159,E-h+.13,E-.24,.024,'#c3c0b4','wood');
      f.panel(l,u,E-h-.04,E-h+.045,.029,dark);
      if(stoneBay){
        f.panel(l+.011,l+.118,floor+h,E-h,.037,'#ab8e74','brick');
        f.panel(u-.119,u-.013,floor+h,E-h,.037,'#ab8e74','brick');
      }
      if(balc){
        cap(g,f,x,w,tone);
        for(const s of both){
          f.box(x+s*(w/2-.308),floor+h*.5-.78,.13,.358,h+1.56,.28,brick,'brick');
          f.box(x+s*(w/2-.308),floor+h-.22,.685,.36,.44,1.243,brick,'brick');
        }
      }
      for(let k=desk||atSign?1:0;k<4;k++){
        const y=floor+k*h,top=k===3,walk=balc&&k!==0&&!(main&&address==='5740'&&role==='A'&&k===1);
        const frame=top?'#5a5249':'#e2e0d7',lit=(i*5+j*7+k*11)%13<5;
        if(walk)terrace(f,x,w,y,h,brick,top,role==='A');
        const width=Math.min(w*.724,walk?2.64:top?3.11:desk?1.44:stoneBay?2.68:2.21);
        const low=walk?y+.16:top?y+.365:y+.774;
        const bay=desk&&!top;
        if(bay)f.box(x,y+1.563,.141,width+.42,2.29,.32,'#988a75');
        pane(f,x,low,width,y+h-.45-low,bay?.319:.063,frame,lit,top&&!walk);
      }
    }
  }
}
