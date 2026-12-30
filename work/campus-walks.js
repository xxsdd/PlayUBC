import {plants as flora,markPlant,plantAt,shrubAt,named} from './plants29.js'
// Campus 17. Local coordinates follow the survey and the existing West Mall scene.
// The street elevations are estimates from the supplied views, in metres.
export function createDistrict({facade,uv,shrub,grasses,wmShell,site,level,paving,orchard,xy,line,
 wmEdges,wmRail,mass,edgesOf,ShapeUtils,Vector2,wmMarker,commonsEast,wmRibbon,glow,steel,intHouse,swingSpace}){
 const navy='#123355',chalk='#eaece6',stone='#c4c1b3',alu='#bbc6c9',grey='#77838b',char='#303e47',teal='#608592',cedar='#b97545'
 const names={
  10332:'Campus Planning & Development II',10150:'University Services',10362:'Horticulture',10122:'Thunderbird • Hazelton',10121:'Thunderbird • Coast',10215:'Thunderbird • Selkirk',10098:'Thunderbird • Monashee',10079:'Thunderbird • Cassiar',10078:'ICICS / Computer Science',10363:'Hugh Dempster Pavilion',10045:'Bioproducts Institute',10346:'University-Industry Liaison Office',10129:'Donald Rix Building',10111:'Life Sciences Centre',10366:'J.B. Macdonald  /  Dentistry',10103:'Centre for Brain Health',10334:'Detwiller Pavilion',10318:'Koerner Pavilion',10388:'Purdy Pavilion',
 }
 const glass=['#7093a3','#557884','#99b6bd','#416473','#76929a','#71939e','#537889']
 function frame(g,e,y){
  const {panel:q,block:b,bar:r,sign:s,P}=facade(g,e,y)
  function strip(l,h,z,t,num,d=.08,col=teal,m=alu,div=.66){
   let w=(h-l)/num
   for(let i=0;i<num;i++){
    let x=l+i*w
    q(x,x+w,z,t,d,col||glass[(i*3+num)%7],(i+num)%6?'glass':'darkglass')
    if(i)q(x-.032,x+.032,z,t,d+.024,m)
   }
   for(const x of [l,h])b(x,(z+t)/2,d+.05,.075,t-z,.125,m)
   for(const a of [z,t])b((l+h)/2,a,d+.058,h-l+.1,.084,.16,m)
   if(div)q(l,h,z+div*(t-z),z+div*(t-z)+.061,d+.03,m)
  }
  function door(x,w,title,d=.52,trim=char,timber=false){
   const shift=g.ground(...e.at(x,d))-y+.11
   b(x,shift+1.48,d-.18,w,3.1,.45,char)
   strip(x-w/2+.12,x+w/2-.12,shift+.03,shift+2.88,Math.max(4,2*Math.round(w/2)),d+.06,timber?'#835539':'#315564',alu,.82)
   if(timber)for(const a of [-.5,.5]){b(x+a,shift+1.19,d+.14,.96,2.33,.12,'#74503c','wood');q(x+a-.31,x+a+.31,shift+.93,shift+2.14,d+.22,'#354755','darkglass')}
   for(let i of [-1,1])b(x+i*.135,shift+1.14,d+.245,.05,.6,.09,'#ebd397')
   b(x,shift+3.09,d+1,w+.8,.18,2.54,cedar,'wood')
   b(x,shift+3.3,d+1.02,w+.86,.3,2.58,trim)
   for(let i of [-1,1])b(x+i*(w/2-.25),shift+2.985,d+1.65,.55,.045,.09,'#ffe7bf','light')
   s(title,x,shift+3.31,d+2.325,w*.91,.29,trim)
  }
  return {q,b,r,s,P,strip,door}
 }
 function slab(g,e,x,w,h,n){
  const {b,r}=frame(g,e,g.ground(...e.at(x,2))+.06)
  for(let j=0;j<n;j++)b(x,h*(j+1)/(2*n)-.07,1.8+(n-j)*.35,w,h*(j+1)/n+.14,.365,stone,'concrete')
  for(let a of [-1,1]){
   const t=x+a*(w/2-.23)
   r([t,h+1,2.16],[t,1,1.82+n*.35],.052,char)
   for(let i=0;i<=n;i+=2)b(t,h*(n-i)/n+.45,2.16+i*.35,.055,.98,.055,char)
  }
 }
 function hoops(g,e,x,n,d){
  for(let j=0;j<n;j++){
   let t=x+j*1.14,{r}=frame(g,e,g.ground(...e.at(t,d))+.06)
   let last=[t,0,d-.42]
   for(let i=0;i<=6;i++){
    let a=i*Math.PI/6,u=[t,.55+.42*Math.sin(a),d-.42*Math.cos(a)]
    r(last,u,.052,grey);last=u
   }
   r(last,[t,0,d+.42],.052,grey)
  }
 }
 function garden(g,e,x,n,d){
  for(let j=0;j<n;j++){
   let [u,v]=uv(e.at(x+j*.83,d))
   shrub(g,u,v,.58+.09*Math.sin(j),.57+.19*Math.cos(1.8*j),j+2)
   if(j%3===0)grasses(g,u+.33,v-.2,j+1)
  }
 }
 function xyz(x,y,z){const [u,v]=xy(x,z);return [u,y,v]}
 function memorial(g,id){
  if(id===10101){
   const e=line([-579,-281.98],[-549.7,-281.98]),{b,r}=frame(g,e,85.77)
   for(let j of [3,5.4,7.8,10.2,12.6])b(j,2.37,.54,.13,4.9,.23,stone,'concrete')
   hoops(g,e,18.5,7,5.4)
   for(let j of [6,10.4]){r([j,.03,5],[j,.98,5],.056,grey);r([j,.98,5],[j,1.37,.76],.056,grey);r([j,.34,.76],[j,1.37,.76],.056,grey)}
   return
  }
  // Solid east end with perforated concrete skin, paired vertical lights and deep soffit.
  const e=line([-480.8,-282],[-480.8,-304.13]),{b,strip,s}=frame(g,e,87.42)
  for(let j=0;j<8;j++){
   let start=2.765*j
   if(j===3||j===4){strip(start+.06,start+2.71,3.56,14.05,3,.49,'#5e7278',alu,.5);continue}
   for(let k=0;k<4;k++){
    const z=3.46+2.66*k
    b(start+1.38,z+1.325,.31,2.75,2.64,.44,(j+k)%2?'#e1dfd5':'#e5e3d9','concrete')
    for(let t=0;t<8;t++)b(start+.17+t*.346,z+1.32,.542,.029,2.55,.023,'#b7b8ac')
   }
  }
  b(11.05,3.47,.35,22.45,.32,.64,chalk,'stone')
  b(11.05,14.2,.36,22.5,.38,.65,chalk,'stone')
  for(let t of [.23,10.8,11.35,21.87])b(t,1.61,.26,.27,3.65,.46,chalk,'concrete')
  strip(5,15.4,.05,3.37,7,-2.03,'#31494e',alu,.8)
  const f=line([-530,-282],[-480.8,-282])
  for(let j=0;j<=8;j++)frame(g,f,87.42).b(.18+j*6.1,8.9,.34,.16,10.9,.56,chalk,'concrete')
  garden(g,f,10,32,4.22);garden(g,f,15,23,6.23)
  for(let i=0;i<5;i++)orchard(g,-516+i*7.2,-274,39+i)
  plaza(g)
 }
 function plaza(g){wyman16(g)}
 function utilities(g,b,id){
  let y=g.base,H=b[1],edges=wmShell(g,b,y+H,'#dfded6',id===10332?'brick':'concrete','#838986')
  for(let [i,e] of edges.entries()){
   let L=e.L,{b:B,strip,q,door,s}=frame(g,e,y)
   if(L<4)continue
   for(let k=0;k<2;k++){
    let h=k?H-2.1:H-5.95
    if(!k&&id===10150&&[0,18,21,23].includes(i)){
     for(let j=3.5;j<L-2.7;j+=6.6){
      B(j,1.93,.12,5,4.2,.33,'#777f7d')
      for(let t=0;t<12;t++)q(j-2.38,j+2.38,.17+t*.32,.46+t*.32,.3,t===7?'#425562':'#a9adac')
      for(let a of [-2.57,2.57])B(j+a,.45,1,.14,1.12,.14,'#f0b640')
     }
    }else strip(.82,L-.82,h,h+(id===10362?1.23:1.48),Math.ceil(L/1.46),.08,k?'#557372':'#65777a',grey,.73)
    B(L/2,h-.16,.2,L,.18,.5,chalk,'concrete')
   }
   B(L/2,H-.25,.15,L+.16,.32,.51,alu)
   for(let j=1.6;j<L;j+=7.8)B(j,H/2,.21,.155,H,.32,chalk,'concrete')
   if(id===10362&&i===4){wmRail(g,e,0,L,g.ground(...e.at(L/2,2.1))+.1,2.1,chalk);s('HORTICULTURE',7,2.4,.46,3.2,.42,navy);garden(g,e,2,28,1)}
   if(id===10332&&i===(edges.length>8?5:2)){door(L*.54,5.8,names[id]);garden(g,e,1,6,2);garden(g,e,L-5,6,2)}
   if(id===10150&&i===18){s('UNIVERSITY SERVICES BUILDING',L*.48,5.26,.56,10,.72,navy);for(let j=0;j<4;j++)car(g,-661.7,442+j*6.9,j,true,true)}
  }
  if(id===10362){
   const {bar:R,block:B,P}=site(g),h=level(g,-617,467)
   for(let x=-634;x<-613;x+=7){
    B(x,h+1.6,469,6.92,3.32,26,'#93b5b3','glass')
    for(let a of [-1,1]){
     const X=x+a*3.48
     g.quad([P(X,h+3.25,456),P(X,h+3.25,482),P(x,h+4.94,482),P(x,h+4.94,456)],'#b9cfd0','glass')
     for(let j=456;j<=482;j+=1.3){
      R([X,h+3.24,j],[x,h+4.97,j],.084,chalk);B(X,h+1.6,j,.1,3.4,.1,alu)
     }
    }
   }
  }
 }
 function residence(g,b,id){
  const H=b[1],y=g.base,es=wmShell(g,b,y+H,'#ac7959','brick','#695d50'),front=es.reduce((a,e)=>a.L>e.L?a:e)
  for(const e of es){
   const L=e.L,{b:B,q,strip,door}=frame(g,e,y)
   if(L<2.4)continue
   let n=Math.max(1,Math.floor(L/3.41))
   for(let j=0;j<n;j++){
    const x=L*(j+.5)/n
    for(let k=0;k<4;k++){
     let h=H*(k+.31)/4,w=Math.min(1.02,L/n*.33)
     q(x-w-.09,x+w+.09,h-.09,h+1.68,.072,'#e2ddd0','metal')
     q(x-w,x-.035,h,h+1.57,.101,glass[(k*3+j)%7],'darkglass')
     q(x+.035,x+w,h,h+1.57,.101,'#537079','glass')
     q(x-w,x+w,h+1.06,h+1.12,.119,chalk)
    }
   }
   B(L/2,H-.37,.08,L,.46,.29,'#9c866c','stone')
   B(L/2,H*.753,.08,L,.22,.24,'#dbcdb6','concrete')
   if(e===front&&L>10){
    const x=L*.49
    B(x,H/2,.56,4.97,H+.1,1.29,'#9d7757','brick')
    for(let k=1;k<4;k++)strip(x-1.97,x+1.97,H*k/4+.15,H*(k+1)/4-.18,4,1.25,'#67828c',chalk,.52)
    door(x,4.87,names[id],1.36,navy)
    garden(g,e,1,Math.floor(L*.39),2.06)
   }
  }
 }
 // The low ICICS wing meets the taller CS labs at the pedestrian cut.
 function computing(g,b,es,y,H){
  const p=b[3][0],rear=[...p.slice(0,9),xy(-381.16,580.2),...p.slice(36)]
  const back=wmShell(g,[null,null,null,[rear]],y+H,'#c1c9cb','metal')
  for(const i of [8,9])for(let k=0;k<4;k++)
   frame(g,back[i],y).strip(.81,back[i].L-.73,15.5+k*3.55,17.5+k*3.55,Math.ceil(back[i].L/2.44),.12,'#738e9c')
  const pale='#e4e1d7',jamb='#c9c3b6',trim='#f2f3ee'
  function bays(r,l,end,n,projection=false){
   const {b:B,q:Q,strip}=frame(g,r,y),w=(end-l)/n
   B((l+end)/2,13.99,.32,end-l,1.57,1.25,pale,'concrete')
   B((l+end)/2,.61,.28,end-l,.94,1.16,'#a7a296','concrete')
   for(let j=0;j<=n;j++){
    const t=l+w*j
    B(t,6.83,.39,.43,13.66,1.04,jamb,'concrete')
    if(j===n)continue
    strip(t+.24,t+w-.24,-.45,.35,3,.16,'#506369',alu,0)
    for(let k=0;k<3;k++){
     const h=1.14+4.05*k
     B(t+w/2,h+.61,.35,w-.38,1.32,.88,trim,'concrete')
     for(let a=1;a<4;a++)Q(t+w*a/4-.014,t+w*a/4+.014,h,h+1.24,.802,'#bcc2bd')
     strip(t+.22,t+w-.22,h+1.29,h+3.32,2,.21,(j+k)%4?'#6d9198':'#95afae',trim,.79)
     Q(t+.22,t+w-.22,h+3.36,h+4,.15,'#394c50','darkglass')
    }
   }
   if(!projection)return
   const a=l+(l===0?2*w:0),b=end-(l===0?0:2*w),m=(a+b)/2
   B(m,7.21,.93,b-a,4.47,.66,grey)
   strip(a,b,5.28,9.19,Math.round((b-a)/1.77),1.29,'#568f9d',trim,.25)
   for(const z of [5.18,9.27])B(m,z,.82,b-a+.22,.54,1.46,trim)
   for(const x of [a,b])B(x,7.21,.91,.145,4.37,1.29,trim)
   for(const z of [6.71,8.51])Q(a,b,z,z+.064,1.38,trim)
  }
  const r=line([-417.37,548.4],[-417.37,616.6]),m=r.L/2
  bays(r,0,m-3.31,8,true)
  bays(r,m+3.31,r.L,8,true)
  for(const i of [13,27,32])bays(es[i],.18,es[i].L-.18,6)
  for(const i of [9,17,23,31,34]){
   const {b:B,q:Q}=frame(g,es[i],y),L=es[i].L
   B(L/2,7.34,.37,L,14.72,1.12,pale,'concrete')
   for(let j=0;j<5;j++)Q(0,L,1+j*3,1.038+j*3,.95,'#a99f90')
   for(let j=1;j<3;j++)Q(j*L/3,j*L/3+.029,0,14.64,.95,'#bfbcb1')
  }
  const {strip,b:B,r:R,q:Q}=frame(g,r,y)
  const {sign,P}=facade(g,r,y)
  const foot=g.ground(...r.at(m,1.14))-y+.9
  strip(m-3.08,m+3.08,foot,14.66,5,.38,'#46737f',alu,.64)
  // Curved cap to the tall glazed stair, sloping down towards Agronomy.
  const arc=u=>15.06+1.75*(1-((u+3.11)/6.22)**2)
  for(let i=0;i<12;i++){
   const a=-3.12+i*.52,b=a+.52
   g.quad([P(m+a,14.56,.39),P(m+b,14.56,.39),P(m+b,arc(b),.39),P(m+a,arc(a),.39)],'#456d75','glass')
   g.quad([P(m+a,arc(a),-4),P(m+b,arc(b),-4),P(m+b,arc(b),.48),P(m+a,arc(a),.48)],pale,'metal')
   g.quad([P(m+b,14.54,-4),P(m+a,14.54,-4),P(m+a,arc(a),-4),P(m+b,arc(b),-4)],pale,'metal')
   R([m+a,arc(a),.51],[m+b,arc(b),.51],.18,trim)
   if(i%3===0)R([m+a,14.52,.42],[m+a,arc(a),.42],.066,trim)
  }
  for(const x of [-3.12,3.12]){
   g.quad([P(m+x,14.54,.4),P(m+x,14.54,-4),P(m+x,arc(x),-4),P(m+x,arc(x),.4)],pale,'metal')
  }
  for(let j=0;j<4;j++){
   const a=m-2.36+1.18*j
   B(a+.59,foot+1.29,.51,1.18,2.58,.21,trim)
   for(const h of [.17,1.29])Q(a+.09,a+1.09,foot+h,foot+h+1,.63,'#304653','darkglass')
   B(a+(j%2?.17:1),foot+1.24,.73,.047,.58,.06,alu)
  }
  for(const h of [3.8,5.19,10.35,13.57])B(m,h,.57,6.37,.107,.26,alu)
  B(m,5.21,1.14,6.72,.17,2.26,pale)
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){
   const a=m-3.12+i*1.56
   R([a,3.8+j*1.39,1.79],[a+1.56,5.19-j*1.39,1.79],.053,trim)
  }
  B(m,3.71,1.2,6.48,.34,1.47,pale)
  sign('ICICS  /  CS    BUILDING',m,3.71,1.95,5.53,.33,pale,char)
  for(let j=0;j<13;j++){
   const point=a=>[m+1.14*Math.cos(a),7.06+1.17*Math.sin(a),1.26+.54*Math.cos(3*a)]
   R(point(j*2.4),point(j*2.4+2.5),.128,['#b12f37','#267295','#23344b'][j%3])
  }
  for(const t of [m-2.24,m+2.24]){
   R([t,foot+.93,1.5],[t,foot+.03,4],.067,alu)
   for(const d of [1.5,3.92])B(t,foot+.44-(d-1.5)*.36,d,.064,1.04,.064,alu)
  }
  const fence=frame(g,es[27],y)
  for(let j=0;j<7;j++){
   const a=.6+j*1.7
   fence.b(a,.25,1.49,.076,1.24,.09,trim)
   for(let k=0;k<2;k++)fence.r([a,-.18+k*.95,1.49],[a+1.7,.77-k*.95,1.49],.045,trim)
  }
  for(const h of [-.18,.82])fence.b(6.55,h,1.49,11.96,.08,.1,trim)
 }
 function labs(g,b,id){
  const y=g.base,H=b[1],ic=id===10078,tef=id===10346,rix=id===10129,bio=id===10045
  const color=tef?'#d5a07c':rix?'#bfb49e':bio?'#aaa597':'#dedfda'
  const es=wmShell(g,b,y+(ic?14.7:H),color,'concrete','#848889')
  if(ic)computing(g,b,es,y,H)
  for(const [i,e] of es.entries()){
   if(ic&&i>=9&&i<=34)continue
   const {b:B,q,strip,door,r}=frame(g,e,y),L=e.L
   if(L<1.78)continue
   let N=ic?7:tef?6:rix?5:4,f=H/N,zinc=ic&&[0,40,41,42,43,44,45,7].includes(i)
   if(zinc){
    for(let k=0;k<N;k++){
     const a=f*k
     B(L/2,a+f*.5,.18,L-.01,f-.05,.48,k%2?'#cdd1d2':'#d9dcdc')
     const l=Math.min(1.2,L*.07)
     strip(l,L-l,k?a+1.01:-.66,a+f-.64,Math.ceil(L/2.47),.5,k?'#8eaeb9':'#3c5964',alu,.73)
    }
    if(i===0){
     B(6.1,H*.51,.88,11.8,H*1.025,2.06,grey)
     for(let k=0;k<N;k++)strip(.28,11.84,k*f,(k+1)*f,6,1.96,'#8ab0bc',alu,.5)
     door(14.8,8.7,'ICICS   /   COMPUTER SCIENCE',1.18)
    }
    continue
   }
   let count=Math.max(1,Math.round(L/(ic?4.5:5.3))),w=L/count
   for(let k=0;k<N;k++){
    let a=k*f
    if(bio||ic||rix)B(L/2,a+.48,.145,L,.94,.44,color,'concrete')
    if(tef&&k===0){strip(.2,L-.2,-1.1,f-.3,Math.ceil(L/1.84),.21,'#415e67',alu,.73);continue}
    for(let j=0;j<count;j++){
     let x=(j+.5)*w,d=w*(bio?.43:.415)
     strip(x-d,x+d,a+1,a+f-.65,Math.max(2,Math.round(w/1.57)),.15,(j+2*k)%5===3?'#69858f':'#86a4ae',ic?alu:grey,.69)
    }
    if(bio||rix||ic)B(L/2,a+f-.51,.27,L,.19,.74,alu)
   }
   for(let j=0;j<=count;j++){
    if(j%2!==0&&bio)continue
    B(w*j,H/2,.27,ic?.48:.22,H+.05,ic?.9:.59,ic?'#dcd8c9':stone,'concrete')
   }
   if(bio&&i===9){
    door(11,6.6,names[id],.91)
    B(25,1.97,.53,5.5,4.4,1.11,grey)
    for(let k=0;k<14;k++)B(25,k*.3,.98,5.3,.26,.31,alu)
    B(25,4.34,1.67,8,.23,4.7,char)
   }
   if(tef&&i===3){
    for(let j=0;j<5;j++)strip(3,L*.6,5+4.63*j,9.6+4.63*j,6,.81,'#78a3b8',alu,.3)
    for(let j of [2.83,L*.6])B(j,15.3,.59,.51,30.7,1.32,color,'stone')
    door(10,8.3,'TEF III   /   University-Industry Liaison Office',.9)
   }
   if(rix&&i===31){
    door(L*.68,6.25,'UBC   /   Urgent and Primary Care Centre',.94,'#166672')
    B(L*.7,3.67,1.71,L*.6,.14,3.88,'#aa3c31')
    if(rix){
     B(1.98,H*.5,.66,4.07,H,1.47,grey)
     for(let k=0;k<5;k++)strip(.07,3.93,k*f+.1,(k+1)*f-.11,3,1.46,'#56818e',alu,.55)
    }
   }
  }
  if(ic){
   // Enclosed truss across the open pedestrian cut between the wings.
   const t=y+8.32
   mass(g,-381.9,-369.5,601.9,606.2,t,t+3.74,'#456070','darkglass')
   for(let z of [601.8,606.3]){
    const {block:B,bar:R}=site(g)
    for(let h of [t,t+3.76])B(-375.7,h,z,12.6,.27,.43,grey)
    for(let k=0;k<6;k++){
     let x=-381.85+k*2.06
     B(x,t+1.89,z,.11,3.7,.19,alu)
     R([x,t+.14+(k%2)*3.45,z],[x+2.06,t+3.59-(k%2)*3.45,z],.129,alu)
    }
   }
   for(let j=0;j<5;j++)orchard(g,-344.5,553+10.7*j,119+j)
   lot(g,false)
  }
 }
 function life(g,b){
  const H=b[1]-3.7,y=g.base,es=wmShell(g,b,y+H,'#c79268','brick','#848580')
  for(const [i,e] of es.entries()){
   let L=e.L,{b:B,q,strip,door}=frame(g,e,y)
   if(L<2.52)continue
   if(i===126||i===122){
    for(let k=0;k<6;k++)strip(.1,L-.1,k?4.7*k:-.85,4.7*(k+1),Math.ceil(L/2),.31,'#658994',char,.63)
    for(let j=0;j<24;j++)B(L/2,5.44+j*.94,.79,L,.1,1.06,alu)
    B(L/2,4.44,1.46,L+.44,.34,3.7,grey)
    door(L/2,8.73,i===126?'LIFE SCIENCES CENTRE    /    EAST ATRIUM':'LIFE SCIENCES CENTRE',.82)
    continue
   }
   const n=Math.max(1,Math.round(L/4.21)),w=L/n
   for(let j=0;j<n;j++){
    const x=(j+.5)*w
    B(j*w,H/2,.38,.65,H,.87,'#c28858','brick')
    for(let k=0;k<6;k++){
     const h=k*4.59+.58
     q(x-w*.401,x+w*.401,h,h+3.33,.104,'#354048')
     q(x-w*.36,x+w*.36,h+.15,h+3.17,.135,glass[(j+2*k)%7],'glass')
     q(x-.043,x+.043,h,h+3.32,.17,alu)
     q(x-w*.38,x+w*.38,h+2.49,h+2.57,.174,alu)
     B(x,h,.22,w-.51,.13,.53,'#cbc7b6','stone')
    }
   }
   if([120,124,128].includes(i))garden(g,e,1,Math.floor((L-2)*1.1),1.56)
  }
  for(let i=0;i<10;i++)orchard(g,-132+12.69*i,621.57,62+i)
 }
 // Wesbrook Mall. Anchor the open storey to the sidewalk, independently
 // of the terrain at the opposite end of the building.
 const frost='#e9ede9',zinc='#939fa2',blueRail='#1f3242'
 function shaft(g,x,z,bottom,top,r,c,dx=0,dz=0,n=12){
  const p=(j,u)=>xyz(x+u*dx+r*Math.cos(j*2*Math.PI/n),bottom+u*(top-bottom),z+u*dz+r*Math.sin(j*2*Math.PI/n))
  for(let j=0;j<n;j++)g.quad([p(j+1,0),p(j,0),p(j,1),p(j+1,1)],c,'metal')
 }
 // Separate glazing, gaskets, transoms and opaque spandrels. The sill and
 // the projecting frame catch the sunlight independently of the glass.
 function curtain(g,e,y,l,h,lo,hi,step,n,d=.08,tint=0,trim=blueRail){
  const {b:B,q}=frame(g,e,y),w=(h-l)/Math.ceil((h-l)/step),row=(hi-lo)/n
  const colors=[
   ['#24445d','#345771','#345372','#233f58','#375b74','#365666'],
   ['#536f73','#537780','#4a676b','#627f84','#40616c','#506c71'],
   ['#142438','#192f45','#203850','#163451','#1b3550','#2b465d'],
   ['#374849','#424c4c','#394948','#2c4041','#344444','#495351']
  ][tint]
  for(let j=0;j<n;j++){
   const a=lo+j*row
   for(let k=0,x=l;x<h-.02;x+=w,k++){
    q(x,x+w,a,a+row,d,colors[(k*5+j*3+Math.floor(k/3))%6],tint===1?'glass':'darkglass')
    if(j===0)B(x,(lo+hi)/2,d+.043,.066,hi-lo,.113,trim)
   }
   B((l+h)/2,a,d+.043,h-l,.084,.125,trim)
  }
  B(h,(lo+hi)/2,d+.044,.066,hi-lo,.12,trim)
  B((l+h)/2,hi,d+.042,h-l,.085,.13,trim)
 }
 const columns=[
  [53.2,388.6],[54.45,388.6],[61.45,388.6],[62.7,388.6],[69.8,388.6],[70.95,388.6],[77.45,388.6],[78.72,388.6],
  [53.2,395.55],[61.45,395.55],[69.8,395.55],[77.45,395.55],[78.72,395.55],
  [53.2,402.8],[61.45,402.8],[69.8,402.8],[77.45,402.8],[78.72,402.8],
  [77.45,410],[78.72,410],[77.45,417.2],[77.45,424.4]
 ]
 const patio=[51.3,79.95,386.7,425.6]
 function porchFloor(x,z){
  if(x<51.3||x>=82.35||z<384.3||z>=425.6)return 0
  const distance=Math.max(x-patio[1],patio[2]-z)
  return 95.88-.133*Math.max(0,Math.ceil(distance/.4))
 }
 // V15. Vertical coordinates are absolute. The ground follows the same
 // grade as collision, including the slope across West Mall.
 function foot15(g,points,y,t,c,mat='concrete',cap=c){
  const p=points.map(([x,z])=>xy(x,z)),es=points.map((pt,i)=>line(pt,points[(i+1)%p.length]))
  for(const tri of ShapeUtils.triangulateShape(p.map(a=>new Vector2(...a)),[])){
   const coords=h=>tri.map(i=>[p[i][0],h,p[i][1]])
   g.tri(coords(t),cap,'metal');g.tri(coords(y).reverse(),c,mat)
  }
  for(const e of es)frame(g,e,0).q(0,e.L,y,t,0,c,mat)
  return es
 }
 function yardPost(g,x,z,c,h=1.01,r=.076,collar=true){
  const y=level(g,x,z)+.085
  shaft(g,x,z,y-.14,y+h,r,c,0,0,9)
  shaft(g,x,z,y+.006,y+.095,r*1.34,c,0,0,9)
  if(collar)shaft(g,x,z,y+h-.17,y+h-.105,r*1.028,'#e8e6d6',0,0,9)
  site(g).block(x,y+h,z,r*1.54,.04,r*1.54,c)
 }
 function recessDoor(g,e,x,h,d,w=2.83,c='#b2bbbd',glass='#273c3c'){
  const {b:B,q}=frame(g,e,h)
  B(x,1.27,d,w+.18,2.67,.16,'#1e2b2c')
  for(const j of [-1,1]){
   const m=x+j*w*.25
   q(m-w*.25+.045,m+w*.25-.045,.07,2.49,d+.102,glass,'darkglass')
   B(m,.156,d+.142,w*.5,.197,.09,c)
   B(m,.95,d+.155,w*.5,.054,.082,c)
   B(x+w*.5*j,1.28,d+.146,.089,2.56,.102,c)
   B(x+j*.157,1.13,d+.257,.049,.59,.062,alu)
   B(m,1.42,d+.197,.145,.118,.022,'#e8d060')
  }
  B(x,1.28,d+.15,.108,2.59,.11,c)
  B(x,2.545,d+.145,w+.09,.105,.11,c)
 }
 function rack15(g,x,z,num,dir=1,tone=grey,y0=0,occupied=true){
  // Hoop profiles, wheels, frames, pedals, saddle and handlebars
  const {bar:R,block:B}=site(g)
  for(let j=0;j<num;j++){
   const u=x+(dir===1?j*.88:0),v=z+(dir===1?0:j*.88)
   const y=y0||level(g,u,v)+.13
   const pt=(a,h,d=0)=>[u+(dir===1?d:a),y+h,v+(dir===1?a:d)]
   let p=pt(-.4,-.06)
   for(let k=0;k<=8;k++){
    const t=k*Math.PI/8,q=pt(-.4*Math.cos(t),.53+.39*Math.sin(t))
    R(p,q,.045,tone);p=q
   }R(p,pt(.4,-.06),.045,tone)
   if(!occupied||j%5===3)continue
   let side=j%2===0?1:-1
   const a=(x,h)=>pt(x*side-.13+.07*(j%3),h,.245+.04*h)
   const color=['#4d7b8a','#9c4b32','#3e5353','#858987','#28569c','#babdb7'][j%6]
   for(const n of [-.52,.52]){
    let p=a(n+.339,.34)
    for(let k=1;k<=14;k++){
     let t=k*Math.PI/7,q=a(n+.339*Math.cos(t),.34+.339*Math.sin(t))
     R(p,q,.037,'#1f2526');if(k%3===0)R(a(n,.34),q,.012,alu);p=q
    }
   }
   for(const [p,q] of [[[0,.33],[-.52,.34]],[[0,.33],[-.16,.915]],[[-.52,.34],[-.125,.76]],[[0,.33],[.355,.77]],[[-.132,.75],[.355,.77]],[[.52,.34],[.304,1.05]]])R(a(...p),a(...q),.037,color)
   B(...a(-.16,.934),dir===1?.135:.249,.06,dir===1?.249:.135,'#252726')
   B(...a(.304,1.05),dir===1?.53:.05,.045,dir===1?.05:.53,'#353c3a')
  }
 }
 function bench15(g,e,x,d,l=2.12,h=0,paint='#987453',back=false){
  const y=h||g.ground(...e.at(x,d))+.127,{b:B,r}=frame(g,e,y)
  for(let k of [-1,1]){
   const a=x+(l/2-.165)*k
   B(a,.209,d,.118,.467,.541,back?paint:grey)
   if(back)B(a,.65,d-.235,.086,.756,.09,paint)
  }
  for(let j=0;j<5;j++)B(x,.454,d+.111*(j-2),l,.067,.099,paint,'wood')
  if(back){
   B(x,.982,d-.235,l,.084,.09,paint,'wood')
   for(let i=0;i<3;i++)for(let k of [-1,1])r([x+(i-1)*l/3-k*l/7,.5,d-.24],[x+(i-1)*l/3+k*l/7,.963,d-.24],.048,paint)
  }
 }
 // Deck heights and tread extents are shared by the mesh and player controller.
 const westFlights=[
 // start x, low z, high z, no. of risers, run, first level, landing level, landing end
  [-621.49,150.46,155.62,28,.34,87.447,92.50,-605.74],
  [-622.13,166.15,169.96,3,.36,87.679,88.257,-616.19],
  [-619.43,177.26,182.08,7,.36,87.744,88.98,-611.16]
 ]
 function riser15(x,f){
  const [a,b,c,n,d,y,h]=f,t=(x-a)/d
  return y+(h-y)*Math.max(0,Math.min(n,Math.floor(t+1e-7)+1))/n
 }
 function stair15(g,i,rail=true){
  const f=westFlights[i],[a,b,c,n,d,y,h,e]=f,{block:B,bar:R}=site(g),l=a+n*d
  for(let j=0;j<n;j++){
   const x=a+j*d,t=riser15(x+d*.5,f)
   mass(g,x,x+d+.002,b,c,y-.44,t,'#aba9a1')
   B(x+.019,t+.007,(b+c)/2,.039,.016,c-b,'#d8d8cc')
  }
  mass(g,l,e,b,c,Math.min(y,h)-.51,h,'#b9b9af','pavers')
  if(!rail)return
  for(let j of [-1,1]){
   const z=(b+c)/2+j*((c-b)/2-.23)
   R([a-.09,y+1,z],[l,h+1,z],.064,grey)
   R([l,h+1,z],[l+.68,h+1,z],.064,grey)
   for(let k=0;k<=n;k+=Math.ceil(n/7))B(a+k*d,y+.49+(h-y)*k/n,z,.059,1.05,.059,grey)
   B(l+.66,h+.49,z,.057,1.03,.057,grey)
  }
 }
 function westHeight(x,z,y){
  let h=0
  if(x>=-625&&x<-592&&z>=149&&z<183){
   // The three paved approaches are graded. Blend the step controller up
   // to paving height on the last metre instead of climbing it in one frame.
   for(const f of westFlights)if(x>=f[0]-1.8&&x<f[0]&&z>=f[1]&&z<=f[2]){
    const t=(x-f[0]+1.8)/1.8
    h=Math.max(y,y+(f[5]-y)*t*t)
   }
   for(const f of westFlights)
    if(x>=f[0]&&x<f[7]&&z>=f[1]&&z<f[2])h=riser15(x,f)
   if(x>=-616.19&&x<-601.13&&z>=166.15&&z<169.96)h=Math.max(h,88.257+(x+616.19)*.096)
   if(x>=-605.74&&x<=-598.39&&z>=150.46&&z<157.24)h=92.50
  }
  return h
 }

 // Street-side atrium. The blue metal return turns the corner and accepts
 // the suspended glass link. The lane runs below it, north to south.
 function link15(g){
  const {block:B,bar:R}=site(g),clad='#6e879b',slate='#475660',silver='#b6c3c9'
  mass(g,17.25,21.68,405.34,415.9,95,110.91,slate,'metal')
  const [n,, ,w]=edgesOf(17.25,21.68,405.34,415.9)
  for(const e of [n,w]){
   const {b:b,q}=frame(g,e,0)
   for(let i=0;i<4;i++)for(let k=0;k<Math.ceil(e.L/2.19);k++){
    const dx=e.L/Math.ceil(e.L/2.19)
    q(k*dx+.015,(k+1)*dx-.015,97.87+i*3.25,101.09+i*3.25,.073, (i+k)%4===0?'#8195a6':clad)
   }
   b(e.L/2,97.88,.12,e.L+.044,.088,.22,silver)
   curtain(g,e,0,.07,e.L-.08,95.36,97.81,1.32,1,.104,3,slate)
   for(let j=0;j<9;j++)b(e.L*.51,109.24+j*.113,.089,1.19,.095,.10,'#303e48')
  }
  for(let x of [18.18,18.53,18.89])shaft(g,x,408,110.94,112.91+(x-18),.094,alu)
  // Slim silver lip, smoke glass above two rows of graphite panels.
  const bridge=edgesOf(9.14,17.53,409.89,415.14)
  mass(g,9.14,17.53,409.89,415.14,101.18,108.42,slate,'metal')
  mass(g,9.05,17.61,409.72,415.31,101.04,101.24,silver,'metal')
  for(const e of bridge.slice(0,2)){
   const {b:b,q}=frame(g,e,0),W=e.L/6
   for(let k=0;k<6;k++){
    q(W*k+.014,(k+1)*W-.014,101.24,103.99,.08,k===2?'#44505a':'#3d4651')
    q(W*k+.022,(k+1)*W-.022,104,108.37,.07,['#57747a','#526f79','#6c8086','#48606a'][k%4],'glass')
    b(k*W,106.18,.124,.066,4.41,.12,'#495961')
   }
   for(let t of [104,107.3,108.41])b(e.L/2,t,.11,e.L,.088,.16,t>108?silver:slate)
  }
  shaft(g,14.92,410.6,95.13,101.12,.174,'#c5c8be')
  B(14.92,100.94,410.6,.69,.23,.72,alu)
  for(let x of [11.44,15.13])B(x,101.02,412.39,.32,.06,1.21,'#ffe1ab','light')
  paving(g,9.88,17.77,400.14,447.29,'#646460','matte',.113)
  paving(g,14.24,17.79,401.34,447.42,'#cbc9be','pavers',.157)
  paving(g,14.23,39.42,400.11,404.91,'#cac9c3','pavers',.178)
  for(let z=404;z<445;z+=2.62)if(Math.abs(z-410.6)>1.53)yardPost(g,14.29,z,'#474e50',.97,.078)
  for(let x=17.03;x<39;x+=3.44)yardPost(g,x,400.36,'#464d50',.91,.082)
  bench15(g,line([25,402.03],[17.4,402.03]),4.82,.19,2.52)
  for(let j=0;j<8;j++)shrub(g,16.91,419.22+j*1.16,.89,.92,j)
  for(let i=0;i<15;i++)shrub(g,23.73+.89*i,400.97,.73,.59,i)
  // Return and mullion clips on the transparent corner.
  for(let i=0;i<4;i++)B(17.66,97.2+i*3.9,405,.145,3.86,.152,slate)
  // One panel joint per module on both returns.
  for(let z of [405.4,407.47,409.58,411.69,413.8,415.83])B(17.154,104.39,z,.041,12.98,.044,'#506675')
  for(let y of [97.891,101.11,104.37,107.62,110.862])B(17.154,y,410.59,.041,.044,10.48,'#526470')
 }
 // The upper stories follow the measured perimeter. The plan at grade
 // excludes the entire south-east overhang, not just its visible frontage.
 const koernerGround=[ [2.5,348.3],[2.5,332.9],[-23,332.7],[-23,330.2],[-39.4,330.3],[-39.4,348.7],[-98.2,348.6],[-98.3,429.5],[-39.5,429.3],[-39.5,446.8],[-23.3,446.8],[-23.2,444.8],[-15.6,444.7],[-15.55,412],[-16.5,403.5],[-16.4,374.5],[5.8,374.6],[5.8,368.2],[9.3,368.3],[9.3,354.2],[6.1,354.2],[6.2,348.4] ]
 const koernerPiers=[[-13.35,404.49],[-13.35,415.9],[-13.35,427.71],[-3.47,404.49],[-3.47,416.12],[-3.47,427.71],[3.01,405.19],[3.01,416.12],[3.01,427.71],[8.77,410.1],[8.77,421.66]]
 function koerner15(g,b){
  const {block:D,bar:R}=site(g),sand='#cbc4ae',warm='#d6cfb8',lead='#454b48',skin='#635e50',nav='#15376e'
  const bot=98.97,cap=114.39,slab=4.55,glazing=['#253939','#354344','#223033','#334142','#414942']
  const es=foot15(g,b[3][0].map(uv),bot,cap,'#625f53','concrete','#8d9189')
  for(const [i,e] of es.entries()){
   let {b:B,q,s,P,r}=frame(g,e,0),L=e.L
   if(L<.4)continue
   let m=Math.max(1,Math.round(L/1.87)),w=L/m
   // The sill projects less than the lintel. All window panes slope out
   // toward the top, including returns at the offsets in the wings.
   for(let k=0;k<3;k++){
    const a=bot+k*slab,lo=a+2.94,hi=a+slab-.04
    B(L/2,a+1.445,.544,L+.98,2.91,1.136,sand,'concrete')
    B(L/2,a+.044,.54,L+1.09,.086,1.175,'#aea890')
    B(L/2,a+2.916,.65,L+1,.091,1.076,warm,'concrete')
    B(L/2,hi,.6,L+.35,.084,1.113,lead)
    q(0,L,lo,hi,.036,lead)
    for(let j=0;j<m;j++){
     const x=j*w
     if(j%3===0&&j>0)q(x-.016,x+.016,a+.079,a+2.86,1.122,'#998f79')
     const pane=(l,t,h,v,d,c,mat)=>g.quad([P(l,h,.38+(h-lo)*.39+d),P(t,h,.38+(h-lo)*.39+d),P(t,v,.38+(v-lo)*.39+d),P(l,v,.38+(v-lo)*.39+d)],c,mat)
     pane(x,x+w,lo,hi,0,glazing[(j+k+i)%5],'darkglass')
     if(w>1.1&&(j+3*k+i)%5===2){
      const f=x+w*.53
      pane(f,x+w-.042,lo+.066,hi-.05,.015,'#919791','matte')
      for(let h=0;h<4;h++)pane(f+.04+h*w*.108,f+.079+h*w*.108,lo+.077,hi-.063,.026,'#737b76','metal')
     }
     r([x,lo,.38],[x,hi,.38+(hi-lo)*.39],.072,lead)
    }
    r([L,lo,.38],[L,hi,.38+(hi-lo)*.39],.086,lead)
    for(const x of [0,L])g.quad([P(x,lo,-.14),P(x,lo,.394),P(x,hi,1.02),P(x,hi,-.14)],lead,'metal')
    for(const x of [0,L])B(x,a+1.446,.546,1.131,2.885,1.14,sand,'concrete')
   }
   B(L/2,cap-.874,.53,L+1.1,1.817,1.206,sand,'concrete')
   B(L/2,cap+.064,.56,L+1.22,.119,1.24,'#dad6c7')
   for(const x of [0,L])B(x,cap-.87,.559,1.17,1.814,1.173,sand,'concrete')
  }
  const base=foot15(g,koernerGround,91.5,bot+.01,'#867f6c')
  for(const [i,e] of base.entries()){
   if(e.L<4.9||i===14)continue
   let {b:B,q}=frame(g,e,0)
   let m=Math.round(e.L/5.4),w=e.L/m
   for(let j=0;j<m;j++){
    const x=j*w,y=g.ground(...e.at(x+w*.52,.2))
    if(y<bot-1)curtain(g,e,0,x+.21,x+w-.21,y+.21,bot-.18,1.62,1,.068,3,lead)
    B(x,96.36,.188,.49,5.26,.441,'#9e9a8b','concrete')
   }
  }
  mass(g,-77,-23,357,420,cap-.38,cap+2.61,'#435d73','metal')
  for(const e of edgesOf(-77,-23,357,420)){
   const {b:B}=frame(g,e,cap)
   for(let k=0;k<10;k++)B(e.L/2,k*.252+.14,.038,e.L,.058,.116,'#7c919e')
   B(e.L/2,2.626,.03,e.L+.48,.113,.48,'#d8dbd5')
  }
  // Recessed porte-cochère, open through the island of supports.
  mass(g,-15.9,5.98,403.5,429.33,98.83,98.995,'#926849','wood')
  mass(g,5.96,9.62,409,423,98.83,98.995,'#8b6d54','wood')
  for(let x=-15.2;x<6;x+=1.08)D(x,98.818,416.38,.039,.035,25.76,'#574638')
  for(let x of [-11.06,-5.47,.3,4.65])for(let z of [405.14,410.26,416.51,423.33,427.73]){
   D(x,98.79,z,.34,.054,.46,'#5f594e')
   D(x,98.758,z,.241,.031,.32,'#ffe5b2','light')
  }
  for(const [x,z] of koernerPiers){
   mass(g,x-.42,x+.42,z-.52,z+.52,94.18,98.91,'#a49e8e')
   D(x,98.65,z,1.26,.36,1.47,'#8a8678','concrete')
  }
  mass(g,-2.43,2.56,409.81,418.66,94.81,98.95,'#8e856d')
  const core=edgesOf(-2.43,2.56,409.81,418.66)
  const H=frame(g,core[0],95.33)
  for(let x of [1.66,3.02]){
   H.b(x,1.21,.062,1.26,2.53,.153,'#3b362f')
   H.b(x,1.203,.16,1.136,2.358,.092,'#ae6835','wood')
   H.b(x+.38,1.19,.233,.046,.28,.07,alu)
  }
  H.s('STAIRS',4.26,1.57,.082,.65,.234,navy)
  paving(g,-4.72,3.96,402.87,429.34,'#bab7af','pavers',.144)
  paving(g,-12.96,-4.75,403.26,430.04,'#5b5b59','matte',.098)
  paving(g,4.03,10.01,403.45,429.06,'#575858','matte',.099)
  rack15(g,-2.3,402.96,7,1,'#214e92')
  rack15(g,-2.48,406,6,1,'#214e92')
  rack15(g,-2.1,422.19,6,1,'#214e92')
  for(let x of [-11.58,-4.43,3.49])yardPost(g,x,401.64,lead,.971,.097)
  const facadeWing=frame(g,es[23],98.97)
  facadeWing.s('MAX HEIGHT CLEARANCE   9\u2032 6\u2033',14.02,.261,1.159,5.93,.412,'#f3b740','#212019')
  facadeWing.s('Hospital   /   Clinics   →',14.52,-.42,.46,3.62,.5,'#477b2c')
  facadeWing.b(14.52,-.37,.324,3.77,.612,.213,lead)
  // The low projecting lobby is tucked into the inside corner on the west.
  const E=line([-13.45,403.57],[-13.45,375.49]),F=frame(g,E,0)
  mass(g,-16.95,-13.45,375.49,403.57,93.56,101.32,sand)
  mass(g,-16.95,-12.94,375.42,403.59,98.52,101.3,sand)
  mass(g,-17.07,-12.84,375.28,403.78,101.3,101.52,warm)
  curtain(g,E,0,.125,E.L-.13,94.85,98.52,1.44,2,.081,3,lead)
  for(let x of [1.11,13.05,20.36,26.87])F.b(x,96.3,.137,.32,4.44,.306,'#aaa38f','concrete')
  recessDoor(g,E,8.27,95.125,.156,3.23,'#4a4b44')
  for(let x of [6.07,10.52]){
   F.q(x-.38,x+.38,96.04,97.07,.221,'#4b942d','matte')
   F.q(x-.34,x+.34,96.27,96.66,.23,'#8fbd44','matte')
  }
  F.s('UBC Hospital',15.22,100.49,.544,4.36,.759,nav)
  F.s('Koerner Pavilion',15.22,99.85,.544,4.36,.541,nav)
  F.s('2211 Wesbrook Mall',15.22,99.363,.544,4.36,.44,nav)
  F.s('2211',6.04,101,.541,1.23,.246,lead)
  // Sloping glass visor with projecting eave, joined to the concrete wall.
  for(let j=0;j<8;j++){
   let x=5.12+j*.79,p=F.P
   g.quad([p(x,98.107,2.024),p(x+.79,98.107,2.024),p(x+.79,99.86,.54),p(x,99.86,.54)],j%2?'#5a727a':'#7e8c8c','glass')
   F.r([x,98.11,2.06],[x,99.91,.545],.087,lead)
  }
  F.r([11.44,98.11,2.06],[11.44,99.91,.545],.087,lead)
  F.b(8.28,98.1,1.49,6.73,.161,1.53,lead)
  F.b(8.28,99.88,.586,6.48,.109,.15,lead)
  F.b(8.28,97.99,1.54,4.48,.069,.331,'#ffe8bc','light')
  for(let x of [4.53,11.98,16.08])yardPost(g,-10.98,403.57-x,lead,.925,.104)
  bench15(g,E,12.14,1.05,2.13)
  bench15(g,E,18.45,1.03,2.36)
  for(let z of [402.8,402.02,401.24]){
   const y=level(g,-12.67,z)
   D(-12.67,y+.647,z,.631,1.092,.685,z>402.7?'#205885':z>402?'#22715f':'#7b3d38')
   D(-12.66,y+1.226,z,.68,.117,.738,lead)
  }
  paving(g,-13.46,-10.55,375.52,403.52,'#c2bdb3','pavers',.142)
  for(let j=0;j<17;j++)shrub(g,-11.91+1.17*Math.sin(j*.79),376.42+.48*j,.85,.776+.37*Math.sin(j),j)
  for(let j=0;j<14;j++)shrub(g,.44+1.02*Math.cos(j*1.93),391.5+.55*j,.91,.753+.36*Math.sin(j),j)
 }
 // Detwiller has a different structural rhythm from Koerner. Each bay
 // has a pair of vertical concrete shades and a deep bronze reveal.
 function detwiller15(g,b){
  const y=96.24,top=117.66,fin='#a09a89',end='#8a8475',dark='#514b41',edge='#736e63'
  const es=wmShell(g,b,top,end,'concrete','#787c74')
  for(const [i,e] of es.entries()){
   if(e.L<1.7)continue
   const L=e.L,{q,b:B,s}=frame(g,e,y),count=Math.max(1,Math.round(L/1.79)),w=L/count
   B(L/2,1.42,.109,L+.017,5.41,.246,'#756f61','concrete')
   B(L/2,3.11,.345,L+.13,.659,.77,dark)
   B(L/2,20.755,.261,L+.21,1.35,.592,end,'concrete')
   B(L/2,21.42,.32,L+.28,.142,.71,edge)
   if(L<3.85){
    for(let j=0;j<4;j++)B(L/2,4.11+j*4.218,.244,L,.96,.57,fin,'concrete')
    continue
   }
   for(let k=0;k<4;k++){
    const a=3.44+4.167*k
    q(.02,L-.02,a,a+4.165,.044,'#3c3f37')
    B(L/2,a+.53,.206,L+.121,1.047,.465,end,'concrete')
    B(L/2,a+1.07,.351,L+.075,.08,.684,fin)
    if(k===0)B(L/2,a,.275,L+.21,.28,.636,fin,'concrete')
    for(let j=0;j<count;j++){
     const x=w*j
     q(x+.173,x+w-.172,a+1.184,a+3.983,.129,['#263535','#313835','#38413f','#293331'][(j*3+k)%4],'darkglass')
     B(x+w*.5,a+3.189,.148,w-.21,.058,.11,dark)
     if((j+3*k)%4===0)q(x+.18,x+w-.18,a+3.27,a+3.93,.165,'#847f70')
    }
   }
   for(let j=0;j<=count;j++){
    const x=j*w
    B(x,11.86,.397,j%4===0?.381:.244,16.942,.83,j%4===0?end:fin,'concrete')
    B(x-.065,11.86,.81,.05,16.84,.073,'#b8b09d','concrete')
   }
   for(let k=0;k<Math.floor(count/2);k++){
    const x=(k*2+1)*w
    if(i===38&&Math.abs(x-L/2)<4.3)continue
    q(x-w*.66,x+w*.66,.44,2.62,.272,'#242e31','darkglass')
    B(x,.53,.281,1.48*w,.18,.288,fin,'concrete')
    B(x,1.56,.296,.093,2.183,.112,edge)
   }
   if(i===38){
    const m=L/2
    curtain(g,e,y,m-3.87,m+3.87,.029,3.11,1.39,1,.286,3,'#58645e')
    recessDoor(g,e,m,96.48,.509,2.43)
    B(m,3.19,2.18,8.32,.249,4.298,'#b6b1a2','concrete')
    B(m,3.35,4.311,8.411,.562,.33,navy)
    s('DETWILLER PAVILION',m,3.36,4.493,6.69,.448,navy)
    for(let j of [1,-1]){
     B(m+j*3.816,1.53,3.95,.167,3.19,.167,grey)
     B(m+j*1.84,3.014,1.79,.197,.054,1.37,'#fff0ca','light')
    }
   }
  }
  paving(g,70.09,84.88,510.61,514.57,'#b9b5aa','pavers',.14)
  // The building is named first, with hospital affiliation on its second line.
  const M=frame(g,line([78.12,508.61],[78.12,504.95]),level(g,78.12,506.78))
  M.b(1.83,1.247,0,3.56,1.223,.122,navy)
  M.s('Detwiller Pavilion',1.83,1.463,.077,3.45,.49,navy)
  M.s('UBC Hospital   ·   2255 Wesbrook Mall',1.83,.978,.077,3.398,.237,navy)
  for(let x of [.074,3.59])M.b(x,.91,0,.084,2.01,.164,alu)
  M.b(1.83,1.836,.071,3.61,.068,.046,'#4091b1')
  for(let j=0;j<15;j++)shrub(g,72.24+(j%2)*1.34,502.28+j*.483,.973,.77+.42*Math.sin(j*3.4),j)
  for(let j=0;j<7;j++)shrub(g,72.88,516.44+j*.84,.812,1.08,j)
  for(let j=0;j<3;j++)orchard(g,75.18,489+j*7.14,j+14)
 }
 function medBlocks15(id,a,box){
  if(id===10318){
   a.push(koernerGround.map(p=>xy(...p)))
   box(-14.989,389.53,3.1,28.15)
   box(.065,414.235,5,8.87)
   for(const [x,z] of koernerPiers)box(x,z,.86,1.044)
   for(const [x,z,w] of [[.34,402.96,6.15],[-.28,406,5.18],[.1,422.19,5.18]])box(x,z,w,1.82)
   for(const z of [391.43,385.12])box(-12.4,z,.55,2.21)
   for(const z of [399.04,391.59,387.49])box(-10.98,z,.204,.204)
   for(const x of [-11.58,-4.43,3.49])box(x,401.64,.21,.21)
   box(-12.67,402.02,.69,2.32)
  }
  if(id===10103){
   box(17.47,410.62,.72,10.58)
   box(14.92,410.6,.362,.362)
   box(20.18,401.84,2.53,.53)
   for(let z=404;z<445;z+=2.62)if(Math.abs(z-410.6)>1.53)box(14.29,z,.166,.166)
   for(let x=17.03;x<39;x+=3.44)box(x,400.36,.169,.169)
  }
  if(id===10334){
   box(78.12,506.78,.17,3.63)
   for(const z of [508.83,516.46])box(74.05,z,.19,.19)
  }
 }

 // Swing Space, looking back along West Mall from the north.
 function swingNorth15(g){
  const {block:B,bar:R}=site(g),bone='#eee9df',silver='#d4d9d7',blue='#2f455c'
  const face=line([-640.32,198.63],[-646.81,198.63]),end=frame(g,face,86.28)
  for(let k=0;k<4;k++){
   const h=.92+4.17*k
   end.b(3.21,k*4.17,.022,6.47,.038,.076,'#aaa59a')
   end.b(1.87,h+.88,.052,1.87,1.94,.119,'#b6ad9e')
   end.q(1.07,2.67,h+.07,h+1.73,.127,blue,'darkglass')
   end.b(1.87,h+.07,.145,1.83,.091,.221,silver)
   if(k===0)end.b(1.87,h+1.14,.156,1.73,.079,.12,silver)
  }
  // Both the north parapet and the upper glazing return around the corner.
  mass(g,-655.38,-646.75,195.46,204.3,103.51,107.66,'#243748','metal')
  mass(g,-655.48,-646.66,195.33,204.43,107.66,107.85,silver,'metal')
  const es=edgesOf(-655.38,-646.75,195.46,204.3)
  for(const [k,e] of es.entries()){
   const {b:b,q}=frame(g,e,0)
   const lo=k===2?86.14:103.5
   curtain(g,e,0,.042,e.L-.042,lo,107.64,1.89,k===2?16:3,.105,2,silver)
   for(let x of [.047,e.L-.047])b(x,(107.69+lo)/2,.118,.173,107.69-lo,.283,'#dce2df')
   if(k===0){
    b(e.L/2,95.23,.075,e.L,16.55,.227,'#e4ded2','concrete')
    b(e.L/2,103.42,.213,e.L+.101,.128,.237,bone)
    for(let j=0;j<4;j++)b(e.L/2,86.23+4.17*j,.205,e.L,.036,.038,'#bfb8a9')
    recessDoor(g,e,e.L*.56,86.17,.24,1.89,silver)
    b(4.75,89.14,.23,.49,.132,.246,'#ffe3b1','light')
    b(4.81,89.47,1.11,5.76,.196,2.47,grey)
    b(4.81,89.591,1.11,5.83,.071,2.5,silver)
    for(const x of [2.32,7.32])R([-646.75-x,89.53,193.44],[-646.75-x,90.32,195.14],.052,grey)
   }
  }
  mass(g,-658.39,-651.35,209.06,217.92,103.58,105.95,'#5e7283','metal')
  for(let e of edgesOf(-658.39,-651.35,209.06,217.92))curtain(g,e,0,.04,e.L-.04,103.69,105.91,1.84,2,.077,2,silver)
  for(const e of edgesOf(-664.95,-640.37,198.63,221.99)){
   const F=frame(g,e,0)
   F.b(e.L/2,103.74,.026,e.L+.09,.143,.18,silver)
  }
  const wing=frame(g,line([-655.36,198.95],[-664.98,198.95]),86.1)
  for(let i=0;i<4;i++)wing.strip(1.31,5.96,.96+4.17*i,2.63+4.17*i,3,.176,'#485967',alu)
  paving(g,-656.31,-636.41,189.52,198.64,'#bcbcb4','pavers',.129)
  for(let i=0;i<5;i++)yardPost(g,-638.32-1.73*i,190.71,'#306796',.975,.078,false)
  for(let i=0;i<10;i++){
   const x=i<8?-639.82-i*.764:-653.64-(i-8)*.772,z=i<8?196.26:194.45,y=level(g,x,z)+.122
   const tone=['#384642','#444b4b','#3e4348','#254d8a','#33393d'][i%5]
   B(x,y+.559,z,.627,.963,.656,tone)
   for(let j of [-1,1])B(x+.209*j,y+.104,z+.18,.123,.202,.176,'#212627')
   B(x,y+1.073,z,.686,.089,.732,tone)
   B(x,y+.969,z-.381,.462,.041,.075,'#899294')
  }
  for(let i=0;i<7;i++)B(-644.46,86.525+i*.098,197.32,2.67,.075,1.23,'#a19682','wood')
  orchard(g,-647.34,193.06,63)
  for(let i=0;i<6;i++)shrub(g,-657+Math.cos(i)*1.19,192.31+i*.69,.749,.87,i)
 }
 function flowerGroup15(g,x,z,k){
  const y=level(g,x,z),{block:B,bar:R}=site(g)
  shrub(g,x,z,1.15,.981,k);shrub(g,x+.32,z+.52,.86,.67,k+2)
  for(let j=0;j<11;j++){
   let f=k+2.4*j,l=.31+.52*(j%5)/4,u=x+Math.sin(f)*l,v=z+Math.cos(f)*l,h=y+1.13+.226*Math.sin(j*3.5)
   R([x,y+.37,z],[u,h,v],.026,'#566734')
   g.cycle?.('white',xyz(u,h,v),j-5)
   for(let n=0;n<3;n++)B(u+.08*Math.sin(2*n),h+n*.086,v+.071*Math.cos(2*n),.152,.152,.166,n===2?'#fbf9e9':'#e4e8d4','matte');g.cycle?.()
  }
 }
 function continuing15(g,b){
  const {block:B,bar:R}=site(g),beige='#b5ab93',lip='#646b60',fir='#29423d',mull='#506660',tin='#b7c1bc'
  // Stepped roof plan. The high brick hall ends where the transparent,
  // single-volume vestibule starts. Its eaves are visible over a clerestory.
  const p=b[3][0].map(uv),h=95.26
  p[1]=[-661.2,142.21];p[2]=[-668.4,142.21]
  const es=foot15(g,[...p.slice(0,21),[-660.9,179.71],[-641.14,179.71],[-641.14,158.75],[-657.92,158.75]],82.67,h,beige,'brick','#737971')
  pitched16(g)
  mass(g,-690.04,-666.31,160.4,169.2,h-.17,96.73,'#737b79','metal')
  for(const [i,e] of es.entries()){
   const L=e.L,F=frame(g,e,0)
   if(i<20&&i>2)F.b(L*.5,h+.008,.15,L+.12,.178,.429,lip)
   if(L<3.1||i===23||i===24||i<=2)continue
   const front=i===22,n=front?7:Math.max(1,Math.floor(L/3.58)),w=L/n
   F.b(L/2,85.52,.064,L,2.97,.147,'#b6b1a1','concrete')
   if(i===21){
    // South wall is mostly blank below the cantilevered exit landing.
    const x=8.39
    F.b(x,90.51,1.41,4.81,.339,3.04,'#c6c7b8','concrete')
    F.b(x,92.13,1.31,4.44,2.91,2.79,'#365650')
    for(let k of [-1,1])F.b(x+k*2.21,92.13,2.714,.142,2.84,.165,tin)
    F.b(x,93.66,1.61,5.39,.216,3.48,'#404c46')
    F.b(x,93.79,1.61,5.45,.082,3.56,tin)
    for(let e of edgesOf(-654.73,-650.31,179.69,182.47).slice(1)){
     const A=frame(g,e,0)
     A.strip(.05,e.L-.05,90.83,93.57,2,.37,'#486b5f',tin,.33)
     A.q(.046,e.L-.046,90.88,91.57,.403,'#759185','matte')
    }
    for(let k=0;k<25;k++)F.b(x-2.33-.307*k,90.42-k*.174,1.16,.333,.16,1.97,'#61665e')
    for(let d of [.22,2.09]){
     F.r([x-2.24,90.247,d],[x-9.78,85.968,d],.179,lip)
     F.r([x-2.24,91.443,d],[x-9.78,87.164,d],.067,mull)
     for(let k=0;k<6;k++)F.b(x-2.36-k*1.372,90.961-k*.781,d,.053,1.05,.057,mull)
    }
    continue
   }
   for(let j=0;j<n;j++){
    const x=(j+.5)*w,ww=front?1.37:Math.min(1.81,w*.56)
    for(let k=0;k<2;k++){
     const lo=k?90.54:87.51,hi=k?94.51:89.248
     F.b(x,(lo+hi)/2,.027,ww+.185,hi-lo+.163,.112,'#6b695b','brick')
     F.q(x-ww/2,x+ww/2,lo,hi,.098,['#305247','#486058','#3e5852','#2a4443'][(j+k)%4],'darkglass')
     F.b(x,lo-.05,.157,ww+.28,.118,.34,'#aaa58f','concrete')
     for(const u of [-.492,-.127,.492])F.b(x+u*ww,(lo+hi)/2,.137,.062,hi-lo,.083,k?fir:tin)
     F.b(x,lo+(k?1.24:1.039),.143,ww,.068,.092,k?fir:tin)
     if(k)F.b(x,lo+2.42,.138,ww,.047,.071,mull)
     if(front&&(j*3+k)%4!==1){
      const a=x-ww*.46,c=x-.154*ww,s=lo+(k?1.21:1.006)
      g.quad([F.P(a,lo,.474),F.P(c,lo,.474),F.P(c,s,.171),F.P(a,s,.171)],'#405f5c','glass')
      for(let u of [a,c])F.r([u,lo,.488],[u,s,.186],.046,tin)
      F.b((a+c)/2,lo,.49,c-a,.061,.053,tin)
     }
    }
   }
  }
  const wall=frame(g,es[22],0)
  wall.s('2121',20.68,89.62,.228,.526,.343,'#232d2b')
  wall.s('West Mall',20.68,89.323,.228,.526,.232,'#232d2b')
  // Cedar round posts, pale green blinds and the geometric soffit panels.
  const hall=edgesOf(-657.93,-640.06,142.4,158.824),E=hall[2],F=frame(g,E,0)
  porch16(g);court16(g)
  for(let e of [hall[2]]){
   const f=frame(g,e,0),m=e===E?9:11,w=e.L/m
   for(let i=0;i<m;i++){
    const x=(i+.5)*w
    f.q(x-w/2,x+w/2,86.32,91.62,.068,'#2d514a','darkglass')
    if(i!==4||e!==E){
     const lo=i%4===1?86.86:86.62,hi=i%3===1?89.93:i%3===2?90.41:88.81
     f.q(x-w*.467,x+w*.467,lo,hi,.104,i%3===1?'#96b6a1':i%3===2?'#668e80':'#89ab9a','matte')
    }
    f.b(x-w/2,88.96,.142,.073,5.47,.135,tin)
   }
   for(let h of [86.59,89.18,91.58])f.b(e.L/2,h,.144,e.L,.094,.148,tin)
  }
  recessDoor(g,E,8.19,86.525,.17,2.46,'#ccd1c9')
  F.s('Continuing Studies',6.243,88.187,.239,1.394,.182,'#87a490','#273f38')
  for(let j=0;j<3;j++)F.q(5.7,6.8,88.003-j*.07,88.025-j*.07,.241,'#42594e')
  for(let i=0;i<4;i++){
   const z=143.02+i*5.022
   shaft(g,-637.65,z,86.06,foyer16(-637.65,z),.117,'#865d43',0,0,14)
   for(const [y,h,r] of [[86.39,.35,.14],[foyer16(-637.65,z)-.16,.162,.153]])shaft(g,-637.65,z,y,y+h,r,grey)
  }
  for(const [a,b,d,h,c] of [[.54,4.31,2.24,2.68,'#197260'],[4.45,6.97,3.61,3.17,'#407799'],[5.81,8.41,2.83,3.06,'#463650'],[8.56,10.75,2.71,3.34,'#cbbb72'],[11.94,15.83,3.05,2.19,'#526352']]){
   const t=foyer16(-640.06,158.824-a)-.012-a*.002
   g.quad([F.P(a,t,.0),F.P(b,t+.008*(b-a),0),F.P(b-.53,t+.008*(b-a-.53)+.043*h,h),F.P(a+.379,t+.003+.043*d,d)],c,'matte')
  }
  for(let j=0;j<4;j++)F.b(1.622+j*4.11,91.56,1.51,.224,.053,.199,'#ffe5b0','light')
  paving(g,-640.21,-635.54,141.61,158.814,'#b4af9f','pavers',.138)
  paving(g,-641.21,-636.31,158.98,180.15,'#7f8b47','turf',.116)
  paving(g,-637.3,-635.24,140.83,182.59,'#b9b5ab','pavers',.155)
  paving(g,-661.42,-636.87,185.64,187.23,'#b9b5ab','pavers',.15)
  wmMarker(g,-638.79,160.69,1,'Continuing Studies','2121 West Mall')
  rack15(g,-638.61,152.89,5,2,tin,0,false)
  bench15(g,E,12.15,1.341,2.33,0,'#c3b399',true)

  for(let k=0;k<3;k++)orchard(g,-637.995,163.12+6.24*k,k+81)
  for(let k=0;k<6;k++)shrub(g,-639.89+Math.sin(k),159.54+k*.459,.718,.63,k)
  for(const [x,z,k] of [[-645.1,183.02,8],[-646.84,182.47,9],[-642.7,183.13,4],[-648.81,184,5],[-651.46,184.14,16]])flowerGroup15(g,x,z,k)
  orchard(g,-654.55,184.66,49)
  for(let i=0;i<6;i++)shrub(g,-640.8-i*.39,183.65+.91*Math.cos(i),.74,.73,i)
 }
 const sprucePiers15=[
  [-621.41,128.43],[-621.41,133.34],[-621.41,138.55],[-621.41,144.48],[-621.41,149.49],
  [-621.41,156.48],[-616.45,156.48],[-611.52,156.48],[-606.84,156.48],[-599.45,156.48],
  [-616.45,149.58],[-611.52,149.58]
 ]
 // Rectangular handrail walls with a continuous sloping top, not a stepped screen.
 function stairCheek15(g,f,w,h,col){
  const [x,a,b,n,d,y,t,e]=f,l=x+n*d
  for(let j of [-1,1]){
   const z1=j>0?b:a-w,z2=z1+w,lo=y-.48
   const A=xyz(x,y+h,z1),D=xyz(x,y+h,z2),C=xyz(l,t+h,z2),E=xyz(l,t+h,z1)
   g.quad([A,D,C,E],'#c3beb2','concrete')
   g.quad([xyz(x,lo,z2),xyz(l,lo,z2),C,D],col,'concrete')
   g.quad([xyz(l,lo,z1),xyz(x,lo,z1),A,E],col,'concrete')
   g.quad([xyz(x,lo,z1),xyz(x,lo,z2),D,A],col,'concrete')
   mass(g,l,e,z1,z2,lo,t+h,col)
   mass(g,l,e,z1-.01,z2+.01,t+h-.043,t+h+.015,'#c3beb2')
  }
 }
 function spruce15(g){
  commonsEast(g)
  const {block:B,bar:R}=site(g),ice='#d7dbd9',rib='#b7bcbc',jet='#242d33',pine='#294142',silver='#c4c7c3'
  // Spruce's outer metal skin stops over the arcade. Its fold rises at the
  // south corner, clearing both the stairs and the upper landing behind it.
  const xl=-622.13,xr=-607.8,a=126.68,b=157.08,m=148.75,l=93.08,t=96.16
  mass(g,xl,xr,a,m,l,t,ice,'metal')
  mass(g,xl,xr,a,m,l-.102,l,jet,'metal')
  const face=line([xl,a],[xl,b]),F=frame(g,face,0)
  const rise=(z)=>l+(t-l)*(z-m)/(b-m)
  const p=(x,z)=>xyz(x,rise(z)+(t-rise(z))*Math.min(1,(x-xl)/10)*.84,z)
  const far=xl+10
  g.tri([p(xl,m),p(xl,b),xyz(xl,t,m)],ice,'metal')
  g.tri([p(xr,b),p(xr,m),xyz(xr,t,m)],ice,'metal')
  for(let i=0;i<5;i++){
   const x=xl+2*i,q=x+2
   g.quad([p(x,m),p(x,b),p(q,b),p(q,m)],jet,'metal')
  }
  g.quad([p(far,m),p(far,b),p(xr,b),p(xr,m)],jet,'metal')
  R([xl-.05,l,m],[xl-.05,t,b],.097,'#f4f4ef')
  B(xl-.04,l,(a+m)/2,.115,.119,m-a,'#e8e9e5')
  for(let h=l+.122;h<106.3;h+=.172){
   const z=Math.min(b,m+(h-l)*(b-m)/(t-l))
   F.b((z+136.93)/2-a,h,.058,z-136.93,.024,.031,rib)
  }
  for(let z=137;z<b;z+=2.21){
   const h=z<m?l:rise(z)
   F.b(z-a,(h+106.3)/2,.077,.032,106.3-h,.028,'#919797')
  }
  // Glazed art centre edge and the inset doorway under the tower.
  mass(g,-618.49,-607.78,126.69,150.16,85.6,93.15,jet,'metal')
  const chalkLine=line([-618.48,150.16],[-607.78,150.16])
  const T=frame(g,chalkLine,0)
  T.q(.18,10.69,88.07,93.14,.072,'#686a66','concrete')
  for(let k=0;k<4;k++)T.b(.2+2.71*k,90.64,.092,.024,4.99,.057,'#5b5a55')
  // The string courses continue above the stair where they meet the soffit.
  g.quad([xyz(-618.49,93.12,150.16),xyz(-607.78,93.12,150.16),
     xyz(-607.78,95.82,150.16),xyz(-618.49,94.396,150.16)],'#545756','metal')
  mass(g,-607.79,-588.25,142.3,150.16,86,96.16,'#474a4c','metal')
  mass(g,-598.39,-588.25,150.15,157.08,86,96.16,'#414348','metal')
  const lobby=line([-618.49,126.7],[-618.49,150.14]),F1=frame(g,lobby,0)
  curtain(g,lobby,0,.013,lobby.L-.022,87.07,93,1.54,2,.107,3,'#20282c')
  curtain(g,face,0,.015,10.17,93.1,96.161,1.52,1,.083,1,jet)
  for(let i=0;i<5;i++){
   const col=['#89b7bc','#c88654','#598997','#bdd46e','#bd8054'][i]
   F.b(.66+2*i,94.63,.142,.156,3.035,.074,col)
  }
  F.b(5.048,93.117,.56,10.24,.235,1.16,jet)
  F.s('AUDAIN ART CENTRE',4.93,93.112,1.159,6.07,.201,jet)
  recessDoor(g,lobby,15.35,87.61,.21,2.69,'#929f9d')
  F1.s('SPRUCE HOUSE',15.36,90.554,.215,3.46,.37,'#23383e')
  for(let k=0;k<6;k++)F1.b(.865+k*1.57,88.22,.201,1.503,.62,.053,k%2?'#ac5f33':'#d28d43')
  for(let z of [129,133.88,138.99,143.46,147.98]){
   B(-620.01,92.89,z,4.09,.18,.121,'#515459')
   B(-620.02,92.77,z,1.57,.051,.118,'#ffd998','light')
  }
  for(const [x,z] of sprucePiers15){
   const top=z>m?Math.min(t,rise(z)+(t-rise(z))*Math.min(1,(x-xl)/10)*.84)+.07:l
   shaft(g,x,z,level(g,x,z)-.26,top,.352,silver,0,0,14)
   shaft(g,x,z,top-.25,top,.374,'#858989')
  }
  paving(g,-627.79,-618.47,126.72,159.21,'#b9b9b1','pavers',.124)
  paving(g,-622.2,-594.8,155.47,164.28,'#b9b9b1','pavers',.12)
  rack15(g,-619.83,145.39,5,2,grey)
  rack15(g,-620.03,129.81,6,2,grey,0,false)
  // External stairs run perpendicular to West Mall. The solid side
  // walls and south guard encompass a raised doorway and open deck.
  stair15(g,0);stairCheek15(g,westFlights[0],.362,1.03,'#8c8d8b')
  mass(g,-605.74,-598.39,150.46,157.24,87,92.37,'#999990')
  mass(g,-605.74,-598.39,150.46,157.24,92.365,92.5,'#bcbcb4','pavers')
  const side=line([-598.39,150.25],[-598.39,157.09])
  curtain(g,side,0,.089,side.L-.089,92.5,96.15,1.29,1,.071,3,jet)
  recessDoor(g,side,2.84,92.5,.194,2.21)
  wmRail(g,line([-605.74,157.18],[-598.39,157.18]),.01,7.35,92.5,0,grey,1.12)
  B(-602.19,96.052,153.2,11.11,.155,7.69,'#393c40')
  for(let x of [-607,-602])B(x,95.948,153.2,.241,.082,1.23,'#ffebc6','light')
  for(let x of [-620.87,-618.53])yardPost(g,x,158.99,grey,.79,.073)
 }
 const kennySupports15=[175.66,183.5,190.63,197.73,204.84,211.97,219.09,226.18,233.31]
 function kenny15(g,b){
  const {block:B,bar:R}=site(g),raw='#aaa899',panel='#b8b5a9',cap='#5e5350',bronze='#493f40',clay='#98604b',sand='#aaa49a'
  // Horizontal bands return around the end. They have deep reveals toward
  // both streets, and the glass and posts are set in from the concrete edge.
  const l=-614.68,r=-594.41,a=172.62,c=235.08,faces=edgesOf(l,r,a,c)
  const core=edgesOf(-613.807,r-.64,a+1.038,c-1.18)
  mass(g,-613.807,r-.64,a+1.038,c-1.18,91.96,101.48,'#47494b','metal')
  for(const [i,j] of [[91.98,94.03],[95.55,98.14],[99.64,102.17]]){
   mass(g,l,r,a,c,i,j,panel)
   mass(g,l-.058,r+.036,a-.057,c+.057,j-.08,j+.055,cap,'metal')
   mass(g,l+.027,r,a+.025,c-.025,i-.049,i,'#79776e','metal')
   for(let e of faces){
    const F=frame(g,e,0)
    for(let k=3.63;k<e.L;k+=3.56)F.b(k,(i+j)/2,.021,.023,j-i-.111,.048,'#8d8a80')
    F.b(e.L/2,i+.063,.01,e.L,.111,.061,'#a8a599')
   }
  }
  for(const [f,e] of core.entries()){
   for(let y of [94.03,98.14]){
    wmRibbon(g,e,.04,e.L-.08,y,1.51,Math.round(e.L/1.316),bronze,.096,'#403e43')
    const F=frame(g,e,0)
    for(let i=1;i<e.L-1;i+=7.12){
     F.b(i,y+.758,.21,.411,1.52,.39,'#bbb8a9','concrete')
     if(i+3.13<e.L&&f===3){
      const x=i+2.18
      g.quad([F.P(x,y+.08,.45),F.P(x+.77,y+.08,.45),F.P(x+.77,y+.615,.164),F.P(x,y+.615,.164)],'#534c46','darkglass')
      F.b(x+.385,y+.068,.447,.801,.069,.077,bronze)
     }
    }
   }
  }
  mass(g,-611.16,-594.4,174.26,c-.32,85,91.98,'#55514d')
  const front=line([-611.16,174.26],[-611.16,c-.32]),G=frame(g,front,0)
  curtain(g,front,0,.08,front.L-.09,88.73,91.94,1.49,1,.061,3,bronze)
  for(const e of [line([-594.44,174.26],[-611.16,174.26]),line([-611.16,c-.32],[-594.44,c-.32])]){
   wmRibbon(g,e,.18,e.L-.36,89.6,2.29,12,bronze,.1,'#474d51')
  }
  for(let z of kennySupports15){
   const y=level(g,-613.23,z)-.28
   mass(g,-613.66,-612.88,z-.305,z+.305,y,91.98,'#a7a295')
   mass(g,-614.57,-611.11,z-.203,z+.203,91.61,91.97,raw)
   if(z>186)B(-612.45,91.863,z-2.17,.32,.093,.18,'#f9e1be','light')
  }
  recessDoor(g,front,5.38,88.98,.14,2.72,'#a8a8a0')
  G.s('DOUGLAS T. KENNY',5.38,91.742,.234,3.48,.254,'#24394b')
  B(-612.18,91.775,179.67,.16,.067,2.91,'#ffe7bb','light')
  // The stair core, red steel roof and recessed terracotta wing sit well
  // behind the outer ribbon. Only one low crosswalk spans the courtyard.
  mass(g,-610.18,-606.21,173.86,181.12,89,103.47,raw)
  mass(g,-610.26,-606.07,173.75,181.28,103.47,103.59,cap,'metal')
  mass(g,-594.88,-571.86,164.09,225.25,86,104.57,raw)
  mass(g,-594.93,-571.77,164.01,225.33,104.53,104.75,cap,'metal')
  mass(g,-586.77,-576.18,170.36,221.04,104.54,107.92,'#aaa89e')
  mass(g,-593.1,-585.18,187.03,203.36,104.54,110.26,'#92938d','metal')
  const wings=edgesOf(-594.88,-571.86,164.09,225.25)
  for(let i of [0,1,2,3]){
   const e=wings[i],F=frame(g,e,0),w=e.L
   for(let h of [90.73,94.18,97.46,100.92]){
    if(h===100.92||h===94.18&&i===3){
     F.q(.076,w-.076,h,h+1.933,.073,clay,'brick')
     for(let s=.7;s<w-.9;s+=6.24){
      F.b(s,h+.674,.093,.897,1.437,.25,'#aeaa9b')
      F.q(s-.382,s+.382,h+.235,h+1.932,.226,'#35343b','darkglass')
     }
    }else wmRibbon(g,e,.131,w-.27,h,1.43,Math.round(w/1.33),bronze,.08,'#514b47')
    F.b(w/2,h-.056,.143,w,.132,.39,raw,'concrete')
   }
  }
  for(let z of [177.2,199,215.2]){
   mass(g,-571.86,-570.4,z,z+6.04,88.5,103.96,raw)
   const side=line([-570.4,z+6.03],[-570.4,z])
   for(let h of [91,94.29,97.57,101])wmRibbon(g,side,.24,5.54,h,1.48,4,bronze)
  }
  const maroon='#6e3a35'
  for(let x of [-607.06,-601.22,-595.07]){
   B(x,95.32,172.92,.271,6.19,.251,maroon)
   R([x,96.18,169.72],[x,98.69,173.07],.188,maroon)
   R([x,96.18,169.72],[x,96.18,173.07],.194,maroon)
  }
  for(let i=0;i<5;i++)B(-601.06,96.18+.575*i,169.72+.764*i,12.26,.15,.18,maroon)
  // External elevated connection. The low west face is solid above an open
  // passage with short steps to a sloping walk, flanked by planting beds.
  mass(g,-609.97,-595.49,157.05,173.99,92.2,92.54,'#77776f')
  mass(g,-609.97,-595.49,157.05,173.99,92.54,92.607,'#a6a49e','pavers')
  for(let x of [-609.95,-595.53]){
   B(x,93.081,165.52,.364,1.768,16.99,'#aca99f','concrete')
   B(x,93.985,165.52,.394,.105,17.014,cap)
   B(x,92.234,165.52,.361,.091,17.014,'#7f7a71')
   for(let i=0;i<4;i++)B(x-.184,93.06,159.99+3.72*i,.04,1.648,.04,'#969188')
  }
  for(const x of [-608.79,-601.78,-596.72])for(const z of [158.13,164.62,171.45]){
   mass(g,x-.325,x+.325,z-.349,z+.349,87.47,92.22,'#97968d')
   mass(g,x-.51,x+.51,z-.54,z+.54,91.92,92.2,'#9f9d95')
  }
  for(let z of [161.38,168.02])for(let x of [-607.64,-599.45])B(x,92.141,z,.177,.095,1.23,'#ffdb9f','light')
  // Soft landscaping frames the two independently walkable stair entrances.
  paving(g,-628.07,-609.73,157.38,182.86,'#b6b5aa','pavers',.135)
  paving(g,-625.25,-605.03,182.89,188.78,'#aaa9a1','pavers',.121)
  paving(g,-627.82,-614.68,188.78,235.1,'#778646','turf',.101)
  paving(g,-627.82,-625.96,182.72,235.11,'#bfbdb0','pavers',.128)
  paving(g,-628,-595,236.3,239.24,'#b9b5ab')
  paving(g,-609.73,-594.68,157.11,173.39,'#96958c','pavers',.1)
  stair15(g,1,false)
  const ramp=(x,z)=>xyz(x,88.257+(x+616.19)*.096,z)
  g.quad([ramp(-616.19,166.15),ramp(-616.19,169.96),ramp(-601.13,169.96),ramp(-601.13,166.15)],'#b6b3a7','pavers')
  for(let side of [166.09,170.02])R([-616.19,88.268,side],[-601.13,89.714,side],.121,'#96948f')
  stair15(g,2)
  stairCheek15(g,westFlights[2],.268,.551,'#868679')
  for(let z of [177.111,182.227])R([-616.91,89.95,z],[-611.33,89.95,z],.059,'#543b36')
  for(let z of [177.111,182.227])for(let x of [-616.8,-614.29,-611.47])B(x,89.686,z,.068,.556,.061,bronze)
  for(let [x,z,r,n] of [[-618.91,163.14,2.17,7],[-618.16,172.25,1.74,8],[-618.91,186.14,1.57,12]]){
   for(let k=0;k<n;k++){
    const u=x+k*1.28
    shrub(g,u,z,r,.942+k%2*.194,k+6);shrub(g,u-.51,z-.42,r*.613,.955,k+9)
    if(k%3===0)grasses(g,u,z+.794,k+12)
   }
   if(z>180)orchard(g,x+2.61,z,n+54)
   else for(let j=0;j<2;j++){
    const u=x+1.76+j*3.51,t=level(g,u,z)
    shaft(g,u,z,t,t+2.144,.069,'#564435')
    for(let k=0;k<6;k++){
     const theta=k*1.047
     shrub(g,u+Math.cos(theta)*.544,z+Math.sin(theta)*.534,.836+.14*(k%2),1.823,k+j,t+1.15+.16*Math.sin(k))
    }
    shrub(g,u,z,1.131,1.669,n,t+1.737)
   }
  }
  for(let z of [163.22,172.02]){
   shrub(g,-620.86,z,1.695,1.096,4)
   for(let k=0;k<5;k++)shrub(g,-621.13+Math.sin(k)*.742,z+.625*Math.cos(k),.76,.934,k)
  }
  wmMarker(g,-620.27,174.18,-1,'Douglas T. Kenny','2136 West Mall')
  rack15(g,-620.55,175.92,5,1,grey)
  for(let j=0;j<7;j++){
   const z=186.4+7.1*j
   mass(g,-616.38,-614.08,z-3.42,z+3.42,level(g,-616,z)-.35,89.525,'#aaa697')
   for(let k=0;k<5;k++)shrub(g,-615.39,z+k*1.407-2.765,1.02,.77,j+k,89.52)
  }
  for(let k=0;k<5;k++)orchard(g,-622.44+Math.cos(k),193.58+9.596*k,15+k)
 }
 function westBlocks15(id,a,box){
  const wall=(x1,x2,z1,z2)=>box((x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1)
  if(id===10304){
   wall(-645.55,-639.54,195.93,196.62)
   wall(-654.76,-653.34,194.17,194.8)
   for(let i=0;i<5;i++)box(-638.32-1.73*i,190.71,.165,.165)
  }
  if(id===10083){
   for(let i=0;i<4;i++)box(-637.65,143.02+i*5.022,.234,.234)
   wall(-662.23,-656.03,179.72,181.95)
   wall(-638.98,-638.17,152.877,156.55)
   wall(-639.03,-638.412,145.48,147.84)
  }
  if(id===10311){
   wall(-622.17,-579,113.68,126.68)
   wall(-618.49,-607.77,126.69,150.16)
   wall(-607.79,-588.25,142.3,150.16)
   wall(-598.39,-588.25,150.16,157.08)
   for(let [x,z] of sprucePiers15)box(x,z,.676,.676)
   for(let x of [-620.87,-618.53])box(x,158.99,.179,.179)
   wall(-621.49,-605.74,150.098,150.68)
   wall(-621.49,-605.74,155.4,155.982)
   wall(-605.78,-598.39,157.08,157.24)
   wall(-605.78,-605.51,155.61,157.24)
   wall(-605.76,-598.39,150.11,150.47)
   wall(-620.77,-619.02,145.31,149.43)
  }
  if(id===10131){
   wall(-611.16,-594.44,174.26,234.76)
   wall(-594.88,-571.86,164.09,225.25)
   for(const z of kennySupports15)wall(-613.66,-612.88,z-.305,z+.305)
   for(let z of [177.16,182.17])wall(-619.43,-611.16,z-.23,z+.23)
   for(let x of [-608.79,-601.78,-596.72])for(let z of [158.13,164.62,171.45])box(x,z,.65,.702)
   for(let z of [177.2,199,215.2])wall(-571.86,-570.4,z,z+6.04)
   wall(-616.38,-614.08,182.98,232.43)
   wall(-620.81,-616.58,175.07,176.79)
   wall(-621.96,-610.02,162.08,164.34)
   wall(-621.85,-611.04,171.05,173.21)
  }
 }

 // V16. West Mall and Memorial Road. The same dimensions drive the
 // stair meshes, landings and the walkable height field.
 function solid16(g,corners,lo,hi,col,mat='concrete',top=col,soffit=col){
  const p=(f,[x,z])=>xyz(x,typeof f==='number'?f:f(x,z),z),a=corners.map(q=>p(lo,q)),b=corners.map(q=>p(hi,q))
  g.quad(b,top,mat);g.quad([...a].reverse(),soffit,mat)
  for(let i=0;i<4;i++){const j=(i+1)%4;g.quad([a[i],a[j],b[j],b[i]],col,mat)}
 }
 function rectangle16(g,l,r,a,b,lo,hi,c,m,top,soffit){
  solid16(g,[[l,a],[l,b],[r,b],[r,a]],lo,hi,c,m,top,soffit)
 }
 const hallRoof16=(x,z)=>95.83+(x+661)*.112-(z-169)*.029
 const foyer16=(x,z)=>91.59+(x+640.07)*.043-(z-150.5)*.008
 function pitched16(g){
  const f=hallRoof16
  rectangle16(g,-661,-641.1,158.74,179.74,95.2,(x,z)=>f(x,z)-.51,'#b8ad95','brick')
  rectangle16(g,-660.98,-641.1,158.74,179.74,(x,z)=>Math.max(95.2,f(x,z)-.71),f,'#28473e','metal')
  rectangle16(g,-662.34,-639.71,157.42,181.04,f,(x,z)=>f(x,z)+.29,'#424e44','metal','#536258','#555749')
  rectangle16(g,-662.39,-639.65,157.35,181.11,(x,z)=>f(x,z)+.29,(x,z)=>f(x,z)+.47,'#afb2a6','metal','#717b72')
  for(let z=158;z<181;z+=2.5)site(g).bar([-662.32,f(-662.32,z)+.49,z],[-639.73,f(-639.73,z)+.49,z],.047,'#878c84')
 }
 function porch16(g){
  rectangle16(g,-657.95,-640.06,142.4,158.801,84,foyer16,'#284942','metal')
  rectangle16(g,-658.53,-636.19,141.52,158.92,foyer16,(x,z)=>foyer16(x,z)+.225,'#525a52','metal','#a6ada5','#888972')
  rectangle16(g,-658.66,-636.08,141.45,158.99,(x,z)=>foyer16(x,z)+.225,(x,z)=>foyer16(x,z)+.33,'#e6e6dd','metal','#90988c')
  const e=line([-640.06,142.4],[-657.93,142.4]),F=frame(g,e,0)
  for(let j=0;j<11;j++){
   const x0=j*e.L/11,x1=(j+1)*e.L/11,h=u=>foyer16(-640.06-u,142.4)
   g.quad([F.P(x0,86.28,.081),F.P(x1,86.28,.081),F.P(x1,h(x1),.081),F.P(x0,h(x0),.081)],'#355957','darkglass')
   if(j===6||j===7)continue
   F.q(x0,x1,86.6,j<4?89.12:88.34,.112,['#98bead','#809d8e','#668f85'][j%3],'matte')
   F.b(x0,(86.3+h(x0))/2,.145,.078,h(x0)-86.3,.125,alu)
  }
  F.b(8.92,89.17,.15,17.85,.087,.12,alu)
  F.r([0,foyer16(-640.06,142.4)-.05,.15],[17.87,foyer16(-657.93,142.4)-.05,.15],.11,alu)
  for(let u of [8.77,13.25])F.b(u,88.69,.146,.72,4.88,.17,'#8e423c')
  recessDoor(g,e,11.28,86.33,.18,2.83,'#c5cdc3')
  rack15(g,-644.7,141.28,3,1,alu,0,false)
 }
 function court16(g){
  const {block:B,bar:R}=site(g)
  // The short white wing stops at the north side of the foyer.
  mass(g,-668.44,-657.87,132.17,142.36,84.91,91.84,'#e2e1d6','brick')
  mass(g,-668.53,-657.81,132.09,142.42,91.72,92.21,'#304e45','metal')
  rectangle16(g,-669,-656.79,131.16,143.33,(x,z)=>92.14+.056*(x+658),(x,z)=>92.44+.056*(x+658),'#bbc0ae','metal','#7f8a84','#485847')
  const e=line([-657.87,142.36],[-657.87,132.17]),f=frame(g,e,86.36)
  for(const j of [1.28,4,7.17,9.71]){
   const w=j>9?.66:1.04
   f.b(j,2.739,.037,w+.223,5.158,.16,chalk)
   f.q(j-w/2,j+w/2,.24,5.21,.135,'#2a4942','darkglass')
   f.q(j-w/2,j+w/2,1.55,4.17,.143,'#597b65','matte')
   for(let y of [1.51,4.19])f.b(j,y,.167,w,.096,.09,'#cbd0c0')
  }
  for(let j of [5.59,8.61]){f.b(j,4.58,.093,1.21,1.43,.12,'#f1efe7');f.q(j-.524,j+.524,4,5.16,.168,'#334c40','darkglass')}
  // Opaque return of Maple House. Keep its street entrance farther north.
  for(let wall of [line([-676.91,128.19],[-642.95,128.19]),line([-643,128.26],[-643,122.6])]){
   const F=frame(g,wall,0),l=wall.L
   F.b(l/2,88.14,-.049,l,5.18,.383,'#525b61','concrete')
   for(let j=0;j<Math.round(l/2.67);j++){
    const w=l/Math.round(l/2.67)
    F.q(w*j+.012,w*(j+1)-.012,85.88,90.706,.158,['#60686c','#616a70','#596369'][j%3],'concrete')
   }
   F.b(l/2,90.81,.071,l,.19,.49,'#333e41')
   F.b(l/2,86.42,.135,l,.29,.065,'#515958','concrete')
  }
  paving(g,-657.95,-636.27,128.18,142.41,'#b8b8aa','pavers',.138)
  paving(g,-655.79,-638.89,135.12,140.76,'#819151','turf',.186)
  paving(g,-653.65,-645.94,136.37,139.66,'#aaa99c','pavers',.208)
  for(let [x,z,d] of [[-647.16,138.02,-1],[-652.67,137.95,1]]){
   bench15(g,line([x,z+d],[x,z-d]),1,0,2.08,level(g,x,z)+.21,'#dac9a6',true)
  }
  bench15(g,line([-651.8,136.56],[-648,136.56]),1.9,0,2.21,86.44,'#d7c6a1',true)
  B(-641.85,86.91,138.17,.94,.189,3.73,'#97958a','concrete')
  for(let z of [136.44,139.9])B(-641.85,86.62,z,.94,.545,.271,'#89887e','concrete')
  // Sloped coping and steel pickets between the walk and the lawn
  const hi=x=>86.475-(x+638)*.036
  rectangle16(g,-656.55,-637.06,134.39,135.14,85.92,hi,'#939381','concrete')
  rectangle16(g,-656.59,-637.01,134.33,135.19,hi,x=>hi(x)+.093,'#a6a498','concrete')
  for(let j=0;j<65;j++){
   const x=-656.29+j*.213
   B(x,hi(x)+.55,134.61,.031,.985,.036,'#626c5b')
  }
  for(let h of [.209,1.028])R([-656.33,hi(-656.33)+h,134.61],[-642.62,hi(-642.62)+h,134.61],.071,'#646f64')
  for(let j=0;j<3;j++)yardPost(g,-643.8-j*5.14,135.8,char,.79,.089)
  rack15(g,-648.07,129.49,7,1,alu)
  for(let j=0;j<20;j++){
   const x=-640.64-j*.615,z=132.11+.33*Math.cos(j*1.64)
   shrub(g,x,z,.79,.59+.29*Math.cos(j),j);grasses(g,x,z+.51,j)
  }
  orchard(g,-643.3,132.3,70);orchard(g,-640.1,139.43,56);orchard(g,-651,132,83)
  for(let j=0;j<8;j++){
   const x=-635.68,z=125.78+j*2.47
   yardPost(g,x,z,char,.85,.086,false)
   if(j===7||j===3)continue
   let p=[x,level(g,x,z)+.81,z]
   for(let i=1;i<=8;i++){
    const t=i/8,a=z+t*2.47,q=[x,level(g,x,a)+.81-.24*4*t*(1-t),a]
    R(p,q,.018,char);p=q
    if(i===4)g.quad([[0,.023],[-.11,-.089],[0,-.201],[.11,-.089]].map(([v,h])=>xyz(x,q[1]+h,a+v)),'#e6c532','matte')
   }
  }
 }

 const timberColour16=['#d6d5c7','#c7c8bb','#c5c5b9','#d2d1c5','#cbcbbf','#bfc2b9','#d5d4ca','#cccabe','#c6c6b9']
 const board16='#89765c', endgrain16='#675b4d', base16='#56564d'
 function casement16(F,x,v,w,k,t=0){
  const {b:B,q}=F,h=1.65,c=k%4===0?'#ab9b78':'#cec08d'
  q(x-w/2,x+w/2,v+.13,v+2.99,.087,c,'matte')
  const a=v+.742
  B(x,a+.815,.077,w+.073,1.737,.135,'#77786f')
  q(x-w*.48,x+w*.48,a,a+h,.164,['#496066','#658083','#597172','#3d545b','#768782'][k%5],k%4?'glass':'darkglass')
  for(const s of [-1,1])B(x+s*w*.49,a+.815,.173,.044,1.694,.051,'#a1a59d')
  for(let j of (t?[0,.53,1.085,1.63]:[0,1.267,1.63]))B(x,a+j,.189,w+.084,.053,.099,j?'#929b95':'#c0c2ba')
  if(k%7===1)q(x-w*.46,x+w*.46,a+.76,a+1.236,.19,'#97988c','matte')
  if(k%13===2){const z=a+1.65;gOpen16(F,x,w,z)}
 }
 function gOpen16(F,x,w,z){
  for(const k of [-1,1])F.r([x+k*w*.495,z,.181],[x+k*w*.495,z-.281,.41],.044,alu)
  F.b(x,z-.276,.39,w+.033,.067,.126,alu)
 }
 function woodDoor16(g,e,x,y,d=.173,c='#917b52',shade=false){
  const {b:B,q,r}=frame(g,e,y)
  B(x,1.138,d,1.54,2.325,.17,'#383c37','wood')
  B(x,1.126,d+.103,1.131,2.247,.096,c,'wood')
  q(x-.433,x+.433,.363,2.061,d+.168,'#314440','darkglass')
  q(x-.44,x+.44,.91,.945,d+.186,'#777c70')
  B(x,.111,d+.169,1.126,.19,.054,'#989888')
  B(x+.43,1.02,d+.248,.057,.346,.068,alu)
  B(x,.027,d+.444,1.66,.075,1.048,'#423e38','matte')
  B(x,2.451,d+.19,.25,.107,.178,'#ffe6b7','light')
  if(shade){
   B(x,2.72,d+.655,2.29,.116,1.553,'#625644','wood')
   for(let a of [-1,1])r([x+.93*a,1.83,d+.134],[x+.93*a,2.66,d+1.24],.104,board16,'wood')
  }
 }
 function timber16(g,b){
  const n=Number(b[6].slice(3)),A=n===10146,B=n===10343,W=n===10283,U=n===10228,S=U&&b[3][0].length===4,N=n===10153
  const y=W?83.025:U?(S?83.42:84.627):A?85.64:B?85.135:Math.max(...b[3][0].map(p=>g.ground(...p)))+.18
  const floors=N?1:2,t=y+3.19*floors,light=A?'#dddcd1':'#cbcbbf',es=wmShell(g,b,t,light,'wood','#595b55')
  for(const [i,e] of es.entries()){
   const l=e.L,{b:D,q,s,r}=frame(g,e,y),k0=n%13+i*7
   const front=(W||U&&!S)&&i===0,close=A||B||W||U,blind=(A&&[0,6,8,9,10,11].includes(i))||(B&&[4,6].includes(i))||(S&&i===3)||(W&&i===3)
   D(l/2,-.92,.007,l,1.91,.087,'#999b91','concrete')
   // Narrow vertical boards with irregular greying and occasional end stains.
   const count=Math.ceil(l/(close?.191:.32)),step=l/count
   for(let j=0;j<count;j++){
    const a=step*j,k=(j*17+k0+Math.floor(j/7)*4)%107,c=timberColour16[(k*k+4*j+i)%9]
    q(a,a+step-.008,.02,t-y,.034,A&&i===10?(j%5?'#e3e0d5':'#d9d5c9'):c,'wood')
    if(close&&j%2===0)q(a-.006,a+.006,.01,t-y,.042,j%6?'#949687':'#85847c','wood')
    if(close&&k%4===1){
     const x=a+step*.6,z=.31+.153*(k%16)
     q(x,x+.015,z,z+.127+.061*(j%9),.053,'#958f78','wood')
    }
   }
   D(l/2,t-y+.047,.213,l+.586,.142,.851,'#434a48')
   D(l/2,t-y-.22,.337,l+.627,.39,.707,base16,'wood')
   for(let a of (floors===2?[.035,3.188,6.33]:[.03,3.144])){
    const cap=a>t-y-.4,d=cap?.703:.123
    if(A&&i===10&&!cap)continue
    for(let j=0;j<(cap?4:3);j++)D(l/2,a-j*.116+(cap?-.012:.123),d,l+(cap?.72:.135),.106,.112,[board16,'#806f59','#857760',endgrain16][j],'wood')
   }
   const countX=Math.max(1,Math.round(l/4.124)),w=l/countX
   for(let j=0;j<=countX;j++){
    const m=w*j
    if(!blind||j===0||j===countX)D(m,(t-y)/2,.144,.135,t-y+.08,.159,endgrain16,'wood')
    if(j===countX)continue
    D(m,t-y-.19,.739,.078,.416,.111,'#786e60','wood')
    if(w>2.7&&j%3===1){
     D(m+w*.4,-.269,.081,.746,.29,.069,'#3c4544')
     for(let k=0;k<4;k++)D(m+w*.4,-.373+.064*k,.126,.746,.026,.031,'#77796e')
    }
    if(blind||l<4.19||w<2.3)continue
    for(let f=0;f<floors;f++){
     const u=f*3.19
     if(front){
      if(j%2===0)woodDoor16(g,e,m+w*.285,y+u+.093,.11,'#a7956a')
      casement16(frame(g,e,y),m+w*.721,u,.93,k0+j+f)
     }else{
      const pair=w>3.1&&(j%3!==1||S||B)
      for(let m0 of (pair?[.187,.812]:[.49])){
       const x=m+m0*w
       if((S&&i===3)||(B&&i===0&&x<3.06)||(A&&i===8))continue
       casement16(frame(g,e,y),x,u,Math.min(.931,w*.253),k0+f*2+j*7+Math.round(m0*5),B||A)
      }
     }
    }
   }
   if(l>7)D(A&&i===10?l-.299:.269,(t-y)/2,.251,.072,t-y+.21,.086,'#727875')
   if(S&&i===2){
    s('Auditorium Annex',3.56,1.87,.288,1.39,.233,navy)
    s('Offices A & B',3.56,1.66,.289,1.39,.194,navy)
    s('1924',l-2.41,2.18,.29,.636,.296,'#243749')
    s('West Mall',l-2.41,1.933,.291,.636,.18,'#243749')
    s('Faculty Association   ↑',l-2.66,1.54,.29,1.53,.261,navy)
    D(l-.27,.48,.27,.38,.45,.28,'#81523e','wood')
   }
   if(!S&&U&&i===1){s('Auditorium Annex',l*.445,1.82,.279,1.64,.234,navy);s('Offices A & B',l*.445,1.58,.28,1.64,.224,navy)}
   if(!close&&l>=12&&i===es.reduce((v,q,j)=>q.L>es[v].L?j:v,0)){
    woodDoor16(g,e,l*.5,y,.283,'#927756',true)
    s('Ponderosa Annex '+b[0].slice(-1),l*.5+1.94,1.57,.321,1.59,.251,navy)
   }
  }
  if(A){
   const F=frame(g,es[10],y)
   woodDoor16(g,es[8],2.86,y,.159,'#867358')
   F.s('Ponderosa Annex A',.981,1.909,.223,1.735,.317,navy)
   F.s('2011 West Mall',.981,1.602,.223,1.735,.295,navy)
   F.b(6.81,5.479,.288,.47,.149,.35,grey)
   F.b(6.8,5.419,.311,.39,.08,.318,'#fff1c2','light')
   for(let i=0;i<12;i++){shrub(g,-642.48+.42*Math.cos(i),-67.26-i*.632,.886,.85+.32*Math.sin(i),i);grasses(g,-641.68,-67.35-i*.632,i)}
   for(let j=0;j<4;j++)shrub(g,-644.87+j*.79,-63.09,1.23,1.88-j*.18,j)
   paving(g,-646.58,-638.41,-66.44,-64.79,'#a89d89','pavers',.164)
   mass(g,-646.59,-643.69,-66.74,-64.51,y+2.53,y+6.34,'#dcdace','wood')
   for(let j=0;j<12;j++)site(g).block(-643.688,y+4.41,-66.63+j*.184,.017,3.697,.012,'#a4a49a','wood')
   mass(g,-646.64,-643.57,-66.67,-64.38,y+6.336,y+6.421,'#4f534e','metal')
   orchard(g,-641.71,-74.47,132);orchard(g,-645.62,-61.88,142)
  }
  if(B){
   const F=frame(g,es[0],y)
   woodDoor16(g,es[0],1.42,y,.164,'#b19157')
   F.b(1.41,4.62,.49,2.95,3.47,1.23,'#d3d2c9','wood')
   F.b(1.41,2.816,.505,2.91,.159,1.22,'#4d4c40')
   F.b(.091,1.345,.516,.192,2.769,1.141,'#c4c2b6','wood')
   F.b(2.93,1.345,.516,.192,2.769,1.141,'#bfbfb3','wood')
   for(let j=0;j<15;j++)F.q(.13+.193*j,.143+.193*j,2.91,6.31,1.114,'#92938b','wood')
   wmMarker(g,-640.42,-7.33,1,'Ponderosa Annex B','2029 West Mall')
   paving(g,-642.01,-637.21,-5.67,-2.91,'#666a68','matte',.172)
   for(let j=0;j<43;j++)if(j<26||j>30)shrub(g,-641.41,-6.26-j*.878,.662,.578+.1*Math.sin(j),j)
   woodDoor16(g,es[0],29.29,y,.24,'#978865',true)
   paving(g,-642,-637.3,-33.36,-31.24,'#a89f92','pavers',.147)
   for(let z of [-40.2,-20.7,-10.61])orchard(g,-637.34,z,Math.round(z+133))
  }
  if(U){
   if(S){
    woodDoor16(g,es[3],5.82,y,.16,'#927c57',true)
    frame(g,es[3],y).s('University Transition Program',7.92,1.68,.23,2.03,.285,navy)
    const f=frame(g,es[3],y)
    for(let i=0;i<5;i++)f.b(5.82,-.14-i*.107,1.128+i*.309,1.94,.173,.348,'#94846a','wood')
    f.b(5.82,-.035,.455,2.01,.17,1.016,board16,'wood')
    for(let a of [4.86,6.78]){
     f.r([a,.97,.43],[a,.339,2.61],.055,grey)
     for(let j=0;j<=3;j++)f.b(a,.473-j*.205,.44+j*.72,.061,1.043,.061,grey)
    }
    for(let z of [-216.9,-194.32])for(let j=0;j<4;j++)shrub(g,-619.49+1.13*j,z,1.2,.9+.23*(j%2),j)
    paving(g,-625.7,-622.02,-216.81,-194.41,'#a29a62','turf',.131)
    paving(g,-625.93,-605.83,-193.19,-191.47,'#b2ae9f','pavers',.154)
    // A railed light well at the south corner.
    f.b(1.571,-.509,1.061,2.94,.112,1.71,'#333b39')
    for(let a of [.121,3.07]){
     for(let j of [.03,1.886])f.b(a,-.092,j,.047,1.051,.057,grey)
     for(let v of [-.017,.418])f.b(a,v,.956,.042,.045,1.913,grey)
    }
    for(let v of [-.017,.419])f.b(1.59,v,1.883,2.99,.041,.05,grey)
    for(let j=0;j<16;j++)shrub(g,-620.21+Math.sin(j*1.73)*2.3,-218.78-j*.309,1.2,.81+.32*Math.sin(j*2),j)
   }else{
    const e=es[1],f=frame(g,e,y)
    woodDoor16(g,e,5.93,y,.277,'#9c845f',true)
    paving(g,-624.93,-617.96,-236.26,-233.94,'#b0aba2','pavers',.136)
    paving(g,-624.93,-612.2,-224,-221.04,'#aba994','pavers',.152)
   }
  }
  if(U&&!S)annex17(g,es[0]);if(W)westPorch16(g,es[0],y)
 }
 const porchStairs16=[5.63,39.2,70.88]
 const flightStep16=u=>(86.315-(u<20?82.184:u>60?82.283:82.733))/21
 function westPorch16(g,e,y){
  const f=frame(g,e,y),{b:B,q,r,s}=f,L=e.L
  // The long open gallery is outside the enclosed West Mall footprint.
  for(let v of [0,3.19,6.37]){
   B(L/2,v,1.11,L+.09,.194,2.33,board16,'wood')
   B(L/2,v-.119,2.227,L+.12,.213,.178,endgrain16,'wood')
   for(let j=0;j<3;j++)B(L/2,v-.01-j*.099,2.329,L+.06,.077,.07,'#a39376','wood')
  }
  for(let j=0;j<=39;j++){
   const x=.068+(L-.14)*j/39
   if(j%2===0||j===39)B(x,2.73,2.091,.149,7.16,.164,board16,'wood')
   if(j===39)continue
   const w=(L-.14)/39
   for(let z of [.111,3.303]){
    let gaps=z>2?porchStairs16.map(u=>[u-1.46,u+.01]):[[.12,2.24],[11.6,13.8],[44.61,47.2],[75.6,78]]
    for(let [u,v] of gaps)if(x>=u&&x<v)B(x,.508+z,2.198,.109,1.13,.115,board16,'wood')
    let runs=[[x,x+w]]
    for(const [u,v] of gaps)runs=runs.flatMap(([l,h])=>[[l,Math.min(h,u)],[Math.max(v,l),h]].filter(a=>a[1]-a[0]>.02))
    for(let [l,h] of runs){
     B(l,z+.494,2.19,.104,1.044,.116,board16,'wood')
     for(let a of [.303,.644,.992])B((l+h)/2,z+a,2.218,h-l+.07,.153,.099,a>.9?'#ac9875':board16,'wood')
    }
   }
  }
  for(let a of porchStairs16){
   B(a-.737,3.19,2.984,1.495,.199,1.7,board16,'wood')
   for(let v of [.39,.75,1.09]){
    B(a-.743,3.19+v,3.8,1.54,.151,.109,board16,'wood')
    B(a-1.459,3.19+v,3.02,.115,.151,1.64,board16,'wood')
   }
   for(let x of [a,a-1.468])B(x,1.623,3.76,.133,5.34,.134,endgrain16,'wood')
   const h16=flightStep16(a)
   for(let j=0;j<20;j++)B(a+.149+j*.302,3.233-(j+1)*h16,3.093,.311,.114,1.432,'#9b8667','wood')
   for(let d of [2.39,3.791]){
    r([a,3.139,d],[a+6.087,3.139-20*h16,d],.224,endgrain16,'wood')
    for(let h of [.52,.849,1.16])r([a,3.19+h,d],[a+6.073,3.19-20*h16+h,d],.121,board16,'wood')
    for(let j=0;j<=4;j++)B(a+j*1.514,3.746-5*h16*j,d,.115,1.231,.117,board16,'wood')
   }
  }
  for(let a of [12.44,45.37,76.73]){
   B(a,-.033,3.13,1.65,.283,1.99,board16,'wood')
   for(let h of [-.014,.411,.771,1.065])r([a-.68,h,4.964],[a-10.69,h-.654,4.964],h<0?.205:.122,board16,'wood')
   for(let j=0;j<7;j++)B(a-.71-j*1.644,.481-j*.109,4.964,.127,1.115,.122,board16,'wood')
   for(let j=0;j<31;j++)B(a-.85-j*.318,-.027-j*.0214,4.489,.329,.137,.977,board16,'wood')
   B(a,-.051,4.495,1.671,.309,1.154,board16,'wood')
  }
  s('West Mall Annex',2.039,1.893,.235,1.03,.2,navy)
  s('1933 West Mall',2.039,1.701,.236,1.03,.181,navy)
  for(let j=0;j<3;j++){B(5.93+j*.621,.597,1.27,.54,.92,.661,'#23528c');B(5.93+j*.621,1.07,1.27,.592,.077,.689,'#354f75')}
  // Keep the sidewalk and the woodland path continuous under the firs.
  paving(g,-638.16,-636.19,-242.8,-115.5,'#c4beb0','pavers',.163)
  paving(g,-642.58,-638.17,-161.86,-119.76,'#909153','turf',.129)
  const pts=[[-638.22,-159.13],[-643.45,-157.46],[-647.26,-154.66],[-652.6,-153.746],[-657.18,-149.85],[-662.89,-145.43],[-666.66,-138.67]]
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,v]=pts[i]
   function p(t,j){const a=x+(u-x)*t,b=z+(v-z)*t+j*.719;return xyz(a,level(g,a,b)+.167,b)}
   for(let j=0;j<4;j++)g.quad([p(j/4,-1),p((j+1)/4,-1),p((j+1)/4,1),p(j/4,1)],'#8c7d60','matte')
  }
  for(let j=0;j<119;j++){
   const x=-641.63-((j*71)%191)*.101,z=-159.26+j*43.252%40
   if(Math.abs(z+159.44+(x+638)*.511)<2.2||x<-650&&z>=-134&&z<-116)continue
   shrub(g,x,z,.89+.602*Math.cos(j*.7),1.23+.637*Math.cos(j*1.223),j)
   if(j%2)grasses(g,x+.51,z,j*3)
  }
  for(let j=0;j<11;j++){
   const z=-144.84+j*.91,x=-638.71
   site(g).block(x,level(g,x,z)+.231,z,.377,.62,.895,'#908c7c','stone')
  }
  rack15(g,-638.68,-152.51,2,2,grey)
  for(let j=0;j<5;j++)orchard(g,-641.34-(j%3)*2.71,-154.5+j*7.47,28+j)
 }

 const geoBase16=86.129, geoWall16=-615.33
 const stairs16=[[-165.47,1,83.684,13],[-118.4,-1,84.851,8]]
 const geoOpen16=9.811, geoLanding16=6.71,geoRun16=3.355,geoStart16=1.66,geoEnd16=geoStart16+geoRun16
 function geo16(g,b){
  const y=geoBase16,wall='#c4c3bb',trim='#e4e1d3',cap='#4f5a5b',es=wmShell(g,b,y+8.31,wall,'concrete',cap)
  function window16(F,u,v,n=2,w=.97,k=0){
   const {b:B,q}=F
   B(u,v+1.162,.046,n*w+.159,2.431,.168,trim,'stone')
   for(let j=0;j<n;j++){
    const x=u+(j-n/2+.5)*w,l=x-w*.452,r=x+w*.452
    q(l,r,v,v+2.328,.148,'#2b3435')
    q(l+.046,r-.046,v+.046,v+2.28,.156,['#435568','#43584f','#647482','#687876','#384a53'][(k+j)%5],(j+2*k)%4?'darkglass':'glass')
    if((k+j)%3===2)q(l+.055,r-.054,v+.738,v+1.427,.166,'#8b9390','matte')
    for(let h of [1.465,1.894])B(x,v+h,.175,w*.915,h>1.6?.031:.052,.034,'#293439')
    for(let a of [-1,1])B(x+w*.14*a,v+1.889,.179,.029,.832,.035,'#263136')
   }
   B(u,v-.071,.162,n*w+.383,.136,.359,trim,'stone')
  }
  for(const [i,e] of es.entries()){
   const F=frame(g,e,y),{b:B,r,q,s}=F,L=e.L
   B(L/2,-1.14,.033,L,2.251,.127,'#999c94','concrete')
   if(L<2.44)continue
   B(L/2,.027,.104,L,.129,.247,'#868c86','concrete')
   B(L/2,8.27,.034,L,.147,.212,cap)
   if(i===8){
    for(let k=0;k<9;k++){
     const u=L/2+(k-4)*3.686
     if(k!==0&&k!==8)window16(F,u,.918,2,.958,k)
     window16(F,u,4.94,2,.96,k+8)
    }
    for(let u of [6.891,17.52,L-17.52,L-6.891]){B(u,4.12,.178,.101,8.31,.138,cap);B(u,7.993,.237,.292,.339,.367,cap)}
    for(let [l,w,h] of [[L/2,19.01,.218],[L/2,12.5,.397],[6.4,7.06,.18],[L-6.4,7.06,.18]]){
     B(l,8.31+h/2,-.053,w,h,.468,wall,'concrete');B(l,8.347+h,.064,w+.033,.091,.36,cap)
    }
    continue
   }
   const end=i===4||i===12
   if(end){
    for(let k of [-1,1]){
     const h=8.845
     if(k<0)g.tri([F.P(.012,8.26,.013),F.P(L*.51,h,.013),F.P(L-.012,8.26,.013)],wall,'concrete')
     r([k<0?0:L,8.299,.081],[L*.51,h,.081],.133,cap)
    }
   }
   const n=end?2:Math.max(1,Math.floor(L/4.21))
   for(let j=0;j<n;j++)for(let v of [.848,4.932])window16(F,(j+.5)*L/n,v,end?3:2,Math.min(.95,L/n*.371),j+i)
  }
  // The forecourt sits on a bank. Each of the two street approaches
  // interrupts the grass, with the low hedge kept behind the landing.
  const {block:B,bar:R}=site(g)
  for(let [z0,sign,low,n] of stairs16){
   const z=a=>z0+sign*a, P=(a,v,d)=>[geoWall16-d,y+v,z(a)]
   const slab=(a,v,d,w,h,t,c,m='concrete')=>B(...P(a,v,d),t,h,w,c,m)
   const beam=(a,v,d,b,w,h,r,c,m='steel')=>R(P(a,v,d),P(b,w,h),r,c,m)
   const mid=z(geoOpen16),start=-625.72,run=3.433
   const s=geoStart16,t=geoEnd16
   // Continuous turf wedges on both sides. The bank rolls down along
   // the projecting wings. Only the two stair openings need a cut.
   const outer=sign===1?-2.078:-1.789,center=(-141.915-z0)*sign
   const bank=(x,a)=>{
    const b=level(g,start,z(a))+.115,t=Math.max(0,Math.min(1,(x-start)/3.36))
    return b+(y-.069-b)*t*Math.max(0,Math.min(1,1+(a+.52)/9.03))
   }
   const at=(x,a)=>xyz(x,bank(x,a),z(a))
   for(let [l,h,X] of [[-9.55,outer,-620.77],[outer,-.52,-616.87],[-.52,geoOpen16-1.947,-615.26],[geoOpen16+1.947,center,-615.26]]){
    const count=Math.ceil((h-l)/1.4)
    for(let j=0;j<count;j++){
     const u=l+(h-l)*j/count,v=l+(h-l)*(j+1)/count
     for(let [x1,x2] of [[start,-622.36],[-622.36,X]]){
      const tops=[at(x1,u),at(x1,v),at(x2,v),at(x2,u)]
      if(sign<0)tops.reverse()
      g.quad(tops,x1===start?'#7c8849':'#7b8745','turf')
     }
    }
   }
   for(let j=0;j<24;j++)if(j>12||j<6){
    shrub(g,-616.35-(j<6?3.52:0),z(j+.14),.66,.573+.104*Math.cos(j+.6),j,y-.083)
   }
   for(let j=0;j<18;j++){
    const u=(j%9)*.978-7.89,x=j<9?-621.68:-623.11+.279*Math.cos(j)
    shrub(g,x,z(u),.91+.114*Math.sin(j),1.02+.278*Math.cos(j*1.81),j+9,bank(x,u)-.179)
    if(j<9)grasses(g,start+.084,z(u)+.11,j)
   }
   mass(g,-622.44,-615.25,mid-2.42,mid+2.42,81.895,y-.033,'#b7b4a6')
   for(let j=0;j<n;j++){
    const height=low+(y-low)*(j+1)/n,x=start+run*j/n
    mass(g,x,x+run/n+.004,mid-1.94,mid+1.94,82.8,height-.04,'#787d78')
    mass(g,x-.027,x+run/n,mid-1.976,mid+1.976,height-.04,height,'#b5b6ac')
   }
   paving(g,-627.23,-625.67,mid-2.02,mid+2.02,'#b8b4a7','pavers',.158)
   for(let j=0;j<=3;j++){
    const x=start+run*j/3,h=low+(y-low)*j/3
    shaft(g,x,mid,h-.094,h+1.016,.032,'#999d96')
   }
   R([start,low+1,mid],[start+run,y+1,mid],.061,alu)
   for(let k of [-1,1]){
    R([start+run,y+1,mid],[start+run+.5,y+1,mid],.061,alu)
    for(let j=0;j<6;j++){
     const x=-625.04+j*.534
     shrub(g,x,mid+k*(2.799+.126*Math.sin(j)),.956,.866+.097*Math.sin(j),j+11,low+(y-low)*(j+.26)/6-.032)
    }
   }
   // Stone portal, short pitched lintel, dark red timber door and porch light.
   const e=line([geoWall16,mid-2],[geoWall16,mid+2]),f=frame(g,e,y)
   f.b(2,1.536,.11,2.745,3.092,.34,'#43423e','concrete')
   f.b(2,1.318,.341,2.28,2.757,.16,'#542d29','wood')
   for(let k of [-1,1]){
    f.b(2+k*1.294,1.787,.344,.351,3.684,.406,wall,'stone')
    f.b(2+k*1.294,3.688,.368,.424,.172,.506,'#a7a7a0','stone')
    f.r([2+k*1.21,2.641,.443],[2,3.02,.443],.237,trim,'stone')
    f.q(2+k*.51-.394,2+k*.51+.394,.911,2.155,.441,'#354344','darkglass')
    f.b(2+k*.099,1.107,.568,.048,.427,.059,alu)
    f.b(2+k*.989,1.489,.512,.178,.111,.045,'#eedcc0')
   }
   f.b(2,3.356,.247,2.503,.664,.421,wall,'concrete')
   f.b(2,3.717,.25,3.176,.19,.604,'#9a9e98','stone')
   f.b(2,3.215,.537,.223,.116,.23,'#ffd491','light')
   f.s('1984',2,4.107,.213,.709,.283,'#253342')
   f.s('West Mall',2,3.901,.212,.708,.151,'#253342')
   // Outward flight, full-width half landing, then back to the end bay.
   const rise=2.078,stairs=11,top=rise*2
   for(let j=0;j<2;j++){
    const d=j?1.193:3.109,dx=j?-1:1,a0=j?t:s
    for(let k=0;k<stairs;k++){
     const a=a0+dx*geoRun16*(k+.5)/stairs,v=rise*(j+(k+1)/stairs)
     slab(a,v-.122,d,geoRun16/stairs+.006,.229,1.716,'#8a8982')
     slab(a,v-.022,d,geoRun16/stairs+.028,.048,1.76,'#c4c2b6')
    }
    for(let edge of [-1,1]){
     const D=d+edge*.889
     // Sloping solid, plastered sides with narrow dark handrails and cast cap.
     const q=[[a0,D-.089],[a0,D+.089],[a0+dx*geoRun16,D+.089],[a0+dx*geoRun16,D-.089]]
     const heights=(a,k)=>rise*(j+dx*(a-a0)/geoRun16)+k
     const pt=(p,k)=>xyz(...P(p[0],heights(p[0],k),p[1]))
     const base=q.map(p=>pt(p,-.446)),cap=q.map(p=>pt(p,.829))
     for(let k=0;k<4;k++){let h=(k+1)%4;g.quad([base[k],base[h],cap[h],cap[k]],'#c6c7bd','concrete')}
     g.quad(cap,'#e0e2d8','stone');g.quad(base,wall,'concrete')
     beam(a0,rise*j+.844,D,a0+dx*geoRun16,rise*(j+1)+.844,D,.087,trim)
     beam(a0,rise*j+.872,D-.106*edge,a0+dx*geoRun16,rise*(j+1)+.872,D-.106*edge,.045,"#555f60")
    }
   }
   slab((t+geoLanding16)/2,rise-.141,2.152,geoLanding16-t,.259,3.927,wall)
   for(let d of [.313,3.999])slab((t+geoLanding16)/2,rise+.365,d,geoLanding16-t,1.031,.184,wall)
   slab(geoLanding16-.041,rise+.34,2.149,.192,1.076,3.916,wall)
   for(let d of [.533,3.787])slab(6.448,.892,d,.228,2.129,.233,'#8e9b8b')
   slab(.849,top-.132,1.123,1.813,.25,2.215,wall)
   slab(.807,top+.318,2.098,1.705,1.053,.173,wall)
   slab(.123,top+.348,1.136,.18,1.043,2.095,wall)
   slab(.981,top+1.095,.123,1.338,2.248,.221,'#4b2726','wood')
   slab(.957,top+1.498,.259,.724,.952,.056,'#253d40','darkglass')
   slab(.971,top+2.547,.234,.25,.145,.243,'#ffe1a5','light')
   if(sign<0)wmMarker(g,-625.899,mid-3.17,-1,'Geography Building','1984 West Mall')
  }
  for(let z of [-172.74,-108.91])orchard(g,-624.09,z,103+Math.round(-z))
 }

 // Memorial Road. Wyman's two crossing paths separate the planting
 // quarters. Both collision and paving are cut along the same straight lines.
 const wx16=-448.8,wz16=-265.38,wy16=91.055
 const arc16=(q,t,r,pad)=>q*Math.PI/2+Math.asin(pad/r)+(Math.PI/2-2*Math.asin(pad/r))*t
 const polar16=(a,r)=>[wx16+Math.cos(a)*r,wz16+Math.sin(a)*r]
 function plazaBlocks16(a,box){
  for(let q=0;q<4;q++){
   const edge=(r,step,pad)=>Array.from({length:11},(_,j)=>xy(...polar16(arc16(q,(step>0?j:10-j)/10,r,pad),r)))
   a.push([...edge(3.01,1,1.018),...edge(6.974,-1,1.018)])
  }
  box(wx16,wz16,1.67,1.67)
  for(const d of [-1,1])box(-502.86+1.829*d,-251.76,.08,13.88)
  box(-511.3,-247.39,8.38,1.255)
 }
 function wyman16(g){
  const {block:B,bar:R}=site(g),basalt='#585956',slate='#737573',flame='#989b97'
  // level platform and flush, tapering paving apron
  const ring=(radius,j,delta=0)=>{
   const [x,z]=polar16(Math.PI*j/48,radius),r=Math.min(1,Math.max(0,(radius-7.12)/3.01))
   return xyz(x,wy16+(level(g,x,z)+.105-wy16)*r+delta,z)
  }
  for(let i=0;i<96;i++){
   for(let [r,t,c] of [[0,2.74,'#c4bfb7'],[2.74,2.817,'#969893'],[2.817,7.02,'#bdb9b0'],[7.02,7.19,'#929591'],[7.19,8.594,'#c6c3bb'],[8.594,10.19,'#bab7b2']]){
    if(r===0)g.tri([ring(0,0),ring(t,i+1),ring(t,i)],c,'pavers')
    else g.quad([ring(r,i),ring(r,i+1),ring(t,i+1),ring(t,i)],c,'pavers')
   }
   if(i%24===0)g.beam(ring(1.11,i,.005),ring(2.742,i,.005),.051,.012,'#878780','metal')
  }
  // Smoothly joined individual granite segments. The retaining wall,
  // seat and back are set on distinct radii.
  for(let q=0;q<4;q++){
   const p=(r,k,d=1.042)=>polar16(arc16(q,k,r,d),r)
   function rim(l,h,y,v,n,c,m='stone',top=c,d=1.042){
    for(let i=0;i<n;i++){
     const a=i/n+.00041,b=(i+1)/n-.00041
     solid16(g,[p(l,a,d),p(l,b,d),p(h,b,d),p(h,a,d)],wy16+y,wy16+v,c,m,top)
    }
   }
   rim(3.03,3.88,.005,.407,13,basalt)
   rim(3.016,3.94,.407,.494,13,slate,'stone',flame)
   rim(3.594,3.99,.491,.819,13,'#595c5d')
   rim(3.563,4.065,.818,.936,13,'#727578','stone','#888989')
   rim(4.013,6.864,.012,.203,17,'#645745','matte')
   rim(6.358,6.928,.098,.562,27,'#607f31','boxwood','#819a3c',1.285)
   rim(6.904,7.04,.012,.065,27,'#8e8c82','stone','#a2a096',1.29)
   for(let j of [0,1]){
    let x=wx16,z=wz16
    const a=(q+j)*Math.PI/2,u=Math.cos(a),v=Math.sin(a),d=j?-1.171:1.171
    const arm=(r,h)=>[x+u*r-v*d,wy16+h,z+v*r+u*d]
    g.beam(xyz(...arm(3.33,.304)),xyz(...arm(6.918,.304)),.314,.602,basalt,'stone')
    g.beam(xyz(...arm(3.36,.623)),xyz(...arm(6.933,.623)),.34,.068,slate,'stone')
    B(...arm(3.431,.476),.425,.957,.444,basalt,'stone')
   }
   for(let row=0;row<6;row++){
    const r=4.228+row*.396,num=15+row*4
    for(let j=0;j<num;j++){
     const [x,z]=p(r+.052*Math.sin(j*17), (j+.42+.071*Math.cos(row+j))/num,1.481)
     const k=j+37*row+q*47,h=(row<3?.701:.472)+.059*Math.sin(k*2.617)
     // Small upright flower spires inside yellow flowering ground cover
     const color=row<3?['#9076ac','#9a89c1','#6e649c','#8873ad']:['#ebbc38','#dfae29','#cba03a','#e4c344']
     for(let n=0;n<3;n++){
      const X=x+.135*Math.cos(n*2.09+k),Z=z+.135*Math.sin(n*2.09+k),H=wy16+h+.08*Math.sin(n*3+k)
      const f=color[(k+n)%4],d=row<3?.045:.095
      const green=['#65823b','#5d783d','#638548','#798d40'][(j+n)%4]
      for(let [a,b] of [[.132,.082],[-.071,.167]]){
       g.cycle?.('perennial',xyz(X,wy16+.194,Z))
       g.tri([xyz(X-a,wy16+.194,Z-b),xyz(X+a,wy16+.194,Z+b),xyz(X,H-.035,Z)],green,'matte')
       g.cycle?.('spire',xyz(X,H,Z),5*Math.sin(k))
       const u=a*d*6,v=b*d*6
       if(row>2){
        g.quad([xyz(X-a*.95,H-.037,Z-b*.95),xyz(X-a*.613,H+.067,Z-b*.613),xyz(X+a*.66,H+.057,Z+b*.66),xyz(X+a,H-.038,Z+b)],f,'matte')
        if(a>0)g.quad([xyz(X-.12,H-.017,Z-.033),xyz(X-.013,H+.049,Z+.123),xyz(X+.134,H+.019,Z+.027),xyz(X+.01,H+.071,Z-.097)],f,'matte')
        g.cycle?.();continue
       }
       g.quad([xyz(X-u,H-.054,Z-v),xyz(X-u*.49,H+d+.055,Z-v*.49),xyz(X+u*.48,H+d+.05,Z+v*.44),xyz(X+u,H-.046,Z+v)],f,'matte');g.cycle?.()
      }
     }
    }
   }
  }
  // Four aligned slabs and an inset round bronze medallion
  B(wx16,wy16+.264,wz16,.826,.547,.826,'#454847','stone')
  for(let q of [-1,1])for(let j of [-1,1]){
   B(wx16+q*.45,wy16+.611,wz16+j*.45,.879,.233,.879,'#888981','stone')
   B(wx16+q*.446,wy16+.728,wz16+j*.446,.857,.016,.857,(q===j)?'#a5a79f':'#707672','stone')
  }
  for(let i=0;i<40;i++){
   const p=(r,j,h=.748)=>xyz(wx16+Math.cos(j*Math.PI/20)*r,wy16+h,wz16+Math.sin(j*Math.PI/20)*r)
   g.tri([p(0,0),p(.48,i+1),p(.48,i)],'#877456','metal')
   g.beam(p(.481,i,.756),p(.481,i+1,.756),.034,.027,'#c2a877','metal')
   if(i%5===0)g.tri([p(.385,i,.769),p(.109,i+3,.769),p(.109,i-3,.769)],i%2?'#ead6a2':'#544936','metal')
  }
 }
 function belkin16(g,b){
  const p=b[3][0].map(uv),wall='#faf7ed',base='#c0bcb1',fir='#244b44',cap='#858b84'
  const E=foot15(g,p,85.9,93.67,wall,'matte','#b6b6ab')
  // The long unbroken brick wall faces Main Mall. An inclined green
  // clerestory rises out beyond the wall instead of a storefront window.
  const e=E[9],L=e.L,F=frame(g,e,0),{b:B,q,r,P,s}=F
  for(let [i,ed] of E.entries()){
   const f=frame(g,ed,0)
   f.b(ed.L/2,88.05,.034,ed.L+.04,2.945,.112,base,'concrete')
   if(i!==9)f.b(ed.L/2,93.709,.018,ed.L+.043,.127,.193,cap)
  }
  B(L/2,93.655,.104,L+.138,.216,.302,'#cbc6bb','stone')
  const h=95.798,lip=1.329
  for(let j=0;j<17;j++){
   const a=L*j/17,b=L*(j+1)/17
   g.quad([P(a,93.772,.066),P(b,93.772,.066),P(b,h,lip),P(a,h,lip)],['#244238','#1f4439','#245045','#2c564f'][j%4],'metal')
   r([a,93.711,.127],[a,h,lip+.029],.048,'#859184')
  }
  for(let u of [0,L]){
   r([u,93.679,.119],[u,h,lip+.039],.093,'#adb0a6')
   g.tri([P(u,93.719,-.031),P(u,h,lip),P(u,h,-.031)],fir,'metal')
  }
  mass(g,-495.91,-473.88,-364.32,-338.09,93.667,95.823,'#36534a','metal')
  B(L/2,h+.063,-9.32,L+.138,.126,21.651,'#747d76')
  B(L/2,h+.219,1.318,L+.206,.247,.327,'#c6c9c0')
  B(L/2,h+.388,1.357,L+.226,.094,.361,'#9fa39b')
  // Individually printed words keep the museum name small and flush to masonry.
  const words=[['MORRIS AND',2.61],['HELEN BELKIN',3.08],['ART GALLERY',2.84]]
  let cursor=L*.525-4.356
  for(const [txt,w] of words){
   s(txt,cursor+w/2,92.81,.091,w,.38,'#dbd7cc','#101814')
   cursor+=w+.081
  }
  // North entry slot between the main hall and the taller gallery volume.
  mass(g,-498.95,-489.94,-382.87,-352.47,89.2,98.81,'#e2dfd2','matte')
  mass(g,-499.05,-489.89,-383.07,-352.27,98.815,98.973,cap,'metal')
  mass(g,-490.21,-484.28,-382.71,-374.18,89.08,96.68,'#ebe7da','matte')
  mass(g,-490.25,-484.26,-382.75,-374.13,96.67,96.8,'#8f958d','metal')
  const gable=frame(g,line([-484.28,-374.19],[-484.28,-382.66]),89.31)
  gable.q(1,7.721,4.53,4.941,.04,'#415454','darkglass')
  gable.b(4.24,4.933,.164,6.97,.095,.386,'#7b7f7a')
  const gallery=line([-489.7,-364.53],[-489.7,-374.09]),A=frame(g,gallery,89.27)
  A.strip(.063,9.43,-.708,5.82,6,.16,'#3f5a59',char,.615)
  recessDoor(g,gallery,4.116,89.256,.251,3.258,'#889296')
  for(let d of [3.044,4.517]){
   A.b(4.737,d,1.988,10.022,.136,4.179,'#6c7976')
   for(let x of [.342,3.293,6.112,9.394])A.r([x,d,3.91],[x,d+2.864,.019],.052,grey)
  }
  A.s('BELKIN',4.374,3.029,4.091,2.89,.309,'#273e3d')
  A.b(8.517,1.197,2.412,1.136,2.387,.515,'#be376d')
  A.s('BELKIN',8.517,1.723,2.683,1.127,.197,'#be376d')
  paving(g,-473.79,-455.7,-364.18,-337.93,'#869050','turf',.147)
  paving(g,-489.72,-453.68,-370.78,-366.28,'#c5c1b4','pavers',.171)
  // Dry stone walls step down beside the entrance path.
  for(let side of [-1,1])for(let j=0;j<25;j++){
   const x=-481.14+j*.496,z=-368.53+side*(2.493+.064*j),y=level(g,x,z)
   const n=Math.floor(7.52-.23*j)
   for(let k=0;k<n;k++){
    const t=j*111+k*21,a=x+.13*Math.sin(t)+.08*(k%2)
    site(g).block(a,y+.174+.191*k,z+.081*Math.cos(t),.528+.091*Math.sin(k*14+j),.213,.843+.221*Math.cos(t),['#938b76','#827b6b','#9d9887','#a39a87','#8b8879'][(k+j*3)%5],'stone')
   }
  }
  orchard(g,-470.8,-338.51,271);orchard(g,-470.59,-377.84,270)
 }
 const oldLevel16=90.164,adminDoor16=-502.86
 function walkRise16(z){return oldLevel16+.029+(z+244.87)*.12304}
 function artFloor16(x,z,y){
  if(x>=-459&&x<=-438&&z>=-276&&z< -255){
   const r=Math.hypot(x-wx16,z-wz16)
   if(r<10.19)return wy16+(y+.105-wy16)*Math.max(0,Math.min(1,(r-7.12)/3.01))
  }
  if(Math.abs(x-adminDoor16)<=1.91&&z>=-258.91&&z<=-244.74)return walkRise16(z)
  return 0
 }
 function ivy16(g,F,L,bays,front){
  // Clusters grow between sash openings. A thinner, branching edge
  // extends past the dense mat towards the exposed eastern end.
  const {P,r}=F
  const tones=['#567336','#70933f','#6b8e44','#66833c','#749841','#597036','#719644','#51803a']
  const random=(i,j)=>{const n=Math.sin(i*74.121+j*14.3124)*31437.19;return n-Math.floor(n)}
  function free(x,y,pad){
   if(x<.03||x>L-.02||y<-.681||y>8.24)return false
   if(front&&Math.abs(x-L*.5)<1.625+pad&&y<3.55+pad)return false
   return !bays.some(a=>Math.abs(x-a[0])<a[1]/2+.079+pad&&((y>.758-pad&&y<3.181+pad)||(y>4.774-pad&&y<7.18+pad)))
  }
  function leaf(x,h,d,v,k){
   const t=tones[k%8],a=P(x-v*.78,h+.48*v,d),b=P(x-v*.48,h+v,d+.051),c=P(x+.718*v,h+.853*v,d),u=P(x+v,h+.104*v,d+.034),m=P(x,h-.76*v,d+.09),n=P(x-.901*v,h-.422*v,d+.017)
   markPlant(g,flora.boston,a,'leaf',a,h<.41&&k%7===0)
   g.quad([n,m,u,a],t,'boxwood');g.quad([a,u,c,b],tones[(k+3)%8],'boxwood');g.cycle?.()
  }
  for(let i=0;i<L/.273;i++)for(let j=0;j<32;j++){
   const a=random(i,j),b=random(j+29,i),x=(i+.57*a)*.273,h=j*.284-.54+.176*b
   const t=front?L-6.41+1.41*Math.sin(h*1.76)-1.57*Math.sin(h*.64)+.817*Math.sin(h*3.22):L-8.71+1.13*Math.cos(h*1.34)
   if((front?x>t+a*2.17:x>t+a*1.33)||!free(x,h,.069))continue
   if(h<-.17&&a>.51||x>L-2&&h<2&&a>.51)continue
   const k=Math.floor(a*259)
   leaf(x,h,.137+b*.092,.235+a*.16,k)
   if(a>.42)leaf(x-.075,h+.098,.272+a*.033,.117+.039*b,k+3)
  }
  for(let j=0;j<(front?34:14);j++){
   let x=front?L*.31+j*1.67%(L*.64):j*1.3%(L*.59),h=7.85-j*1.73%6.29
   for(let k=0;k<9;k++){
    const a=x+.153+.069*Math.sin(k+j),v=h-.076+.129*Math.cos(k*.77+j)
    if(free(x,h,.078)&&free(a,v,.072)){
     r([x,h,.286],[a,v,.293],.018,'#676934','wood')
     leaf(a,v,.279,.092+.03*Math.sin(j+k),k*j+3)
    }
    x=a;h=v
   }
  }
 }
 function admin16(g,b){
  const y=oldLevel16,ivory='#dad8ca',wall='#c9c8bd',edges=wmShell(g,b,y+8.206,wall,'concrete','#585e56')
  for(let [i,e] of edges.entries()){
   const L=e.L,front=i===1,F=frame(g,e,y),{b:B,q,s,r,P}=F
   const n=front?9:Math.max(1,Math.round(L/3.55)),w=L/n,bays=[]
   B(L*.5,8.109,.029,L+.14,.096,.298,'#77796f')
   B(L/2,-1.709,.047,L,3.286,.121,'#a8a89e','concrete')
   B(L/2,-.134,.065,L,.126,.223,'#c0beaf','stone')
   for(let j=0;j<n;j++){
    const x=(j+.5)*w
    if(front&&j===4)continue
    if(L<4.25)continue
    const count=front&&(j===3||j===5)?3:2,W=Math.min(w*.674,count*.732),dx=W/count
    bays.push([x,W])
    for(let k of [0,1]){
     const h=.849+4.021*k
     B(x,h+1.109,.058,W+.172,2.374,.162,'#87887d','stone')
     B(x,h+1.098,.139,W+.12,2.318,.085,'#e9eada','wood')
     for(let p=0;p<count;p++){
      const a=x-W*.5+dx*p+.046
      q(a,a+dx-.09,h,h+2.203,.192,['#496164','#3b4e53','#627478','#444e54'][(p+j+3*k)%4],'darkglass')
      if((j+k)%4===2)q(a,a+dx-.09,h+1.05,h+2.19,.21,'#99a29e','matte')
     }
     B(x,h+1.118,.219,W,.066,.052,ivory,'wood')
     B(x,h-.084,.156,W+.311,.142,.32,'#ede8d9','stone')
    }
    if(L>10){
     q(x-w*.458,x+w*.458,-1.54,-.282,.133,'#53686a','darkglass')
     for(let k of [-1,0,1])B(x+k*w*.456,-.891,.198,.048,1.31,.091,'#d9d8c9')
     B(x,-.901,.191,w*.917,.044,.074,alu)
    }
   }
   if(front||i===2)ivy16(g,F,L,bays,front)
   if(!front)continue
   const m=L/2
   B(m,1.61,.064,3.44,3.436,.296,'#a5a596','stone')
   B(m,1.309,.216,2.589,2.734,.257,'#4a4436','wood')
   for(let k of [-1,1]){
    B(m+k*1.394,1.37,.375,.322,2.838,.416,'#dfdaca','stone')
    B(m+k*1.43,.234,.391,.394,.482,.481,'#bab8a9','stone')
    B(m+k*.536,1.206,.436,1.052,2.414,.108,'#b1804d','wood')
    for(let n=0;n<6;n++)B(m+k*(.069+n*.175),1.24,.498,.014,2.297,.027,'#815e37','wood')
    B(m+k*.331,1.518,.532,.187,.871,.064,'#563a27','wood')
    B(m+k*.331,1.516,.569,.136,.815,.024,'#263734','darkglass')
    B(m+k*.125,1.159,.592,.037,.501,.097,'#ba9050')
    B(m+k*1.693,1.454,.376,.137,.187,.169,'#323831')
   }
   const arch=(t,r)=>[m+1.316*r*Math.cos(t),2.582+.672*r*Math.sin(t),.488]
   for(let j=0;j<20;j++){
    const a=Math.PI*j/20,b=Math.PI*(j+1)/20
    r(arch(a,1.047),arch(b,1.047),.28,j%2?'#d8d4c5':'#d1cebf','stone')
    g.tri([P(m,2.364,.359),P(...arch(a,.971)),P(...arch(b,.971))],'#423b2b','wood')
    if(j>2&&j<18&&j%2===0)r([arch(a,.779)[0],2.422,.496],arch(a,.791),.038,'#967041','wood')
   }
   B(m,3.308,.553,.285,.349,.257,'#e6e0cf','stone')
   B(m,3.526,.218,3.56,.149,.706,'#d5d1c2','stone')
   B(m,2.361,.493,2.162,.072,.083,'#916337','wood')
  }
  const {block:B,bar:R}=site(g),x=adminDoor16
  // Straight accessible approach from Memorial Road, slight rise to the oak doors.
  rectangle16(g,x-1.934,x+1.934,-259.01,-244.69,87.72,(u,z)=>walkRise16(z),'#b9b6ab','concrete')
  for(let k=0;k<9;k++){
   const z=-258.99+k*1.578
   B(x,walkRise16(z)+.002,z,3.837,.008,.018,'#888982','concrete')
  }
  for(let k of [-1,1]){
   const a=x+k*1.828
   R([a,walkRise16(-258.89)+.927,-258.89],[a,walkRise16(-245.11)+.927,-245.11],.06,'#444d46')
   for(let j=0;j<=7;j++){
    const z=-258.89+j*1.965
    shaft(g,a,z,walkRise16(z)-.09,walkRise16(z)+.95,.029,'#444d46')
   }
  }
  const mark=frame(g,line([-497.53,-254.12],[-500.15,-254.12]),level(g,-499,-254.12))
  for(let u of [.119,2.501])mark.b(u,.888,0,.107,1.853,.129,'#b6bebf')
  mark.b(1.309,1.243,0,2.321,1.238,.139,navy)
  mark.s('Old Administration',1.311,1.622,.082,2.187,.268,navy)
  mark.s('Building',.851,1.314,.083,1.221,.277,navy)
  mark.s('Memorial Road',1.12,.802,.082,1.7,.158,navy)
  paving(g,-519.33,-505.03,-249.83,-244.57,'#aaa99b','pavers',.127)
  rack15(g,-514.79,-247.24,9,1,alu)
  for(let j=0;j<34;j++){
   if(j>15&&j<21)continue
   const u=-518.52+j*.849
   shrub(g,u,-250.244,.701,.872+.058*Math.sin(j),j)
   if(j>20)shrub(g,u,-248.345,.964,1.24+.134*Math.cos(j),j)
  }
  for(let j=0;j<7;j++)shrub(g,-499.61+j*.861,-253.002,1.069,.837+.115*Math.cos(j),j)
  for(let u of [-515.74,-507.51])bench15(g,line([u+1.16,-254.48],[u-1.16,-254.48]),1.16,0,2.24)
  // Burgundy maple next to the portal
  const U=-498.66,V=-248.773,H=level(g,U,V)
  R([U,H,V],[U-.17,H+2.54,V],.167,'#5d4739','wood')
  for(let j=0;j<14;j++){
   const a=j*2.3999,r=1.026+1.012*Math.sin(1.43*j),x=U+r*Math.cos(a),z=V+r*Math.sin(a),h=H+2.9+1.551*(1-r/2.065)
   R([U-.13,H+1.754,V],[x,h,z],.085,'#523e30','wood')
   for(let k=0;k<9;k++){
    const pt=(s,u,v)=>xyz(x+u*Math.cos(.69813*s),h+v,z+u*.794*Math.sin(.69813*s))
    const c=['#642f32','#804339','#69342e','#713b35','#5b312b'][(j*3+k)%5]
    g.tri([pt(k,1.211,.129),pt(k+1,1.211,.129),pt(k,0,.753)],c,'boxwood')
    g.tri([pt(k+1,1.211,.129),pt(k,1.211,.129),pt(k,0,-.531)],c,'boxwood')
   }
  }
 }

 // Section profiles use campus metres. A single series of elevations drives
 // the mesh, step collisions and walking height on both approaches.
 const up17={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]}
 function edge17(x,z,side){let [a,b]=up17[side];return line([x,z],[x+b,z-a])}
 function face17(g,x,z,side,y=0){return frame(g,edge17(x,z,side),y)}
 const cream17='#e6e4d8',iron17='#3a413f',silver17='#c4cbca',bronze17='#67422f'
 // Each run starts at the low edge. Zero treads denotes a continuous ramp.
 // [building, x, z, direction, width, run, count, foot, crown, landing, rails, finish]
 const runs17=[
 [10228,-611.25,-248.32,'S',1.84,1.57,5,82.99,83.77,1.32,[-.84,.84]],
 [10228,-611.25,-245.43,'S',1.84,1.92,6,83.77,84.72,.50,[-.85,.85],'wood'],
 [10228,-602.92,-244.02,'W',1.51,6.03,19,84.72,87.91,1.32,[],'open'],
 [10228,-618.33,-235.10,'E',2.26,3.34,12,82.635,84.72,2.57,[-1,1],'wood'],
 [10335,-539.72,-245.14,'S',2.81,3.31,11,86.699,88.63,3.04,[-1.32,1.32]],
 [10335,-520.78,-230.04,'W',5.02,1.55,4,88.1,88.74,3.83,[-2.41,2.41]],
 [10323,-423.8,-320.07,'E',14.92,1.23,3,89.44,89.97,8.63,[-7.30,2.24,7.28]],
 [10323,-413.94,-320.07,'E',14.92,1.23,3,89.97,90.50,12,[-7.30,2.24,7.28]],
 [10323,-426.5,-328.69,'E',2.22,13.76,0,89.37,90.5,.02,[-1.01,1.01]],
 [10323,-415.1,-359.05,'E',2.70,2.45,7,88.61,89.8,2.32,[-1.26,1.26]],
 [10249,-581.3,-414.78,'N',5.85,1.17,3,82.45,82.96,4.11,[-2.79,2.79]],
 [10249,-606.15,-414.27,'N',2.47,3.63,10,81.31,82.96,2.11,[-1.14,1.14]],
 [10249,-569.84,-413.64,'N',5.36,5.30,15,83.37,85.89,1.55,[-2.54,0,2.54]],
 [10249,-573.12,-438.55,'N',5,2.67,7,85.89,87.08,4.95,[-2.4,0,2.4]],
 [10405,-512.94,-391.64,'S',7.74,2.77,7,88.06,89.24,2.93,[]],
 [10405,-501.51,-364.72,'W',6.37,7.58,0,87.755,89.24,.04,[]],
 [10371,-665.65,-415.4,'W',3.91,5.33,0,79.61,79.82,1.41,[]]
 ]
 const slabs17=[
 [10228,-612.47,-583.12,-243.32,-240.97,84.72,'#897656','wood'],
 [10228,-602.92,-601.39,-244.779,-243.30,84.72,'#897656','wood'],
 [10335,-555.33,-552.99,-241.03,-238.98,85.58,'#a7a293'],
 [10323,-412.75,-400.70,-329.87,-311.64,90.50,'#ccc7b9'],
 [10249,-607.59,-572.76,-420.03,-417.97,82.96,'#c3bcb1'],
 [10249,-572.57,-554.46,-446.17,-420.46,85.89,'#bcb4a7'],
 [10249,-576.64,-572.46,-446.12,-435.13,85.89,'#bcb4a7'],
 [10405,-516.10,-509.09,-386.01,-358.89,89.24,'#cec7b6']
 ]
 let top17=false
 function near17(x,z){
  if(x< -700||x> -376||z< -461||z> -221)return false
  return z< -403&&x< -537||z< -349&&x>=-583&&x<=-498||z>=-370&&z<=-302&&x>-430||z>=-252&&x<-514&&x>-621
 }
 function floor17(x,z,y){
  if(!near17(x,z))return y
  for(const [id,X,Z,d,w,len,H] of approaches17){
   const [u,v]=up17[d],a=(x-X)*u+(z-Z)*v,t=(x-X)*v-(z-Z)*u
   if(a>=0&&a<len&&Math.abs(t)<=w/2)y=Math.max(y,y+.112+(H-y-.112)*a/len)
  }
  if(z>=-243.32&&z< -240.9&&x>=-612.47&&x<=-583.12)return top17?87.91:84.72
  for(const [id,X,Z,d,w,len,n,l,h,end] of runs17){
   const [u,v]=up17[d],a=(x-X)*u+(z-Z)*v,t=(x-X)*v-(z-Z)*u
   if(a>=-.002&&a<=len+end+.002&&Math.abs(t)<w/2+.003)y=Math.max(y,a>=len?h:l+(h-l)*(n?(1+Math.floor(n*Math.max(0,a)/len))/n:Math.max(0,a/len)))
  }
  for(let [,l,r,a,b,t] of slabs17)if(x>=l-.003&&x<=r+.003&&z>=a-.003&&z<=b+.003)y=Math.max(y,t)
  return y
 }
 function step17(from,p,sample,x,z){
  const [a,b]=uv(from),last=top17,h=sample(...from)
  if(x<-582&&x>-614&&z>=-243.32&&z< -240.9){
    if(b< -243.32)top17=a<=-608.91&&a>=-610.34&&h>=87.55
  }else top17=false
  if((b< -243.32)!==(z< -243.32)&&x>=-612.43&&x<=-583.12){
   const upper=last||top17
   if(upper?!(x<-609&&x>-610.26):!(x<-601.42&&x>-602.92||x>-612.11&&x<-610.38)){top17=last;return false}
  }
  if(Math.abs(h-sample(...p))>.5){top17=last;return false}
  return true
 }
 function rails17(F,x,d0,d1,h,t,tone=iron17,low=false){
  const {b,r}=F,n=Math.max(1,Math.ceil((d1-d0)/1.73))
  for(let i=0;i<=n;i++){let a=i/n;b(x,h+.481+(t-h)*a,d0+(d1-d0)*a,.048,.97,.048,tone)}
  for(let j of low?[.56,.973]:[.973])r([x,h+j,d0],[x,t+j,d1],.058,tone)
 }
 const approaches17=[
  [10323,-426.91,-320.07,'E',14.92,3.11,89.44],
  [10323,-428.84,-328.69,'E',2.22,2.34,89.37],
  [10249,-569.84,-411.38,'N',5.36,2.26,83.37]
 ]
 function stairs17(g,id){
  for(let [k,x,z,d,w,len,H] of approaches17)if(k===id){
   let [u,v]=up17[d],n=Math.ceil(w/1.45)
   function p(t,a){
    let x0=x+u*a+v*t,z0=z+v*a-u*t,y=level(g,x0,z0)+.151
    return xyz(x0,Math.max(y,y+(H+.009-y)*a/len),z0)
   }
   for(let j=0;j<n;j++){
    let l=-w/2+w*j/n,r=l+w/n
    g.quad([p(l,0),p(l,len),p(r,len),p(r,0)],'#c4beaf','pavers')
   }
  }
  for(const [k,x1,x2,z1,z2,h,c,m] of slabs17)if(id===k){
   mass(g,x1,x2,z1,z2,h-(m?.186:5.55),h,c,m||'pavers')
  }
  for(const [k,x,z,d,w,len,n,l,h,end,rails,finish] of runs17){
   if(id!==k)continue
   const F=face17(g,x,z,d,l),{b,q,r,P}=F,t=h-l,wood=!!finish,open=finish==='open',mat=wood?'wood':'concrete'
   const tone=wood?'#877055':id===10405?'#b1a594':'#aba69e',lip=wood?'#b49872':'#d5cfc4'
   if(n)for(let i=0;i<n;i++){
    let a=len*i/n,m=len/n,z=t*(i+1)/n,k=open?.098:z+.59
    b(0,z-k/2,a+m/2,w,k,m+.004,tone,mat)
    b(0,z-.021,a+.012,w+.021,.045,.069,lip,mat)
    if(!open)q(-w/2,w/2,z-t/n,z-.042,a-.006,wood?'#66513e':'#777572',mat)
   }else{
    let a=w/2
    g.quad([P(-a,0,0),P(-a,t,len),P(a,t,len),P(a,0,0)],tone,'pavers')
    for(let i of [-a,a])g.quad([P(i,-3,0),P(i,0,0),P(i,t,len),P(i,-3,len)],tone,'concrete')
    for(let j=1;j<len/1.59;j++){let m=j*1.59;r([-a,t*m/len,m],[a,t*m/len,m],.014,'#797773')}
   }
   if(end>.01){
    let k=open?.176:t+3.34
    b(0,t-k/2,len+end/2,w,k,end,tone,mat)
   }
   for(const i of rails){
    const c=id===10323||id===10335&&d==='S'?'#bfc8c8':iron17
    rails17(F,i,.01,len,n?t/n*.63:0,t,c,!n||id===10228)
    if(w<4&&n>0||d==='N'&&id===10249&&x===-581.3)rails17(F,i,len,len+Math.max(.18,end-.32),t,t,c,!n)
    if(!n){
     const side=Math.sign(i)
     r([i,-.035,0],[i,t-.036,len],.222,cream17,'concrete')
    }
   }
  }
 }
 function blocks17(id,a,box,b){
  if(id===10228&&b[3][0].length===4||id===10323&&b[3][0].length===12)return
  for(const [k,x,z,d,w,len,n,l,h,end,rails] of runs17){
   if(id!==k)continue
   const [u,v]=up17[d]
   for(const i of rails){
    let m=len+(w<4&&n>0||d==='N'&&id===10249&&x===-581.3?end-.31:0)
    box(x+i*v+u*m/2,z-i*u+v*m/2,Math.abs(u)*m+.058,Math.abs(v)*m+.058)
   }
  }
  const items={
   10228:[[-592.21,-243.214,18.16,.122],[-612.31,-243.24,.28,.12],[-605.94,-244.766,8.78,.14],[-605.96,-243.33,5.93,.08],[-610.24,-244.02,.12,1.42],[-601.41,-244.01,.12,1.38],[-604.92,-248.05,.25,.25],[-609.01,-247.92,.25,.25]],
   10335:[[-555.3,-257.7,.89,1.22],[-548.18,-248.6,7.1,1.93],[-562.74,-248.66,11.18,2.04],[-533.4,-248.6,6.74,2.37]],
   10323:[[-415.91,-313.21,11.9,.18],[-423.31,-311.56,1.48,2.9],[-415.82,-330.16,10.21,.24],[-428.4,-326.18,.22,.22],[-431.16,-315.97,.21,.21],[-430.34,-330.65,6,.89],[-430.41,-312.06,6.52,.89]],
   10249:[[-595.16,-416.18,18.83,2.49],[-560.1,-425.22,10.43,9.45],[-573.96,-414.91,.27,.27],[-584.81,-416.23,.26,2.22],[-578,-416.23,.26,2.22]],
   10348:[[-602.03,-388.87,15.32,2.97],[-616.88,-392.04,4.27,1.38],[-610.4,-392.6,.2,.22]],
   10405:[[-511.28,-381.09,3.51,4.64],[-513.56,-372.5,.11,.11],[-511.2,-353.81,1.35,1.67],[-512.14,-361.28,3.5,1.26],[-527.41,-389.52,16.46,3.51],[-551.45,-390,22.07,3.14]],
   10371:[[-663.41,-421.29,2.89,.33],[-664.1,-419.71,.39,2.05],[-666.18,-419.71,.39,2.05],[-664.58,-417.76,8.51,.44]]
  }[id]
  if(items)for(let o of items)box(...o)
 }
 function entry17(F,u,h,d,n=2,w=1.02,tone=silver17,panel='#344b51',wood=false){
  const {b,q}=F
  b(u,h+1.29,d-.021,n*w+.21,2.62,.15,'#20292b')
  for(let j=0;j<n;j++){
   const a=u+(j-n/2)*w,m=a+w/2
   b(m,h+1.22,d+.09,w-.014,2.44,.084,tone,wood?'wood':'metal')
   q(a+.081,a+w-.081,h+(wood?.89:.166),h+2.337,d+.14,panel,'darkglass')
   b(m,h+.899,d+.15,w-.11,.068,.035,tone)
   let p=m+(j%2?-1:1)*(w/2-.158)
   b(p,h+1.106,d+.23,.032,.413,.042,'#d9d8bb')
   for(let v of [.907,1.29])b(p,h+v,d+.196,.035,.032,.129,'#d9d8bb')
  }
 }
 function globe17(g,x,z,y=level(g,x,z),h=4.12){
  const F=face17(g,x,z,'S',y),{b,r,P}=F
  b(0,h/2,0,.113,h,.113,'#344249');b(0,.146,0,.287,.29,.287,iron17);b(0,.518,0,.19,.65,.19,iron17)
  for(let a of [.285,.79,h-.30])b(0,a,0,.235,.088,.235,'#596062')
  for(let j=0;j<10;j++)for(let k=0;k<6;k++){
   let p=(i,l)=>{let a=i*Math.PI/5,v=l*Math.PI/6;return P(.304*Math.cos(a)*Math.sin(v),h-.303*Math.cos(v),.304*Math.sin(a)*Math.sin(v))}
   g.quad([p(j,k),p(j+1,k),p(j+1,k+1),p(j,k+1)],'#fff4c9','light')
   if(k===3||k===4)g.beam(p(j,k),p(j+1,k),.029,.026,iron17,'metal')
  }
  for(let i of [-1,1]){r([i*.314,h+.085,0],[i*.26,h-.237,0],.03,iron17);r([i*.26,h-.237,0],[0,h-.387,0],.047,iron17)}
 }
 function board17(g,x,z,d,title,sub,w=2.23,h=level(g,x,z)){
  const {b,s}=face17(g,x,z,d,h)
  b(0,.944,0,w,.974,.1,navy);for(let i of [-1,1])b(i*w/2,.727,0,.102,1.45,.13,alu)
  s(title,0,1.096,.069,w-.109,.431,navy)
  s(sub,0,.704,.071,w-.123,.232,'#183f66')
 }
 function fern17(g,x,z,j,h=level(g,x,z)+.1){
  const {P}=site(g)
  for(let i=0;i<12;i++){
   let a=2.4*i+j*2.61,c=Math.cos(a),s=Math.sin(a),d=.74+.24*Math.cos(j+i),t=.48+.28*Math.sin(3*j+i)
   const p=(v,w,u)=>P(x+c*v*d-s*u,h+t*w,z+s*v*d+c*u)
   for(const k of [-1,1])g.quad([p(0,0,0),p(.48,1,k*.104),p(.96,.43,0),p(.48,1.09,0)],['#537b43','#678546','#4c703b','#476839'][(j+i+k+4)%4],'matte')
  }
 }

 function annex17(g,e){
  const {b,r,s,q}=frame(g,e,84.72),wood='#816e56',light='#a38f72',dark='#625545',L=e.L
  stairs17(g,10228)
  for(let a of [0,3.19,6.32]){
   if(a)b(L/2,a-.103,1.14,L+.11,.206,2.344,wood,'wood')
   for(let k of [0,1,2])b(L/2,a-.062-.102*k,2.31,L+.18,.083,.14,k===1?dark:wood,'wood')
   for(let i=0;i<=14;i++){
    let x=i*L/14
    b(x,a-.214,1.127,.085,.212,2.34,dark,'wood')
    if(i%2===0&&a!==0)b(x,a-1.69,2.14,.135,3.18,.155,wood,'wood')
    if(a===0)b(x,-.861,2.09,.161,1.64,.178,dark,'wood')
   }
  }
  b(L*.5,6.342,1.226,L+.54,.097,2.58,'#414437')
  for(let j=0;j<7;j++){
   let a=j*L/7
   for(let h of [0,3.19]){
    if(j%2===1)woodDoor16(g,e,a+1.21,84.72+h,.124,'#967853')
    b(a+2.29,h+2.088,.272,.18,.204,.152,char)
    b(a+2.29,h+2.027,.359,.107,.06,.057,'#ffe5a8','light')
    if(j===6)s(h?'Offices · B':'Offices · A',a+2.173,1.69+h,.319,.82,.248,'#213249')
   }
  }
  function bal(x1,x2,h,d=2.203){
   const k=Math.ceil((x2-x1)/2.034)
   for(let j=0;j<=k;j++)b(x1+(x2-x1)*j/k,h+.536,d,.118,1.085,.124,wood,'wood')
   for(let a of [.31,.579,.87,1.046])b((x1+x2)/2,h+a,d,x2-x1+.075,a>1?.076:.135,a>1?.211:.087,a>1?light:wood,'wood')
  }
  bal(.07,18.19,0);bal(19.83,27.17,0);bal(29,29.28,0)
  bal(.07,25.79,3.19);bal(27.22,29.24,3.19)
  for(let a of [0,3.19])for(let x of [.035,29.26])for(let h of [.34,.675,1.03])b(x,a+h,1.24,.101,.122,2.12,wood,'wood')
  // Separate outside flight, its upper landing opens into the upper gallery.
  const F=face17(g,-602.92,-244.02,'W',84.72)
  for(let d of [-.705,.705]){
   for(let v of [-.065,.055,.46,.76,1.079])F.r([d,v,0],[d,3.19+v,6.03],v<.1?.171:.132,wood,'wood')
   for(let j=0;j<=4;j++)F.b(d,.51+j*3.19/4,6.03*j/4,.117,1.115,.153,light,'wood')
   if(d<0)for(let v of [.36,.72,1.016]){
    F.b(d,v+3.19,6.68,.124,.137,1.37,wood,'wood')
    F.b(d,v,-.71,.125,.136,1.47,wood,'wood')
   }
  }
  for(let i of [7.26,-1.46]){
   let a=i>0?3.19:0
   for(let v of [.356,.74,1.01])F.b(0,v+a,i,1.53,.119,.146,wood,'wood')
   for(let t of [-.706,.706])F.b(t,(a-.771)/2,i,.139,a+2.923,.132,wood,'wood')
  }
  paving(g,-612.24,-610.3,-252.69,-248.03,'#757466','matte',.14)
  // Sloping bank between the entry cuts and the apron at Memorial Road.
  for(let i=0;i<24;i++){
   let x=-610.2+1.05*i,m=x+1.05
   const p=(a,z)=>xyz(a,z===-246?Math.max(83.66,level(g,a,z)+.133):level(g,a,z)+.119,z)
   g.quad([p(x,-248.86),p(x,-246),p(m,-246),p(m,-248.86)],'#858348','turf')
  }
  globe17(g,-606.12,-248.31)
  for(let x of [-604.92,-609.01]){
   let f=face17(g,x,-248,'N',level(g,x,-248))
   f.b(0,.951,0,.051,1.9,.063,alu)
   f.b(0,1.636,0,.74,.751,.045,'#e8e5cf')
   f.s('RESERVED',0,1.818,.034,.68,.272,'#1f3040')
   f.s('24 HOURS',0,1.609,.035,.68,.174,'#1f3040')
   f.s('PERMIT ONLY',0,1.374,.034,.68,.274,'#c78239','#1a242a')
  }
  for(let z of [-252,-261]){
   let x=-581.84,h=level(g,x,z)
   for(let j=0;j<16;j++){
    let a=j*Math.PI/8
    const pt=(a,v,y)=>xyz(x+v*Math.cos(a),h+y,z+v*Math.sin(a)),t=a+Math.PI/8
    g.quad([pt(a,1.15,0),pt(t,1.15,0),pt(t,1.31,.49),pt(a,1.31,.49)],'#989e91','concrete')
    g.tri([pt(a,1.31,.49),pt(t,1.31,.49),xyz(x,h+.49,z)],'#665843','matte')
    if(j%2===0)shrub(g,x+.77*Math.cos(a),z+.77*Math.sin(a),.531,.62+.17*Math.cos(j),j,h+.46)
   }
  }
 }
 function fork17(g){
  const x=-555.30,z=-257.70,h=level(g,x,z)+.154,F=face17(g,x,z,'E',h),{b,P}=F
  b(0,-.056,0,2.58,.109,2.51,'#64645c','stone')
  b(0,-.016,0,2.458,.041,2.405,'#a19b8c','matte')
  for(let i=0;i<350;i++){
   let v=2.32*((i*.709473)%1-.5),u=2.24*((i*.3689+i*i*.03114)%1-.5),w=.035+.033*(1+Math.sin(i*54))
   let l=P(v-w,.005,u-.036),r=P(v+w,.004,u-.01),m=P(v+.01,.005,u+.063),t=P(v,.025+.019*Math.sin(i),u)
   g.tri([l,r,t],['#cdc2ae','#807c70','#5a5951','#e2dfc9'][i%4],'stone');g.tri([m,r,t],'#8d897a','matte')
  }
  // Parallel lower legs swell into two curved, interlaced square sections.
  // At the crossing, one member runs behind the other. No welded apex.
  for(let sign of [-1,1]){
   const stops=[[0,.294,0,0],[2.66,.294,0,0],[2.87,.309,.024,.026],[3.14,.497,.106,.134],[3.46,.668,.205,.292],[3.82,.706,.319,.535],[4.17,.48,.382,.842],[4.51,.017,.393,1.09],[4.83,-.257,.264,1.43],[5.02,-.296,.213,Math.PI/2],[sign>0?7.13:6.88,-.296,.213,Math.PI/2]]
   let prev=null
   for(let j=0;j<stops.length-1;j++){
    let a=stops[j],v=stops[j+1],n=j===0||j===9?1:6
    for(let k=j?1:0;k<=n;k++){
     let t=k/n,m=a.map((b,i)=>{
      if(!i||n===1)return b+(v[i]-b)*t
      let p=j>1?(v[i]-stops[j-1][i])*.5:0,q=j<8?(stops[j+2][i]-b)*.5:0
      return b+(v[i]-b)*t*t*(3-2*t)+p*t*(1-t)**2+q*t*t*(t-1)
     }),[y,w,d,theta]=m
     const ring=Array.from({length:4},(_,i)=>{let a=theta+Math.PI/4+Math.PI*i/2+.16;return P(sign*w+.254*Math.cos(a),y,-sign*d+.254*Math.sin(a))})
     if(prev)for(let i=0;i<4;i++){
      let m=(i+1)%4
      g.quad([prev[m],prev[i],ring[i],ring[m]],['#6a3128','#4a2827','#803f2f','#552827'][i],'metal')
     }
     prev=ring
    }
   }
   g.quad(prev,'#976047','metal')
  }
  for(let a of [-2.15,2.15])paving(g,-579,-531,z+a-.101,z+a+.101,'#6d655c','pavers',.121)
  for(let j of [-572,-565,-558,-551,-544,-537])paving(g,j,j+.154,-270,-249,'#837567','pavers',.122)
  for(let i of [0,1,2]){
   const X=-560.2+4.23*i,Z=-266.11,G=face17(g,X,Z,'S',level(g,X,Z)+.105)
   for(let s of [-1,1]){
    G.b(0,.443,s*.904,2.67,.065,.382,'#86765c','wood')
    for(let j of [-.968,.968]){
     G.r([j,.44,s*1.08],[j,0,s*.853],.047,grey)
     G.r([j,0,s*.853],[j,.797,s*.46],.045,grey)
    }
   }
   G.b(0,.827,0,2.68,.072,.928,'#998b6e','wood')
  }
 }
 function old17(g,bld){
  stairs17(g,10335);fork17(g)
  const tan='#ccb899',maroon='#58322c',trim='#b19a7a',es=wmShell(g,bld,98.42,tan,'matte','#71695d')
  // Fly loft and pitched stage cap are set behind the smaller side rooms.
  mass(g,-574.16,-558.11,-238.78,-218.48,98.27,106.68,'#c0aa8c','matte')
  mass(g,-574.34,-557.96,-238.87,-218.27,106.6,106.92,'#716852')
  mass(g,-557.53,-535.53,-238.81,-220.72,98.31,99.96,trim)
  for(let [l,r] of [[-575.64,-557.44],[-557.48,-535.61],[-535.56,-523.01]]){
   let t=l<-573?106.86:l<-550?99.91:98.43
   if(l<-573){l=-574.31;r=-557.99}
   for(let i of [-1,1]){
    const v=-229.66+10.99*i
    g.quad([xyz(l,t,v),xyz(r,t,v),xyz(r,t+1.62,-229.66),xyz(l,t+1.62,-229.66)],'#807565','metal')
    for(let u of [l,r])g.tri([xyz(u,t-.012,v),xyz(u,t+1.63,-229.66),xyz(u,t-.012,-229.66)],tan,'matte')
   }
  }
  function sash(F,x,y,w,h,n=3){
   const {b,q}=F
   b(x,y+h/2,.056,w+.196,h+.147,.172,maroon,'wood')
   for(let i=0;i<n;i++){
    const a=x-w/2+w*i/n+.071,v=w/n-.124
    q(a,a+v,y+.064,y+h-.045,.159,i%2?'#324546':'#39484b','darkglass')
    for(let j of [0,.5,1])q(a+j*v-.016,a+j*v+.016,y+.033,y+h-.02,.185,'#dfdacc')
    for(let k=0,m=h>2?7:3;k<=m;k++){
     let b=y+.054+(h-.099)*k/m
     q(a,a+v,b-.015,b+.018,.194,'#e3d7bf')
    }
   }
   b(x,y-.08,.144,w+.32,.124,.338,'#664238')
  }
  for(const [i,e] of es.entries()){
   const F=frame(g,e,0),{b,q}=F,L=e.L
   b(L/2,98.17,.108,L+.2,.225,.289,'#b8a384','concrete')
   b(L/2,97.91,.052,L+.144,.096,.183,'#e1d3b5')
   if(L<3.24)continue
   const n=Math.max(1,Math.round(L/4.65))
   for(let j=0;j<n;j++){
    const x=(j+.5)*L/n,y=g.ground(...e.at(x,.15))
    if([2,4,6,8,10,12,14,24,26].includes(i))continue
    if(i!==0&&i!==22&&i!==7&&i!==25&&i!==16&&i!==21&&i!==13){
     sash(F,x,93.281,Math.min(2.71,L/n-.86),3.179)
     if(i!==5&&i!==9)sash(F,x,88.83,Math.min(2.71,L/n-.86),3.17)
    }
    if([1,3,5,9,11,13,15,17,19].includes(i)&&!(i===5&&j===0||i===9&&j===1))
     sash(F,x,y+.217,Math.min(2.492,L/n-.71),1.229)
    if([1,5,9,13,17,19,23].includes(i)&&j>0)b(j*L/n,92,.032,.291,11.54,.205,'#c4b293','matte')
   }
  }
  const f=face17(g,-539.72,-238.922,'N',88.63)
  entry17(f,0,0,.211,2,.993,'#572b24','#302823',true)
  f.b(0,2.74,.266,2.51,.167,.622,'#987c65')
  f.b(0,2.51,.381,.311,.093,.16,glow,'light')
  const ground=face17(g,-554.18,-239.07,'N',85.58)
  ground.b(0,1.245,.104,2.03,2.61,.176,'#64432c')
  ground.b(0,1.222,.214,1.876,2.506,.124,'#441e1a','wood')
  ground.b(-.695,1.102,.331,.148,.053,.111,alu)
  ground.s('SERVICE',1.473,1.781,.135,.667,.156,'#595745')
  sash(ground,-2.397,2.745,1.634,2.237,2)
  const east=face17(g,-526.11,-230.04,'E',88.74)
  for(let j of [-1.42,1.42]){
   entry17(east,j,0,.157,2,1.06,maroon,'#382e27',true)
   for(let i=0;i<12;i++){
    let p=i=>[j+1.153*Math.cos(i*Math.PI/12),2.54+.62*Math.sin(i*Math.PI/12),.263]
    east.r(p(i),p(i+1),.179,'#775440')
    g.tri([east.P(...p(i)),east.P(...p(i+1)),east.P(j,2.49,.166)],'#453b33','darkglass')
   }
  }
  east.s('OLD AUDITORIUM',0,3.59,.267,4.13,.428,'#bdaa8f','#322922')
  for(let i of [0,22]){
   const F=frame(g,es[i],0)
   for(let j=0;j<3;j++){
    let x=es[i].L*(j+.5)/3
    sash(F,x,89.37,2.422,3.18);sash(F,x,93.49,2.422,3.14)
   }
  }
  paving(g,-555.48,-552.84,-253.63,-239.22,'#b9ac9b','pavers',.152)
  paving(g,-541.22,-538.23,-253.39,-245.06,'#b4a995','pavers',.142)
  for(let j=0;j<58;j++){
   let x=-575+j*.872
   if(Math.abs(x+554.18)<1.921||Math.abs(x+539.67)<1.762)continue
   let z=-248.21+.331*Math.sin(j),h=level(g,x,z)
   mass(g,x-.442,x+.442,z-1.275,z+1.12,h-.21,h+.268,'#776f61')
   shrub(g,x,z,.927,.771+.289*Math.sin(2*j),j,h+.219)
   fern17(g,x,z-.896,j,h+.243)
   if(!(j%6))orchard(g,x,z+.58,70+j)
  }
 }

 function ribbons17(g,F,x0,x1,n,y,h,d=.146,c='#86a7ab',frames='#d0d0c4',blind='#545958'){
  const {q,b,P}=F,w=(x1-x0)/n
  for(let j=0;j<n;j++){
   const a=x0+j*w,x=a+w/2,t=y+h,v=y+.496
   q(a+.02,a+w-.02,y,t,d,c,j%7?'glass':'darkglass')
   for(const p of [a+.041,x,a+w-.041])b(p,(y+t)/2,d+.048,.059,h,.093,frames)
   if(blind){
    q(a+.059,a+w-.059,y,t-.066,d+.014,blind,'darkglass')
    for(let s of [a+.114,x+.02]){
     q(s,s+w/2-.169,v,t-.058,d+.045,[c,'#7c9a9f','#69939c','#80a2a5'][j%4],'glass')
     if((j+Math.round(s))%3===0){
      g.quad([P(s,y+.068,d+.261),P(s+w/2-.166,y+.068,d+.261),P(s+w/2-.166,v,d+.069),P(s,v,d+.069)],'#92b7b3','glass')
      b(s+w/4-.086,y+.067,d+.263,w/2-.14,.041,.043,frames)
     }
    }
    b(x,v,d+.066,w,.056,.092,frames)
   }
  }
  for(let a of [y,y+h])b((x0+x1)/2,a,d+.063,x1-x0,.076,.129,frames)
 }
 function buch17(g,bld){
  if(bld[3][0].length===12){buchD17(g);return}
  stairs17(g,10323)
  const wall='#c3beb3',edge='#dddcd0',band='#80817e'
  // The two low west ends enclose the recessed, single-storey entrance.
  function pavilion(x,r,z,v,t){
   mass(g,x,r,z,v,83,t,wall,'brick')
   mass(g,x-.094,r+.091,z-.108,v+.108,t-.31,t+.047,edge)
   mass(g,x-.149,r+.143,z-.126,v+.126,t+.043,t+.132,'#777c78','metal')
   for(let a of [z+.139,v-.149])mass(g,x-.079,x+.154,a-.141,a+.141,87,t,edge)
  }
  // Recess the court lounge behind the original porcelain upper storey.
  pavilion(-410.34,-383.42,-368.08,-329.85,96.56)
  mass(g,-383.42,-379.51,-368.08,-329.85,90.82,96.56,'#d3cfc3','brick')
  mass(g,-383.42,-379.35,-368.08,-329.85,90.61,90.84,edge)
  mass(g,-383.42,-379.5,-368.08,-329.85,85.4,87.16,'#afa99d')
  for(const z of [-368.02,-329.93])mass(g,-383.5,-379.51,z-.09,z+.09,86,91,edge)
  const cafe=face17(g,-379.66,-329.87,'E',87.16)
  cafe.b(19.1,9.4,.17,38.4,.18,.45,edge)
  for(let i=0;i<=24;i++){
    const x=i*1.59
    cafe.b(x,1.74,.09,i%6?.066:.24,3.5,.14,i%6?iron17:edge)
    if(i===24)break
    cafe.b(x+.795,3.01,.085,1.59,.065,.13,alu)
    cafe.b(x+.795,3.29,.07,1.59,.47,.06,'#87a5a3','glass')
    if(i%3===0){
      cafe.b(x+.8,2.95,-1.95,.032,.89,.032,iron17)
      cafe.b(x+.8,2.5,-1.95,.54,.15,.54,'#ffdf9e','light')
    }
    if(i%2===0){
      cafe.b(x+1,.78,-1.63,1.42,.095,.77,cedar,'wood')
      cafe.b(x+1,.385,-1.63,.12,.76,.12,iron17)
      for(const side of [-1,1]){
        cafe.b(x+1+side*.97,.26,-1.59,.42,.52,.46,'#6e5142','wood')
        cafe.b(x+1+side*1.14,.71,-1.59,.09,.5,.47,cedar,'wood')
      }
    }
  }
  for(let i=0;i<34;i++)cafe.b(.62+i*1.11,1.71,-3.69,.91,3.41,.14,i%4?cedar:'#94633c','wood')
  // The courtyard frontage is one continuous fixed curtain wall.
  mass(g,-379.51,-378.24,-368.08,-329.85,90.65,96.56,'#dbdad3','brick')
  cafe.b(19.1,9.4,1.45,38.4,.19,.41,edge)
  for(let j=0;j<=4;j++)cafe.b(j*9.53,1.74,1.2,.26,3.5,.32,edge)
  pavilion(-410.31,-381.99,-311.715,-290.61,97.67)
  mass(g,-400.74,-385.32,-329.86,-311.64,84.35,93.94,'#51595a')
  mass(g,-385.36,-383.78,-316.22,-311.39,84.38,93.95,edge)
  mass(g,-383.85,-382.64,-316.18,-313.47,84.38,93.93,wall)
  const door=face17(g,-400.77,-329.85,'W',90.5)
  door.strip(.14,18.04,.04,3.14,18,.128,'#385256','#797d77',.8)
  for(let x of [3.467,10.46])entry17(door,x,0,.227,4,1.04,'#d7d9d2','#415157')
  for(let x of [1.26,5.64,8.24,12.67,16.1])door.b(x,1.562,.223,.086,3.13,.21,'#b2b4ae')
  door.b(9.09,3.371,2.085,18.41,.241,4.58,'#777974','concrete')
  door.b(9.11,3.512,4.299,18.55,.379,.228,'#3a3e40')
  door.s('BUCHANAN A',3.06,3.535,4.425,3.06,.343,'#393d3d','#ecebe4')
  for(let x of [1.07,7.309,13.63,17.71]){
   door.b(x,1.643,3.864,.125,3.321,.157,iron17)
   door.b(x+.45,3.233,1.369,1.433,.04,.144,glow,'light')
  }
  const w=face17(g,-410.34,-368.08,'W',89.8)
  w.b(19.11,6.42,.051,38.308,.122,.097,'#a49e93')
  w.s('1866',37.34,2.989,.164,.878,.355,'#242c32')
  w.s('Main Mall',37.34,2.683,.169,.867,.214,'#263134')
  entry17(w,9.03,0,.116,2,.936,'#756858')
  w.b(9.03,2.793,.372,2.29,.124,.943,'#77786d')
  const rel=face17(g,-410.36,-329.83,'S',90.50)
  // Staggered patinated fins and folded sheets on the north return.
  for(let i=0;i<10;i++){
   const x=1.73+i*.241,h=2.26+.725*Math.sin(i*2.64),l=.683+.424*Math.cos(.4*i),d=.18+.132*Math.sin(i*.61)**2
   rel.r([x,l,d],[x+.243*Math.sin(i*2.348),l+h,d+.11],.119,['#5a7068','#749285','#495f59'][i%3])
   if(i%2)g.tri([rel.P(x-.32,l+.32,d),rel.P(x+.202,l+h-.6,d+.177),rel.P(x+.172,l+.16,d+.099)],'#65877b','metal')
  }
  const glassWing=face17(g,-400.71,-311.74,'N',90.5)
  for(let y of [.12,3.853]){
   ribbons17(g,glassWing,0,9.52,4,y,2.67,.104,'#7ca1a2','#c7cccc')
   glassWing.b(4.76,y+3.116,.101,9.47,.865,.133,band)
  }
  for(let i=0;i<=4;i++)glassWing.b(i*2.38,3.572,.23,.137,7.24,.174,'#d6d7d1')
  for(let [x,z,side,L] of [[-410.31,-290.6,'S',28.33],[-379.49,-329.89,'E',38.11],[-385.31,-316.16,'E',13.72],[-379.51,-368.11,'N',30.81]]){
   let t=side==='S'?97.33:side==='E'&&L<15?93.51:96.21,F=face17(g,x,z,side,t)
   if(side==='S'||side==='E'&&L<15)for(let y of [-6.34,-3.01])ribbons17(g,F,.12,L-.14,Math.floor(L/3.08),y,2.71)
   if(side==='N')entry17(F,L*.338,-7.805,.142,2,1.022,alu)

  }
  // Level terraces, parallel ramp and two low cheek walls.
  for(let z of [-312.519]){
   mass(g,-423.82,-410.237,z-.089,z+.089,87.783,90.803,'#d0cfc2')
   mass(g,-423.91,-410.238,z-.116,z+.116,90.792,90.872,'#e5e1d6')
  }
  for(let i=0;i<24;i++){
   let x=-423.86+i*.568,y=89.918+i*.0411
   mass(g,x,x+.5681,-327.631,-327.448,87.24,y,'#d1cfc3')
  }
  mass(g,-423.86,-410.29,-312.437,-307.92,87.93,90.72,'#9e9d8d')
  mass(g,-423.91,-410.31,-312.39,-307.92,90.704,90.851,'#768942','turf')
  for(let i=0;i<17;i++)shrub(g,-423.5+i*.784,-311.94,.555,.556+.058*Math.cos(i),i,90.772)
  for(let z of [-327.87,-312.54])for(let i=0;i<2;i++)mass(g,-423.81+i*9.83,-423.459+i*9.83,z-.179,z+.179,89.19,z<-321?89.98+i*.543:90.93,'#d9d6cc')
  for(let i=0;i<11;i++){
   let z=-327.1+i*1.412
   for(let [a,l,h] of [[-422.52,8.55,89.978],[-412.65,11.61,90.51]])mass(g,a,a+l,z,z+.014,h-.013,h,'#a19e92')
  }
  paving(g,-441,-423.74,-329.91,-310.99,'#cdc7b9','pavers',.135)
  paving(g,-427.9,-423.76,-329.8,-327.59,'#c6bfb2','pavers',.149)
  paving(g,-419.88,-414.82,-360.59,-357.55,'#c6bdad','pavers',.139)
  for(let z of [-330.65,-312.06])hoops(g,edge17(-433.14,z,'S'),0,6,0)
  for(let [x,z] of [[-428.4,-326.18],[-431.16,-315.97]])globe17(g,x,z)
  for(let [x,z,j] of [[-415,-341,26],[-427,-350,34],[-417,-298,97]])orchard(g,x,z,j)
 }
 function buchD17(g){
  // Three occupied levels and blue-grey spandrels, with an open bicycle
  // shelter and glazed link to C at the western end of the courtyard.
  const x=-350.73,L=79.42,y=91.09,white='#d9d8cb',band='#596e7e'
  const cut=x+L*3/20
  mass(g,cut,-271.32,-408.91,-388.103,82.55,y,'#c3bfb1','brick')
  mass(g,x,cut,-408.91,-388.103,y-.21,y,white)
  for(const z of [-408.5,-398.5,-388.55]){
    for(const u of [x+.27,x+L/10])mass(g,u-.2,u+.2,z-.21,z+.21,85,y,white)
    mass(g,x+3.22,x+5.24,z-.18,z+.18,y-.26,y-.211,glow,'light')
  }
  const westDoor=face17(g,cut,-408.91,'W',87.51)
  westDoor.strip(8,19.7,-.25,3.33,8,.09,'#59777c',alu,.74)
  entry17(westDoor,15,0,.23,3,1.05,white)
  westDoor.s('BUCHANAN D',15,2.99,.28,4,.42,navy,white)
  paving(g,x+.18,cut,-408.88,-388.14,'#bdbbb4','pavers',.055)
  mass(g,x,-271.32,-408.91,-388.103,y,98.97,'#626969')
  mass(g,x-.175,-271.15,-409.06,-387.94,98.95,99.19,white)
  mass(g,x-.21,-271.12,-409.1,-387.88,99.19,99.28,'#696d68','metal')
  for(const side of ['S','N','W','E']){
   const f=side==='S',rear=side==='N',end=!f&&!rear,X=f||side==='W'?x:-271.32,Z=f||side==='E'?-388.085:-408.926
   const F=face17(g,X,Z,side,y),{b,q}=F,w=end?20.845/5:L/20
   let n=end?5:20
   for(let i=0;i<n;i++){
    const a=i*w,m=a+w/2,ground=level(g,...uv(edge17(X,Z,side).at(m,1)))-y+.09
    if(!end||i===2)for(let h of [0,3.867]){
     b(m,h+.761,.118,w-.12,1.512,.188,band)
     for(let j=1;j<5;j++)q(a+w*j/5-.012,a+w*j/5+.012,h+.06,h+1.469,.221,'#455767')
     ribbons17(g,F,a+.092,a+w-.092,1,h+1.567,2.249,.161,i%3?'#93b2b5':'#657f85','#c9d4cc')
    }else b(m,3.899,.108,w,7.77,.23,'#c4bfb0','brick')
    const open=side==='W'||f&&i<3||rear&&i>=17
    b(a,open?3.91:.764,.266,.204,open?7.82:14.11,.323,white,'concrete')
    if(open)continue
    if((f&&i===4)||(rear&&i===9)||(f&&i===14)){
     F.strip(a+.14,a+w-.13,ground,-.127,4,.116,'#38504f','#9da5a3',.762)
     entry17(F,m,ground,.197,2,1.03,white)
     b(m,ground+2.738,.683,2.6,.104,1.22,alu)
     b(m,ground+2.665,.98,1.54,.045,.099,glow,'light')
     F.s('BUCHANAN D',m,.074,.347,2.251,.341,white,'#333833')
     const [x,z]=uv(edge17(X,Z,side).at(m,.3))
     paving(g,x-1.86,x+1.86,f?z:z-9.3,f?z+7.31:z,'#bcb7aa','pavers',.134)
    }else if(!end)F.strip(a+.122,a+w-.129,Math.min(-.98,ground+.552),-.235,3,.113,'#557075',iron17,.716)
    else b(m,-2.76,.161,w,5.55,.143,'#c3bfb2','brick')
    if(!end&&!(f&&i<=4)&&i!==14&&!(rear&&i===9)&&(!f||i<16)){
     for(let j=0;j<4;j++){
      const [xx,zz]=uv(edge17(X,Z,side).at(a+j*.982+.33,1.046+.31*Math.cos(j+i)))
      shrub(g,xx,zz,.896,1.1+.364*Math.cos(j+2*i),i+j)
      if(j===0)fern17(g,xx,zz+1,i)
     }
    }
   }
   b(n*w*.5,.065,.19,n*w,.494,.293,white)
   for(let i of [0,n*w])b(i,1.99,.274,.212,11.664,.35,white)
  }
  const f=face17(g,-350.73,-388.12,'S',y)
  f.b(10.616,.033,3.873,11.73,.431,7.874,white)
  for(let p of [0,3.867]){
   f.strip(5.0,15.901,p+.21,p+3.778,6,7.65,'#77a2ab',alu,.51)
   for(let x of [4.97,15.93]){
    const side=face17(g,-350.73+x,-388.11+(x<10?0:7.68),x<10?'W':'E',y)
    side.strip(0,7.66,p+.18,p+3.772,5,.01,'#86a8af',alu,.5)
    side.b(3.82,p+.021,.027,7.77,.232,.249,white)
   }
   f.b(10.45,p+3.826,3.894,11.1,.24,7.67,white)
  }
  for(let x of [5.35,15.56]){
   f.b(x,-1.71,6.94,.47,3.54,.47,'#488d9d')
   for(let i=0;i<10;i++)f.q(x-.238,x+.238,-3.552+i*.329,-3.219+i*.329,7.182,['#85a949','#759642','#aec53f','#3c965d','#eac26e','#eb8e57','#93c8d1','#74b9cf','#2495ba','#316890'][i],'matte')
  }

  paving(g,-346.11,-334.28,-388.17,-380.38,'#b2aea4','pavers',.144)
 }

 function fins17(g,F,l,r,y,h,d,count){
  const {b,q,strip}=F
  strip(l,r,y+.025,y+h-.025,Math.ceil((r-l)/1.52),d,'#34474a',iron17,0)
  for(let a of [y-.08,y+h+.05])b((l+r)/2,a,d+.36,r-l+.29,.187,.856,'#edebe2','concrete')
  for(let i=0;i<count;i++){
   const x=l+(i+.46)*(r-l)/count,c=['#765641','#70503a','#7d604c','#654734','#6e4c37'][i%5]
   b(x,y+h*.5,d+.527,.174,h+.037,.721,c,'wood')
   q(x-.082,x+.081,y+.065,y+h-.078,d+.892,'#886854','wood')
   for(let a of [y+.071,y+h-.11])b(x,a,d+.87,.145,.139,.155,'#bab7a6')
  }
 }
 function bins17(g,x,z,side,y=level(g,x,z)+.09){
  const {b,q}=face17(g,x,z,side,y)
  for(let i=0;i<3;i++){
   let m=.732*i,c=['#2a4639','#353a3b','#204d86'][i]
   b(m,.512,0,.55,.923,.633,c)
   b(m,.984,0,.633,.106,.726,c)
   for(let a of [-1,1])b(m+.221*a,.098,-.225,.106,.177,.158,'#262b2d')
   q(m-.122,m+.122,.563,.795,.321,'#b5c7bb')
  }
 }
 function fountain17(g){
  const X=-562.36,Z=-425.91,Y=86.23,F=face17(g,X,Z,'S',Y),{b,r,P}=F
  b(0,.061,0,4.29,.29,3.28,'#efeee4','concrete')
  b(0,.236,0,4.04,.086,3.02,'#588787','poolglass')
  for(let i of [-1,1]){
   b(0,.261,i*1.615,4.24,.336,.172,'#efede7','concrete')
   b(i*2.069,.26,0,.172,.334,3.32,'#efede7','concrete')
  }
  const metal='#44665b'
  for(let i=0;i<3;i++){
   const a=i*2.094+.48,P=(m,v,k=0)=>[m*Math.cos(a)-k*Math.sin(a),v,m*Math.sin(a)+k*Math.cos(a)]
   const hip=P(.426,1.69),shoulder=P(.601,2.528),head=P(.574,2.872)
   r(hip,shoulder,.241,metal);r(shoulder,head,.123,'#334b43')
   b(...head,.204,.368,.219,'#536e62')
   for(let j of [-1,1]){
    let knee=P(.55,.98,j*.081),foot=P(.37,.23,j*.16),hand=P(j>0?.28:1.233,j>0?3.34:2.18,j*.232),elbow=P(j>0?.51:.99,j>0?2.89:2.209,j*.273)
    r(knee,foot,.103,metal);r(hip,knee,.137,'#394d42')
    r(shoulder,elbow,.091,metal);r(elbow,hand,.067,'#536e62')
   }
  }
  for(let i=0;i<13;i++){
   const a=i*2.399,m=1.17+.23*Math.sin(i)
   const p=t=>[Math.cos(a)*m*t,.297+(3.02+.625*Math.sin(a))*(1-t*t),Math.sin(a)*m*t]
   for(let k=0;k<12;k++)r(p(k/12),p((k+.88)/12),.014,k%2?'#a6cac5':'#c2d8d4','poolglass')
  }
 }
 function koerner17(g,bld){
  stairs17(g,10249)
  const white='#efede3',bone='#d3cfc0',coal='#343f3d',Y=82.96
  wmShell(g,bld,90.394,bone,'matte','#787d72')
  const L=face17(g,-607.68,-419.93,'S',Y),{b,q,s}=L
  L.strip(.08,34.75,.045,3.174,31,.117,'#789394','#292f2c',.768)
  for(let i=0;i<11;i++){
   let x=.18+3.101*i
   if(i!==8&&i!==10){
    q(x+.269,x+2.3,.139,2.981,.162,i%3?'#80988b':'#8d9b8b','matte')
    b(x+2.34,1.544,.196,.071,3.059,.102,coal)
   }
   b(x,1.48,.654,.268,3.67,1.261,'#c1bfb1','concrete')
  }
  b(17.54,3.683,1.013,35.69,1.411,2.158,white,'concrete')
  b(17.47,2.91,1.978,35.49,.086,.269,'#666b5a')
  b(17.42,7.465,-.29,35.1,.397,1.11,white)
  fins17(g,L,.29,29.41,4.362,2.935,.101,57)
  for(let i=0;i<8;i++)b(17.432+i*.34,1.544,1.03,.126,2.88,1.971,'#494034','wood')
  for(let x of [26.4,32.74])entry17(L,x,0,.283,x>30?1:2,1.056,'#46352b','#28383a')
  s('6371',30.101,2.552,1.306,.721,.327,coal)
  s('Crescent Road',30.101,2.24,1.307,.794,.175,coal)
  b(26.447,2.769,1.291,2.87,.041,.193,glow,'light')
  for(let j of [23.01,29.65]){
   b(j,.012,3.667,.328,1.578,2.074,'#ccc9ba','concrete')
   L.r([j,.508,3.031],[j,.457,4.63],.052,char)
  }
  for(let i=0;i<3;i++)b(2.69+i*11.361,3.001,1.23,.241,.251,2.285,'#bfbcae','concrete')
  mass(g,-604.82,-585.37,-417.23,-414.98,80.61,82.812,'#898778')
  mass(g,-604.9,-585.33,-417.24,-414.95,82.775,82.954,'#a9a798')
  for(let j=0;j<24;j++){
   shrub(g,-604.31+j*.787,-416.03,.764,.56+.25*Math.cos(j*2),j,82.89)
   shrub(g,-604.19+j*.799,-414.32,.637,.536,j)
  }
  globe17(g,-584.57,-412.52)
  globe17(g,-600.15,-410.83)
  bins17(g,-575.41,-417.26,'S',82.979)
  paving(g,-584.88,-577.5,-415.14,-406.19,'#b9b7ad','pavers',.139)
  paving(g,-607.56,-572.95,-414.87,-412.93,'#c1bdaf','pavers',.138)
  paving(g,-572.55,-566.92,-413.95,-406.56,'#c6c3b5','pavers',.137)
  paving(g,-577.97,-572.1,-417.89,-412.81,'#a39e91','pavers',.151)
  for(let j of [-587.84,-586.87]){
   for(let i=0;i<7;i++){
    let pt=k=>[j+607.68+.341*Math.cos(k*Math.PI/7),.46+.371*Math.sin(k*Math.PI/7),1.49]
    L.r(pt(i),pt(i+1),.051,alu)
   }
   for(let i of [-1,1])b(j+607.68+.34*i,.201,1.49,.047,.55,.049,alu)
  }
  // Terrace wing. The penthouse is set back behind an open balustrade.
  mass(g,-587.06,-554.46,-462.32,-446.12,90.11,94.94,white)
  mass(g,-587.04,-554.53,-462.31,-447.28,94.86,98.1,white)
  mass(g,-587.56,-553.93,-462.86,-445.73,98.06,98.37,white)
  mass(g,-587.66,-553.87,-462.96,-445.64,98.36,98.47,'#696d67','metal')
  mass(g,-586.85,-554.23,-446.29,-444.74,94.49,94.95,white)
  mass(g,-586.54,-554.49,-447.52,-446,94.91,95.09,'#c0bfb3')
  const F=face17(g,-587.06,-446.106,'S',87.08)
  F.strip(.069,32.38,-.895,3.144,25,.128,'#394844','#61615a',.722)
  for(let x of [2.03,6.51,10.99,15.47,19.95,24.43,28.91,32.31])F.b(x,.944,.728,.282,4.746,1.436,bone,'concrete')
  for(let x of [13.993,22.15])entry17(F,x,0,.284,2,1.053,bronze17,'#374742',true)
  F.b(16.44,3.16,.724,32.93,.551,1.558,white)
  fins17(g,F,.264,32.42,3.396,4.11,.481,65)
  for(let x of [3.17,4.97,8.13,17.7,20.64,23.575,26.51,29.45])F.strip(x-.448,x+.448,8.462,10.56,1,-1.116,'#4b5d62','#3c4a50',.56)
  F.strip(10,15.61,8.042,10.631,5,-1.085,'#627b7e',alu,.64)
  for(let j=0;j<40;j++){
   F.b(j*.819+.21,10.902,-.613,.095,.126,1.821,'#a79980','wood')
   if(j%2===0)F.b(j*.819+.23,8.366,1.134,.032,.978,.046,iron17)
  }
  for(let y of [8.398,8.844])F.b(16.46,y,1.134,32.672,.039,.049,iron17)
  F.b(13.871,3.091,2.491,7.261,.599,5.288,'#dcd9ce','concrete')
  F.b(13.871,3.422,2.491,7.388,.151,5.4,white)
  F.b(13.871,2.765,2.579,6.996,.056,4.73,'#92826a','wood')
  for(let x of [10.495,17.22])F.b(x,1.351,4.55,.243,3.032,.275,bone)
  // Perpendicular connector toward the lower wing.
  const G=face17(g,-572.74,-419.94,'E',85.89)
  G.strip(.1,15.11,.05,4.01,8,.08,'#485e5d',alu,0)
  fins17(g,G,.38,14.86,1.923,2.266,.151,31)
  G.b(7.62,1.53,.46,15.411,.664,1.191,white,'concrete')
  G.b(7.62,4.41,.226,15.516,.515,.928,white,'concrete')
  G.b(7.62,-1.95,.34,15.1,4.055,.774,'#777a69')
  mass(g,-572.76,-566.99,-436.08,-420.441,85.68,85.91,'#aaa699','pavers')
  for(let j=0;j<14;j++)for(let k=0;k<4;k++)mass(g,-572.55+1.364*k,-571.272+1.364*k,-434.95+j,-434.018+j,85.9,85.922,'#948374','courtTile')
  // Raised angular white planter with the bronze group and water jets.
  const poly=[[-566.91,-434.32],[-557.55,-437.11],[-554.83,-423.96],[-564.97,-420.61],[-566.91,-421.04]]
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],e=line(a,b),H=frame(g,e,0)
   H.b(e.L/2,84.47,0,e.L+.174,3.974,.225,white,'concrete')
   H.b(e.L/2,86.434,0,e.L+.267,.113,.291,'#f5f3e6')
   g.tri([xyz(a[0],86.246,a[1]),xyz(b[0],86.246,b[1]),xyz(-562.59,86.24,-428.31)],'#56463b','matte')
  }
  for(let i=0;i<12;i++)for(let j=0;j<7;j++){
   const x=-566.19+.134*i+1.31*j,z=-433.79+1.042*i-.273*j
   if(Math.abs(x+562.36)<2.412&&Math.abs(z+425.91)<1.83)continue
   if(i===11||j===6||i===10&&j%2){
    for(let k=0;k<7;k++){
     let a=k*2.42,u=x+.501*Math.cos(a),v=z+.501*Math.sin(a)
     g.tri([xyz(u-.272,86.24,v-.171),xyz(x,86.94+.076*Math.sin(j),z),xyz(u+.291,86.219,v+.173)],i===11||j===6?'#669146':'#853b47','matte')
    }
   }else shrub(g,x,z,.816,1.104+.471*Math.sin(i+j),i+j,86.227)
  }
  fountain17(g)
  globe17(g,-566.21,-421.36,86.27,4.614);globe17(g,-556.91,-435.72,86.23)
  for(let x of [-566.98,-572.62])mass(g,x-.097,x+.097,-420.85,-417.81,82.875,85.891,white)
  globe17(g,-573.96,-414.91)
  let hydr=face17(g,-565.94,-412.65,'S',level(g,-565.94,-412.65))
  hydr.b(0,.473,0,.277,.879,.277,'#ac2823');hydr.b(0,.586,0,.514,.163,.173,'#b93429');hydr.b(0,.904,0,.372,.13,.347,'#e4ad33')
  const R=face17(g,-548.63,-412.98,'S',level(g,-548.63,-412.98))
  R.b(0,1.091,0,.084,2.13,.084,grey)
  R.s('PAY BY PLATE',0,1.983,0,1.02,.347,'#1a428f')
  R.s('Visitor Parking',0,1.589,0,1.024,.452,'#345b98')
 }
 function sing17(g,bld){
  const white='#dedecf',metal='#d4dcda',shadow='#233943'
  wmShell(g,bld,93.86,'#d5d7cc','brick','#777f7c')
  mass(g,-621.64,-614.46,-390.79,-368.22,93.81,96.16,white,'brick')
  mass(g,-621.77,-614.32,-390.94,-368.07,96.16,96.291,'#6e7d7e','metal')
  const F=face17(g,-614.44,-390.82,'N',81.526)
  F.strip(5.144,6.72,.058,14.67,2,.107,'#284451','#3f5358',0)
  for(let j=0;j<4;j++)F.b(5.919,3.238+j*3.275,.245,1.81,.129,.19,metal)
  const G=face17(g,-614.448,-368.22,'E',81.526)
  for(let j=0;j<3;j++){
   G.strip(18.203,21.21,1.205+4.24*j,3.824+4.24*j,2,.087,'#3c505b',metal,.73)
   for(let t of [18.169,21.261])G.b(t,2.516+4.24*j,.36,.185,2.97,.72,white,'brick')
   G.b(19.707,3.96+4.24*j,.36,3.35,.21,.72,white,'concrete')
  }
  const Q=face17(g,-610.366,-382.684,'N',81.844)
  Q.b(2.071,6.001,.042,4.192,12.26,.129,'#252f47')
  Q.strip(.073,4.06,2.551,3.487,4,.136,'#26414e',metal,0)
  Q.strip(1.817,4.014,3.761,11.872,2,.18,'#3c525f','#596572',.438)
  entry17(Q,2.698,0,.216,2,.996,metal,'#293e49')
  Q.s('6388',.795,2.204,.194,.662,.236,'#192636')
  Q.s('Crescent Road',.795,1.984,.193,.888,.17,'#192636')
  Q.b(2.03,3.799,2.236,4.137,.239,4.601,'#394354')
  const win=face17(g,-593.47,-386.17,'N',83.14)
  win.strip(5.19,16.91,-1.61,2.713,9,.114,'#374a50','#6c7772',.728)
  for(let i=0;i<4;i++)win.b(5.207+i*3.845,.526,.311,.243,4.369,.597,white)
  win.b(11.054,3.119,.176,11.777,.705,.514,white,'brick')
  win.strip(.74,1.818,.125,10.291,1,.123,'#455f6d',iron17,.546)
  win.strip(14.92,16.699,3.482,10.507,2,.152,'#3d5964',alu,.48)
  const es=wmEdges(bld)
  for(let i of [0,1,8,9,10])if(es[i].L>3.1){
   const F=frame(g,es[i],93.86),w=es[i].L
   for(let j=0;j<3;j++)F.strip(.32,w-.31,-3.313-3.64*j,-.553-3.64*j,Math.ceil(w/1.811),.129,'#698994',alu,.669)
  }
  paving(g,-614.67,-610.05,-396.63,-382.46,'#b1aa9e','pavers',.149)
  paving(g,-615.11,-608.58,-395.93,-393.83,'#c0bbad','pavers',.156)
  for(let j=0;j<23;j++){
   let x=-609.61+j*.698,z=-389.27+.34*Math.cos(j)
   shrub(g,x,z,.808,.828+.365*Math.sin(j*.821),j)
   fern17(g,x,z-.666,j)
  }
  for(let j=0;j<15;j++){
   let x=-614.87-j*.352,z=-391.56+.34*Math.sin(2*j)
   fern17(g,x,z,j+40)
  }
  for(let [x,z,k] of [[-596.51,-390.76,12],[-601.3,-390.56,16],[-607.41,-390.8,20],[-624.26,-388.38,18]])orchard(g,x,z,k)
  let W=face17(g,-610.07,-387.63,'W',level(g,-610.07,-391.23))
  W.b(-1.16,.091,0,5.78,.963,.224,'#a9a99c','concrete')
  bins17(g,-608.6,-386.954,'N')
  globe17(g,-610.4,-392.6)
  board17(g,-616.77,-392.14,'N','Sing Tao Building','School of Journalism',2.304)
  let bench=face17(g,-623.42,-388.03,'N',level(g,-623.42,-388.03))
  bench.b(0,.507,0,3.13,.158,.696,'#ada899','concrete')
  for(let side of [-1,1])bench.b(side*.946,.169,0,.217,.513,.533,'#999888','concrete')
  const sign=face17(g,-595.05,-394.64,'N',level(g,-595.05,-394.64))
  sign.b(0,1.341,0,.057,2.619,.08,grey)
  for(let [text,y,h] of [['MAXIMUM',2.66,.231],['30',2.326,.491],['km/h',1.954,.241]])sign.s(text,0,y,.07,.734,h,'#ece9df','#182522')
 }

 function theatre17(g,bld){
  stairs17(g,10405)
  const white='#e3e1d7',dark='#302c2b',alum='#b7bbb0',Y=89.24
  // The fly tower belongs behind the auditorium. The tall open arcade
  // addresses the pedestrian court, not the long side facing Crescent.
  const es=wmShell(g,bld,99.74,'#d7d6cc','matte','#7d827e')
  mass(g,-562.02,-541.94,-384.23,-364.23,99.67,108.98,'#e6e5dd','matte')
  mass(g,-562.15,-541.82,-384.4,-364.09,108.954,109.211,'#a6a79e','metal')
  for(let x of [-561.95,-542.06]){
   mass(g,x-.136,x+.136,-384.412,-384.08,99.718,109.109,'#c7c7be')
  }
  const F=face17(g,-515.965,-358.91,'E',Y),{b,q,r,P}=F
  F.strip(.14,27.06,.034,9.978,27,.12,'#253b40','#57493e',.311)
  for(let x of [5.42,13.54,21.714])entry17(F,x,0,.235,4,.951,'#946444','#384b4e',true)
  // Folded screen over the lobby. Each slim cell has a shallow crease.
  for(let i=0;i<36;i++){
   const x=i*.747+.441
   for(let j=0;j<3;j++){
    let y=3.187+j*2.219,h=2.218
    for(let sign of [-1,1]){
     let a=P(x+sign*.276,y,.36),m=P(x+sign*.107,y+h*.5,.612),c=P(x+sign*.276,y+h,.36)
     let e=P(x+sign*.361,y,.351),t=P(x+sign*.364,y+h*.51,.34),v=P(x+sign*.361,y+h,.351)
     g.quad([a,m,t,e],sign===1?'#62473a':'#46352f','wood')
     g.quad([m,c,v,t],sign===1?'#574036':'#3e3029','wood')
    }
   }
   b(x,6.562,.363,.038,6.853,.076,'#41332d')
  }
  b(13.608,3.09,.389,27.38,.133,.514,'#503f36')
  for(let i=0;i<7;i++){
   let x=.17+i*4.48
   b(x,5.084,2.492,.297,10.276,.323,white,'concrete')
   b(x,9.862,1.453,.269,.46,3.066,'#cfcec6','concrete')
   if(i<6)b(x+2.24,10.039,1.873,1.24,.044,.111,'#fff3cf','light')
  }
  b(13.47,10.236,1.47,29.911,.312,5.422,white,'concrete')
  b(13.47,10.518,4.104,29.93,.516,.25,'#dadbce','concrete')
  b(13.47,10.809,1.454,30.14,.112,5.656,'#989d99')
  // Low corner shelter visible from the pedestrian crossing.
  b(26.38,3.717,-2.218,3.316,.206,14.93,white,'concrete')
  for(let i of [4.71,.925,-3.38,-8.625])b(27.694,1.741,i,.199,3.792,.24,white)
  mass(g,-526.1,-515.94,-387.44,-386.06,86.32,89.237,'#c3c0b1')
  // North exit in deep shade, framed by two high projecting white piers.
  const N=face17(g,-538.01,-386.016,'N',86.15)
  N.b(0,5.34,.051,3.825,10.8,.091,'#66665c')
  N.b(0,6.602,.13,3.14,7.091,.173,'#a7a599')
  N.strip(-1.695,1.638,0,2.97,4,.235,'#263637','#8a857a',.773)
  entry17(N,0,0,.288,2,1.053,'#78533b','#334246')
  for(let i of [-1,1])N.b(i*1.912,6.532,1.064,.446,14.15,2.329,'#deddd0','concrete')
  N.b(0,10.613,1.06,3.892,.227,2.222,'#b9b9ab')
  N.b(0,3.053,.34,3.674,.177,.728,'#504f49')
  N.b(0,2.931,.49,.55,.056,.115,glow,'light')
  for(let [x,w,z,t] of [[-528.37,15.39,-386.86,97.36],[-545.07,9.621,-387.82,99.88],[-554.06,8.51,-387.379,99.84],[-566.89,16.88,-386.36,98.118]]){
   mass(g,x-w/2,x+w/2,z,-385.99,81,t,white,'matte')
   mass(g,x-w/2-.077,x+w/2+.077,z-.162,z+.431,t-.362,t+.036,'#c5c4b9')
  }
  paving(g,-539.77,-536.33,-396.91,-385.98,'#989184','pavers',.142)
  for(let i=0;i<61;i++){
   const x=-575.18+i*.882,z=-389.874+.74*Math.sin(i*.73)
   if(Math.abs(x+538.01)<2.302)continue
   shrub(g,x,z,1.062,1.31+.53*Math.cos(i),i)
   fern17(g,x,z-1.102,i)
   if(i%2)fern17(g,x-.318,z-1.766,i*3)
   if(i%7===2)orchard(g,x,z+.27,i+17)
  }
  for(let [x,z] of [[-533.43,-393.12],[-507.37,-385.72]])globe17(g,x,z)
  for(let i of [7,9,12,14,16,21]){
   const E=es[i],W=frame(g,E,0)
   if(E.L>5)W.strip(1.02,E.L-1.09,90.261,93.27,Math.floor(E.L/2),.102,'#3d5255',char,.709)
  }
  for(let [x,z,w,d] of [[-511.33,-381.1,3.62,4.641],[-511.92,-361.07,3.93,1.622]]){
   mass(g,x-w/2,x+w/2,z-d/2,z+d/2,89.208,89.989,white)
   mass(g,x-w/2+.19,x+w/2-.19,z-d/2+.19,z+d/2-.19,89.977,90.043,'#655944')
   for(let i=0;i<4;i++)for(let j=0;j<(d>2?5:1);j++)shrub(g,x+(i-1.51)*.763,z+(d>2?(j-2)*.774:0),.614,.54+.11*Math.sin(i+j),i+j,90.009)
  }
  for(let i of [-1,1]){
   const x=-512.94+i*4
   for(let j=0;j<7;j++){
    mass(g,x-.153,x+.153,-391.61+j*.399,-391.212+j*.399,87.57,88.441+.175*j,white)
   }
   mass(g,x-.154,x+.154,-388.82,-385.7,87.86,89.59,white)
  }
  const S=face17(g,-511.5,-381.42,'E',90.03)
  S.b(0,2.764,0,1.949,5.915,.373,'#717977')
  S.b(.941,2.868,.17,.203,5.726,.386,'#9a9d99')
  S.s('FREDERIC WOOD',-.134,5.437,.233,1.545,.272,'#414a4c')
  S.s('THEATRE',-.134,5.196,.234,1.545,.231,'#414a4c')
  for(let j of [0,1]){
   let y=1.363+j*2.369
   S.b(-.133,y,.234,1.497,2.241,.101,'#e9e7dc')
   for(let k=0;k<18;k++){
    let p=i=>S.P(-.133+.59*Math.cos(Math.PI*i/9),y-.134+.597*Math.sin(Math.PI*i/9),.306)
    g.tri([S.P(-.189,y-.041,.314),p(k),p(k+1)],(j?['#79472e','#992f26','#d89d3f']:['#45634e','#20645d','#8ba363'])[k%3],'matte')
   }
   S.s(j?'FREDERIC WOOD':'UBC  THEATRE',-.133,y+.777,.317,1.312,.225,'#dedacb','#333838')
  }
  const crossing=face17(g,-507.77,-393.93,'N',level(g,-507.77,-393.93))
  crossing.b(0,1.318,0,.067,2.648,.065,grey)
  crossing.b(0,2.324,0,.763,.854,.051,'#d5d641')
  crossing.b(0,2.54,.074,.091,.107,.065,iron17)
  for(let a of [-1,1]){
   crossing.r([0,2.268,.084],[a*.149,1.995,.084],.054,iron17)
   crossing.r([.054,2.463,.084],[a*.163,2.327,.084],.04,iron17)
  }
  crossing.r([0,2.265,.084],[.053,2.48,.084],.077,iron17)
  paving(g,-509.09,-500.14,-396.51,-356.83,'#c7bfaf','pavers',.152)
  hoops(g,edge17(-507.82,-381.91,'W'),0,5,0)
 }
 function international17(g){
  stairs17(g,10371)
  const F=face17(g,-672.284,-400.01,'E',79.82),{b,q,r,s}=F,white='#dfdfcd'
  b(7.966,4.11,.06,4.333,10.315,.341,white,'concrete')
  for(let j=0;j<3;j++){
   F.strip(20.09,25.94,.216+j*3.02,2.52+j*3.02,5,.183,'#486366',alu,.646)
   b(23.015,j*3.02+2.871,.135,5.86,.682,.24,'#92aeb1')
  }
  // Deep square screen and split-level glazed staircase.
  for(let j=0;j<7;j++)for(let i=0;i<3;i++){
   const x=6.796+i*1.275,h=.762+j*1.245
   b(x,h,.246,.416,.405,.071,'#989c8a')
   q(x-.165,x+.167,h-.152,h+.17,.291,'#232e2d','matte')
  }
  b(15.027,6.046,.044,10.041,5.999,.263,'#263e42')
  for(let i=0;i<11;i++){
   let x=10.571+i*.339,h=7.892-i*.258
   b(x,h,.28,.361,.145,.342,'#ada58e','wood')
   b(x,h+.469,.456,.035,.932,.052,alu)
  }
  r([10.366,8.902,.49],[14.044,6.116,.49],.126,'#bc8752','wood')
  b(14.965,5.068,.342,2.05,.151,.428,white)
  r([14.009,6.085,.49],[16.008,6.085,.49],.114,'#b6844e','wood')
  for(let x of [10.011,12.784,13.885,14.981,16.216,18.82,20.082])b(x,6.407,.562,x===10.011||x===16.216?.279:.097,5.947,.138,white)
  for(let h of [4.053,6.531,9.106])b(15.043,h,.527,10.138,.122,.224,white)
  b(15,3.449,.421,10.463,.976,.538,white,'concrete')
  for(let j=0;j<82;j++)if(j<34||j>58)b(9.586+j*.127,1.388,.465,.049,2.989,.191,'#bfc6b9')
  F.strip(13.766,17.116,0,2.821,4,.412,'#375152',alu,.846)
  entry17(F,15.401,.025,.553,2,1.093,alu)
  b(14.475,3.008,1.02,9.461,.249,2.24,'#516462')
  s('International House',15.1,3.424,.746,5.672,.516,white,'#22383a')
  b(11.756,1.659,.694,2.419,1.601,.214,'#b08d37','wood')
  for(let i=0;i<3;i++)q(10.746+i*.673,11.303+i*.673,1.151,1.966,.806,['#707644','#457268','#e3d997'][i],'matte')
  for(let i of [9.946,18.786])b(i,1.452,1.867,.095,2.953,.132,steel)
  // Garden elevation facing the lawn is lower than the taller glass wing.
  const G=face17(g,-698.69,-405.9,'S',79.58)
  for(let j=0;j<2;j++){
   const h=1.159+j*4.081
   G.strip(0,26.27,h,h+2.301,22,.103,'#516865',white,0)
   G.b(13.123,h+3.138,.138,26.31,1.639,.259,'#d5ddd3','concrete')
   for(let k=0;k<3;k++)for(let i=0;i<36;i++){
    let x=.341+i*.731,y=h+2.632+k*.478
    g.quad([G.P(x-.081,y,.275),G.P(x,y-.067,.29),G.P(x+.081,y,.275),G.P(x,y+.075,.273)],'#8f9d93','matte')
   }
  }
  G.strip(0,26.27,-.206,.724,23,.093,'#41534e',alu,0)
  for(let j=0;j<7;j++)G.b(.079+j*4.344,4.601,.357,.167,9.634,.399,white)
  for(let j=0;j<5;j++)shrub(g,-696.55+j*5.066,-403.516,.854,3.39,j)
  paving(g,-670.78,-649.44,-417.34,-413.45,'#bfbeb4','pavers',.151)
  board17(g,-663.41,-421.29,'E','International House','1783 West Mall',2.782)
  globe17(g,-665.28,-418.7);globe17(g,-667.86,-407.47)
  for(let j=0;j<10;j++)shrub(g,-668.65+j*.904,-417.76,.589,.77+.08*Math.sin(j),j)
  for(let side of [-1,1]){
   const b=face17(g,-665.12,-419.71,'E',level(g,-665.12,-419.71))
   b.b(.06,.42,side*1.12,2.03,.103,.283,'#816651','wood')
   b.b(.06,.742,side*1.05,1.97,.312,.08,'#866c58','wood')
   for(let x of [-.745,.745])b.b(x,.444,side*1.04,.084,.92,.103,iron17)
  }
 }

 function extra16(id,a,box){
  if(id===10411)for(let [z0,sgn] of stairs16){
   const wall=(a,b,d,w)=>box(geoWall16-d,z0+sgn*(a+b)/2,w,b-a)
   wall(.06,6.72,.286,.138)
   wall(.06,4.969,2.13,.167)
   wall(1.68,6.72,4.012,.148)
   wall(6.58,6.74,2.14,3.812)
   wall(.035,.19,1.171,2.065)
   wall(geoOpen16-.028,geoOpen16+.028,8.46,3.36)
  }
  if(id===10083){
   box(-646.8,134.76,19.52,.713);box(-641.85,138.17,.832,3.71)
   box(-645.43,129.56,5.82,1.347)
   for(let j of [0,1,2,3,4,5,6,7])box(-635.68,125.78+j*2.47,.14,.14)
   for(let x of [-647.16,-652.67])box(x,138,.52,2.01)
   box(-649.86,136.56,2.21,.49)
  }
  if(id===10283){
   for(let u of porchStairs16){
    for(let d of [2.39,3.791])box(-643.451-u*.0023+d,-161.911-u-3.02,.095,6.026)
    box(-639.69-u*.0023,-161.911-u+.729,.13,1.43)
   }
   box(-638.73,-140.25,.367,9.97)
  }
  if(id===10138)plazaBlocks16(a,box)
 }
 let galleryTop16=false
 // The Annex has two stacked walkways. Only an upper stair landing
 // lets the player enter the top one. Ignore height queries for scenery.
 function canStep(from,p,sample){
  const [x,z]=uv(p)
  if(near17(x,z)){
   galleryTop16=false;return step17(from,p,sample,x,z)
  }
  top17=false
  if(x< -647||x> -612||z< -246||z> -112){galleryTop16=false;return true}
  const a=-z-161.91,d=x+643.418+.00239*a,last=galleryTop16
  const h=sample(...from)
  if(x< -638&&z<=-161.91&&z>=-242.26){
   if(d>2.275)galleryTop16=porchStairs16.some(u=>a>=u-1.46&&a<=u+.22&&d<3.83)
  }else galleryTop16=false
  if(Math.abs(h-sample(...p))>.54){galleryTop16=last;return false}
  return true
 }
 function surface16(x,z,y){
  if(z>-175.02&&z< -108.85&&x>=-627.23&&x< -615.25){
   const [z0,sgn,lo,n]=stairs16[z< -141.915?0:1],u=(z-z0)*sgn,d=geoWall16-x
   if(x< -625.72){
    if(Math.abs(u-geoOpen16)>2.02)return y
    return y+(lo-y)*Math.min(1,(x+627.23)/1.46)
   }
   const t=Math.min(1,Math.max(0,(x+625.72)/3.433))
   if(x<-622.282&&Math.abs(u-geoOpen16)<1.976)return lo+(geoBase16-lo)*Math.min(n,Math.floor(t*n)+1)/n
   if(u<-.52){
    const a=Math.min(1,t*3.433/3.36),r=Math.max(0,1+(u+.52)/9.03)
    return y+.115+(geoBase16-.069-y-.115)*a*r
   }
   if(x<-622.36)return y+.115+(geoBase16-.069-y-.115)*Math.min(1,t*3.433/3.36)
   if(u>=.05&&u<=6.71&&d>=.235&&d<=4.065){
    if(u>=geoEnd16)return geoBase16+2.078
    const k=Math.max(0,Math.min(1,(u-geoStart16)/geoRun16))
    if(d>2.141)return u<geoStart16?geoBase16:geoBase16+2.078*Math.min(11,Math.floor(k*11+.0001)+1)/11
    return geoBase16+2.078*(1+Math.ceil((1-k)*11-.0001)/11)
   }
   return geoBase16-.034
  }
  if(z>=-242.26&&z<=-161.91&&x>=-643.68&&x<-638.2){
   const a=-z-161.91,d=x+643.418+.00239*a
   if(d<=2.275)return galleryTop16?86.315:83.125
   for(let start of porchStairs16)if(a>=start-1.46&&a<=start+6.05&&d>=2.22&&d<=3.827){
    return 86.315-flightStep16(start)*Math.max(0,Math.min(20,Math.floor((a-start)/.302)+1))
   }
   for(let f of [12.44,45.37,76.73])if(a>=f-10.61&&a<=f+.82&&d<5&&d>3.91)return 83.13-.066*Math.max(0,f-.84-a)
  }
  return artFloor16(x,z,y)
 }

 function brain(g){
  const y=95.09,soff=10.25,top=25.35,{block:B,bar:R}=site(g)
  const [north,south,east,west]=edgesOf(51.3,79.95,386.7,451.2)
  // Only the upper three floors span the full site. No hidden shell or
  // collision volume closes the two-storey portico facing the driveway.
  mass(g,51.3,79.95,386.7,451.2,y+soff,y+top,'#455965','metal')
  mass(g,51.3,75.45,451.15,459.4,y-1.4,y+top-.55,'#d8dedd','concrete')
  mass(g,51.23,80.08,386.6,451.36,y+soff-.29,y+soff+.04,'#d0d4d1','metal')
  mass(g,50.5,81.24,385.46,452.16,y+top,y+top+.29,frost,'metal')
  mass(g,50.4,76.42,450.7,460.3,y+top-.54,y+top-.3,frost,'metal')
  mass(g,52,79.6,387.05,450.76,y+top+.27,y+top+.45,'#798589','metal')
  mass(g,54,65,417,439,y+top+.36,y+top+1.79,'#acb7bc','metal')
  for(let z=419;z<437;z+=3.55)B(59.5,y+top+1.95,z,9,.38,1.55,grey)
  for(const e of [east,west]){
   const {b:b,q}=frame(g,e,y),L=e.L
   curtain(g,e,y,.02,L-.02,soff,top,1.55,6,.074,0)
   for(let j=0;j<3;j++){
    const a=soff+5.03*j
    b(L/2,a+.06,.203,L+.03,.21,.44,blueRail)
    if(e===east){
     for(let x of [6.1,25.99,43.02,56.84])q(x,x+1.48,a+.17,a+4.96,.102,j===1?'#607b91':'#587491','metal')
    }
   }
   b(L/2,top-.05,.23,L+.12,.15,.5,grey)
  }
  // Deep blue meeting bays, two tall and one single-storey.
  const street=frame(g,east,y)
  for(const [x,bot,h,w,depth] of [[10.77,11.12,8.74,4.65,1.37],[33.16,11.55,10.7,5.43,1.79],[50.72,20.47,4.34,4.77,1.57]]){
   const t=bot+h
   street.b(x,bot+h*.5,depth/2+.078,w,h,depth+.16,'#172939')
   curtain(g,east,y,x-w/2+.06,x+w/2-.06,bot+.17,t-.15,1.61,Math.round(h/2.31),depth+.19,2,'#182838')
   for(const side of [-1,1]){
    const z=451.2-x-side*w/2
    const e=side>0?line([80.11+depth,z-.025],[79.97,z-.025]):line([79.97,z+.025],[80.11+depth,z+.025])
    curtain(g,e,y,.07,e.L-.08,bot+.16,t-.13,1.97,Math.round(h/2.31),.025,2)
   }
   street.b(x,bot+.05,depth/2+.123,w+.18,.16,depth+.35,'#14232b')
  }
  // The short end mixes a glazed return and an opaque laboratory wing.
  curtain(g,north,y,.04,10.91,soff,top,1.56,6,.12,0)
  const N=frame(g,north,y)
  for(let k=0;k<3;k++){
   N.b(5.44,soff+k*5.04+.04,.23,11.15,.17,.52,blueRail)
   const a=soff+k*5.02
   for(let j=0;j<5;j++){
    const x=11.05+3.51*j
    N.b(x+1.75,a+2.51,.31,3.49,4.996,.64,(j+k*2)%6===2?'#889aa7':j===2&&k===0?'#647989':'#dce3e3')
    let u=x+1.25+(j%2?.43:.06)
    N.b(u,a+2.64,.663,1.06,2.51,.09,'#aebbc3')
    N.q(u-.427,u+.427,a+1.47,a+3.73,.725,'#273945','darkglass')
    N.b(u,a+3.22,.76,.89,.051,.06,zinc)
   }
  }
  N.b(17.84,17.75,.744,1.12,14.96,.13,zinc);curtain(g,north,y,17.42,18.23,soff+.17,top-.1,1.1,6,.84,3,alu)
  const rear=edgesOf(51.3,75.45,451.2,459.4)
  for(const e of [rear[1],rear[2],rear[3]])curtain(g,e,y,.36,e.L-.36,.41,top-1,1.75,10,.093,1,alu)
  curtain(g,south,y,24.25,28.6,soff+.12,top-.1,1.58,6,.06,0)
  // The lower lobby is set back on both sides. Its north curtain wall
  // bridges back to Koerner and carries the pale branching frit pattern.
  mass(g,17.8,51.3,404.9,447.2,y-1.15,y+16.02,'#829ba1','metal')
  mass(g,17.61,51.4,404.68,447.32,y+16.02,y+16.27,alu,'metal')
  mass(g,51.28,75.45,405.85,451.18,y-1.17,y+soff,'#b2bfbe','concrete')
  mass(g,75.4,78.25,425.6,451.15,y-1,y+soff,'#c6ceca','concrete')
  const lobby=edgesOf(17.8,51.3,404.9,447.2)
  for(const e of [lobby[0],lobby[1],lobby[3]])curtain(g,e,y,.06,e.L-.06,.05,15.97,1.86,5,.11,1,'#3c545d')
  const A=frame(g,lobby[0],y)
  for(let i=0;i<3;i++)A.b(16.7,15.29+i*.43,.21,33.5,.047,.192,blueRail)
  for(let j=0;j<4;j++){
   let a
   for(let k=0;k<=79;k++){
    const x=.32+.414*k,h=9.48+1.37*Math.sin(x*.51+j*.53)+2.4*Math.cos(x*.279+j*1.47)+.72*Math.sin(.879*x+j)
    const p=[x,h,.231]
    if(k)A.r(a,p,.034+(k%21===0?.021:0),'#b9d1d1')
    if(k%19===0)A.b(x,h,.232,.136,.144,.047,frost)
    a=p
   }
  }
  A.door(4.69,5.6,'DJAVAD MOWAFAGHIAN CENTRE FOR BRAIN HEALTH',.49,navy)
  const core=edgesOf(51.3,75.45,405.85,425.6)
  for(let e of [core[0],core[2]])curtain(g,e,y,.05,e.L-.04,.7,soff-.35,1.51,3,.095,3,'#acb9b9')
  const F=frame(g,core[2],y)
  F.b(9.84,3.87,.51,6.51,.19,1.37,zinc)
  F.s('CENTRE FOR BRAIN HEALTH',9.84,3.86,1.21,6.08,.35,navy)
  for(let x of [8.64,9.84,11.04]){
   F.b(x,2.25,.131,.071,2.93,.23,alu)
   F.b(x+.16,2.06,.34,.044,.67,.079,frost)
  }
  const L=frame(g,line([78.25,451.15],[78.25,425.6]),y)
  curtain(g,line([78.25,451.15],[78.25,425.6]),y,.1,16.47,.26,8.43,1.28,3,.11,3,grey)
  for(let x=.1;x<16.5;x+=.69)L.b(x,4.8,.388,.105,9.26,.73,alu)
  L.b(21.04,5.03,.16,9.06,10.09,.6,'#e0e1da','concrete')
  L.s('DJAVAD MOWAFAGHIAN',21.04,5.28,.481,6.4,.56,'#d9dcd6','#243746')
  L.s('CENTRE FOR BRAIN HEALTH',21.04,4.63,.481,7.67,.61,'#d9dcd6','#243746')
  // Column shafts, slab joints, lighting and accessible paved court.
  mass(g,51.3,79.95,386.7,425.6,y-1.06,95.88,'#bdc1bf','pavers')
  for(let i=1;i<=6;i++){
   let d=.4*i,t=95.88-.133*i
   mass(g,79.95+d-.401,79.95+d,386.7-d,425.6,y-.82,t,'#b5b9b7')
   mass(g,51.3,79.95+d-.4,386.7-d,387.1-d,y-.82,t,'#b5b9b7')
   B(79.95+d-.025,t+.004,405.9,.04,.011,39.34,alu)
  }
  for(let x=52;x<80;x+=2.88)B(x,y+soff-.318,396.23,.033,.054,19.25,zinc)
  for(let z=388;z<406;z+=3.01)B(65.64,y+soff-.319,z,28.32,.054,.032,zinc)
  for(const [x,z] of columns){
   shaft(g,x,z,95.83,y+soff-.26,.206,frost,0,0,14)
   shaft(g,x,z,95.86,96.06,.241,'#9eabad')
   shaft(g,x,z,y+soff-.57,y+soff-.27,.248,'#bac7cc')
  }
  for(let z=390;z<405;z+=6)for(let x=57;x<80;x+=8)B(x,y+soff-.353,z,.36,.065,.36,'#fff2cc','light')
  for(let z of [389.1,400,416.3,424.1]){
   R([79.27,96.85,z],[82.34,95.98,z],.062,char)
   for(let x of [79.3,80.8,82.3])B(x,porchFloor(x,z)+.46,z,.055,1.03,.055,char)
  }
  for(const x of [43.26,49.91,53,64.9,72.06])paving(g,x-2.24,x+2.13,380.6,384.25,'#c7c6bf','pavers',.122)
  paving(g,39,51.24,381.05,404.89,'#c5c7bf','pavers',.127)
  for(let i=0;i<3;i++)garden(g,lobby[0],15.3,20,1.42+i*.86)
  garden(g,lobby[0],14,15,14.6);garden(g,east,3,19,1.1)
  hoops(g,lobby[0],9.53,4,2.64)
  link15(g)
  wmMarker(g,83.11,424.88,1,'BRAIN HEALTH','NEUROSCIENCE')
 }
 // Purdy Pavilion
 function purdy15(g,b){
  const y=97.8,n=4,interval=4.18,first=3.35,cap=first+n*interval+1.33,sand='#b4afa0'
  const es=wmShell(g,b,y+cap,'#747166','concrete','#858b8a')
  for(const [i,e] of es.entries()){
   let L=e.L
   if(L<.42)continue
   let {b:B,q,s,door}=frame(g,e,y)
   const entry=i===31
   const count=Math.max(1,Math.round(L/1.91)),w=L/count
   // Continuous sealed base, even on the lowest side of the sloping court.
   q(0,L,-3.65,3.5,.029,'#767469','concrete')
   if(L>4.8){
    const m=Math.max(1,Math.round(L/5.73)),v=L/m
    for(let k=0;k<m;k++){
     const x=k*v,grade=g.ground(...e.at(x+.6,.26))-y
     if(grade<2.53){
      q(x+.24,x+v-.24,grade+.21,3.41,.063,'#253c40','darkglass')
      B(x+v*.5,(3.39+grade)/2,.093,.071,3.44-grade,.16,'#403f39')
     }
     B(x+.22,1,.34,.55,5.21,.78,'#948b76','concrete')
    }
   }
   for(let k=0;k<n;k++){
    const a=first+interval*k,lo=a+2.57,hi=a+interval-.1
    B(L*.5,a+1.25,.611,L+.51,2.61,1.29,sand,'concrete')
    B(L*.5,a+.015,.62,L+.53,.135,1.34,'#a49780','concrete')
    B(L*.5,a+2.56,.73,L+.53,.118,1.21,'#ded5bc','concrete')
    // Joint lines align with the precast sections, not the window centres.
    q(.006,L-.006,lo,hi,.061,'#232c31','matte')
    for(let j=0;j<count;j++){
     const t=j*w
     q(t+.045,t+w-.045,lo+.031,hi-.056,.106,['#272d2e','#273134','#41423e','#303632','#222b30'][(j+3*k)%5],'darkglass')
     if(j>0&&j%3===0)q(t-.021,t+.021,a+.12,a+2.48,1.27,'#888477','metal')
     if(j%5===0&&w>1)q(t+.04,t+w-.04,hi-.41,hi-.066,.131,'#65645a','matte')
    }
    B(L/2,hi,.276,L+.07,.117,.532,'#48473e')
    for(let j of [0,L])B(j,a+1.25,.56,Math.min(1.46,L+.04),2.61,1.387,sand,'concrete')
   }
   B(L/2,cap-.644,.59,L+.7,1.44,1.435,sand,'concrete')
   B(L/2,cap+.058,.54,L+.81,.133,1.54,'#e2dacc')
   if(entry){
    const x=L/2,grade=level(g,...uv(e.at(x,1)))-y
    const title='PURDY PAVILION'
    B(x,grade+1.62,1.16,10,3.48,2.44,'#343d3a')
    door(x,8.32,title,2.56,navy)
    for(let j of [-1,1])B(x+j*4.16,grade+1.58,4.16,.19,3.33,.19,alu)
    B(x,5.12,1.41,1.76,1.69,.35,navy);B(x-.28,5.12,1.61,.157,.952,.034,chalk);B(x+.28,5.12,1.61,.157,.952,.034,chalk);B(x,5.12,1.61,.617,.154,.034,chalk)
    for(let j of [-1,1])if(L>24)garden(g,e,x+(j<0?-11.2:6.77),7,1.97)
   }
  }
 }
 // JB Macdonald. Two repetitive ranks of narrow, recessed lights above
 // a largely blind plinth, with a change in datum at the south end.
 const dentalFoot=[[72.7,254.2],[47.9,254.2],[47.6,307.2],[36,307.2],[35.9,325.5],[47.8,325.5],[47.7,331.5],[71.9,331.6],[71.9,332.3],[78.5,332.2],[78.5,306.9],[72.7,306.8]]
 function dentistry(g,b){
  const y=94.29,top=13.45,c='#817560',lip='#645d50',rib='#a3957b'
  const old=[...b];old[3]=[dentalFoot.map(p=>xy(...p))]
  const es=wmShell(g,old,y+top,c,'concrete','#666358')
  for(const [i,e] of es.entries()){
   const {b:B,q,door,s}=frame(g,e,y),L=e.L,mid=L/2
   if(L<.75)continue
   B(mid,1.04,.031,L,4.51,.17,'#94866f','concrete')
   B(mid,2.96,.232,L+.08,.36,.52,lip,'metal')
   B(mid,3.32,.324,L+.14,.37,.78,c,'concrete')
   B(mid,8.06,.28,L+.14,.33,.71,lip,'concrete')
   B(mid,8.39,.359,L+.16,.26,.81,'#a09177','concrete')
   B(mid,top-.43,.18,L+.14,.94,.61,'#817562','concrete')
   B(mid,top+.07,.34,L+.22,.14,.87,lip)
   if(L<1.45)continue
   let groups=Math.max(1,Math.round(L/6.32)),modules=Math.max(1,Math.round(L/groups/1.21))
   let size=L/groups
   for(let k=0;k<groups;k++){
    const left=k*size+.21,W=(size-.42)/modules
    for(let row=0;row<2;row++){
     const lo=row?8.69:3.67,hi=row?12.82:7.87
     q(left-.14,left+size-.28,lo,hi,.102,'#403c36','matte')
     for(let j=0;j<modules;j++){
      const x=left+j*W
      const shade=['#2b2c2b','#303331','#3b3c39','#2c3334','#25292a'][(j+row*3+k)%5]
      q(x+.09,x+W-.09,lo+.49,hi-.16,.138,shade,'darkglass')
      q(x+.09,x+W-.09,lo+.03,lo+.65,.147,(j+k)%4===0?'#766a58':'#675d50','concrete')
      B(x+W/2,hi-.93,.176,W,.066,.108,'#625e54')
      B(x+W/2,lo+.67,.211,W,.069,.27,lip)
      if((j+k+row*2)%5===2)q(x+.12,x+W-.12,hi-1.41,hi-.97,.159,'#756e60')
      B(x,(lo+hi)/2,.368,.164,hi-lo+.16,.54,(j+3*k)%7===0?'#8b7e66':rib,'concrete')
     }
     B(left+size-.42,(lo+hi)/2,.368,.162,hi-lo+.15,.541,rib,'concrete')
     B(left-.214,(lo+hi)/2,.27,.282,hi-lo+.35,.59,'#796d59','concrete')
     B(left+size*.5-.21,lo,.325,size-.3,.14,.727,'#6a604e','concrete')
    }
    if(k%2===0)B(k*size+.053,1.54,.298,.15,4.88,.22,'#675d51')
    if((k%3===0||i===9)&&i!==11){
     q(left+size*.36,left+size*.59,.67,2.33,.137,'#443e34','matte')
     q(left+size*.36+.06,left+size*.59-.06,.74,2.26,.173,'#282e30','darkglass')
    }
   }
   if(i===9||i===11){
    for(let start of (i===9?[11.1]:[1,16.81,35.7])){
     const w=i===9?11.81:12.04
     B(start+w/2,.292,2.04,w,1.75,2.44,'#877963','concrete')
     B(start+w/2,1.18,2.04,w+.14,.116,2.58,'#aa9980','concrete')
     for(let u=.57;u<w;u+=.66){
      const [a,t]=uv(e.at(start+u,2.28))
      shrub(g,a,t,.852,1.05+.093*Math.sin(u),Math.floor(u*6),y+1.23)
     }
    }
    if(i===9){
     for(let j=0;j<3;j++) {
      const x=2.68+2.03*j
      B(x,1.41,.16,1.33,2.56,.19,'#5a5346')
      q(x-.5,x+.5,.51,2.49,.28,'#282f30','darkglass')
     }
     s('J.B. MACDONALD BUILDING',6.09,2.945,.517,6.67,.337,'#474842')
     hoops(g,e,3.19,5,3.49)
    }else{
     for(let j of [13.9,32.3,48.6])B(j,1.087,.21,1.11,3.07,.15,'#736b59','metal')
     for(let k=0;k<3;k++)orchard(g,82.36,269+k*13.63,k+41)
    }
   }
   if(i===6&&L>22){
    door(5.5,5.18,'J.B. MACDONALD   /   DENTISTRY',.53,navy)
    B(6.17,3.44,4.45,6.69,.27,8.65,navy)
    for(let j of [3.29,8.97])B(j,1.32,7.96,.14,4.26,.14,grey)
   }
  }
  // The link is raised, with its own soffit and columns. The covered walk
  // continues west to the courtyard instead of ending at a solid wall.
  const u=93.61,bridge=edgesOf(48.35,72.61,245.84,254.21)
  mass(g,48.35,72.61,245.84,254.21,u+3.84,u+11.52,'#78807d','metal')
  mass(g,48.16,72.89,245.84,254.24,u+3.74,u+4.09,'#595d59','metal')
  for(let e of bridge.slice(2)){
   const {b:B}=frame(g,e,u)
   curtain(g,e,u,.07,e.L-.07,4.11,11.5,1.42,2,.091,3,zinc)
   B(e.L/2,7.31,.157,e.L,.41,.21,'#737c80')
   B(e.L/2,11.56,.14,e.L+.23,.2,.31,alu)
  }
  for(let x of [49.11,58.37,70.62])for(let z of [246.36,253.76]){
   mass(g,x-.23,x+.23,z-.25,z+.25,u-1.16,u+3.77,'#8d918a')
   site(g).block(x,u+3.65,z===246.36?247.3:252.66,.91,.079,.152,'#ffebb9','light')
  }
  paving(g,43.32,77.51,246.17,253.98,'#aca99f','pavers',.124)
  // Nobel Biocare Oral Health Centre, paler than the older wing.
  const clinic=edgesOf(69.15,74.26,235.39,245.87)
  mass(g,69.15,74.26,235.39,245.87,u-1.14,u+20.49,'#a8afb1','metal')
  for(let e of [clinic[1],clinic[2]]){
   const {b:B,door}=frame(g,e,u)
   curtain(g,e,u,.041,e.L-.04,.12,20.34,1.28,5,.091,1,alu)
   const w=e.L/Math.ceil(e.L/2.8)
   for(let j=0;j<=Math.round(e.L/w);j++)
    B(j*w,10.62,.328,.146,19.37,.612,'#c6cfd0')
   B(e.L/2,20.54,.229,e.L+.27,.25,.587,zinc)
   if(e===clinic[2]){
    for(let x of [0,e.L])B(x,10,.21,.96,21.11,1.71,'#aaa9a3','stone')
    door(3.84,5.69,'NOBEL BIOCARE ORAL HEALTH CENTRE',.93,navy)
    B(7.8,18.1,.971,3.25,4.34,1.91,'#77878d')
    curtain(g,e,u,6.21,9.37,16.27,20.19,1.1,2,1.96,3,grey)
   }
  }
  wmMarker(g,77.1,245.61,1,'DENTISTRY','ORAL HEALTH CENTRE')
  wmMarker(g,80.44,332.9,1,'J.B. MACDONALD','FACULTY OF DENTISTRY')
  parking(g)
 }
 function care(g,b,id){
  if(id===10103)return brain(g)
  if(id===10318)return koerner15(g,b)
  if(id===10334)return detwiller15(g,b)
  if(id===10366)return dentistry(g,b)
  return purdy15(g,b)
 }

 function car(g,u,v,k,van=false,side=false,med=false){
  const e=line([u,v],[u+(side?0:1),v+(side?1:0)]),{b:B,r:bar,P}=frame(g,e,level(g,u,v)+.121)
  const paint=van?chalk:['#8796a3','#304f6c','#d9d3c2','#973432','#364449','#b5bfbd','#eae7dc'][k%7]
  const ink='#1c232b',tint='#395062',wagon=k%3===0
  const h=van?2.32:wagon?1.57:1.41,w=van?1.02:.92,L=van?2.66:2.21
  const panel=(points,c,m='metal')=>g.quad(points.map(q=>P(...q)),c,m)
  // Loft the paint and glass separately. Each station stores length, half-width and shoulder height.
  const stations=[[-L,w-.118,.76],[-L+.23,w-.02,.91],[-1.38,w,.952],[.68,w,.893],[L-.41,w-.029,.816],[L,w-.131,.69]]
  const ring=([z,x,y])=>[[-x+.04,.24,z],[-x,.54,z],[-x+.02,y-.084,z],[-x+.13,y,z],[x-.13,y,z],[x-.02,y-.084,z],[x,.54,z],[x-.04,.24,z]]
  stations.slice(1).forEach((st,i)=>{
   const a=ring(stations[i]),b=ring(st)
   for(let j=0;j<7;j++)panel([a[j],b[j],b[j+1],a[j+1]],paint)
  })
  const back=van?-2.55:wagon?-1.61:-.95,front=van?1.49:.475,foot=van?2.28:1.34,rear=van?-2.58:-1.91
  const X=w-.212
  if(!van){
   for(const sign of [-1,1]){
    bar([sign*.67,.927,1.222],[sign*.274,.95,1.171],.023,ink)
    bar([sign*.601,.858,1.314],[sign*.466,.946,1.194],.018,ink)
    bar([sign*.76,.91,1.23],[sign*.64,.824,L-.39],.018,alu)
    if(wagon)bar([sign*.651,h+.06,front-.095],[sign*.651,h+.06,back+.064],.057,ink)
    for(const z of [-L*.63,L*.63])for(let i=0;i<9;i++){
     const r=t=>[sign*(w+.018),.323+.349*Math.sin(t),z+.349*Math.cos(t)]
     bar(r(Math.PI*i/9),r(Math.PI*(i+1)/9),.032,ink)
    }
   }
   B(0,.301,L+.07,1.32,.064,.073,ink)
   B(0,.867,-L+.13,1.56,.057,.16,paint)
  }
  B(0,h,(front+back)/2,X*2+.038,.068,front-back+.043,paint)
  for(const a of [-1,1]){
   const z=a*L
   B(0,.467,z,w*1.68,.48,.059,paint)
   if(a<0)B(0,.71,z,w*1.67,.157,.073,paint)
   B(0,.283,z,w*1.76,.127,.094,ink)
   B(0,.524,z+a*.045,.79,.253,.063,ink)
   if(a>0)for(let n=0;n<4;n++)B(0,.44+n*.055,z+.081,.747,.016,.021,grey)
   B(0,.416,z+a*.109,.348,.135,.018,chalk)
   B(0,.593,z+a*.094,.081,.044,.017,alu)
   for(const d of [-1,1]){
    B(d*.739,.483,z+a*.072,.052,.054,.027,'#e09531')
   }
   const l=a>0?front:back,t=a>0?foot:rear
   // The centre of each screen bows outwards from the two A-pillars.
   const screen=(k,j)=>{
    const u=k/4-1,v=j/3,curve=1-u*u
    return [u*(X*(1-v)+(w-.061)*v),h*(1-v)+.854*v+.023*curve,
     l*(1-v)+t*v+a*.127*curve*(.48+v*.52)]
   }
   for(let k=0;k<8;k++){
    for(let n=0;n<3;n++)panel([screen(k,n),screen(k+1,n),screen(k+1,n+1),screen(k,n+1)],n?'#364853':'#577282','darkglass')
    for(const n of [0,3])bar(screen(k,n),screen(k+1,n),.035,ink)
   }
   for(const sign of [-1,1]){
    B(sign*.565,.628,z+a*.082,.391,.137,.029,ink)
    B(sign*.565,.671,z+a*.109,.379,.027,.024,a>0?'#ecf5ff':'#ff3439')
    for(let j=-1;j<=1;j++)B(sign*(.569+j*.106),.606,z+a*.108,.088,.059,.032,a>0?'#c5d0d8':'#a6191e')
    B(sign*.596,.379,z+a*.063,.31,.081,.057,ink)
    B(sign*.596,.39,z+a*.098,.208,.018,.027,alu)
    if(a===1)bar([sign*.71,.686,z+.08],[sign*.866,.715,z-.309],.033,alu)
   }
   B(0,.457,z+a*.105,.341,.019,.028,navy)
   for(let i=-2;i<=2;i++)B(i*.047,.401,z+a*.125,.021,.048,.009,navy)
   const A=[a*(w-.061),.878,rear],C=[a*(w-.061),.86,foot],D=[a*X,h,front],E=[a*X,h,back]
   const q=[A,E,D,C]
   panel(a>0?q:q.reverse(),van?paint:tint,van?'metal':'darkglass')
   for(const [i,j] of [[A,E],[C,D],[D,E],[A,C]])bar(i,j,.062,paint)
   bar([a*(w-.054),.88,-.24],[a*X,h,-.24],.095,ink)
   bar([a*(w-.062),.871,-.238],[a*(w+.006),.359,-.251],.017,ink)
   bar([a*(w-.061),.89,.79],[a*(w-.008),.315,.839],.013,ink)
   bar([a*(w-.055),.877,rear+.14],[a*(w-.061),.865,foot-.01],.027,alu)
   B(a*w,.954,front,.245,.11,.16,paint)
   B(a*w,.959,front-.086,.197,.084,.026,alu)
   B(a*(w-.02),.279,0,.081,.122,2.12,ink)
   for(const d of [-.86,-.057])B(a*(w-.004),.729,d,.057,.042,.201,alu)
   if(van)B(a*(w-.075),1.45,1.11,.06,1.08,1.18,tint,'darkglass')
   if(med){B(a*(w+.01),.82,0,.048,.19,L*2,'#12649b');B(a*.64,h+.11,1.35,.42,.18,.29,a>0?'#416aa5':'#be392d')}
   for(const d of [-L*.63,L*.63]){
    const pt=(angle,r,x)=>[a*(w+x),.324+r*Math.cos(angle),d+r*Math.sin(angle)]
    for(let j=0;j<16;j++){
     const u=j*Math.PI/8,v=u+Math.PI/8
     const rim=(r,R,t,T,c)=>{
      const q=[pt(u,r,t),pt(u,R,T),pt(v,R,T),pt(v,r,t)]
      panel(a>0?q:q.reverse(),c,'matte')
     }
     rim(.32,.329,-.213,.021,ink)
     rim(.329,.201,.021,.037,'#14181c')
     rim(.201,.024,.037,.042,j%2?'#637079':'#c3cbce')
    }
    B(a*(w+.043),.324,d,.026,.087,.087,ink)
   }
  }
 }
 function lot(g,hosp){
  const u=hosp?-.1:-541.8,v=hosp?343.6:652.32,N=hosp?27:25,M=hosp?2:3
  for(let j=0;j<M;j++){
   const z=v+16.2*j
   for(let k=0;k<=N;k++){
    const x=u+k*2.79
    paving(g,x,x+.092,z-2.75,z+2.75,hosp&&j===0&&k>21?'#519aca':'#efebe1','matte',.147)
    if(k<N&&(j*31+k*7+3)%11<6&&!(hosp&&j===0&&k>21))car(g,x+1.4,z,k+3*j)
   }
   for(let k=0;k<3;k++){
    const x=u+4.1+30.4*k,{b:B}=frame(g,line([x,z+3.6],[x+1,z+3.6]),level(g,x,z+3.6))
    B(0,3.7,0,.125,7.58,.125,char);B(0,7.47,0,1.83,.2,.46,char);B(0,7.35,0,1.58,.069,.35,'#eee6c6','light')
   }
  }
  if(hosp){
   wmMarker(g,81.3,353,1,'UBC HOSPITAL','VISITOR PARKING')
   for(let j=0;j<14;j++)site(g).block(80.83,level(g,80.83,340+j*2.4)+.43,340+j*2.4,.136,1.08,.136,grey)
  }else{
   const e=line([-536,640],[-537,640]),{b:B,s}=frame(g,e,level(g,-536,640))
   B(0,1.7,0,.13,3.64,.17,grey);B(0,2.98,0,2.46,1.5,.24,navy)
   s('P    B4',0,3.17,.131,1.86,.72,navy);s('UBC PARKING',0,2.61,.133,2,.31,navy)
   for(let j=0;j<8;j++)orchard(g,-533+j*8.1,641.51,200+j)
  }
 }
 // The lot is to the north of Hospital Driveway. A dropped curb for the
 // driveway and a pair of pedestrian gaps are kept clear of the railings.
 const barriers=[
  [[28.2,338.99],[43.18,338.99]],
  [[45.37,338.99],[77.74,338.99],[78.56,339.54],[79.61,346.1],[80.88,353.62],[80.64,354.78],[77.37,360.54],[75.81,363.5],[75.47,364.83],[75.45,367.28],[75.82,368.91],[76.67,369.76],[78.23,370.08]],
  [[67.54,369.98],[67.31,367.89],[66.01,366.52],[64.31,365.32],[60.33,365.39],[59.84,365.93],[59.64,368.89],[58.96,369.75],[40.13,369.75],[36.16,367.72]],
  [[34.12,366.65],[28.69,363.73],[25.02,363.19],[23.66,360.28]]]
 const rows14=[[29.21,342.19,13],[26.41,353.81,14],[27.82,359.12,4],[40.45,366.51,6],[58.62,359.12,3]]
 const cars14=[]
 for(const [j,[x,z,n]] of rows14.entries())for(let i=0;i<n;i++){
  if((j*11+i*9+6)%13<4)continue
  cars14.push([x+(i+.5)*2.8,z,i+17*j,(i+j)%5===0?Math.PI:0])
 }
 cars14.push([75.91,341.13,5,-Math.PI/2],[76.44,344.02,32,Math.PI/2],[76.78,348.33,0,-Math.PI/2],[74.21,357.35,13,Math.PI/2])
 function parkingObstacles(a,box){
  for(let [x,z,k,angle] of cars14)Math.abs(Math.sin(angle))>.8?box(x,z,4.55,1.89):box(x,z,1.89,4.55)
  for(const pts of barriers)for(let i=1;i<pts.length;i++){
   const e=line(pts[i-1],pts[i])
   a.push([e.at(0,-.121),e.at(0,.121),e.at(e.L,.121),e.at(e.L,-.121)])
  }
 }
 function railing(g,e){
  const n=Math.ceil(e.L/2.23),width=e.L/n
  const p=(x,h,d=0)=>{const [u,v]=e.at(x,d);return [u,g.ground(u,v)+h,v]}
  for(let i=0;i<n;i++){
   const x=i*width,m=Math.ceil(width/.174)
   g.beam(p(x,.139),p(x+width,.139),.236,.177,'#a8a598','concrete')
   for(const h of [.294,1.194])g.beam(p(x,h),p(x+width,h),.056,.057,'#374042','metal')
   for(let j=0;j<m;j++){
    const a=x+width*j/m,r=j?.028:.072
    g.beam(p(a,j?.293:.17),p(a,j?1.18:1.242),r,r,'#3c4444','metal')
   }
  }
  g.beam(p(e.L,.17),p(e.L,1.242),.076,.076,'#374044','metal')
 }
 function auto14(g,x,z,k,angle){
  const y=level(g,x,z)+.093,e=line([x,z],[x+Math.cos(angle),z+Math.sin(angle)])
  const {b:B,P,r:R}=frame(g,e,y)
  const color=['#38444c','#b6b9b5','#dedfd8','#923226','#3c4146','#203140','#596671','#4a5559','#d2d4cd','#385263','#c1c5bd','#ede8db','#292d2e','#803131','#8c908e','#55717a'][k%16]
  const SUV=k%3===0,h=SUV?1.69:1.44,width= SUV?.947:.906,back=SUV?-1.86:-1.38,l= SUV?2.379:2.247
  const pane='#263641',trim='#202627'
  // Profiled bonnet and windshield, separate side lights, pillars, wheels.
  B(0,.489,0,width*2,.448,l*2,color)
  B(0,.253,0,width*2-.02,.102,2*l-.13,trim)
  function zone(t,a,b,wide=width){return [P(-wide,t,a),P(wide,t,a),P(wide,t,b),P(-wide,t,b)]}
  const rings=[zone(.688,-l,l),zone(.888,-l+.106,l-.166,width-.042),zone(.962,-l+.184,1.23,width-.072),zone(h,back,.534,width-.2)]
  for(let j=1;j<4;j++)for(let m=0;m<4;m++){
   const a=rings[j-1],b=rings[j],v=(m+1)%4
   g.quad([a[m],a[v],b[v],b[m]],j===3?pane:color,'metal')
  }
  g.quad(rings[3],color,'metal')
  B(0,h+.029,(back+.53)*.5,width*2-.386,.065,.576-back,color)
  for(let side of [-1,1]){
   const t=(width-.068)*side,u=(width-.193)*side
   for(let [a,b] of [[-l+.18,back],[-.49,-.47],[1.22,.522]])R([t,.942,a],[u,h+.025,b],.071,color)
   B(t,.93,-.46,.045,.066,3.21,color)
   B((width+.072)*side,1.005,.897,.216,.106,.173,color)
   B(0,.51,side*(l+.017),.37,.157,.052,'#edece0')
   B(side*.666,.722,l-.018,.339,.137,.088,'#efebd0')
   B(side*.66,.723,-l+.004,.394,.172,.089,'#a32d25')
   for(let dz of [-1.416,1.401]){
    function ring(t,r,a){return P((width+t)*side,.315+Math.sin(a)*r,dz+Math.cos(a)*r)}
    for(let j=0;j<10;j++){
     const a=j*Math.PI/5,b=a+Math.PI*.2
     g.quad([ring(.037,.323,a),ring(.037,.323,b),ring(-.165,.323,b),ring(-.165,.323,a)],'#222526','matte')
     g.quad([ring(.037,.323,a),ring(.037,.323,b),ring(.047,.181,b),ring(.047,.181,a)],'#1e2224','matte')
     g.tri([ring(.047,.181,a),ring(.047,.181,b),ring(.055,0,b)],j%2?'#989e9e':'#646e72','metal')
    }
   }
  }
  B(0,.708,l-.032,.713,.164,.097,trim)
  B(0,.71,-l-.013,.666,.049,.043,zinc)
 }
 function parking(g){
  const white='#f2edde',yellow='#e6b546',rail='#444b4e'
  function mark(x,z,X,Z,c=white,w=.085,offset=.165){
   let a=(x,z)=>xyz(x,level(g,x,z)+offset,z)
   g.beam(a(x,z),a(X,Z),w,.012,c,'matte')
  }
  for(let j=0;j<rows14.length;j++){
   const [x,z,n]=rows14[j]
   for(let i=0;i<=n;i++)paving(g,x+2.8*i-.05,x+2.8*i+.05,z-2.645,z+2.645,white,'matte',.157)
   const v=z+([0,2,3,4].includes(j)?-2.57:2.57)
   paving(g,x,x+n*2.8,v-.044,v+.044,white,'matte',.161)
  }
  // Blue markings and adjacent striped access aisles at the sidewalk edge.
  for(let [x,z] of [[75.8,341.13],[76.3,344.02],[76.68,348.33],[77.09,351.38],[77.07,354.42],[74.37,357.39]]){
   for(let a of [-1,1])paving(g,x-2.66,x+2.66,z+a*1.44-.052,z+a*1.44+.052,white,'matte',.154)
   if(z>345&&z<356){
    let c=x-1.24
    paving(g,c-1.08,c+1.08,z-1.08,z+1.08,'#286eae','matte',.172)
    for(let k=0;k<13;k++){
     const p=t=>[c-.228+.441*Math.cos(t),z-.105+.441*Math.sin(t)]
     mark(...p(.34+k*.397),...p(.34+(k+1)*.397),white,.106,.198)
    }
    for(const [a,b,d,f] of [[.47,-.18,-.12,-.139],[-.09,-.139,-.09,.453],[-.09,.43,-.558,.65],[-.558,.65,-.49,.845],[.221,-.17,.221,.293],[.62,-.19,.72,-.19]])mark(c+a,z+b,c+d,z+f,white,a>.55?.24:.114,.207)
   }
  }
  for(let k=0;k<9;k++)mark(73.91+k*.533,345.57,74.56+k*.533,346.8,yellow,.105)
  for(let v of cars14)auto14(g,...v)
  for(let path of barriers)for(let j=1;j<path.length;j++)railing(g,line(path[j-1],path[j]))
  for(let [x,z] of [[29.39,338.53],[54.33,339.08],[40.15,356.41],[60.26,356.48],[61.34,368.93],[80.85,353.44]]){
   const y=level(g,x,z),{block:B}=site(g)
   shaft(g,x,z,y-.21,y+6.45,.076,rail)
   shaft(g,x,z,y,y+.68,.18,'#73736a')
   B(x,y+6.48,z,1.23,.162,.54,rail)
   B(x,y+6.37,z,1.02,.055,.43,'#f0ebd6','light')
  }
  for(let z of [348.34,351.38,354.39]){
   const x=79.63,y=level(g,x,z),{b:B,s}=frame(g,line([x,z],[x,z+1]),y)
   B(0,.92,0,.059,1.88,.081,zinc)
   B(0,1.73,0,.42,.51,.072,navy)
   s('P',0,1.73,.051,.341,.427,navy)
  }
  for(let x of [68.7,73.49]){
   const y=level(g,x,369.43)
   shaft(g,x,369.43,y+.034,y+.949,.099,'#e0a34a')
   site(g).block(x,y+.96,369.43,.203,.065,.2,chalk)
  }
  wmMarker(g,82.51,359.76,1,'UBC HOSPITAL','VISITOR PARKING')
 }

 // The street edge is separate from the building footprints.
 function street14(g){
  const {block:B,bar:R}=site(g)
  const white='#f7f3dd',asphalt='#a74c46'
  const centre=z=>z<375.2?96.5-.0081*(z-375.2):96.5+.0074*(z-375.2)
  function roadMark(x,z,X,Z,w,c,d=.151){
   const a=[x,level(g,x,z)+d,z],b=[X,level(g,X,Z)+d,Z]
   g.beam(xyz(...a),xyz(...b),w,.013,c,'matte')
  }
  function lane(a,b,d1,d2,c,dy=.11){
   const p=(z,d)=>xyz(centre(z)+d,level(g,centre(z)+d,z)+dy,z)
   for(let z=a;z<b;z+=.8){
    const h=Math.min(z+.8,b)
    g.quad([p(z,d1),p(h,d1),p(h,d2),p(z,d2)],c,'matte')
   }
  }
  for(let [a,b] of [[239.1,258.1],[302.42,324.2],[380.96,397.15],[472.4,489.9],[571.7,586.9],[643,658]]){
   lane(a,b,-3.53,-.26,asphalt)
   let z=(a+b)*.5,x=centre(z)-1.86
   for(const sign of [-1,1])for(const dir of [-1,1])roadMark(x,z+dir*2.06,x+sign*.71,z,.143,white,.146)
  }
  for(let [a,b] of [[236.22,257.67],[368.33,381.92],[430.18,458.87],[489.83,510.65],[534.46,540.61],[621.5,633.75]]){
   let offset=a>425&&a<542?-6.9:-4.711
   lane(a,b,offset-.91,offset+.88,'#61965c',.121)
   for(let z=a;z<b-1.02;z+=2.1){
    for(const sg of [-1,1])roadMark(centre(z)+offset+sg*.84,z,centre(z+1)+offset+sg*.84,z+1,.116,white,.149)
   }
   const x=centre(a+3.3)+offset,z=a+3.3
   for(let i of [-1,1])roadMark(x,z+1.48,x+i*.43,z+.79,.124,white,.159)
   roadMark(x,z-.35,x,z+1.45,.098,white)
  }
  for(let [a,t] of [[245,363.89],[384.65,427.02],[432.2,531.2],[546.03,619.1]]){
   lane(a,t,-3.48,-3.382,white,.12)
  }
  // A curved, glazed shelter and a flat canopy farther down the corridor.
  for(const [x,z,arch] of [[83.77,454.64,true],[84.99,495.21,false]]){
   const y=level(g,x,z),e=line([x,z+2.64],[x,z-2.64]),{b:B,r:R,q:Q,s:S,P}=frame(g,e,y)
   paving(g,x-1.12,x+4.93,z-3.82,z+3.91,'#c3bfb1','pavers',.122)
   for(let a of [0,1.32,2.64,3.96,5.28])B(a,1.39,-.64,.072,2.83,.081,arch?char:alu)
   for(let a of [.46,2.5])B(2.64,a,-.64,5.37,.08,.083,char)
   Q(0,5.28,.45,2.57,-.608,'#8fabb2','skyglass')
   for(let a of [0,5.28]){
    B(a,1.39,.85,.096,2.84,.093,grey)
    g.quad([P(a,.4,-.585),P(a,.4,.85),P(a,2.48,.85),P(a,2.48,-.585)],'#adc6ca','skyglass')
   }
   const h=a=>2.58+(arch?.46*Math.sin(Math.PI*a/10):0)
   for(let j=0;j<10;j++){
    let u=-.85+.199*j,v=u+.199
    g.quad([P(-.153,h(j),u),P(5.41,h(j),u),P(5.41,h(j+1),v),P(-.153,h(j+1),v)],arch?'#637780':'#d4dad8',arch?'skyglass':'metal')
    for(const a of [-.147,1.34,2.64,3.95,5.41])R([a,h(j),u],[a,h(j+1),v],.072,arch?char:alu)
   }
   B(2.64,2.584,1.14,5.68,.118,.084,char)
   B(1.96,2.463,-.21,2.46,.062,.081,'#f5e7ca','light')
   for(let a of [.42,2.8])B(a,.34,-.13,.11,.59,.46,char)
   for(let i=0;i<4;i++)B(1.62,.655,-.346+i*.129,2.95,.077,.108,'#916e4f','wood')
   B(1.62,.989,-.391,2.94,.24,.081,char)
   B(4.6,1.439,-.545,1.19,1.84,.108,navy);B(4.6,1.416,-.474,1.04,1.58,.045,'#becfc6')
   for(let i=0;i<7;i++)B(4.54,1.54+i*.064,-.441,.72,.02,.02,'#5d7977')
   const u=x+4.94,v=z-1.94,m=level(g,u,v),f=frame(g,line([u,v],[u,v-1]),m)
   f.b(0,1.81,0,.183,3.66,.154,alu)
   f.b(0,2.33,.056,.39,2.67,.246,'#158163')
   f.b(0,3.6,.072,.648,.664,.312,navy)
   f.s('T',0,3.61,.237,.548,.538,navy)
   f.b(0,1.99,.186,.316,.567,.032,frost)
   if(arch)garden(g,e,-.4,8,-1.66)
  }
  // Lane markings, mast arms, pedestrian heads and island at Agronomy.
  for(let x of [90.1,106.3]){
   const z=x<100?635.7:618.9,dir=x<100?1:-1,y=level(g,x,z)
   shaft(g,x,z,y-.12,y+6.66,.097,grey)
   shaft(g,x,z,y-.13,y+.71,.187,char)
   R([x,y+5.67,z],[x+dir*8.72,y+6.17,z],.115,grey)
   for(let l of [1.7,8.41]){
    const v=x+dir*l,h=y+5.43+l*.063
    B(v,h,z,.432,1.17,.278,'#efaf32')
    B(v,h,z+dir*.15,.342,1.094,.079,'#282d2b')
    for(let k=-1;k<=1;k++)B(v,h+k*.355,z+dir*.21,.21,.219,.055,k===1?'#e65435':'#343430',k===1?'light':'metal')
   }
   B(x,y+2.69,z+.13,.455,.576,.26,'#eaad39')
   B(x,y+2.69,z+.27,.376,.49,.038,char)
  }
  for(let z of [622.32,632.2])for(let x=90.68;x<103.4;x+=1.34)roadMark(x,z-1.22,x,z+1.22,.55,white,.146)
  for(let x of [88.85,91.67])roadMark(x,623.5,x,631.42,.151,white,.148)
  // Small parking apron on the south side of the ambulance building.
  paving(g,56.71,81.7,568.41,576.49,'#757878','matte',.114)
  for(let x=59;x<79;x+=2.74)paving(g,x,x+.1,568.64,573.59,white,'matte',.171)
  auto14(g,63.11,571.21,5,0);auto14(g,65.85,571.21,17,Math.PI)
  for(let z of [545.15,560,580.9,594.1,612.48])orchard(g,81.97,z,Math.floor(z))
 }

 function draw(g,b){
  const id=Number(b[6].slice(3))
  if([10332,10150,10362].includes(id))return utilities(g,b,id)
  if([10121,10122,10098,10079,10215].includes(id))return residence(g,b,id)
  if([10078,10363,10045,10346,10129].includes(id))return labs(g,b,id)
  if(id===10111)return life(g,b)
  return care(g,b,id)
 }
 function obstacles(b){
  const a=[],id=Number(b[6].slice(3))
  function box(x,z,w,d){a.push([xy(x-w/2,z-d/2),xy(x+w/2,z-d/2),xy(x+w/2,z+d/2),xy(x-w/2,z+d/2)])}
  medBlocks15(id,a,box);westBlocks15(id,a,box);extra16(id,a,box)
  if(id===10323&&b[3][0].length===12){
   for(const z of [-408.5,-398.5,-388.55])for(const u of [-350.46,-342.788])box(u,z,.41,.42)
   for(const u of [-345.38,-335.17])box(u,-381.18,.47,.47)
  }
  if(id===10103){
   box(34.55,426.05,33.5,42.3)
   box(63.375,432.625,24.15,53.55)
   box(76.85,438.375,2.8,25.55)

   for(const [x,z] of columns)box(x,z,.49,.49)
   for(const z of [389.1,400,416.3,424.1])box(80.82,z,3.11,.118)
  }
  if(id===10366){
   a.push(dentalFoot.map(p=>xy(...p)))
   box(71.705,240.63,5.11,10.48)
   for(let x of [49.11,58.37,70.62])for(let z of [246.36,253.76])box(x,z,.46,.5)
   for(let z of [299.78,283.97,265.08])box(74.74,z,2.44,12.04)
   box(80.54,315.1,2.44,11.81)
   parkingObstacles(a,box)
  }
  if(id===10078){
   const u=-541.8,v=652.32
   for(let j=0;j<3;j++)for(let k=0;k<25;k++)
    if((j*31+k*7+3)%11<6)box(u+k*2.79+1.4,v+j*16.2,1.82,4.36)
  }
  if(id===10186){
   box(74.12,565.91,5.4,2);box(63.11,571.21,1.9,4.55);box(65.85,571.21,1.9,4.55)
   for(const [x,z] of [[83.77,454.64],[84.99,495.21]]){
    box(x-.64,z,.127,5.34);box(x-.1,z+1.02,.56,3)
    for(const j of [1,-1])box(x+.11,z+2.64*j,1.51,.121)
    box(x+4.94,z-1.94,.243,.213)
   }
  }
  if(id===10150)for(let j=0;j<4;j++)box(-661.7,442+j*6.9,5.41,2.06)
  blocks17(id,a,box,b)
  if(id===10362)box(-627,469,20.97,26)
  return a
 }
 const sites=Object.fromEntries(Object.keys(names).map(n=>['VBL'+n,[draw,obstacles,true]]))
 sites.VBL10228=[timber16,obstacles,true]
 sites.VBL10335=[old17,obstacles,true]
 sites.VBL10323=[buch17,obstacles,false]
 sites.VBL10249=[koerner17,obstacles,true]
 sites.VBL10348=[sing17,obstacles,true]
 sites.VBL10405=[theatre17,obstacles,true]
 sites.VBL10371=[(g,b)=>{intHouse(g,b);international17(g)},obstacles,true]
 for(const n of [10146,10343,10344,10151,10152,10153,10283])sites['VBL'+n]=[timber16,obstacles,true]
 sites.VBL10411=[geo16,obstacles,true]
 sites.VBL10315=[belkin16,obstacles,true]
 sites.VBL10138=[admin16,obstacles,true]
 sites.VBL10304=[(g,b)=>{swingSpace(g,b);swingNorth15(g)},obstacles,true]
 sites.VBL10083=[continuing15,obstacles,true]
 sites.VBL10311=[spruce15,obstacles,false]
 sites.VBL10131=[kenny15,obstacles,false]
 sites.VBL10318[2]=sites.VBL10103[2]=sites.VBL10366[2]=false
 function deckAt(a,b,y){
  const [x,z]=uv([a,b])
  // Skip the stair profiles on the rest of the terrain (also sampled by traffic).
  if(x>=51.3&&x<82.35&&z>=384.3&&z<425.6)return Math.max(y,porchFloor(x,z))
  if(x< -700||x> -376||z< -461||z>183)return y
  return Math.max(y,westHeight(x,z,y),surface16(x,z,y),floor17(x,z,y))
 }
 // Existing surveyed shells remain responsible for the entire building.
 function frontage(g,b){
  const id=b[6]
  if(id==='VBL10186'){
   street14(g)
   car(g,74.12,565.91,1,true,true,true)
   wmMarker(g,79.23,554,1,'AMBULANCE','STATION')
  }else if(id==='VBL10162'){
   const es=wmEdges(b)
   garden(g,es[4],es[4].L*.54,Math.floor(es[4].L*.47),2.5)
   hoops(g,es[5],2,10,3.76)
  }else if(id==='VBL10110'){
   const e=wmEdges(b)[1]
   hoops(g,e,e.L-20,13,4.43)
   garden(g,e,4,27,2.23)
  }else if(id==='VBL10013'){
   const small=b[3][0].length===14,es=wmEdges(b)
   hoops(g,es[small?10:16],1,8,2.28)
   if(!small)garden(g,es[8],es[8].L*.64,11,1.68)
  }
 }
 return {sites,memorial,deckAt,frontage,obstacles,canStep,resetDeck:()=>{galleryTop16=false;top17=false}}
}
