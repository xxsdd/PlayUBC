// MOA, 6393 NW Marine Drive, UBC VBL10235. Arthur Erickson's Great
// Hall has seven nested porticoes. Local x follows its glass face;
// z runs from the reflecting pond toward the Welcome Plaza.
// Survey, floor plan, and photographic references: commons-study/moa.
const c=.37139067635410716,s=.9284766908852579,yaw=Math.atan2(s,c);
const width=11.29,centre=width/2;
const isMuseum=b=>b[3][0].length===54;
function site(b){
  const [ox,oz]=b[3][0][22];
  return (u,v)=>[ox+c*u+s*v,oz-s*u+c*v];
}
// Cross sections of the negative space between UBC landscape hard 749,
// lawn 15138, 15140 and 15141. The narrow lobes turn back toward the lawn.
// Use the same outline for walking, water and the gravel shoreline.
const banks=[
 [-16.9,-20.9,-17.7],[-16,-25.4,-14],[-14,-31,-12],[-11.2,-37.9,-10.5],
 [-9.1,-40.1,-9.2],[-7.3,-39.6,-8.4],[-6.8,-35,-8.3],[-5.5,-28,-8.3],
 [-3.4,-23.25,-8.25],[-1.1,-20.9,-8.2],[1.6,-18.9,-8.2],[4.6,-17.3,-8.2],
 [6.7,-16.58,-8.2],[11.4,-14.97,-7.4],[16,-14.2,-5.64],[21.6,-14.4,-3.5],
 [24.2,-14.45,-2.5],[29.6,-14.55,-1.5],[32.6,-14.6,-1.9],[39.2,-14.4,-2.7],
 [40.7,-14.1,-2.9],[47.8,-12.7,-1.43],[51,-12.6,-.78],[54.4,-12.5,.28],
 [56.8,-12.8,.95],[60.5,-13.62,1.2],[64.2,-15.08,1.1],[67.7,-16.5,.09],
 [71.7,-16.98,-1.1],[75.2,-17.8,-3.15],[79.2,-19.71,-5.5],[82.9,-21.5,-9.14],
 [84.3,-21.5,-10.78],[85.7,-20.9,-13.43],[86.8,-19.3,-16.1],[87.2,-18.04,-17.72],
];
export function moaWater(b){
  if(!isMuseum(b))return [];
  const xy=site(b);
  return [[...banks.map(([x,v])=>xy(x,v)),...banks.slice().reverse().map(([x,,v])=>xy(x,v))]];
}
const entry=[3.68,9.52],stands=[74.24,76.39,78.56];
function frame(b){
  const [ne,nw,sw,se]=b[3][0],l=Math.hypot(se[0]-ne[0],se[1]-ne[1]);
  const w=Math.hypot(nw[0]-ne[0],nw[1]-ne[1]);
  const a=(se[0]-ne[0])/l,d=(se[1]-ne[1])/l;
  const point=(x,z)=>[ne[0]+a*x+d*z,ne[1]+d*x-a*z];
  return {w,l,point,angle:-Math.atan2(d,a)};
}
export function moaObstacles(b){
  function square(xy,x,z,w,d){
    return [[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]].map(p=>xy(...p));
  }
  if(!isMuseum(b)){
    const {l,point}=frame(b);return [square(point,l/2,.32,.404,.39)];
  }
  const xy=site(b);
  return stands.flatMap(z=>entry.map(x=>square(xy,x,z,.244,.653)));
}

