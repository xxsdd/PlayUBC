// PHRM, UBC DP 09005 / A4.1–2. The 2012 built west face differs from
// the permit sketch. Bay offsets follow the Arbron west elevation photo.
// Dimensions use the GIS axis toward Wesbrook. +z points to the parkade.
import {elevation,lobbyDoors} from './survey-faces.js';
import {triangulate} from './exchange-field.js';

function frame(b){
  const [,e,a]=b[3][0],yaw=Math.atan2(a[1]-e[1],e[0]-a[0]);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const xy=(x,z)=>[a[0]+x*c+z*s,a[1]-x*s+z*c];
  return {xy,yaw};
}

const piers=[2.45,6.3];
export function pharmacyObstacles(b){
  const {xy}=frame(b);
  const slab=(x,z,X,Z)=>[xy(x,z),xy(x,Z),xy(X,Z),xy(X,z)];
  return [
    slab(13.6,1.9,103.5,36.8),
    [xy(6.7,20),xy(-.18,35.91),xy(6.27,35.91),xy(12,40.6),xy(43,40.6),xy(43,19)],
    ...piers.map(z=>slab(6.7,z-.46,9.7,z+.46))
  ];
}


const bronze='#36373a',iron='#25292d',steel='#79868a',edge='#b2bcbc';
const dark='#15212a',fog='#8eacb2',light='#ffedc2';
const width=105.3,depth=38.4,deck=5.8,step=4.575,roof=deck+4*step+3.2;
// West elevation from Agronomy to the south footpath. Each entry is the
// recess in metres of a boardroom, office, or mechanical screen.
const cuts=[0,7.5,12.3,17.1,21.8,26.6,31.5,depth];
const offsets=[
  [3.45,5.2,4.6,1.05,3.75,5.1,.2],
  [3.45,3.4,5,4.2,3.75,5.1,4.65],
  [0,5.25,.08,.08,5.2,3.4,0],
  [2.05,.34,5.25,3.95,.36,2.05,2.05],
  [4.8,2.5,4.8,4.8,2.6,4.6,4.8]
];

// A single backing panel makes the seals between sheets of glass. The
// irregular bands of blinds and operable vents are keyed to this facade.
function panes(f,l,r,y,t,d,n,seed,mode){
  const cap=mode==='screen',silver=mode==='mirror',quiet=mode==='south';
  f.panel(l,r,y,t,d-.027,cap?bronze:iron);
  const w=(r-l)/n,h=t-y;
  for(let i=0;i<n;i++){
    const a=l+i*w+.023,b=l+(i+1)*w-.023,k=(i*13+seed*7+Math.floor(i/4)*5)%23;
    const col=cap?k<7?'#708086':'#86959a':silver?'#c5d5da':quiet?'#375362':
      k<5?'#778f94':k<17?'#6a8891':fog;
    const room=(seed*11+Math.floor(i/3)*7)%17;
    const kind=cap?'steel':room<(quiet?3:silver?4:9)?'warmglass':k<17||silver?'glass':'darkglass';
    f.panel(a,b,y+.056,t-.044,d,col,kind);
    if(cap)continue;
    if(!quiet&&!silver&&k>=12&&k<=17){
      f.panel(a,b,t-h*(k%2?.57:.38),t-.054,d+.016,k%3?'#98a6a5':'#8a9998','steel');
    }
    if(!quiet&&((silver&&i%2===0)||k===3||k===14)){
      const s=y+h*.33;
      f.panel(a,b,s-.025,s+.025,d+.03,iron);
      f.shelf(a,b,s-.035,d,d+.105,iron);
    }
  }
}

