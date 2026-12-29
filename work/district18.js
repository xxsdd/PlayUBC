import {undergrowth} from './trees19.js'
import {irvingWings,libraryLevel,libraryWalls} from './irving19.js'
// Local site upgrades in the campus survey frame. The footprint data fixes the
// street lines. Vertical dimensions and subdivisions are photo estimates.
export function district18({site,level,xy,line,wmShell,wmMarker,garden,hoops,shrub,grasses,frame,paving,orchard,car}){
 const pearl='#e3e6df',white='#eceee9',mint='#789688',ivy='#315947',silver='#b9c4c6',lead='#3c474b',
       grey='#858781',iron='#394145',navy='#0e3364',pale='#d4d1c7',soil='#605647',sand='#b6afa1'
 const mix=(a,b,t)=>a+(b-a)*Math.min(1,Math.max(0,t))
 const usbRail=[[322.5,353.1],[362.9,428.68],[435.7,446.9]]
 const vans=[[-642,459],[-642,462.1],[-642,471.4],[-642,477.6],[-628.2,459],[-628.2,465.2],[-628.2,471.4]]
 function services(g,bld){
  // Shallow green-framed glazing above an exposed buff brick service level.
  const es=wmShell(g,bld,93.32,'#ae8c72','brick','#99a19e')
  for(const [i,e] of es.entries()){
   const L=e.L,street=[1,18,21].includes(i),end=i===1
   const {q,b,r,s,strip}=frame(g,e,0),t=93.42
   b(L/2,t-.5,.154,L+.06,1.1,.46,pearl,'concrete')
   b(L/2,t+.07,.14,L+.09,.1,.56,'#afb6ae')
   b(L/2,t-4,.16,L+.06,1.14,.44,pearl,'concrete')
   if(L<4){q(0,L,t-3.6,t-1,.08,pearl);continue}
   const count=Math.max(1,Math.round(L/7.73)),step=L/count
   for(let j=0;j<count;j++){
    const a=j*step,c=a+step/2,lo=a+.18,hi=a+step-.18
    if(street){
     const n=6
     q(lo,hi,t-3.48,t-1,.12,'#6e9287','darkglass')
     for(let k=0;k<n;k++){
      const l=lo+k*(hi-lo)/n,h=lo+(k+1)*(hi-lo)/n
      q(l,h,t-3.42,t-1.04,.135,['#53766c','#638375','#3e5c56','#83a296','#4a6760'][(j*3+k)%5],'glass')
      b(l,t-2.24,.2,.067,2.45,.124,mint)
      if((k+2*j)%3===1){
       for(let f=0;f<7;f++)b(l+.085+f*(h-l)/7,t-2.17,.194,.043,2.13,.055,'#9aada0')
      }else b((l+h)/2,t-(k%3?2.82:1.56),.22,h-l,.069,.1,mint)
     }
     for(let h of [t-3.43,t-1.08])b(c,h,.218,hi-lo,.084,.17,mint)
     const y=level(g,i===21?-670:-667,(end?353.4:i===21?427.7:475.9)-c)
     if(!end&&((i===21&&j===4)||(i===18&&j===2))){
      b(c,y+1.15,.12,1.89,2.48,.18,'#a5aaa2')
      for(let sign of [-1,1]){
       b(c+sign*.445,y+1.135,.24,.865,2.36,.11,pearl)
       b(c+sign*.092,y+1.1,.322,.036,.23,.05,iron)
       b(c+sign*2.26,y+1.23,.048,2.11,1.58,.094,'#575f5f')
       for(let k=0;k<9;k++)b(c+sign*2.26,y+.48+k*.183,.146,2.15,.103,.174,'#c4c2b8')
      }
      s('SERVICE',c+.44,y+1.54,.303,.45,.13,'#81382c')
     }else{
      if(!end)b(c,t-5.69,.059,step,.175,.07,'#867b6c')
      for(let k=0;k<(end?3:4);k++){
       const x=a+step*(k+.5)/(end?3:4),w=end?.7:.326,h=end?1.61:.615
       const yc=end?t-6.08:t-5.74
       b(x,yc,.066,2*w+.15,h+.138,.118,'#49675e')
       q(x-w,x+w,yc-h/2,yc+h/2,.137,end?'#7e9a8b':'#405f55','darkglass')
       if(end)b(x,yc,.17,.058,h,.064,mint)
      }
     }
     if(j===1||j===count-2){
      for(const dir of [-1,1])r([c+dir*step*.45,y-.06,.46],[c-dir*step*.45,t-.91,.46],.142,ivy)
      b(c,t-3.99,.475,.53,.52,.103,ivy)
     }
    }else if(step>3.8){
     strip(lo,hi,t-3.43,t-1.04,Math.ceil(step/1.5),.121,'#5d7974',mint,.31)
     if(!(j%2))strip(c-1.14,c+1.14,t-6.54,t-5.34,2,.094,'#516569',ivy,0)
    }
    b(a+.06,t-4.6,.21,.29,9.23,.46,pearl,'concrete')
   }
   b(L-.072,t-4.55,.18,.24,9.09,.47,pearl)
   if(street){garden(g,e,1.2,Math.floor((L-2)/.83),1.69);b(L-.52,t-2.28,.28,.91,4.53,.34,pearl)}
  }
  wmMarker(g,-663.56,393,1,'University Services Building','2329 West Mall')
  const {bar:R,block:B}=site(g)
  for(const [a,b] of usbRail){
   const n=Math.ceil((b-a)/2.28),x=-661.82
   for(let j=0;j<=n;j++){
    const z=mix(a,b,j/n),q=mix(a,b,(j+1)/n),h=level(g,x,z)
    B(x,h+.506,z,.05,1.13,.05,pearl)
    if(j<n)for(const d of [.54,1.05])R([x,h+d,z],[x,level(g,x,q)+d,q],.052,pearl)
   }
  }
  const z=431.63
  for(let i=0;i<9;i++){
   const x=-674.86+.618*i,h=85.895+.094*(i+1)
   B(x,h-.482,z,.622,.964,2.95,'#aaa99f','concrete')
  }
  paving(g,-669.67,-661.15,430.15,433.1,'#bbb8ae','concrete',.143)
  for(const q of [z-1.49,z+1.49]){
   for(let j=0;j<9;j+=2)B(-674.86+.618*j,86.486+.094*(j+1),q,.058,1.17,.058,pearl)
   for(const d of [.56,1.09])R([-675.2,85.945+d,q],[-669.54,86.77+d,q],.055,pearl)
  }
 }
 function hort(g){
  // North headhouse, and a connected six-span production house to the
  // south. The block behind the street face is glazed through to the beds.
  const {block:B,bar:R,P}=site(g),x0=-642.4,x1=-606.58,z0=412.48,z1=445.55,
        mid=(x0+x1)/2,run=x1-x0,span=(z1-z0)/6,Y=89.94,E=93.84,T=95.11
  B(-625.76,89.84,407.84,44.5,5.66,9.31,'#e4e5dd','concrete')
  B(-625.76,92.69,407.84,44.83,.21,9.59,pearl)
  B(-625.76,92.85,403.42,44.7,.31,.3,'#bdc3c0')
  B(-625.76,92.85,412.32,44.7,.31,.3,'#bdc3c0')
  B(-648.06,89.05,407.84,.175,2.04,9.29,'#bfc1b6','concrete')
  const west=line([-648.05,403.22],[-648.05,412.5]),a=frame(g,west,0)
  for(const [m,w,n] of [[2.32,2.63,3],[6.86,.64,1],[8.33,.64,1]])a.strip(m-w/2,m+w/2,90.6,91.71,n,.09,'#536765','#bfc9c4',0)
  for(const m of [1.45,2.52,6.84,7.85])a.strip(m-.31,m+.31,88.5,89.39,1,.158,'#354748',grey,.45)
  a.b(4.48,89.18,.18,1.61,2.21,.18,'#808989')
  const north=frame(g,line([-603.49,403.21],[-648.1,403.21]),0)
  for(let j=0;j<7;j++)north.strip(1.16+j*6.16,5.52+j*6.16,90.41,91.76,4,.084,'#78928e',pearl,.76)
  north.b(21.78,90.85,.23,2.1,2.7,.25,'#4f6568')
  north.s('HORTICULTURE',21.78,92.28,.39,3.32,.34,navy)
  B(mid,Y-1.34,(z0+z1)/2,run,2.68,z1-z0,'#999990','concrete')
  const pane=(p,c='#c6e4e1')=>g.quad(p.map(k=>P(...k)),c,'skyglass')
  const post='#d6ddda'
  for(let j=0;j<6;j++){
   const l=z0+span*j,c=l+span/2,h=l+span
   for(let x of [x0,x1]){
    pane([[x,Y,l],[x,Y,h],[x,E,h],[x,E,l]])
    g.tri([P(x,E,l),P(x,E,h),P(x,T,c)],'#b9d1da','skyglass')
    for(let t=0;t<5;t++){
     const z=l+span*t/5
     B(x,(Y+E)/2,z,.073,E-Y,.067,post)
     if(t>0)R([x,E,z],[x,E+(T-E)*(1-Math.abs(z-c)*2/span),z],.052,post)
    }
    for(let y of [Y+.12,Y+1.62,Y+3.14,E])B(x,y,c,.09,.068,span,post)
    if(j%2===0)R([x,Y,l],[x,E,h],.045,silver)
   }
   for(const z of [l,h]){
    pane([[x0,E,z],[x0,T,c],[x1,T,c],[x1,E,z]],j%2?'#b9cfd0':'#b9d8e1')
    if(z===l||j===5)B(mid,E,z,run+.13,.118,.113,post)
    for(let t=0;t<=24;t++){
     const x=x0+run*t/24
     R([x,E,z],[x,T,c],t%4===0?.088:.047,post)
     if((z===h&&j===5)||(z===l&&!j))B(x,(Y+E)/2,z,.058,E-Y,.062,post)
     if(z===l&&t%4===0){
      B(x,(Y+E)/2,z,.11,E-Y,.11,silver)
      B(x,E-.175,c,.064,.082,span,post)
      R([x,E-.16,c],[x,T,c],.064,silver)
     }
    }
   }
   B(mid,T,c,run+.1,.086,.084,white)
   // Hinged vents standing proud of the ridges.
   for(let t=0;t<4;t++){
    const x=x0+1.48+8.96*t+(j%2)*1.48,w=4.47
    pane([[x,T,c],[x+w,T,c],[x+w,T+.46,c+1.46],[x,T+.46,c+1.46]])
    B(x+w*.5,T+.47,c+1.46,w,.064,.079,post)
    for(let k=0;k<=3;k++)R([x+w*k/3,T,c],[x+w*k/3,T+.46,c+1.46],.049,post)
   }
   for(let d of [-1,1]){
    const z=c+d*1.27
    B(mid,Y+.81,z,run-1.64,.182,1.45,'#808c86')
    B(mid,Y+.93,z,run-1.88,.114,1.35,soil,'matte')
    for(let t=0;t<9;t++){
     const x=x0+2.43+t*3.85
     B(x,Y+.42,z,.108,.75,1.18,iron)
     B(x,Y+1.11,z,3.53,.23+.17*((t+3*j)%4),1.25,['#5a8744','#7d9b55','#497742','#829753'][(t+j)%4],'boxwood')
    }
    B(mid,E-.65,z,run-.8,.049,.067,silver)
    for(let t=0;t<5;t++)B(x0+3.5+t*7.1,E-.69,z,3.15,.065,.138,j%3?'#e9e6d4':'#ffc6de','light')
   }
  }
  pane([[x0,Y,z1],[x1,Y,z1],[x1,E,z1],[x0,E,z1]])
  for(let h of [Y+.15,Y+1.62,Y+3.14])B(mid,h,z1,run,.077,.078,white)
  for(let j=0;j<6;j++)R([x0+run*j/6,Y,z1],[x0+run*(j+1)/6,E,z1],.044,post)
  const south=frame(g,line([x0,z1],[x1,z1]),Y)
  south.strip(16.3,19.52,0,2.64,4,.048,'#99bfb9',pearl,.81)
  south.s('UBC  •  GREENHOUSE',17.91,2.86,.092,2.73,.32,navy)
  B(-645.15,88.82,429.015,5.59,2.06,33.04,'#939283','concrete')
  B(-647.94,89.73,429,.2,.17,33.05,'#c3c4b9')
  for(let j=0;j<17;j++){
   const z=412.46+1.94*j
   for(let d of [0,.97,1.94])B(-648.04,90.35,z+d,.043,1.28,.043,iron)
   for(let d of [0,1])R([-648.04,90.8+.31*d,z+.97*d],[-648.04,91.11-.31*d,z+.97*(d+1)],.042,iron)
   for(let k=1;k<=7;k+=2)B(-648,90.32,z+k*.243,.028,1.1,.028,iron)
   B(-648,90.34,z+.97,.038,.055,1.94,iron)
  }
  for(let i=0;i<4;i++)B(-648.56+.35*i,88.21+.078*i,400.18,.36,.32+.156*i,3.33,'#918c80','concrete')
  for(let i=0;i<6;i++)B(-648.41,89.05,406.47+.46*i,.07,1.89,.049,iron)
  for(let h of [88.52,89.87])B(-648.41,h,407.62,.06,.062,2.4,iron)
  for(let i=0;i<29;i++)shrub(g,-648.68,421.33+.84*i,.68,1.14,i)
  garden(g,line([x0,z1],[x1,z1]),1,18,1.04)
  // The service road separates the greenhouses from the fleet lot.
  paving(g,-647.12,-624.2,455,483,'#777c80','busway',.1)
  for(const u of [-642,-628.2])for(let j=0;j<=8;j++)paving(g,u-2.87,u+2.87,457.45+3.1*j,457.54+3.1*j,'#efece2','matte',.145)
  for(const [u,v] of vans){
   car(g,u,v,0,true,true)
   const f=frame(g,line([u,v],[u+1,v]),level(g,u,v))
   f.s('UBC   Campus Services',0,1.56,.967,2.12,.34,white,navy)
   f.b(2,1.5,1.04,.085,.46,.048,iron)
   f.b(2,1.5,-1.04,.085,.46,.048,iron)
  }
  for(let j=0;j<14;j++){shrub(g,-648,456+j*1.83,.65,.46,j);grasses(g,-648.9,456+j*1.83,j)}
 }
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
 // The two flights, the sloped apron and the ramp all use these same
 // sections for their tread geometry and walkable heights.
 const foot=-593.5,run=.41,landing=2.26,second=foot+8*run+landing,top=second+6*run,
       left=-277.76,right=-251.71,outer=-248.74,finish=-566.8,begin=-609.6,stepFreeStart=-596.1,stepFreeEnd=-579.1,
       insideRails=[-271.1,-260.38],trees=[-275.37,-268.35,-260.21]
 const toe=z=>85.842-.041*(z-left),rise=.146
 // Only the two runs and level resting place are raised. The plaza
 // on either side is unrailed and connects into the existing walkway.
 function ramp(x,z){
  const g=z+250.24,a=83.994-.018*g,b=84.627-.018*g,c=85.098-.018*g
  if(x<stepFreeStart)return mix(83.042-.005*g,a,(x-begin)/(stepFreeStart-begin))
  if(x< -588.12)return mix(a,b,(x-stepFreeStart)/7.98)
  if(x<= -586.56)return b
  if(x<=stepFreeEnd)return mix(b,c,(x+586.56)/7.46)
  return mix(c,85.541-.08*g,(x-stepFreeEnd)/(finish-stepFreeEnd))
 }
 function mainHeight(x,z,y){
  const base=toe(z),floor=y+.113
  if(x<foot)return mix(floor,base,(x-(foot-7.5))/7.5)
  if(x<second)return base+rise*Math.min(8,1+Math.floor((x-foot)/run))
  if(x<top)return base+rise*(9+Math.floor((x-second)/run))
  const a=mix(base+14*rise,floor,(x-top-2.5)/(finish-top-2.5))
  return mix(a,mix(base+14*rise,floor,(x-top)/(stepFreeEnd-top)),(z-right+4.72)/4.72)
 }
 function grade(x,z,y){
  if(x> -329&&x< -268&&z> -154&&z< -109)return libraryLevel(x,z,y)
  if(x>=begin&&x<=finish&&z>=left&&z<=outer){
   if(z>right)return ramp(x,z)
   if(x>foot-7.5)return Math.max(y+.079,mainHeight(x,z,y))
  }
  if(x>=-675.169&&x< -669.607&&z>=430.16&&z<=433.1)return Math.max(y,85.895+.094*(1+Math.floor((x+675.169)/.618)))
  if(x>=-669.607&&x< -661.15&&z>=430.16&&z<=433.1)return y+.143
  return y
 }
 function stairs(g){
  const {P,bar:R,block:B}=site(g),M=(x,z)=>mainHeight(x,z,level(g,x,z)),A=ramp
  const panel=(x,X,z,Z,H,c,k)=>{
   g.quad([P(x,H(x,z),z),P(x,H(x,Z),Z),P(X,H(X,Z),Z),P(X,H(X,z),z)],c,k)
  }
  const sheet=(l,h,a,b,H,c,kind='concrete')=>{
   for(let x=l;x<h-.001;x+=1.53)for(let z=a;z<b-.001;z+=1.99)panel(x,Math.min(h,x+1.53),z,Math.min(b,z+1.99),H,c,kind)
  }
  // The walk is graded across the width. Keep each nosing straight.
  sheet(foot-7.5,foot,left,right,(x,z)=>mix(level(g,x,z)+.113,toe(z),(x-foot+7.5)/7.5),'#b2aa9e','pavers')
  for(let j=0;j<14;j++){
   const x=j<8?foot+j*run:second+(j-8)*run,X=j===7?second:x+run
   const h=(_,z)=>toe(z)+(j+1)*rise
   panel(x,X,left,right,h,j===7?'#a39c91':'#999890','concrete')
   g.quad([P(x,h(x,left),left),P(x,h(x,right),right),P(x,h(x,right)-rise,right),P(x,h(x,left)-rise,left)],'#6d685e','concrete')
   R([x+.015,h(x,left),left],[x+.015,h(x,right),right],.033,'#c5bdae','stone')
  }
  sheet(top,finish,left,right,M,'#b7afa2','pavers')
  for(const [l,h] of [[stepFreeStart,-588.12],[-588.12,-586.56],[-586.56,stepFreeEnd]])sheet(l,h,right,outer,A,'#b9b0a4')
  sheet(begin,stepFreeStart,right,outer+.02,A,'#aba59b','pavers')
  sheet(stepFreeEnd,finish,right,outer+.02,A,'#aba59b','pavers')
  function fence(z,l,h,H,solid=false,rail=true,small=false){
   const n=Math.ceil((h-l)/1.87)
   for(let i=0;i<n;i++){
    const x=mix(l,h,i/n),X=mix(l,h,(i+1)/n),y=H(x,z),Y=H(X,z)
    if(solid){
     const k=small?.15:.46
     for(const off of [-.118,.118]){
      g.quad([P(x,y+k,z+off),P(X,Y+k,z+off),P(X,Y-3,z+off),P(x,y-3,z+off)],'#8a8578','concrete')
     }
     R([x,y+k,z],[X,Y+k,z],.24,'#a7a297','stone')
    }
    if(rail){
     for(const delta of small?[.65,1.01]:[.954])R([x,y+delta,z],[X,Y+delta,z],.056,'#d2d3cc')
     B(x,y+.391,z,.057,1.14,.057,silver)
     if(i===n-1)B(X,Y+.391,z,.057,1.14,.057,silver)
    }
   }
  }
  const smooth=(x,z)=>x<foot||x>=top?M(x,z):toe(z)+rise*(x<second?Math.min(8,(x-foot)/run+.5):8+(x-second)/run+.5)
  for(let z of [left,right,...insideRails]){
   const edge=z===left||z===right
   const xs=[foot-.44,foot,foot+8*run,second,top,top+.58]
   for(let i=1;i<xs.length;i++)fence(z,xs[i-1],xs[i],smooth,edge)
   if(edge)fence(z,top+.58,z===right?stepFreeEnd:finish,M,true,false,true)
  }
  fence(right,foot-7.5,foot-.44,M,true,false,true)
  fence(right+.295,stepFreeStart+.05,stepFreeEnd-.05,A,false,true,true)
  fence(outer-.12,stepFreeStart+.05,stepFreeEnd-.05,A,true,true,true)
  // Back of the side curbs and transition down to the original plaza.
  for(const z of [left,right])for(let x=foot-7.5;x<foot-.44;x+=1){
   const t=Math.min(x+1,foot-.44)
   if(t>x)g.quad([P(x,M(x,z),z),P(t,M(t,z),z),P(t,M(t,z)-.94,z),P(x,M(x,z)-.94,z)],grey,'concrete')
  }
  for(const [j,z] of trees.entries()){
   const x=foot-2.28,y=M(x,z)
   B(x,y+.013,z,1.91,.14,1.86,soil,'matte')
   for(let a of [-1,1])B(x+a*.944,y+.081,z,.115,.137,1.99,sand,'stone')
   orchard(g,x,z,91+j)
  }
  for(const x of [-601.51,-598.41]){
   const z=-248.18,y=level(g,x,z)
   B(x,y+.217,z,2.08,.537,1.014,'#88827c','stone')
   for(let k=0;k<3;k++)shrub(g,x-.67+k*.67,z,.447,.959,74+k)
  }
  const x0=-602.76,z0=-251.56,h0=level(g,x0,z0)
  const post=frame(g,line([x0,z0],[x0,z0+1]),h0)
  post.b(0,1.12,0,.076,2.34,.076,iron)
  post.s('♿',0,1.96,.044,.55,.55,'#285385')
  for(let i=0;i<2;i++){
   const x=i?stepFreeEnd-.51:stepFreeStart+.04,z=-250.18,y=A(x,z)
   const s=frame(g,line([x,z],[x,z+1]),0)
   if(i===0){
    s.b(-1.67,y+.68,.014,.081,1.71,.082,silver)
    s.s('♿    MUSIC    →',-1.67,y+1.39,.093,1.1,.36,navy)
   }
   for(let j=0;j<5;j++)B(x+.084*j,y+.037+.006*j,z,.043,.018,2.14,'#d2b672')
  }
 }
 const walls=[[-756.8,-677.1,-269.67,-269.67],[-756.8,-756.8,-293.51,-269.67],[-756.8,-756.8,-339.43,-299.28],
  [-756.8,-730,-339.43,-339.43],[-724.84,-677.1,-339.43,-339.43],[-677.1,-677.1,-339.43,-308.21],[-677.1,-677.1,-299.3,-269.67]]
 function asianWall(g){
  undergrowth(g,shrub,grasses,orchard)
  const {block:B,bar:R,P}=site(g)
  for(const [idx,[l,h,a,b]] of walls.entries()){
   const k=Math.ceil(Math.hypot(h-l,b-a)/3.06)
   const p=(i,offset=0)=>{const x=mix(l,h,i/k),z=mix(a,b,i/k);return [x,level(g,x,z)+1.51+offset,z]}
   for(let j=0;j<k;j++){
    const [x,y,z]=p(j),[X,Y,Z]=p(j+1),color=j%3?'#717977':'#707673'
    for(const sign of [-1,1]){
     const d=sign*.117*(x===X),f=sign*.117*(z===Z)
     g.quad([P(x+d,y-2.4,z+f),P(X+d,Y-2.4,Z+f),P(X+d,Y,Z+f),P(x+d,y,z+f)],color,'concrete')
    }
    B(x,y-.81,z,.248,1.697,.248,'#797c78','concrete')
    R(p(j),p(j+1),.278,'#838782','stone')
    if(j===k-1)B(X,Y-.848,Z,.251,1.78,.251,grey,'concrete')
    if((idx===1||idx===2)&&j%5!==4){
     B(x-.511,(y+Y)/2-1.16,(z+Z)/2,.69,.68,Z-z-.064,j%2?'#415c38':'#566b3e','boxwood')
     shrub(g,x+1.14,(z+Z)/2,1.29,1.9+.5*Math.sin(j*5),j+16)
    }
    if(idx===0&&j%4!==3&&j!==k-1){
     B((x+X)/2,(y+Y)*.5-1.29,z+.58,X-x-.043,.52,.76,j%7?'#456234':'#698448','boxwood')
     shrub(g,x+.36,z-.92,.97,1.76,j)
    }
   }
  }
  for(let j=0;j<12;j++)orchard(g,-751.63+j*6.3,-274.13-.85*Math.sin(3*j),16+j)
  for(let j=0;j<11;j++){
   const x=-746.4+j*4.75,z=-272.21-.72*Math.sin(4*j),y=level(g,x,z),h=3.9+2.25*Math.sin(3*j+.92)
   for(let k=0;k<10;k++){
    const p=(i,a,r)=>P(x+r*Math.cos(i*Math.PI/5),y+a,z+r*Math.sin(i*Math.PI/5))
    g.quad([p(k,0,.78),p(k+1,0,.78),p(k+1,h*.42,1.13),p(k,h*.42,1.13)],'#334d2d','boxwood')
    g.tri([p(k,h*.42,1.13),p(k+1,h*.42,1.13),p(k,h+.92,.08)],'#486336','boxwood')
   }
  }
  const e=line([-688,-269.67],[-677,-269.67]),f=frame(g,e,level(g,-682.89,-269.61))
  f.s('ASIAN CENTRE',5.1,1.11,.146,1.83,.305,'#333b3d','#d6d7c8')
  f.s('1871',6.883,1.1,.156,.72,.329,'#2c3435','#d6d7c8')
  // Weathered timber utility enclosure, flush with the end of the wall.
  B(-678.775,level(g,-678.775,-270.08)+.89,-270.08,3.36,1.92,1.32,'#643c30','wood')
  for(let i=0;i<19;i++)f.b(7.605+i*.177,.883,.298,.17,1.866,.115,i%4?'#693e30':'#714131','wood')
  for(let x of [7.51,8.62,9.74,10.865])f.b(x,.91,.369,.051,1.95,.082,'#61514b')
  f.b(9.18,1.92,-.3,3.513,.103,1.48,'#686b65')
  for(let x of [-753.43,-674.91]){
   const z=-268.31,y=level(g,x,z)
   B(x,y+.405,z,.259,.89,.259,'#ac352d')
   B(x,y+.598,z,.54,.166,.15,'#c64031')
   B(x,y+.895,z,.29,.15,.29,'#dcd6c7')
   B(x,y+.98,z,.154,.08,.154,'#dcd6c7')
  }
  // Crosswalk across the service spur and opposite the garden.
  for(let i=0;i<6;i++){
   const x=-763.73+i*.917
   paving(g,x-.226,x+.226,-269.46,-267.14,'#e7e5d8','matte',.064)
   const z=-265.23+i*1.164
   paving(g,-754.13,-751.49,z-.275,z+.275,'#e2e0d6','matte',.064)
  }
  // Retain a clear route south to the bust and north to the garden bridge.
  for(const [x,z] of [[-675.89,-278.15],[-666.31,-274.61],[-667.94,-280.1],[-666.15,-280.54],[-673.5,-281.31],[-675.65,-281.38]]){
   shrub(g,x,z,1.33,1.36,Math.round(x+800))
  }
  // A stone-dust walk forks off the existing sidewalk and widens at the plinth.
  const edgePt=(i,side)=>{
   const t=i/20,x=-672.15+1.77*Math.sin(t*1.71)+.35*t,z=-268-13.34*t
   const a=x+side*(.98+1.11*Math.exp(-72*(t-.79)**2)+.12*Math.cos(t*12+side*1.1))
   return P(a,level(g,a,z)+.096,z)
  }
  for(let i=0;i<20;i++){
   g.quad([edgePt(i,-1),edgePt(i,1),edgePt(i+1,1),edgePt(i+1,-1)],'#a59d86','stone')
  }
  for(const d of [-1,1]){
   for(let i=0;i<10;i++){
    const x=-670.06+d*(2.15+.33*Math.cos(i*11)),z=-277.54-.414*i
    shrub(g,x,z,.42+.21*Math.sin(i*7),.52+.215*Math.cos(i),41+i)
    if(i%3===0)grasses(g,x-.28*d,z,i)
   }
  }
  const seat=frame(g,line([-675.44,-274.05],[-675.44,-275.05]),level(g,-675.44,-275.05))
  for(let j=0;j<5;j++)seat.b(1,.45,-.21+.105*j,2.21,.06,.093,'#825a35','wood')
  for(let j=0;j<3;j++)seat.b(1,.651+j*.11,-.258,2.23,.095,.061,'#8b6041','wood')
  for(let t of [.23,1.77])seat.b(t,.43,-.204,.069,.89,.095,iron)
  for(let x of [-750.3,-717.29,-684.08]){
   const z=-268.38,y=level(g,x,z)
   B(x,y+2.36,z,.107,4.86,.105,'#604f43');B(x,y+4.76,z+.49,.161,.127,1.12,iron)
   B(x,y+4.74,z+1,.52,.213,.62,iron);B(x,y+4.627,z+1,.45,.039,.52,white,'light')
  }
 }
 function park(g){
  const {block:B,bar:R,P}=site(g)
  const concrete='#acaeaa',dim='#3a4344',red='#bc393b',gold='#e7bb34',white='#e5e6de'
  // Keep the exit lined up with the two surveyed Memorial approaches.
  const exit=-726.47,entry=-708.02
  B(-717.72,84.2,-210.49,61.52,10.54,50.26,'#384042','concrete')
  B(-717.72,86.36,-238.31,61.52,5.62,7.37,'#24292b','matte')
  for(let j=0;j<3;j++){
   const y=83.68+j*3.12
   B(-717.74,y,-214.61,68.87,.39,63.81,'#858781','concrete')
   B(-717.74,y+.51,-246.43,60.16,1.27,.34,concrete,'concrete')
   B(-717.74,y+1.172,-246.45,60.26,.111,.43,'#7e8584')
   for(let a of [-1,1]){
    B(-717.74+34.24*a,y+.48,-214.61,.32,1.34,63.81,concrete,'concrete')
    B(-717.74+31*a,y+.42,-183.07,6.92,1.46,.32,concrete,'concrete')
   }
   B(-717.74,y+.42,-182.94,60.16,1.35,.33,concrete,'concrete')
   for(let x=-746;x<=-686;x+=3.72)B(x,y-.36,-241.25,.32,.53,9.83,'#888c88','concrete')
   if(j>0)for(let x=-745;x<=-688;x+=5.86)B(x,y-.61,-245.63,.61,2.42,.63,concrete,'concrete')
  }
  for(let x of [-748.58,-740.9,-732.58,-720.33,-714.2,-701.87,-695.68,-686.23]){
   B(x,81.28,-245.83,.59,5.03,.68,concrete,'concrete')
   B(x,82.41,-240.8,.54,5,1,concrete,'concrete')
  }
  for(let x of [-751.35,-684.14])for(let z=-240;z<=-185;z+=6.48)B(x,85.13,z,.91,11.3,.87,concrete,'concrete')
  for(let x of [-749.6,-685.72])B(x,85,-243.25,4.8,12.34,4.91,'#adb0ad','concrete')
  for(const [c,out] of [[exit,true],[entry,false]]){
   const e=line([c,-246.68],[c-1,-246.68]),f=frame(g,e,0),y=level(g,c,-246.7),tint=out?red:navy
   paving(g,c-5.96,c+5.96,-258.02,-234.64,'#888c8c','busway',.114)
   for(const a of [-1,1]){
    const x=c+a*2.69,z=-252.23,Y=level(g,x,z)+.181,D=out?-1:1
    const v=(i,j)=>P(x+i,level(g,x+i,z+D*j)+.168,z+D*j)
    g.quad([v(-.174,-1.96),v(.174,-1.96),v(.174,.38),v(-.174,.38)],white,'matte')
    g.tri([v(-.688,.35),v(.688,.35),v(0,1.89)],white,'matte')
    f.b(a*2.72,84.18,.074,5.47,1.38,.11,tint)
    if(out){
     for(let i=0;i<20;i++){
      const k=t=>[a*2.72+.379*Math.cos(t*Math.PI/10),84.345+.379*Math.sin(t*Math.PI/10),.148]
      f.r(k(i),k(i+1),.052,white)
     }
     f.b(a*2.72,84.345,.151,.568,.093,.051,white)
     f.s('WRONG WAY  ONCOMING TRAFFIC',a*2.72,83.724,.143,4.24,.291,red)
    }else f.s('P    ENTRANCE',a*2.72,84.16,.142,4.49,.87,navy)
    for(let j=0;j<10;j++){
     const u=x-1.804+j*.4
     B(u,level(g,u,-245.7)+.163,-245.7,.4,.15,.48,j%2?gold:iron)
    }
    B(x,83.343,-242.58,1.02,.044,.19,'#fff4c9','light')
    B(c+a*5.19,y+.743,-247.39,.113,1.39,.111,gold)
   }
   B(c,y+.127,-244.7,1.31,.33,8.16,'#b5b4ae','concrete')
   B(c,y+1.536,-243.81,1.205,2.72,4.64,tint)
   B(c,y+1.963,-243.81,1.25,1.53,4.72,'#404e58','darkglass')
   B(c,y+.85,-248.1,.113,1.49,.111,gold)
   B(c,y+2.88,-243.81,1.57,.19,5.04,lead)
   for(let a of [-1,1])B(c+a*.602,y+1.96,-246.18,.087,1.78,.096,iron)
  }
  for(let j=0;j<64;j++){
   const x=-750.3+1.02*j
   if(Math.min(Math.abs(x-exit),Math.abs(x-entry))<6.94)continue
   shrub(g,x,-249.42,.99,1.12+.23*Math.sin(j),j)
   if(j%7===4)orchard(g,x,-250.6,6+j)
  }
  const sign=frame(g,line([-716.24,-253.4],[-717.24,-253.4]),level(g,-716.24,-253.4))
  sign.b(0,1.65,0,2.03,3.46,.21,silver)
  sign.s('P',0,2.56,.123,1.89,1.38,navy,'#f2cc53')
  sign.s('Fraser River',0,1.56,.124,1.89,.51,navy)
  sign.s('Parkade',0,1.08,.124,1.89,.428,navy)
 }
 function blocks(id,box){
  if(id===10150){
   for(let [a,b] of usbRail)box(-661.82,(a+b)/2,.121,b-a)
   for(let z of [430.14,433.12])box(-672.37,z,5.67,.133)
  }
  if(id===10362){
   box(-645.23,429,5.69,33.12)
   for(let [u,v] of vans)box(u,v,5.42,2.06)
  }
  if(id===10080){
   libraryWalls(box)
   box(-190,-176,1.87,2.08)
   for(const [x,z] of lawnTrees)box(x,z,.45,.45)
   for(let z of seats)box(-270.49,z,.68,2.39)
  }
  if(id===10335){
   for(let z of insideRails)box((foot+top)/2,z,top-foot+1.07,.165)
   box((foot+finish)/2,left,finish-foot+.78,.32)
   box((foot-7.5+stepFreeEnd)/2,right,stepFreeEnd-foot+7.5,.32)
   for(let z of [right+.295,outer-.12])box((stepFreeStart+stepFreeEnd)/2,z,stepFreeEnd-stepFreeStart-.08,.166)
   for(const x of [-601.51,-598.41])box(x,-248.18,2.12,1.04)
   for(let z of trees)box(foot-2.28,z,.69,.69)
  }
  if(id===10227){
   box(-670.06,-278.85,1.16,1.14);box(-675.44,-275.05,.58,2.22)
  }
  if(id===10227)for(let [l,h,a,b] of walls)box((l+h)/2,(a+b)/2,h-l+.282,b-a+.282)
  if(id===10397){
   box(-717.71,-209.02,68.8,53.01)
   for(const [l,h] of [[-752,-731.72],[-721.27,-713.14],[-702.71,-683.14]])box((l+h)/2,-240.89,h-l,10.92)
   for(const c of [-726.47,-708.02])box(c,-244.7,1.28,8.16)
   box(-716.24,-253.4,2.03,.21)
  }
 }
 return {services,hort,irving,stairs,grade,park,asianWall,blocks}
}
