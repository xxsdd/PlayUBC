// AMS Student Nest. UBC VBL10407 is a *roof* outline. Ground-level returns,
// the open air below the Great Hall, and the stepped west wing are laid out
// separately, from DIALOG/B+H's 2012 A201–A205 and the built photographs.
// U,V are metres east and south in the same 28° frame as MacInnes Field.
const yaw=28*Math.PI/180, c=Math.cos(yaw), s=Math.sin(yaw);
const xy=(u,v)=>[c*u+s*v,-s*u+c*v];
const origin=88.23;
const P=(u,y,v)=>[c*u+s*v,origin+y,-s*u+c*v];
// Perimeter of the public ground floor. Points progress along the west wall,
// around the café and the two rounded ends facing the event space.
const footprint=[
  [-186.32,-17],[-186.32,27.2],[-186.32,38.3],
  [-188.38,39.36],[-189.72,41.1],[-190.18,43.2],[-189.9,45.4],
  [-188.73,47.6],[-186.69,49.56],[-183.9,51.08],[-180.82,51.89],
  [-174.76,51.89],[-170.95,52.9],[-168.1,55.77],[-165.22,57.35],
  [-161.03,57.35],[-161.03,52.38],[-159.11,52.38],[-159.11,56.4],
  [-158.53,58.8],[-157.12,60.53],[-154.95,61.32],[-152.76,60.9],
  [-150.91,59.36],[-149.44,56.7],[-148.4,52.3],[-147.55,46.8],
  [-146.95,35.2],[-146.95,22.24],[-146.95,17.76],[-147.48,16.4],
  [-149.27,15.1],[-151.14,14.38],[-151.14,10.24],[-149.25,9.72],
  [-147.84,8.25],[-147.03,5.38],[-147.03,-8.72],
  [-147.4,-15.69],[-148.71,-22.4],[-150.18,-26.87],[-151.76,-28.9],
  [-153.7,-29.69],[-155.71,-29.5],[-157.53,-28.45],[-159.21,-25.64],
  [-160.42,-25.64],[-160.42,-29.65],[-167.32,-29.65],[-167.32,-27.72],
  [-170.05,-27.72],[-171.83,-30.42],[-174.51,-32.2],[-177.6,-32.92],
  [-180.86,-32.77],[-183.85,-31.78],[-186.49,-29.97],[-188.23,-27.4],
  [-189.27,-24.54],[-189.2,-21.74],[-188.38,-19.24]
];
const columns=[
  [-191.14,23.0,10.05],[-191.14,31.0,5.55],[-191.14,39.0,5.55],[-191.14,55.1,5.55],
  [-181.7,55.1,5.55],[-172.55,55.1,5.55],[-191.12,-13.68,5.55],[-191.12,-32.7,5.55],
  [-140.06,-31.3,5.55],[-140.06,-16.1,5.55],[-142.85,1,5.55],[-142.85,13.34,5.55],
  [-142.85,28.6,5.55],[-142.85,41.04,5.55],[-140.06,53.52,5.55]
];
const foot=[[-152.03,80.56],[-152.03,83.4],[-145.21,83.4],[-145.21,80.56]];
export function nestObstacles(){
  // No solid footprint under either cantilever. Include the working width
  // of the slanting legs up to head height, rather than their ceiling span.
  const rings=[footprint,foot];
  for(const [u,v] of columns)rings.push([[u-.4,v-.4],[u+.4,v-.4],[u+.4,v+.4],[u-.4,v+.4]]);
  return rings.map(r=>r.map(q=>xy(...q)));
}