function canopy(f){
  for(let j=0;j<offsets.length;j++){
    const y=deck+j*step,t=j===4?roof:y+step;
    for(let i=0;i<7;i++){
      const l=cuts[i],r=cuts[i+1],e=offsets[j][i],d=-e;
      const mode=j===4?'screen':e<1.3?'mirror':'office';
      panes(f,l,r,y,t,d,i===0?4:i===6?5:3,i+11*j,mode);
      f.panel(l,r,y,y+.094,d+.02,mode==='mirror'?steel:bronze,'steel');
      f.panel(l,r,t-.057,t,d+.024,iron);
      // Close only the exposed returns where consecutive rows step back.
      const below=j===0?-5.8:-offsets[j-1][i];
      const above=j===4?-5.8:-offsets[j+1][i];
      if(d>below)f.shelf(l,r,y,d,below,iron);
      if(d>above)f.shelf(l,r,t,d,above,bronze);
      if(i>0){
        const other=-offsets[j][i-1];
        if(Math.abs(d-other)>.06){
          f.jamb(l,y,t,d,other,bronze);
          if(Math.abs(d-other)>1.8){
            for(let h=y+.36;h<t;h+=.38){
              f.jamb(l+(d>other?-.018:.018),h-.015,h,d,other,iron);
            }
          }
        }
      }
    }
  }
}

// Different floor spacings meet on the north face. Four laboratory levels
// at the corners align with six shorter rows of offices in the middle.
function skin(g,north,south,east){
  for(let j=0;j<5;j++){
    const y=deck+step*j,t=j===4?roof:y+step;
    const end=j===4?103.4:width;
    const l=offsets[j][0],r=offsets[j][6];
    if(j===4){
      panes(north,width-end,width-l,y,t,0,62,17,'screen');
    }else{
      panes(north,0,10,y,t,0,6,2*j,'corner');
      panes(north,width-14.85,width-l,y,t,0,Math.round((14.85-l)/1.6),7*j,'corner');
      for(const [a,b] of [[0,10],[width-14.85,width-l]]){
        north.panel(a,b,y,y+.125,.025,bronze);
        north.panel(a,b,y+step*.35,y+step*.35+.047,.027,iron);
      }
    }
    panes(south,r,end,y,t,0,Math.round((end-r)/1.6),j+9,j===4?'screen':'south');
    if(j<4){
      south.panel(r,end,y+step*.35,y+step*.35+.048,.014,dark);
      south.panel(r,end,y,y+.08,.023,bronze);
    }
    const d=end-width;
    panes(east,0,depth,y,t,d,24,4*j,j===4?'screen':'corner');
    east.panel(0,depth,y,y+.145,d+.04,bronze);
    if(j<4)east.panel(0,depth,y+step*.35,y+step*.35+.056,.023,iron);
  }
  const pitch=(width-14.85-10)/25;
  for(let j=0;j<6;j++){
    const y=deck+j*3.05,t=y+3.05;
    for(let i=0;i<25;i++){
      const l=10+i*pitch,r=l+pitch;
      const k=(7*i+j*11)%13;
      const side=k%2===0,a=side?l:r-.744,b=a+.744;
      const x=side?b:l,X=side?r:a;
      panes(north,x,X,y,t,0,2,k,'office');
      north.panel(a,b,y,t,.01,iron);
      north.panel(a+.046,b-.046,y+.115,y+1.04,.033,'#475a60','darkglass');
      const d=k<3?.29:.04;
      if(k<3)north.shelf(a,b,y+1.065,.02,d,iron);
      g.quad([north.at(a+.048,y+1.09,d),north.at(b-.048,y+1.09,d),
        north.at(b-.048,t-.09,.04),north.at(a+.048,t-.09,.04)],
        k<6?'#6c8589':fog,k<6?'darkglass':'glass');
      north.panel(l,r,y,y+.10,.043,bronze);
      north.panel(l,l+.082,y,t,.044,bronze);
    }
  }
}


