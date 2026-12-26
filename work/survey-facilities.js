import {elevation,ribbon} from './survey-faces.js';

// Public exterior references: https://triumf.ca/about/for-media/
// https://cycops.triumf.ca/homepage/TRIUMFA1.jpg and the IAMI campus view.
// The stepped roofs follow the 2025 orthophoto. Recesses and glazing on
// distant and partially hidden faces are simplified. No interior geometry.
const frost='#e1e2dd',ink='#36454f',zinc='#a8b2b3',blue='#6895ac';

// Use a long survey edge to orient all the bays in each building. Each
// rectangular volume gets its own sill, seams, coping and recessed roof.
function blocks(g,b,o,i,j){
  const r=b[3][0],[x,z]=r[o];
  const yaw=Math.atan2(r[i][1]-r[j][1],r[j][0]-r[i][0]),c=Math.cos(yaw),s=Math.sin(yaw);
  const pt=(u,d)=>[x+c*u+s*d,z-s*u+c*d];
  return (l,h,n,a,top,col,roof=zinc)=>{
    const ring=[pt(l,a),pt(h,a),pt(h,n),pt(l,n)];
    const sides=ring.map((_,k)=>elevation(g,ring,k));
    const front=sides[0],w=h-l,D=a-n;
    front.box(w/2,(top-6)/2,-D/2,w,top+6,D,col);
    front.shelf(0,w,top+.047,-D,0,roof,'concrete');
    for(let u=6;u<w-.7;u+=6)front.shelf(u,u+.056,top+.071,-D+.15,-.15,'#848b8b','concrete');
    for(const f of sides){
      const L=f.L;
      f.panel(0,L,-6,-.12,.021,'#92928b','concrete');
      f.box(L/2,top+.043,-.026,L+.081,.222,.204,roof);
      f.panel(0,L,top-.18,top-.055,.045,ink);
      for(let u=3.6;u<L-.15;u+=3.6)f.panel(u,u+.042,-.12,top-.17,.024,'#748084');
      for(const u of [.055,L-.06])f.panel(u-.05,u+.05,-.14,top,.042,roof);
    }
    return sides;
  };
}

// Folded vertical panels alternate light and shadow on the long walls.
function flutes(f,y,t,pitch,col,shade){
  const n=Math.round(f.L/pitch),w=f.L/n;
  for(let i=0;i<n;i++){
    const x=i*w,r=x+w*.235;
    f.panel(x,r,y,t,.062,col);
    f.jamb(r,y,t,.006,.062,shade);
  }
}

function shade(f,l,r,y,h){
  const m=(l+r)/2;
  ribbon(f,l,r,y,y+h,.121,1.32,Math.round(l),ink);
  f.box(m,y+h+.077,.39,r-l+.27,.18,.87,blue);
  f.box(m,y-.043,.12,r-l+.092,.098,.28,zinc);
  f.shelf(l,r,y+h-.044,.12,.77,'#425668');
  for(let u=l+.43;u<r-.15;u+=3.45)f.shelf(u,u+.57,y+h-.066,.32,.445,'#ffe3bb','light');
}