export function nest(g,b){
  const alu='#afb9bf',frost='#dce1de',cream='#ded8cb',iron='#243238',blue='#476676';
  const bronze='#513839',edge='#39292a',cedar='#aa6437',glow='#fff5dc',lime='#e9b728';
  const grade=(u,v)=>g.ground(...xy(u,v))-origin;
  const box=(u,y,v,w,h,d,col,k='metal')=>g.box(P(u,y,v),[w,h,d],col,k,yaw);
  const seg=(a,b,w,d,col,k='metal')=>g.beam(P(...a),P(...b),w,d,col,k);
  const poly=(r,col,k='metal')=>g.quad(r.map(a=>P(...a)),col,k);
  function face(a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),ax=dx/l,az=dz/l;
    const angle=yaw-Math.atan2(dz,dx);
    const p=(x,y,z=0)=>P(a[0]+x*ax-z*az,y,a[1]+x*az+z*ax);
    const panel=(l,r,h,t,d,col,k='metal')=>g.quad([p(l,h,d),p(r,h,d),p(r,t,d),p(l,t,d)],col,k);
    const drum=(x,y,z,w,h,d,col,k='metal')=>g.box(p(x,y,z),[w,h,d],col,k,angle);
    const floor=x=>grade(a[0]+ax*x,a[1]+az*x);
    return {p,panel,drum,angle,l,floor};
  }
  function column(x,z,h,r=.41){
    const low=grade(x,z)-.41;
    for(let i=0;i<12;i++){
      const point=(j,y)=>[x+r*Math.cos(j*Math.PI/6),y,z+r*Math.sin(j*Math.PI/6)];
      poly([point(i,low),point(i+1,low),point(i+1,h),point(i,h)],'#bcbab5','concrete');
    }
  }
  for(const a of columns)column(...a);
  // Ground-floor curtain wall follows the DEM, with each transom above
  // the highest point of its bay. The narrow rail is clear of the paving.
  for(let i=0;i<footprint.length;i++){
    const a=footprint[i],b=footprint[(i+1)%footprint.length];
    const {p,panel,drum,l,angle,floor}=face(a,b);
    const n=Math.max(1,Math.round(l/1.57)),w=l/n;
    const high=i===0?6.6:5.61;
    for(let j=0;j<n;j++){
      const x=w*j,X=x+w,m=x+w*.5;
      const y=Math.max(floor(x),floor(X),floor(m))+.245;
      const doors=(i===1&&(j===0||j===1))||(i===14&&(j===0||j===1))||i===32||i===47;
      const ruby=i>=13&&i<=15,lit=i<20||i>43||j%4===0;
      panel(x,X,y-1.24,y,0,'#918d85','concrete');
      const belt=y+2.52;
      panel(x,X,y,belt,0,ruby?'#919c75':'#51757a',lit?'warmglass':'glass');
      panel(x,X,belt,high,0,blue,lit?'warmglass':'darkglass');
      drum(x,y+(high-y)/2,.038,.071,high-y,.138,iron);
      drum(m,belt,.047,w,.089,.158,iron);
      drum(m,y,.054,w,.074,.135,alu);
      if(doors){
        drum(m,y+1.26,.076,.065,2.52,.14,alu);
        for(const dx of [-.139,.139])drum(m+dx,y+1.1,.183,.047,.87,.053,alu);
        drum(m,belt+.235,.17,w,.32,.178,iron);
        if(j===1||i===14&&j===0)g.sign('THE NEST',p(m,belt+.235,.271),w*.94,.252,angle,'#f3f2ec',iron);
      }else if(i>3&&i<12){
        drum(m,y+.88,.046,w,.11,.076,'#cbcbbf');
        drum(m,y+.64,.029,w,.155,.067,'#a15d34','wood');
      }
      if((j+i)%3===0&&high>belt+.62)drum(m,high-.26,.148,w*.76,.043,.08,glow,'light');
    }
  }
  // The southwest and northeast boxes are clad in short, vertically
  // seamed brown cassettes. Some openings span both levels, with pale
  // green spandrels and a small operable sash below the vision panel.
  function cladding(a,b,n,opts={}){
    const {panel,drum,l}=face(a,b),w=l/n;
    const bottom=opts.high?10.03:5.55;
    for(let i=0;i<n;i++){
      const x=i*w,mid=x+w*.5;
      panel(x+.008,x+w-.008,bottom,16.46,.012,['#694b46','#624742','#654a47','#674944'][i%4]);
      if(opts.blind)continue;
      const wide=(opts.corner&&i>=n-3)||(opts.start&&i<3);
      const continuous=[1,6,10,13,17].includes(i+(opts.phase||0))&&!wide;
      const open=(y,t,large=false)=>{
        const span=wide?w:(large?w*.58:w*.456);
        const op=mid-span*.5,cl=mid+span*.5;
        panel(op-.067,cl+.067,y-.065,t+.057,.027,'#d8dfd5');
        panel(op,cl,y,t,.041,'#a2c6b5');
        const hi=t-(large?.91:.74),lo=y+.66;
        panel(op+.012,cl-.012,lo,hi,.054,blue,(i+Math.floor(y))%4===1?'warmglass':'darkglass');
        if(large)panel(op+.013,cl-.013,y+.19,y+2.95,.055,blue,i%3?'glass':'warmglass');
        else if(!wide||i%3===0)panel(op+.069,cl-.069,y+.079,y+.57,.059,iron,'darkglass');
        else panel(op+.015,cl-.015,y+.03,lo,.054,blue,'darkglass');
        drum(mid,y-.06,.102,span+.18,.053,.19,alu);
      };
      if(continuous&&!opts.high)open(6.88,14.98,true);
      else{
        open(11.18,14.98);
        if(!opts.high)open(6.88,10.49);
      }
    }
    drum(l/2,16.48,.035,l,.146,.194,edge);
    drum(l/2,bottom+.06,.03,l,.12,.143,edge);
  }
  const mass=(u,U,v,V,y,t,col=bronze,k='metal')=>box((u+U)/2,(y+t)/2,(v+V)/2,U-u,t-y,V-v,col,k);
  const trim=(u,U,v,V,y)=>mass(u,U,v,V,y-.056,y,'#a7a6a1');
  const SW=-192.76,NE=-137.36;
  mass(SW,-170.9,28.07,57.23,5.55,16.46);
  mass(SW,-170.9,17.64,28.07,10.03,16.46);
  trim(SW,-170.9,28.07,57.23,5.55);
  trim(SW,-170.9,17.64,28.07,10.03);
  cladding([SW,17.64],[SW,28.07],7,{high:true});
  cladding([SW,28.07],[SW,57.23],20,{corner:true,phase:1});
  cladding([SW,57.23],[-170.9,57.23],15,{start:true});
  cladding([-170.9,17.64],[SW,17.64],14,{high:true,phase:3});
  cladding([-170.9,57.23],[-170.9,28.07],19,{phase:3});
  mass(SW,NE,-35.55,-10.97,5.55,16.46);
  trim(SW,NE,-35.55,-10.97,5.55);
  cladding([SW,-35.55],[SW,-10.97],17,{phase:2});
  cladding([NE,-10.97],[NE,-35.55],17,{phase:3});
  cladding([NE,-35.55],[SW,-35.55],36,{phase:3});
  // The central gallery, stairs and atrium have a separate glazing rhythm.
  function curtain(a,b,ys,count,kind='glass',tint='#527984',rail=iron){
    const {panel,drum,l}=face(a,b),w=l/count;
    const y=ys[0],t=ys[ys.length-1];
    for(let i=0;i<count;i++){
      for(let j=1;j<ys.length;j++){
        const k=kind==='mix'?((i*3+j)%5<2?'warmglass':'glass'):kind;
        panel(i*w,(i+1)*w,ys[j-1],ys[j],.026,tint,k);
      }
    }
    for(let i=0;i<=count;i++)drum(i*w,(t+y)/2,.031,.062,t-y,.139,rail);
    for(const h of ys)drum(l/2,h,.03,l,.073,.156,rail);
  }
  // Skylit west atrium. The vertical textile screens vary in length.
  // Warm glulam uprights are visible between them at the roof line.
  mass(-186.32,-163,-10.97,28.07,6.55,19.5,iron);
  curtain([SW,-10.97],[-186.33,-10.97],[5.59,6.68,10.1,11.44,15.97],4,'mix');
  curtain([-186.32,-10.95],[-186.32,28.04],[6.54,8.94,11.11,13.31,15.54,18.05,19.55],25,'mix','#557a82',alu);
  curtain([-186.32,-22.8],[-186.32,-10.95],[16.48,18.4,21.09],8,'glass');
  curtain([-186.32,-10.95],[-186.32,17.58],[19.55,21.1],18,'glass');
  curtain([-186.32,17.58],[-186.32,30],[16.49,18.4,21.1],8,'glass');
  mass(-186.31,-170.93,-22.8,30,19.5,21.05,'#637a77');
  mass(-186.39,-186.31,-10.89,17.58,19.47,19.53,edge);
  for(let k=0;k<25;k++){
    const v=-10.95+(k+.5)*1.56;
    for(let j=0;j<3;j++){
      const y=[5.95,10.69,15.2][j]+[0,.41,.96,.16,.3][(k+2*j)%5];
      const t=j===2?20.31:y+[3.68,3.86][j];
      if(v>17.5&&j>0)continue;
      const u=-186.95-(k%2)*.15;
      box(u,(y+t)/2,v,.056,t-y,.613,['#aab8bd','#86999f','#919fa9'][(k+j)%3]);
      for(const h of [y+.075,t-.075])box((u-186.35)/2,h,v,-186.35-u,.041,.065,alu);
    }
  }
  for(let v=-10.75;v<28.05;v+=4.62){
    box(-186.48,13.93,v,.253,14.59,.245,cedar,'wood');
    box(-186.69,6.56,v,.57,.11,.47,glow,'light');
  }
  // Ground storey of the central recess is all glass. Keep a continuous
  // opaque soffit between the west atrium and the auditorium spine.
  mass(-186.30,-146.71,-10.97,57.22,5.55,5.82,iron);
  trim(-186.30,-146.71,-10.97,57.22,5.55);
  mass(-170.89,-145.17,-10.97,56.74,5.82,19.3,iron);
  curtain([-170.89,56.74],[-160.13,56.74],[5.77,8.28,10.41,12.5,14.62,16.75,19.3],7,'mix');
  curtain([-170.89,30.02],[-170.89,17.67],[16.49,18.3,19.37],8);
  curtain([-170.89,56.71],[-170.89,30.02],[16.49,18.27,19.36],17);

  // Great Hall at University Boulevard. A continuous pale folded V bears
  // the black return and the twelve-bay, slightly projecting glazed box.
  const hall=-160.12;
  // Split off the glazed end. An eleven-metre recess lets the steel
  // trusses behind the window shift independently of the external fins.
  mass(hall,NE,43.19,73.83,5.57,16.45,'#302b33');
  mass(hall,NE,73.83,83.54,5.57,7.96,'#302b33');
  mass(hall,NE,73.83,83.54,14.84,16.45,'#302b33');
  mass(hall,-155.91,73.83,83.54,7.96,14.84,'#302b33');
  mass(NE-.13,NE,73.83,83.54,7.96,14.84,'#302b33');
  trim(hall,NE,43.19,83.54,5.57);
  mass(-155.96,NE,83.54,85.27,6.51,8.00,'#233444');
  mass(-155.96,NE,83.54,85.27,14.90,15.03,'#233444');
  mass(-155.96,-155.89,83.54,85.27,7.99,14.94,iron);
  mass(NE-.07,NE,83.54,85.27,7.99,14.94,iron);
  const southWindow=[6.54,7.98,9.56,11.64,13.71,14.94];
  curtain([-155.96,85.27],[NE,85.27],southWindow,12,'poolglass','#8197a0');
  // Recess the glazing into a lit double-height room. The physical rails
  // and sprinkler rows remain visible behind the exterior brise-soleil.
  const south=face([-155.96,85.27],[NE,85.27]);
  const strut=(a,b,w,d,col,k='light')=>g.beam(south.p(...a),south.p(...b),w,d,col,k);
  south.panel(0,18.6,7.96,14.84,-11.391,'#f6e5ca','light');
  south.drum(9.29,14.735,-5.73,18.49,.11,11.33,'#e7d6bc','light');
  for(const x of [.11,18.41])south.drum(x,11.48,-5.71,.091,6.94,11.31,'#c5bfb2','light');
  for(let x=.35;x<18.5;x+=.372)
    south.drum(x,14.601,-5.78,.049,.135,10.83,'#c8bda7','light');
  // Howe trusses below the ribbed deck, with a suspended lighting
  // channel on alternate bays, seen through the bottom of the window.
  for(let j=0;j<4;j++){
    const z=-1.43-j*2.84;
    for(const y of [12.89,14.49])south.drum(9.27,y,z,18.44,.181,.20,'#fbf7e8','light');
    for(let i=0;i<14;i++){
      const x=.16+i*1.296;
      strut([x,12.92,z],[x,14.45,z],.083,.091,'#e0d5c3');
      strut([x,12.92+(i%2)*1.52,z],[x+1.297,14.44-(i%2)*1.52,z],.079,.083,'#e2ded2');
    }
    const y=12.26-.14*(j%2);
    south.drum(9.29,y,z,18.26,.085,.13,'#aba697','light');
    for(let i=0;i<6;i++){
      const x=1.56+i*3.102;
      south.drum(x,(12.91+y)/2,z,.026,12.91-y,.031,alu);
      south.drum(x,y-.085,z,.85,.109,.237,'#fdfcf8','light');
      south.drum(x,y-.241,z,.414,.074,.19,'#fffefd','light');
    }
  }
  // Deep white diagonals, west return, stacked conference screens.
  for(const x of [.34,8.74,17.91]){
    const f=x>9?-1:1;
    strut([x,7.99,-3.51],[x+2.15*f,12.99,-3.51],.437,.415,'#fffcf3');
    if(x===8.74)strut([x,7.99,-3.51],[x-1.28,12.99,-3.51],.307,.337,'#e9eadc');
    south.drum(x,10.47,-3.45,.257,5.03,.389,'#f9f8e8','light');
  }
  for(let i=0;i<7;i++){
    const a=1.08+2.54*i;
    south.panel(a-.751,a+.73,8.03,10.46,-11.25,i%2?'#bbc5bd':'#d0c4ad','light');
    south.drum(a,10.58,-11.17,1.65,.087,.173,glow,'light');
    south.drum(a,9.27,-11.1,.057,2.54,.102,'#9b9d96','light');
  }
  for(let i=0;i<3;i++){
    const x=14.44+i*.97;
    south.drum(x,8.58,-.88,.795,1.16,.119,'#879691','light');
    south.drum(x,9.16,-.88,.82,.046,.13,alu);
  }
  south.drum(9.29,14.03,-.79,18.44,.085,1.42,'#ddcdb9','light');
  for(let i=0;i<7;i++)south.drum(1.28+2.66*i,13.947,-.65,.196,.112,.199,glow,'light');
  for(let i=0;i<12;i++){
    const w=south.l/12,x=i*w;
    south.panel(x+.03,x+w-.03,6.59,7.95,.036,'#2c6170');
    if(i%2===0){
      for(const y of [9.13,9.69])south.drum(x+w*.5,y,.09,w,.084,.126,iron);
      for(const dx of [.072,w-.072])south.drum(x+dx,9.39,.09,.086,.59,.126,iron);
    }
  }
  for(const [y,a,b] of [[10.17,0,12],[10.87,0,12],[11.74,3,12],[12.18,0,12],[12.68,3,10],[13.57,0,12],[14.93,0,12]]){
    const w=south.l/12,len=(b-a)*w;
    south.drum((b+a)*w*.5,y,.361,len+.29,.075,.826,y>14?iron:alu);
    south.drum((b+a)*w*.5,y,.771,len+.3,.099,.05,'#535f68');
  }
  g.sign('6133',south.p(18.19,6.99,.117),.615,.344,south.angle,'#fff','#192934');
  for(const h of [6.55,14.99])south.drum(9.3,h,.035,18.88,.139,.45,alu);
  // Concrete support in the photographed plaza. Bevelled legs, faceted
  // inner throat and a low planter. No full-width wall across the passage.
  const slab=grade(-148.62,81.96);
  const outline=[[-2.32,slab-.42],[2.32,slab-.42],[5.34,5.63],[3.41,5.63],[.93,.91],[-.93,.91],[-3.41,5.63],[-5.34,5.63]];
  const vPt=(i,z)=>[-148.62+outline[i][0],outline[i][1],z];
  for(const z of [80.85,83.08])for(const row of [[0,1,4,5],[1,2,3,4],[0,5,6,7]])poly(row.map(i=>vPt(i,z)),'#c4c8ce','concrete');
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    poly([vPt(i,80.85),vPt(i,83.08),vPt(j,83.08),vPt(j,80.85)],'#d7dbd9','concrete');
  }
  box(-148.62,slab-.095,81.98,6.82,.648,2.84,'#a89f93','concrete');
  box(-148.62,slab+.244,81.98,6.62,.041,2.66,'#555438','matte');
  for(const side of [-1,1]){
    for(const h of [1.91,3.73]){
      const inner=.93+2.48*(h-.91)/(5.63-.91),outer=2.32+3.02*(h-slab+.42)/(5.63-slab+.42);
      box(-148.62+side*(inner+outer)/2,h,83.087,outer-inner-.053,.017,.018,'#938f8a','concrete');
    }
    const x=-148.62+side*1.45;
    box(x,slab+.464,83.23,.186,.408,.125,iron);
    box(x,slab+.671,83.23,.164,.054,.129,'#f2f6ff','light');
  }
  // Recessed loops of light in the soffit wrap around the glass vestibule.
  function arc(x,z,rx,rz,a,b,w,y=5.484){
    const point=t=>[x+rx*Math.cos(t),y,z+rz*Math.sin(t)];
    const n=Math.ceil((b-a)*10);
    for(let i=0;i<n;i++)seg(point(a+(b-a)*i/n),point(a+(b-a)*(i+1)/n),w,.048,glow,'light');
  }
  const pi=Math.PI;
  arc(-149.5,71.3,8.1,7.8,-1.92,2.96,.475);
  arc(-145.9,57.68,6.5,7.2,-1.82,1.54,.415);
  for(const x of [-157.05,-151.39,-146.78,-140.11]){
    box(x,5.456,81.22,1.89,.116,.458,alu);
    box(x,5.387,81.22,1.79,.045,.388,'#f6f7ff','light');
  }
  arc(-165.11,47.0,6.95,8.69,.11,3.42,.32);
  arc(-182.04,45.58,9.16,8.79,.0,2.99,.286);
  for(let u=-159;u<-138;u+=1.24)box(u,5.507,63.36,.016,.021,40.08,'#656565');
  for(let v=45.67;v<83;v+=2.53)box(-148.74,5.505,v,22.68,.017,.015,'#66635e');
  for(let v=-34;v<55;v+=4.53){
    for(const u of [-140.12,-145.29]){
      if((v>-11&&v<43)&&(u> -141))continue;
      box(u,5.449,v,.23,.13,.27,iron);
      box(u,5.376,v,.186,.032,.225,glow,'light');
    }
  }
  // Field elevation. The dark zinc wall is a fold, its four rows of slot
  // windows track the slope. Lower row overhangs the curving ground entry.
  const stages=[[5.55,-142.38],[12.52,-139.72],[21.63,-142.55]];
  const interp=(j,y)=>{
    const [y0,x]=stages[j],[y1,X]=stages[j+1];return x+(X-x)*(y-y0)/(y1-y0);
  };
  const sheet=(j,v,V,y,t,o,col,k='metal')=>{
    const p=(z,h)=>[interp(j,h)+o,h,z];
    poly([p(V,y),p(v,y),p(v,t),p(V,t)],col,k);
  };
  mass(-146.79,-142.57,-10.97,43.2,5.55,21.63,'#475258');
  for(const j of [0,1]){
    const [y,u]=stages[j],[t,U]=stages[j+1];
    sheet(j,-10.97,43.19,y,t,0,'#535f63');
    for(let v=-10.91;v<43.15;v+=.43)seg([u+.009,y,v],[U+.009,t,v],.023,.032,'#778080');
    for(const z of [-10.97,43.19])
      poly([[-142.58,y,z],[u,y,z],[U,t,z],[-142.58,t,z]],iron);
    for(let i=0;i<17;i++){
      const v=-10.37+i*3.13,offset=i%4===1?.68:0;
      for(const k of [0,1]){
        const y0=y+(j?1.91:1.24)+k*(j?4.53:3.21)+offset;
        const y1=y0+((i%4===1&&!k)?1.42:.91),V=v+(i%4===1?1.48:1.95);
        sheet(j,v-.095,V+.095,y0-.069,y1+.091,.053,alu);
        sheet(j,v,V,y0,y1,.079,'#61717c',i%5===1?'warmglass':'darkglass');
        if(i%4===1&&!k)sheet(j,v,V,y0+.56,y0+.63,.113,alu);
      }
    }
  }
  mass(-147.06,-142.36,-10.97,43.20,5.47,5.55,'#858683');
  mass(-147.06,-142.53,-10.97,43.20,21.62,21.72,alu);
  mass(-162.44,-142.61,-34.38,56.12,16.47,21.33,'#64706f');
  curtain([-142.61,-11.06],[-142.61,-31.9],[16.51,17.62,20.42],13,'mix');
  mass(-162.41,-142.57,-32.8,53.8,21.3,21.49,alu);
  // The auditorium returns have vertical sun baffles on the west side
  // and five rows of horizontal blades on the playing-field elevation.
  curtain([hall,57.19],[hall,83.51],[6.61,8.29,11.34,14.92],17,'mix');
  curtain([NE,83.48],[NE,43.22],[6.61,8.23,10.02,12.22,14.99],24,'mix');
  for(let v=57.36;v<83.3;v+=.521){
    const high=14.92-.18*Math.cos(v*2);
    box(hall-.246,high/2+3.382,v,.48,high-6.764,.075,'#8e9295');
  }
  for(const y of [8.23,9.98,11.36,12.22,13.49,14.97])
    box(NE+.42,y,63.44,.93,.092,40.74,alu);
  // Glass stair linking the hall and the south entrance. Its cantilevered
  // outer edge breaks the orthogonal footprint of the brown volume.
  const lip=[[-170.9,57.22],[-170.9,59.50],[-167.55,59.50],[-161.17,83.51],[hall,83.51]];
  for(let i=1;i<lip.length;i++){
    const a=lip[i-1],b=lip[i];
    curtain(a,b,[5.66,8.62,11.94,15.98],Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.35)),'mix');
    for(const y of [5.62,16.06])seg([a[0],y,a[1]],[b[0],y,b[1]],.24,.174,iron);
  }
  for(const y of [5.62,16.06]){
    poly([[-170.9,y,57.17],[-170.9,y,59.52],[hall,y,59.52],[hall,y,57.17]],alu);
    poly([[-167.55,y,59.50],[-161.17,y,83.51],[hall,y,83.51],[hall,y,59.5]],alu);
  }
  for(let v=58.15;v<83;v+=.62){
    const u=-167.55+Math.max(v-59.5,0)*.266;
    box(u-.186,10.93,v,.38,10.06,.069,'#7e7e7d');
  }
  // Roof penthouse, north/south glazing and a translucent mechanical veil.
  mass(-161.49,-145.48,-22.82,42.45,21.5,25.0,'#bec2bc');
  mass(-161.59,-145.38,-22.91,42.55,24.98,25.13,frost);
  for(let v=-22;v<42;v+=2.85)
    for(const u of [-161.53,-145.43])box(u,23.26,v,.087,3.43,.055,alu);
  for(let i=0;i<19;i++)box(-145.38,21.57+i*.18,9.8,.077,.042,64.88,'#8c9694');
  for(let i=0;i<5;i++)box(-151.22,25.27,-18.8+i*13.87,2.18,.49,2.04,'#8d9592');
  // Eleven glulam sawteeth above the Agora. Each bay has its own sloped
  // underside and a run of clerestory glazing, extending over the garden.
  for(let i=0;i<11;i++){
    const start=-23.06+i*4.77,end=start+4.77,crest=start+1.24;
    for(const [v,h,V,H] of [[start,20.88,crest,23.19],[crest,23.19,end,20.88]]){
      for(const [dy,color,k] of [[0,cedar,'wood'],[.24,'#cfdbdc','metal']])
        poly([[-187.86,h+dy,v],[-161.65,h+dy,v],[-161.65,H+dy,V],[-187.86,H+dy,V]],color,k);
      for(const x of [-187.86,-185.91,-177.71,-169.23,-161.65])
        seg([x,h+.039,v],[x,H+.039,V],.197,.382,x===-187.86?frost:'#9d5e37',x===-187.86?'metal':'wood');
      if(v===crest)box(-174.67,23.52,v,26.5,.122,.239,alu);
    }
    g.tri([P(-186.31,20.84,start),P(-186.31,23.19,crest),P(-186.31,20.84,end)],'#8e5c42','wood');
    box(-186.48,20.3,start,.31,1.32,.251,cedar,'wood');
    box(-186.56,20.59,start+2.35,.266,.057,4.64,glow,'light');
  }
  for(const u of [-186.1,-178.4,-171.74]){
    box(u,18.7,29.12,.43,4.45,.39,cedar,'wood');
    box(u,16.71,29.12,.57,.41,.55,alu);
  }
  // Planted roof is part of the architecture. No new ground-level trees.
  mass(-192.59,-171.02,17.89,57.09,16.47,16.53,'#9a9791','concrete');
  for(const u of [-189.31,-183.78,-178.25,-172.84]){
    for(const v of [32.3,36.71,41.12,45.53,49.94]){
      box(u,16.764,v,3.5,.46,3.41,'#c6c4b9','concrete');
      box(u,17.02,v,3.29,.12,3.23,'#5a4a32','matte');
      for(let j=0;j<5;j++)box(u-1.26+j*.63,17.10,v,.49,.24+.189*Math.sin(j*6.8+v),3.16,j%2?'#62822e':'#536f31','matte');
    }
  }
  for(let v=19;v<57;v+=2.71)box(-192.37,17.06,v,.045,1.05,.065,alu);
  box(-192.37,17.57,37.68,.065,.067,39.24,alu);
  box(-192.37,17.03,37.68,.041,1.012,39.24,'#93abb3','poolglass');
}