function vestibule(g,f){
  const l=7.2,r=17.6,y=f.grade(12.4)+.19;
  // A glazed lobby behind closed doors with a folded timber liner.
  g.quad([f.at(l,y),f.at(l,y+.31,-8),f.at(r,y+.31,-8),f.at(r,y)],'#766e62','stone');
  f.panel(l,r,y-.26,y,.008,bronze);
  f.shelf(l,r,deck-.15,-8,0,'#986133','wood');
  for(const u of [l,r])f.jamb(u,y,deck,0,-8,'#a27142','wood');
  f.panel(l,r,y,deck,-8,iron);
  for(let i=0;i<6;i++){
    const x=l+(r-l)*i/6;
    f.panel(x+.08,x+1.65,y,deck-.18,-7.97,'#b49069',i===4?'darkglass':'warmglass');
  }
  for(const u of [8.2,11,13.8,16.6]){
    for(const d of [-1.92,-5.18])f.shelf(u-.052,u+.052,deck-.18,d-1.59,d+1.59,light,'light');
  }
  for(const d of [-1.92,-5.18])f.box(12.4,deck-.21,d,2.2,.052,.09,light,'light');
  g.quad([f.at(l,y,-5.8),f.at(l+1.88,y,-5.8),f.at(l+4.2,deck-.13,-5.8),
    f.at(l,deck-.13,-5.8)],'#b28352','wood');
  for(const u of [9.1,15.7])f.box(u,2.48,-2,.41,6.62,.37,'#bdbdb4','concrete');
  for(const u of [8.43,16.37]){
    f.box(u,y+.18,-1.22,1.89,.34,.65,iron);
    f.box(u,y+.39,-1.22,2,.11,.72,'#bd9865','wood');
    f.box(u,y+.087,-.89,1.78,.048,.064,light,'light');
  }
  for(let i=0;i<8;i++){
    const a=l+i*1.3,b=a+1.3;
    f.panel(a,b,-1.25,deck,.025,'#758c96','skyglass');
    f.panel(a-.033,a+.036,-1.25,deck,.074,iron);
  }
  f.panel(l,r,2.57,2.64,.077,iron);
  f.panel(l,r,3.8,3.86,.077,bronze);
  f.panel(l,r,deck-.22,deck,.08,iron);
}