function longHall(g,b){
  const add=blocks(g,b,28,27,26),H=b[1],slate='#656c6c';
  const main=add(0,173,-34.73,.12,H,'#62826c','#adb7b8');
  const front=main[0];
  front.shelf(.2,50.3,H+.087,-34.48,-.08,slate,'concrete');
  for(const u of [17.3,50.5,92,112,141.5])front.box(u,H+.111,-17.4,.14,.105,34.53,'#899495');
  for(const [k,f] of main.entries()){
    const L=f.L;
    f.panel(0,L,-5.6,2.82,.056,frost,'concrete');
    f.box(L/2,2.88,.032,L,.15,.2,'#a9b1a5');
    flutes(f,2.96,H-2.27,k===2?.93:.47,'#76947e','#435e51');
    f.panel(0,L,H-2.27,H-.41,.079,'#b1a586');
    for(let u=.12;u<L-.2;u+=.81)f.panel(u,u+.067,H-2.25,H-.42,.107,'#dfdac8');
    for(const h of [H-2.28,H-.355])f.box(L/2,h,.046,L+.12,.125,.231,'#bbc2ad');
  }
  // White western base below the ochre clerestory.
  const west=main[3];
  for(let j=0;j<8;j++){
    ribbon(west,1.4+j*4,4.59+j*4,-.62,.84,.103,1.07,j);
    west.box(2.99+j*4,-.68,.117,3.39,.132,.21,'#bcbfb9','concrete');
  }
  for(let x=.8;x<west.L;x+=4)west.box(x,.56,.108,.18,4.51,.179,frost,'concrete');
  // Projecting blue wings. The west bay has continuous eyebrows across
  // both levels, the neighbouring one has a single recessed lower band.
  const a=add(6.22,33.84,.025,13.03,7.3,blue);
  const d=add(33.78,61.63,.04,16.18,6.4,'#527b92',slate);
  const e=add(61.55,75.1,.048,27.7,8.23,blue);
  const h=add(95.95,109.43,.045,16.85,7.67,blue,slate);
  const j=add(114.6,131.56,.02,18.57,5.61,'#4f8197',slate);
  const k=add(138.8,168.1,.02,14.31,7.07,blue,slate);
  for(const wing of [a,d,e,h,j,k]){
    const f=wing[0],L=f.L;
    flutes(f,.05,5.32,.37,'#799db3','#4f6a80');
    if(wing!==e)shade(f,1.44,L-1.41,-.77,1.58);
  }
  const gallery=e[0];
  gallery.panel(0,gallery.L,-5,1.83,.116,'#303b40');
  gallery.box(gallery.L/2,1.85,.22,gallery.L+.16,.27,.6,blue);
  for(let u=.18;u<gallery.L;u+=3.25)
    gallery.box(u,-1.46,.361,.195,6.41,.2,frost,'concrete');
  shade(a[0],1.44,a[0].L-1.41,3.51,1.62);
  for(const f of [e[0],e[1],h[1],k[0]])shade(f,.96,f.L-.93,3.01,1.3);
  for(const f of [a[3],h[0]])for(let u=1.6;u<f.L-1.4;u+=3.2)
    ribbon(f,u-.77,u+.77,3.25,4.43,.11,.76,Math.floor(u));
  front.box(53.8,10.74,.71,2.8,9.31,1.89,blue);
  // Low silhouettes behind the main hall.
  add(107.16,122.72,-39,-34.69,5.12,'#859699');
  add(130.48,147.9,-78.77,-34.59,7.91,blue,slate);
  add(146.7,165.4,-82,-65,6.35,'#647d85',slate);
  add(153,168.61,-95.27,-78.1,9.32,frost);
  add(151.61,165.91,-65.15,-54.92,4.36,blue);
}

function sageHall(g,b){
  const add=blocks(g,b,0,25,24),H=b[1],sage='#a3b09b';
  const main=add(1.59,58.48,-29.67,1.42,H,sage,'#797b77');
  for(const f of main){
    const m=f.L/2;
    f.panel(0,f.L,-5.9,1.69,.06,frost,'concrete');
    f.box(m,1.73,.065,f.L,.22,.245,'#cdd1c8');
    flutes(f,1.85,H-2.39,.63,'#b7beab','#849586');
    f.panel(0,f.L,H-2.42,H-.92,.079,'#e6d695');
    for(const y of [H-2.41,H-.88])f.box(m,y,.04,f.L+.08,.1,.173,'#cac597');
  }
  for(const f of [main[1],main[3]])for(let i=1;i<9;i++)
    ribbon(f,i*3.1-.78,i*3.1+.78,-.46,.8,.107,.78,6+i);
  const lower=add(5.41,21.58,1.37,8.11,5.08,frost);
  ribbon(lower[0],.71,15.47,1.32,2.49,.065,1.71);
  const bay=add(21.37,42.78,1.38,20.14,7.03,'#98a791','#80837a');
  const end=add(42.67,57.82,1.37,18,6.44,'#a4ad94','#757a76');
  for(const f of [bay[0],bay[3],end[0],end[1]]){
    const L=f.L;
    ribbon(f,.32,L-.36,2.39,3.89,.081,1.52);
    f.box(L/2,4.03,.33,L+.16,.24,.8,frost);
    f.panel(0,L,-5.85,-.36,.047,'#a3a59f','concrete');
    f.panel(0,L,-4.96,-.54,.091,'#babcad','concrete');
    ribbon(f,.55,L-.55,-2.76,-1.19,.14,1.47,7);
    f.box(L*.5,-.91,.15,L,.23,.42,zinc);
    for(let u=1.27;u<L;u+=3.33)f.panel(u-.044,u+.044,-3.95,-.48,.17,frost);
  }
  const white=add(21.78,31.45,19.81,21.32,7.39,frost);
  ribbon(white[0],1.41,8.26,1.76,4.11,.101,1.16);
  white[0].box(4.82,1.15,.72,8.34,.26,1.75,zinc);
  white[0].panel(1.36,8.3,-4.93,1.02,.063,ink);
  ribbon(white[0],1.52,8.14,-4.14,.67,.154,1.1,5);
  white[0].shelf(2.2,7.32,.993,.41,.67,'#ffda94','light');
  for(let u=1.1;u<9;u+=7.44)white[0].box(u,-1.75,.86,.19,5.66,.225,frost);
  add(58.36,61.5,-27.47,-22.24,9.15,frost);
}

