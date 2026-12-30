import {plants as flora,markPlant,plantAt,shrubAt,named} from './plants29.js'
import {elevation,ribbon,lobbyDoors} from './survey-faces.js';

// CIRS, 2260 West Mall. The Perkins&Will plans distinguish the planted
// auditorium from the two office wings. UBC Properties and PFG exterior
// views locate the folded trellis, terracotta joints and stair slits.
const tile=['#b35e3e','#b65f3e','#b36545','#a85637','#b66140'];
const grout='#794338',jamb='#e1e1d7',steel='#969da2',cap='#555d66';
const parapet='#ccc8b9',base=-3.72,first=2.48,ledge=4.46,step=4.9,span=19.48;
const vine=['#96ab69','#83994e','#607f42','#8c954d'];

function terracotta(f,l,r,y,t,k){
  f.panel(l,r,y,t,0,grout);
  const n=Math.ceil((r-l)/3.28),w=(r-l)/n;
  for(let i=0;i<n;i++){
    const x=l+w*i;
    f.panel(x+.015,x+w-.015,y+.04,t-.042,.026,tile[(i*13+k*7)%5]);
  }
  for(let i=1;i<3;i++){
    const v=y+(t-y)*i/3;
    f.panel(l,r,v-.014,v+.014,.047,grout);
  }
}

// White frames and horizontal fins continue around the southwest corner.
function offices(f,l,r,top,shade=false){
  terracotta(f,l,r,first,ledge,0);
  const n=Math.max(1,Math.round((r-l)/3.25)),w=(r-l)/n;
  for(let k=0;k<3;k++){
    const y=ledge+k*step,t=y+3.12;
    terracotta(f,l,r,t,k===2?top:y+step,k+1);
    ribbon(f,l,r,y,t,-.13,w/2,4+k,jamb);
    f.shelf(l,r,y,-.18,.07,'#b2b4ae');
    f.shelf(l,r,t,-.18,.07,cap);
    for(const u of [l,r])f.jamb(u,y,t,-.18,.07,jamb);
    for(const a of [y+.79,t-.93])f.panel(l,r,a-.054,a+.054,-.069,jamb);
    for(let i=0;i<=n;i++){
      const u=l+i*w;
      f.panel(u-.084,u+.084,y,t,-.054,jamb);
      if(i<n)f.panel(u+.094,u+w*.455,y+.036,y+.765,-.081,'#bcbeb8');
      if(shade)f.jamb(u,t-1.26,t-.87,-.102,.74,steel);
    }
    if(shade){
      f.shelf(l,r,t-.917,-.091,.83,'#74878a','poolglass');
      f.panel(l,r,t-.962,t-.89,.84,'#a4aaa9');
    }
  }
}

function storefront(f,l,r,d=-.16){
  ribbon(f,l,r,base,first,d,1.47,14,'#b5b9b4');
  for(const y of [-.11,1.46])f.panel(l,r,y-.041,y+.041,d+.037,jamb);
  f.shelf(l,r,first,d-.12,.04,'#996138','wood');
  for(const u of [l,r])f.jamb(u,base,first,d-.05,.01,'#aeaa9e','concrete');
}

function stair(f,l,r,top,flip=false,vent=false){
  f.panel(l,r,base,top,0,'#d6d2c7','brick');
  for(let i=0;i<4;i++){
    const y=1.28+step*i,a=flip?l+.26*(r-l):l,b=flip?r:r-.26*(r-l);
    f.panel(a,b,y,y+.42,.036,'#272f33');
    for(let u=a+.92;u<b;u+=1.07)f.panel(u-.033,u+.033,y,y+.42,.06,steel);
    f.shelf(a,b,y,0,.111,steel);
    if(i&&vent){
      f.panel(r-1.36,r-.45,y-2.15,y+1.46,.05,cap);
      for(let j=0;j<15;j++)f.panel(r-1.36,r-.45,y-2.15+j*.24,y-2.083+j*.24,.071,steel);
    }
  }
  f.panel(l,r,top-.13,top,.05,steel);
}

