import {cornerWalls,cornerHeight,corner} from './library20.js'
// Campus axes. The south and southwest thresholds, book hall, terrace
// and both stairs share one floor definition. All dimensions are estimates.
const floor=89.29,limestone='#d6d2c4',edge='#bfc7c5',shadow='#566370',bronze='#30434e',glint='#c6d0d2',glass='#46677b'
const sw=-321.35,south=-117.6,westDoors=[-143.7,-136.45],southDoors=[-316.5,-310.2,-302.5]
const treads=[
 // centre of first edge on the terrace, outward unit vector, half-width, number of treads
 [-324.9,-132.45,-1,0,4.44,5],
 [-313.68,-114.15,0,1,4.22,7]
]
const pitch=.39
// Recess the old, uninterrupted perimeter on the two modern wings.
// The existing west stone library, east door and their stairs keep their feet.
export function insetWing(x,z){
 if(z> -152.4){
  if(x< -313.8)x=-313.8+(x+313.8)*.038
  if(z> -128.4)z=-128.4+(z+128.4)*.035
 }
 if(z< -193.8){
  if(x< -316)x=-316+(x+316)*.08
  if(z< -235.4)z=-235.4+(z+235.4)*.115
 }
 return [x,z]
}
export function libraryLevel(x,z,y){
 if(x>=-295.41)return cornerHeight(x,z,y)
 if(x< -328||x> -294.5||z< -153||z> -110)return y
 if((x>=-324.9&&x<=-313.5&&z>=-152.25&&z<=-114.15)||
    (x>=-323.9&&x<=-295&&z>=-128.04&&z<=-114.15))return floor
 for(const [a,b,c,d,w,n] of treads){
  const u=(x-a)*c+(z-b)*d,k=(x-a)*d-(z-b)*c
  if(u>=0&&u<n*pitch&&Math.abs(k)<=w)return floor-(n===7?.163:.116)*(1+Math.floor(u/pitch))
 }
 return y
}
const intervals=(lo,hi,doors,cb)=>{
 let a=lo
 for(const x of doors){cb(a,x-1.12);a=x+1.12}
 cb(a,hi)
}
const seats=[[-323.51,-148.96],[-323.51,-140.4],[-323.51,-122.4],[-305.96,-115.67],[-298.06,-115.67]]
// Along each arm of the reading hall. Leave an aisle on both sides and a
// clear crossing opposite each of the five terrace doors.
const study=[[-318.12,-148.6],[-318.12,-140.08],[-318.12,-132.62],[-318.12,-125.05],
 [-313.48,-122.04,true],[-306.42,-122.04,true],[-298.57,-122.04,true]]
