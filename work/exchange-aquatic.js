// UBC Aquatic Centre, VBL10071. The local u axis follows the surveyed
// north wall. v runs towards the bus platforms. Dimensions are in metres.
// Reference plan, section and four facades: MJMA + Acton Ostry Architects,
// https://www.mjma.ca/campus/university-of-british-columbia-aquatic-centre
// The white folded shell and pools are original procedural geometry.
// The measured roof edge is not a tracing of the glazing beneath the eaves.
function site(b){
  const ring=b[3][0], [ox,oz]=ring[2], [endX,endZ]=ring[1];
  const yaw=Math.atan2(oz-endZ,endX-ox), cos=Math.cos(yaw),sin=Math.sin(yaw);
  const xy=(u,v)=>[ox+cos*u+sin*v, oz-sin*u+cos*v];
  return {ox,oz,yaw,cos,sin,xy};
}
// The building ring is already solid. Leave the cantilever over the entrance
// walkable. Only the low seat wall and steel stands occupy the public plaza.
export function aquaticObstacles(b){
  const {xy}=site(b);
  const rect=(x,z,X,Z)=>[xy(x,z),xy(x,Z),xy(X,Z),xy(X,z)];
  return [rect(25.26,80.89,34.74,81.31),rect(23.78,74.07,24.58,80.71)];
}
export function aquatic(g,b) {
  const {ox,oz,yaw,cos,sin,xy}=site(b);
  const grade=(u,v)=>g.ground(...xy(u,v));
  const deck=grade(2.3,74)+.12;
  const P=([u,h,v])=>[ox+cos*u+sin*v,deck+h,oz-sin*u+cos*v];
  const Q=(a,b,c,d,color,kind='metal')=>g.quad([a,b,c,d].map(P),color,kind);
  const T=(a,b,c,color,kind='metal')=>g.tri([a,b,c].map(P),color,kind);
  const B=(p,size,color,kind='metal',turn=0)=>g.box(P(p),size,color,kind,yaw+turn);
  const S=(a,b,r,color,kind='metal',t=r)=>g.beam(P(a),P(b),r,t,color,kind);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const add=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
  const white='#edf1ef', shade='#abb6b9', zinc='#cdd4d5', charcoal='#26323b', trim='#65757c';
  const lights='#fff3d6';
  // A single folded eave section, from the upper ridge down to the reveal
  // behind the curtain wall head. Sections share endpoints on every facet.
  // The deep notch over the lobby drops almost to the height of the doors.
  const south=[
    [[-5.30,7.95,76.5],[-5.20,7.83,76.46],[-4.92,7.17,76.35],[0,4.95,69.48]],
    [[ 2.25,7.98,75.68],[2.34,7.91,75.63],[2.40,6.20,75.58],[2.3,5.95,74]],
    [[23.65,8.10,74.4],[23.70,8.01,74.38],[23.85,2.68,74.8],[23.85,2.68,73.1]],
    [[54.5,14.25,71.9],[51.9,9.45,70.95],[51.75,9.25,70.97],[51.75,6.15,69.40]],
    [[92.4,10.35,68.35],[91.8,6.67,68.25],[91.65,6.3,68.14],[90.5,5.97,66.6]]
  ];
  const north=[
    [[-5.30,7.95,-1.05],[-5.20,7.83,-1.00],[-4.92,7.17,-.94],[0,4.95,0]],
    [[ 2.25,7.98,-1.05],[2.34,7.91,-1.00],[2.4,6.20,-.94],[2.3,4.9,0]],
    [[23.65,8.10,-1.05],[23.7,8.01,-1.00],[23.85,5.60,-.94],[23.85,4.5,0]],
    [[54.5,14.25,-1.05],[54,10.45,-1.00],[53.25,7.7,-.94],[51.75,6.15,0]],
    [[92.4,10.35,-1.05],[91.8,6.67,-1.00],[91.65,6.30,-.94],[90.5,5.97,0]]
  ];
  // Standing seams run across each fold, including the underside. Long
  // diagonals between four non-coplanar corners form rigid triangular facets.
  function folded(a,b,spacing,offset,colors,seams=true){
    for(let k=0;k<3;k++){
      const A=a[k],C=b[k+1],D=a[k+1],B=b[k];
      T(A,B,C,colors[k]);T(A,C,D,colors[k]);
      if(!seams)continue;
      const n=Math.ceil(Math.hypot(A[0]-B[0],A[2]-B[2])/spacing);
      S(A,B,k===1?.072:.043,k===1?shade:zinc);
      if(Math.abs(A[1]-D[1])+Math.abs(B[1]-C[1])<.54)continue;
      for(let j=1;j<n;j++){
        const t=j/n, off=p=>add(p,...offset);
        const m=off(mix(A,C,t));
        S(off(mix(A,B,t)),m,.021,'#c3cacf');
        S(m,off(mix(D,C,t)),.021,'#c3cacf');
      }
    }
  }
  for(let i=0;i<4;i++){
    folded(south[i],south[i+1],.37,[0,-.009,.007],[white,i<2?'#e3e9eb':'#dee6e9','#d8dedd']);
    folded(north[i+1],north[i],.78,[0,-.004,-.007],[white,'#d9e1e1',zinc],false);
    const a=south[i][0],b=south[i+1][0],c=north[i+1][0],d=north[i][0];
    Q(a,b,c,d,i<2?'#bac5c8':white);
    S(a,b,.095,white);S(c,d,.095,white);
    for(let j=1;j<22;j++)S(mix(a,b,j/22),mix(d,c,j/22),.027,'#d9dfe2');
    S(south[i][3],south[i+1][3],.13,'#a1acaf');
    S(north[i][3],north[i+1][3],.13,'#a1acaf');
  }
  folded(north[0],south[0],.61,[-.008,-.008,0],[white,white,'#c6ccca']);
  folded(south[4],north[4],.64,[.008,-.008,0],[white,white,zinc]);
  // North-south ribbon of skylights separating recreation and race pools.
  for(let i=0;i<16;i++){
    const a=5+3.55*i,z=a+3.49;
    Q([47.24,12.94,a],[54.45,14.31,a],[54.45,14.31,z],[47.24,12.94,z],'#69a7b2','glass');
    S([47.18,12.97,a],[54.53,14.37,a],.09,'#879da2');
  }
  for(const x of [47.21,54.5])S([x,x===54.5?14.36:12.98,5],[x,x===54.5?14.36:12.98,61.8],.15,zinc);
  for(const x of [6.6,14.65]){
    B([x,8.41,30],[6.95,.73,51.25],'#acb7bd');
    for(let j=0;j<10;j++){
      B([x,8.81,7.23+5.07*j],[6.55,.13,4.88],'#89969c');
      for(let n=0;n<5;n++)B([x,8.89,5.55+5.07*j+.85*n],[6.18,.045,.30],'#6d7c82');
    }
  }

  // The glazing tucks back under the western overhang, while the entrance
  // projects forward with sliding doors onto the plaza. Deck elevation
  // stays level, with an external foundation below every pane on the slope.
  // Allow for 8 cm of paving and the 5.75 cm drop of the sill profile
  // below its axis. Allow another 4 cm for DEM creases between jambs.
  // The curb still has over 10 cm exposed below the rail.
  const sillAt=(u,v,min)=>Math.max(min,grade(u,v)-deck+.30);
  function curtain(A,C,n,{lean=0,sillHeight=.07,rail=2.96,glass='#94bcbd'}={}){
    const bottom=a=>[a[0]+lean,sillAt(a[0]+lean,a[2],sillHeight),a[2]];
    const heads=Array.from({length:n+1},(_,j)=>mix(A,C,j/n));
    const feet=heads.map(bottom);
    const r=Math.min(rail,Math.min(A[1],C[1])-.15);
    const at=(p,q)=>mix(p,q,(r-p[1])/(q[1]-p[1]));
    for(let j=0;j<n;j++){
      const h=heads[j],h1=heads[j+1],l=feet[j],l1=feet[j+1];
      Q(add(l,0,-3.5,0),add(l1,0,-3.5,0),l1,l,'#acaeaa','concrete');
      S(l,l1,.115,trim);
      Q(l,l1,h1,h,glass,'poolglass');
      if(j%4===0)S(h,l,.093,zinc,'metal',.09);
      else S(h,l,.051,trim,'steel',.088);
      if(lean&&r>Math.max(l[1],l1[1])+.58)S(at(l,h),at(l1,h1),.065,trim,'steel',.10);
    }
    S(C,feet[n],.09,trim);
    if(!lean&&feet.every(p=>r>p[1]+.58))S(at(feet[0],A),at(feet[n],C),.065,trim,'steel',.10);
  }
  const from=south[0][3],westBase=north[0][3];
  curtain(westBase,from,43,{lean:.75,rail:2.87});
  curtain(south[1][3],south[2][3],12,{rail:2.48});
  curtain(south[2][3],south[3][3],16,{rail:2.42});
  curtain(south[3][3],south[4][3],22,{rail:4.3,sillHeight:.16});
  // Insulated shadow box between the angled public entrance and the
  // full-height lobby return. It closes the small triangular soffit.
  T(from,[2.3,5.32,69.48],south[1][3],white);
  curtain([2.3,5.32,69.48],south[1][3],3);
  curtain(from,[2.3,5.32,69.48],2);
  // Recessed strips at the window head follow the actual fold instead
  // of spanning the notch above the entry. Each bay has a dark reveal.
  for(let i=1;i<4;i++){
    const p=south[i][3],q=south[i+1][3],n=[0,4,5,7][i];
    for(let j=0;j<n;j++){
      const a=mix(p,q,(j+.04)/n),b=mix(p,q,(j+.96)/n);
      S(add(a,0,-.14,-.26),add(b,0,-.14,-.26),.36,zinc,'steel',.16);
      S(add(a,0,-.226,-.19),add(b,0,-.226,-.19),.17,lights,'light',.064);
    }
  }
  for(const v of [69.52,72.55]){
    B([2.21,1.4,v],[.17,2.8,.12],charcoal);
    B([2.55,1.17,v+.18],[.035,.48,.075],zinc);
  }
  B([2.20,2.78,71.05],[.19,.17,3.16],trim);
  B([2.155,2.92,71.05],[.23,.045,3.26],lights,'light');
  B([2.20,1.44,71.04],[.08,2.8,.054],charcoal);
  B([2.2,1.32,71.04],[.045,.07,3.04],zinc);
  for(const v of [70.94,71.14])B([2.12,1.1,v],[.064,.65,.055],white,'steel');
  g.sign('UBC AQUATIC CENTRE',P([.105,3.58,65.25]),7.23,.67,yaw-Math.PI/2,'#f4f8f9','#536973');
  // Raked jambs behind the glass and staggered, shallow lobby fittings.
  for(let i=0;i<17;i++){
    const v=2.15+4*i;
    S([1.04,sillAt(1.04,v,.05),v],[.32,4.91,v],.145,'#e2e7e5');
    S([.39,4.86,v],[18,5.19,v],.16,'#e3e7e6');
    B([3.42,4.56,v],[3.7,.047,.067],lights,'light');
  }
  for(const [u,v,w,d] of [[11.1,8.7,15.2,15.5],[11.1,31.2,15.2,27.6],[11.1,52.4,15.2,13.7]]){
    B([u,2.67,v],[w,5.35,d],'#bdc8c8','stone');
    for(let j=0;j<5;j++)B([u-w/2-.06,1.76,v-d*.36+d*j*.18],[.07,2.34,d*.148],j===3?'#a5b8b9':'#b9d0d1','warmglass');
  }
  B([11.2,2.65,61.25],[14.5,4.39,2.1],'#b2cbd3','warmglass');
  B([11.6,.78,64.5],[13.36,.82,1.45],'#d1dedf');
  B([11.6,1.18,64.5],[13.48,.09,1.55],white);
  for(let j=0;j<18;j++)B([5.95+.67*j,2.37,62.38],[.59,1.57,.04],['#3d85aa','#4f99b8','#3490bc'][j%3],'warmglass');
  for(let j=0;j<3;j++){
    B([6.8+3.79*j,.51,71.52],[2.77,.14,.52],'#a18769','wood');
    for(const dx of [-1,1])B([6.8+3.79*j+dx,.27,71.52],[.14,.46,.46],charcoal);
  }
  S([2.8,4.84,67.8],[20.5,4.84,67.8],.065,lights,'light');
  S([2.94,4.96,68.3],[2.94,4.96,73.5],.05,lights,'light');

  // The DEM rises 1.52 m above the lobby floor under the hall. Keep all
  // water level and above that rise. The stepped viewing apron follows
  // the varying height of the window sill down towards the entry door.
  const hall=1.76,tile='#e2ebe9';
  B([10.47,.40,30],[19.34,1.15,59.92],tile,'stone');
  B([11.27,.066,64.76],[20.74,.684,9.6],tile,'stone');
  Q([2.39,.10,73.94],[20.14,.44,73.18],[20.14,.44,69.56],[2.39,.10,69.56],tile,'stone');
  B([35.93,hall-.84,32.21],[31.64,1.68,64.34],tile,'stone');
  B([70.57,hall-.84,33.23],[37.64,1.68,66.38],tile,'stone');
  // Match the actual oblique curtain line. Set facing back 9 cm so the
  // underside cannot protrude past the exterior face on either corner.
  const apron=(j,t)=>add(mix(south[j][3],south[j+1][3],t),0,0,-.09);
  for(const [j,x0,v0,h0,h1] of [[1,20.1,64.38,.44,.64],[2,23.85,64.38,.64,hall],[3,51.75,66.42,hall,hall]]){
    const a=apron(j,j===1?(x0-2.3)/21.55:0),b=apron(j,1);
    a[1]=h0;b[1]=h1;
    Q(a,b,add(b,0,-1.84,0),add(a,0,-1.84,0),tile,'stone');
    const n=j===3?1:6;
    for(let k=0;k<n;k++){
      const step=(u,v,h,i)=>[u,h+(hall-h)*k/n,v+(v0-v)*i/n];
      const l=i=>step(x0,a[2],h0,i),r=i=>step(b[0],b[2],h1,i);
      const L=l(k+1),R=r(k+1);
      Q(l(k),r(k),R,L,tile,'stone');
      if(n>1){
        const top=add(L,0,(hall-h0)/n,0);
        if(h1===hall)T(L,R,top,'#b8cdcc','stone');
        else Q(L,R,add(R,0,(hall-h1)/n,0),top,'#b8cdcc','stone');
        S(add(L,0,.016,.026),add(R,0,.016,.026),.066,k%2?zinc:'#b2c5c6','metal',.033);
      }
    }
  }
  // Warm reception lighting and cool-white suspended pool luminaires.
  for(const z of [60.1,62.9,65.7]){
    B([10.3,4.62,z],[15.78,.175,.42],'#dae3df');
    B([10.3,4.52,z],[15.56,.051,.23],lights,'light');
  }
  for(const [x,v,w,d,lanes] of [[67.65,32.70,25.4,53.65,10],[35.62,19.35,24.95,24.95,8],[31.33,49.25,16.45,23.42,0]]){
    B([x,hall+.035,v],[w+.74,.09,d+.74],white,'stone');
    B([x,hall+.11,v],[w,.05,d],lanes?'#488eab':'#559da9','light');
    if(!lanes)continue;
    for(let lane=0;lane<lanes;lane++){
      const u=x-w/2+(lane+.5)*w/lanes;
      B([u,hall+.143,v],[.19,.01,d-2.7],'#155069','matte');
      if(lane){
        const px=u-w/(2*lanes);
        B([px,hall+.195,v],[.108,.069,d],lane===lanes/2?'#f4c059':'#c8d2d9','matte');
        for(const side of [-1,1])B([px,hall+.198,v+side*(d/2-2.48)],[.126,.084,4.96],'#ca5740','matte');
      }
      for(const side of [-1,1]){
        const z=v+side*d/2;
        B([u,hall+.146,z-1.6*side],[1.06,.012,.19],'#153e5c','matte');
        B([u,hall+.36,z+.42*side],[.23,.54,.48],'#9fabab');
        B([u,hall+.66,z+.4*side],[.61,.1,.57],'#395c73');
      }
    }
    for(const side of [-1,1]){
      const z=v+side*(d/2-4.8);
      const h=hall+2.20;
      S([x-w/2,h,z],[x+w/2,h,z],.028,zinc);
      for(const u of [x-w/2,x+w/2])S([u,hall,z],[u,h+.13,z],.061,zinc);
      for(let j=0;j<38;j++){
        const u=x-w/2+j*w/38;
        T([u,h,z],[u+.5,h,z],[u+.24,h-.36,z],j%2===0?'#27597b':'#ffc551','matte');
      }
    }
  }
  // Curved leisure channel, central island and paired handrails.
  for(let i=0;i<34;i++){
    const loop=(s,r)=>{
      const a=s*Math.PI*2/34;
      return [44.05+Math.sin(a)*r,hall+.13,54.38+Math.cos(a)*(r+3.26)];
    };
    const a=loop(i,3.57),b=loop(i+1,3.57),c=loop(i+1,.89),d=loop(i,.89);
    Q(a,b,c,d,'#539cae','light');S(a,b,.25,white,'stone',.20);S(c,d,.22,white,'stone',.20);
  }
  for(const x of [26,38,56,80]){
    const z=x<50?61.36:60.26;
    for(const u of [x-.41,x+.41]){
      S([u,hall,z],[u,hall+.82,z],.049,zinc);
      S([u,hall+.82,z],[u,hall+.82,z-.85],.049,zinc);
      S([u,hall+.82,z-.85],[u,hall+.14,z-1.44],.049,zinc);
    }
  }
  for(const v of [4,14.65,25.3,35.95,46.6,57.25,62.46]){
    B([50.8,2.98,v],[1.13,2.54,.84],'#f1e8cf','stone');
    S([50.8,4,v],[53,11.2,v],.84,white,'metal',1.13);
    S([50.8,4,v],[46.5,9.85,v],.84,white,'metal',1.1);
    S([46.5,9.85,v],[22,4.61,v],.44,white,'steel',.75);
    S([53,11.2,v],[88,7,v],.44,white,'steel',.75);
    for(const u of [26,36,58,67,76,85]){
      const h=u<50?4.95+(u-26)*.216:10-(u-58)*.115;
      B([u,h-.32,v],[2.15,.11,.23],lights,'light');
    }
  }
  // A high ribbon of backlight and sloping acoustic soffits. No ceiling
  // pierces the lower edges of the folded end panels.
  Q([22,4.36,1],[46.6,10.12,1],[46.6,10.12,61.5],[22,4.36,61.5],'#dfe7e3');
  Q([53.1,11.48,1],[89,7.36,1],[89,7.36,61.5],[53.1,11.48,61.5],'#d8e1e0');
  Q([46.6,10.13,1],[53.1,11.48,1],[53.1,11.48,61.5],[46.6,10.13,61.5],'#acdedf','warmglass');
  // The east gallery faces across the competition pool. Six blocks of
  // seats separated by aisles, a glazed front rail and a lit exit below.
  B([86,2.53,32.31],[6.34,1.60,53.12],'#6c898d','metal');
  B([82.79,3.24,32.31],[.18,.09,53.12],'#ffedc8','light');
  for(let block=0;block<6;block++){
    const v=10.31+8.81*block;
    B([82.779,2.45,v],[.081,1.27,2.23],'#517179','darkglass');
    for(let i=0;i<7;i++){
      const x=83.34+i*.824,h=3.47+i*.36;
      B([x,(h+3.2)/2,v],[.824,h-3.2,8.81],'#d4d8d2','concrete');
      B([x-.064,h+.112,v],[.52,.15,7.39],i%2?'#658798':'#cedcdb');
      B([x+.201,h+.308,v],[.09,.48,7.39],(i+block)%2?'#9db3bd':'#bacbc8');
    }
    for(const s of [-1,1]){
      const z=v+s*3.75;
      S([82.95,4.52,z],[88.72,7,z],.063,zinc);
      for(let i=0;i<7;i+=2)B([83.34+i*.824,4.05+i*.36,z],[.043,1.18,.043],trim);
    }
    B([82.89,3.942,v],[.036,1.06,7.49],'#a2c6cd','poolglass');
    B([82.89,4.49,v],[.056,.061,7.65],zinc);
    B([87,6.88,v],[.38,.088,8.29],'#fff0cc','light');
  }
  // Low on-deck viewing benches span the south windows on the leisure
  // side. Keep columns, the centre aisle and both glass returns open.
  for(const x of [27.8,34.6,41.4]){
    B([x,1.994,63.32],[5.92,.438,1.19],'#adc0bd','stone');
    B([x,2.256,63.17],[5.96,.12,.62],'#c8ad7f','wood');
    B([x,2.415,63.69],[5.96,.40,.13],'#d1c9a8','wood');
    for(const u of [x-2.83,x+2.83]){
      B([u,2.22,63.11],[.044,.89,.044],trim);
      B([u,2.68,63.21],[.058,.055,.77],trim);
    }
  }
  // South clear span between the final truss and the curtain wall.
  // High strips remain visible from the pavement under the overhang.
  for(let i=2;i<4;i++){
    const p=south[i][3],q=south[i+1][3],n=i===2?5:7;
    for(let j=0;j<n;j++){
      const a=mix(p,q,(j+.09)/n),b=mix(p,q,(j+.91)/n);
      const u=add(a,0,-.05,-2.10),v=add(b,0,-.05,-2.10);
      S(u,v,.32,white,'steel',.16);
      S(add(u,0,-.123,0),add(v,0,-.123,0),.28,'#fff1d5','light',.09);
      for(const t of [.06,.94]){
        const hang=mix(u,v,t);
        S(hang,add(hang,0,2.2,0),.043,zinc);
      }
    }
  }
  for(const u of [25,32,40,49,55,62,69,76,83,88]){
    const x=u<51.75?2:3;
    const a=south[x][3],b=south[x+1][3];
    const [,h,z]=mix(a,b,(u-a[0])/(b[0]-a[0]));
    const foot=sillAt(u,z-.47,.105);
    B([u,(h+foot)/2,z-.47],[.191,h-foot,.191],white);
    B([u,h-.15,z-.47],[.304,.28,.294],zinc);
  }

  // North service strip and the opposite clerestory have fewer openings.
  for(let i=0;i<4;i++){
    const h=north[i][3],k=north[i+1][3];
    if(i<3)curtain(h,k,[1,12,16][i],{rail:3.18,sillHeight:.18});
    else{
      const a=[h[0],-1.9,0],b=[k[0],-1.9,0];
      Q(a,b,k,h,'#bfc6c6','concrete');
      for(let j=0;j<=14;j++){
        const top=mix(h,k,j/14);
        S([top[0],grade(top[0],0)-deck+.104,0],top,.028,shade);
      }
      B([71,4.67,-.072],[36,.97,.11],'#678a92','darkglass');
      for(let j=0;j<23;j++)B([53.23+j*1.61,4.65,-.139],[.069,1.08,.08],trim);
    }
  }
  // The blank spectator side faces the bus exchange loop. Ribbed upper
  // cladding over an inward-leaning precast wall, with paired exit doors.
  const edge=90.5;
  Q([edge,-1.95,0],[edge,-1.95,66.6],[89.66,5.97,66.6],[89.66,5.97,0],'#c1c7c6','concrete');
  Q([89.66,5.97,0],[89.66,5.97,66.6],south[4][3],north[4][3],zinc);
  for(const v of [0,66.6]){
    T([edge,-1.95,v],[edge,5.97,v],[89.66,5.97,v],zinc,'concrete');
  }
  for(let i=0;i<=32;i++){
    const v=i*66.6/32;
    const start=grade(edge,v)-deck+.115;
    S(mix([edge,-1.95,v],[89.66,5.97,v],(start+1.95)/7.92),[89.66,5.97,v],.032,'#929ea1');
  }
  for(const v of [8,11,25,55,61]){
    const foot=grade(edge,v)-deck+.135;
    const x=edge-.35;
    B([x,foot+1.21,v],[.41,2.45,2.59],charcoal);
    for(const d of [-.603,.603]){
      B([x+.22,foot+1.2,v+d],[.058,2.32,1.15],'#7b888b');
      B([x+.27,foot+1.43,v+d],[.07,.65,.36],'#274451','darkglass');
      B([x+.34,foot+.95,v+d],[.057,.052,.64],white);
    }
    B([x+.13,foot+2.58,v],[.68,.14,2.93],trim);
    B([x+.21,foot+2.48,v],[.08,.054,1.68],lights,'light');
  }
  // The entrance plaza has low galvanized inverted U bicycle stands.
  // Their anchors approach the edge of the hardscape from inside the bed.
  for(let i=0;i<8;i++){
    const v=74.1+i*.94,u=24.18,h=grade(u,v)-deck;
    const path=[[u-.37,h-.22,v],[u-.37,h+.63,v],[u-.27,h+.77,v],
                [u,h+.81,v],[u+.27,h+.77,v],[u+.37,h+.63,v],[u+.37,h-.22,v]];
    for(let j=0;j+1<path.length;j++)S(path[j],path[j+1],.051,'#89989d','steel');
  }
  const h=grade(30,81.1)-deck;
  B([30,h+.15,81.1],[9.48,.79,.42],'#b8b5a9','concrete');
  g.sign('UBC AQUATIC CENTRE',P([30,h+.35,81.32]),5.75,.30,yaw,'#665f52','#b8b5a9');
}
