// Main Mall engineering precinct in the campus 28-degree frame.
// UBC survey VBL10085, VBL10099, VBL10073. Sources in south-study/kaiser.
// Doorways, mullion spacing and the inner faces of the canopies follow the
// architectural photographs. Heights are referenced to the local approaches.
const yaw=28*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
const xy=(u,v)=>[c*u+s*v,-s*u+c*v];
const white='#e3e4dd',silver='#a7afa9',slate='#28383c',al='#bcc7c5',shadow='#667372',bronze='#705542';
const cream='#ddd9c9',red='#aa241e',glass='#729095',warm='#ffe4ad',dark='#2f4549';
const rect=(a,b,z,Z)=>[[a,z],[b,z],[b,Z],[a,Z]].map(p=>xy(...p));
const posts=[[-424.73,436.83],[-424.73,444.03]];
const racks=[[-424.72,433.21],[-424.72,432.52],[-424.72,431.83],[-424.72,431.14]];
// Low slatted seat walls at the boundary of MacLeod's forecourt.
const seats=[[-416.35,531.68,3.1],[-413.01,531.68,3.1],[-416.9,507.5,3.65]];
const pin=[-424.49,434.79],mPin=[-417.3,518.8];
const block=([x,z],a,b)=>rect(x-a/2,x+a/2,z-b/2,z+b/2);
export function kaiserObstacles(b){
  // The link over Applied Sciences Lane, the glass roof projecting onto
  // Main Mall, and the timber roof over the ESC walkway have open bases.
  switch(b[6]){
    case 'VBL10085':return [b[3][0].slice(2,8),
      ...posts.map(p=>block(p,.16,.16)),...racks.map(p=>block(p,1.22,.14)),block(pin,.19,1.65)];
    case 'VBL10099':return [...seats.map(([u,v,w])=>block([u,v],w,.66)),rect(-409.52,-392.09,471.02,514.23),rect(-409.52,-360.31,514.23,531.58),
      rect(-410.38,-409.52,526.15,526.97),rect(-410.38,-409.52,531.07,531.58),
      rect(-406.3,-394.2,531.58,536.62),rect(-360.31,-356.37,516.56,529.09),block(mPin,.22,2.22)];
    case 'VBL10073':return [rect(-368.25,-349.22,449.43,482.03),rect(-353.75,-349.22,482,483.57),
      ...[451.2,456.15,461.1,466.05,471,475.95,480.9].map(v=>block([-369.18,v],.29,.29))];
    default:throw Error('Unknown engineering footprint');
  }
}
function frame(g,datum){
  const grade=(x,z)=>g.ground(...xy(x,z))-datum;
  const P=([u,y,v])=>[c*u+s*v,y+datum,-s*u+c*v];
  const box=(x,y,z,w,h,d,col,m='metal')=>g.box(P([x,y,z]),[w,h,d],col,m,yaw);
  const slab=(x,X,z,Z,y,h,col,m)=>box((x+X)/2,y-h*.5,(z+Z)/2,X-x,h,Z-z,col,m);
  const beam=(a,b,w,d,col,m='metal')=>g.beam(P(a),P(b),w,d,col,m);
  const quad=(a,b,c,d,col,m='metal')=>g.quad([a,b,c,d].map(P),col,m);
  // Face coordinates are horizontal from left to right as seen from outside,
  // vertical above datum, and outward projection from the survey plane.
  function face(x,z,side){
    const [u,v]={west:[0,1],north:[-1,0],east:[0,-1],south:[1,0]}[side],angle=yaw-Math.atan2(v,u);
    const p=(t,y,k=0)=>[x+t*u-k*v,y,z+t*v+k*u];
    const Q=(a,b,c,d,col,m)=>quad(...[a,b,c,d].map(r=>p(...r)),col,m);
    const R=(a,b,l,h,k,col,m)=>Q([a,l,k],[b,l,k],[b,h,k],[a,h,k],col,m);
    const F=(a,y,k,w,h,d,col,m='metal')=>g.box(P(p(a,y,k)),[w,h,d],col,m,angle);
    const S=(a,y,k,w,h,text,fg,bg)=>g.sign(text,P(p(a,y,k)),w,h,angle,fg,bg);
    const L=(a,b,w,d,col,m)=>beam(p(...a),p(...b),w,d,col,m);
    const H=(a,k=0)=>grade(x+a*u-k*v,z+a*v+k*u);
    function sill(a,b,k=0){
      return Math.max(H(a,k),H((a+b)*.5,k),H(b,k))+.218;
    }
    function double(a,b,h,k,col){
      const lo=sill(a,b,k),m=(a+b)/2;
      R(a,b,lo-.46,lo,k,shadow,'concrete');
      for(const p of [a,m,b])F(p,(lo+h)/2,k+.024,.072,h-lo,.135,col);
      for(const x of [a,m]){
        const w=(b-a)/2;
        R(x,x+w,lo,h,k,glass,'poolglass');
        F(x+w/2,lo+.106,k+.033,w,.212,.1,col);
        F(x+w/2,h-.055,k+.054,w,.11,.08,col);
        F(x+w/2,lo+1.07,k+.115,w-.12,.052,.043,col);
        F(x===m?m+.13:m-.13,lo+1.07,k+.117,.041,.59,.041,col,'steel');
      }
    }
    return {Q,R,F,S,H,L,sill,double};
  }
  function wayfinding(p,name,subtitle,address){
    const [x,z]=p,h=grade(x,z),w=name.startsWith('Fred')?1.56:2.08;
    for(const side of [-1,1]){
      box(x,h+1.036,z+side*w/2,.084,2.16,.084,silver);
      box(x,h+.034,z+side*w/2,.25,.17,.25,cream,'concrete');
    }
    box(x,h+1.35,z,.076,1.065,w,'#102b51');
    for(const direction of ['west','east']){
      const f=face(x,z,direction);
      f.S(0,h+1.63,.044,w-.04,.335,name,white,'#112d54');
      f.S(0,h+1.27,.044,w-.04,.252,subtitle,white,'#112d54');
      f.S(0,h+.96,.044,w-.04,.224,address,white,'#112d54');
      for(const y of [1.106,1.425])f.F(0,h+y,.048,w,.014,.014,white);
    }
  }
  return {grade,P,box,slab,beam,quad,face,wayfinding};
}
function fred(g){
  const {grade,box,slab,beam,face,wayfinding}=frame(g,97.18);
  const start=378.23,end=463.15,X=-419.12,Z=end-start;
  const west=face(X,start,'west');
  const {Q,R,F,H,L}=west;
  // The red auditorium is visible through two storeys of clear glass on
  // the west. A dark reveal separates it from the fritted upper facade.
  slab(-413.28,-384.32,382,end,19.36,21.9,shadow,'concrete');
  slab(-413.28,-388.2,start,382.2,19.36,21.9,shadow,'concrete');
  slab(X,-384.31,381.96,end,19.83,.6,slate);
  slab(X,-388.22,start,382.12,19.83,.6,slate);
  slab(X+.32,-384.54,382.4,end-.34,19.92,.125,'#777d79','stone');
  slab(X+.12,-415.27,start+.18,end-.14,20.19,.163,white);
  // Atrium, reveals and the suspended timber lecture theatre.
  F(66.18,6.3,-4.82,30.7,6.43,1.96,'#9e2b26','matte');
  for(let i=0;i<57;i++)F(51.1+.242*i,6.31,-3.776,.082,6.12,.166,'#a55233','wood');
  F(66.18,3.245,-4.72,30.71,.264,2.3,'#9e6442','wood');
  for(let j=0;j<27;j++)F(50.5+j*1.18,3.103,-4.28,.25,.037,.24,warm,'light');
  F(25,4.1,-4.68,49.99,11.6,1.9,'#9b9783','concrete');
  for(let i=0;i<21;i++){
    const t=i*4.082+1.43;
    const low=H(t)-.48;
    F(t,(low+9.5)*.5,-2.16,.41,9.5-low,.41,white,'concrete');
    F(t,9.31,-2.61,3.26,.101,.112,warm,'light');
    if(t<48||t>62)R(t-.79,t+.71,.98,2.9,-3.475,glass,i%5?'glass':'warmglass');
  }
  F(Z/2,9.53,-2.8,Z,.292,5.42,cream,'concrete');
  // Main Mall runs north to south here. The high glazing starts at the north door jamb.
  west.S(62.06,4.09,.32,9.64,.66,'FRED KAISER BUILDING',white,slate);
  const N=48,span=Z/N;
  for(let i=0;i<N;i++){
    const a=span*i,b=span*(i+1),t=(a+b)/2,lo=west.sill(a,b);
    const access=i>=33&&i<=36;
    R(a,b,lo-.55,lo,0,shadow,'stone');
    if(i>=33){
      if(access)west.double(a,b,2.596,.018,al);
      else R(a,b,lo,3.426,.005,glass,'poolglass');
      if(access)R(a,b,2.596,3.426,.005,glass,'poolglass');
      R(a,b,3.426,9.493,0,glass,'skyglass');
      for(const y of [lo,3.426,7.865,9.47])F(t,y,.032,span,.054,.117,silver);
      F(a,(9.47+lo)/2,.027,.051,9.51-lo,.102,al);
    }else{
      const head=1.82;
      R(a,b,lo,head,0,glass,'darkglass');
      F(a,(lo+head)/2,.048,.075,head-lo,.12,al);
      F(t,lo,.04,span,.095,.12,slate);
      F(t,(head+9.5)/2,.268,span,9.5-head,.61,'#c9c6bb','concrete');
      for(const y of [head,4.42,9.32])F(t,y,.59,span,.086,.185,'#a7a499','concrete');
      if(i%4===0)F(a,5.67,.58,.036,7.49,.018,'#a4a299');
    }
    // Outer envelope. Alternating thin strips approximate the graduated
    // white ceramic pattern over the two office levels.
    for(const [y,l] of [[9.58,14.36],[14.36,19.64]]){
      const n=i%3===2;
      R(a,b,y,l,0,'#bcc7ce','metal');
      if(n){
        F(t,y+2.35,.076,1.16,1.59,.108,slate);
        R(t-.527,t+.527,y+1.62,y+3.083,.138,'#697c83','darkglass');
        F(t,y+1.754,.137,1.18,.076,.092,'#343f44');
      }
      for(let j=0;j<9;j++){
        const p=a+span*(j+.5)/9;
        const w=.025+.035*(.5+.5*Math.sin(35.1*p+3.63*y))+.034*Math.sin(p*1.82);
        const k=j%4?'#e2e0d8':'#adbdbf';
        R(p-w/2,p+w/2,y+.02,l-.012,.027,k,'matte');
      }
      R(a,b,l-.033,l,.033,slate,'metal');
    }
    R(a,a+.024,9.55,19.78,.039,shadow,'metal');
  }
  F(Z/2,9.565,.071,Z,.133,.24,al);F(Z/2,19.74,.072,Z,.218,.235,white);
  for(let i=0;i<9;i++){
    const u=6+i*9.3;
    for(const dir of [-1,1])for(let j=0;j<5;j++){
      const p=u+dir*(j+.64)*.76;
      const a=10.3+j*.83;
      Q([p-.12,a,.043],[p+.12,a,.043],[p+dir*1.2+.06,a+1.22,.043],[p+dir*1.2-.06,a+1.22,.043],'#d6dada','matte');
      Q([p,a+.37,.044],[p+.13,a+.42,.044],[p-dir*.57,a+1.2,.044],[p-dir*.61,a+1.18,.044],'#d6dada','matte');
    }
  }
  // The continuous glazed canopy is kept clear of the mapped footway.
  for(const [x,z] of posts){
    const l=grade(x,z)-.16;
    box(x,(l+3.467)/2,z,.105,3.467-l,.105,silver,'steel');
    beam([X,3.49,z],[x-.593,3.49,z],.079,.072,silver);
  }
  for(let j=0;j<6;j++){
    const z=436.17+j*1.423;
    slab(-425.36,X,z,z+1.418,3.532,.045,'#abd1ca','poolglass');
    if(j%2)box(-422.43,3.43,z+.7,2,.037,.075,warm,'light');
  }
  box(-425.37,3.513,440.435,.129,.113,8.54,al);
  for(const [x,z] of racks){
    const y=grade(x,z);
    for(const sign of [-1,1])beam([x+sign*.533,y-.08,z],[x+sign*.533,y+.78,z],.055,.056,slate);
    beam([x-.54,y+.78,z],[x+.54,y+.78,z],.053,.055,slate);
  }
  wayfinding(pin,'Fred Kaiser Building','Faculty of Applied Science','2332 Main Mall');
// Glazed end bays, vertical service spine and the overhead link to CEME.
  for(const [wall,len,n,corner] of [[face(-388.22,start,'north'),30.9,13,10],[face(X,end,'south'),34.8,14,0],
      [face(-384.32,end,'east'),81.16,33,-30]]){
    for(let i=0;i<n;i++){
      const a=len*i/n,b=len*(i+1)/n,t=(a+b)/2;
      const lo=wall.sill(a,b),near=i>=corner&&i<corner+3;
      wall.R(a,b,lo-.9,lo,.017,shadow,'concrete');
      for(const [j,l,h] of [[0,lo,3.5],[1,3.5,7.97],[2,7.97,11.92],[3,11.92,15.86],[4,15.86,19.71]]){
        wall.R(a,b,l,h,.024,'#7f9395',near&&j<=1?'poolglass':(i+j*3)%5?'glass':'warmglass');
        wall.R(a,b,l,l+(near?.09:.42),.049,near?al:'#a4a9a8','metal');
        if(j===4)wall.R(a,b,h-.106,h,.055,al,'metal');
      }
      wall.F(a,(19.74+lo)/2,.052,.068,19.74-lo,.095,silver);
      if(!near&&i%8===3)wall.F(t,9.9,.08,1.4,19.58,.272,cream,'concrete');
    }
  }
  slab(-384.4,-376.82,426.82,435.03,4.87,.58,cream,'concrete');
  slab(-384.4,-376.82,426.82,435.03,8.31,.49,white,'metal');
  for(const z of [426.835,434.955])for(let i=0;i<6;i++){
    const x=-383.73+i*1.244;
    box(x,6.35,z,1.244,2.97,.075,glass,'skyglass');
    box(x-.622,6.35,z,.059,2.97,.121,slate);
  }
  for(let j=0;j<6;j++)slab(-401.87,-396.5,393+j*9,399+j*9,20.715,.75,al);
}