export function libraryWalls(box){
 function rect(l,h,a,b){box((h+l)/2,(b+a)/2,h-l,b-a)}
 intervals(-152.3,south,westDoors,(l,h)=>rect(sw-.17,sw+.16,l,h))
 intervals(sw,-295.25,southDoors,(l,h)=>rect(l,h,south-.15,south+.16))
 rect(-314.73,-313.4,-152.5,-127.95);rect(-314.35,-295,-128.14,-127.23)
 for(const [x,z,across] of study)box(x,z,across?3.1:2.62,across?2.62:3.1)
 for(const z of westDoors)for(const k of [-1,1])box(sw-.5,z+k*1.045,1.02,.16)
 for(const x of southDoors)for(const k of [-1,1])box(x+k*1.045,south+.5,.16,1.02)
 rect(-321.55,-313.5,-152.42,-152.05);rect(-295.6,-295.05,-128,-117.58)
 rect(-324.9,sw,-152.31,-152.04);rect(-295.66,-295.25,south,south+.13)
 rect(-324.94,-324.67,-152.31,-136.89);rect(-324.94,-324.67,-128.01,-114.1)
 rect(-325,-317.9,-114.33,-114.09);rect(-309.46,-295.26,-114.33,-114.09)
 for(const [x,z,c,d,w,n] of treads)for(const sign of [-1,1]){
  box(x+d*sign*(w-.23)+c*n*pitch/2,z+c*sign*(w-.23)+d*n*pitch/2,.14+Math.abs(c)*n*pitch,.14+Math.abs(d)*n*pitch)
 }
 for(const [x,z] of seats)box(x,z,1.28,1.22)
 rect(-320.6,-315.32,-241.95,-194.11)
 for(let j=0;j<4;j++)rect(-322.12,-320.35,-230.55+j*9.13,-223.58+j*9.13)
 rect(-320.3,-276.05,-242,-233.42);rect(-306.1,-287.35,-251.17,-241.88)
 rect(-286.12,-277.8,-250.14,-241.7)
 cornerWalls(box)
}
export function irvingWings(g,{site,frame,line,level,shrub,paving,hoops,orchard}){
 const {block:B,bar:R,P}=site(g)
 const front=(x,z,dirX,dirZ)=>frame(g,line([x,z],[x+dirX,z+dirZ]),0)
 const W=front(sw,0,0,1),S=front(0,south,1,0),N=front(0,-241.92,-1,0),NW=front(-320.47,0,0,1)
 const tints=['#405a6c','#49677a','#4f6b7c','#3b576b','#506e80','#486577']
 function mass(f,l,r,lo,hi,d,depth,col=limestone,mat='concrete'){
  f.b((l+r)/2,(lo+hi)/2,d-depth/2,r-l,hi-lo,depth,col,mat)
 }
 // Thin mortar beds and staggered joints on the pale blockwork.
 function ashlar(f,l,r,lo,hi,d,depth,cuts=[],colour=limestone){
  mass(f,l,r,lo,hi,d,depth,colour)
  const mid=(l+r)/2
  f.b(mid,hi+.04,d-depth/2,r-l+.1,.13,depth+.16,edge)
  for(let i=1;lo+i*.438<hi;i++){
   let y=lo+i*.438
   f.q(l,r,y-.016,y+.016,d+.027,'#aca79a')
   for(let k=l+1.45-(i%2)*.73;k<r;k+=1.45)f.q(k-.01,k+.01,y-.438,y,d+.031,'#b8b4ab')
  }
  for(const x of cuts){
   const u=Math.max(89.6,lo+.22)
   for(let j=0;j<3;j++){
    const y=u+j*(hi-u)/3,h=(hi-u)/3-1.06
    if(h<.2)continue
    f.b(x,y+h/2,d+.05,.84,h,.094,'#858b87')
    f.q(x-.299,x+.299,y+.09,y+h-.072,d+.104,glass,'darkglass')
    f.b(x+.344,y+h/2,d+.134,.07,h,.29,edge)
    f.b(x,y+h,d+.097,.89,.096,.26,'#c9c6b9')
   }
  }
 }
 function lantern(f,l,r,lo,hi,d,cols,rows,depth=1.55,fin=.26){
  const w=(r-l)/cols,h=(hi-lo)/rows,mid=(l+r)/2
  mass(f,l,r,lo,hi,d-.045,depth,bronze,'metal')
  for(let j=0;j<rows;j++){
   const y=lo+j*h
   for(let i=0;i<cols;i++){
    const x=l+w*i
    f.q(x,x+w,y,y+h,d,tints[(i*7+3*j+i*j)%6],((Math.floor(i/2)*3+5*j+Math.floor(Math.abs(l)))%10<6)?'warmglass':(i+j)%2?'glass':'darkglass')
   }
   f.b(mid,y,d+.072,r-l+.08,.081,.15,glint)
   if(j>0&&fin>.16)f.b(mid,y+.095,d+.165,r-l+.08,.122,.37,'#91aeb2')
  }
  for(let j=0;j<=cols;j++){
   const x=l+w*j
   f.b(x,(lo+hi)/2,d+fin/2,.078,hi-lo,fin,'#abbcbe')
   f.b(x,(lo+hi)/2,d+fin,.042,hi-lo,.065,'#dee1d8')
  }
  for(let k of [lo,hi])f.b(mid,k,d-.48,r-l+.15,.153,1.72,edge)
  for(let i of [-1,1]){
   const t=mid+i*((r-l)*.5+.027)
   f.b(t,(lo+hi)/2,d-.64,.084,hi-lo,1.4,glass,'darkglass')
   for(let k=0;k<=rows;k++)f.b(t,lo+k*h,d-.64,.156,.093,1.41,edge)
  }
 }
 // Three slit windows mark the turning block between the glazed reading rooms.
 ashlar(W,-131.24,-117.55,92.5,108.47,0,7.72,[-128.05,-124.76,-121.47])
 ashlar(S,-321.34,-313.65,92.5,108.48,.024,9.08,[-316.18])
 mass(W,-152.26,-131.24,93.05,108.15,-.18,8.06)
 lantern(W,-151.66,-131.29,93.27,108.89,1.16,12,5,1.52)
 mass(S,-313.65,-295.53,93.02,108.21,-.1,10.7)
 lantern(S,-313.54,-295.61,93.31,108.68,1.06,11,5)
 corner(g,{site,frame,line,level,shrub,paving,hoops,orchard})
 for(const k of [-1,1])for(const j of [-1,1]){
  B(-295.2+k*.6,87.437,-251.54+j*.24,.49,1.4,.43,'#2e4662')
 }
 // Four separate glass oriels on the north lawn side.
 ashlar(NW,-242,-194.08,85.6,107.94,0,5.2,[-239.84,-236.84,-233.84])
 for(let j=0;j<4;j++)lantern(NW,-230.54+9.13*j,-223.65+9.13*j,89.42,108.87,1.54,4,7,1.61,.245)
 ashlar(N,306.01,320.48,85.63,108.04,0,8.47,[315.98])
 ashlar(N,272.82,278.07,85.86,108.05,0,9.41,[275.54])
 mass(N,278.04,286.25,85.67,109.71,8.1,16.59,'#b8c3c8','metal')
 mass(N,286.2,306.11,85.72,108.46,.22,9.06,shadow)
 mass(N,287.47,306.09,85.65,109.03,9.19,10.33,'#b9c4c9','metal')
 for(let j=0;j<12;j++)N.q(287.49,306.1,88.33+1.79*j,88.35+1.79*j,9.22,'#809097')
 lantern(N,287.51,306.09,94.72,109.13,9.58,9,6,.68,.106)
 lantern(N,278.04,286.14,93.43,109.83,8.44,5,7,.52,.091)
 mass(N,278,306.06,85.6,90.38,9.29,1.42,'#979b98','stone')
 for(const x of [282,285,288,291,294,297,300,303])N.strip(x-.62,x+.62,87.55,89.41,1,9.36,glass,edge,0)
 B(-306.091,87.495,-246.54,.13,5.88,9.113,'#878882','stone')
 for(let k=0;k<9;k++)B(-306.182,87.35+k*.375,-246.54,.051,.024,9.16,'#767771')
 for(const x of [286.23,306.14]){
  for(let j=0;j<11;j++)B(-x,90.86+1.71*j,-246.49,.13,.066,9.33,'#879597')
 }
 // West and south openings lead into the same walkable ground-floor hall.
 // A single double-sided pane per opening. The strip helper used upstairs
 // paints a virtual room and writes depth, even when viewed from inside.
 function pane(f,a,b,lo,hi,count){
  const w=(b-a)/count
  f.q(a,b,lo,hi,.011,'#91afbc','poolglass')
  for(let i=0;i<=count;i++)f.b(a+i*w,(lo+hi)/2,.018,.063,hi-lo,.142,bronze)
  for(const y of [lo,hi])f.b((a+b)/2,y,.02,b-a,.067,.163,edge)
 }
 function lobby(f,l,r,doors){
  const deck=floor
  mass(f,l,r,92.52,93.24,.05,.51,limestone)
  intervals(l,r,doors,(a,b)=>{
   pane(f,a,b,deck+.22,92.52,Math.max(1,Math.round((b-a)/1.78)))
   f.b((a+b)/2,deck+2.57,.018,b-a,.064,.143,bronze)
   f.b((a+b)/2,deck+.11,.016,b-a,.22,.202,'#59686b')
  })
  for(const x of doors){
   for(const dir of [-1,1]){
    const u=x+dir*1.115
    f.b(u,deck+1.33,.005,.119,2.68,.234,edge)
    // Folded-out glass leaves with narrow metal rails and paired pulls.
    const p=(y,d)=>f.P(u-dir*.064,deck+y,d)
    g.quad([p(.114,.03),p(.114,.966),p(2.46,.966),p(2.46,.03)],'#97b3bb','poolglass')
    for(let a of [.115,2.464])f.b(u-dir*.064,deck+a,.49,.086,.109,1,glint)
    f.b(u-dir*.064,deck+1.29,.966,.094,2.44,.091,edge)
    f.b(u-dir*.188,deck+1.18,.801,.046,.65,.052,'#e1d1ab')
    f.b(u-dir*.121,deck+1.05,.512,.055,.049,.91,edge)
   }
   pane(f,x-1.09,x+1.09,deck+2.58,92.52,2)
   f.b(x,deck+2.57,.013,2.46,.116,.259,glint)
   f.b(x,deck+.02,-.61,2.04,.025,1.26,'#3b4544','matte')
   f.b(x,deck+2.445,-.056,.35,.115,.072,'#c5f9ca','light')
  }
 }
 lobby(W,-152.28,-131.24,westDoors)
 lobby(S,sw,-295.41,southDoors)
 // Cut the three lower slit windows all the way through the return wall.
 let last=-131.24
 for(const x of [-128.05,-124.76,-121.47]){
  ashlar(W,last,x-.35,88.65,92.52,.064,.29)
  mass(W,x-.35,x+.35,88.65,89.96,.064,.29)
  mass(W,x-.35,x+.35,92,92.52,.064,.29)
  pane(W,x-.35,x+.35,89.96,92,1)
  last=x+.35
 }
 ashlar(W,last,-117.61,88.65,92.52,.064,.29)
 B(-319.32,floor-.21,-133.23,11.16,.42,37.96,'#b5b4a9','pavers')
 B(-304.52,floor-.21,-121.06,18.45,.42,13.82,'#b5b4a9','pavers')
 for(const [x,z,w,d] of [[-317.45,-134.92,7.8,34.64],[-304.48,-122.87,18.14,10.54]]){
  B(x,93.074,z,w,.448,d,'#eee9db','concrete')
  B(x,floor-.016,z,w,.056,d,'#cba478','wood')
 }
 B(-317.54,90.71,-152.26,8.1,5.52,.46,limestone,'stone')
 B(-295.41,90.51,-122.85,.31,5.38,10.61,limestone,'stone')
 const books=['#974d39','#355667','#557569','#c29b60','#b08359','#84454a','#c5b8a1','#394651','#678497']
 for(const [f,lo,hi] of [[front(-314.3,0,0,1),-151.86,-128.06],[front(0,-127.67,1,0),-314.34,-295.57]]){
  mass(f,lo,hi,89.04,93.99,-.18,.655,'#dcc9a9','wood')
  mass(f,lo,hi,89.31,92.04,-.12,.08,'#64422a','wood')
  f.b((lo+hi)/2,89.37,.076,hi-lo,.132,.34,'#523728','wood')
  f.b((lo+hi)/2,92.04,.086,hi-lo,.115,.62,'#b8824e','wood')
  f.b((lo+hi)/2,92.118,.321,hi-lo,.034,.075,'#ffe3ad','light')
  const n=Math.ceil((hi-lo)/2.9)
  const mobile=globalThis.__ubcMobile
  f.b(hi-.035,90.705,.054,.07,2.62,.47,'#b88554','wood')
  for(let i=0;i<n;i++){
   const w=(hi-lo)/n,a=lo+i*w
   for(let j=0;j<3;j++)f.b(a+.032+(w-.064)*j/3,90.705,.054,.057,2.62,.47,'#c39767','wood')
   for(let j=0;j<7;j++){
    const y=89.45+j*.362
    f.b(a+w/2,y,.064,w-.073,.037,.42,'#c29059','wood')
    for(let k=0;k<3;k++){
     const seed=i*71+j*29+k*13,u=a+.065+(w-.064)*k/3,span=(w-.064)/3-.067
     const split=mobile?span:span*(.45+.14*Math.sin(seed))
     for(let m=0;m<(mobile?1:2);m++){
      const t=seed+m*31,h=.219+.094*Math.abs(Math.sin(t*2.14))
      const l=m?u+split:u,r=m?u+span:u+split
      // Volumes grouped by depth and height. The wall shader breaks each
      // binding run into narrow spines with distinct cloth and shelfmarks.
      f.b((l+r)/2,y+h/2+.019,.068+.018*Math.sin(t),r-l-.009,h,.283,books[(t*t+3*t+i)%books.length],'matte')
     }
    }
   }
  }
 }
 for(const [index,[x,z,across]] of study.entries()){
  const desk=front(x,z,across?1:0,across?0:1)
  const b=(u,h,v,...args)=>desk.b(u,floor+h,v,...args)
  const oak='#d09b62',steel='#36444a',seat=index%3===2?'#986448':'#296366'
  b(0,.749,0,3.06,.068,1.26,oak,'wood')
  b(0,.671,0,2.71,.103,1.02,'#905c36','wood')
  for(const s of [-1,1]){
   b(s*1.23,.364,0,.103,.71,1.05,steel)
   b(s*1.23,.059,0,.21,.08,1.08,steel)
   for(const t of [-1,1]){
    const u=.734*s,v=t*(.858+.084*Math.sin(index*4+t+3*s))
    b(u,.467,v,.476,.077,.46,seat,'matte')
    b(u,.727,v+t*.214,.476,.332,.055,seat,'matte')
    for(const side of [-1,1]){
     b(u+.193*side,.307,v+t*.194,.035,.582,.035,steel)
     b(u+.193*side,.22,v-t*.188,.035,.45,.035,steel)
    }
   }
   b(s*1.07,1.014,0,.03,.468,.03,steel)
   b(s*1.07,3.072,0,.019,.956,.019,steel)
  }
  b(0,1.246,0,2.33,.047,.12,steel)
  b(0,1.214,0,2.29,.023,.106,'#ffedbf','light')
  b(0,2.631,0,2.85,.098,.264,'#485760')
  b(0,2.574,0,2.79,.038,.227,'#fff1cd','light')
  const side=index%2?1:-1
  b(-.769,.801,side*.34,.386,.035,.258,books[index],'matte')
  b(-.731,.832,side*.35,.311,.027,.214,'#f7ecd3','matte')
  b(.632,.794,-side*.36,.372,.02,.238,edge)
  b(.632,.918,-side*.238,.374,.253,.018,steel)
  b(.632,.921,-side*.251,.341,.216,.007,'#638ca0','light')
 }
 // Glazed balustrade and return at the southwest turn.
 function guard(x,z,X,Z){
  const n=Math.ceil(Math.hypot(X-x,Z-z)/1.83),a=(X-x)/n,b=(Z-z)/n
  B((x+X)/2,floor-.74,(z+Z)/2,Math.abs(X-x)+.113,1.53,Math.abs(Z-z)+.113,'#939489','stone')
  R([x,floor+1.034,z],[X,floor+1.034,Z],.065,edge)
  for(let i=0;i<=n;i++){
   B(x+i*a,floor+.52,z+i*b,.049,1.029,.049,edge)
   if(i<n){
    const p=(k,h)=>P(x+k*a,floor+h,z+k*b)
    g.quad([p(i,.11),p(i+1,.11),p(i+1,.99),p(i,.99)],'#708a91','poolglass')
   }
  }
 }
 guard(-324.84,-152.15,-324.84,-136.89);guard(-324.84,-128.01,-324.84,-114.21)
 guard(-324.84,-114.21,-317.9,-114.21);guard(-309.46,-114.21,-295.41,-114.21)
 guard(-324.84,-152.15,sw,-152.15)
 for(const [x,z,c,d,w,n] of treads){
  const rise=n===7?.163:.116
  for(let j=0;j<n;j++){
   const u=(j+.5)*pitch
   B(x+c*u,floor-rise*(j+1)-.57,z+d*u,Math.abs(c)*pitch+Math.abs(d)*2*w,1.14,Math.abs(c)*2*w+Math.abs(d)*pitch,'#b9b3a6','concrete')
   B(x+c*(u+.17),floor-rise*(j+1)-.022,z+d*(u+.17),Math.abs(c)*.059+Math.abs(d)*2*w,.046,Math.abs(c)*2*w+Math.abs(d)*.059,'#dedacf')
  }
  for(let sign of [-1,1]){
   const a=x+sign*d*(w-.23),b=z+sign*c*(w-.23),p=(v,h)=>[a+c*v*pitch,floor+.962-v*rise+h,b+d*v*pitch]
   R(p(0,0),p(n,0),.062,glint)
   for(let k of [0,n*.5,n])R(p(k,0),p(k,-1.14),.058,glint)
  }
 }
 for(const [x,z] of seats){
  const green='#96b33c'
  B(x,floor+.74,z,.67,.038,.65,green);B(x,floor+.37,z,.067,.74,.067,green)
  for(let dir of [-1,1]){
   const u=x+(x< -322?0:dir*.642),v=z+(x< -322?dir*.642:0)
   B(u,floor+.436,v,.432,.042,.422,green)
   B(u+(u-x)*.31,floor+.731,v+(v-z)*.31,x< -322?.433:.042,.168,x< -322?.042:.419,green)
   for(let k of [-1,1])for(let j of [-1,1])B(u+k*.181,floor+.223,v+j*.17,.029,.462,.028,green)
  }
 }
 paving(g,-317.9,-309.45,-111.4,-104.04,'#b6ab9a','pavers',.085)
 paving(g,-343,-326.85,-136.89,-128.05,'#b6ab9a','pavers',.09)
 for(let j=0;j<15;j++)shrub(g,-308.57+j*.87,-113.33,.55,.55,j+20)
}
