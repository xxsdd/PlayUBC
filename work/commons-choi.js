// 1855 West Mall. Survey VBL10338, +x along the frontage toward NW,
// +z out to West Mall. Details and dimensions estimated from UBC IAR's
// courtyard panorama, SPPGA's 2023 conservation story, UBC Global's
// July 2025 IAR profile, TCLF and The Ubyssey. Original geometry only.
const yaw=Math.atan2(38.7,-20.5),c=Math.cos(yaw),s=Math.sin(yaw);
const site=(x,z)=>[-704.5+c*x+s*z,49.7-s*x+c*z];
const entrance=34.45;
export const choiDoor={pos:site(entrance,10.8),center:site(entrance,3.7)};
export const choiGarden={name:'C.K. Choi Stone Garden',pos:site(-9,7.9),center:site(-9,-3)};
const virtues=[
  // letter, gloss, position, width, height, depth, angle and silhouette
  ['信','Trustworthiness',-9.15,-3.76,1.58,2.30,1.10,.02,[[-.39,0],[-.5,.56],[-.39,.82],[.03,1],[.49,.82],[.4,.06],[.12,-.06]]],
  ['仁','Benevolence',-6.48,-3.9,1.08,2.14,.85,-.23,[[-.28,0],[-.51,.42],[-.44,.8],[-.21,.97],[.16,1],[.39,.9],[.52,.56],[.36,.11],[.02,-.05]]],
  ['義','Righteousness',-3.95,1.12,2.04,1.64,1.10,-.6,[[-.19,0],[-.48,.28],[-.54,.67],[-.19,.89],[.29,1],[.48,.8],[.43,.16],[.21,-.03]]],
  ['禮','Propriety',-12.23,1.37,1.93,1.21,1.14,.55,[[-.5,0],[-.54,.52],[-.19,.67],[.14,1],[.35,.92],[.5,.55],[.41,.03]]],
  ['智','Wisdom',-8.36,2.52,1.84,1.32,1.19,-.09,[[-.45,0],[-.5,.44],[-.28,.91],[-.1,1],[.29,.95],[.52,.48],[.45,.08],[.12,-.07]]]
];
const bell=[-13.25,-4.17];
export const bellSite={pos:site(...bell),angle:yaw+.04};
const guards=[entrance-2.37,entrance+2.37];
export function choiObstacles(){
  const rings=[];
  function box(x,z,w,d){rings.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>site(x+a*w/2,z+b*d/2)));}
  for(const [,,x,z,w,,d,a] of virtues)rings.push(Array.from({length:12},(_,i)=>{
    const u=(w*.53+.19)*Math.cos(i*Math.PI/6),v=(d*.54+.19)*Math.sin(i*Math.PI/6);
    return site(x+u*Math.cos(a)+v*Math.sin(a),z+v*Math.cos(a)-u*Math.sin(a));
  }));
  box(...bell,3.26,1.06);
  for(const x of guards)box(x,4.23,1.01,1.08);
  box(30.27,4.01,1.99,.55);
  box(entrance,3.96,3.78,.62);
  return rings;
}
const zinc='#d6d9d8',trim='#ecede5',brick='#8e594f',dark='#354043',granite='#898776',light='#fff3ca';
function frame(g,x0,z0,y0,a=0){
  const C=Math.cos(a),S=Math.sin(a);
  const to=(x,z)=>site(x0+x*C+z*S,z0+z*C-x*S);
  const pt=([x,y,z])=>{const [u,v]=to(x,z);return [u,y0+y,v]};
  const ground=(x,z)=>g.ground(...to(x,z))-y0;
  const box=(x,y,z,w,h,d,col,kind='metal',rot=0)=>g.box(pt([x,y,z]),[w,h,d],col,kind,yaw+a+rot);
  const beam=(p,q,w,d,col,kind='stone')=>g.beam(pt(p),pt(q),w,d,col,kind);
  const poly=(ps,col,kind='stone')=>g[ps.length===4?'quad':'tri'](ps.map(pt),col,kind);
  const sign=(str,x,y,z,w,h,fg,bg)=>g.sign(str,pt([x,y,z]),w,h,yaw+a,fg,bg);
  function revolve(x,y,z,profile,n,col,kind='stone',squash=1){
    const p=([r,h],j)=>[x+r*Math.cos(2*Math.PI*j/n),y+h,z+r*squash*Math.sin(2*Math.PI*j/n)];
    for(let k=1;k<profile.length;k++)for(let j=0;j<n;j++){
      const u=profile[k-1],v=profile[k];poly([p(u,j),p(v,j),p(v,j+1),p(u,j+1)],col,kind);
    }
  }
  function oval(x,y,z,w,h,d,col,n=10,kind='stone'){
    const rows=kind==='turf'?3:6;
    const profile=Array.from({length:rows+1},(_,i)=>[Math.sin(i*Math.PI/rows)*w,-h*Math.cos(i*Math.PI/rows)]);
    revolve(x,y,z,profile,n,col,kind,d/w);
  }
  return {ground,box,beam,poly,sign,revolve,oval};
}

