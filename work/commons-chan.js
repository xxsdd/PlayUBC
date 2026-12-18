// Chan Centre for the Performing Arts, VBL10282. Survey metres in the campus
// frame. The high oval and the lower curved foyer are independent footprints.
// The two fitted radii of the west and north drums agree to within 2 cm.
// See commons-study/chan/sources.json for the roof plan and built views.
const yaw=28*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw),datum=85.76;
const uv=([x,z])=>[c*x-s*z,s*x+c*z];
const xy=([u,v])=>[c*u+s*v,c*v-s*u];
const P=([u,v],y)=>[c*u+s*v,datum+y,c*v-s*u];
const tau=2*Math.PI,rad=8.735,cut=4.19,chord=Math.sqrt(rad*rad-cut*cut);
const beta=Math.asin(cut/rad),a=.084,sn=Math.sin(a),cs=Math.cos(a);
const door=(x,d)=>[-377.917+x*sn-d*cs,-455.946+x*cs+d*sn];
const drum=(t,r=rad)=>door(r*Math.sin(t),r*Math.cos(t));
const north=(t,r=rad)=>[-336.01+r*Math.cos(t),-503.05+r*Math.sin(t)];
const arc=(r,l,n,f)=>Array.from({length:n+1},(_,i)=>f(r+(l-r)*i/n));
const southLeft=arc(-1.659,-beta,10,drum),southRight=arc(beta,2.424,17,drum);
const west=[...southLeft,...southRight];
const upper=arc(-1.577,-4.083,23,north);
const oval=(t,offset=0)=>{
  const x=(27.94+offset)*Math.cos(t),z=(16.93+offset)*Math.sin(t);
  // Survey shows a tighter shoulder where the east doors meet the oval.
  const h=Math.min(1,Math.max(0,(Math.cos(t)-.4)/.49));
  return [-335.38+x*.92793+z*.37275-2.52*h*h*(3-2*h),-470.39-x*.37275+z*.92793];
};
const lerp=(p,q,a)=>[p[0]+(q[0]-p[0])*a,p[1]+(q[1]-p[1])*a];
const bollard=door(4.72,9.66);
const stairs=[13.37,18.2],bank=[[5.25,7.17],[5.25,12.96],[8.11,12.96],[8.11,7.17]];
function plan(b){
  const q=b[3][0].map(uv);
  // The recessed side doors take the last half-metre of the south path.
  for(const index of [38,39]){
    q[index][0]-=.34;
    q[index][1]-=.51;
  }
  q[41]=oval(2.819);
  q[52]=oval(.538);
  return q;
}
export function chanObstacles(b){
  const q=plan(b);
  // The canopy and the glass over the doors project beyond the threshold.
  // Keep the central approach open to the real recess in the round drum.
  const ground=[...q.slice(0,5),...upper,...q.slice(13,24),...west,...q.slice(38,41),
    ...arc(2.819,.538,39,oval),...q.slice(53)];
  const post=arc(0,tau*7/8,7,t=>[bollard[0]+.255*Math.cos(t),bollard[1]+.255*Math.sin(t)]);
  const rails=stairs.map(d=>[[5.5,d-.059],[8.61,d-.059],[8.61,d+.059],[5.5,d+.059]]);
  return [ground.map(xy),post.map(xy),...[bank,...rails].map(r=>r.map(p=>xy(door(...p))))];
}