function silverHall(g,b){
  const add=blocks(g,b,0,1,2),H=b[1],roof='#e3e3df',pale='#d2d4d6';
  const high=add(40.46,77.39,-42.59,-4.48,H,pale,roof);
  const edge=add(77.26,83.99,-42.53,-12.25,H-.134,pale,roof);
  for(const f of [high[0],high[2],edge[1]]){
    flutes(f,-2.17,H-1.1,.525,'#e1e2e1','#9aa8ae');
    for(const y of [-2.22,2.89,7.58,H-.92])f.box(f.L*.5,y,.055,f.L,.141,.221,zinc);
    f.panel(.05,f.L-.05,-5.72,-2.28,.076,'#a6aaab','concrete');
  }
  // Chamfered projecting end below the high silver volume.
  const bow=[2,3,4,5,6,7].map(k=>b[3][0][k]);
  for(let i=0;i<5;i++){
    const f=elevation(g,bow,i);
    f.panel(0,f.L,-5.7,7.4,0,pale);
    ribbon(f,.01,f.L-.01,-.41,4.51,.041,1.35,i);
    for(const y of [1.95,4.54,7.39])f.box(f.L*.5,y,0,f.L+.06,.14,.195,zinc);
    g.tri([f.at(0,7.4),f.at(f.L,7.4),high[0].at(21.51,7.4,.17)],roof,'metal');
  }
  // The lower L-shaped roof encloses a sunken light well.
  const low=add(-6.92,40.5,-42.64,-25.25,8.22,'#a5a9aa',roof);
  const west=add(-7.15,3.1,-25.3,0,8.12,pale,roof);
  const returnBay=add(3.07,40.53,-10.7,-4.25,7.97,pale,roof);
  add(3.09,40.55,-25.29,-10.66,4.38,zinc,'#a0a5a8');
  for(const f of [low[0],returnBay[2]]){
    ribbon(f,.21,f.L-.21,4.54,7.28,.085,1.32,5);
    f.box(f.L/2,7.32,.12,f.L,.108,.285,zinc);
  }
  add(-10.23,-6.85,-35.6,-18.34,7.87,'#afbac1',roof);
  for(const [f,l,r] of [[low[2],.22,43],[low[3],.39,6.9],[west[3],.31,17.75]]){
    ribbon(f,l,r,.26,6.51,.074,1.44,12);
    for(let x=l;x<r;x+=3.51)f.box(x,3.45,.109,.136,6.84,.27,'#828e99');
    for(const y of [2.93,6.61])f.box((l+r)/2,y,.083,r-l,.127,.23,zinc);
    f.box((l+r)/2,6.85,.45,r-l,.205,1.09,'#a2a9b0');
    f.panel(l,r,-2.96,.18,.057,'#828d95','concrete');
  }
}