// Strokes on a 100-unit square. Faceted gold inlays and a recessed dark
// outline keep the lettering independent of available system fonts.
const script={
  仁:'32,7 24,23 13,39 3,50/21,33 21,92/43,26 88,22/34,79 96,75',
  信:'29,6 19,26 4,47/19,32 19,94/55,4 65,14/31,25 96,20/42,39 85,35/42,53 85,49/41,64 43,94/42,65 87,61 84,92/44,88 84,86',
  義:'29,4 38,14/73,3 63,15/17,21 83,17/49,20 49,42/24,32 77,29/8,45 92,41/42,48 29,53 12,56/29,54 29,90 19,84/9,66 89,59/5,82 48,69/54,45 58,62 68,78 79,87 91,92 93,77/80,66 67,79 45,92/71,46 81,53',
  智:'20,3 13,16 6,23/15,14 47,11/29,14 26,32 20,43 6,54/4,31 50,27/27,32 47,47/56,12 58,47/56,13 91,10 88,46/58,42 88,40/24,55 26,95/25,56 80,52 78,94/26,72 78,69/27,90 77,87',
  禮:'12,5 22,17/3,30 31,25 20,44 3,61/20,46 19,94/21,47 34,58/38,15 40,43/39,16 89,12 88,41/55,5 55,40/72,4 72,39/41,29 88,25/40,41 88,38/33,51 96,47/43,58 44,75/43,59 85,56 84,73/45,73 84,71/50,77 56,86/78,75 70,88/31,93 97,89'
};
function carve(f,ch,y,z,scale){
  const weight=ch==='仁'?7.9:ch==='信'?6.4:4.9;
  for(const line of script[ch].split('/')){
    const pts=line.split(' ').map(pair=>pair.split(',').map(Number));
    for(let i=1;i<pts.length;i++){
      const [x0,y0]=pts[i-1],[x1,y1]=pts[i],len=Math.hypot(x1-x0,y1-y0),dx=(y1-y0)/len,dy=(x0-x1)/len;
      for(const [add,depth,col] of [[2.3,.003,'#52381d'],[0,.006,'#ffca33']]){
        const p=(u,v,k,side)=>[(u-50+side*dx*k)*scale,y+(50-v-side*dy*k)*scale,z+depth];
        const a=weight*.53+add*.5,b=(i===pts.length-1?.31:.54)*weight+add*.5;
        f.poly([p(x0,y0,a,-1),p(x1,y1,b,-1),p(x1,y1,b,1),p(x0,y0,a,1)],col,'matte');
      }
    }
  }
}
function stones(g){
  for(const [ch,word,x,z,w,h,d,a,shape] of virtues){
    const f=frame(g,x,z,g.ground(...site(x,z))+.125,a);
    const palette=['#858175','#817b6c','#969081','#777569','#827f77','#8b897d'];
    const front=d*.49,cy=h*.55;
    function loop(scale,v,noise){
      return shape.map(([u,t],i)=>[u*w*scale,cy+(t*h-cy)*scale,d*(v+noise*Math.sin(14*i+w))]);
    }
    const contour=[loop(.76,.49,0),loop(.93,.393,.061),loop(1,.14,.095),loop(.96,-.23,.12),loop(.73,-.47,.02)];
    // Split every edge once, keeping the lettering plane exactly flat.
    for(let k=0;k<contour.length;k++){
      contour[k]=contour[k].flatMap((p,i,ring)=>{
        const q=ring[(i+1)%ring.length];
        const mid=p.map((v,j)=>(v+q[j])*.5+(k===0&&j===2?0:Math.sin(i*6.68+j*1.74+k*4.47+h)*.036));
        return [p,mid];
      });
    }
    for(let i=0;i<contour[0].length;i++){
      const j=(i+1)%contour[0].length;
      f.poly([[0,cy,front],contour[0][j],contour[0][i]],ch==='仁'?'#676b67':'#888374');
      f.poly([[0,cy,-d*.47],contour[4][i],contour[4][j]],palette[i%6]);
      for(let k=0;k<4;k++){
        const u=contour[k],v=contour[k+1];
        f.poly([u[i],u[j],v[j]],palette[(i+2*k)%6]);f.poly([v[j],v[i],u[i]],palette[(2*i+k+3)%6]);
      }
    }
    carve(f,ch,h*.644,front,Math.min(.006,h*.00385,w*.0049));
    f.box(.038,h*.34,front+.013,.52,.215,.023,'#b9b7a6','steel');
    f.sign(word,.038,h*.34,front+.026,.496,.185,'#363b37','#d8d7c6');
  }
}