export function chan(g,b){
  const q=plan(b);
  const stone='#c7c7c0',edge='#858b88',dark='#263139',steel='#525d63',alum='#b5c1bf',tin='#98a2a2';
  const bronze='#845634',maple='#c08049',spark='#ffe8b6',teal='#709493';
  const grade=p=>g.ground(...xy(p))-datum;
  const panel=(p,r,lo,hi,col,k='metal')=>g.quad([P(p,lo),P(r,lo),P(r,hi),P(p,hi)],col,k);
  const cap=(p,r,t,u,h,col,k='metal')=>g.quad([p,r,t,u].map(x=>P(x,h)),col,k);
  const fan=(p,r,centre,h,col,k='metal')=>g.tri([P(p,h),P(r,h),P(centre,h)],col,k);
  const wall=(a,b,lo,hi,d,col,mat='metal')=>g.beam(P(a,(lo+hi)/2),P(b,(lo+hi)/2),d,hi-lo,col,mat);
  const post=(p,lo,hi,w,d,col,mat='metal',angle=yaw)=>g.box(P(p,(lo+hi)/2),[w,hi-lo,d],col,mat,angle);
  function basis(p,r){
    const w=Math.hypot(r[0]-p[0],r[1]-p[1]),u=(r[0]-p[0])/w,v=(r[1]-p[1])/w;
    const angle=yaw-Math.atan2(v,u);
    const at=(x,z=0)=>[p[0]+x*u-z*v,p[1]+x*v+z*u];
    const part=(x,y,z,w,h,d,col,k='metal')=>g.box(P(at(x,z),y),[w,h,d],col,k,angle);
    const face=(l,r,b,t,z,col,k='metal')=>panel(at(l,z),at(r,z),b,t,col,k);
    return {w,angle,part,at,face};
  }
  // Each visible zinc scale is two shallow facets. The charcoal substrate
  // in the joints stays continuous across the ellipse, even at grazing angles.
  const n=84,step=tau/n,centre=[-335.38,-470.39],spring=23.45,crown=26.85;
  const shades=['#929fa4','#a9b5b6','#a8b4b9','#96a8af','#a6afb2','#abb8b9','#9faeb4'];
  for(let i=0;i<2*n;i++){
    const t=i*step/2,end=t+step/2;
    panel(oval(t,-.038),oval(end,-.038),-5.9,spring,'#4e646b');
    panel(oval(t),oval(end),spring,crown,'#babbb4','concrete');
    panel(oval(t,.026),oval(end,.026),26.62,crown+.06,alum);
    panel(oval(t,1.21),oval(end,1.21),24.88,25.09,teal);
    cap(oval(t),oval(t,1.24),oval(end,1.24),oval(end),25.06,'#91b4b9');
    cap(oval(t),oval(t,1.19),oval(end,1.19),oval(end),24.9,'#8ba7a7','steel');
    fan(oval(t,.02),oval(end,.02),centre,crown-.32,'#677678','metal');
    if(i%3===0){
      g.beam(P(oval(t,-.08),23.64),P(oval(t,1.21),24.91),.159,.174,steel,'steel');
      g.beam(P(oval(t,-.065),24.78),P(oval(t,1.33),24.78),.15,.22,tin,'steel');
    }
    if(i%42===0)wall(oval(t-step*.27,.026),oval(t+step*.27,.026),-4.91,23.51,.18,stone,'concrete');
  }
  // A low-saturation palette gives the hall a cool, weathered finish while
  // permitting the sun and environmental shadows to set the main value.
  const dh=1.43;
  for(let j=0;j<20;j++)for(let i=0;i<n;i++){
    const t=(i+(j%2)*.5)*step,height=spring-j*dh;
    const l=oval(t-step*.491),r=oval(t+step*.491),m=oval(t,.005);
    const L=P(l,height),R=P(r,height),T=P(m,height+dh*.988),B=P(m,height-dh*.988);
    const k=((i*29+j*41+i*j*13)%89)%shades.length,col=shades[k];
    if(j)g.tri([L,R,T],col,'metal');
    g.tri([L,B,R],col,'metal');
  }
  // Facade 5 of the UBC site survey is transparent. The profiled steel
  // supports sit outside tilted glazing, with a second, lit volume behind.
  const foyerRoof=9.67,foyerCentre=[-338,-474];
  function foyer(p,r,centre=foyerCentre,level=foyerRoof){
    const {w,angle,part,face,at}=basis(p,r);
    const count=Math.max(1,Math.round(w/2.04)),dx=w/count;
    fan(at(0,.4),at(w,.4),centre,level,'#798282');
    fan(at(0,.4),at(w,.4),centre,level-.19,'#454a4d');
    wall(at(0,.34),at(w,.34),level-.26,level+.09,.22,dark);
    for(let i=0;i<count;i++){
      const l=dx*i,h=l+dx,x=(l+h)/2;
      const y=Math.max(grade(at(l)),grade(at(h)),grade(at(x)))+.25;
      face(l,h,-6.95,y,0,'#857967','concrete');
      face(l,h,y,level-.2,0,'#66848a','skyglass');
      const inside=Math.max(grade(at(l,-2.94)),grade(at(h,-2.94)))+.21;
      face(l,h,inside,level-.18,-2.94,i%3?'#baa882':'#6d7671',i%3?'warmglass':'wood');
      part(l,(level+y)/2,.043,.087,level-y,.125,steel);
      part(x,y,0,dx,.12,.24,alum);
      part(x,(level+y)*.5,.029,dx,.127,.12,steel);
      part(x,level-.49,-1.42,.106,.082,1.89,spark,'light');
      part(x,y+.78,-1.77,dx,.097,.63,maple,'wood');
      part(l,(level+y-1)/2,-2.82,.24,level-y+1,.26,stone,'concrete');
      if(i===0){
        post(at(l,.39),grade(at(l,.39))-.18,level-.09,.225,.23,steel,'steel',angle);
        g.beam(P(at(l,.39),y+.36),P(at(l,-1.9),level-.19),.148,.169,steel,'steel');
      }
      g.beam(P(at(l,.29),level-.19),P(at(l,-2.94),level-.19),.145,.22,dark,'steel');
    }
  }
  for(let i=13;i<22;i++)foyer(q[i],q[i+1]);
  for(let i=37;i<41;i++)foyer(q[i],q[i+1],[-368.4,-461.6],8.55);
  cap(q[22],q[21],q[39],q[37],9.65,'#657475');
  cap(q[21],q[39],q[41],foyerCentre,9.63,'#7c8281');
  wall(q[21],q[39],8.3,9.66,.22,dark);
  wall(q[39],q[41],8.3,9.66,.22,dark);
  // North studio and sloped service court. Use a second round front and
  // keep the loading doors and administrative wing below the concert hall.
  const serviceTop=11.76;
  for(let i=0;i<upper.length-1;i++){
    const p=upper[i],r=upper[i+1];
    panel(p,r,-7.35,serviceTop,stone,'concrete');
    panel(lerp(p,[-336,-503],-.011),lerp(r,[-336,-503],-.011),9.96,serviceTop,edge,'concrete');
    fan(p,r,[-329,-498],serviceTop-.12,'#71797a');
  }
  function annex(p,r,roof,hub,kind='service'){
    const {w,part,face,at}=basis(p,r);
    face(0,w,-7.12,roof,-.034,'#afaead','concrete');
    part(w/2,roof,.016,w,.177,.29,tin);
    fan(p,r,hub,roof-.092,'#748080');
    const count=Math.max(1,Math.round(w/(kind==='service'?4.28:2.49))),dx=w/count;
    for(let i=0;i<count;i++){
      const l=i*dx,x=l+.5*dx;
      const y=Math.max(grade(at(l)),grade(at(l+dx)))+.27;
      const access=i===Math.floor(count*.5)&&w>=8;
      const top=access?y+3.54:y+2.88;
      face(l+.16,l+dx-.16,y+(access?0:.74),top,.04,'#556e74',access?'darkglass':i%3?'glass':'warmglass');
      for(const u of [l+.14,l+dx-.14])part(u,(y+top)/2,.07,.109,top-y,.18,steel);
      part(x,top,.035,dx-.13,.12,.25,tin);
      if(access){
        part(x,top+.17,.71,dx+.18,.19,1.51,dark);
        part(x,top+.04,.92,dx*.68,.061,.11,spark,'light');
        part(x,(top+y)/2,.09,.095,top-y,.159,alum);
        part(x,y+1.09,.12,.44,.059,.149,alum);
      }
      if(top+3.3<roof){
        face(l+.24,l+dx-.24,roof-2.85,roof-1.32,.012,'#70898f',i%4?'glass':'warmglass');
        part(x,roof-2.12,.055,.076,1.53,.18,steel);
        part(x,roof-2.88,.034,dx-.34,.107,.29,tin);
      }
    }
  }
  const workshop=[-321,-488];
  for(let i=0;i<5;i++)annex(q[i],q[i+1],serviceTop,workshop);
  cap(q[5],q[13],foyerCentre,workshop,serviceTop-.09,'#737d7c');
  cap(q[0],workshop,foyerCentre,q[52],serviceTop-.1,'#737c7d');
  wall(q[13],foyerCentre,9.61,serviceTop,.178,stone,'concrete');
  wall(q[52],q[0],-3.2,serviceTop,.14,stone,'concrete');
  for(let i=52;i<=56;i++)annex(q[i],q[(i+1)%q.length],7.89,[-300,-470],'office');
  for(let i=0;i<5;i++)post([-332+i*2.68,-500+i*.76],serviceTop-.38,serviceTop+1.12,1.68,2.71,tin,'metal',yaw-.25);
  // Entrance drum. A weathered cap band wraps both sides of its stepped
  // opening, with actual concrete jambs in front of the glass vestibule.
  const mid=[-377.917,-455.946],top=13.51,lintel=7.39;
  const arcFront=arc(-beta,beta,10,drum);
  const pieces=[...southLeft,...arcFront.slice(1,-1),...southRight];
  for(let i=0;i<pieces.length-1;i++){
    const p=pieces[i],r=pieces[i+1],lo=i>=southLeft.length-1&&i<southLeft.length+9?lintel:-2.4;
    const {w,part}=basis(p,r);
    panel(p,r,lo,10.98,i%3?'#c6c7c2':'#c0c2bd','concrete');
    panel(p,r,10.98,top,i%4?'#a0968a':'#928b84','concrete');
    part(w/2,10.98,.008,w,.038,.038,'#6d675d');
    part(w/2,top,.012,w+.015,.073,.19,tin);
    if(i%3===0)part(.018,(top+lo)/2,.013,.029,top-lo,.02,'#95918a');
    fan(p,r,mid,top-.15,'#797d79');
    if(lo===lintel)fan(p,r,door(0,chord-.42),lintel,'#92928b','concrete');
    if(lo===lintel)continue;
    for(let j=0;j<3;j++){
      const h=.38+(.5+.5*Math.sin(35*i+j*45))*1.59;
      part(w*(j+.46)/3,top-h/2,.022,.036+(i%3)*.019,h,.014,'#84786e','concrete');
    }
  }
  const join=drum(4.62),behind=drum(2.424);
  const capBack=arc(2.424,tau-1.659,18,drum);
  for(let i=1;i<capBack.length;i++){
    const p=capBack[i-1],r=capBack[i];
    panel(p,r,-3.63,top,stone,'concrete');
    fan(p,r,mid,top-.13,edge);
  }
  cap(join,behind,q[39],q[21],8.43,'#768686');
  for(const u of [-2.49,-.5,1.57]){
    post(door(u,-.67),top-.28,top+.42,1.38,1.74,edge);
    post(door(u,-.67),top+.42,top+.54,1.59,1.97,tin);
  }
  // The public entrance faces the west plaza, slightly south of the drum
  // axis. The glazing sits inward of its chord. Door thresholds follow the
  // sampled terrain; the canopy, head rails and transoms remain level.
  const main=basis(door(-cut,chord),door(cut,chord)),{w,part,face,at,angle}=main;
  const sill=x=>grade(at(x));
  const maxFloor=Math.max(...Array.from({length:13},(_,i)=>sill(i*w/12)));
  const head=3.11;
  part(w/2,(lintel+maxFloor)/2,-4.16,w,lintel-maxFloor+.68,.21,maple,'wood');
  part(w/2,lintel-.078,-2.06,w,.16,4.45,bronze,'wood');
  part(w/2,maxFloor-.087,-2.06,w,.19,4.14,'#907e69','stone');
  for(const x of [-.057,w+.057])part(x,2.99,-2.17,.28,8.77,4.52,stone,'concrete');
  for(let i=0;i<9;i++){
    const l=i*w/9,r=(i+1)*w/9,x=(l+r)/2;
    const y=Math.max(sill(l),sill(x),sill(r))+.142;
    face(l,r,-1.63,y,-.154,'#807d74','stone');
    face(l,r,y,head,-.157,i===0||i>6?'#486169':'#789093','skyglass');
    face(l,r,head,lintel,-.133,'#54737a','skyglass');
    face(l,r,maxFloor+.03,lintel-.08,-4.02,'#bc8659',i%4===0?'wood':'warmglass');
    part(l,5.26,-.08,.062,lintel-head,.154,steel);
    part(l,(head+y)/2,-.08,.077,head-y,.19,i%2?alum:tin);
    part(x,y,-.09,r-l,.105,.31,alum);
    if(i>=1&&i<=6){
      part(x,y+.128,-.035,r-l-.065,.19,.106,tin);
      part(x,head-.21,-.028,r-l-.05,.112,.148,alum);
      const handle=i%2?r-.16:l+.16;
      part(handle,y+1.09,.017,.057,.78,.087,'#dfe4dd','steel');
      part(x,y+1.059,-.047,r-l-.09,.041,.037,alum);
      for(const h of [y+.77,y+1.39])part(handle,h,-.054,.062,.046,.17,alum,'steel');
    }
    if(i===0||i===7){
      part(x,y+1.32,-.052,.304,.48,.036,'#f6f0df');
      for(let j=0;j<4;j++)part(x,y+1.38-.047*j,-.024,.216,.025,.021,i?steel:bronze);
    }
    if(i%2===0){
      part(x,lintel-.24,-2.84,.15,.07,.154,spark,'light');
      part(x,lintel-.24,-.81,.15,.07,.154,spark,'light');
      part(x,2.32,-3.87,.084,4.49,.13,bronze,'wood');
    }
  }
  part(w/2,head,-.056,w,.166,.271,steel);
  part(w/2,head+.16,-.01,w,.152,.309,dark);
  part(w/2,head+1.08,-2.16,w,.36,3.45,'#987d60','wood');
  for(let i=0;i<7;i++)part(.53+i*1.217,head+.875,-1.38,.128,.074,.152,spark,'light');
  // Laminated glass canopy, paired outriggers and dimensional lettering.
  const reach=2.33,start=-.08,span=w+.16;
  for(let i=0;i<=9;i++){
    const x=start+i*span/9;
    g.beam(P(at(x,-.094),3.187),P(at(x,reach),3.493),.105,.195,dark,'steel');
    part(x,3.184,.22,.162,.144,.641,steel,'steel');
    if(i===9)continue;
    const r=x+span/9;
    g.quad([P(at(x,-.12),3.27),P(at(r,-.12),3.27),P(at(r,reach),3.584),P(at(x,reach),3.584)],'#859fa3','skyglass');
  }
  part(w/2,3.544,reach,span+.14,.109,.115,steel,'steel');
  part(w/2,3.258,.61,w,.096,.155,tin);
  lettering(g,main,'CHAN CENTRE FOR THE PERFORMING ARTS',3.619,reach);
  post(bollard,grade(bollard)-.12,grade(bollard)+1.52,.394,.379,alum,'metal',angle);
  post(bollard,grade(bollard)+1.52,grade(bollard)+1.89,.422,.41,dark,'metal',angle);
  post(bollard,grade(bollard)+1.89,grade(bollard)+1.937,.431,.415,tin,'metal',angle);
  foliage(g,drum,grade);
  westPlaza(g,grade,post);
}

