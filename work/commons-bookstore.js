// UBC Bookstore / NCE. Origin is the NE corner of the glass extension.
// X increases WEST on University Boulevard, Z south on East Mall.
// OMB A101, A102, A201 and A301 (2012). As-built detailing and glazing
// inferred from the Ema Peter photographs published by UBC Properties.
const yaw=28*Math.PI/180,cos=Math.cos(yaw),sin=Math.sin(yaw);
const datum=89.79;
const xy=(x,z)=>[cos*(-270.65-x)+sin*(118.81+z),sin*(270.65+x)+cos*(118.81+z)];
const P=(x,y,z)=>{const [u,v]=xy(x,z);return [u,datum+y,v];};
const N=25.775,E=18.05,front=3.5;
// Patio centres and chair axes. Keep the doors aligned with open aisles
// at X=6.5–9.2 and X=13–14.4, and the east–west footpath clear to the north.
const patio=[[11.32,-3.38,.17],[16.39,-2.57,-.23],[19.66,-2.44,.27],
  [23.04,-2.76,-.37],[17.89,-4.79,.21],[21.39,-4.72,-.098]];
function patioPoint([x,z,a],u,v){
  return [x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)];
}
export function bookstoreObstacles(b){
  // The GIS polygon follows the cantilever. The ground-level fronts are
  // behind the two edges. Preserve the original NCE loading and stair bays.
  const r=b[3][0];
  const wall=[...r.slice(0,10),xy(0,E),xy(front,E),xy(front,front),xy(N,front),xy(N,0),...r.slice(11,16),xy(44.06,1.84),xy(44.06,27.28),xy(50.04,27.28),...r.slice(19)];
  const outline=[[-1.05,-.28],[0,-.43],[1.05,-.28],[1.05,.28],[0,.43],[-1.05,.28]];
  const support=(u,v,w,l)=>[[u-w,v-l],[u+w,v-l],[u+w,v+l],[u-w,v+l]].map(q=>xy(...q))
  return [wall,support(52.36,-6,.485,6.51),...[.84,8.91,16.25,23.9].map(z=>support(51.85,z,.356,.385)),...patio.map(p=>outline.map(q=>xy(...patioPoint(p,...q))))];
}