function monument(g){
  const f=frame(g,...bell,g.ground(...site(...bell))+.15,.04);
  const {box,beam,revolve,oval}=f;
  for(const x of [-1.12,1.12]){
    box(x,.17,0,.81,.65,.81,'#7f807e','stone');
    box(x,1.96,0,.64,2.99,.64,'#b6b4a8','concrete');
    for(const h of [.5,2.95,3.09,3.34])box(x,h,0,.712,.106,.712,'#c9c6b8','stone');
    for(const i of [-1,1])box(x+i*.255,1.69,.321,.041,2.18,.045,'#a9a89d','stone');
    box(x,2.06,.334,.438,.57,.022,zinc,'steel');
    for(let j=0;j<7;j++)box(x,2.23-j*.052,.35,j===0?.19:.31,.012,.007,'#747871','matte');
  }
  const patina='#425d59',red='#873e32';
  box(0,2.71,0,3.77,.22,.26,red);box(0,2.85,0,3.89,.056,.36,'#6f3029');
  box(0,2.68,0,.132,.68,.24,red);
  for(const d of [-1,1])beam([d*1.66,2.61,0],[d*1.98,2.85,0],.056,.245,red,'metal');
  oval(0,3.03,0,.09,.092,.09,'#ac8c5f');
  revolve(0,0,0,[[.46,.91],[.452,1.04],[.427,1.8],[.38,2.02],[.28,2.17],[.12,2.24],[.08,2.39]],32,patina,'metal');
  for(const y of [.96,1.02,1.59,1.64,1.98]){
    const r=y<1.1?.464:y<1.9?.443:.405;
    revolve(0,0,0,[[r,y],[r,y+.027]],32,'#6e8071','metal');
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    for(const h of [1.82])oval(.427*Math.sin(a),h,.427*Math.cos(a),.035,.044,.035,'#748979',6,'metal');
  }
}
// Stone guardians, one with a cub and one with a brocade ball.
function lion(g,x,hand){
  const z=4.23,f=frame(g,x,z,g.ground(...site(x,z))+.12,-hand*.18);
  const {box,beam,oval}=f,shade='#686858',pale='#aca990',deep='#393c34';
  const ball=(u,v,w,r,h,d,col=granite,n=9)=>oval(u,v,w,r,h,d,col,n);
  box(0,.084,0,.793,.288,.78,shade,'stone');
  box(0,.295,0,.715,.183,.709,granite,'stone');
  box(0,.41,0,.79,.079,.78,pale,'stone');
  ball(0,.776,-.055,.305,.42,.277);
  ball(0,1.017,.034,.333,.313,.255,pale);
  for(const side of [-1,1]){
    const X=side*.224;
    ball(X,.67,-.097,.154,.217,.224);
    beam([X,1.012,.079],[X,.622,.235],.144,.159,granite);
    ball(X,.62+(side===hand?.094:0),.23,.119,.079,.118,pale);
    for(let i=-1;i<=1;i++)ball(X+.062*i,.594+(side===hand?.096:0),.315,.036,.05,.056);
    ball(.283*side,1.48,-.024,.104,.113,.077);
    ball(.283*side,1.47,.036,.069,.075,.032,shade);
  }
  ball(0,1.316,.077,.349,.321,.284);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,u=.315*Math.sin(a),v=1.306+.293*Math.cos(a);
    ball(u,v,.105,.079,.084,.083,shade,7);
    ball(u,v,.148,.073,.076,.062,pale,7);
    ball(u,v,.199,.04,.041,.019,granite,7);
  }
  ball(0,1.24,.314,.227,.099,.135,deep);
  ball(0,1.18,.311,.226,.071,.132);
  for(const side of [-1,1]){
    const X=side*.132;
    ball(X,1.414,.308,.094,.083,.064,shade);
    ball(X,1.416,.344,.062,.058,.05,pale);
    ball(X,1.416,.389,.032,.035,.019,deep);
    beam([.04*side,1.46,.365],[.241*side,1.531,.276],.062,.055,shade);
    ball(X*.78,1.322,.366,.131,.079,.108,pale);
    ball(X*.87,1.266,.448,.023,.043,.016,'#e1d6b4');
    for(let j=0;j<3;j++)ball(X*1.83,1.21-.092*j,.245,.077,.076,.064,j%2?pale:granite);
  }
  ball(0,1.37,.424,.078,.054,.052,shade);
  for(const u of [-.031,.031])ball(u,1.36,.47,.016,.015,.012,deep);
  ball(hand*.167,.565,.207,.137,.134,.139,shade);
  if(hand<0){
    ball(-.142,.59,.303,.103,.091,.067,pale);
    for(const i of [-1,1]){ball(-.142+i*.068,.674,.31,.038,.04,.033);ball(-.142+i*.039,.61,.366,.013,.016,.01,deep);}
  }else for(let j=0;j<8;j++)ball(.167+.09*Math.cos(j*.7854),.563+.09*Math.sin(j*.7854),.306,.022,.022,.021,pale,6);
}

