import {irvingWings,libraryLevel,libraryWalls} from './irving19.js'
// Local site upgrades in the campus survey frame. The footprint data fixes the
// street lines. Vertical dimensions and subdivisions are photo estimates.
export function district18({site,level,xy,line,wmShell,wmMarker,garden,hoops,shrub,grasses,frame,paving,orchard,car}){
 const pearl='#e3e6df',white='#eceee9',mint='#789688',ivy='#315947',silver='#b9c4c6',lead='#3c474b',
       grey='#858781',iron='#394145',navy='#0e3364',pale='#d4d1c7',soil='#605647',sand='#b6afa1'
 const mix=(a,b,t)=>a+(b-a)*Math.min(1,Math.max(0,t))
 const lawnTrees=[[-186.64,-180.8],[-183.04,-169.38],[-179.3,-174.6],[-178.33,-186.13],[-169.9,-177.2],[-172.02,-162.45],
  [-198.3,-165.05],[-201.48,-184.8],[-208.21,-162.84],[-210.77,-186.52],[-225.55,-164.85],[-232.54,-188.52]]
 const seats=[-201.1,-210.4,-219.5,-228.7,-237.1]
 function irving(g){
  irvingWings(g,{site,frame,line,level,shrub,paving,hoops,orchard})
  // Recess the old east elevation in loadSiteModel. This skin ties back to
  // that line. Historic windows on the Main Mall side are untouched.
  const e=line([-269.8,-173.35],[-269.8,-174.35]),{q,b,r,s,strip}=frame(g,e,0)
  const pearl='#d9d8cc',stone='#d2d0c3',glint='#bac6ca',steel='#293945',base=86.666
  const backdrop=(l,h,d,Y,color,kind='metal')=>{
   const depth=5.85+d
   b((l+h)/2,(83+Y)/2,d-depth/2,h-l,Y-83,depth,color,kind)
   b((l+h)/2,Y,d-depth/2,h-l+.09,.175,depth+.15,'#caccc5')
  }
  const grid=(l,h,d,Y,top,n,m,central=false)=>{
   const w=(h-l)/n,dh=(top-Y)/m,c=(h+l)/2,mat=central?steel:glint
   for(let j=0;j<m;j++){
    for(let k=0;k<n;k++){
     const a=l+k*w,t=Y+j*dh,p=(3*j+k*k+j*k)%5
     const tint=central?['#3b6078','#35566e','#385e77','#476c80','#43677d']:['#5a7685','#536d7c','#607c8c','#526e7f','#4c6878']
     q(a,a+w,t,t+dh,d,tint[p],(Math.floor(k/2)+Math.floor(j/2)*3+n)%5<3?'warmglass':'darkglass')
    }
    b(c,Y+dh*j,d+.048,h-l,central?.054:.088,.119,mat)
   }
   for(let k=0;k<=n;k++)b(l+k*w,(Y+top)/2,d+.066,central?.061:.104,top-Y+.1,.145,mat)
   for(let x of [l,h])b(x,(Y+top)/2,d-.104,central?.256:.178,top-Y+.31,.529,pearl)
   b(c,top+.047,d-.006,h-l+.235,.213,.379,pearl)
   b(c,Y-.045,d-.056,h-l+.244,.138,.292,steel)
  }
  // Two sets of recessed paired doors under the high centre curtain wall.
  backdrop(-7.94,7.94,-.51,111.09,steel)
  strip(-7.84,7.84,base-.95,91.56,14,-.355,'#344a55',steel,.798)
  b(0,101.18,-.082,15.79,19.41,.72,steel)
  grid(-7.83,7.83,.296,91.5,111.13,10,9,true)
  b(0,91.42,-.14,15.86,.16,1.12,'#222c31')
  for(let t of [-5.9,-3,0,3,5.9])b(t,91.327,-.08,.72,.038,.14,'#ffe9c2','light')
  for(const a of [-1.68,1.68]){
   for(const d of [-1,1]){
    const m=a+d*.64
    b(m,base+1.26,-.206,1.28,2.81,.18,'#818e8d')
    q(m-.55,m+.55,base+.16,base+2.57,-.092,'#425963','darkglass')
    b(m,base+.15,-.056,1.18,.14,.095,glint)
    b(a+d*.159,base+1.18,.005,.047,.68,.073,'#e1ccb0')
    b(a+d*1.35,base+1.28,-.14,.102,2.94,.21,glint)
   }
   b(a,base+2.82,-.119,2.85,.176,.25,glint)
  }
  b(0,90.79,-.159,15.6,.18,.25,'#969e98')
  for (const [i,text] of ['IRVING K.','BARBER','LEARNING','CENTRE'].entries())
   s(text,(i-1.5)*2.52,90.315,-.055,2.528,.575,'#26353b','#f1efe3')
  const visor=(l,h,d)=>{
   const w=h-l,c=(h+l)/2,n=Math.ceil(w/2)
   b(c,90.67,d+.773,w,.068,1.59,'#bbcfd3','poolglass')
   b(c,90.62,d+1.55,w,.087,.082,'#95a6a9')
   for(let j=0;j<=n;j++){
    const x=l+w*j/n
    b(x,90.6,d+.739,.084,.137,1.56,glint)
    r([x,90.67,d+1.46],[x,91.65,d+.096],.039,silver)
   }
  }
  for(const [l,h] of [[-15.06,-7.94],[7.94,15.06]]){
   backdrop(l,h,-1.42,106.01,stone,'concrete')
   grid(l+.08,h-.08,-1.25,91.4,106.11,4,7)
   strip(l+.03,h-.03,90.16,90.97,4,-1.29,'#596971',glint,0)
   visor(l,h,-1.18)
  }
  const pier=(l,h,d)=>{
   const w=h-l,c=(l+h)/2
   backdrop(l,h,d,108.36,stone,'concrete')
   for(let j=0;j<45;j++)q(l,h,85+j*.51,85+j*.51+.019,d+.021,'#a8a79c')
   for(let j=1;j<w/2;j++)q(l+2*j-.017,l+2*j,85,108.22,d+.029,'#b9b7aa')
   for(const y of [88.45,92.96,97.21,101.46,105.71]){
    b(c,y,d+.046,w*.665,.721,.091,'#979689')
    q(c-w*.318,c+w*.318,y-.258,y+.277,d+.112,'#405461','darkglass')
    for(let i=-1;i<=1;i++)b(c+w*i*.159,y,d+.153,.062,.54,.124,'#737f7d')
    b(c,y-.323,d+.13,w*.66,.115,.24,pearl)
   }
   visor(l,h,d+.028)
  }
  pier(-27.86,-15.06,-2.54);pier(15.06,23.18,-2.83)
  for(const [l,h,d,n] of [[-46.24,-41.54,-2.42,3],[-41.54,-27.86,-.88,8],[23.18,29.45,-1.71,4],[29.45,32.32,-3.16,2],[32.32,38.75,-1.76,4],[38.75,41.27,-3.19,2],[41.27,47.77,-1.79,4],[47.77,50.58,-3.26,2],[50.58,56.96,-1.97,4],[56.96,59.61,-3.28,2],[59.61,65.98,-2,4],[65.98,69.84,-3.34,2]]){
   if(n===2||l===-46.24){pier(l,h,d);continue}
   backdrop(l,h,d-.109,108.33,pearl,'concrete')
   grid(l+.06,h-.06,d+.08,91.26,108.26,n,8)
   strip(l+.14,h-.14,90.26,90.97,n,d,'#395061',glint,0)
   const y=level(g,-271,-173.35-(l+h)*.5)
   strip(l+.36,h-.36,y+1.06,y+2.3,Math.max(2,n-1),d,'#57707b',silver,0)
   visor(l,h,d)
  }
  paving(g,-269.7,-253.3,-180.4,-166.75,'#b7b2a8','pavers',.12)
  hoops(g,e,-29,10,5.09);hoops(g,e,25.4,7,5.11)
  for(const z of seats){
   const t=-z-173.35,y=level(g,-270.49,z)
   for(let j=0;j<4;j++)b(t,y+.516,-.85+j*.142,2.36,.079,.126,'#a77c58','wood')
   for(let j=0;j<3;j++)b(t,y+.683+j*.151,-.92,2.36,.128,.064,'#ad815c','wood')
   for(const d of [-.869,.869]){
    b(t+d,y+.524,-.967,.066,1.09,.078,lead);b(t+d,y+.26,-.433,.069,.54,.087,lead)
   }
  }
  for(const [i,[x,z]] of lawnTrees.entries())orchard(g,x,z,38+i)
  wmMarker(g,-259.27,-184.2,1,'Irving K. Barber','Learning Centre')
  const {block:B}=site(g)
  for(const side of [-1,1]){
   for(let i=0;i<5;i++){
    const x=-253.9-2.76*i,z=-173.35+side*6.15,y=level(g,x,z)
    B(x,y+.44,z,.153,.873,.153,iron);B(x,y+.8,z,.164,.122,.164,white,'light')
   }
   for(let i=0;i<12;i++){
    const z=-173.35+side*(7.12+.71*i),x=-259.7+.24*Math.sin(i),y=level(g,x,z)
    shrub(g,x,z,.68,.41,i)
    if(i<6)for(let j=0;j<5;j++)B(x+.38*Math.cos(j*1.25),y+.41+.075*Math.cos(j+i),z+.29*Math.sin(j*1.25),.185,.116,.168,['#dd8fa0','#e8a6ab','#b76178'][j%3],'matte')
   }
  }
 }
 function grade(x,z,y){
  if(x> -329&&x< -268&&z> -154&&z< -109)return libraryLevel(x,z,y)
  return y
 }
 function blocks(id,box){
  if(id===10080){
   libraryWalls(box)
   for(const [x,z] of lawnTrees)box(x,z,.45,.45)
   for(let z of seats)box(-270.49,z,.68,2.39)
  }
 }
 return {irving,grade,blocks}
}