// Faceted steel plant support: the struts, planting trays and seasonal
// foliage are actual offsets in front of the atrium's recessed glass.
function west(g,f,top){
  const {at,panel,jamb:side,shelf,box}=f;
  const w=(span-.56)/10;
  for(let k=0;k<3;k++){
    const y=first+k*5.72,t=k===2?top:y+5.72;
    ribbon(f,0,span,y,t,-.55,1.59,k,steel);
    panel(0,span,y,y+.69,-.42,cap);
    for(let j=1;j<4;j++)panel(0,span,y+j*1.4,y+j*1.4+.053,-.4,steel);
  }
  for(const x of [0,span])side(x,first,top,-.68,.16,cap);
  shelf(0,span,top,-.61,.17,cap);
  for(let i=0;i<10;i++){
    const x=.28+w*i,m=x+w*.5;
    panel(x-.043,x+.043,first,top,.13,cap);
    panel(m-.047,m+.047,first,top,1.04,steel);
    for(const s of [-1,1]){
      const u=m+s*w*.5;
      for(let k=0;k<3;k++){
        const y=first+.06+5.72*k,t=k===2?top:y+5.72;
        g.quad([at(u,y,.14),at(m,y,1.04),at(m,y+.58,1.04),at(u,y+.58,.14)],'#68717a','metal');
        for(let j=0;j<3;j++){
          const h=y+(t-y)*j/3;
          g.quad([at(u,h,.15),at(m,h,1.05),at(m,h+.067,1.05),at(u,h+.067,.15)],steel,'metal');
          const end=h+(t-y)/3;
          g.quad([at(u,h,.14),at(m,end-.077,1.04),at(m,end,1.04),at(u,h+.077,.14)],steel,'metal');
        }
        const length=1.61+((i*7+k*3+s+5)%17)*.206;
        for(let j=0;j<4;j++){
          const a=y+.51+j*length*.22,b=a+length*.347,p=m+s*(.27+.093*(j%2));
          const d=.787-.075*(j%2),v=.38+.054*Math.sin(7*i+11*j+3*k);
          markPlant(g,flora.grape,at(p,a,d),'leaf',at(p,a,d),j===0&&k===0)
          g.quad([at(p-v,a,d-.227*s),at(p+v,a,d+.227*s),at(p+v+.06,b,d+.227*s+.08),at(p-v+.06,b,d-.227*s+.08)],
            vine[(i+k+j)%4],'maple');g.cycle?.()
        }
        g.quad([at(u,t-.073,.15),at(m,t-.073,1.05),at(m,t,1.05),at(u,t,.15)],steel,'metal');
      }
    }
  }
  const grade=f.grade(6.25)+.03;
  storefront(f,0,span,-3.08);
  lobbyDoors(g,f,6.25,grade,-3.01);
  shelf(0,span,grade-.03,-3.11,.03,'#b6afa0','concrete');
  shelf(0,span,first-.14,-3.11,.21,'#a57142','wood');
  panel(0,span,first-.15,first+.44,.21,cap);
  for(let i=0;i<25;i++)shelf(.12+.77*i,.19+.77*i,first-.155,-3.09,.19,'#70482d','wood');
  for(const x of [1.68,12.83,18.22]){
    for(const dx of [-.36,.36])box(x+dx,(base+first)/2,-.39,.37,first-base,.44,jamb,'concrete');
    box(x,(base+grade+.84)/2,-.39,1.12,grade+.84-base,.52,'#b4b0a1','concrete');
    box(x+.72,first-.202,-1.88,.16,.043,1.47,'#f3dcaf','light');
  }
  for(let i=0;i<8;i++){
    const x=7.89+i*.59;
    for(const d of [-1.72,-.94])box(x,grade+.4,d,.045,.86,.045,steel);
    box(x,grade+.82,-1.33,.045,.053,.81,steel);
  }
}