// West elevation in the historic oblique view: one long projecting buff
// eyebrow, not a row of domestic windows. Two roof levels still visible.
function oliveHall(g,b){
  const add=blocks(g,b,5,5,6),olive='#9b9e7e',charcoal='#696d6d';
  const hall=add(.03,16.22,-37.14,0,b[1],olive,charcoal);
  const annex=add(16.19,25,-36.57,-.89,5.46,olive,'#747975');
  add(24.91,27.99,-36.5,-30.1,5.26,olive,charcoal);
  add(24.97,27.65,-6.71,-.94,4.87,olive,charcoal);
  const f=hall[3],l=4.38,r=f.L-4.06,m=(l+r)/2;
  for(const side of [...hall,annex[0],annex[1]]){
    const L=side.L;
    flutes(side,.44,5.06,.46,'#b4b499','#747965');
    side.panel(0,L,-3.2,.43,.074,'#a3a391','concrete');
    side.box(L*.5,.455,.035,L,.093,.18,'#858679');
  }
  f.panel(l-.16,r+.16,1.43,4.55,.099,'#656a59');
  ribbon(f,l+.085,r-.085,1.52,3.62,.153,1.36,4);
  const buff='#d6cfad';
  g.quad([f.at(l,4.47,.08),f.at(l,2.99,1.05),f.at(r,2.99,1.05),f.at(r,4.47,.08)],buff,'metal');
  f.box(m,2.89,1.033,r-l,.22,.123,'#bfb99f');
  for(const x of [l,r])g.tri([f.at(x,4.47,.08),f.at(x,2.99,1.05),f.at(x,2.99,.08)],buff,'metal');
  for(let x=l+.3;x<r;x+=2.35){
    g.beam(f.at(x,4.49,.08),f.at(x,3.01,1.046),.037,.057,'#b2ad94');
    f.shelf(x,x+.4,2.86,.42,.49,'#ffdaa7','light');
  }
  f.box(m,1.48,.19,r-l,.09,.34,buff);
}

// Lower Mall Research Station: BRDF site photos, p.2, and the right
// edge of sustain.ubc.ca/sites/sustain.ubc.ca/files/images/BRDF-AeriealView.jpg.
function lowerMall(g,b){
  const add=blocks(g,b,0,0,1),grey='#918980',white='#e3e0d8';
  const main=add(0,81,-19.4,0,10.39,grey,'#969690');
  const link=add(70.3,77.31,-28.7,-19.29,3.46,white);
  const wing=add(66.42,79.91,-56.8,-28.61,5.25,grey,'#a4a4a0');
  for(const [sides,rows] of [[main,3],[wing,1],[link,1]]){
    for(const [k,f] of sides.entries()){
      if(sides===link&&k%2===0)continue;
      const n=Math.round(f.L/9),w=f.L/n;
      for(let j=0;j<rows;j++){
        const y=j*3.72;
        f.box(f.L/2,y+2.54,.062,f.L+.18,.61,.27,white,'concrete');
        for(let i=0;i<n;i++){
          const l=w*i+.21,r=l+w-.42;
          ribbon(f,l,r,y+.06,y+2.16,.089,1.14,i+3*k+j*17,'#b7b6af');
          f.panel(l,r,y+1.52,y+1.586,.129,white);
          f.box((l+r)/2,y+.01,.132,r-l,.107,.218,white);
        }
      }
      for(let i=0;i<=n;i++)f.box(i*w,rows===3?4.73:.99,.12,.278,rows===3?11.66:4.1,.23,white,'concrete');
    }
  }
  const cap=add(3.76,76.97,-14.81,-5.03,b[1]-.22,'#838783','#b9b9b3');
  for(const f of cap){
    f.box(f.L/2,b[1]-.36,.063,f.L+.19,.39,.28,white);
    f.panel(0,f.L,10.59,11.16,.051,'#575b59');
  }
  const top=main[0];
  for(const u of [12,24,33,54,63]){
    top.box(u,b[1]-.023,-10.15,4.19,.39,2.32,'#747b7b');
    top.shelf(u-1.88,u+1.88,b[1]+.19,-11.14,-9.16,'#465562','darkglass');
  }
  top.box(39.1,b[1]-.06,-9.86,.27,.48,10.01,white);
  wing[2].box(6.58,5.44,-13.78,3.52,.57,7.55,'#757977');
}

export function facilities(g,b){
  if(b[6]==='VBL10100')lowerMall(g,b);
  if(b[6]==='VBL10022')longHall(g,b);
  if(b[6]==='VBL10031')sageHall(g,b);
  if(b[6]==='VBL10032')silverHall(g,b);
  if(b[6]==='VBL10059')oliveHall(g,b);
}
