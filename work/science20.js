// University Boulevard and East Mall, in the common campus frame.
// Building perimeters come from the survey. Recess depths are photo estimates.
const cream='#dedbd0',stone='#c9c8bf',ash='#aaa798',zinc='#b3bebe',pearl='#e0e3dc',ink='#273643',blue='#375560',moss='#536b63',navy='#102e5c',oak='#906543'
const parked=[177.5,180.3,186.2,188.95,191.7,211.64,214.43,221.9]
const westDoorZ=147.23
const topWalk=91.894
export function scienceDistrict({frame,line,site,level,xy,uv,shrub,paving,orchard,hoops,wmShell,car,ShapeUtils,Vector2}){
 function biology(g){
   const {block:B}=site(g)
   const north=frame(g,line([0,115.69],[-1,115.69]),0)
   const {q,b,r,strip}=north
   const L=323.59,R=399.08,H=109.25
   // Replace the original generic window grid all the way around the north bar.
   B(-361.335,99.13,125.75,R-L,19.97,18.69,'#acaeaa','concrete')
   B(-361.335,H-.06,125.48,R-L+.09,.231,19.71,'#8c8b82')
   B(-361.335,100.63,116.35,R-L,17.24,.26,'#565e5e')
   for(let d of [-1,1]){
     const x=d===1?-399.08:-323.59
     const f=frame(g,line([x,0],[x,d]),0)
     const [a,c]=d===1?[115.67,135.13]:[-135.13,-115.67]
     f.b((a+c)/2,100.22,0,c-a,18.12,.174,stone,'concrete')
     for(let i=0;i<3;i++)f.strip(a+1.08,c-.88,94.29+4.71*i,97.31+4.71*i,11,.13,blue,zinc,.73)
   }
   const back=frame(g,line([0,135.12],[1,135.12]),0)
   for(let k=0;k<4;k++){
    const y=93.26+k*4.01
    back.strip(-398.86,-323.61,y,y+2.28,42,.074,'#55717c',zinc,.78)
    back.b(-361.18,y+2.59,.055,75.35,.37,.33,cream,'concrete')
   }
   // Recessed grade windows, a low planted edge and pairs of narrow slots above.
   const n=13,w=(R-L)/n
   for(let i=0;i<n;i++){
     const a=L+i*w,c=a+w,m=(a+c)/2
     const base=level(g,-m,115.5),foot=base+.35
     const lintel=95.14+(i>=5?.44:0)+(i>=10?.4:0)
     b(m,(lintel+88.73)/2,-.75,w,lintel-88.73,.51,'#8a8e88','concrete')
     strip(a+.48,c-.22,foot,lintel-.061,4,-.411,'#466363','#627577',.28)
     b(m,foot-.11,-.366,w,.192,.24,ash,'concrete')
     b(a+.384,(lintel+89.45)/2,-.127,.79,lintel-89.45,1.17,'#8b8c86','concrete')
     const d=i%3===0?.16:.056
     b(m,(lintel+H)/2,d-.38,w-.018,H-lintel,.84,cream,'concrete')
     for(let j of [a+.27,c-.42]){
       b(j,(lintel+H)/2,d+.056,.592,H-lintel-.094,.113,'#9b9990','metal')
       for(let k=0;k<3;k++){
         const t=lintel+.11+k*(H-lintel-.34)/3
         q(j-.216,j+.216,t,t+(H-lintel-.34)/3-.125,d+.122,'#2f414e',(i+k)%7===0?'warmglass':'darkglass')
         b(j,t,d+.142,.498,.083,.118,zinc)
       }
       for(let s of [-1,1])b(j+s*.27,(H+lintel)/2,d+.16,.087,H-lintel,.202,pearl)
     }
     b(m,lintel-.023,d-.32,w+.013,.109,1.13,'#b7b9af')
     b(a,102.24,d+.138,.13,13.69,.26,'#b8b7ae')
     for(let j=0;j<6;j++)shrub(g,-(a+.46+j*.961),113.53,.74,.59+.09*Math.sin(i+j),256+i*6+j)
   }
   b((L+R)/2,H-.17,-.04,R-L+.4,.42,1.34,'#b8b9af','concrete')
   b((L+R)/2,H+.108,-.11,R-L+.54,.157,1.47,'#787e7b')
   for(let i=0;i<5;i++)B(-334-13.4*i,109.89,126,8.42,1.27,5.61,'#adb1ac')
   for(let i=0;i<7;i++)orchard(g,-327.7-10.9*i,108.81+1.1*Math.sin(i*4),93+i)
   // Keep a through path under the two occupied upper floors beside NCE.
   paving(g,-323.56,-314.49,102.06,143.82,'#b9b6aa','concrete',.053)
   paving(g,-307.43,-295.07,102.06,118.83,'#c3bdaf','concrete',.053)
   paving(g,-314.58,-307.42,112.18,118.8,'#c3bdaf','concrete',.055)
   hoops(g,line([-323.01,106.73],[-323.01,107.73]),.036,11,0)
   for(let j=0;j<14;j++)shrub(g,-313.06+Math.cos(j*2.31)*1.34,115.45+Math.sin(j*.73)*1.9,.97,1.12+.49*(j%3),j+39)
   for(let j=0;j<6;j++)shrub(g,-323.55-.61*j,113.2,.63,.54,50+j)
   for(const [x,z] of [[-310.31,113.18],[-307.92,114.15],[-308.97,113.42]]){
     const y=level(g,x,z)
     B(x,y+.279,z,.66,.612,.669,'#a06342','brick')
     shrub(g,x,z,.534,.56,31,y+.53)
   }
   for(let j=0;j<7;j++){
     const x=-268.72,z=137.55+j*1.156
     const e=line([x,z],[x,z+1])
     hoops(g,e,0,1,0)
   }
   for(let i=0;i<10;i++){
    const z=118.85+i*2.86,x=-263.72-.0034*(z-131)**2,y=level(g,x,z)
    B(x,y+.39,z,.147,.86,.149,'#47504f');B(x,y+.757,z,.159,.09,.162,'#bbc7c6')
   }
 }
 // Flush double doors in a glazed screen. The wings are set into the frame.
 function doors(f,u,y,d,w=2.32,trim=zinc,wood=false){
   for(let i of [-1,1]){
     const m=u+i*w*.25
     f.b(m,y+1.23,d,w*.495,2.46,.096,trim,wood?'wood':'metal')
     f.q(m-w*.25+.112,m+w*.25-.112,y+.21,y+2.33,d+.064,'#344952','darkglass')
     f.b(m,y+.88,d+.088,w*.46,.068,.082,trim)
     f.b(u+i*.139,y+1.12,d+.148,.039,.59,.083,pearl)
   }
 }
 const posts=[167.41,173.35,179.1,184.91,190.72,196.53,202.34,208.15,213.96,219.77,225.58,229.76]
 const mslCores=[[-317.83,-269.4,176.14,226.48],[-320.24,-317.83,176.15,191.82],[-273.26,-269.4,167.03,176.15],[-317.83,-280.61,226.48,230.64]]
 // Vehicles along the East Mall curb sit across the bays, normal to the street.
 // Follow the crossfall with both axles instead of floating on the uphill edge.
 function vehicle(g,z,i){
   const {block:B,P}=site(g)
   const x=-252.76,van=i===3,lf=van?2.64:2.18,w=van?.974:.891
   const y=level(g,x,z)+.079
   const c=['#465968','#dbded5','#685f54','#ebe9de','#778b9b','#42444b','#d8d9db','#57696e'][i]
   const point=(u,h,v)=>P(x+u,y+h+(u/4)*(level(g,x+2,z)-level(g,x-2,z)),z+v)
   const band=(a,b,d,e,col,k='metal')=>g.quad([point(...a),point(...b),point(...d),point(...e)],col,k)
   const shoulder=van?1.146:.894,H=van?2.18:1.492
   const silhouette=[[-lf,.32,w*.914],[-lf,shoulder-.267,w],[-lf+.17,shoulder-.088,w],[-lf+.66,shoulder,w],[-lf+1.364,H,w*.829],[lf-(van?.164:.99),H,w*.818],[lf-.285,shoulder,w],[lf-.07,shoulder-.076,w],[lf,shoulder-.213,w],[lf,.32,w*.903]]
   for(let j=0;j<silhouette.length-1;j++){
     let a=silhouette[j],b=silhouette[j+1]
     const side=([u,h,v],s)=>[u,h,s*v]
     const glass=j===3||j===5
     band(a,b,side(b,-1),side(a,-1),glass?'#334650':c,glass?'darkglass':'metal')
     for(let s of [-1,1]){
       let l=side(a,s),r=side(b,s)
       if(j===4||glass)band(l,r,[b[0],shoulder-.009,w*s],[a[0],shoulder-.009,w*s],van&&j>3?c:'#293b48',van&&j>3?'metal':'darkglass')
       if(j===4||j===5||j===3)continue
       band(l,r,[b[0],.31,w*.9*s],[a[0],.31,w*.9*s],c)
     }
   }
   B(x,y+.532,z,lf*1.965,.431,2*w-.051,c)
   for(let s of [-1,1]){
     band([-lf+.63,shoulder+.005,w*s],[lf-.264,shoulder+.005,w*s],[lf-.09,.33,w*.951*s],[-lf+.09,.33,w*.961*s],c)
     for(let t of [-.071,lf-1.23,1.19-lf]){
       g.beam(point(t,shoulder,w*s),point(t*.86,H,w*.823*s),.075,.079,c)
     }
     B(x+.08,y+.741,z+s*w,.25,.053,.061,zinc)
     B(x-.88,y+1.038,z+s*w,.169,.132,.217,c)
     B(x+s*(lf-.083),y+.456,z,.24,.29,1.83*w,'#3b4144')
     B(x+s*lf,y+.511,z,.05,.16,.328,pearl)
     for(let k of [-1,1]){
       B(x+s*(lf-.146),y+shoulder-.227,z+k*.626,.27,.173,.372,s<0?'#c4d1d4':'#b94437')
       const u=k*(lf-.764)
       const rim=(j,r,v)=>point(u+Math.sin(j*Math.PI/6)*r,.314+Math.cos(j*Math.PI/6)*r,s*(w+v))
       for(let j=0;j<12;j++){
         g.quad([rim(j,.323,.061),rim(j+1,.323,.061),rim(j+1,.323,-.139),rim(j,.323,-.139)],'#171d24','matte')
         g.quad([rim(j,.323,.061),rim(j+1,.323,.061),rim(j+1,.187,.061),rim(j,.187,.061)],'#191b21','matte')
         g.tri([rim(j,.187,.061),rim(j+1,.187,.061),rim(j,0,.073)],j%2?'#84868a':'#b1b1ad','metal')
       }
     }
   }
 }
 function smith(g,bld){
   const {block:B,bar:R}=site(g)
   const base=97.36,roof=115.92
   for(let [a,c,b,d] of mslCores)B((a+c)/2,(roof+88)/2,(b+d)/2,c-a,roof-88,d-b,'#d6cfc2','brick')
   B(-267.61,(roof+base)/2,196.46,3.71,roof-base,60.2,'#455961')
   B(-271.64,(roof+base)/2,228.43,11.02,roof-base,4.03,cream,'brick')
   B(-278.95,(roof+base)/2,228.18,3.58,roof-base,3.6,ink)
   B(-292.31,roof-.01,201.29,46.68,.31,50.57,'#777d7b')
   for(let i=0;i<3;i++){
     const x=-279.46-12.79*i
     B(x,roof+1.61,197.63,10.54,3.17,23.56,'#8d9698')
     for(let j=0;j<8;j++)B(x-4.62+j*1.31,roof+4.02,201.32,.27,3.45,.29,zinc)
     for(let j=0;j<7;j++)B(x,roof+.54+j*.31,185.76,9.85,.175,.114,ink)
   }
   const east=frame(g,line([-265.26,0],[-265.26,-1]),0)
   const {b,q,r,strip,s}=east
   // The frame passes in front of the dark glass and carries paired light shelves.
   const step=(roof-base)/4
   for(let k=0;k<4;k++){
     const y=base+k*step
     b(-198.44,y+.18,-.51,64.13,.39,1.06,'#708784')
     b(-198.44,y+.078,.22,64.18,.118,1.01,'#b6c0b8')
     b(-198.44,y-.07,.635,64.24,.235,.24,'#838b81')
     b(-198.44,y-.169,.11,64.09,.08,.91,'#84604a','wood')
     for(let j=0;j<11;j++){
       const a=-230.44+j*5.815,c=a+5.815,m=(a+c)/2
       q(a,c,y+.32,y+step-.14,-.199,'#294652','darkglass')
       for(let i=0;i<4;i++){
         const t=a+i*1.454
         q(t+.03,t+1.437,y+.924,y+step-.35,-.118,['#536d72','#41666a','#627c80','#3f6167'][(i+3*k+j)%4],(i*2+j*3+k)%19?'glass':'warmglass')
         b(t,y+2.39,-.08,.066,4.43,.112,'#9eafaf')
         if((j+i+k)%4!==0){
           q(t+.056,t+1.405,y+.419,y+.957,-.075,'#35565a','darkglass')
           b(t+.73,y+.54,.02,1.33,.094,.14,'#acbabb')
         }
         if((i+3*k+2*j)%9===0)b(t+.16,y+2.65,-.019,.204,3.27,.066,(j+k)%2?'#a1a755':'#896150')
       }
       b(m,y+1.043,-.028,5.81,.097,.157,zinc)
       b(m,y+3.721,-.009,5.82,.082,.135,zinc)
       if((k+j)%3!==0)b(m,y+3.77,.103,5.25,.087,.369,'#748681')
     }
   }
   for(let j=0;j<=11;j++)b(-230.44+j*5.815,106.76,.112,.21,19.79,.825,'#acb6b3')
   b(-198.42,roof+.025,.067,64.56,.326,1.46,'#838b88')
   for(let i=1;i<=4;i++)b(-198.4,roof+.025,-i*1.25,64.18,.239,1.26,'#7e807d')
   // Clear colonnade and a recessed laboratory lobby beneath the north end.
   strip(-226.52,-167.05,90.17,95.49,42,-4.098,'#38535a',ink,.72)
   b(-196.76,96.28,-4.11,59.48,1.59,.14,ink)
   for(let i=0;i<11;i++)b(-196.76,95.59+i*.132,-3.95,59.63,.064,.249,'#717978')
   for(let j=0;j<posts.length;j++){
     let z=posts[j],y=level(g,-265.93,z)
     b(-z,(y+97.5)/2-.15,-.77,.536,97.82-y,.602,'#b9b9b1','concrete')
     b(-z,96.87,-2.25,.462,.58,4.24,'#b2b1a9','concrete')
     b(-z-2.51,97.13,-2.12,2.71,.091,.13,'#f8eac8','light')
   }
   b(-198.4,97.245,-2.16,63.8,.14,4.11,'#946a4f','wood')
   const entryY=level(g,-269.2,182.08)+.088
   doors(east,-182.08,entryY,-3.985,2.68)
   s('MICHAEL  SMITH  LABORATORIES',-182.08,entryY+3.23,-3.94,7.99,.407,navy)
   paving(g,-269.37,-264.78,166.48,230.51,'#9d988c','pavers',.063)
   paving(g,-264.78,-256.51,179.37,185.14,'#bbb9b2','concrete',.083)
   // North end, west service court and the return facing Biological Sciences Rd.
   const north=frame(g,line([0,166.45],[-1,166.45]),0)
   for(let i=0;i<4;i++)north.strip(265.29,273.26,base+i*step+.33,base+(i+1)*step-.31,5,.043,blue,zinc,.25)
   const west=frame(g,line([-317.86,0],[-317.86,1]),0)
   for(let i=0;i<5;i++){
     const y=93.38+i*4.51
     west.strip(192.71,226.96,y,y+2.88,22,.063,blue,zinc,.71)
     west.b(209.5,y+2.94,.38,34.78,.143,1.07,zinc)
   }
   for(const z of [176.1,191.89]){
     const side=frame(g,line([0,z],[z===176.1?-1:1,z]),0)
     for(let k=0;k<4;k++)side.strip(...(z===176.1?[274.29,319.36]:[-320.05,-317.81]),97+k*4.66,100.3+k*4.66,z===176.1?27:2,.072,blue,zinc,.75)
   }
   const south=frame(g,line([0,230.68],[1,230.68]),0)
   for(let k=0;k<5;k++){
    let y=93.05+4.534*k
    south.strip(-317.61,-292.2,y,y+4.11,17,.15,'#55777c',zinc,.61)
    south.b(-304.88,y+4.05,.42,25.81,.231,1.02,zinc)
    if(!k)for(let j=0;j<9;j++)south.b(-304.88,y+2.68+j*.133,.51,25.79,.055,.53,'#7e8480')
    if(k)south.strip(-287.77,-281.37,y-.606,y+3.731,3,.08,blue,zinc,.45)
   }
   for(let i=0;i<=5;i++)south.b(-317.68+i*5.02,106.49,.573,.245,19.7,.86,'#97a6a8')
   south.b(-289.8,105.71,.166,3.93,25.63,1.13,'#ded6c7','brick')
   south.b(-284.65,117.24,.063,6.56,2.45,.48,'#ddd7cc','brick')
   south.strip(-280.58,-277.08,97.54,115.72,3,-.58,blue,zinc,.58)
   for(let k=0;k<4;k++)south.strip(-268.46,-265.34,base+k*step+.29,base+(k+1)*step-.25,3,-.166,blue,zinc,.36)
   for(let i=0;i<2;i++)south.strip(-276.91,-274.38,100.24+i*7.56,103.04+i*7.56,4,-.164,blue,pearl,.13)
   south.b(-273.03,97.205,-2.3,16.14,.23,4.37,'#875940','wood')
   for(let i=0;i<5;i++)south.b(-280.48+3.5*i,96.94,-2.24,.31,.58,4.5,stone,'concrete')
   for(let i=0;i<2;i++){
     const y=104.65+8.77*i
     south.b(-268.32,y,.67,5.71,.313,2.14,ash,'concrete')
     for(let j=0;j<=16;j++)south.b(-271.13+.347*j,y+.62,1.715,.042,1,.04,zinc)
     south.b(-268.31,y+1.151,1.719,5.74,.059,.063,zinc)
   }
   south.b(-267.22,103.76,1.031,.622,24.29,.734,stone,'concrete')
   south.b(-275.45,94.69,-.77,.54,4.93,.58,stone,'concrete')
   south.strip(-280.64,-269.34,92.04,96.98,8,-4.139,'#37525a',zinc,.766)
   frame(g,line([-280.55,0],[-280.55,-1]),0).strip(-230.63,-226.46,92.02,96.99,3,.02,blue,zinc,.764)
   doors(south,-273.09,level(g,-273.09,226.58)+.081,-4.04,2.26)
   paving(g,-280.53,-265.56,226.51,234.45,'#b3aba2','pavers',.08)
   for(let z of [231.06,232.28]){
     for(let i=0;i<20;i++)B(-284.33+.302*i,93.23,z,.037,1.29,.036,zinc)
     R([-284.51,93.85,z],[-278.45,93.85,z],.068,zinc)
   }
   for(let j=0;j<42;j++){
     const z=167.89+1.427*j
     if(z>178.49&&z<185.83||z>202&&z<207.29)continue
     shrub(g,-262.76,z,.944,.99+.16*Math.cos(j),523+j)
   }
   for(let [i,z] of [170.5,187.06,197.53,210.84,222.74].entries())orchard(g,-261.51,z,107+i)
   paving(g,-255.56,-249.26,175.96,223.37,'#888783','busway',.068)
   for(let i=0;i<=17;i++){
      const z=176.08+2.774*i
      R([-255.39,level(g,-255.39,z)+.091,z],[-249.3,level(g,-249.3,z)+.091,z],.065,pearl)
   }
   parked.forEach((z,i)=>vehicle(g,z,i))
 }
 // The angled salon has two full-width levels above a sheltered entrance.
 // The top of the two-flight stair shares the lobby's datum.
 const baseWalk=89.238,stepW=.393,stairA=-228.59,stairB=-223.26,run=8*stepW
 const depthW=7.2
 const stepTop=n=>baseWalk+(topWalk-baseWalk)*n/16
 function stepsHeight(x){
   if(x<stairA)return baseWalk
   const b=x>=stairB
   return stepTop((b?8:0)+Math.min(8,1+Math.floor((x-(b?stairB:stairA))/stepW)))
 }
 const woodDoors=[157.06,207.62]
 const canopyColumns=[[5.48,1.87],[16.74,.72]]
 const cornerApron=[stairB+run,-205.58,143.63,150.83]
 function wesbrook(g,bld){
   const main=bld[3][0].length===25
   const H=main?104.61:104.21,es=wmShell(g,bld,H,'#e0dfd1','concrete')
   const {block:B,bar:R}=site(g)
   es.forEach((e,i)=>{
     const L=e.L
     if(L<2.52||main&&i===3)return
     const {b,q,strip}=frame(g,e,0)
     const n=Math.max(1,Math.round(L/4.63)),dx=L/n
     b(L/2,H-.135,.148,L+.16,.3,.61,cream,'concrete')
     for(let j=0;j<n;j++){
       const a=dx*j,c=a+dx,m=(a+c)/2
       let foot=g.ground(...e.at(m,.53))+.314
       if(main&&i===6&&(j===0||j===n-1)){
         const door=woodDoors[j?1:0]-154.53
         doors(frame(g,e,0),door,foot+.32,.129,2.17,oak,true)
         b(door,foot+2.93,.041,2.61,.48,.148,cream,'concrete')
         for(let k=0;k<4;k++)b(door,foot+.17-k*.156,.52+k*.31,2.96,.26,.68,ash,'concrete')
       }else if(foot<91.98){
         strip(a+.24,c-.19,foot,Math.min(92.01,foot+1.83),3,.085,'#52605c',stone,.39)
         b(m,foot-.058,.174,dx-.34,.107,.41,stone,'concrete')
       }
       for(let k=0;k<3;k++){
         let y=92.32+3.946*k
         b(m,y+.479,.06,dx-.124,1.12,.14,k?'#aba68e':'#d4d2c4','concrete')
         strip(a+.195,c-.192,y+1.06,y+3.89,3,.112,'#64797c','#e9e9dd',.73)
         b(m,y+1.06,.195,dx-.27,.084,.25,'#787f7b')
       }
       b(a,98.31,.164,.373,12.33,.44,'#e9e8dc','concrete')
     }
   })
   if(!main)return
   const e=es[3],f=frame(g,e,0),{b,q,strip,s}=f,L=e.L
   b(1.724,96.76,.514,3.48,17.58,1.34,'#e6e2d4','concrete')
   strip(.45,3.04,90.53,104.28,2,1.218,'#60828c',zinc,0)
   for(let k=0;k<3;k++)b(1.733,92.13+4.02*k,1.29,2.72,.146,.174,pearl)
   b(4.346,92.08,.531,1.94,7.59,1.25,'#777973','stone')
   strip(5.3,L,91.84,95.52,8,.138,'#405965',zinc,.713)
   doors(f,10.81,topWalk,.277,2.61)
   s('WESBROOK   BUILDING',10.77,94.91,.254,4.07,.36,'#243b49')
   for(let [x,d] of canopyColumns){
     b(x,91.91,d,.5,7.61,.52,cream,'concrete')
   }
   for(let k=0;k<2;k++){
     const y=95.672+k*4.07
     b(10.478,y,1.138,14.69,.353,2.66,cream,'concrete')
     b(10.478,y-.146,1.297,14.77,.113,2.32,'#969586')
     strip(3.65,L-.084,y+.14,y+3.96,10,2.015,'#789398',zinc,.239)
     b(10.478,y+3.32,2.094,13.8,.07,.115,zinc)
     for(let u of [3.67,L-.075]){
       const a=uv(e.at(u,0)),c=uv(e.at(u,2.02)),edge=u<6?line(c,a):line(a,c)
       frame(g,edge,0).strip(0,2.03,y+.165,y+4.04,2,.025,'#74909b',zinc,.239)
     }
   }
   b(10.479,103.936,1.27,14.93,.465,2.89,cream,'concrete')
   b(10.479,104.322,1.017,14.178,.453,2.263,pearl,'concrete')
   b(10.479,104.578,1.018,14.263,.105,2.41,'#697779')
   const z=westDoorZ
   // Solid plinth and side faces reach the turf, including the intermediate landing.
   const slab=(a,c,y,w=depthW)=>B((a+c)/2,(y+88.27)/2,z,c-a,y-88.27,w,'#aaa698','concrete')
   for(let j=0;j<2;j++){
     let x=j?stairB:stairA
     for(let k=0;k<8;k++){
       const a=x+k*stepW,y=stepTop(j*8+k+1)
       slab(a,a+stepW,y)
       B(a+.035,y-.023,z,.082,.046,depthW+.02,'#d2d2c5','metal')
     }
     for(let i of [-1,1]){
       const v=z+i*3.438
       const p=t=>[x+t,stepTop(j*8+1+7*t/run)+.926,v]
       R(p(0),p(run),.057,'#636e70')
       R([x,stepTop(j*8)+.039,v],p(0),.063,'#636e70')
       R([x+run,stepTop(j*8+8),v],p(run),.063,'#636e70')
       for(let k=0;k<8;k++)B(x+(k+.5)*stepW,stepTop(j*8+k+1)-.133,z+i*3.631,stepW,.73,.255,stone,'concrete')
     }
   }
   slab(stairA+run,stairB,stepTop(8))
   slab(stairB+run,-205.58,topWalk)
   for(let i of [-1,1]){
     const v=z+i*3.59
     B(-224.35,stepTop(8)-.181,v,2.23,.632,.354,stone,'concrete')
     const stop=i===-1?-208.68:-217.65
     B((-220.14+stop)/2,topWalk-.16,v,stop+220.14,.631,.349,stone,'concrete')
     R([stairB+run,topWalk+.919,v],[stop,topWalk+.919,v],.062,'#737e7e')
     for(let x=stairB+run;x<stop;x+=1.22)B(x,topWalk+.489,v,.055,.89,.058,'#737e7e')
   }
   paving(g,-234.31,stairA,143.51,150.95,'#b8b8a9','concrete',.056)
   hoops(g,line([-233.56,151.42],[-232.56,151.42]),.4,5,0)
   for(let j=0;j<12;j++){
     const x=-219.68+.877*j
     shrub(g,x,142.53-1.36*Math.sin(j*.312),1.25,1.17+.139*j,923+j)
     shrub(g,x-.23,151.94,.99,1.02+.062*j,563+j)
   }
   for(let j=0;j<6;j++)orchard(g,-227.67+1.44*Math.cos(j),160.68+j*8.96,132+j)
   for(let j=0;j<6;j++)orchard(g,-203.89+j*8.913,132.539+j*2.506,152+j)
   for(let i=0;i<8;i++)shrub(g,-217.96+i*1.126,138.755,.971,.764+.14*(i%4),180+i)
   const sign=frame(g,line([-222.58,139.3],[-222.58,140.3]),level(g,-222.58,140))
   sign.s('Wesbrook Building',.62,1.14,.051,2.05,.56,navy)
   for(let j of [-.482,1.72])sign.b(j,.682,0,.088,1.552,.11,zinc)
 }
 function fnh(g){
   for(let i of [-264.3,-258.4])hoops(g,line([i,263.86],[i+1,263.86]),0,5,0)
   for(let i=0;i<14;i++)shrub(g,-271.93+Math.cos(i*.66)*.547,272.6+i*1.436,1.04,1.01+.175*Math.sin(i),318+i)
   for(let [i,z] of [258.5,277.2,286.3].entries())orchard(g,-267.9,z,141+i)
 }
 function grade(x,z,y){
   if(x>=stairA&&x<cornerApron[1]&&z>=cornerApron[2]&&z<=cornerApron[3])return Math.max(y,stepsHeight(x))
   if(x>=-221.08&&x<=-219&&woodDoors.some(v=>Math.abs(v-z)<1.48)){
     // Four short treads into the two timber side doors.
     const start=Math.max(0,Math.min(4,1+Math.floor((x+220.884)/.31)))
     return y+.144*start
   }
   return y
 }
 function blocks(id,box,bld){
   if(id===10221){
     for(let [a,c,b,d] of mslCores)box((a+c)/2,(b+d)/2,c-a,d-b)
     for(let z of posts)box(-266.03,z,.602,.536)
     for(let z of [231.06,232.28])box(-281.51,z,6.064,.07)
     box(-267.22,231.71,.62,.73);box(-275.45,229.91,.54,.58)
     for(let z of [167.29,186.52,208.16])box(-262.76,z+(z===167.29?5.45:z===186.52?7.45:9.13),1.37,z===167.29?10.9:z===186.52?14.9:18.26)
     parked.forEach((z,i)=>box(-252.76,z,i===3?5.36:4.39,i===3?2.07:1.81))
   }
   if(id===10266&&bld[3][0].length===25){
     for(const [t,d] of canopyColumns){
        let [x,z]=uv(line([-203.38,139.67],[-217.55,149.92]).at(t,d))
        box(x,z,.58,.58)
     }
     box(-218.7,143.62,19.94,.31)
     box(-223.14,150.83,11.09,.31)
     box(-231.01,151.42,5.1,.84)
   }
   if(id===10409){
     box(-323.01,112.45,.84,11.96)
     box(-268.72,141.02,.81,7.35)
     for(let i=0;i<10;i++){
       const z=118.85+i*2.86
       box(-263.72-.0034*(z-131)**2,z,.162,.162)
     }
   }
 }
 return {biology,smith,wesbrook,fnh,blocks,grade}
}