function mac(g){
  const {slab,box,quad,face,wayfinding}=frame(g,96.54);
  // Deep outer fold. Four sloped faces lead from the shell to a fixed sash.
  function folded(w,a,b,lo,hi,lit,fin){
    const l=a+.355,r=b-.353,y=lo+.851,h=hi-.941;
    const {Q,R,F}=w,D=.57;
    Q([a,lo,D],[b,lo,D],[r,y,0],[l,y,0],'#e2e0da','stone');
    Q([a,hi,D],[b,hi,D],[r,h,0],[l,h,0],'#b5b7b3','stone');
    Q([a,lo,D],[l,y,0],[l,h,0],[a,hi,D],'#aeb2b0','stone');
    Q([b,lo,D],[r,y,0],[r,h,0],[b,hi,D],'#f1f0e8','stone');
    R(l,r,y,h,0,'#172c37','matte');
    R(l+.059,r-.059,y+.067,h-.075,.009,'#71919d',lit?'warmglass':'darkglass');
    R(l,l+.065,y,h,.026,slate,'steel');
    R(r-.065,r,y,h,.026,slate,'steel');
    R(l+.072,l+.114,y+.05,h-.12,.023,shadow,'metal');
    F((a+b)*.5,h-.513,.078,r-l,.067,.13,slate);
    if(lit)R(l+.12,r-.121,h-.27,h-.213,.027,'#f1d5a8','light');
    R(b-.014,b+.008,lo,hi,D+.005,'#b0b1ae','stone');
    if(fin)F((a+b)*.5,h-.495,.31,r-l+.176,.103,.619,white);
    F((a+b)/2,y-.026,.053,r-l,.044,.128,shadow);
  }
  const x=-409.963,start=471.01,n=531.63-start;
  const west=face(x,start,'west');
  const {Q,R,F,S}=west;
  slab(-408.79,-392.12,start,514.23,16.31,17.9,shadow,'concrete');
  slab(-408.79,-360.28,514.23,531.57,16.31,17.9,silver,'concrete');
  slab(-406.33,-394.2,531.55,536.69,16.29,17.9,silver,'concrete');
  slab(-360.32,-356.41,516.59,529.06,16.31,17.9,white,'concrete');
  // Pre-renovation Main Mall frontage. Paired, stacked vent lights in each bay.
  const level=[3.45,7.76,12.02,16.45];
  R(0,n,-1.3,16.5,-.23,'#bebfbb','concrete');
  for(let j=0;j<10;j++){
    const a=j*5.5;
    F(a,8.15,.18,.32,16.7,.68,'#c2c1b8','concrete');
    for(let k=-1;k<3;k++){
      const y=k<0?.38:level[k],h=k<0?2.95:y+2.42;
      if(k>=0){
        F(a+2.75,(h+level[k+1])/2,.041,5.5,level[k+1]-h,.41,'#d3d5d0','brick');
        F(a+2.75,level[k+1]-.366,.098,5.5,.735,.385,'#b8bab8','concrete');
        if(j===7||j===8&&k===0){F(a+2.75,y+1.21,.09,5.5,2.43,.38,white,'brick');continue}
      }
      R(a,a+5.5,y,h,.003,'#465a65',(j*7+k)%11?'darkglass':'warmglass');
      F(a+2.75,y,.091,5.5,.094,.28,al);
      for(let q=0;q<2;q++){
        const l=a+.94+q*2.75;
        for(const t of [l,l+.775,a+2.75])F(t,(y+h)/2,.073,.067,h-y,.13,al);
        for(let t=1;t<5;t++)F(l+.39,y+(h-y)*t/5,.083,.78,.043,.097,al);
        if((j*3+q+k)%5===0){
          const v=y+(h-y)*.4;
          Q([l,v-.45,.32],[l+.78,v-.45,.32],[l+.78,v,.12],[l,v,.12],glass,'glass');
          F(l+.39,v-.45,.32,.82,.048,.064,white);
          for(const t of [l,l+.78])west.L([t,v-.45,.32],[t,v,.12],.044,.044,al);
        }
      }
    }
  }
  for(const t of [55,60.4])F(t,8.1,.16,.37,16.9,.83,white,'concrete');
  for(let k=0;k<=3;k++){
    const h=level[k];
    R(55.15,60.3,k?level[k-1]:.1,h,.034,glass,'glass');
    for(const a of [56.8,58.6])F(a,h-2,.08,.068,4.02,.11,al);
    F(57.72,h-.42,.39,5.25,.78,1.12,'#b5b6ad','concrete');
    F(57.72,h,.61,5.32,.082,1.58,white);
    F(57.72,h-2.23,.12,5.32,.07,.16,al);
  }
  const landing=51.8,base=west.H(landing,1)+1.35;
  F(landing,base+1.42,.31,5.56,2.9,.35,slate);
  for(let j=0;j<4;j++){
    const t=landing+(j-1.5)*1.31;
    F(t,base+1.27,.51,1.3,2.57,.08,al);
    F(t,base+1.33,.57,1.13,2.24,.036,glass,'darkglass');
    F(t,base+1.04,.62,1.17,.062,.068,al);
  }
  F(landing,base+2.94,1.21,6.34,.33,2.88,white,'concrete');
  S(landing,base+2.95,2.66,3.94,.31,'MacLeod Building',bronze,white);
  for(const t of [49.42,59.78]){
    const point=(d,r)=>[t,west.H(t,d)+r,d];
    for(const d of [1,3.55,5.86,7.5,9.16]){
      const dh=d<=5.86?1.35:(9.48-d)*.37;
      west.L(point(d,dh),point(d,dh+.94),.065,.065,al);
    }
    for(const h of [.52,.94]){
      west.L(point(1,h+1.35),point(5.86,h+1.35),.055,.055,al);
      west.L(point(5.86,h+1.35),point(9.16,h+.12),.055,.055,al);
    }
  }
  F(n/2,16.63,-.05,n,.364,1.079,white,'concrete');
  F(n/2,16.88,-.06,n,.065,1.109,al);
  // Three other faces repeat the bay spacing and recessed solar shades.
  for(const [wall,length,count] of [[face(-392.1,514.21,'east'),43.2,18],[face(-392.1,471.01,'north'),17.86,7],
    [face(-360.31,514.21,'north'),31.79,13],[face(-394.14,531.56,'south'),33.83,14],
    [face(-406.32,536.66,'south'),12.18,5],[face(-356.39,529.09,'east'),12.5,5]]){
    for(let i=0;i<count;i++){
      const a=i*length/count,b=(i+1)*length/count;
      const lo=wall.sill(a,b,.14);
      wall.R(a,b,lo-1.92,lo,.091,shadow,'concrete');
      wall.R(a,b,lo,3.57,.111,glass,i%3===0?'warmglass':'glass');
      wall.F(a,(3.57+lo)/2,.134,.065,3.57-lo,.158,slate);
      for(let j=0;j<3;j++){
        if(i%5===4)wall.R(a,b,level[j],level[j+1],.436,white,'stone');
        else folded(wall,a,b,level[j],level[j+1],(j+i*2)%3===1,false);
      }
      wall.R(a,b,16.45,16.77,.44,white,'concrete');
    }
  }
  slab(-410.37,-392.04,start,531.67,16.699,.42,white,'concrete');
  slab(-406.32,-394.13,531.56,536.61,16.67,.401,silver);
  slab(-392.1,-360.32,514.216,531.56,16.64,.32,white);
  slab(-360.32,-356.33,516.58,529.1,16.61,.31,white);
  // Short glazed pedestrian bridges. Nothing occupies the public path below.
  for(const [a,b,z,Z] of [[-400.35,-397.23,463.11,471.21],[-405.61,-402.16,536.49,546.08]]){
    for(const h of [4.05,7.29])slab(a,b,z,Z,h,.51,white,'concrete');
    for(const u of [a+.055,b-.055])for(let j=0;j<5;j++){
      const v=z+(Z-z)*j/5;
      box(u,5.408,v+(Z-z)/10,.062,2.746,(Z-z)/5,glass,'skyglass');
      box(u,5.421,v,.11,2.792,.08,slate);
    }
  }
  for(const [u,v,w] of seats){
    const [x,z]=xy(u,v),base=g.ground(x,z);
    g.box([x,base+.16,z],[w,.52,.66],0xa3a098,'concrete',yaw);
    for(let j=0;j<6;j++){
      const [xx,zz]=xy(u,v+(j-2.5)*.106);
      g.box([xx,base+.463,zz],[w+.03,.088,.089],j%3===0?0x956443:0xbb8865,'wood',yaw);
    }
    for(const d of [-.37,.37]){
      const [xx,zz]=xy(u+w*d,v);
      g.box([xx,base+.55,zz],[.043,.267,.57],0x494942,'steel',yaw);
    }
  }
  wayfinding(mPin,'MacLeod Building','Electrical and Computer Engineering','2356 Main Mall');
}
export function kaiser(g,b){
  if(b[6]==='VBL10085')fred(g);
  else if(b[6]==='VBL10099')mac(g);
  else if(b[6]==='VBL10073')esc(g);
  else throw Error('Unknown engineering survey ID');
}
function esc(g){
  const {box,grade,slab,face,beam}=frame(g,97.44);
  const plywood='#d1a173',oak='#9c653d',wood='#b2835e',enamel='#a31b18';
  // Post-and-beam commons with the second storey truss behind transparent panes.
  const x=-369.22,z=482.96,a=449.42;
  slab(-362,-349.21,a,478.42,7.819,10,cream,'concrete');
  slab(-369.03,-354.16,a,482.81,3.914,.452,plywood,'wood');
  slab(-369.41,-353.63,449.26,483.16,4.28,.432,white);
  slab(-371.23,-347.96,448.93,484.46,8.06,.463,plywood,'wood');
  slab(-371.31,-347.88,448.85,484.54,8.49,.484,'#686f73');
  slab(-371.34,-347.85,448.8,484.57,8.54,.078,slate);
  slab(-369.27,-354.37,447.91,450.48,8.46,.777,silver);
  slab(-353.71,-349.22,477.11,483.47,7.79,10,enamel,'matte');
  slab(-353.72,-349.21,447.98,452.18,7.76,9.63,'#a12a1f','matte');
  slab(-369.1,-361.87,449.26,449.54,7.99,9.45,'#a8251c','matte');
  for(let j=0;j<13;j++){
    const v=450.13+j*2.81;
    box(-360.42,7.44,v,17.69,.299,.164,oak,'wood');
    box(-359.96,7.53,v-.44,12.11,.072,.161,warm,'light');
    box(-364.42,3.426,v,7.919,.067,.136,warm,'light');
  }
  // Service side with alternating silver cladding and recessed borrowed lights.
  for(const [w,len,count] of [[face(-349.21,477.11,'east'),24.94,10],[face(-349.21,a,'north'),12.7,5]]){
    for(let j=0;j<count;j++){
      const l=len*j/count,r=l+len/count;
      w.R(l,r,-1.7,7.87,.12,'#b3b9bd','metal');
      w.F(l,3.64,.162,.038,7.98,.063,shadow);
      w.R(l+.154,r-.132,4.58,6.82,.158,glass,j%3===1?'warmglass':'glass');
      if(j%3===1)w.R(l+.39,r-.36,1.535,3.05,.155,glass,'glass');
    }
  }
  for(const [wall,len,n,south] of [[face(x,z,'south'),15.5,8,true],[face(x,449.6,'west'),33.36,18,false]]){
    const {R,F,L}=wall;
    const inset=south?.95:1.04;
    for(let i=0;i<n;i++){
      const l=len*i/n,r=len*(i+1)/n,m=(l+r)/2,d=r-l;
      const h=wall.sill(l,r,-inset);
      R(l,r,h-.938,h,-inset,shadow,'concrete');
      if((south&&i>=5)||(!south&&i===6))wall.double(l,r,2.785,-inset,white);
      else R(l,r,h,3.52,-inset,'#92b9bc','poolglass');
      R(l,r,h,3.628,-inset-3.07,'#a6afa5',i%4?'warmglass':'glass');
      F(l,1.88,-inset,.098,3.72,.147,white);
      F(m,2.792,-inset,d,.079,.16,white);
      F(m,h,-inset,d,.13,.124,white);
      R(l,r,4.17,7.641,-.31,'#9dbbc4','poolglass');
      R(l,r,4.316,7.641,-3.06,glass,i%3?'warmglass':'glass');
      F(l,5.906,-.22,.087,3.46,.143,silver);
      F(m,5.85,-.22,.061,3.44,.103,silver);
      F(m,6.877,-.248,d,.062,.105,al);
      F(m,6.65,-1.81,.728,.072,.137,warm,'light');
      F(m,4.058,-.07,d-.019,1.228,.47,'#acb3b6');
      if(i%3===2){
        R(l+.162,r-.2,3.89,4.56,.171,slate,'matte');
        for(let t=0;t<6;t++)F(m,3.955+t*.107,.193,d-.367,.032,.089,shadow);
      }
      F(m,4.901,-.961,d,.237,.243,wood,'wood');
      F(m,7.25,-.961,d,.252,.242,wood,'wood');
      L([l,i%2?4.89:7.23,-.961],[r,i%2?7.23:4.89,-.961],.202,.151,wood,'wood');
    }
    for(const y of [3.478,3.85,4.695])F(len*.5,y,.17,len,.032,.051,shadow);
  }
  for(const v of [451.2,456.15,461.1,466.05,471,475.95,480.9]){
    const bot=grade(-369.18,v)-.124;
    box(-369.18,(3.48+bot)/2,v,.251,3.48-bot,.261,wood,'wood');
    box(-369.18,bot+.265,v,.292,.475,.289,slate);
    box(-365.45,3.368,v,7.91,.232,.289,plywood,'wood');
    box(-369.76,3.398,v,.156,.045,.175,warm,'light');
  }
  // Return the external escape stair up the red stairwell. The foot is set
  // behind the public route. Higher steps bridge the service lane.
  const y0=grade(-353.58,483.57)+.09;
  for(let i=0;i<19;i++){
    const y=y0+(4.24-y0)*(i+1)/19;
    box(-353.54+i*.29,y-.088,483.93,.305,.176,1.282,silver,'concrete');
    if(i%2===0)box(-353.54+i*.29,y+.481,484.55,.039,1.062,.039,al,'steel');
  }
  for(const v of [483.31,484.55]){
    beam([-353.72,y0-.075,v],[-348.13,4.09,v],.121,.269,white);
    beam([-353.74,y0+1.096,v],[-348.13,5.278,v],.055,.051,silver,'steel');
  }
  slab(-348.28,-343.08,482.17,484.57,4.245,.231,al);
  for(const v of [482.22,484.56]){
    box(-345.69,5.275,v,5.228,.05,.05,silver);
    for(let j=0;j<21;j++)box(-348.19+j*.248,4.744,v,.028,1.02,.029,al);
  }
  for(let i=0;i<10;i++){
    const x=-368.43+i*1.477;
    box(x,3.445,482.59,.172,.041,.19,warm,'light');
    box(x,7.417,482.81,.163,.061,.118,warm,'light');
    box(x,7.43,480.13,1.018,.089,.165,warm,'light');
    box(x,2.98,481.446,.92,.067,.158,white,'light');
  }
  for(let j=0;j<3;j++){
    const x=-363.71+j*1.54;
    box(x,1.063,481.02,1.43,.121,.691,wood,'wood');
    for(const t of [-.564,.564])box(x+t,.632,481.02,.059,.934,.507,silver);
  }
  for(const u of [-352.74,-350.06]){
    box(u,6.968,483.5,.254,.117,.203,warm,'light');
    box(u,6.83,483.53,.291,.148,.127,bronze);
    box(u,6.927,483.623,.23,.023,.03,warm,'light');
    box(u,7.52,483.895,.163,.064,.172,warm,'light');
  }
  face(-356.14,482.1,'south').S(0,3.113,.034,3.89,.241,'Engineering Student Centre',white,'#37464b');
}