// The two smaller surveyed rings are timber buildings at the outdoor
// exhibits. Retain their structural form, with undecorated timber volumes
// at the house poles. No crests, figures or carved designs are copied.
function cedarHouse(g,b){
  const {w,l,point,angle}=frame(b),big=l>9;
  const top=Math.max(...b[3][0].map(p=>g.ground(...p)))+.114;
  const h=big?3.52:2.65,rise=big?1.48:1.045;
  const P=(x,y,z)=>{const [X,Z]=point(x,z);return [X,top+y,Z];};
  const box=(x,y,z,W,H,D,col)=>g.box(P(x,y,z),[W,H,D],col,'wood',angle);
  const beam=(a,b,w,d,col)=>g.beam(P(...a),P(...b),w,d,col,'wood');
  const cedar=[0x95816c,0x766653,0x8a7868,0x988573,0x816b56,0x8b7762,0x766c5f];
  const dark=0x51463b;
  for(const z of [0,-w]){
    box(l/2,(h-1.1)*.5,z,l,h+1.1,.187,dark);
    const count=Math.ceil(l/.391);
    for(let j=0;j<count;j++){
      box(l*(j+.5)/count,(h-.96)/2,z+(z?-.087:.087),l/count-.008,h+.96,.091,cedar[(j*11)%7]);
    }
    box(l/2,.145,z,l+.295,.385,.323,dark);
    g.tri([P(0,h,z),P(l,h,z),P(l/2,h+rise,z)],cedar[1],'wood');
    for(const u of [0,l]){
      box(u,h*.5-.35,z,.328,h+.985,.339,cedar[2]);
      beam([u,h-.161,z],[l/2,h+rise-.166,z],.346,.399,dark);
    }
    box(l/2,h/2+rise/2-.3,z,.315,h+rise+.659,.314,cedar[3]);
  }
  for(const u of [0,l]){
    const n=Math.ceil(w/.38);
    for(let i=0;i<n;i++)box(u,h*.5-.52,-w*(i+.5)/n,.169,h+1.044,w/n-.006,cedar[(i*5)%7]);
    box(u,h-.106,-w/2,.27,.29,w+1.27,cedar[1]);
    box(u,.111,-w/2,.25,.375,w,dark);
    const edge=u===0?-.375:l+.375;
    const p=(t,v)=>P(edge+(l*.5-edge)*t,h-.05+(rise+.32)*t,v);
    for(let i=0;i<8;i++){
      const a=i/8,b=(i+1)/8;
      g.quad([p(a,.60),p(a,-w-.55),p(b,-w-.55),p(b,.60)],cedar[(i+4)%7],'wood');
      beam([edge+(l*.5-edge)*a,h-.035+(rise+.32)*a,.619],
           [edge+(l*.5-edge)*a,h-.035+(rise+.32)*a,-w-.60],.047,.058,dark);
    }
  }
  for(let j=0;j<7;j++){
    const x=.23+(l-.46)*j/6,y=h+.03+rise*(1-Math.abs(x*2/l-1));
    box(x,y,-w/2,.294,.316,w+2.012,cedar[3]);
    box(x,y,.973,.237,.242,.082,0xb59b7d);
  }
  const height=big?10.55:7.98;
  for(let j=0;j<14;j++){
    const pt=(k,t)=>{const a=k*Math.PI/7,r=.387-.081*t;
      return P(l/2+r*Math.cos(a),-.708+(height+.708)*t,.334+r*Math.sin(a));};
    g.quad([pt(j,0),pt(j+1,0),pt(j+1,1),pt(j,1)],0x80644e,'wood');
    g.tri([pt(j,1),pt(j+1,1),P(l/2,height,.334)],cedar[0],'wood');
  }
}
export function moa(g,b){
  if(!isMuseum(b)){cedarHouse(g,b);return;}
  const ring=b[3][0],xy=site(b),[ox,oz]=ring[22];
  const outline=ring.map(([x,z])=>[(x-ox)*c-(z-oz)*s,(x-ox)*s+(z-oz)*c]);
  const floor=g.ground(ox,oz)+.347;
  const grade=(x,z)=>g.ground(...xy(x,z))-floor;
  const P=([x,y,z])=>{const [X,Z]=xy(x,z);return [X,floor+y,Z];};
  const B=(x,y,z,w,h,d,col,mat='concrete',r=0)=>g.box(P([x,y,z]),[w,h,d],col,mat,yaw+r);
  const Q=(a,b,c,d,col,mat='concrete')=>g.quad([a,b,c,d].map(P),col,mat);
  const T=(a,b,c,col,mat='matte')=>g.tri([a,b,c].map(P),col,mat);
  const S=(a,b,w,d,col,mat='steel')=>g.beam(P(a),P(b),w,d,col,mat);
  const sign=(a,x,y,z,w,h,fg,bg)=>g.sign(a,P([x,y,z]),w,h,yaw,fg,bg);
  const bone=0xd9cdb8,cement=0xc1b5a0,smoke=0x998e7d,coal=0x344140,
        glass=0x73959b,steel=0x626564,trim=0x8a938d,lit=0xffe2ae,
        teak=0x916041,cedar=0xb4754b;
  let seed=10235;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // A common stepped foundation carries each pane above the higher end
  // of its sill. Only the concrete boot below it penetrates the terrain.
  function level(a,b){
    return Math.max(0,grade(...a)+.117,grade(...b)+.117,
      grade((a[0]+b[0])/2,(a[1]+b[1])/2)+.117);
  }
  function curtain(a,b,h,n,main=false){
    const [x,z]=a,dx=b[0]-x,dz=b[1]-z,L=Math.hypot(dx,dz),lo=level(a,b);
    const p=(f,y,k=0)=>[x+f*dx+k*dz/L,y,z+f*dz-k*dx/L];
    const foot=Math.min(grade(...a),grade(...b),-1.85)-.24;
    Q(p(0,foot),p(1,foot),p(1,lo),p(0,lo),smoke);
    S(p(0,lo),p(1,lo),.23,.157,steel);
    S(p(0,h-.035),p(1,h-.035),.189,.094,steel);
    const door=main?2.545:lo;
    const count=main?8:Math.ceil((h-lo)/1.67);
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n;
      Q(p(a,lo),p(b,lo),p(b,h),p(a,h),glass,'poolglass');
      // Do not put an office-interior atlas behind the gallery. A second
      // tinted lite and a low, real plinth give the base of the facade depth.
      if(main){
        Q(p(a,lo+.052,-.56),p(b,lo+.052,-.56),p(b,2.29,-.56),p(a,2.29,-.56),0x335360,'poolglass');
        B(...p((a+b)/2,.275,-1.52),L/n-.023,.51,.868,0x657268,'stone');
        B(...p((a+b)/2,.54,-1.52),L/n-.018,.061,.881,0x464c43,'metal');
      }
    }
    for(let j=1;j<n;j++){
      const k=j/n;
      S(p(k,lo,.035),p(k,h,.035),.016,.02,trim);
      if(main)S(p(k,lo,.02),p(k,2.47,.02),.088,.107,0x493e33);
      for(let i=1;i<count;i++){
        const y=door+i*(h-door)/count;
        const q=p(k,y,.05);
        B(...q,.11,.13,.12,0x3d3f3d,'steel');
        B(...p(k,y,.133),.051,.052,.042,trim,'metal');
      }
    }
    for(let i=1;i<count;i++){
      const y=door+i*(h-door)/count;
      S(p(0,y,.013),p(1,y,.013),.014,.016,trim);
    }
    if(main){
      S(p(0,2.511),p(1,2.511),.347,.477,cement,'concrete');
      S(p(0,2.24),p(1,2.24),.203,.049,0x585149);
    }
  }

  // Great Hall. Each frame is lower and wider than the one in front. The
  // plan follows the survey; beam heights, the open channel section and the
  // curved rooflights were solved from four photographs by Hellotravisss
  // (1 November 2026, see docs/building-references.csv).
  const tier=i=>({left:-3.71*i,right:width+3.71*i,z:3.119*i,h:15.2-1.37*i});
  const depth=1.57,front=-.9,back=1.05,shell=.3;
  for(let i=0;i<6;i++){
    const {left:l,right:r,z,h}=tier(i),soffit=h-depth;
    const span=r-l+7.4,rib=(front+back)/2;
    for(const x of [l,r]){
      const foot=grade(x,z)-.385;
      B(x,(h-.2+foot)/2,z+rib,.56,h-.2-foot,back-front-shell*2-.01,bone);
      if(i===5)continue;
      const next=tier(i+1),a=z+back-shell,b=next.z+front+shell,low=next.h-depth;
      curtain([x,a],[x,b],low,1);
      // Clear returns rise above the lower beam to meet the rooflight.
      Q([x,low+.02,a],[x,soffit,a],[x,next.h-.15,b],[x,low+.02,b],glass,'poolglass');
    }
    // An inverted channel, open below and at both ends.
    B(centre,h-depth/2,z+front+shell/2,span,depth,shell,bone);
    B(centre,h-depth/2,z+back-shell/2,span,depth,shell,bone);
    B(centre,h-.13,z+rib,span,.26,back-front-shell*2,bone);
    if(i===0)curtain([l+.28,z+.219],[r-.28,z+.219],soffit,4,true);
    else{
      const prev=tier(i-1);
      for(const [a,b] of [[l+.28,prev.left-.28],[prev.right+.28,r-.28]])
        curtain([a,z+.264],[b,z+.264],soffit,2);
    }
    if(i===5)continue;
    // Raking fins cross the gap between beams under a quarter-round rooflight.
    const next=tier(i+1),a=z+back,b=next.z+front,n=4+i*2;
    for(let j=0;j<=n;j++){
      const x=l+(r-l)*j/n;
      S([x,h-.72,a-.05],[x,next.h-1.2,b+.05],.26,.42,cement,'concrete');
      if(j===n)continue;
      const X=l+(r-l)*(j+1)/n;
      const arc=k=>{const t=k*Math.PI/12;return [h-.12-(h-next.h)*(1-Math.cos(t)),a+(b-a)*Math.sin(t)];};
      for(let k=0;k<6;k++){
        const [y,v]=arc(k),[Y,V]=arc(k+1);
        Q([x,y,v],[X,y,v],[X,Y,V],[x,Y,V],0x6f8a94,'skyglass');
      }
      for(let k=0;k<6;k+=2){
        const [y,v]=arc(k),[Y,V]=arc(k+2);
        S([x,y,v],[x,Y,V],.045,.045,steel);
      }
      if(j%2===0)B((x+X)/2,soffit-.03,z+rib,X-x-.52,.052,.079,lit,'light');
    }
  }
  // Six frames, then a flat concrete roof back to the galleries.
  {
    const {left:l,right:r,z,h}=tier(5),low=h-depth;
    B(centre,low-.17,(z+back+21.5)/2,r-l+.5,.34,21.5-z-back,cement);
    for(const x of [l,r]){
      const lo=grade(x,19)-.385;
      B(x,(low+lo)/2,(z+back+21)/2,.34,low-lo,21-z-back+.3,bone);
    }
  }
  // Cased structural supports and a gallery backdrop provide depth through
  // the glazing. Only uncarved silhouettes denote the interior displays.
  B(centre,-.091,10.712,18.70,.154,21.18,0x948b7b,'stone');
  for(let i=0;i<5;i++){
    const {left,right,z}=tier(i);
    for(const x of [left-1.846,right+1.846]){
      const d=z+3.71,l=level([x,d],[x,d+1]);
      B(x,l-.068,d,3.64,.197,3.575,0xa69a85,'stone');
    }
  }
  for(const [x,z,h,r] of [[1.34,2.7,11.95,.414],[9.18,4.66,10.8,.481],
                           [-1.57,7.399,8.66,.394],[12.527,9.16,8.871,.444],
                           [-6.15,12.06,6.809,.365],[16.198,13.86,5.853,.505]]){
    B(x,.202,z,1.47,.476,1.525,0x615747,'stone');
    for(let k=0;k<11;k++){
      const p=(j,t)=>[x+Math.sin(j*Math.PI*2/11)*r*(1-.264*t),.364+h*t,
                       z+Math.cos(j*Math.PI*2/11)*r*(1-.264*t)];
      Q(p(k,0),p(k+1,0),p(k+1,1),p(k,1),iTimber(k),'wood');
      T(p(k,1),p(k+1,1),[x,.364+h,z],teak,'wood');
    }
    function iTimber(k){return [0x784b32,0x845739,0x805336][k%3];}
  }
  for(const [x,z] of [[4.05,6.84],[6.88,10.18],[-4.64,16.48],[13.46,15.611]]){
    const base=level([x-1.6,z],[x+1.6,z]);
    B(x,base+.342,z,3.1,.762,1.14,teak,'wood');
    B(x,base+1.235,z,3.066,1.026,1.091,0x8db0af,'poolglass');
    B(x,base+1.747,z,3.101,.044,1.131,trim,'metal');
    B(x,base+1.695,z,2.578,.049,.14,lit,'light');
  }
  for(const x of [-15.5,-10.05,19.91,25.41]){
    const z=19.31,h=4.96,lo=grade(x,z);
    B(x,(h+lo)/2,z,.42,h-lo+.21,.98,cement);
  }
  B(centre,2.1,20.71,51.71,6.1,.386,0x755842,'wood');
  B(centre,3.956,20.369,42.28,.074,.132,lit,'light');
  function cap(loop,h,col){
    const xs=Array.from(new Set(loop.map(p=>p[0]))).sort((a,b)=>a-b);
    for(let i=1;i<xs.length;i++){
      const l=xs[i-1],r=xs[i],m=(l+r)/2;
      const edges=[];
      loop.forEach((a,k)=>{
        const b=loop[(k+1)%loop.length];if((a[0]<m)===(b[0]<m))return;
        const z=x=>a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0]);
        edges.push({z,mid:z(m)});
      });
      edges.sort((a,b)=>a.mid-b.mid);
      for(let j=0;j<edges.length;j+=2){
        const a=edges[j].z,b=edges[j+1].z;
        const v=[l,h,a(l)],w=[l,h,b(l)],x=[r,h,b(r)],y=[r,h,a(r)];
        if((b(l)-a(l))*(r-l)>.000003)T(v,w,x,col);
        if((b(r)-a(r))*(r-l)>.000003)T(v,x,y,col);
      }
    }
  }
  // Lower north gallery in front of the rotunda, plus the east addition.
  // The height steps up by over six metres with the grade towards campus.
  const apron=[...outline.slice(31),...outline.slice(0,17),[18.41,21.43],[-14.72,21.43]];
  cap(apron,5.006,smoke);
  const gallery=[...outline.slice(31),...outline.slice(0,14),[64.3,18.081],[64.3,21.886],[-19.99,21.886],[-19.99,18.41]];
  cap(gallery,8.953,0x77776c);
  const laboratory=[...outline.slice(51),...outline.slice(0,9),[43.87,29.562]];
  cap(laboratory,12.828,0x747874);
  function elevation(a,b,top,windows=false,start=null){
    const x=b[0]-a[0],z=b[1]-a[1],L=Math.hypot(x,z);
    if(L<.048)return;
    const ang=-Math.atan2(z,x);
    const p=(t,h,d=0)=>[a[0]+(x*t-z*d)/L,h,a[1]+(z*t+x*d)/L];
    const piece=(l,r,lo,hi,d,c,m='concrete')=>Q(p(l,lo,d),p(r,lo,d),p(r,hi,d),p(l,hi,d),c,m);
    const lo=start??Math.min(grade(...a),grade(...b),-2.25)-.279;
    const n=Math.max(1,Math.round(L/4.977)),w=L/n;
    for(let j=0;j<n;j++){
      const beg=w*j,end=beg+w;
      const H=Math.max(level([p(beg,0)[0],p(beg,0)[2]],[p(end,0)[0],p(end,0)[2]]),lo+.05);
      const sill=Math.max(H+.28,top-5.227),head=top-1.898;
      piece(beg,end,lo,top,0,j%3===0?cement:0xb8ae9c);
      if(windows&&H<head-1.48&&L>3.266){
        const inside=top>10&&j%4===2;
        piece(beg+.17,end-.17,sill,head,.028,inside?coolGlass:0x567a7e,inside?'warmglass':'darkglass');
        const k=Math.ceil(w/1.44);
        for(let m=0;m<k;m++)B(...p(beg+.151+(w-.304)*m/k,(sill+head)/2,.084),.068,head-sill,.147,steel,'metal',ang);
        B(...p(beg+w/2,sill-.03,.091),w-.204,.113,.2,smoke,'metal',ang);
        B(...p(beg+w/2,head+.055,.168),w,.224,.405,smoke,'stone',ang);
      }
      B(...p(beg,(lo+top)/2,.014),.027,top-lo,.056,0x887e72,'matte',ang);
      B(...p(beg+w/2,top-.763,.094),w,1.54,.209,bone,'concrete',ang);
    }
    B(...p(L/2,top+.013,.02),L+.076,.077,.408,trim,'metal',ang);
  }
  const coolGlass=0x779398;
  for(let i=0;i<54;i++){
    if(i>=16&&i<=30)continue;
    const top=i>=51||i<8?12.828:i>=14&&i<16?5.006:8.953;
    if(i===50)continue;
    elevation(outline[i],outline[(i+1)%54],top,[1,4,6,9,10,15,33,35,37,39,41,46,48,52,53].includes(i));
  }
  elevation([64.3,18.081],[64.3,21.886],8.953,false,5.006);
  elevation([64.3,21.886],[-19.99,21.886],8.953,false,5.006);
  elevation(outline[8],[43.87,29.562],12.828,false,8.953);
  elevation([43.87,29.562],outline[51],12.828,false,8.953);
  // Semi-cylindrical Bill Reid rotunda above the garden wall.
  for(let i=0;i<32;i++){
    const v=(k,y)=>[37.49+8.097*Math.sin(k*Math.PI/16),y,26.878+8.097*Math.cos(k*Math.PI/16)];
    Q(v(i,5.016),v(i+1,5.016),v(i+1,11.63),v(i,11.63),i%2?cement:0xbbae99);
    S(v(i,11.668),v(i+1,11.668),.168,.116,trim);
    Q(v(i,11.672),v(i+1,11.672),v(i+1,12.47),v(i,12.47),glass,'poolglass');
    T(v(i,12.48),v(i+1,12.48),[37.49,13.124,26.878],smoke,'metal');
  }
  for(const z of [35.48,43.41,51.34,59.27]){
    B(16.582,9.061,z,43.04,.51,1.865,coal,'metal');
    B(16.582,9.368,z,43.228,.11,1.616,glass,'glass');
    for(let j=0;j<19;j++)B(-4.65+j*2.36,9.454,z,.087,.12,1.773,trim,'metal');
  }

  // Entrance from NW Marine Drive. The paved walk follows the sloping
  // DEM exactly. Three freestanding portal pairs straddle, never cross,
  // the UBC walking centreline on either side of the museum doors.
  const u0=entry[0],u1=entry[1],mid=(u0+u1)*.5;
  const door=73.623,landing=level([u0,door],[u1,door]);
  const head=landing+4.171;
  elevation(outline[50],[u0,door],8.95);
  elevation([u1,door],outline[51],8.95,true);
  B(mid,(landing-2)*.5,door-.127,u1-u0,landing+2,.289,smoke);
  B(mid,(head+8.95)*.5,door-.166,u1-u0,8.95-head,.392,cement);
  B(mid,landing+2.19,door-2.292,u1-u0,4.388,.14,0x84694c,'wood');
  B(mid,landing-.125,door-1.17,u1-u0+.235,.25,2.448,smoke);
  for(const x of [u0,u1])B(x,landing+2.1,door-1.127,.161,4.2,2.232,teak,'wood');
  for(let j=0;j<6;j++){
    const l=u0+(u1-u0)*j/6,r=l+(u1-u0)/6;
    Q([l,landing,door],[r,landing,door],[r,head,door],[l,head,door],glass,'poolglass');
    B(l,landing+2.085,door+.019,.068,4.17,.135,coal,'steel');
    if(j>0&&j<5){
      B((l+r)*.5,landing+1.018,door+.113,r-l-.076,.056,.045,trim,'metal');
      B(r-.117,landing+1.024,door+.112,.041,.764,.068,steel,'metal');
    }
  }
  for(const h of [.061,2.412,3.424])B(mid,landing+h,door+.052,u1-u0,.091,.137,coal,'metal');
  for(let j=0;j<3;j++){
    const z=stands[j],h=8.193+j*1.055;
    for(const x of entry){
      const foot=grade(x,z)-.43;
      B(x,(foot+h)/2,z,.49,h-foot,1.303,bone);
    }
    B(mid,h-.69,z,11.879,1.38,.841,bone);
    B(mid,h-.86,z-.817,11.514,1.365,.63,cement);
    B(mid,h-1.416,z-.347,3.17,.047,.147,lit,'light');
  }
  B(1.446,6.351,78.747,1.835,5.111,.064,0x23545a,'matte');
  sign('MOA',1.446,7.882,78.799,1.68,.806,'#f4e5c9','#23545a');
  sign('MUSEUM OF',1.446,6.962,78.799,1.367,.231,'#f4e5c9','#23545a');
  sign('ANTHROPOLOGY',1.446,6.664,78.799,1.556,.216,'#f4e5c9','#23545a');
  const path=(x,z,extra=.057)=>[x,grade(x,z)+extra,z];
  for(let j=0;j<8;j++){
    const z=door+j*.828;
    for(let k=0;k<5;k++){
      const x=u0-.505+k*1.371,w=1.367;
      const pt=(x,z)=>[x,Math.max(landing-(z-door)*.66,grade(x,z)+.065),z];
      Q(pt(x,z),pt(x+w,z),pt(x+w,z+.824),pt(x,z+.824),k%2?0xc1bcaf:0xbfb9ab,'concrete');
    }
  }
  for(const x of [u0-.447,u1+.447]){
    const h=grade(x,78.93);
    B(x,h+.665,78.93,.258,1.485,.254,coal,'steel');
    B(x,h+1.268,78.93,.268,.137,.26,lit,'light');
  }
  // The Yosef Wosk Reflecting Pond has a very shallow, curved
  // perimeter. Small cross sections follow the DEM triangles, so that
  // the foreground cannot break through at the current terrain resolution.
  const sections=[];
  for(let i=0;i+1<banks.length;i++){
    const a=banks[i],b=banks[i+1];
    const n=Math.ceil(Math.max(...a.map((x,j)=>Math.abs(b[j]-x)))/2);
    for(let k=0;k<n;k++)sections.push(a.map((x,j)=>x+(b[j]-x)*k/n));
  }
  sections.push(banks[banks.length-1]);
  function poolPoint([x,z,Z],fraction){
    const v=z+(Z-z)*fraction;
    return [x,grade(x,v)+.118,v];
  }
  for(let j=1;j<sections.length;j++){
    const a=sections[j-1],b=sections[j];
    const intervals=13;
    for(let i=0;i<intervals;i++){
      const u=i/intervals,v=(i+1)/intervals;
      Q(poolPoint(a,u),poolPoint(a,v),poolPoint(b,v),poolPoint(b,u),0x45747b,'pond');
    }
    for(const t of [0,1]){
      const A=poolPoint(a,t),D=poolPoint(b,t);
      const edge=([x,y,z])=>path(x,z+(t ? .33 : -.33),.023);
      Q(A,D,edge(D),edge(A),0x917f68,'turf');
    }
  }
  const palette=[0x7e7870,0xa1937f,0x988c79,0x625e56,0xbbaa8b,0x746c61,0x958c87];
  function pebble(x,z,r,y=grade(x,z)){
    const theta=rand()*6.283,ratio=.53+.4*rand();
    const rad=(t,k,h)=>[x+r*k*Math.cos(t+theta),y+h*r,z+r*k*Math.sin(t+theta)*ratio];
    const col=palette[Math.floor(rand()*palette.length)];
    const a=rad(0,1,-.13),b=rad(1.57,1.1,-.11),c=rad(3.14,1,-.13),d=rad(4.71,.9,-.1);
    const l=rad(.19,.37,.61),m=rad(3.08,.41,.55);
    Q(a,b,m,l,col,'matte');T(b,c,m,col);Q(c,d,l,m,col,'matte');T(d,a,l,col);
  }
  // Coarse river stone apron slopes down from the glass curtain to the
  // water. A stepped return finishes each plinth beside the gravel.
  function margin(x){
    const k=banks.findIndex(a=>a[0]>x),a=banks[k-1],b=banks[k];
    return a[2]+(b[2]-a[2])*(x-a[0])/(b[0]-a[0]);
  }
  const top=(x,z,t)=>[x,Math.max(grade(x,z*t)+.074,.029+t*(grade(x,z)+.045)),z*t];
  for(let i=0;i<33;i++){
    const x=i-11,X=x+1,z=margin(x),Z=margin(X);
    for(let j=0;j<9;j++){
      const t=j/9,T=(j+1)/9;
      Q(top(x,z,t),top(X,Z,t),top(X,Z,T),top(x,z,T),0x948978,'turf');
    }
  }
  for(let j=0;j<1152;j++){
    const x=-11+33*rand(),v=margin(x),t=.022+.973*rand();
    const [,y,z]=top(x,v,t);
    pebble(x,z,.081+.255*rand(),y);
  }
  for(const [x,z,w] of [[-14.7,-5.8,1.94],[19.3,1.77,1.73],[18.1,-.77,.89],
                         [-12.54,2.58,1.08],[-17.61,-2.35,1.29],[12.38,77.03,.554]]){
    pebble(x,z,w);
  }
  // Low unpatterned planting beside the portal. Keep all islands out
  // of the two UBC path centre lines and away from the entry door.
  function shrub(x,z,r){
    const y=grade(x,z);
    const pt=(j,h,t)=>[x+r*t*Math.cos(j*1.047198),y+r*h,z+r*t*Math.sin(j*1.047198)];
    const col=rand()<.45?0x465b37:0x344e35;
    for(let j=0;j<6;j++){
      Q(pt(j,-.34,.83),pt(j+1,-.34,.83),pt(j+1,.67,.883),pt(j,.67,.883),col,'turf');
      T(pt(j,.67,.883),pt(j+1,.67,.883),[x+.08,y+r*1.219,z-.174],col,'turf');
    }
  }
  for(let j=0;j<34;j++){
    shrub(j%2?10.8+rand()*6.52:-3.53+rand()*4.17,74.198+rand()*4.551,.454+rand()*.696);
  }
}