function portal(g){
  const f=frame(g,entrance,3.7,82.35),{box,beam,sign}=f;
  box(0,1.81,.081,3.96,3.78,.15,dark);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.912;
    box(x,1.34,.173,.855,2.43,.042,'#7f9693','warmglass');
    box(x,2.996,.173,.855,.721,.042,'#546568','glass');
    box(x,.22,.216,.855,.158,.045,zinc);
    box(x,1.121,.216,.869,.062,.043,zinc);
    if(i===1||i===2)box(x*.17,1.24,.28,.048,.604,.073,'#c9b688');
  }
  for(let i=-2;i<=2;i++)box(i*.912,1.752,.226,.056,3.37,.06,zinc);
  for(const h of [2.59,3.4])box(0,h,.227,3.71,.067,.08,zinc);
  sign('1855 West Mall',0,3.005,.291,1.57,.239,trim,dark);
  for(let i=0;i<2;i++){
    box(0,5.558+i*3.77,.233,4.03,3.23,.48,'#cbc8b8','concrete');
    for(let j=0;j<3;j++)box((j-1)*1.199,5.63+i*3.77,.489,1.144,2.59,.052,'#769198',i===0?'glass':'warmglass');
    box(0,6.36+i*3.77,.532,3.65,.062,.065,trim);
  }
  for(const x of [-2,2])box(x,7.728,.22,.29,8.031,.68,'#bab9b0','concrete');
  for(const y of [3.643,7.421,11.43])box(0,y,.223,4.29,.54,.74,'#c5c2b5','concrete');
  box(0,3.525,.68,4.35,.14,1.58,zinc);
  for(let i=-1;i<=1;i++)box(i*1.17,3.444,.935,.56,.026,.135,light,'light');
  for(const d of [-1,1]){
    for(const q of [-1,1]){
      const A=[0,12.684,-.77],B=[2.13*d,11.747,-.77+q*1.62],D=[-2.13*d,11.747,-.77+q*1.62];
      if(d===1)f.poly([A,B,D],'#b7c8cd','skyglass');
      if(q===1)f.poly([A,B,[2.13*d,11.747,-2.39]],'#b7c8cd','skyglass');
      beam(A,B,.085,.09,zinc,'metal');
    }
  }
  const X=30.27-entrance,navy='#123862';
  for(const side of [-1,1]){
    const x=X+side*.877;
    box(x,.753,.322,.074,1.55,.092,zinc);box(x,.12,.322,.255,.065,.259,zinc);
  }
  box(X,1.004,.319,1.698,1.01,.072,navy);
  for(const [text,y,w,h] of [['C.K. Choi Building',1.345,1.56,.239],['for the Institute of Asian Research',1.067,1.57,.157],['1855 West Mall',.683,1.18,.173]])
    sign(text,X,y,.36,w,h,'#f3f5ed',navy);
  box(X,.846,.363,1.687,.018,.023,'#81939d');
  guards.forEach((x,i)=>lion(g,x,2*i-1));
}