function westPlaza(g,grade,post){
  // Follow both triangles of the DEM at the entrance. Keep the side path
  // clear of the stone planter, raised steps and the adjacent handrails.
  const foot=(x,d,dy=.108)=>{
    const p=door(x,d);
    return P(p,grade(p)+dy);
  };
  const silver='#a9b2af',border='#857c69';
  const tile=(a,b,c,d,col,mat)=>g.quad([a,b,c,d],col,mat);
  const rows=24,cols=18;
  for(let j=0;j<rows;j++){
    const d0=chord-.03+j*.66,d1=d0+.66;
    const edge=d=>Math.min(5.46,4.3+.315*(d-chord));
    const place=(i,d)=>foot((i/cols*2-1)*edge(d),d);
    for(let i=0;i<cols;i++){
      const joint=i===0||i===cols-1||j===13||j===14;
      tile(place(i,d0),place(i+1,d0),place(i+1,d1),place(i,d1),joint?'#aaa59b':'#b7b8b5',joint?'pavers':'stone');
    }
  }
  for(let j=0;j<6;j++){
    const x=5.46+j*.53,r=x+.53;
    const [d0,d1]=stairs,a=foot(r,d0),b=foot(r,d1),l=foot(x,d0),p=foot(x,d1);
    const c=[l[0],a[1],l[2]],d=[p[0],b[1],p[2]];
    tile(c,a,b,d,'#b3ab9c','stone');
    tile(c,d,p,l,border,'concrete');
    g.beam(c,d,.044,.021,'#dedbd4','stone');
  }
  for(const d of stairs){
    for(const x of [5.51,7.04,8.54])post(door(x,d),grade(door(x,d)),grade(door(x,d))+1.137,.056,.056,silver,'steel');
    for(const h of [.74,1.122])g.beam(foot(5.37,d,h),foot(8.71,d,h),.053,.057,silver,'steel');
  }
  for(let i=0;i<bank.length;i++){
    const [x,d]=bank[i],[u,v]=bank[(i+1)%bank.length];
    const n=Math.round(Math.hypot(u-x,v-d)/.47);
    for(let j=0;j<n;j++){
      const edge=(k,h)=>foot(x+(u-x)*k/n,d+(v-d)*k/n,h);
      tile(edge(j,-.06),edge(j+1,-.06),edge(j+1,.58),edge(j,.58),j%3?border:'#736959','concrete');
      g.beam(edge(j,.581),edge(j+1,.581),.25,.096,'#b6aa97','stone');
    }
  }
  g.quad(bank.map(([x,d])=>foot(x,d,.55)),'#4b5e2c','turf');
  for(let i=0;i<52;i++){
    const x=6.68+Math.sin(i*12.91)*1.12,d=10.04+Math.cos(i*.62)*2.61;
    const h=grade(door(x,d))+.399;
    for(let k=0;k<7;k++){
      const a=tau*k/7,b=tau*(k+1)/7;
      const leaf=(t,dx,dh)=>P(door(x+Math.cos(t)*dx,d+Math.sin(t)*dx),h+dh);
      tile(leaf(a,.19,0),leaf(a,.48,.46),leaf((a+b)/2,.32,.71+.17*Math.sin(i)),leaf(b,.48,.46),['#55692a','#495d25','#7a833e','#5c7534'][(k+i)%4],'turf');
    }
  }
}

