// University Commons, west edge. Surveyed footprints VBL10047 / VBL10163.
// UBC Hebb Statement of Significance, original elevations (pp. 6–7);
// Acton Ostry's completed renewal; UBC mass timber profiles pp. 1–2.
// See commons-study/science/sources.json for photograph and drawing credits.
// The open pedestrian bridge sits well above the public way. Both buildings
// keep their existing collision footprints; no extra plaza obstructions.
export function scienceObstacles(b){return [];}
export function science(g,b){
  const ladha=b[6]==='VBL10163';
  const [px,pz]=b[3][0][0];
  const yaw=Math.atan2(42.5,79.9),c=Math.cos(yaw),s=Math.sin(yaw);
  const xy=(u,v)=>{
    if(ladha){u-=37.26;v+=7.02;}
    return [px+u*c+v*s,pz-u*s+v*c];
  };
  const base=g.ground(...xy(38.6,-32.1));
  const P=([x,h,z])=>{const [X,Z]=xy(x,z);return [X,base+h,Z];};
  const ground=(x,z)=>g.ground(...xy(x,z))-base;
  const B=(p,d,col,mat='metal',r=0)=>g.box(P(p),d,col,mat,yaw+r);
  const Q=(a,b,c,d,col,mat='metal')=>g.quad([a,b,c,d].map(P),col,mat);
  const S=(a,b,width,col,mat='steel',th=width)=>g.beam(P(a),P(b),width,th,col,mat);
  const white='#eeeae0',ivory='#deddd6',plaster='#d1d2d0',steel='#bac4c8',gray='#7b858c';
  const silver='#d8dcda',slate='#5e6971',ink='#222931',black='#18202a',blue='#233e61';
  const timber='#be8956',oak='#d29c5f',light='#ffefcf',cedar='#b2703d';
  const half=Math.PI/2;
  // All boxes have level headers and a skirt beneath grade. Windows use
  // their own sampled minimum threshold, including the steep south side.
  function volume(x,z,X,Z,top,col,k='concrete',foot=-1.20){
    if(foot<0&&k!=='concrete'){
      const skirt=Math.max(...[x,(x+X)/2,X].flatMap(u=>[z,(z+Z)/2,Z].map(v=>ground(u,v))))+.27;
      volume(x,z,X,Z,skirt,'#aaa9a4');
      foot=skirt;
    }
    B([(x+X)/2,(foot+top)/2,(z+Z)/2],[X-x,top-foot,Z-z],col,k);
  }
  function span(a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),r=Math.atan2(-dz,dx);
    const p=(u,h,d=0)=>[a[0]+(dx*u-dz*d)/L,h,a[1]+(dz*u+dx*d)/L];
    const box=(x,y,z,w,t,d,col,k)=>B(p(x,y,z),[w,t,d],col,k,r);
    const panel=(x,X,h,H,d,col,k)=>Q(p(x,h,d),p(X,h,d),p(X,H,d),p(x,H,d),col,k);
    const sill=(l,r)=>{
      let h=-1;
      for(let i=0;i<6;i++){
        const [x,,z]=p(l+(r-l)*i/5,0);
        h=Math.max(h,ground(x,z)+.244);
      }
      return h;
    };
    const sign=(txt,u,h,d,w,t,fg='#f5f6ee',bg=blue)=>g.sign(txt,P(p(u,h,d)),w,t,yaw+r,fg,bg);
    return {p,L,r,box,panel,sill,sign};
  }
  function door(w,u,base,width,h,frame,number=2){
    const {box,panel}=w,step=width/number;
    const l=u-width/2;
    for(let j=0;j<number;j++){
      const x=l+j*step;
      panel(x,x+step,base,base+h,.041,'#72919c','skyglass');
      for(const v of [x+.036,x+step-.036])box(v,base+h/2,.078,.063,h,.137,frame);
      for(const v of [.069,h-.063])box(x+step/2,base+v,.079,step,.124,.135,frame);
      box(x+step/2,base+.87,.095,step,.064,.117,frame);
      box(x+(j%2?.16:step-.16),base+1.054,.185,.046,.59,.047,white,'steel');
    }
  }
  if(ladha){
    // Raised cedar-sided lounge and two-storey glazed east end, Johnston
    // Davidson Architecture. The exposed glulam tails are below the eaves.
    const deck=.616,top=10.71;
    volume(11.14,-19.12,30.12,-7.11,10.78,'#555e62','metal');
    volume(11.08,-8.74,16.52,-6.95,9.02,'#77736e','concrete');
    volume(16.49,-7.44,27.12,-5.68,7.17,cedar,'wood');
    volume(20.18,-6.21,24.44,-4.72,7.18,'#bb7f4c','wood');
    volume(24.43,-6.73,27.12,-5.27,6.68,cedar,'wood');
    volume(27.10,-7.22,30.06,-5.79,6.47,oak,'wood');
    volume(30.05,-18.45,36.55,-7.94,deck,'#aaa9a4');
    const east=span([36.56,-7.93],[36.56,-18.45]);
    const south=span([30.05,-7.93],[36.56,-7.93]);
    const north=span([36.56,-18.45],[30.05,-18.45]);
    for(const face of [east,south,north]){
      const {L,box,panel}=face;
      const n=face===east?3:2;
      for(let i=0;i<n;i++){
        const a=i*L/n,b=(i+1)*L/n;
        panel(a,b,deck,top,0,'#578aaa','skyglass');
      }
      for(let j=0;j<=n;j++){
        box(j*L/n,(top+deck)/2,.021,.105,top-deck,.151,steel);
        box(j*L/n,(top+deck)/2,-.23,.209,top-deck,.254,timber,'wood');
      }
      for(let j=0;j<=16;j++)box(L/2,deck+j*(top-deck)/16,.035,L,.055,.142,silver);
      box(L/2,deck+.039,.077,L,.137,.182,gray);
    }
    east.box(3.38,3.604,.157,6.91,.719,.097,blue);
    east.sign('ABDUL LADHA',3.38,3.754,.211,6.64,.318);
    east.sign('SCIENCE STUDENT CENTRE',3.38,3.432,.211,6.66,.298);
    door(east,6.035,deck+.022,1.35,2.34,steel,1);
    // South vestibule faces the narrow walk, set back beside the glass.
    const entry=span([30.105,-5.82],[30.105,-7.92]);
    entry.panel(0,entry.L,.584,6.41,0,timber,'wood');
    entry.box(1.01,1.755,.022,1.72,2.39,.053,ink);
    door(entry,1.01,.58,1.64,2.29,white);
    entry.sign('2055  EAST MALL',1.02,3.056,.069,1.36,.235,white,ink);
    entry.box(1.13,3.39,.085,.19,.155,.125,light,'light');
    for(const [u,z,w] of [[28.66,-5.776,.76],[25.57,-5.25,.81],[21.06,-4.704,1.16],[17.53,-5.663,.78],[14.57,-6.92,1.1]]){
      B([u,4.77,z],[w+.16,2.72,.14],white);
      B([u,4.77,z+.079],[w,2.56,.05],'#416479','glass');
      B([u,4.84,z+.121],[.045,2.59,.048],ink);
    }
    // Upper gathering hall, white louvres and high strip windows on the
    // secondary sides. The top of the cladding sits below the roof tails.
    for(const w of [span([11.14,-19.14],[11.14,-6.97]),span([30.10,-19.16],[11.14,-19.16])]){
      const {L,box}=w;
      for(let j=0;j<Math.floor(L/3.21);j++){
        const m=1.84+3.13*j;
        box(m,8.04,.126,2.27,1.19,.19,ink);
        box(m,8.04,.243,2.14,1.03,.058,'#68828a','warmglass');
        box(m,8.04,.285,.061,1.09,.075,steel);
      }
    }
    // Glulam roof and bracing visible through the full-height east wall.
    volume(11.02,-19.24,37.28,-6.86,11.40,slate,'metal',11.25);
    volume(11.11,-19.14,37.19,-6.96,11.25,'#523e2c','wood',11.20);
    for(let i=0;i<15;i++){
      const x=11.74+1.772*i;
      B([x,10.963,-13.08],[.19,.435,12.16],oak,'wood');
      B([x,10.965,-6.996],[.148,.373,.024],timber,'wood');
    }
    for(let i=0;i<5;i++){
      const z=-7.59-2.742*i;
      B([33.36,10.70,z],[7.52,.35,.201],cedar,'wood');
      B([37.126,10.70,z],[.029,.291,.164],oak,'wood');
    }
    for(const z of [-8.42,-13.17,-17.90]){
      B([30.43,5.57,z],[.34,10.29,.279],timber,'wood');
      S([30.46,8.77,z],[32,10.59,z],.176,oak,'wood',.22);
    }
    volume(30.13,-18.41,34.24,-7.978,4.13,oak,'wood',3.73);
    volume(30.15,-18.40,30.25,-8.0,9.96,'#af9160','light',4.153);
    for(let j=0;j<8;j++)B([34.24,4.65,-8.11-1.424*j],[.045,1.075,.046],ink);
    B([34.24,5.16,-13.18],[.068,.062,10.33],steel);
    B([34.15,4.104,-13.18],[.243,.092,10.32],light,'light');
    for(const x of [31.68,34.79])for(const z of [-9.61,-12.98,-16.32]){
      B([x,10.06,z],[.026,.88,.028],ink);
      B([x,9.64,z],[.51,.135,.51],light,'light');
    }
    for(const z of [-9.35,-12.70,-16.73]){
      B([33.5,1.45,z],[1.89,.115,.87],timber,'wood');
      for(const d of [-.55,.55]){
        B([33.82,1.01,z+d],[.51,.11,.41],blue);
        B([33.99,1.34,z+d],[.066,.67,.41],slate);
        B([33.90,.85,z+d],[.062,.44,.063],ink);
      }
    }
    return;
  }

  // Hebb Theatre. The lecture hall is a set of diminishing offset white
  // volumes, with the broad centre panel projecting over three door banks.
  const concrete='#d9d8d0',stone='#e3e2d8',seam='#abaea7';
  const deck=.481;
  volume(7.9,-40.28,21.44,-27.16,6.54,concrete);
  volume(12.41,-42.62,31.96,-24.70,7.61,stone);
  volume(16.5,-46.31,29.43,-21.89,7.07,concrete);
  volume(16.34,-22.02,27.26,-21.09,7.08,concrete);
  volume(29.37,-45.49,32.19,-21.87,7.34,stone);
  volume(31.98,-42.56,36.18,-24.79,8.54,concrete,'concrete',deck+2.14);
  volume(31.91,-42.55,35.68,-24.81,deck+2.15,stone);
  volume(17.56,-40.25,38.68,-27.19,9.84,stone,'stone',3.70);
  volume(17.45,-40.34,38.76,-27.13,9.942,gray,'metal',9.84);
  // Thin folded cap edge returns at each setback.
  for(const [x,z,w,d,h] of [[22.97,-33.69,13.02,25.37,7.07],[30.79,-33.68,2.95,23.81,7.34],[34.10,-33.68,4.38,17.88,8.54]]){
    B([x,h+.056,z],[w,.124,d],slate);
  }
  const upper=span([38.686,-27.19],[38.686,-40.25]);
  upper.box(6.53,6.969,.016,12.89,5.45,.034,'#e5e3da','matte');
  for(let i=0;i<=10;i++){
    upper.box(.08+i*1.29,6.969,.049,.025,5.47,.034,seam);
    upper.box(.102+i*1.29,6.969,.064,.015,5.47,.019,'#f5f1e1');
  }
  for(const y of [4.194,9.687])upper.box(6.53,y,.037,13.02,.052,.065,ivory);
  for(const z of [-27.27,-40.14]){
    B([37.42,3.684,z],[2.53,.064,.12],ivory);
    B([34.88,2.614,z],[1.26,4.41,.47],concrete,'concrete');
  }
  const portal=span([35.72,-27.103],[35.72,-40.31]);
  const {panel,box,sign}=portal;
  // Tall shadow reveal above three banks of dark bronze doors.
  panel(0,13.207,.30,2.82,.008,ink,'matte');
  box(6.595,2.82,.231,13.27,.23,.59,concrete,'stone');
  for(let i=0;i<3;i++){
    const z=2.24+4.36*i;
    door(portal,z,deck,3.86,2.255,ink,4);
    box(z,2.714,.103,3.85,.102,.13,slate);
    box(z,2.739,.422,2.96,.058,.104,light,'light');
    box(z,1.52,.006,3.57,2.05,.062,i===1?'#947b52':'#626160','light');
    if(i!==1)sign('HEBB',z+(i===0?-.99:.99),2.22,.183,1.53,.44,white,ink);
    B([37.19,3.67,-27.103-z],[1.29,.043,.167],light,'light');
  }
  for(const u of [.064,4.42,8.779,13.14])box(u,1.55,.32,.341,2.66,.651,stone,'stone');
  sign('2045  EAST MALL',6.61,3.070,.484,1.942,.237,white,ink);
  for(let i=0;i<3;i++)box(6.60,deck-.161-i*.134,.606+i*.741,13.315,.306,.742,concrete,'concrete');
  // Divide the raised acoustic roof and its parapet, especially visible
  // from the bridge and upper floors on the eastern side of the commons.
  for(let i=0;i<=15;i++){
    const x=18.32+1.25*i;
    B([x,9.972,-33.70],[.051,.068,13.05],steel);
  }
  for(const z of [-41.42,-26.05]){
    B([22.16,8.437,z],[10.59,1.65,.74],slate);
    for(let i=0;i<9;i++)B([22.16,7.737+.179*i,z],[10.63,.062,.865],gray);
  }

  // The tall west lab and the glazed experiment shafts behind the theatre.
  // Six exposed horizontal slab edges divide the pale brick. Narrow strips
  // of black operable glazing break up the longer elevation.
  const towerDeck=2.022,floor=3.605,top=towerDeck+floor*6;
  volume(-15.064,-45.84,-2.32,-.089,top-floor,'#c7c8c7','brick');
  volume(-15.026,-38.601,2.94,-6.29,top,'#c4c6c5','brick');
  volume(-3.85,-38.664,3.95,-6.29,top-.22,'#c5c6c5','brick');
  volume(.274,-39.94,2.243,-38.652,top-.23,'#c5c6c5','brick');
  volume(2.243,-39.78,3.95,-38.652,top-.23,'#c5c6c5','brick');
  volume(-2.30,-38.48,10.64,-24.65,7.4,ivory);
  volume(.26,-39.79,10.1,-38.5,6.91,plaster);
  volume(4.27,-41.83,10.1,-39.79,6.92,plaster);
  volume(4.01,-27.09,10.32,-24.52,5.2,ivory);
  // Field-facing bands are modeled individually so the east face retains
  // its paired shafts, corner windows and lighter horizontal joints.
  const lab=span([4.018,-6.30],[4.018,-39.94]);
  const rear=span([-15.083,-45.80],[-15.083,-.14]);
  function labWindow(w,x,y,width,level,louvre){
    w.box(x,y+1.895,.081,width+.112,3.392,.137,ink);
    w.box(x,y+1.865,.167,width-.061,3.15,.067,'#69848a',level%3===0?'warmglass':'glass');
    w.box(x,y+.745,.21,width-.058,.828,.05,'#a3b0b5');
    w.box(x,y+2.489,.241,width,.069,.092,ink);
    if(louvre){
      for(let k=0;k<3;k++)w.box(x,y+2.16+k*.66,.432,width+.33,.081,.666,black);
      w.box(x,y+2.909,.271,.068,1.42,.088,ink);
    }
  }
  for(let j=0;j<6;j++){
    const h=towerDeck+floor*j;
    for(const x of [3.46,8.69,24.29,30.85])labWindow(lab,x,h,1.14,j+x*10,false);
    lab.box(lab.L/2,h+.12,.026,lab.L,.22,.146,white);
    for(let k=0;k<26;k++){
      const u=(k+.5)*lab.L/26;
      lab.box(u,h+1.929,.015,.029,3.374,.057,'#81898d');
    }
    if(j===5)continue;
    rear.box(rear.L/2,h+.10,.025,rear.L,.31,.138,white);
    if(j>0){
      for(let k=0;k<9;k++)labWindow(rear,1.115+k*5.411,h,1.691,j+k,true);
      for(let k=0;k<36;k++)rear.box(.52+k*1.255,h+1.919,.031,.029,3.34,.048,gray);
    }else{
      rear.box(rear.L/2,towerDeck+1.81,.052,rear.L,3.44,.164,ink);
      for(let k=0;k<21;k++){
        rear.box(1.105+k*2.17,towerDeck+1.61,.169,2.043,1.57,.075,'#5c7883',k%3===1?'warmglass':'glass');
        rear.box(1.105+k*2.17,towerDeck+1.74,.256,2.115,.045,.087,ink);
      }
    }
  }
  // Glass shafts stand proud of the patterned classroom wall. Close the
  // ends with deep returns, black rails and exposed internal stair landings.
  for(const z of [-7.94,-38.43]){
    volume(3.94,z-1.26,4.12,z+1.26,top-.26,'#477182','glass',towerDeck+.02);
    const w=span([4.416,z+1.262],[4.416,z-1.262]);
    w.panel(0,w.L,towerDeck+.03,top-.21,.027,'#6a95a6','skyglass');
    w.box(1.26,top-.20,.037,2.75,.178,.48,black);
    for(const s of [.062,1.262,2.462]){
      w.box(s,(top+towerDeck)/2,.012,.085,top-towerDeck,.286,black);
    }
    for(let j=0;j<6;j++){
      const h=towerDeck+j*floor;
      w.box(1.26,h+.095,.073,2.616,.137,.164,ink);
      w.box(1.26,h+2.97,-.086,1.765,.064,.077,light,'light');
      w.box(1.26,h+1.833,-.251,1.191,3.399,.041,'#547086',j%2?'warmglass':'darkglass');
      S(w.p(.125,h+.27,-.123),w.p(2.408,h+3.121,-.123),.059,gray);
    }
    for(const v of [z-1.297,z+1.297]){
      B([4.139,(top+towerDeck)/2,v],[.735,top-towerDeck,.115],white,'brick');
    }
  }
  for(const [z,dir] of [[-45.87,-1],[-.046,1]]){
    const w=span(dir===1?[-15.078,z]:[-2.348,z],dir===1?[-2.348,z]:[-15.078,z]);
    w.box(w.L/2,towerDeck+floor*2.5,.017,w.L,floor*5,.085,'#4b5661');
    for(let j=0;j<=5;j++)w.box(w.L/2,towerDeck+floor*j,.078,w.L,.31,.122,ivory);
    for(let k=1;k<=12;k++)w.box(k*.99,towerDeck+floor*2.5,.099,.017,floor*5,.025,slate);
    for(let j=0;j<5;j++)labWindow(w,dir<0?w.L-.808:.833,towerDeck+j*floor,1.44,j,false);
  }
  volume(-14.93,-35.39,.72,-10.05,top+.48,gray,'metal',top-.04);
  for(let j=0;j<3;j++){
    const z=-12.65-j*9;
    B([-7.4,top+.69,z],[5.08,.664,3.612],steel);
    for(let k=0;k<8;k++)B([-7.4,top+1.048,z+(k-3.5)*.397],[4.81,.108,.161],slate);
  }

  // High-level weather-protected link to Hennings. The path underneath
  // stays unobstructed. Slender glass joints, opaque lower edge and
  // recessed run of lights match the 2020 renewal photographs.
  const low=towerDeck+7.12,high=low+4.17,mid=-47.576;
  B([-1.055,low,mid],[2.637,.435,17.78],ink);
  B([-1.055,low-.216,mid],[2.533,.076,17.77],silver);
  B([-1.055,high,mid],[2.66,.206,17.76],ink);
  B([-1.055,low-.272,mid],[.114,.055,17.58],light,'light');
  for(let j=0;j<17;j++)B([-1.055,low-.257,-39.27-j*1.034],[2.52,.022,.017],gray);
  for(const x of [-2.367,.256]){
    const a=span([x,-38.71],[x,-56.40]);
    a.box(a.L/2,low+.37,0,a.L,.549,.103,gray);
    for(let i=0;i<12;i++){
      const v=a.L*i/12;
      a.panel(v,v+a.L/12,low+.644,high,.03,'#73a3ae','skyglass');
      a.box(v,low+2.359,.041,.064,3.586,.101,black);
      for(let j=0;j<8;j++){
        const h=.258+.30*(1+Math.sin(i*7+j*1.412))*.5;
        a.box(v+.083+.18*j,low+1.903,.044,.041,h,.021,steel);
      }
    }
  }
  for(let i=0;i<7;i++)B([-1.10,high-.213,-40.56-i*2.31],[1.66,.083,.183],light,'light');
  // North entrance beneath the bridge and the experiment-shaft reveal.
  const lobby=span([.24,-38.785],[-2.305,-38.785]);
  const h=lobby.sill(0,lobby.L);
  lobby.panel(0,lobby.L,h,low,0,'#68818b','skyglass');
  lobby.box(lobby.L/2,h+2.147,-.13,lobby.L,4.25,.195,'#b6a881','light');
  door(lobby,1.281,h,2.127,2.374,black);
  lobby.box(1.281,h+2.595,.079,2.141,.424,.096,slate);
  lobby.sign('Hebb Building',1.28,h+2.691,.134,1.98,.177,white,slate);
  lobby.sign('2045 East Mall',1.28,h+2.51,.134,1.98,.175,white,slate);
  lobby.box(1.27,h+3.618,.061,2.55,.113,.119,black);
  for(const [x,z] of [[1.27,-40.149],[3.14,-39.869]]){
    B([x,h+3.384,z],[1.74,6.69,.173],slate,'warmglass');
    B([x,h+3.384,z-.131],[.069,6.73,.113],ink);
  }
}