function podium(g,face,box,pt,flat){
  const [west,south,east,north]=face(13.6,1.9,103.5,36.8);
  const wall='#b8b2a9',stone='#a09b94';
  const lobby=(f,l,r,seed)=>{
    const count=Math.round((r-l)/1.57);
    f.panel(l,r,-1.9,deck,0,iron);
    f.panel(l,r,-1.9,-.73,.018,bronze);
    const w=(r-l)/count;
    for(let i=0;i<count;i++){
      const a=l+w*i+.033,b=l+(i+1)*w-.033;
      const h=Math.max(-1.6,Math.min(f.grade(a),f.grade(b)));
      f.panel(a,b,h+.08,deck,.037,(i+seed)%4===1?'#617477':'#55747d',
        (i+seed)%7<4?'warmglass':'darkglass');
      f.panel(a-.033,a+.026,h,deck,.071,iron);
    }
    f.panel(l,r,2.57,2.64,.07,iron);
    f.panel(l,r,3.8,3.86,.066,bronze);
    f.panel(l,r,deck-.22,deck,.08,iron);
  };
  lobby(west,0,7.2,2);
  vestibule(g,west);
  lobby(west,17.6,20.5,3);
  lobby(north,0,33,4);
  lobby(north,66.8,north.L,5);
  lobby(east,0,east.L,1);
  lobby(south,28.4,south.L,0);
  for(const [f,m] of [[west,12.4],[east,east.L-3.6],[north,31.1]]){
    const h=Math.max(f.grade(m-1.1),f.grade(m+1.1))+.145;
    f.box(m,h-.125,.112,2.27,.24,.27,bronze);
    lobbyDoors(g,f,m,h,.106,'#aeb6b5');
  }
  west.box(12.4,2.28,.128,4.84,.53,.1,iron);
  g.sign('Pharmaceutical Sciences',west.at(12.4,2.28,.193),4.8,.49,west.yaw,'#f2f0e5','#343b40');
  g.quad([north.at(33,-1.35,.105),north.at(66.8,-1.35,.105),
    north.at(69.55,deck,.2),north.at(33,deck,.2)],wall,'concrete');
  const q=(p,col,skin='concrete')=>g.quad(p.map(v=>pt(...v)),col,skin);
  // The tapered slot and bevel mark the concrete lecture hall on Agronomy.
  const slot=(x,upper)=>north.at(x,3.94+(upper?.92:-.76)*(50.7-x)/17.7,.263);
  for(let i=0;i<10;i++){
    const a=33+1.77*i,b=a+1.72;
    g.quad([slot(a,false),slot(b,false),slot(b,true),slot(a,true)],dark,'darkglass');
  }
  for(const z of piers)box(8.2,z,1.97,3,.92,7.65,'#76746f','concrete');
  // The west end of the lecture theatre is carried on a folded concrete
  // wedge. Separate lower return and turf planes meet at the ramp crease.
  const A=[7.85,20.7,-.59],B=[8.4,35.6,.56],C=[5.46,36.1,deck],D=[6.79,17.9,deck];
  q([A,B,C,D],wall);
  q([A,D,[13.6,17.9,deck],[13.6,20.7,-.59]],stone);
  q([B,[12,40.6,-1.52],[12,40.6,deck],C],stone);
  q([[12,40.6,-1.52],[43,40.6,-1.52],[41.3,40.6,deck],[12,40.6,deck]],wall);
  q([[43,40.6,-1.52],[43,36.8,-1.52],[41.3,36.8,deck],[41.3,40.6,deck]],stone);
  q([[8.35,20.65,-1.65],[8.74,35.96,-1.62],B,A],stone);
  q([[8.35,20.65,-1.65],A,[13.6,20.7,-.59],[13.6,20.7,-1.65]],stone);
  const P=[6.7,20.7,-.8],Q=[6.27,35.91,.16],R=[-.18,35.91,-.85];
  q([P,Q,B,A],'#cec8bb');
  g.tri([P,R,Q].map(v=>pt(...v)),'#536b31','turf');
  q([R,[-.18,35.91,-1.67],[6.7,20.7,-1.67],P],'#656957');
  q([P,[6.7,20.7,-1.67],[7.85,20.7,-1.67],A],stone);
  q([R,[-.18,35.91,-1.67],[6.27,35.91,-1.67],Q],stone);
  q([Q,[6.27,35.91,-1.67],[12,40.6,-1.67],B],wall);
  q([[12,40.6,deck],[41.3,40.6,deck],[41.3,38.4,deck],[8.66,38.4,deck]],steel,'metal');
  q([[12,40.6,deck],[41.3,40.6,deck],[41.3,40.6,deck+.1],[12,40.6,deck+.1]],iron,'metal');
  // Recessed entrance lighting follows the canopy. The shared light
  // material switches with the rest of the campus without shadow lights.
  for(const z of [3.4,9.6,14.5,23.7,27.9,34.6]){
    const x=z<20?7.2:4.1;
    box(x,z,deck-.08,z<20?.44:1.15,.18,.054,light,'light');
  }
  for(const z of [10.5,16.2])flat(7.84,z,12.38,z+.068,deck-.041,light,'light');
  for(let i=0;i<12;i++){
    const x=19+i*7.2;
    if(i===4||i===6)box(x,.91,deck-.065,1.6,.14,.06,light,'light');
    else flat(x,.82,x+.7,.98,deck-.036,light,'light');
  }
}


