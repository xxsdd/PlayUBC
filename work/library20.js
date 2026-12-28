// Two street doors and the lower court share the same survey as the west terrace.
// The storey heights and mullion spacing are fitted to the supplied views.
const datum=87.69,drop=.168,steps=14,run=.375,lid=89.29,low=datum-steps*drop
const zinc='#adbdc0',sill='#d0ccc0',ink='#233640',light='#dce2de',blue='#375565',ash='#a49f93'
const foot=-276.6,heel=foot-steps*run
const eastDoors=[119.94,123.23],streetDoors=[-273.54],lowerDoors=[-284.27]
const streetZ=-117.59,streetX=-270.78
const doorWidth=1.164
function bays(a,b,doors,draw){
 let l=a
 for(const u of doors){draw(l,u-doorWidth);l=u+doorWidth}
 draw(l,b)
}
export function cornerHeight(x,z,y){
 if(x< -295.44||x> -268.1||z< -127.33||z> -110.9)return y
 if(x>=-286.56&&x<foot&&z>=-121.59&&z<=-111.36){
   if(x<=heel)return low
   return datum-Math.min(steps,1+Math.floor((foot-x)/run))*drop
 }
 if(x< -286.56&&z>=streetZ&&z<=-114.15)return lid
 if(x>=foot&&x<=streetX&&z<=streetZ)return datum
 if(x>=foot&&x<=streetX+2.18&&z<=-111.36){
  const f=Math.min(1,Math.max(0,(x-streetX)/2.18,(z-streetZ)/5.91))*Math.min(1,Math.max(0,(x-foot-.52)/1.37))
  return datum*(1-f)+y*f
 }
 return y
}
export function cornerWalls(box){
 const rect=(l,h,a,b)=>box((l+h)/2,(a+b)/2,h-l,b-a)
 rect(-295.36,-286.55,-128.1,-117.57)
 rect(-295.45,-286.48,-114.27,-114.07)
 rect(-286.78,-286.48,-117.62,-111.33)
 rect(-286.68,foot,-111.46,-111.25)
 rect(-286.59,-276.48,-127.99,-121.55)
 rect(-286.59,-286.32,-121.67,-117.47)
 rect(foot-.12,foot+.12,-121.78,-117.51)
 rect(heel-.19,foot,-117.69,-117.42)
 rect(heel-.08,foot,-114.54,-114.36)
 rect(heel-.09,foot,-111.66,-111.47)
 rect(foot-.13,streetX,-127.98,-126.99)
 bays(foot,streetX,streetDoors,(a,b)=>rect(a,b,streetZ-.1,streetZ+.12))
 bays(117.59,127.1,eastDoors,(a,b)=>rect(streetX-.1,streetX+.11,-b,-a))
 bays(-286.51,heel,lowerDoors,(a,b)=>rect(a,b,streetZ-.12,streetZ+.08))
 rect(heel-.05,foot,-117.72,-117.48)
 // Edge of the lower forecourt, set back from the stair nosings.
 rect(-281.98,-281.8,-117.58,-116.95)
 rect(-281.98,-281.8,-112,-111.35)
}
export function corner(g,{site,frame,line,level,shrub,orchard,hoops,paving}){
 const {block:B,bar:R,P}=site(g)
 const F=(x,z,a,b)=>frame(g,line([x,z],[x+a,z+b]),0)
 const S=F(0,streetZ,1,0),E=F(streetX,0,0,-1)
 const cube=(l,r,a,b,y,t,c,k='concrete')=>B((l+r)/2,(t+y)/2,(a+b)/2,r-l,t-y,b-a,c,k)
 function window(f,x,y,w,h,d,cols=3){
  // Pointed grey-stone reveals, transoms and mullions on the two
  // staggered side walls of the original library.
  const a=x-w/2,b=x+w/2
  f.b(x,y+h*.5,d-.115,w+.31,h+.32,.29,'#858276','stone')
  for(let j=0;j<cols;j++){
   const t=a+w*j/cols
   f.q(t,t+w/cols,y,y+h,d+.039,'#343f47',((Math.floor(x)+j+Math.round(y))%4===0)?'warmglass':'darkglass')
   f.b(t+w/cols*.5,y+h*.36,d+.088,.039,h*.71,.07,'#3a4647')
  }
  for(let j=0;j<=cols;j++){
   f.b(a+j*w/cols,y+h*.5,d+.104,j===0||j===cols?.18:.117,h+.14,.245,'#b2aa9c','stone')
  }
  f.b(x,y+h*.66,d+.11,w,.12,.213,sill,'stone')
  f.b(x,y-.047,d+.136,w+.45,.176,.36,'#bab4a7','stone')
  f.b(x,y+h+.078,d+.105,w+.4,.197,.263,'#b4ad9f','stone')
  for(const u of [a-.1,b+.1])for(let j=1;j<4;j++)f.b(u,y+h*j/4,d+.231,.18,.026,.026,'#79786e')
 }
 // The lateral elevations each have six openings in two rows. The
 // projecting west reading rooms have their own glazing and stone returns.
 for(const side of [-1,1]){
  const front=F(0,side>0?-156.73:-188.65,side,0)
  for(const x of [-329.48,-324.1,-318.72]){
   for(const [y,h] of [[90.16,2.77],[94.72,3.79]])window(front,x*side,y,2.36,h,.165)
  }
  for(const y of [89.57,94.20,101.49])front.b(-324*side,y,.123,17.72,.154,.38,'#bdb7ac','stone')
  for(const x of [-332.26,-326.8,-321.4,-316.05]){
   for(let i=0;i<5;i++)for(let j=0;j<3;j++)
    front.q(x*side-.73+i*.299,x*side-.439+i*.299,100.54+j*.29,100.826+j*.29,.179,(i+j)%2?'#878277':'#c3beb1','stone')
  }
  for(let j=0;j<24;j++)front.b(-332.34*side,88.6+.541*j,.176,j%2?.62:.89,.522,.25,j%3?'#aaa79b':'#c0bcb1','stone')
 }
 // Set the raised terrace over a masonry plinth. Keep its west end open.
 cube(-295.46,-286.56,-118.8,-114.15,85.02,lid,'#99978e','stone')
 cube(-295.44,-286.57,-117.58,-114.17,lid-.146,lid+.005,'#c5bdb0','pavers')
 cube(-295.53,-286.54,-129.03,streetZ-.13,86,108.64,'#dad6c8')
 for(let j=0;j<45;j++)S.q(-295.48,-286.56,88+j*.46,88.019+j*.46,-.099,'#bcb9ab')
 for(const u of [-292.37,-289.89,-287.63])for(let k=0;k<3;k++){
   const y=89.46+k*6.04
   S.b(u,y+2.31,-.083,.82,4.9,.137,'#a6a69d')
   S.q(u-.293,u+.293,y,y+4.64,.011,ink,'darkglass')
   for(let a of [-.347,.347])S.b(u+a,y+2.32,.028,.08,4.82,.177,sill)
 }
 // Interior of the folded curtain wall. Two flights are visible through the glazing.
 cube(-286.56,streetX,-128.41,-121.82,90.85,108.96,'#394552','metal')
 cube(-286.56,-274.94,-121.88,-118.64,90.86,108.99,'#354552','metal')
 cube(-286.59,streetX,-128.38,streetZ,108.96,109.42,'#cfcfc9')
 cube(-286.54,streetX,-127.12,streetZ,90.68,90.95,'#c7c6b9')
 for(let j=0;j<4;j++){
   const y=90.96+4.36*j,sgn=j%2?-1:1
   const point=(i,h)=>[-278.71+sgn*(i-11)*.401,y+i*.19+h,-118.156]
   for(let k=0;k<23;k++)B(...point(k,-.092),.411,.189,.765,'#889899')
   for(const d of [0,.75])R(point(0,d),point(22,d),.094,zinc)
   for(let k=0;k<=22;k+=2)R(point(k,0),point(k,.8),.041,zinc)
   B(-275.93,y+4.121,-120.23,3.11,.134,4.61,'#8f9e9e')
   B(-282.46,y+4.121,-120.23,3.51,.137,4.61,'#979f9f')
   B(-271.81,y+4.25,-122.4,1.98,.17,9.59,'#70848c')
   B(-272.93,y+3.91,-122.4,.13,.07,5.3,'#ffe6b5','light')
 }
 function glazing(f,l,h,n){
  const w=(h-l)/n
  for(let j=0;j<n;j++){
    const x=l+w*j
    f.q(x,x+w,90.87,108.94,0,'#3c6272','poolglass')
    f.b(x,99.89,.035,.062,18.1,.079,'#334e5b')
  }
  for(let i=0;i<=11;i++){
    const y=90.87+i*18.06/11
    f.b((l+h)/2,y,.075,h-l+.22,.085,.182,'#b6c5ca')
    f.b((l+h)/2,y-.047,.143,h-l+.23,.04,.063,'#72828d')
  }
  f.b((l+h)/2,109.13,.052,h-l+.19,.34,.247,'#e0e0da')
 }
 glazing(S,-286.54,streetX,7);glazing(E,117.59,127.11,4)
 // An L-shaped ground floor with no collision plane across any of the doors.
 cube(foot,streetX,-127.17,streetZ,86.68,datum,'#b9b09e','pavers')
 cube(foot-.16,foot,-127.18,streetZ,85,90.77,'#8f9797')
 cube(foot,streetX,-127.48,-127.05,86,90.78,'#847665','wood')
 for(let j=0;j<5;j++){
  B(-273.67,90.645,-118.45-j*1.82,3.52,.046,.114,'#fff0c7','light')
  for(let x of [-275.38,-271.95])B(x,90.47,-118.45-j*1.82,.066,.41,1.66,'#a6957c','wood')
 }
 function lobby(f,l,h,doors,Y,top){
  bays(l,h,doors,(a,b)=>{
   const n=Math.max(1,Math.round((b-a)/1.29))
   f.q(a,b,Y,top,.012,blue,'poolglass')
   for(let j=0;j<=n;j++)f.b(a+(b-a)*j/n,(Y+top)/2,.055,.072,top-Y,.137,zinc)
   for(let t of [Y+.16,Y+1.14,top-.062])f.b((a+b)/2,t,.032,b-a,.073,.106,zinc)
  })
  for(const x of doors){
   for(let s of [-1,1]){
    let t=x+s*doorWidth
    f.b(t,Y+1.29,.056,.112,2.58,.201,'#c7c0ab')
    f.b(t-s*.103,Y+1.268,-.458,.058,2.31,.982,blue,'poolglass')
    f.b(t-s*.103,Y+1.268,-.946,.088,2.38,.089,zinc)
    f.b(t-s*.197,Y+1.135,-.731,.056,.678,.065,'#d5c7a6')
    for(let y of [.078,2.409])f.b(t-s*.103,Y+y,-.46,.07,.114,1,zinc)
   }
   f.b(x,Y+2.515,.06,2.48,.141,.25,'#c7c0ab')
   f.q(x-doorWidth,x+doorWidth,Y+2.57,top,.025,'#364c51','darkglass')
   f.b(x,Y+.015,-.63,2.29,.03,1.17,'#354445','matte')
  }
 }
 lobby(E,117.59,127.12,eastDoors,datum,90.7)
 lobby(S,foot,streetX,streetDoors,datum,90.7)
 const sign=(f,l,h)=>{
   const m=(l+h)/2,w=h-l
   f.b(m,90.52,.143,w,.432,.291,ink)
   for(const [i,t] of ['IRVING K.','BARBER','LEARNING','CENTRE'].entries())f.s(t,m+(i-1.5)*w/4,90.529,.302,w/4+.02,.321,ink,'#f0eee1')
   f.b(m,90.89,.83,w+.25,.087,1.69,'#abc2c3','poolglass')
   f.b(m,90.89,1.65,w+.24,.095,.084,zinc)
   for(const x of [l+.09,m,h-.09])f.r([x,92.23,.11],[x,90.93,1.62],.044,zinc)
 }
 sign(S,foot,streetX+.09);sign(E,117.51,125.74)
 // The lower door sits behind a landing, with a low canopy above it.
 cube(-286.6,foot,-121.75,streetZ,low-.38,low,'#babab2','concrete')
 cube(-286.6,foot,-121.91,-121.59,low-.4,90.89,'#857b6a','wood')
 cube(-286.67,-286.47,-121.59,-111.35,low-.3,87.87,ash,'stone')
 cube(-286.55,foot,-121.6,-114.94,89.012,lid,'#9b9c96')
 cube(-286.58,foot,-121.6,streetZ,89.32,90.78,'#31414a','metal')
 lobby(S,-286.5,heel,lowerDoors,low,89.04)
 S.strip(heel,foot,low,89.02,3,0,blue,zinc,.68)
 S.strip(-286.5,foot,lid,90.76,5,.016,blue,zinc,.78)
 B(-284.16,88.935,-116.12,2.14,.057,.098,'#ffefc2','light')
 B(-284.16,88.103,streetZ+.05,2.54,.257,.106,ink)
 S.s('LOWER LEVEL',-284.16,88.103,.118,2.32,.218,ink)
 cube(-286.58,heel,streetZ,-111.32,low-.21,low,'#a9a698','pavers')
 cube(-286.62,foot,-111.4,-111.24,low-.4,87.76,ash,'stone')
 for(let i=0;i<steps;i++){
   const x=foot-(i+.5)*run,y=datum-(i+1)*drop
   cube(x-run/2,x+run/2,streetZ,-111.36,low-.31,y,'#b5afa4')
   B(x+.148,y-.022,-114.47,.078,.046,6.18,'#ded6c4')
 }
 function rail(x,z,y,X,Z,Y,n){
  const p=(j,h)=>[x+(X-x)*j/n,y+(Y-y)*j/n+h,z+(Z-z)*j/n]
  for(let h of [.51,.975])R(p(0,h),p(n,h),.055,zinc)
  for(let j=0;j<=n;j++)R(p(j,-.14),p(j,.98),.054,zinc)
 }
 for(const z of [-111.53,-114.45,-117.38]){
   rail(heel,z,low,foot,z,datum,5)
   rail(foot,z,datum,foot+.31,z,datum,1)
 }
 rail(-286.59,-114.25,lid,-295.35,-114.25,lid,6)
 rail(-286.59,-114.25,lid,-286.59,streetZ,lid,3)
 rail(-286.53,-111.32,87.77,foot,-111.32,87.77,7)
 // Crossfall toward East Mall. The street approach and collision sampler coincide.
 for(let x=foot;x< -268.61;x+=.5)for(let z=-127.1;z< -111.61;z+=.5){
   const p=(a,b)=>P(a,cornerHeight(a,b,level(g,a,b))-.006,b)
   g.quad([p(x,z),p(x,z+.5),p(x+.5,z+.5),p(x+.5,z)],'#baa798','pavers')
 }
 paving(g,-276.6,-259,-111.36,-102.81,'#baaa97','pavers',.057)
 for(let i=0;i<10;i++)shrub(g,-294.65+.75*i,-113.51,.63,.54,42+i)
 for(const [j,[x,z]] of [[-294.88,-108.52],[-305.6,-107.17],[-332.63,-119.74],[-340.17,-201.8],[-265.77,-137.31]].entries())orchard(g,x,z,76+j)
 hoops(g,line([-339,-108.4],[-338,-108.4]),.12,6,0)
}