export function bookstore(g,b){
  const ivory='#e5dfd0',alum='#c8cccc',zinc='#879193',charcoal='#323b3b',birch='#bf8c4e';
  const lime='#c7d62e',white='#f9f8ea',grey='#b7aea2',sky='#788c96',amber='#ffe5b2';
  const grade=(x,z)=>g.ground(...xy(x,z))-datum;
  const box=(x,y,z,w,h,d,col,k='metal')=>g.box(P(x,y,z),[w,h,d],col,k,yaw);
  const block=(x,X,y,Y,z,Z,col,k='concrete')=>box((x+X)/2,(y+Y)/2,(z+Z)/2,X-x,Y-y,Z-z,col,k);
  const link=(a,b,w,h,col,k='metal')=>g.beam(P(...a),P(...b),w,h,col,k);
  // Façade coordinates. D runs from the pavement into the shop on both
  // elevations. The shopfront shows matching sightlines around the corner.
  function frame(east){
    const point=(a,h,d)=>east?P(d,h,a):P(a,h,d);
    const beam=(a,h,d,w,t,dep,col,k='metal')=>g.box(point(a,h,d),east?[dep,t,w]:[w,t,dep],col,k,yaw);
    const panel=(a,A,h,H,d,col,k='metal')=>g.quad([point(a,h,d),point(A,h,d),point(A,H,d),point(a,H,d)],col,k);
    const sign=(str,a,h,d,w,t,fg,bg)=>g.sign(str,point(a,h,d),w,t,yaw+(east?.5:1)*Math.PI,fg,bg);
    const road=(x,d)=>east?grade(d,x):grade(x,d);
    return {point,beam,panel,sign,road};
  }
  const north=frame(false),east=frame(true);

  // New wing. Two glazed façades are clear at the bottom and carry
  // horizontal bands of ceramic frit at the mezzanine. No photographic maps.
  function upper(f,L,n){
    const {beam,panel}=f,w=L/n;
    for(let j=0;j<n;j++){
      const a=j*w,A=a+w;
      panel(a,A,3.49,6.96,0,'#8aafa9','poolglass');
      panel(a,A,3.525,3.859,.021,'#929f9d');
      panel(a,A,6.33,6.94,.027,'#b2bcb7');
      // Sparse grouped strokes stand in for the dense lines of lettering.
      // They sit behind the reflecting outer face, above the dark sill.
      for(let r=0;r<24;r++){
        const y=3.97+r*.096,skip=.29+.78*(1+Math.sin(j*71+r*113))*.5;
        panel(a+.046,a+skip,y,y+.017,.046,'#b7bdb8','matte');
        panel(a+skip+.098,A-.046,y,y+.017,.046,'#b7bdb8','matte');
      }
    }
    for(let j=0;j<=n;j++){
      const a=j*w;
      beam(a,5.212,-.026,.061,3.49,.116,charcoal);
      beam(a-.017,5.212,-.093,.034,3.49,.027,alum);
    }
    for(const y of [3.505,6.98]){
      beam(L*.5,y,-.02,L+.14,.101,.225,zinc);
      beam(L*.5,y-.044,-.126,L+.146,.054,.036,alum);
    }
    beam(L*.5,7.063,.02,L+.31,.09,.37,white);
    beam(L*.5,3.369,.02,L+.18,.127,.34,alum);
    beam(L*.5,3.293,.016,L+.17,.033,.331,charcoal);
    const start=f===east?3.5:0;
    for(let i=0;i<9;i++){
      const d=.346+i*.363;
      beam((start+L)*.5,3.304,d,L-start,.093,.354,i%2?'#ba9b79':'#c2a27f','wood');
    }
    for(let j=2;j<n;j+=3){
      beam(j*w,3.222,1.75,.142,.058,1.51,zinc);
      beam(j*w,3.186,1.75,.097,.027,1.47,amber,'light');
    }
  }
  upper(north,N,17);
  upper(east,E,12);
  // Glass meets the white masonry returns with a flush edge. The Mezzanine
  // and roof decks turn the corner; there is no column at pavement level.
  block(.032,N,3.372,3.668,.021,7.11,'#bdb4a8');
  block(.032,7.12,3.372,3.668,7.11,E,'#bdb4a8');
  block(.032,N,6.81,7.029,.021,7.11,'#ccc8bd');
  block(.032,7.12,6.81,7.029,7.11,E,'#ccc8bd');
  // Visible slice of the café. Open-backed chairs in the architect's
  // yellow-green, wall washers, a slatted wood ceiling and suspended strips.
  function mezzanine(f,L,first){
    const {beam,panel,point}=f;
    panel(first,L,3.65,6.83,6.92,'#b09d7c','light');
    for(let d=.19;d<6.83;d+=.274)
      beam((first+L)/2,6.795,d,L-first,.071,.26,'#a77847','wood');
    for(let a=first+1;a<L-.3;a+=2.27){
      beam(a,6.706,3.47,.12,.144,6.84,alum);
      for(const d of [1.92,5.17]){
        beam(a-.66,6.569,d,.105,.099,2.1,zinc);
        beam(a-.66,6.504,d,.101,.04,2.06,white,'light');
      }
    }
    for(let a=first+1.85;a<L-1.22;a+=3.13){
      beam(a,4.414,1.06,1.015,.091,.829,'#b1a08b','wood');
      beam(a,4.013,1.06,.069,.69,.069,charcoal);
      beam(a,3.702,1.06,.455,.061,.455,zinc);
      for(const side of [-1,1]){
        const x=a+side*.758,z=1.06+.19*Math.sin(a*9+side);
        const colour=side>0&&a<11?'#c3cfaa':lime;
        beam(x,4.119,z,.435,.081,.49,colour,'matte');
        const l=x+side*.183;
        g.quad([point(l,4.093,z-.25),point(l,4.093,z+.25),point(l+side*.11,4.56,z+.23),point(l+side*.11,4.56,z-.23)],colour,'matte');
        for(const offset of [-.18,.18])for(const dir of [-1,1])
          g.beam(point(x+offset,4.095,z+dir*.153),point(x+offset*1.16,3.67,z+dir*.207),.025,.025,alum);
      }
    }
  }
  mezzanine(north,N,.07);
  mezzanine(east,E,7.1);
  // Each entrance is fitted to the local slope instead of using a common
  // bottom plane. Concrete plinths cover the small changes in grade.
  function doors(f,a,A,d,leaves,title){
    const {beam,panel,road,sign}=f;
    const y=Math.max(road(a,d),road(A,d),road((a+A)/2,d))+.20;
    const top=Math.min(3.01,y+2.39),w=(A-a)/leaves;
    beam((a+A)*.5,y-.31,d-.07,A-a,.62,.29,grey,'concrete');
    for(let i=0;i<leaves;i++){
      const x=a+i*w;
      panel(x,x+w,y,top,d-.044,'#6f817e','poolglass');
      for(const t of [x+.047,x+w-.047])beam(t,(y+top)/2,d-.102,.082,top-y,.121,alum);
      for(const t of [y+.084,top-.078])beam(x+w*.5,t,d-.101,w-.144,.154,.119,alum);
      beam(x+w*.5,y+.91,d-.205,w*.77,.054,.078,zinc);
    }
    beam((a+A)*.5,top+.049,d-.08,A-a+.12,.107,.124,zinc);
    if(title)sign(title,(a+A)*.5,top+.206,d-.066,Math.min(A-a,2.38),.254,white,charcoal);
  }
  function shops(f,L,bays){
    const {beam,panel,road}=f,w=(L-front)/bays;
    for(let j=0;j<bays;j++){
      const a=front+j*w,A=a+w,y=Math.max(road(a,front),road(A,front))+.17;
      beam((a+A)*.5,y-.32,front+.05,w,.64,.18,grey,'concrete');
      panel(a,A,y,3.325,front,'#81a4a8','poolglass');
      for(const t of [y,3.235])beam(a+w*.5,t,front-.043,w,.084,.106,alum);
      beam(a,(3.28+y)*.5,front-.04,.071,3.28-y,.117,zinc);
    }
    beam(L,1.51,front-.039,.091,3.34,.116,zinc);
  }
  shops(north,N,14);
  shops(east,E,10);
  // A pale display floor just inside the display cases. Small tiles let it
  // follow the uneven terrain without exposing the outdoor surface.
  function shopFloor(x,X,z,Z){
    const nx=Math.ceil((X-x)/1.15),nz=Math.ceil((Z-z)/1.15);
    const corner=(i,j)=>{
      const u=x+(X-x)*i/nx,v=z+(Z-z)*j/nz;
      return P(u,grade(u,v)+.155,v);
    };
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
      g.quad([corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1)],'#bdb6a8','concrete');
  }
  shopFloor(front,N,front,6.89);
  shopFloor(front,6.9,6.89,E);
  doors(east,12.64,16.15,front-.03,4);
  doors(north,6.49,9.2,front-.03,3);
  doors(north,13.04,14.41,front-.03,1);
  // Shallow display cases, books and merchandise behind the storefront.
  const jackets=['#858163','#663727','#705151','#b88743','#3d576a','#e2d4ad','#545944','#e5ab44'];
  function cases(f,start,end){
    const {beam,panel}=f;
    const n=Math.ceil((end-start)/1.73),w=(end-start)/n;
    panel(start,end,-.15,3.44,6.863,'#b28552','light');
    for(let i=0;i<n;i++){
      const a=start+w*i;
      beam(a,1.57,6.62,.061,3.42,.43,birch,'wood');
      for(let j=0;j<5;j++){
        const y=.446+.52*j;
        beam(a+w*.5,y,6.62,w,.055,.428,birch,'wood');
        for(let k=0;k<6;k++){
          const m=i*131+j*17+k*23;
          const h=.17+.107*(1+Math.cos(m*81));
          beam(a+.146+k*(w-.15)/6,y+.03+h*.5,6.44,.172,h,.184,jackets[m%8],'matte');
        }
      }
      beam(a+w*.5,3.164,5.83,w*.87,.057,.091,amber,'light');
    }
  }
  cases(north,19.8,N);
  // University Boulevard coffee bar behind the existing glazing.
  const green='#064a38',espresso='#362a23';
  north.beam(10.72,2.987,3.24,6.15,.51,.16,green,'matte');
  north.sign('S T A R B U C K S',10.72,2.987,3.142,4.72,.46,white,green);

  north.panel(6.8,19.8,0,3.42,6.87,espresso,'wood');
  block(7.14,16.62,.08,1.104,5.41,6.12,green,'matte');
  block(7.05,16.71,1.104,1.19,5.33,6.18,'#b28b60','wood');
  for(let x=7.23;x<16.6;x+=.142)box(x,.618,5.396,.038,.877,.035,'#805839','wood');
  for(const [i,name] of ['ESPRESSO','TEA','COLD BREW','BAKERY'].entries()){
    const x=8.59+i*1.78;
    north.beam(x,2.33,6.69,1.71,1.07,.08,'#192622','matte');
    north.sign(name,x,2.67,6.635,1.26,.184,ivory,'#192622');
    for(let j=0;j<6;j++){
      north.beam(x-.205,2.47-.101*j,6.635,.71+.25*Math.cos(j*9+i),.022,.01,ivory,'matte');
      north.beam(x+.59,2.47-.101*j,6.635,.15,.022,.01,amber,'matte');
    }
  }
  for(const x of [8,11.8,15.7,19.3,22.9]){
    box(x,2.929,4.95,.021,.7,.021,charcoal);
    box(x,2.586,4.95,.281,.198,.281,espresso,'matte');
    box(x,2.469,4.95,.235,.045,.235,amber,'light');
  }
  for(const x of [8.72,12.97]){
    box(x,1.408,5.75,.97,.428,.48,charcoal);
    box(x,1.486,5.49,.91,.17,.062,zinc);
    for(let i=0;i<5;i++)box(x-.34+i*.172,1.69,5.68,.116,.135,.116,ivory,'matte');
  }
  for(const x of [10.52,14.45,17.75,21.34]){
    const z=x<16?5.55:4.43,y=x<16?1.19:1.262;
    box(x,y+.10,z,.134,.2,.134,white,'matte');
    box(x,y+.21,z,.155,.032,.155,charcoal);
    box(x,y+.1,z-.068,.075,.075,.012,green,'matte');
  }
  cases(east,6.87,E);
  for(const [a,h] of [[5.2,1.29],[8.2,1.52],[10.65,1.14]]){
    east.beam(a,h*.5,4.94,1.72,h,.66,ivory);
    east.beam(a,h+.028,4.94,1.78,.078,.73,birch,'wood');
    for(let i=0;i<6;i++)east.beam(a-.56+.224*i,h+.25,4.9,.182,.39,.25,jackets[(i*5+1)%8],'matte');
  }
  // Storefront displays. Printed graphics are original geometric motifs,
  // not image crops. The circular café marker uses a simple cup pictogram.
  for(const [a,bg,ink] of [[6.03,'#953c31','#e9a35a'],[9.94,'#b4c5c5','#173855']]){
    east.beam(a,1.394,4.127,1.214,2.36,.035,bg,'matte');
    for(const side of [-1,1]){
      east.beam(a+side*.42,2.952,4.129,.018,.769,.022,zinc);
      g.beam(P(4.093,1.865,a+.284*side),P(4.093,1.393,a+.493*side),.042,.242,ink,'matte');
    }
    east.panel(a-.327,a+.327,.932,1.926,4.075,ink,'matte');
    east.sign('UBC',a,1.647,4.052,.51,.234,white,ink);
    for(let i=0;i<3;i++)east.beam(a,.464+i*.079,4.069,.616+.1*i,.016,.016,ivory);
  }
  for(const [radius,col,d] of [[.432,'#f9f9ed',3.421],[.403,'#0a684d',3.404]]){
    const p=t=>P(12.376+Math.cos(t)*radius,1.762+Math.sin(t)*radius,d);
    for(let i=0;i<24;i++)
      g.tri([P(12.376,1.762,d),p(i*Math.PI/12),p((i+1)*Math.PI/12)],col,'matte');
  }
  north.panel(12.233,12.515,1.609,1.805,3.388,white);
  north.panel(12.51,12.581,1.67,1.77,3.387,white);
  north.panel(12.176,12.579,1.55,1.582,3.383,white);
  for(const x of [12.29,12.377,12.464])north.beam(x,1.93,3.378,.021,.134,.018,white);
  // Narrow counter, stool silhouettes, and the store-side rail below
  // the café glass. Keep the whole walking path under the overhang clear.
  block(15.08,25.4,1.169,1.262,4.18,4.78,'#976339','wood');
  for(let x=15.66;x<25;x+=1.35){
    const foot=grade(x,4)+.184;
    box(x,(foot+1.11)*.5,4,.057,1.11-foot,.053,zinc);
    box(x,1.114,4,.42,.068,.377,lime,'matte');
    box(x,foot,4,.36,.045,.275,charcoal);
  }
  for(let x=15.32;x<25.25;x+=1.97)box(x,.754,3.41,.039,.99,.043,alum);
  box(20.117,1.279,3.408,9.755,.049,.054,alum);
  // The adjoining white brick section, with the recessed convenience shop
  // on the north, a small address plate and raised lettering facing East Mall.
  block(0,7.15,-.92,7.04,E,27.27,ivory,'brick');
  block(N,39.53,3.28,7.05,0,6.79,ivory,'brick');
  block(N,26.42,-.81,3.28,0,6.79,ivory,'brick');
  block(33.49,39.53,-.66,3.28,0,6.79,ivory,'brick');
  block(26.42,33.49,-.81,3.28,5.82,6.79,grey);
  north.beam(29.68,3.27,-.32,8.25,.099,.69,alum);
  north.beam(29.68,3.202,-.297,7.59,.042,.094,amber,'light');
  for(let i=0;i<5;i++){
    const x=26.42+i*1.414;
    north.panel(x,x+1.414,.936,3.213,.132,'#8c938f','warmglass');
    north.beam(x,2.04,.094,.089,2.432,.131,alum);
  }
  block(26.42,26.79,-.31,.939,0,.265,grey);
  block(28.09,33.49,-.31,.939,0,.265,grey);
  doors(north,26.79,28.09,.057,1);
  east.sign('6200',26.15,3.28,-.024,.854,.258,white,charcoal);
  east.sign('ubc bookstore',19.93,2.263,-.034,2.956,.396,'#ffffff','transparent');
  for(const z of [18.19,21.3,24.49,27.14])east.beam(z,3.55,-.018,.018,6.87,.019,'#c6c3b9');
  // Existing store. Broad, recessed windows and precast bands, with the
  // taller laboratory block set back from both street frontages.
  const sand='#a99c8c',dark='#4a4943';
  block(7.07,44.05,-.92,6.71,6.855,27.28,grey);
  block(7.18,42.59,6.71,7.16,6.89,26.41,sand);
  block(28.31,46.93,7.16,14.02,6.92,26.41,sand);
  block(11.57,46.93,7.16,13.87,12.69,26.41,sand);
  block(2.765,50.04,-.59,13.87,27.28,52.85,sand);
  block(2.705,47.01,-.6,13.87,52.84,57.3,sand);
  block(47.02,52.5,.065,12.70,39.62,53.09,sand);
  block(39.57,43.94,-.42,11.8,.077,7.1,'#aca49c');
  block(39.66,44.12,11.8,11.93,.012,7.2,zinc,'metal');
  // Shallow pitched mechanical shed and weathered concrete escape shaft.
  block(8.9,44.56,13.83,16.41,34.32,52.86,'#908577');
  for(const x of [8.9,44.56])
    g.tri([P(x,16.41,34.32),P(x,16.41,52.86),P(x,17.84,52.86)],grey,'concrete');
  g.quad([P(8.74,16.4,34.18),P(44.72,16.4,34.18),P(44.72,17.88,52.96),P(8.74,17.88,52.96)],zinc,'metal');
  block(8.89,44.57,16.41,17.87,52.71,52.86,sand);
  block(2.37,10.33,-.26,18.52,36.19,43.21,'#827a70');
  block(2.24,10.46,18.52,18.66,36.06,43.32,zinc,'metal');
  block(.16,2.78,-.51,10.58,39.05,41.69,grey);
  block(1.81,2.78,-.88,10.6,36.29,43.23,grey);
  for(const k of [0,1]){
    const y=k?13.87:10.18;
    const z=k?27.27:26.39;
    block(k?2.616:11.56,46.99,y,y+.17,z,k?57.29:26.68,'#94877a');
  }
  // Frame the three visible sides without duplicating the near wall in
  // front of the transparent extension. Ribbons differ in reveal depth.
  function ribbon(a,b,n,y,z,rad,depth=0){
    const length=b-a,w=length/n;
    const point=(u,h,d)=>P(z+u*Math.cos(rad)-d*Math.sin(rad),h,u*Math.sin(rad)-d*Math.cos(rad)+depth);
    const pane=(u,U,h,H,d,col,k)=>g.quad([point(u,h,d),point(U,h,d),point(U,H,d),point(u,H,d)],col,k);
    pane(a,b,y-.052,y+1.624,.019,charcoal,'metal');
    for(let i=0;i<n;i++){
      const u=a+i*w;
      pane(u+.046,u+w-.045,y+.069,y+1.525,.042,sky,(i+Math.floor(y))%7===2?'warmglass':'darkglass');
      pane(u+.046,u+w-.045,y+1.02,y+1.086,.057,charcoal,'metal');
    }
    for(const h of [y-.09,y+1.74])g.beam(point(a,h,.106),point(b,h,.106),.363,.172,'#bdb1a1','concrete');
    g.beam(point(a,y+1.6,.128),point(b,y+1.6,.128),.295,.086,dark,'metal');
  }
  for(const y of [7.29,10.71]){
    ribbon(28.39,46.87,11,y,0,0,6.92);
    ribbon(11.65,28.28,10,y,0,0,12.69);
    ribbon(12.79,26.34,9,y,11.57,Math.PI/2);
    ribbon(6.99,12.62,4,y,28.31,Math.PI/2);
    ribbon(2.91,11.57,5,y,0,0,27.28);
  }
  for(const y of [3.82,7.29,10.71]){
    ribbon(27.37,36.09,6,y,2.765,Math.PI/2);
    ribbon(43.29,52.77,6,y,2.765,Math.PI/2);
    ribbon(52.94,57.14,3,y,2.705,Math.PI/2);
    ribbon(-46.88,-2.83,27,y,0,Math.PI,57.30);
  }
  ribbon(10.12,30.11,12,14.61,0,0,34.32);
  for(const z of [27.51,30.38,33.59,35.87,43.48,46.28,49.08,52.51])
    east.beam(z,2.41,2.737,.025,2.51,.045,dark);
  for(const [z,n] of [[16.9,5],[24.84,3],[33.61,5]]){
    const y=z>27?13.97:13.92;
    const x=z>27?6.3:15.17;
    for(let i=0;i<n;i++){
      const v=z+i*.57;
      box(x,y+1.65,v,.129,3.53,.15,i%2?alum:white);
      box(x,y+3.44,v,.18,.125,.19,alum);
    }
    box(x,y+1.28,z+(n-1)*.284,.27,.13,n*.587,charcoal);
  }
  // A recessed stair glass slit and the solid stair tower to the east of the passage.
  block(39.57,43.94,11.93,14.28,.077,7.1,'#aeaa9f')
  north.panel(39.87,41.29,.67,12.74,-.014,'#445760','glass')
  for(const t of [39.9,40.59,41.26])north.beam(t,6.687,-.068,.071,12.07,.11,charcoal)
  for(let i=0;i<6;i++)north.beam(40.58,1.44+i*2.05,-.082,1.48,.081,.12,charcoal)
  // The laboratories bridge the cut. Keep the corridor beneath entirely open.
  block(43.92,52.98,5.531,13.29,.79,27.31,'#aaa396')
  block(43.84,52.99,13.27,13.42,.71,27.3,zinc,'metal')
  block(43.82,53.08,5.12,6.49,-.28,1.82,'#807e74')
  block(43.92,52.86,5.038,5.178,.55,27.27,'#625e54')
  for(const z of [.84,8.91,16.25,23.90]){
    block(51.48,52.21,-.26,5.48,z-.384,z+.384,'#9a9689')
    block(44,52.39,4.94,5.48,z-.176,z+.176,'#79766b')
    box(48.16,4.973,z+2.71,1.56,.056,.179,amber,'light')
  }
  for(const y of [6.63,10.39]){
    north.beam(48.39,y+1.12,.73,8.87,2.11,.17,'#443f3c')
    for(let j=0;j<9;j++){
      const a=44+j*.979
      north.panel(a+.03,a+.962,y+.207,y+2.07,.592,'#55656b',j%5===4?'warmglass':'glass')
      north.beam(a,y+1.14,.566,.061,2.01,.115,charcoal)
    }
    north.beam(48.39,y+1.63,.553,8.85,.065,.123,charcoal)
    north.beam(48.39,y+.075,.457,8.89,.162,.592,'#989081')
  }
  north.sign('Biological Sciences',51.22,6.031,-.303,2.34,.295,white,'#0f2f60')
  north.sign('West Wing   →',51.22,5.742,-.304,2.34,.291,white,'#0f2f60')
  // Staggered white shop lettering is on the dark U Boulevard window.
  block(28.08,31.43,.412,3.212,-.033,.061,'#242429','metal')
  // Dark lettering panel, then the display case and narrow right-hand light.
  for(const a of [26.77,28.07,31.43,32.91,33.425])north.beam(a,1.882,-.006,.083,2.844,.173,alum)
  north.panel(31.46,32.87,.67,3.212,.057,'#303e48','darkglass')
  for(const [u,v,w,h,col] of [[31.94,1.295,.692,1.08,'#258897'],[32.44,1.62,.46,.451,'#a8d7bb'],[32.49,2.37,.507,.73,'#f4ebde'],[32.53,1.04,.478,.395,'#d0b761']]){
    north.beam(u,v,.036,w,h,.032,col,'matte')
    for(let k=0;k<3;k++)north.beam(u,v+.109-k*.082,.012,w*.694,.025,.026,'#e3e5d7')
  }
  for(const [i,word,w] of [[0,'THE',1.24],[1,'CORNER',2.33],[2,'STORE',1.91]])
    north.sign(word,28.831+i*.779,2.812-i*.649,-.073,w*1.019,.655,white,'transparent')
  for(const x of [34.65,35.72]){
    const y=grade(x,-.57)
    box(x,y+.48,-.57,.5,.966,.435,lime,'matte')
    box(x,y+.904,-.802,.362,.106,.037,charcoal)
  }
  east.sign('UBC',10.58,1.364,3.352,2.213,.962,white,'transparent')
  east.sign('bookstore',6.87,1.364,3.351,5.269,.962,white,'transparent')
  // Two outdoor parasols and a handrail follow the café seating.
  for(const [x,z] of [[16.39,-2.57],[23.04,-2.76]]){
    const y=grade(x,z)
    box(x,y+1.23,z,.054,2.45,.054,charcoal)
    const q=i=>P(x+1.575*Math.cos(i*Math.PI/5),y+2.215,z+1.575*Math.sin(i*Math.PI/5))
    for(let j=0;j<10;j++){
      g.tri([q(j),q(j+1),P(x,y+2.667,z)],j%2?'#076545':'#145639','matte')
      g.beam(q(j),q(j+1),.035,.095,'#114933','matte')
    }
  }
  for(const x of [25.49,36.41]){
    const at=(z,h)=>[x,grade(x,z)+h,z]
    for(let z of [-6.27,-3.41,-.55])link(at(z,.01),at(z,.926),.05,.05,zinc)
    link(at(-6.27,.923),at(-.55,.923),.058,.058,zinc)
  }

  // Folded-steel terrace furniture. Keep the tabletops level and sample
  // each foot independently so the crossed frames rest on the sloped walk.
  for(const [j,p] of patio.entries()){
    const yellow=j%3===1?'#abb943':'#c3cf48';
    const loc=(u,v)=>patioPoint(p,u,v);
    const pos=(u,v,h)=>{const [x,z]=loc(u,v);return P(x,h,z);};
    const base=(u,v)=>grade(...loc(u,v));
    const rail=(a,b,w,t,col=yellow)=>g.beam(pos(...a),pos(...b),w,t,col,'metal');
    const h=base(0,0)+.837;
    const rim=(k,y)=>pos(.407*Math.cos(k*Math.PI/10),.407*Math.sin(k*Math.PI/10),y);
    for(let i=0;i<20;i++){
      g.tri([pos(0,0,h),rim(i,h),rim(i+1,h)],yellow,'metal');
      g.quad([rim(i,h),rim(i+1,h),rim(i+1,h-.032),rim(i,h-.032)],'#dbbb0b','metal');
    }
    const feet=(x,a,v,y)=>{
      const lo=base(x+a,v)-.05;
      rail([x+a,v,lo],[x-a,v,y],.023,.027);
      rail([x+a,v,lo],[x+a,v,lo+.116],.029,.032,charcoal);
    };
    for(const v of [-.174,.174]){
      for(const a of [-.21,.21])feet(0,a,v,h-.011);
      rail([-.25,v,h-.027],[.25,v,h-.027],.023,.023);
    }
    for(const side of [-1,1]){
      const x=.754*side,y=base(x,0)+.521;
      for(const v of [-.188,.188]){
        for(const a of [-.16,.16])feet(x,a,v,y);
        rail([x+.164*side,v,y-.03],[x+.25*side,v,y+.442],.024,.028);
        rail([x-.2,v,y-.019],[x+.2,v,y-.019],.027,.028);
      }
      for(let i=0;i<5;i++){
        const u=x-.171+i*.086;
        rail([u,-.228,y],[u,.228,y],.073,.018);
      }
      for(let i=0;i<3;i++){
        const u=x+side*(.20+.016*i),Y=y+.21+.09*i;
        rail([u,-.226,Y],[u,.226,Y],.022,.074);
      }
    }
  }
}