function plant(box,flat){
  const h=roof-1.62;
  flat(4.8,0,103.4,depth,h,'#b6b4ad','matte');
  flat(103.4,0,width,depth,deck+4*step,steel,'metal');
  // 2025 orthophoto. Two long north-south lanterns cover the atria.
  for(const [x,z,w,d] of [[21.7,9,8.1,27.1],[60.3,11,7.5,26.1]]){
    box(x+w/2,z+d/2,h+1.06,w,d,2.12,steel);
    const y=h+2.13;
    flat(x+.18,z+.18,x+w-.18,z+d-.18,y,'#4e6b78','darkglass');
    for(let i=0;i<=16;i++){
      const v=z+.08+i*(d-.16)/16;
      flat(x,v-.063,x+w,v+.063,y+.04,edge,'steel');
    }
    for(const a of [x,x+w*.15,x+w*.85,x+w-.115])flat(a,z,a+.115,z+d,y+.035,edge,'steel');
  }
  for(const [x,X] of [[9.3,21],[31,57.8],[68,98.5]]){
    box((x+X)/2,4.9,h+.38,X-x,2.63,.76,steel);
    for(let a=x;a<X-.35;a+=1.55)flat(a,3.65,Math.min(a+1.44,X),6.15,h+.79,'#35536a','darkglass');
  }
  // Penthouses, extraction hoods and ducts are low silhouettes. A fan
  // needs just a few polygons on its top plane at aerial viewing range.
  for(const [l,r,z,Z,k] of [[30.6,44.7,10,26.4,2.93],[85,100,9,16.4,2.23],
    [7,11.8,10,20,1.74],[46,50.4,9,17,1.5],[51.4,55.8,9,17,1.5],
    [74.6,79,8.1,16.3,1.69],[80.8,85,8.1,16.3,1.69],
    [12.4,19.5,13,17,1.34],[69,73.4,21,25,1.48]]){
    box((l+r)/2,(z+Z)/2,h+k*.5,r-l,Z-z,k,'#a1a4a4');
    flat(l+.15,z+.15,r-.15,Z-.15,h+k+.014,'#c8c7be','matte');
    for(let a=z+.67;a<Z-.2;a+=1.06)flat(l,a,r,a+.057,h+k+.05,steel,'steel');
  }
  for(const [x,z,n,w] of [[33.3,32.9,3,3.85],[46,31.3,3,2.15],
    [78.4,31.4,3,2.22],[92,32,3,2.12],[5.9,29.5,2,2.34]]){
    const y=h+1.67;
    box(x+w*n/2,z,h+.83,n*w,w,1.66,'#c3c4bc');
    for(let i=0;i<n;i++){
      const a=x+i*w;
      flat(a+.13,z-w*.43,a+w-.13,z+w*.43,y,iron,'steel');
      flat(a+.2,z-.11,a+w-.2,z+.11,y+.026,steel,'steel');
      flat(a+w/2-.11,z-w*.4,a+w/2+.11,z+w*.4,y+.026,steel,'steel');
    }
  }
  for(const [x,z] of [[34,14],[35.8,14],[39.3,14],[41.1,14],[38,17.8],[90,13],[93,13],[96,13]]){
    box(x,z,h+2.66,.48,.48,3.13,edge,'steel');
    box(x,z,h+4.35,.66,.66,.26,steel,'steel');
  }
}

export function pharmacy(g,b){
  const {xy,yaw}=frame(b);
  const pt=(x,z,y)=>{const [u,v]=xy(x,z);return [u,g.base+y,v]};
  const box=(x,z,y,w,d,h,col,mat='metal')=>g.box(pt(x,z,y),[w,h,d],col,mat,yaw);
  const flat=(x,z,X,Z,y,col,mat)=>g.quad([pt(x,z,y),pt(x,Z,y),pt(X,Z,y),pt(X,z,y)],col,mat);
  const face=(x,z,X,Z)=>{
    const ring=[xy(x,z),xy(x,Z),xy(X,Z),xy(X,z)];
    return ring.map((_,i)=>elevation(g,ring,i));
  };
  const [west,south,east,north]=face(0,0,width,depth);
  canopy(west);
  skin(g,north,south,east);
  flat(5.8,0,width,depth,deck,'#484642','metal');
  const pave=(x,z,X,Z)=>triangulate(g,[xy(x,z),xy(x,Z),xy(X,Z),xy(X,z)],'#a29e95','concrete',.118);
  pave(-.5,0,13.61,20.72);
  pave(13.61,0,103.5,1.93);
  pave(103.5,0,width,depth);
  podium(g,face,box,pt,flat);
  plant(box,flat);
}