function auditorium(g,r,a,b,top){
  const inside=p=>[p[0]-a[0],p[1]-a[1]];
  const [dx,dz]=inside(b);
  // The auditorium follows the shallow arc on the east side. The planted
  // roof ends at the atrium, a full two storeys below the office roof.
  const edge=j=>{
    const p=r[j%r.length],[x,z]=inside(p);
    const t=Math.max(0,Math.min(1,(x*dx+z*dz)/(dx*dx+dz*dz)));
    const h=g.base+6.01+Math.sin(t*Math.PI)*.94;
    return [[p[0],h,p[1]],[a[0]+t*dx,h,a[1]+t*dz]];
  };
  for(let j=7;j<r.length;j++){
    const f=elevation(g,r,j),[p,q]=edge(j),[s,t]=edge(j+1);
    f.panel(0,f.L,base,5.71,0,'#b7b3a8','concrete');
    f.panel(0,f.L,4.17,5.22,.038,'#526773','darkglass');
    g.quad([f.at(0,5.71),f.at(f.L,5.71),s,p],cap,'metal');
    g.quad([p,q,t,s],j%3?'#667345':'#586a42','turf');
  }
  const back=elevation(g,[b,a],0);
  for(let k=0;k<3;k++){
    const y=ledge+k*step;
    ribbon(back,0,back.L,y,y+step-.55,0,1.57,k+3,jamb);
    back.panel(0,back.L,y+step-.55,y+step,.06,tile[1]);
    for(const x of [2,back.L-2])back.panel(x-.64,x+.64,y,y+step,.078,tile[3]);
    for(let i=1;i<4;i++)back.panel(0,back.L,y+i*1.06,y+i*1.06+.054,.119,jamb);
  }
  back.box(back.L/2,top+.23,-1.68,back.L,.64,3.39,parapet);
  back.shelf(.22,back.L-.22,top+.59,-3.21,-.17,'#364651');
  for(let i=1;i<11;i++)back.shelf(i*back.L/11-.04,i*back.L/11+.04,top+.62,-3.23,-.17,jamb);
  // Use the campus foliage cutout for both the climbing plants and
  // a sparse canopy of shrubs, sharing one batch and one shadow pass.
  for(let i=0;i<114;i++){
    const u=2+15*((i*37)%113)/113,d=1.42+20*((i*13)%47)/47;
    const y=5.76+.92*Math.sin(Math.PI*u/back.L),h=1.2+.47*Math.sin(i*2.65);
    const x=.97*Math.cos(i*1.59),z=.97*Math.sin(i*1.59);
    const at=(v,r)=>back.at(u+v*x,y+r*h,d+v*z+.28*r);
    markPlant(g,flora.salal,at(0,0),'leaf',at(0,0),false)
    g.quad([at(-1,0),at(1,0),at(1,1),at(-1,1)],vine[i%4],'maple');g.cycle?.()
  }
}

export function institute(g,b){
  const r=b[3][0],top=b[1]-4.14;
  const [ne,n,corner,tuck,w,s,se]=r.map((_,i)=>elevation(g,r,i));
  const inset=p=>[p[0]-.883*24.4,p[1]+.4695*24.4];
  const a=inset(r[0]),c=inset(r[7]);
  const roof=(...points)=>g[points.length===4?'quad':'tri'](points.map(([x,z])=>[x,g.base+top,z]),parapet,'concrete');
  roof(r[2],r[1],r[0],a);
  roof(r[7],r[6],r[5],c);
  roof(a,c,r[5],r[4]);
  roof(r[2],r[3],a);
  roof(r[3],r[4],a);
  stair(corner,0,corner.L,top,false,true);
  tuck.panel(0,tuck.L,base,top,0,parapet,'brick');
  west(g,w,top);
  for(const [f,l,h,shade] of [[w,span,w.L,true],[n,0,n.L-2.11,false],[s,0,s.L-5.83,true]]){
    offices(f,l,h,top,shade);
    storefront(f,l,h);
  }
  stair(n,n.L-2.11,n.L,top,true);
  stair(s,s.L-5.83,s.L,top,true);
  lobbyDoors(g,s,16.5,s.grade(16.5)+.026,-.085);
  s.box(16.5,first-.13,.93,5.96,.2,2.34,cap);
  s.shelf(13.58,19.42,first-.24,-.17,2.01,'#956445','wood');
  for(let i=0;i<4;i++)s.shelf(14.02+1.54*i,14.13+1.54*i,first-.26,.34,1.09,'#ffecc1','light');
  for(const x of [13.84,19.16])s.box(x,(first+base)/2,.12,.32,first-base,.58,'#aea99c','concrete');
  for(const f of [ne,se]){
    const l=f===ne?0:5.48,h=f===ne?f.L-5.48:f.L;
    stair(f,f===ne?h:0,f===ne?f.L:l,top,f===ne);
    offices(f,l,h,top);
    storefront(f,l,h);
    f.box(f.L/2,(top+b[1])/2-.05,-2.73,f.L-.77,b[1]-top-.1,5.1,parapet,'brick');
    f.box(f.L/2,b[1]-.05,-2.73,f.L-.64,.1,5.24,jamb);
  }
  for(const face of [[a,r[0]],[r[7],c]]){
    const f=elevation(g,face,0);
    offices(f,0,f.L,top,face[0]===a);
    const x=face[0]===a?1.45:6.47;
    f.box(x+8.3,top+.19,-2.1,16.66,.37,3.06,cap);
    for(let i=0;i<13;i++)f.shelf(x+i*1.28,x+i*1.28+1.23,top+.4,-3.51,-.68,'#364756');
  }
  auditorium(g,r,a,c,top);
}