// Extruded, asymmetrical sheet-metal light wells. The long side rises to
// campus north. The piers and the clerestory both follow the soffit curve.
function scoop(f){
 const {box,beam,poly}=f,lo=-3.93,hi=3.98,z0=-8.88,z1=1.27,cap='#eef0ec'
 const y=(x,z)=>12.71+.073*(x+1.42)**2+.0026*(x+1.42)**3+.132*(z-.48)
 const p=(x,z,v=0)=>[x,y(x,z)+v,z],plane=(x,a,b,z,c,low=10.72)=>{
  const t=x=>p(x,z,-.215)
  poly([[a,low,z],[b,low,z],t(b),t(a)],c,x)
 }
 const cols=[lo,-3.045,-2.085,2.085,3.045,hi]
 for(let j=0;j<5;j++){
  const n=[4,5,16,5,4][j]
  for(let i=0;i<n;i++){
   const x=cols[j]+(cols[j+1]-cols[j])*i/n,X=cols[j]+(cols[j+1]-cols[j])*(i+1)/n
   poly([p(x,z0),p(x,z1),p(X,z1),p(X,z0)],'#b8bec0','metal')
   poly([p(x,z1,-.216),p(x,z0,-.216),p(X,z0,-.216),p(X,z1,-.216)],'#9c9f9b','metal')
   for(const z of [z1,z0])poly([p(x,z),p(x,z,-.218),p(X,z,-.218),p(X,z)],cap,'metal')
   beam(p(x,z0,.022),p(x,z1,.022),.038,.045,'#959da1','metal')
   beam(p(x,z1,.017),p(X,z1,.017),.054,.055,cap,'metal')
   if(j>0&&j<4){
    plane(j===2?'glass':'brick',x,X,j===2?.395:.514,j===2?'#7f9ba4':brick)
    plane('metal',x,X,z0+.22,'#879193',10.67)
   }
  }
 }
 for(const x of [lo,hi])beam(p(x,z0,-.11),p(x,z1,-.11),.112,.22,cap,'metal')
 for(let s of [-1,1]){
  const x=2.565*s
  box(x,5.17,-.31,.959,11.85,1.648,brick,'brick')
  // Close the stepped returns of the brick mullion at the sloping edge.
  for(const X of [s*3.045,s*2.085])poly([[X,10.78,-1.15],[X,10.78,.514],p(X,.514,-.212),p(X,-1.15,-.212)],brick,'brick')
  poly([[3.045*s,10.72,-1.15],[2.085*s,10.72,-1.15],p(2.085*s,-1.15,-.22),p(3.045*s,-1.15,-.22)],brick,'brick')
  // Side glazing and high-level louvres to the north.
  const X=s*2.711
  poly([[X,10.88,-8.66],[X,10.88,-1.15],p(X,-1.15,-.218),p(X,-8.66,-.218)],s>0?'#5a7883':'#969d9c',s>0?'darkglass':'metal')
  for(let i=0;i<=6;i++){
   const z=-8.64+7.49*i/6
   beam([X,10.96,z],p(X,z,-.214),.11,.109,edgeRoof,'metal')
  }
  if(s>0)for(let i=0;i<6;i++)beam(p(X+.06,-8.6,-.37-i*.13),p(X+.06,-1.18,-.37-i*.13),.138,.07,trim,'metal')
 }
 box(0,10.73,.397,4.21,.28,.162,'#c6c7bb')
 for(const y0 of [10.87,11.46])box(0,y0,.452,4.25,.098,.12,trim)
 for(let x of [-2.055,-.69,.69,2.055])beam([x,10.82,.454],p(x,.454,-.214),.078,.105,trim,'metal')
 for(let i=0;i<18;i++){
  const x=-2.1+4.2*i/18
  beam(p(x,.433,-.26),p(x+4.2/18,.433,-.26),.092,.111,trim,'metal')
 }
}
const edgeRoof='#bec5c4'
function balcony(f,l,r){
 const w=r-l,mid=(l+r)/2
 if(w<1.9)return
 const h=3.5+f.ground(mid,0)*.625
 f.box(mid,h,.455,w,.255,1.05,'#c5c3b6','concrete')
 f.box(mid,h+.14,.968,w,.086,.093,trim)
 f.box(mid,h+1.191,.968,w,.071,.071,trim)
 for(let x of [l+.038,r-.038])f.box(x,h+1.19,.494,.065,.067,.972,trim)
 const n=Math.ceil(w/.278)
 for(let i=0;i<=n;i++)f.box(l+.035+(w-.07)*i/n,h+.648,.967,i%5?.036:.061,1.09,.051,trim)
}
function windows(f,x,w,tall,seed){
  const {box,ground}=f;
  const bottom=ground(x,0)+.67,top=10.58,floor=(top-bottom)/3;
  const n=w>3?3:2,z=tall?.35:.059;
  const bar='#d6d7cd';
  if(tall)box(x,5.322,.154,w+.08,11.34,.285,brick,'brick');
  for(let j=0;j<3;j++){
    const y=bottom+j*floor,h=floor-(j===2?.14:.76);
    box(x,y+h/2,z-.018,w+.16,h+.188,.121,dark);
    for(let k=0;k<n;k++){
      const u=x-w/2+w/n*(k+.5);
      box(u,y+h/2,z+.053,w/n-.034,h,.052,'#739199',(seed+2*j+3*k)%7<2?'warmglass':'glass');
    }
    for(let k=0;k<=n;k++)box(x-w/2+k*w/n,y+h/2,z+.105,.061,h+.09,.085,bar);
    for(const v of [y,y+h,y+h-.62])box(x,v,z+.106,w+.086,.07,.086,bar);
    box(x,y-.078,z+.095,w+.22,.088,.241,'#bdbbaa','concrete');
    if(j<2){
      box(x,y+h+.377,z+.017,w+.045,.661,.123,'#bebeb2','concrete');
      for(let k=1;k<n;k++)box(x-w/2+k*w/n,y+h+.381,z+.082,.027,.655,.022,'#87897e');
    }
  }
}
function exterior(g,b){
  const base=82.35;
  const ring=b[3][0].map(([x,z])=>[c*(x+704.5)-s*(z-49.7),s*(x+704.5)+c*(z-49.7)]);
  const h=11.24,f=frame(g,0,0,base);
  // Close the measured concave outline with strips across its changes in depth.
  const breaks=ring.map(p=>p[0]).sort((a,b)=>a-b);
  for(let i=1;i<breaks.length;i++){
    const l=breaks[i-1],r=breaks[i],mid=(l+r)*.5,spans=[];
    for(let j=0;j<ring.length;j++){
      const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length];
      if((x>mid)===(u>mid))continue;
      const zAt=t=>z+(t-x)*(v-z)/(u-x);
      spans.push([zAt(l),zAt(r)]);
    }
    spans.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);
    for(let k=1;k<spans.length;k+=2){
      const [a,b]=spans[k-1],[d,e]=spans[k];
      f.poly([[l,h,a],[l,h,d],[r,h,e],[r,h,b]],'#737771','metal');
    }
  }
  for(let j=0;j<ring.length;j++){
    const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length],length=Math.hypot(u-x,v-z);
    const angle=Math.atan2(z-v,u-x);
    const wall=frame(g,x,z,base,angle);
    const low=Math.min(wall.ground(0,0),wall.ground(length,0))-.31;
    const concrete=j===15||j===16||j===17||j===1||j===8;
    wall.box(length/2,(h+low)/2,-.117,length+.013,h-low,.234,concrete?'#b6b2a6':brick,concrete?'concrete':'brick');
    wall.box(length/2,h,.006,length+.12,.166,.184,zinc);
    if(j===18||j===24){
      const start=j===18?0:41.12;
      const peaks=j===18?[4.58,14.06]:[47.46,61,74.54];
      let last=0;
      for(const centre of peaks){
        const X=centre-start,offset=X-3.02;
        if(offset-last>2.76){
          const gap=offset-last,n=gap>6.27?2:1
          for(let i=0;i<n;i++)windows(wall,last+gap*(i+.5)/n,Math.min(gap/n-1.01,3.14),false,j+i)
          balcony(wall,last+.06,offset-.06)
        }
        const xx=x+X*Math.cos(angle),zz=z-X*Math.sin(angle);
        scoop(frame(g,xx,zz,base,angle));windows(wall,X,4.17,true,Math.round(X));
        last=X+3.02;
      }
      if(length-last>2.7){
        const end=length-last
        windows(wall,(last+length)*.5,Math.min(3.43,end-1.18),false,5);balcony(wall,last+.067,length-.15)
      }
    }else if(j===22){
      windows(wall,3.35,4.59,false,5);windows(wall,16.74,2.43,false,1);
    }else if(!concrete&&length>6){
      const n=Math.max(1,Math.round(length/5.8));
      for(let k=0;k<n;k++)windows(wall,(k+.5)*length/n,Math.min(3.71,length/n-1.6),false,k+j);
    }
  }
}
function gardenGround(g){
  const f=frame(g,0,0,0),{poly,ground,oval}=f;
  const on=(x,z)=>[x,ground(x,z)+.149,z];
  // Keep the plaza close to the terrain triangles. The existing surveyed
  // street trees and West Mall footpath remain in the original world.
  for(let i=0;i<14;i++)for(let j=0;j<11;j++){
    const x=-15.47+i*.96,z=-5.65+j*.9;
    poly([on(x,z),on(x,z+.9),on(x+.96,z+.9),on(x+.96,z)],(i+j*3)%4?'#b4afa3':'#aba69c','pavers');
  }
  for(let i=0;i<21;i++){
    const x=23+i,z=3.67;
    poly([on(x,z),on(x,6.68),on(x+1,6.68),on(x+1,z)],'#bab8b1','concrete');
  }
  let seed=1855;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function plant(x,z){
    const y=ground(x,z),h=.32+.25*rand();
    for(let i=0;i<3;i++){
      const u=x+rand()*.7-.35,v=z+rand()*.52-.26;
      oval(u,y+h*.51,v,.4+rand()*.18,h*(.68+rand()*.5),.42,['#415929','#697d38','#546935'][i],5,'turf');
    }
  }
  for(let x=.4;x<86;x+=.74){
    if(x<18.3||x>41.55)plant(x,x<18.3?1.18+x*.082:2.34);
    if(x<29||x>41)plant(x,7.77);
  }
  for(let x=-16;x< -2;x+=.73)plant(x,-6.23);
  for(let z=-5;z<4;z+=.72)plant(-16.05,z);
}
export function choi(g,b){
  exterior(g,b);gardenGround(g);monument(g);stones(g);portal(g);
}