// Small, free-standing letter strokes leave the glass and the windows
// visible between the words at the canopy edge.
function lettering(g,{w,at},text,y,z){
  const shapes={
    C:['401001031444'],H:['0004','4044','0242'],A:['042044','1333'],
    N:['04004440'],E:['40000444','0232'],T:['0040','2024'],
    R:['040030413202','2244'],F:['040040','0232'],O:['103041433414030110'],
    P:['040030413202'],I:['1030','2024','1434'],M:['0400224044'],
    G:['40000314344222'],S:['4010011232433404']
  };
  // Normalized x,y pairs. Rounded corners have short diagonal facets.
  const dx=w/text.length;
  for(let i=0;i<text.length;i++)for(const path of shapes[text[i]]||[]){
    const p=j=>P(at((i+.5)*dx+(Number(path[j])-2)*.026,z),y+(4-Number(path[j+1]))*.036);
    for(let k=2;k<path.length;k+=2)g.beam(p(k-2),p(k),.023,.021,'#c9d1ce','steel');
  }
}

// Creeper growing up the two sides of the entrance. Patches taper as the
// runners climb. Silhouette leaves use stable local positions, no sprites.
function foliage(g,around,grade){
  const green=['#3b552c','#486431','#2d4829','#60783b','#5a7035','#395b2f'];
  let key=10282;
  const rand=()=>((key=(Math.imul(key,1664525)+1013904223)>>>0)/4294967296);
  for(const [start,stop,side] of [[.59,2.18,1],[-1.57,-1.05,-1]]){
    const n=Math.ceil((stop-start)*26),step=(stop-start)/n;
    function rise(t){
      const wave=1.24*Math.sin(10*t)+.62*Math.sin(26*t)+.35*Math.cos(38*t);
      return side===1?Math.min(13.5,5.9+(t-.6)*12+wave):5.5+wave;
    }
    for(let i=0;i<n;i++){
      const a=start+i*step,b=a+step;
      const u=around(a,rad+.085),v=around(b,rad+.085);
      const ya=grade(u)-.07,yb=grade(v)-.07;
      g.quad([P(u,ya),P(v,yb),P(v,rise(b)),P(u,rise(a))],green[i%3],'turf');
      const amount=side===1?36:22;
      for(let j=0;j<amount;j++){
        const t=a+rand()*step;
        const r=rad+.094+.16*rand(),y=ya+(rise(t)-ya)*rand(),h=.12+.35*rand(),dx=.012+.014*rand();
        const colour=green[Math.floor(rand()*green.length)];
        g.quad([P(around(t-dx,r),y),P(around(t+.006,r+.1),y-h),P(around(t+dx,r),y+.06),P(around(t,r+.01),y+.86*h)],colour,'turf');
      }
    }
  }
}
