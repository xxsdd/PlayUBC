import {plants,markPlant} from './plants29.js'
import {eastMallDetail} from './east-fronts.js'
// East Mall, Biological Sciences Road to the Pulp and Paper Centre.
// The grid follows the campus survey, positive x toward Health Sciences Mall.
// Door heads, cladding pitches and rear elevations are photo-based estimates.
const milk='#ecece5',silver='#bfc7c8',zinc='#939fa4',slate='#586166',iron='#30383d',night='#202831',ink='#17202b'
const concrete='#bcb9aa',post='#a39f93',pale='#d2cec0',glass='#4e6e74',deep='#314851',jade='#386860'
const ivy='#42612e',blue='#195d99',ochre='#f3bf3b',wine='#792d2b',warm='#ffe3aa',navy='#12315a'
export function engineeringDistrict({frame,line,site,level,xy,shrub,paving,orchard,hoops,wmShell,car,wmMarker,wmSeat,grasses}){
 const F=(g,x,z,d,y)=>frame(g,line([x,z],[x+(d==='N'?-1:d==='S'?1:0),z+(d==='E'?-1:d==='W'?1:0)]),y)
 const E=(g,x,z,y)=>F(g,x,z,'E',y), W=(g,x,z,y)=>F(g,x,z,'W',y)
 function volume(g,y){
  const B=site(g).block
  return (x,X,z,Z,h,H,c=concrete,m='concrete')=>B((x+X)/2,y+(h+H)/2,(z+Z)/2,X-x,H-h,Z-z,c,m)
 }
 function joint(f,a,b,y,t,n,d=.016,col='#847e73'){
  for(let i=1;i<n;i++){
   const x=a+(b-a)*i/n
   f.q(x-.015,x+.015,y,t,d,col)
  }
 }
 function flutes(f,a,b,y,t,d,c,spacing=.226,horiz=false){
  for(let i=horiz?y:a;i<(horiz?t:b)-.019;i+=spacing){
   if(horiz)f.q(a,b,i,i+.024,d,c)
   else f.q(i,i+.023,y,t,d,c)
  }
 }
 function entrance(f,x,width,y,d,c=iron){
  f.b(x,y+1.536,d-.035,width+.15,3.105,.149,ink)
  f.strip(x-width/2,x+width/2,y+.02,y+3.01,4,d+.051,deep,c,.793)
  for(const s of [-1,1]){
   f.b(x+s*.11,y+1.15,d+.176,.044,.753,.081,silver)
   f.b(x+s*width/8,y+.16,d+.131,width/4-.058,.21,.039,c)
   f.b(x+s*width/8,y+1.04,d+.135,width/4,.051,.061,c)
  }
  f.b(x,y+.011,d+.112,width+.13,.068,.256,zinc)
 }
 function ventilator(f,u,v,w,h,d){
  f.b(u,v,d,w,h,.27,slate)
  for(let j=0;j<h-.06;j+=.208)f.b(u,v-h/2+j+.07,d+.19,w+.04,.092,.224,silver)
  for(let dx of [-.5,0,.5])f.b(u+dx*w,v,d+.232,.089,h,.221,zinc)
 }
 function ribbon(f,a,b,y,t,n,c=deep,k=iron,d=.051){
  f.b((a+b)/2,(y+t)/2,d-.043,b-a+.207,t-y+.22,.126,iron)
  f.strip(a,b,y,t,n,d+.037,c,k,0)
  f.b((a+b)/2,y-.067,d+.076,b-a+.28,.101,.271,zinc)
 }
 function tiltedCanopy(g,f,m,d,w,L,y,c){
  const p=(dx,k)=>f.P(m+dx,y+.78*(1-k),d+k*L)
  g.quad([p(-w/2,0),p(w/2,0),p(w/2,1),p(-w/2,1)],'#76a6bd','skyglass')
  f.b(m,y,d+L,w+.18,.164,.178,c)
  for(let i=0;i<=6;i++){
   const x=m+w*(i/6-.5)
   f.r([x,y+.78,d],[x,y,d+L],.085,c)
  }
 }
 function stairs(f,l,w,base,n,h,d,c){
  // Paired, staggered flights and intermediate landings behind clear glass.
  const u=l+w*.125,v=l+w*.875
  for(let k=0;k<n*2;k++){
   const from=k%2?v:u,to=k%2?u:v,z=d-(k%2?1.56:.481),y=base+k*h/2
   for(let i=0;i<9;i++)f.b(from+(to-from)*(i+.5)/9,y+h*(i+1)/18-.093,z,(v-u)/9+.014,.188,1.072,pale,'concrete')
   f.r([from,y-.041,z],[to,y+h/2-.041,z],.193,concrete)
   for(let offset of [.773,.93])f.r([from,y+offset,z+.513],[to,y+h/2+offset,z+.513],.046,c)
   for(let t of [0,.5,1])f.b(from+(to-from)*t,y+h*t/2+.46,z+.513,.043,.94,.048,c)
   f.b(to+(k%2?-.06:.06)*w,y+h/2-.099,d-1.045,w*.127,.208,2.219,pale,'concrete')
  }
 }
 function hedge(g,x,a,b,h=.92,r=.69,seed=0){
  for(let i=0;a+i*r*1.23<b;i++)shrub(g,x+.13*Math.sin(i),a+i*r*1.23,r,h+.147*Math.sin(2.3*i+seed),seed+i)
 }
 function rack(g,x,z,n,dir=1){hoops(g,line([x,z],[x,z-dir]),0,n,0)}
 function bin(g,x,z){
  const f=W(g,x,z,level(g,x,z))
  f.b(0,1,0,3.82,1.83,1.9,'#36638b')
  for(let i of [-1,1])f.b(i*1.846,1,.01,.105,1.886,2.023,'#294c71')
  for(let y of [.305,1.3,1.91])f.b(0,y,0,3.88,.119,2,'#294c71')
  for(let x of [-1.64,1.64])f.b(x,.165,0,.273,.35,1.374,iron)
  f.q(-.391,.391,.79,1.12,.973,milk)
 }
 function shortPost(g,x,z,cap=true){
  const f=E(g,x,z,level(g,x,z))
  f.b(0,.461,0,.161,.967,.161,iron)
  if(cap)f.b(0,.79,0,.168,.188,.168,ochre)
 }
 function danOn(g,b){
  const y=94.61,f=W(g,-233.41,329.32,y),north=F(g,-210,329.27,'N',y)
  const B=volume(g,y)
  const black='#272b32'
  B(-231.81,-171.09,330.65,343.11,-2.1,7.31,black,'metal')
  B(-233.4,-209.01,329.3,338.21,-1.68,7.34,black,'metal')
  B(-233.53,-208.99,329.22,338.4,7.33,7.485,iron,'metal')
  f.strip(.09,6.88,.481,6.53,5,.063,deep,ink,.872)
  north.strip(.1,23.378,.48,6.53,12,.064,'#426167',ink,.829)
  for(let i of [1.31,3.943,6.646])f.b(i,3.5,.113,.084,6.31,.16,iron)
  const side=F(g,-171.1,330.65,'N',y)
  for(let m=0;m<5;m++){
   side.b(3.86+m*7.5,3.38,.063,.375,7.71,.19,slate)
   if(m%2===0)side.strip(4+m*7.5,6.13+m*7.5,1.03,6.39,2,.09,deep,iron,.73)
  }
  const door=W(g,-231.82,338.23,y)
  entrance(door,2.48,3.96,.392,.09,iron)
  door.b(2.366,5.484,.932,4.974,3.86,2.183,black)
  door.s('2220   East Mall',2.45,3.336,.211,1.873,.228,ink)
  flutes(door,-.02,4.796,3.62,7.31,2.038,'#141720',.14)
  flutes(f,6.97,8.89,0,7.34,.047,'#101519',.147)
  paving(g,-241,-231.75,338.26,343.22,'#cdc7b8')
  for(let i=0;i<7;i++){
   const x=-234.9-i*.652,z=331.1+i*.875
   shrub(g,x,z,.87,.563+i%3*.237,i+5)
   grasses(g,x-.846,z-.13,i)
   if(i%2===0)site(g).block(x,level(g,x,z)+.14,z-.78,.561,.391,.659,'#ada99c','stone')
  }
  wmSeat(g,line([-237.22,338.37],[-237.22,339.37]),0,0)
  bin(g,-216.77,326.76)
 }
 function parkade(g){
  const y=94.96,B=volume(g,y)
  const H=15.711,h=3.075,c='#bcbab0',rim='#c9c5b7'
  // Set the deep core back from the street to leave space for real deck
  // edges, parked cars, columns, mesh screens and the glass stair flights.
  B(-231.41,-174.74,349.34,444.16,-3,H-.91,'#20252b','matte')
  for(let k=0;k<=5;k++){
   const a=.24+h*k
   B(-234.137,-169.98,350.86,442.92,a-.241,a,'#777873','concrete')
   for(let [l,r] of [[350.86,394.459],[399.068,442.92]])B(-236.38,-234.137,l,r,a-.241,a,'#777873','concrete')
   B(-231.84,-175.22,345.73,447.72,a-.22,a,'#87877d','concrete')
  }
  for(const [x,z,dir,L,base] of [[-237.1,350.76,'W',43.655,.043],[-237.1,399.081,'W',43.838,1.125],[-169.7,442.92,'E',92.1,.672],[-175.22,345.75,'N',56.61,.121],[-231.8,447.74,'S',56.66,.541]]){
   const f=F(g,x,z,dir,y),n=Math.round(L/6.1),a=L/n

   for(let k=0;k<5;k++){
    const t=.24+(k+1)*h
    f.b(L/2,t-.433,-.186,L,1.18,.413,c,'concrete')
    f.b(L/2,t+.174,-.187,L,.068,.471,post)
    for(let j=0;j<n;j++){
     if((j+3*k)%4===1||k===0)continue
     const m=a*(j+.46),body=[iron,'#aab6b8','#5c677a','#583833',silver][(j+k)%5]
     f.b(m,t-h+.57,-2.061,1.86,.699,3.236,body)
     f.b(m,t-h+1.201,-2.274,1.656,.71,1.836,'#263740')
     f.b(m,t-h+1.56,-2.274,1.69,.105,1.88,body)
     for(let s of [-1,1])f.b(m+s*.643,t-h+.713,-.406,.379,.121,.055,k%2?'#c4b691':'#7b2823')
     if(j%2)f.b(m,t-.287,-1.973,2.61,.043,.098,'#ffe2b4','light')
    }
   }
   for(let i=0;i<=n;i++)f.b(a*i,7.216,-.356,.404,16.91,.614,concrete,'concrete')
   f.b(L*.5,base-.73,-.178,L,2.281,.38,c,'concrete')
  }
  // Spaced narrow ribs and horizontal ties let light pass through the skin.
  for(const [x,z,w] of [[-237.77,361.14,33.28],[-237.57,399.08,30.78]]){
   const f=W(g,x,z,y),n=Math.round(w/2.61),step=w/(n*12)
   f.b(w*.5,3.556,.027,w,.989,.446,rim,'concrete')
   f.b(w*.5,15.533,.03,w,.812,.44,c,'concrete')
   for(const u of [0,w])f.b(u,8.83,-.49,.465,14.476,1.557,c,'concrete')
   for(let i=0;i<=12*n;i++){
    const a=i*step,ww=i%12?.027:.082
    f.q(a-ww/2,a+ww/2,4,15.22,.098,i%12?'#abb5b9':'#73828d')
    if(i<12*n)f.q(a+step*.5-.012,a+step*.5+.012,4,15.22,.086,'#a8b5b7')
   }
   f.q(.16,w-.16,3.962,15.27,-.086,'#394651','skyglass')
   for(let j=0;j<33;j++){
    const v=4+j*.344
    f.q(0,w,v,v+(j%5?.014:.039),.104,'#8c9b9f')
   }
   for(let j=0;j<=n;j++)f.b(j*w/n,9.541,-.012,.073,11.284,.124,'#808b92')
  }
  function stair(x,z,w,floor,paint){
   const f=W(g,x,z,y)
   f.b(w/2,8.262,-3.22,w,16.84,.319,iron)
   for(const t of [0,w]){
    f.b(t,8.212,-1.756,.381,16.827,3.867,rim,'concrete')
    f.b(t,16.73,-1.756,.442,.14,3.97,zinc)
   }
   f.b(w/2,16.441,-1.51,w,.557,3.573,c,'concrete')
   stairs(f,.16,w-.32,floor,5,(16.04-floor)/5,-.282,paint)
   f.q(.154,w-.154,floor+.084,16.17,.064,'#567c89','skyglass')
   const count=w>6?8:5
   for(let i=0;i<count;i++){
    const u=.14+(w-.28)*i/count
    f.b(u,8+floor/2,.081,.064,16.2-floor,.111,'#6c7474')
   }
   for(let k=1;k<5;k++)f.b(w/2,floor+k*(16-floor)/5,.082,w,.063,.122,'#676f6e')
   ventilator(f,w/2,15.853,w-.36,.45,.095)
   const Wd=w-.39
   tiltedCanopy(g,f,w/2,.09,Wd,1.854,floor+2.984,paint)
   for(let s of [-1,1]){
    f.b(w/2+s*(Wd/2-.07),floor+1.48,1.88,.144,3.03,.139,paint)
    f.b(w/2+s*1.075,floor+1.41,.233,.091,2.794,.16,paint)
    f.b(w/2+s*.086,floor+1.26,.281,.046,.671,.086,milk)
   }
   f.b(w/2,floor+2.76,.21,2.319,.111,.164,paint)
   f.b(w/2+.876,floor+1.558,.332,.598,.792,.037,'#e8e4d4')
   for(let v of [1.308,1.462,1.618,1.769])f.q(w/2+.648,w/2+1.07,floor+v,floor+v+.033,.357,slate)
   paving(g,-242.93,x,z+.18,z+w-.16,'#c5c0b3')
  }
  stair(-236,343.23,7.53,.052,'#247cb7')
  stair(-236.4,394.49,4.57,1.903,'#3c4855')
  stair(-235.51,443.24,7.07,2.376,slate)
  for(let i=0;i<24;i++){
   const a=i/24
   shrub(g,-238.204,351.42+.24*Math.sin(i*9),.557+.2*Math.cos(i),1.16,i+26,y+i*.673,plants.ivy)
   shrub(g,-238.193,350.91+.13*Math.cos(i*2),.464,1.162,i+34,y+i*.656,plants.ivy)
   const [ix,iz]=xy(-237.8,351.2)
   markPlant(g,plants.ivy,[ix,y+a*16.3,iz])
   B(-238.03+.277*a,-236.35,350.56-.231*Math.sin(i),351.74+.262*Math.cos(i*1.73),a*16.3,a*16.3+.826,i%3?ivy:'#587433','boxwood');g.cycle?.()
  }
  const segments=[[352.41,393.82],[399.48,442.74]]
  for(const [l,t] of segments){
   for(let a=l;a<t;a+=2.68){
    const b=Math.min(a+2.68,t),base=level(g,-240.43,(a+b)/2)-y
    B(-241.073,-240.61,a,b-.014,base-.63,base+.691,concrete)
    B(-240.63,-237.91,a,b,base-.84,base+.627,'#644e37','matte')
    shrub(g,-240.27,a+.423,.73,1.022,Math.floor(a),base+y+.512)
    shrub(g,-239.16,a+1.44,.88,1.14,Math.floor(a+23),base+y+.548)
   }
  }
  for(const [k,z] of [355.77,368.53,382.03,406.42,422.76,435.82].entries())orchard(g,-239.09,z,k+37)
  wmSeat(g,line([-241.55,401.2],[-241.55,402.2]),0,0)
  rack(g,-238.989,349.167,2,-1)
  for(const [x,z] of [[-232.08,347.03],[-175.18,347.36],[-175.13,446.18]])B(x,x+3.51,z-3.48,z+3.48,-.95,H+.55,c)
  const access=E(g,-168.76,421.72,y)
  access.b(0,5.788,.121,11.36,.831,.634,navy)
  access.s('P   Health Sciences Parkade',0,5.82,.457,8.115,.607,navy)
  for(const a of [-3.82,-1.47,1.42,3.61])access.b(a,3.19,.37,.133,2.111,.134,ochre)
 }
 const more=eastMallDetail({F,E,W,volume,xy,line,level,frame,wmShell,wmMarker,wmSeat,shrub,grasses,rack,bin,flutes,entrance,ribbon,hedge,joint,paving,shortPost})
 function laboratories(g,b){
  const y=96.18,B=volume(g,y),rust='#773f32'
  more.labShell(g,b,y)
  // High service workshop and its open loading bay.
  B(-303.21,-289.45,331.3,366.03,-1.823,10.54,'#907764','brick')
  B(-289.98,-285.32,350.15,362.54,-2,7.16,post)
  const north=F(g,-289.41,331.31,'N',y)
  north.q(1.03,10.61,-1.3,8.951,.126,ink,'matte')
  for(let i of [1.096,10.57])north.b(i,4.338,.193,.242,9.043,.411,iron)
  for(let j=0;j<4;j++){
   north.b(5.83,2.01+j*1.49,.346,8,.088,.097,'#b38946')
   north.b(2.01+j*2.544,4.36,.338,.111,5.21,.101,ochre)
  }
  north.r([.06,9.063,.477],[5.3,10.78,.477],.327,post)
  north.r([5.3,10.78,.477],[13.73,9.08,.477],.311,post)
  bin(g,-285.97,333.64);car(g,-279.68,338.881,4,true)
  more.quake(g)
  // Weathered horizontal fins along the low labs. A glazed strip folds
  // around the Applied Science Lane corner onto the south elevation.
  function labFace(x,z,dir,L,doors=false){
   const f=F(g,x,z,dir,y)
   f.b(L/2,2.995,.042,L,6.191,.19,rust)
   f.b(L/2,6.139,.095,L+.134,.118,.405,'#776960')
   for(let i=0;i<22;i++){
    const h=1.963+.188*i
    f.b(L/2,h,.185,L,.094,.237,i%4===0?'#8c5945':'#60372f')
   }
   const t=3.22
   f.strip(.133,L-.188,-.371,2.457,Math.round(L/1.188),.23,'#3a4648','#988676',.71)
   f.b(L/2,2.557,.283,L,.137,.534,'#aa9682')
   if(doors){
    entrance(f,t,3.075,.741,.365,slate)
    f.b(t,4.017,.932,4.352,.131,1.784,zinc)
    f.s('Civil and Mechanical Engineering Laboratories',t,3.879,.491,5.218,.306,navy)
    f.s('2275   East Mall',t,3.514,.502,2.273,.267,navy)
   }
  }
  labFace(-264.08,381.22,'E',15.693)
  labFace(-271.71,396.78,'E',12.684,true)
  labFace(-292.38,396.8,'S',20.679)
  const side=F(g,-374.15,396.78,'S',y)
  for(let i=0;i<9;i++){
    const l=i*9.098
    ribbon(side,l+.44,l+8.431,1.184,3.77,6,glass,zinc,.076)
    side.b(l+4.4,4.721,.061,9.142,.557,.301,rust)
  }
  B(-374.07,-300.68,362.13,390.17,4.61,8.51,'#986c55','brick')
  B(-374.19,-300.54,361.92,390.36,8.48,8.7,slate,'metal')
  for(let i=0;i<5;i++)B(-369+i*13.47,-361+i*13.47,365.9,371.67,8.6,10.55,zinc,'metal')
  for(let z of [370.21,375.53,382.67,388.81])orchard(g,-259.87,z,Math.round(z)+12)
  hedge(g,-262.93,365.91,381,1.234,.979)
  hedge(g,-269.92,381.89,390.98,1.388,.982)
  paving(g,-271.72,-256.33,391.752,395.32,'#c6bdad')
 }
 function ceme(g,b){
  const y=96.718,B=volume(g,y)
  wmShell(g,b,y+5.71,'#a29785','concrete','#7e776d')
  // Two distinct concrete workshops at the north edge.
  B(-294.815,-270.274,411.802,430.08,5.41,10.681,'#c5bba8')
  B(-294.872,-270.17,411.679,430.09,10.677,10.853,'#79786e','metal')
  const n=F(g,-270.27,411.78,'N',y)
  joint(n,.13,24.54,.07,10.67,12,.149)
  n.b(12.27,4.753,.082,24.612,9.845,.231,'#c6bba6','metal')
  flutes(n,.07,24.457,.08,9.57,.224,'#a3a296',.254)
  ribbon(n,.93,23.98,8.25,9.578,14,deep,slate,.224)
  n.b(6.27,1.86,.168,3.68,3.944,.183,post)
  const high=E(g,-263.881,429.74,y)
  high.b(5.956,5.082,-1.04,11.89,11.82,2.215,'#b9af98','concrete')
  B(-276.97,-265.91,417.9,429.696,5.71,10.986,'#c5bca9')
  B(-277.09,-263.684,417.694,429.798,10.951,11.114,post,'metal')
  joint(high,.07,11.88,.32,10.943,5,.145)
  ribbon(high,.76,7.49,6.682,8.892,4,deep,iron,.141)
  for(const x of [7.675,8.368])high.b(x,8.67,.359,.064,6.527,.071,iron)
  for(let k=0;k<19;k++)high.b(8.022,5.612+k*.316,.393,.722,.06,.067,iron)
  for(let x of [.611,3.831,7.444])high.b(x,11.556,-.57,.054,.927,.057,iron)
  high.b(4,11.988,-.57,6.881,.061,.066,iron)
  // Low East Mall service elevation. Only two groups of low lights,
  // leaving the precast panels between them entirely blank.
  const f=E(g,-265.592,476.47,y)
  f.b(19.178,2.458,.014,38.344,6.334,.191,'#a09988','concrete')
  joint(f,.13,38.346,-.71,5.59,12,.128,slate)
  f.b(19.178,5.784,.171,38.59,.154,.485,iron)
  for(const [a,c] of [[1.16,7.979],[25.36,31.978]]){
   ribbon(f,a,c,-.13,1.53,5,deep,slate,.156)
   f.q(a,c,.33,.449,.301,'#a17427')
  }
  ventilator(f,10.48,6.78,10.076,2.401,-3.043)
  B(-272.72,-268.77,460.895,471.05,5.71,7.967,zinc,'metal')
  for(let j of [6.69,7.97,12.93,14.223]){
   f.r([j,5.794,-1.041],[j,6.581,-1.579],.202,silver)
   f.r([j,6.557,-1.56],[j,10.467,-1.56],.178,silver)
   f.b(j,10.473,-1.56,.218,.101,.216,zinc)
  }
  hedge(g,-264.872,434.08,441.884,1.352,.909)
  hedge(g,-262.65,415.722,435.37,1.371,1.09)
  for(const [j,z] of [415.34,432.91,441.75,453.16,465.19,475.82].entries())orchard(g,-256.845,z,87+j)
  for(let j=0;j<41;j++){
   if(j===7||j===8)continue
   shrub(g,-254.754,419+j*1.39,.796,.74+Math.sin(j)*.12,18+j)
  }
  // Long teaching wing and connecting spine extend west toward Main Mall.
  B(-376.886,-334.48,421.03,439.188,5.653,16.584,'#b9b1a1')
  B(-374.081,-294.818,418.045,437.991,5.416,9.611,'#afa897')
  B(-343.029,-319.528,439.02,499.16,5.686,17.349,'#bfb4a6')
  for(const [x,z,d,l,n] of [[-343.11,439.29,'W',59.89,4],[-319.338,499.23,'E',54.69,4],[-376.94,420.92,'W',18.2,4],[-334.51,439.21,'S',-42.35,4],[-294.913,417.914,'N',78.964,2]]){
    const face=F(g,l<0?x+l:x,z,d,y),L=Math.abs(l)
    for(let j=0;j<n;j++){
     const t=1.655+4.11*j
     ribbon(face,.677,L-.713,t,t+2.039,Math.round(L/1.69),glass,iron,d==='E'?1.19:.211)
    }
    for(let j=0;j<L;j+=6.88)face.b(j,2.13*n,d==='E'?1.167:.203,.432,4.238*n,.479,pale,'concrete')
  }
  const door=W(g,-343.18,439.29,y)
  entrance(door,19.66,4.323,.972,.381)
  door.b(19.66,4.35,1.3,7.141,.359,3.212,post,'concrete')
  door.s('Civil and Mechanical Engineering',19.66,4.34,2.931,5.4,.317,navy)
  // Emergency call point, fire hydrant and traffic posts at Applied Science Lane.
  const call=E(g,-258.76,409.24,level(g,-258.76,409.24))
  call.b(0,1.496,0,.323,3.034,.328,blue)
  call.b(0,3.74,0,.066,1.46,.069,blue)
  call.b(0,4.447,0,.188,.246,.184,'#5993ef','light')
  call.b(0,3.682,0,.461,.105,.477,milk)
  call.s('35',0,1.413,.171,.249,.161,navy)
  call.b(0,1.117,.174,.21,.296,.04,zinc)
  const hydrant=E(g,-261.06,412.3,level(g,-261.06,412.3))
  hydrant.b(0,.413,0,.277,.813,.288,'#a13828')
  hydrant.b(0,.578,0,.548,.194,.216,'#ab3c2c')
  hydrant.b(0,.861,0,.321,.143,.336,ochre)
  for(let z of [399.728,408.067,461.51,467.78])shortPost(g,-254.117,z)
 }
 function design(g,b){
  const y=97.59,B=volume(g,y),f=E(g,-258.779,497.34,y)
  const trim='#d5dcda',metal='#b3bcbe'
  B(-302.397,-260.06,480.27,497.268,-2.01,4.869,'#c2bfb1')
  B(-290.265,-267.533,497.24,503.956,-1.83,10.836,'#bcc3c3','metal')
  B(-302.417,-258.81,480.132,497.397,4.643,14.037,metal,'metal')
  B(-302.657,-258.485,479.88,497.619,13.868,14.273,zinc,'metal')
  B(-302.451,-258.851,480.179,497.351,14.212,14.342,'#dae0df','metal')
  B(-302.403,-258.655,480.101,497.49,4.513,4.802,concrete)
  for(let x of [2.828,9.178,15.13])f.b(x,4.314,-.686,.417,.523,1.919,pale,'concrete')
  const sash=(f,l,y,w,h,d)=>{
   for(let a of [l,l+w])f.b(a,y+h/2,d,.067,h,.091,trim)
   for(let t of [y,y+h])f.b(l+w/2,t,d,w,.078,.114,trim)
   f.q(l+.038,l+w-.033,y+.039,y+h-.039,d-.039,'#476b71','glass')
   f.b(l+w/2,y+.082,d+.084,.201,.043,.057,slate)
  }
  const curtain=(f,l,r,y,t,n,d)=>{
   const w=(r-l)/n
   f.strip(l,r,y,t,n,d,jade,trim,.552)
   for(let j=0;j<n;j++){
    const x=l+w*j
    f.b(x,(y+t)/2,d+.051,.065,t-y,.143,trim)
    f.q(x+.037,x+w-.037,y+.045,y+(t-y)*.265,d+.011,'#2c5756','darkglass')
    if(j%2===0)for(let k=0;k<2;k++)sash(f,x+k*w/2+.056,y+(t-y)*.286,w/2-.105,(t-y)*.243,d+.083)
   }
   f.b((l+r)/2,y+(t-y)*.27,d+.055,r-l,.063,.142,trim)
  }
  for(let k of [0,1])curtain(f,.298,17.018,4.876+4.48*k,9.331+4.48*k,8,.052)
  f.b(8.597,4.769,.076,17.44,.178,.285,post)
  f.b(8.597,13.846,.142,17.48,.113,.426,trim)
  for(let x of [.162,17.119])f.b(x,9.326,.057,.227,9.212,.179,milk)
  curtain(f,3.275,16.721,.682,4.029,7,-1.211)
  f.b(1.629,2.342,-1.234,3.188,4.992,.264,concrete,'concrete')
  f.s('Wayne and William White',1.636,3.043,-1.088,2.615,.283,concrete,ink)
  f.s('Engineering Design Centre',1.636,2.738,-1.086,2.633,.277,concrete,ink)
  const N=F(g,-258.79,480.116,'N',y)
  flutes(N,.111,43.27,4.82,13.891,.061,'#727f84',.316,true)
  joint(N,.052,43.518,4.83,13.811,10,.064,slate)
  N.b(21.95,13.619,.736,44.853,.233,1.777,silver)
  for(let k of [0,1]){
   const y=5.878+k*3.834
   ribbon(N,6.069,37.982,y,y+1.726,24,glass,slate,.085)
   for(let j=0;j<12;j++)sash(N,7.478+j*2.657,y+.139,1.102,.697,.242)
  }
  N.strip(2.627,14.579,.742,4.092,7,-.047,deep,silver,.624)
  N.strip(23.082,41.637,.66,4.033,9,-.063,deep,silver,.733)
  const S=F(g,-302.409,497.421,'S',y)
  for(let k=0;k<2;k++){
   for(let a of [0,34.99])curtain(S,a+.16,a+8.417,4.98+k*4.456,9.312+k*4.456,4,.059)
  }
  entrance(S,39.142,4.062,.548,.038,silver)
  S.strip(41.343,42.32,.665,4.377,1,.086,glass,trim,.441)
  S.b(39.226,3.894,.986,7.158,.127,2.294,zinc)
  for(let x of [36.51,41.84])S.r([x,3.98,2.041],[x,5.24,.045],.048,slate)
  const rear=F(g,-290.264,503.979,'S',y)
  for(let k of [1.284,6.026])ribbon(rear,.867,21.593,k,k+3.254,12,jade,trim,.057)
  const back=W(g,-302.44,480.112,y)
  for(let k=0;k<3;k++)ribbon(back,1.314,16.06,1.423+k*4.51,3.256+k*4.51,8,glass,trim,.046)

  hedge(g,-257.636,480.898,484.51,.837,.761)
  hedge(g,-257.381,487.64,492.16,.823,.67)
  rack(g,-257.404,493.832,2,-1)
  paving(g,-267.491,-255.169,497.475,501.541,'#beb8aa')
  wmMarker(g,-257.639,496.754,1,'Engineering Design Centre','2345 East Mall')
 }
 function chbe(g,b){
  const y=98.193,B=volume(g,y),pewter='#a5aaac',brick='#828a94',chalk='#e7e5dd',frame='#20272c'
  if(b[3][0].length<5){
   // The small service pavilion is a separate footprint in the court.
   wmShell(g,b,y+5.21,pewter,'metal')
   const face=F(g,-207.06,497.42,'S',y)
   ventilator(face,5.53,3.19,8.45,2.93,.19)
   return
  }
  // Two storey northwest wing with the corner slit and a steel canopy.
  const w=W(g,-238.561,481.434,y),n=F(g,-213.576,481.43,'N',y)
  B(-238.558,-213.576,481.432,517.675,-1.55,10.74,chalk)
  B(-238.59,-213.521,481.361,517.744,10.64,10.829,zinc,'metal')
  B(-238.72,-213.47,481.248,517.86,10.768,10.894,milk,'metal')
  joint(w,0,36.203,-.05,10.57,7,.057,'#bfc0bb')
  joint(n,.04,24.93,-.29,10.551,5,.104,'#bfc0bb')
  ribbon(n,11.086,19.592,6.418,8.513,3,glass,zinc,.077)
  n.b(7.333,1.201,.038,1.626,2.81,.151,'#b4b6b2')
  n.b(7.79,1.188,.141,.067,.4,.071,iron)
  for(let u of [6.3,8.44,14.89])n.b(u,3.259,.131,.321,.179,.248,zinc)
  for(const [u,v] of [[3.349,8.998],[10.756,16.977],[19.16,25.11],[27.123,33.475]]){
   for(const h of [1.187,6.412]){
    if(h<3&&u===10.756)continue
    ribbon(w,u,v,h,h+1.98,3,glass,zinc,.061)
    w.b((u+v)/2,h+2.054,.173,v-u+.302,.124,.234,chalk,'concrete')
   }
  }
  w.strip(.283,1.448,.042,10.622,1,.053,jade,silver,.247)
  for(let a of [2.651,5.548,8.356])w.b(.874,a,.127,1.213,.079,.134,zinc)
  w.b(.784,1.271,.167,.072,.268,.092,silver)
  entrance(w,12.435,4.037,.053,.104,zinc)
  w.b(12.402,3.462,1.241,6.816,.159,2.982,zinc)
  w.b(12.402,3.548,2.766,6.907,.284,.197,slate)
  for(let t of [9.597,15.303])w.r([t,4.697,.149],[t,3.593,2.597],.059,zinc)
  for(let t of [4.45,9.37,17.6,26.3,34.36])w.b(t,3.923,.122,.356,.141,.297,silver)
  for(let z of [482.542,490.471,502.511,512.484])orchard(g,-243.277,z,Math.round(z)-401)
  paving(g,-244.77,-238.478,490.291,496.808,'#cdc4b4')
  shortPost(g,-242.83,478.59,false);shortPost(g,-240.14,481.336,false)
  // Recessed glass link and light-coloured east wing preserve the court.
  B(-187.915,-166.123,481.374,517.738,-1.858,23.03,pewter,'concrete')
  B(-183.195,-170.296,517.732,523.639,-1.411,24.421,slate,'metal')
  B(-217.944,-183.02,523.616,528.611,-1.583,22.186,concrete)
  B(-229.434,-217.938,517.669,524.019,-1.441,23.301,slate,'metal')
  B(-225.041,-217.512,523.537,527.109,-1.14,23.176,iron,'metal')
  for(const [a,z,dir,L,H,nn] of [[-166.102,517.7,'E',36.25,5,19],[-166.13,481.36,'N',21.72,5,10],[-187.917,481.423,'W',36.06,5,19],[-213.561,517.542,'E',35.835,2,17],[-183.21,523.581,'N',34.656,5,15]]){
   const f=F(g,a,z,dir,y)
   for(let i=0;i<H;i++)ribbon(f,.913,L-1.05,1.33+i*4.223,3.554+i*4.223,nn,glass,slate,.073)
   for(let u=1;u<L;u+=6.13)f.b(u,2.1*H,.127,.311,H*4.27,.337,pewter)
  }
  // East Mall end of the tall, dark brick bar. Short strips and a separate
  // three-storey light behind five projecting sunshades.
  B(-230.284,-171.531,526.513,545.189,-1.89,26.544,brick,'brick')
  B(-230.338,-171.495,526.482,545.263,26.487,26.69,slate,'metal')
  const tower=W(g,-230.294,526.518,y)
  for(let k=0;k<5;k++){
   const h=5.212+4.389*k
   ribbon(tower,2.043,9.948,h,h+1.863,3,'#617685',frame,.087)
   for(let t of [3.071,4.097,8.971])tower.b(t,h+.91,.188,.058,1.903,.081,silver)
   if(k<=1)ribbon(tower,12.593,17.064,h,h+1.859,3,'#4d6573',frame,.081)
  }
  ribbon(tower,12.456,17.082,13.862,24.774,2,glass,iron,.074)
  for(let i=0;i<=5;i++)tower.b(14.731,13.867+i*2.171,.176,4.642,.074,.137,frame)
  for(let v of [16.03,16.949,17.868,21.409,22.401,23.396]){
   tower.b(14.778,v,.511,4.979,.106,.904,'#576161')
   tower.b(14.778,v+.052,.967,4.988,.131,.08,zinc)
  }
  for(let [x,z,d,L] of [[-230.28,545.194,'S',58.721],[-171.543,545.154,'E',18.601],[-171.542,526.49,'N',58.701]]){
   const f=F(g,x,z,d,y),n=L>25?6:2
   for(let k=0;k<6;k++)for(let j=0;j<n;j++){
    if(d==='N'&&j!==0&&j!==5)continue
    const start=L*j/n
    ribbon(f,start+1.426,start+L/n-1.163,1.024+4.34*k,2.936+4.34*k,4,glass,iron,.059)
   }
  }
  // Silver stair tower. Folded metal face, exposed glazed return and
  // switchback stairs sit forward of the recessed main doors.
  B(-231.348,-224.71,519.941,523.923,-1.57,27.983,silver,'metal')
  B(-229.42,-224.679,517.611,520.043,-1.71,27.971,iron,'metal')
  B(-231.448,-224.619,517.527,524,27.921,28.077,zinc,'metal')
  const t=W(g,-231.362,517.644,y)
  t.b(4.256,13.862,.017,4.041,27.942,.09,'#acb3b6')
  flutes(t,2.242,6.234,3.484,27.88,.084,'#777f85',.123,true)
  const edge=F(g,-224.683,517.596,'N',y)
  edge.q(.22,6.573,10.791,27.93,.027,'#547685','skyglass')
  t.q(.04,2.256,.102,27.937,.072,'#5c737f','skyglass')
  for(let a of [.033,2.234,6.271])t.b(a,14,.127,.113,28.001,.134,zinc)
  for(let i=0;i<12;i++){
   const bottom=2.309*i
   const x=i%2?.083:2.235,X=i%2?2.235:.083
   t.b(1.151,bottom+.123,.118,2.232,.101,.191,iron)
   t.r([x,bottom+.124,.026],[X,bottom+2.362,.026],.144,zinc)
   edge.b(3.431,bottom+.111,.095,6.576,.083,.14,slate)
   if(i>4)edge.r([i%2?6.32:1.29,bottom+.069,.033],[i%2?1.29:6.32,bottom+2.32,.033],.264,concrete)
  }
  // Glass between the tower and the dark brick wall.
  const gap=W(g,-230.237,523.867,y)
  gap.b(1.291,11.729,-.868,2.729,24.267,1.581,iron)
  gap.strip(.042,2.623,.071,23.629,3,.064,deep,iron,0)
  for(let i=1;i<=5;i++)gap.b(1.318,4.183*i,.103,2.561,.282,.153,slate)
  entrance(gap,1.339,2.471,.048,.199,zinc)
  t.b(4.104,3.517,.456,9.809,.171,3.648,slate)
  t.b(4.108,3.644,2.347,9.873,.237,.121,iron)
  t.s('2360   East Mall',6.388,3.651,2.419,1.914,.206,iron)
  for(let i=0;i<4;i++){
   const z=518.018+i*.771
   B(-222.27,-221.911,z,z+.346,21.442,28.164+(i%2)*.201,silver,'steel')
   B(-222.309,-221.834,z-.04,z+.394,27.7,27.863,zinc,'steel')
  }
  hedge(g,-232.89,529.78,543.26,1.416,.986,16)
  hedge(g,-235.53,515.666,519.035,.946,.741,35)
  wmMarker(g,-237.438,519.976,-1,'Chemical & Biological Engineering','2360 East Mall')
  rack(g,-232.968,520.039,3,-1)
  paving(g,-245.297,-230.221,523.277,527.63,'#bcb8aa')
  for(let z of [533.2,540.796])orchard(g,-238.376,z,Math.round(z-390))
 }
 function pulp(g,b){
  const y=98.099,B=volume(g,y),red='#852a2b',board='#c1c0b2',cap='#a0a499'
  more.skylight(g,y)
  // Recess the curtain wall behind the broad, shutter-marked concrete fascia.
  B(-308.181,-266.258,585.791,614.221,-2.263,9.771,post)
  B(-318.62,-304.373,591.5,615.553,-2.016,9.118,post)
  B(-299.127,-263.897,608.72,615.341,-1.898,7.986,'#aaaca3')
  B(-287.263,-265.09,585.709,592.506,-2.294,7.909,'#b0b0a5')
  B(-296.88,-263.651,596.789,608.683,-1.792,12.093,red,'metal')
  B(-297.139,-262.003,596.758,608.711,3.284,7.297,board)
  B(-297.239,-261.153,596.404,609.085,10.163,10.625,post)
  B(-297.132,-261.224,596.498,608.998,10.516,17.094,'#b2b6ae','metal')
  B(-297.252,-261.138,596.393,609.079,17.025,17.242,slate,'metal')
  B(-288.548,-266.956,597.317,608.141,17.181,18.747,cap,'metal')
  const f=E(g,-261.942,608.708,y)
  const sign='#292b28'
  f.b(5.976,5.266,-.148,12.038,4.042,.286,board,'concrete')
  for(let i of [4.827,6.658])f.q(.01,11.876,i,i+.031,.018,'#888a80')
  for(let u=.514;u<11.8;u+=1.149)for(let a of [3.583,4.553,5.118,6.27,6.93])
    f.q(u,u+.034,a,a+.036,.021,'#676a60')
  for(let t of [0,1,2,3,4]){
   f.b(7.437+1.04*t,1.644,-1.486,.112,3.07,.147,red)
  }
  f.b(9.513,2.579,-1.468,4.163,.118,.151,red)
  f.b(9.905,3.956,.094,3.636,.366,.136,sign)
  f.s('Pulp and Paper Centre',9.904,3.952,.174,3.518,.324,sign)
  f.s('2385  East Mall',10.366,3.545,.09,2.352,.295,sign)
  f.strip(.034,11.856,7.332,10.201,13,-.578,glass,red,.287)
  for(let i of [2.017,4.633,7.274,9.862]){
    f.b(i,8.423,.093,.147,3.686,.27,iron)
    f.r([i,10.13,-.453],[i,10.261,.947],.151,iron)
  }
  flutes(f,-.25,12.26,10.646,17.016,.731,'#8a918b',.155)
  f.b(6.049,17.236,.831,12.83,.129,.223,zinc)
  f.strip(.053,7.307,.32,3.277,8,-1.658,deep,red,.356)
  entrance(f,9.513,4.163,.111,-1.594,red)
  for(const t of [.577,7.259,11.761]){
   f.b(t,1.669,-.327,.321,3.44,.362,post,'concrete')
   f.b(t,.137,-.319,.509,.157,.511,'#88867c')
  }
  for(const [x,z,w] of [[-263.861,615.337,6.645],[-265.083,592.497,6.681]]){
   const a=E(g,x,z,y)
   a.strip(.017,w-.039,.552,3.079,Math.round(w/1.231),.063,deep,red,.31)
   a.b(w/2,3.194,.049,w,.191,.221,post,'concrete')
   a.b(w/2,7.793,.068,w,.122,.231,red)
  }
  for(let [x,z,d,w] of [[-308.14,585.79,'N',43.049],[-298.971,615.36,'S',35.056],[-318.672,591.525,'W',24.008]]){
   const a=F(g,d==='N'?x+w:x,z,d,y)
   a.strip(.814,w-.748,.777,3.156,Math.floor(w/1.411),.141,glass,red,.362)
   joint(a,.06,w-.063,3.291,7.928,Math.floor(w/3.624),.109)
   a.b(w/2,7.761,.083,w,.126,.223,red)
  }
  for(let [u,z,d] of [[-261.183,596.451,'N'],[-297.27,609.023,'S']]){
   const a=F(g,u,z,d,y)
   a.strip(1.137,34.097,11.538,14.286,22,.083,glass,red,.39)
   a.b(17.995,14.343,.092,36.07,.193,.337,slate)
  }
  paving(g,-264.231,-254.939,597.743,603.247,'#b8a28b')
  wmMarker(g,-257.758,593.282,1,'Pulp and Paper Centre','2385 East Mall')
  for(let [x,z] of [[-259.44,604.016],[-260.671,590.041]])rack(g,x,z,3,-1)
  hedge(g,-261.303,608.112,615.814,1.709,1.114,52)
  hedge(g,-262.137,585.636,591.626,1.443,.981,53)
  for(const z of [589.04,613.259])orchard(g,-255.86,z,Math.round(z)-541)
  for(let i=0;i<5;i++)shrub(g,-259.06-i*.894,607.928,.813,.93+i*.202,41+i)
 }
 function blocks(id,box,b,a){
  more.collision(id,box,b,a)
  if(id===10064){
   box(-281.226,488.768,42.35,16.994)
   box(-278.899,500.607,22.79,6.472)
   box(-257.636,496.754,.166,1.999);box(-257.404,494.397,.912,1.547)
  }
  if(id===10045){
   // Use the ground floor edge here so pedestrians can reach the red doors
   // beneath the overhang instead of colliding with the fascia above.
   box(-287.225,600.006,41.986,28.48);box(-311.511,603.54,14.243,24.14)
   box(-276.034,589.105,21.933,6.804);box(-264.38,594.659,3.832,4.285);box(-279.951,602.73,32.974,11.887)
   box(-281.471,612.041,35.254,6.64)
   for(const v of [.577,7.259,11.761])box(-262.269,608.708-v,.419,.402)
   box(-257.758,593.282,.154,1.994);box(-259.44,605.156,.93,2.513);box(-260.671,591.181,.932,2.513)
  }
  if(id===10062&&b[3][0].length>4){
   box(-237.438,519.976,.156,2.017);box(-232.968,521.179,.926,2.497)
   box(-242.83,478.59,.167,.167);box(-240.14,481.336,.167,.167)
  }
  if(id===10357){
   box(-240.79,373.11,.626,41.39);box(-240.79,421.11,.626,43.23)
   box(-241.55,401.2,.729,2.71);box(-238.99,349.753,.89,1.49)
   for(let [x,z,w] of [[-237.891,346.994,7.53],[-238.28,396.775,4.57],[-237.39,446.775,7.07]])
    for(let s of [-1,1])box(x,z+s*(w/2-.264),.145,.146)
  }
  if(id===10448){box(-237.22,338.37,.747,2.711);box(-216.77,326.76,1.92,3.9);box(-231.68,333.921,3.54,8.81)}
  if(id===10330){
   box(-258.74,363.28,1.92,3.9);box(-285.97,333.64,1.92,3.9);box(-279.68,338.88,2.14,5.47)
  }
  if(id===10329){
   box(-258.76,409.24,.34,.34);box(-261.06,412.3,.32,.55)
   for(let z of [399.728,408.067,461.51,467.78])box(-254.117,z,.161,.161)
  }
 }
 return {models:{10066:more.brimacombe,10107:more.population,10357:parkade,10448:danOn,10330:laboratories,10329:ceme,10045:pulp,10062:chbe,10064:design},blocks}
}
