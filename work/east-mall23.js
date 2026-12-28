// Campus survey frame, in metres. The set-backs, skylight, relief brickwork,
// steps and mullion spacing use the street photographs, not design drawings.
const iron='#29323a', graphite='#1e252d',steel='#404951',silver='#bcc5c5',mist='#a2abac',soot='#475058'
const cold='#3e5862',green='#326065',pale='#cecbbf',stone='#b0aca1',ink='#17202b',umber='#915634',gold='#c08d48',navy='#12315a'
const publicTop=94.98,terraceX=-235.67,publicStairs=[
 // centre, width, number of risers, tread depth, intermediate landing, first tread height
 [282.86,4.12,7,.365,1.21,94.037],[294.22,4.63,5,.402,0,94.275],[304.79,2.84,5,.364,0,94.296]
]
function steps([m,w,n,run,pause,first]){
 let x=terraceX
 return Array.from({length:n},(_,i)=>{
  const len=run+(i===3?pause:0),a=x-len,h=publicTop-i*(publicTop-first)/(n-1)
  const t=[a,x,m-w/2,m+w/2,h];x=a;return t
 })
}
const westStairs=publicStairs.flatMap(steps)
export function eastGrade(x,z,t){
 if(x>=-240.1&&x< -217.5&&z>=279.9&&z<=308.12){
  if(x>=terraceX)return Math.max(t,publicTop)
  for(const [a,b,m,n,h] of westStairs)if(x>=a&&x<=b&&z>=m&&z<=n)return h
 }
 return t
}
export function eastMallDetail({F,E,W,volume,xy,line,level,frame,wmShell,wmMarker,wmSeat,shrub,grasses,rack,bin,flutes,entrance,ribbon,hedge,joint,paving,shortPost}){
 // Replace the eastern perimeter of the combined lab survey for both the
 // low connecting shell and pedestrian collision. Keep the long labs intact.
 function labRing(b){
  const ring=b[3][0]
  return [xy(-261.70,342.34),xy(-261.70,331.4),xy(-272.54,331.4),xy(-272.54,346.74),
   xy(-281.34,346.74),...ring.slice(5,36),xy(-260.89,365.52),xy(-260.89,346.74),
   xy(-265.41,346.74),xy(-265.41,342.34)]
 }
 function labShell(g,b,y){
  const copy=b.slice(),r=labRing(b)
  r[0]=xy(-261.784,342.316);r[1]=xy(-261.784,331.479);r[2]=xy(-272.462,331.479)
  r[3]=xy(-272.462,346.829);r[4]=xy(-281.23,346.829)
  r[r.length-4]=xy(-260.998,365.423);r[r.length-3]=xy(-260.998,346.829)
  r[r.length-2]=xy(-265.53,346.829);r[r.length-1]=xy(-265.53,342.316)
  copy[3]=[r]
  wmShell(g,copy,y+4.992,'#765046','metal','#64453a')
 }
 function quake(g){
  const y=95.87,B=volume(g,y),f=E(g,-260.882,365.52,y),w=18.78
  const aluminum='#c4c7c2', black='#2d3338',stucco='#b0b3aa'
  // Taller south hall. Barrel vault, oversailing eaves and braced steel end.
  B(-281.34,-260.893,346.74,365.52,-2.31,13.22,aluminum,'metal')
  B(-281.38,-260.81,346.74,365.49,-2.35,1.871,stone)
  f.q(0,w,1.878,11.94,.014,'#c9cdc8','metal')
  flutes(f,.06,w-.07,1.88,12,.028,'#9ba3a3',.117,true)
  f.strip(.19,w-.25,11.925,13.387,11,.084,cold,black,0)
  const arc=(i,z)=>f.P(z,13.426+2.182*(1-(i/10-1)**2),.434-1.064*i)
  for(let i=0;i<20;i++){
   const a=arc(i,-.29),b=arc(i+1,-.29),c=arc(i+1,w+.294),d=arc(i,w+.294)
   g.quad([a,b,c,d],'#79878c','metal')
   for(let k of [-.29,w+.294]){
    const l=arc(i,k),r=arc(i+1,k)
    g.quad([[l[0],y+13.256,l[2]],l,r,[r[0],y+13.256,r[2]]],mist,'metal')
    g.beam(l,r,.134,.153,soot,'steel')
   }
  }
  f.b(w/2,13.388,.974,w+1.717,.184,2.98,steel)
  f.b(w/2,13.514,2.461,w+1.845,.15,.184,silver)
  const front=[.132,3.56,6.91,10.24,14.59,18.56]
  f.strip(3.58,10.22,.061,13.247,4,.082,'#42616e',black,.546)
  for(const h of [2.6,5.16,7.61,10.238])f.b(6.895,h,.161,6.694,.065,.091,mist)
  for(let u of front){
   f.b(u,7.28,.238,.253,12.136,.416,black)
   f.b(u,.944,.241,.531,2.161,.628,stone,'concrete')
   f.r([u,8.68,.248],[u,13.265,2.33],.207,black)
   f.b(u,13.205,1.196,.176,.181,2.497,iron)
   f.b(u,1.981,.31,.397,.124,.476,iron)
   for(let a of [-.132,.132])f.b(u+a,2.087,.407,.042,.113,.041,mist)
  }
  for(let i of [3.58,10.24])f.r([i,2.03,.501],[13.78-i,12.17,.501],.224,black)
  f.b(6.89,7.1,.538,.52,.61,.14,steel)
  for(const dir of ['N','S']){
   const s=F(g,dir==='N'?-260.89:-281.34,dir==='N'?346.74:365.52,dir,y)
   s.strip(.17,20.31,11.685,13.19,10,.071,cold,iron,0)
   for(let u=.16;u<20.45;u+=4.03)s.b(u,7.42,.087,.145,10.98,.236,steel)
  }
  // Separate lower north annex with a masonry plinth and 3 x 3 factory windows.
  B(-272.54,-261.702,331.4,342.34,-2,11.046,stucco,'metal')
  B(-272.581,-261.611,331.29,342.344,-2,1.572,'#7c6756','brick')
  B(-272.734,-261.49,331.23,342.515,10.977,11.174,silver,'metal')
  for(const [x,z,d,L] of [[-261.697,342.34,'E',10.94],[-261.702,331.4,'N',10.838],[-272.54,331.4,'W',10.94],[-272.54,342.34,'S',10.838]]){
   const a=F(g,x,z,d,y)
   flutes(a,.021,L,1.58,10.948,.033,'#797e78',.158)
   if(d==='S')continue
   const l=d==='E'?2.51:2.648
   ribbon(a,l,l+5.298,3.455,9.641,3,'#334e55',mist,.121)
   for(let j=1;j<=2;j++)a.b(l+2.649,3.455+j*2.062,.256,5.326,.068,.102,silver)
   if(d==='E')for(let t of [3.54,6.322,9.091])ribbon(a,t-.343,t+.343,.47,1.022,1,cold,stone,.121)
  }
  // Low, deeply recessed vestibule. Sunlight remains visible between the halls.
  const door=E(g,-265.406,344.54,y)
  B(-272.55,-265.46,342.332,346.751,-1,4.993,iron,'metal')
  door.b(0,2.399,.104,4.4,5.098,.212,'#393634','metal')
  entrance(door,0,3.58,.044,.239,iron)
  door.s('2235   East Mall   2225',0,3.74,.228,3.053,.322,iron)
  for(let u of [-1.86,1.86])door.b(u,2.01,.245,.195,4.1,.34,'#6e6359','wood')
  const P=(a,d)=>door.P(a,5.398-.108*(a-1.037)**2,d)
  for(let i=0;i<24;i++){
   let a=-2.615+7.31*i/24,b=a+7.31/24
   g.quad([P(a,.05),P(b,.05),P(b,5.822),P(a,5.822)],i%2?'#876548':'#816146','wood')
   g.quad([P(a,.05),P(b,.05),P(b,5.822),P(a,5.822)].map(([x,h,z])=>[x,h+.138,z]),'#999d9b','steel')
   g.beam(P(a,5.822),P(b,5.822),.234,.289,pale,'concrete')
   for(let k of [1.11,3.619])g.beam(P(a,k),P(b,k),.116,.142,steel,'steel')
  }
  for(let u of [-1.914,1.886]){
   door.b(u,1.584,5.25,.388,3.252,.424,stone,'concrete')
   door.b(u,3.241,5.25,.458,.134,.493,iron)
  }
  for(let z of [1.88,5.212]){
   door.b(0,3.355,z,4.144,.196,.219,gold,'wood')
   for(let u of [.012,1.886,3.883])door.r([1.886,3.361,z],[u,5.346-.108*(u-1.037)**2,z],.161,gold,'wood')
   door.b(1.886,3.416,z+.119,.342,.311,.043,iron)
  }
  for(let z of [2.291,4.576])door.b(0,5.093,z,.88,.053,.153,'#ffe7b5','light')
  paving(g,-265.483,-253.91,342.796,346.28,'#bdb7ac')
  paving(g,-261.434,-258.23,335.91,361.99,'#b9b5ab')
  wmSeat(g,line([-260.29,355.26],[-260.29,354.26]),0,0)
  bin(g,-258.74,363.28)
  hedge(g,-260.48,331.8,341.816,.68,.775,8)
  for(let j=0;j<9;j++)shrub(g,-271.331+j,330.73,.79,1.238,j+32)
  for(let j=0;j<6;j++)shrub(g,-260.13,347.666+j*1.025,.747,.643,33+j)
 }
 // The red-glazed stair beside the doors has a raking roof in its own plane.
 // Each cover bar follows the same line as the top edge of the end glazing.
 function skylight(g,y){
  const f=E(g,-261.942,608.708,y),r='#8c302c',trim='#692127',l=11.901,t=16.195,
   e=-.53,back=-4.347,roof=x=>10.513-(x-l)*1.43
  f.strip(l,t,.098,3.104,4,e,green,r,0)
  f.b((l+t)/2,3.235,e+.045,t-l,.219,.196,trim)
  for(let i=0;i<=4;i++){
   const a=l+(t-l)*i/4,b=l+(t-l)*(i+1)/4,u=roof(a)
   f.b(a,(u+.092)/2,e+.089,.084,u-.092,.135,r)
   f.r([a,u+.043,e+.152],[a,u+.043,back],.105,r)
   if(i===4)break
   g.quad([f.P(a,3.275,e),f.P(b,3.275,e),f.P(b,roof(b),e),f.P(a,u,e)],i%2?'#3b6c74':'#456e78','glass')
   g.quad([f.P(a,u,e),f.P(b,roof(b),e),f.P(b,roof(b),back),f.P(a,u,back)],'#6e9dab','skyglass')
  }
  // Close the side elevation, with clear glazing on the roof, and a dark
  // inner lining below the rafters to catch views from above.
  for(let a of [l,t]){
   const h=roof(a)
   g.quad([f.P(a,-.31,e),f.P(a,h,e),f.P(a,h,back),f.P(a,-.31,back)],'#426674','darkglass')
   for(let i=1;i<=4;i++)f.b(a,h/2,e+(back-e)*i/4,.122,h,.081,trim)
   f.b(a,3.23,(back+e)/2,.141,.112,e-back,r)
  }
  const slope=(x,d,drop=0)=>f.P(x,roof(x)-drop,d)
  g.quad([slope(l,e-.07,.305),slope(t,e-.07,.305),slope(t,back,.305),slope(l,back,.305)],'#38576a','metal')
  for(let j=0;j<=5;j++){
   const d=e+.092+(back-e-.092)*j/5
   f.r([l,roof(l)+.035,d],[t,roof(t)+.035,d],j?.075:.175,j?r:trim)
  }
  for(let h of [4.387,5.821,7.255,8.689]){
   const b=l+(10.51-h)/1.43
   f.b((l+b)/2,h,e+.07,b-l,.088,.126,r)
  }
  f.b(t,roof(t)+.06,(back+e)/2,.221,.227,e-back+.33,trim)
  f.b((l+t)/2,.144,e-.042,t-l+.026,.152,.235,trim)
  f.b(t-.584,1.571,e+.048,1.031,2.815,.063,'#711b23','metal')
  g.tri([f.P(t-1.089,.18,e+.085),f.P(t-.081,.18,e+.085),f.P(t-.081,2.527,e+.085)],'#c0d1ca','metal')
  f.s('CO-OP',t-.575,2.777,e+.097,.909,.241,'#711b23')
  f.s('UBC',t-.412,.408,e+.094,.403,.132,'#c0d1ca',r)
  // Clerestory above the ribbed cap of the testing bay.
  f.strip(.187,11.76,14.248,16.948,9,.767,cold,r,.289)
  f.b(5.982,14.227,.897,11.989,.12,.32,r)
  paving(g,-263.67,-256.94,592.43,597.76,'#b9a08a')
 }
 // The faceted north-east corner of the QMI addition. Upper floors follow
 // the survey edge. Recess just the ground floor behind the wraparound hood.
 const corner=[[-258.191,526.061],[-260.02,515.01]],front=[-258.224,568.293],
  entryCorner=[-259.359,526.169],end=[-261.212,515.017],start=[-259.383,537.487]
 function qmiRing(b){
  return [xy(...entryCorner),xy(...end),...b[3][0].slice(2),xy(-258.2,537.487),xy(...start)]
 }
 function brimacombe(g,b){
  const y=98.15,B=volume(g,y),white='#eeeeeb',chalk='#e3e4e1',coal='#23232b',eave='#373841',H=17.933
  const wing=b.slice(),rear=b.slice()
  wing[3]=[qmiRing(b)];rear[3]=[b[3][0].slice(4,26)]
  const edges=wmShell(g,wing,y+H,white,'brick','#797d7b')
  const west=wmShell(g,rear,y+20.42,stone,'concrete','#696f73')
  const wall=(a,b)=>frame(g,line(a,b),y),f=wall(front,corner[0]),n=wall(...corner),
   lobby=wall(start,entryCorner),side=wall(entryCorner,end)
  const r=42.232,L=11.201
  // Use a separate running-bond relief material on the sawtooth corner.
  f.b((30.81+r)/2,(4.11+H)/2,-.6,r-30.81,H-4.11,1.272,chalk,'matte')
  n.b(L/2,(4.11+H)/2,-.584,L,H-4.11,1.198,white,'brick')
  f.b(15.399,8.932,-.016,30.829,18.02,.092,white,'brick')
  f.b(r/2,H+.027,.034,r+.149,.136,.184,steel)
  // The relief brick header ties are visible even where their mortar has faded.
  for(let i=0;i<13;i++)for(let j=0;j<13;j++){
   const u=.65+3.287*j+1.289*(i%2),h=.933+i*1.314
   if(u>42.11||u>30.78&&h<4.34||u<30.79&&Math.abs((u-.157)%4.187-2.0935)<1.333&&((h-.816)%3.934)<2.59||
    u>=31.224&&u<35.231&&((h-.816)%3.934)<2.43||i*.1+j===0)continue
   f.q(u,u+.256,h,h+.081,.064,'#757875','metal')
  }
  n.b(L/2,H+.027,.01,L+.137,.136,.198,steel)
  for(let u of [6.12,14.86,23.59,30.789])f.q(u,u+.021,.28,17.79,.051,'#a4a49b')
  // Recessed paired windows, with dark head, sill, and a thick centre post.
  function opening(a,x,w,y,h,d=.08,twin=true){
   a.b(x,y+h/2,d-.035,w+.135,h+.19,.109,'#3c3d3e')
   a.q(x-w/2,x+w/2,y,y+h,d+.032,'#293c46',(Math.floor(x+y)%5===0)?'glass':'darkglass')
   for(const j of [-1,1])a.b(x+j*w/2,y+h/2,d+.041,.066,h,.063,coal)
   if(twin)a.b(x,y+h*.5,d+.062,.099,h,.083,coal)
   for(let j of [-1,1]){
    a.b(x+j*(w/2+.073),y+h/2,d+.082,.083,h+.221,.126,'#c2c2bc','brick')
    a.b(x,y+(j>0?h+.066:-.071),d+.076,w+.214,.091,.151,j>0?coal:iron)
   }
  }
  for(let i=0;i<4;i++){
   const k=.817+3.934*i
   for(let j=0;j<7;j++)opening(f,2.25+4.187*j,2.289,k,2.424)
   if(!i)continue
   opening(f,33.299,3.516,k+.363,1.764,.087)
   opening(n,3.164,1.252,k+.285,1.85,.065,false)
   opening(n,7.966,3.583,k,2.426,.063)
  }
  // Black glass wraps the inset corner under a continuous folded metal hood.
  function canopy(a,w){
   a.b(w/2,3.936,-.199,w+.07,.474,3.294,coal)
   a.b(w/2,4.119,1.448,w+.082,.119,.081,iron)
   a.b(w/2,3.683,-.131,w,.071,3.106,'#343134')
   for(let i=.9;i<w;i+=2.37)a.b(i,3.61,.46,.43,.033,.082,'#ffe0b4','light')
  }
  canopy(facadeAt(f,30.216),12.181);canopy(n,L+.185)
  function facadeAt(a,u){
   return {b:(s,...params)=>a.b(s+u,...params)}
  }
  for(let a of [lobby,side]){
   a.b(5.638,1.733,.013,11.28,4.061,.169,coal)
   a.strip(.045,11.157,.11,3.661,8,.133,'#322831',coal,0)
   for(let i=0;i<8;i++)a.q(.049+i*1.389,1.37+i*1.389,.132,3.53,.141,'#332a2f','darkglass')
   a.b(5.51,.211,.217,11.172,.195,.172,coal)
  }
  entrance(lobby,6.896,3.797,.102,.198,coal)
  lobby.s('2355   East Mall',2.443,2.928,.219,1.745,.297,'#2a252a')
  for(const [j,text] of ['Stewart Blusson','Quantum Matter','Institute'].entries())
   lobby.s(text,2.439-(j===2?.438:0),2.176-j*.265,.222,j===2?.986:1.868,.239,'#2a252a','#ece7d8')
  f.s('THE BRIMACOMBE BUILDING',29.973,1.698,.094,1.528,.142,white,iron)
  // Narrow north return past the door, and open joint with the older
  // aluminium and green-glass laboratory block along Engineering Lane.
  const ret=frame(g,edges[1],y)
  for(let j=0;j<4;j++)for(let u of [2.422,6.413])opening(ret,u,2.57,.802+j*3.924,2.37)
  const link=frame(g,edges[3],y)
  link.strip(.017,6.88,.21,17.837,5,.074,green,silver,0)
  for(let i=1;i<5;i++)link.b(3.442,3.826*i,.169,6.91,.27,.293,mist)
  entrance(link,3.422,3.84,.071,.229)
  link.b(3.52,3.382,3.564,5.774,.173,7.297,steel)
  for(let c of [1.113,5.95])link.b(c,1.75,6.55,.159,3.551,.155,mist)
  const rearSides=[1,5,12,16,18,19]
  for(let idx of rearSides){
   const e=west[idx],a=frame(g,e,y),w=e.L,N=Math.max(2,Math.round(w/5.969))
   for(let j=0;j<4;j++){
    const k=j*4.868
    a.b(w/2,k+1.043,.089,w,2.15,.295,'#7b9898','metal')
    a.strip(.07,w-.061,k+1.731,k+4.902,N*3,.263,'#41747c',mist,.762)
    a.b(w/2,k+1.692,.368,w,.116,.172,silver)
    a.b(w/2,k+4.925,.397,w,.16,.226,mist)
   }
   for(let j=0;j<=N;j++){
    const u=w*j/N
    a.b(u,10.095,.541,.291,20.489,.93,'#bcbdb9','concrete')
    a.r([u,18.631,.612],[u,20.316,1.58],.146,mist)
   }
   a.b(w/2,20.332,.463,w+1.23,.362,2.659,'#989d96')
   a.b(w/2,20.239,1.814,w+.951,.269,.201,silver)
  }
  const old=frame(g,west[1],y)
  entrance(old,5.743,4.213,.097,.683,iron)
  old.b(5.74,3.514,2.413,8.821,.201,4.55,steel)
  old.s('The Brimacombe Building',5.75,3.36,4.742,4.181,.324,navy)
  for(const p of [2.084,9.498]){
   old.b(p,1.762,4.24,.17,3.526,.158,iron)
   old.r([p,1.748,4.241],[p,3.446,2.392],.106,silver)
  }
  // Finish southern and court faces, leave plant areas and service bays solid.
  for(const idx of [26,28,29,30]){
   const e=edges[idx],a=frame(g,e,y),N=Math.floor(e.L/4.03)
   for(let k=0;k<4;k++)for(let i=0;i<N;i++)opening(a,(i+.5)*e.L/N,2.156,.753+3.933*k,2.27)
  }
  B(-322,-286,522.12,536.2,20.33,23.917,'#898f8d','metal')
  B(-305,-297,523.83,532.2,23.91,25.632,steel,'metal')
  for(let j=0;j<9;j++)B(-319+j*3.54,-318.59+j*3.54,526,526.47,23.542,26.535-j%3*.48,silver,'steel')
  paving(g,-258.89,-252.662,526.06,568.24,'#c8c4b9','plaza')
  paving(g,-261.62,-252.669,513.679,526.06,'#c9c4b9','plaza')
  paving(g,-280.625,-261.62,510.695,519.361,'#b3b1a8')
  rack(g,-253.578,546.42,6)
  rack(g,-263.636,512.71,4)
  for(const z of [534.22,537.23])shortPost(g,-253.485,z)
  const hydrant=E(g,-253.884,548.401,level(g,-253.884,548.401))
  hydrant.b(0,.394,0,.266,.802,.274,'#962725')
  hydrant.b(0,.821,0,.294,.169,.287,'#ebbf48')
  hydrant.b(0,.537,0,.519,.19,.19,'#ab3732')
  wmMarker(g,-266.6,512.489,1,'The Brimacombe Building','2355 East Mall')
  hedge(g,-256.677,550.264,567.9,.752,.865,18)
  for(let i=0;i<6;i++)shrub(g,-266.457-i*.86,513.698,.731,.765,13+i)
 }
 // Population & Public Health. The walk and the stepped forecourt share
 // their absolute elevations; the west edge has three independent approaches.
 function population(g,b){
  const y=publicTop,B=volume(g,y),top=16.271,limestone='#d5d3c7',grey='#bcbcb2',copper='#b56730',sash='#424a4d'
  const es=wmShell(g,b,y+top,limestone,'concrete','#838783')
  function panel(a,l,r,h,t,d,count){
   const w=(r-l)/count
   a.b((l+r)/2,(h+t)/2,d-.064,r-l,t-h+.196,.217,iron)
   for(let i=0;i<count;i++){
    const c=i%5===2||i%7===1?'glass':'darkglass'
    a.q(l+i*w+.031,l+(i+1)*w-.031,h,t,d+.064,'#3e5359',c)
   }
   a.b((l+r)/2,h-.053,d+.239,r-l+.164,.127,.651,grey)
  }
  // The slit windows belong to the vertical stair cores, not to the ribbons.
  function tower(a,w,slots){
   a.b(w/2,7.543,.218,w,18.742,.571,grey,'concrete')
   for(let x of slots){
    a.b(x,7.56,.521,.64,17.996,.131,iron)
    a.strip(x-.276,x+.276,-.62,16.022,1,.599,'#263842',iron,0)
    for(let k=1;k<=4;k++)a.b(x,k*3.79,.613,.584,.089,.086,sash)
   }
   for(let k=1;k<=4;k++)a.q(.01,w-.01,3.94*k,3.94*k+.021,.514,'#929289')
   a.b(w/2,16.87,.176,w+.148,.149,1.036,steel)
  }
  for(let [i,xs] of [[10,[1.56]],[14,[.721]],[22,[1.174,5.882]],[34,[1.537]]])tower(frame(g,es[i],y),es[i].L,xs)
  for(let i of [3,9,16,29,36]){
   const e=es[i],a=frame(g,e,y),w=e.L,main=i===16,
    n=Math.max(3,Math.round((w-1.352)/1.646)),d=main?1.412:1.018
   for(let j=0;j<=3;j++){
    const h=3.918*j+.679,t=h+1.671
    if(j||!main)panel(a,.588,w-.588,h,t,.084,n)
    const lo=main&&!j?3.049:t+.028,hi=j===3?top:h+3.862
    a.b(w/2,(lo+hi)/2,d*.512,w,hi-lo,d,limestone,'concrete')
    a.b(w/2,lo-.012,d*.49,w,.091,d,'#a6a69f','concrete')
    joint(a,.165,w-.161,lo,hi,Math.ceil(w/4.55),d*1.02,'#a9a99e')
   }
   for(let x of [.316,w-.316])a.b(x,7.861,d/2,.661,16.772,d+.143,grey,'concrete')
   a.b(w/2,top+.066,d*.46,w+.095,.163,d+.28,mist)
  }
  const f=frame(g,es[16],y)
  panel(f,.639,8.365,.542,2.943,.114,6)
  entrance(f,10.317,3.843,.011,.195,sash)
  panel(f,15.77,19.414,.566,2.956,.112,3)
  // Slatted cedar soffit, a solid return with the school name and a long bench.
  f.b(8.078,3.197,1.756,15.472,.317,3.476,steel)
  f.b(8.091,3.541,3.474,15.502,.764,.233,copper,'wood')
  f.b(13.996,1.58,1.768,3.567,3.22,3.418,copper,'wood')
  for(let t=0;t<6;t++)f.q(.369,15.815,3.209+.12*t,3.224+.12*t,3.603,umber)
  for(let t=.171;t<3.21;t+=.123)f.q(12.229,15.779,t,t+.014,3.495,umber)
  for(let x of [.634,4.366,8.084,12.099,15.917]){
   f.b(x,1.515,3.104,.183,3.169,.199,sash)
   f.r([x,2.612,3.094],[x,3.033,2.537],.103,steel)
  }
  for(let u of [2.407,6.106,10.067])f.b(u,3.026,1.576,1.518,.058,.134,'#ffe4ad','light')
  f.b(4.33,.452,1.024,6.664,.123,.59,'#9e633f','wood')
  for(let u of [1.397,4.45,7.289])f.b(u,.213,1.043,.134,.447,.542,iron)
  f.s('School of Population',14.016,2.561,3.532,2.918,.292,umber)
  f.s('and Public Health',14.016,2.222,3.532,2.556,.258,umber)
  f.s('2206  East Mall',10.311,2.758,.311,1.986,.261,iron)
  B(-210,-189,287,301,16.214,17.323,'#97988d','metal')
  B(terraceX,-217.5,279.9,308.12,-2.32,-.08,stone)
  B(terraceX,-217.5,279.9,308.12,-.082,0,'#b5b4a9','pavers')
  for(let [l,r] of [[279.96,280.772],[284.98,291.855],[296.588,303.304],[306.277,308.01]]){
   B(terraceX,-226.972,l,r,-.015,.069,'#6c7e47','turf')
   B(terraceX-.131,terraceX+.148,l,r,-1.46,.186,'#a49f92')
   for(let x of [-235.219,-233.806])for(let v=l+.543;v<r;v+=1.053)
     shrub(g,x,v,.934,.927+.192*Math.cos(v),Math.floor(v),y+.044)
  }
  for(const [a,b,m,n,h] of westStairs){
   B(a,b,m,n,-1.798,h-y,'#bcb9af')
   B(a-.015,a+.08,m,n,h-y-.043,h-y+.003,'#a5a094','stone')
   B(a,b,m-.194,m,-1.715,h-y+.311,grey)
   B(a,b,n,n+.194,-1.715,h-y+.183,grey)
  }
  // Garden walk on the upper terrace with a UBC marker and bicycle hoops.
  const guide=W(g,-235.557,286.698,y)
  for(let u of [-1.148,1.148])guide.b(u,.935,0,.078,1.917,.116,silver)
  guide.b(0,1.252,0,2.349,1.116,.125,navy)
  guide.b(0,1.767,.065,2.337,.085,.047,'#4275a5')
  guide.s('School of Population',0,1.537,.078,2.054,.204,navy)
  guide.s('& Public Health',0,1.285,.078,1.621,.222,navy)
  guide.s('2206 East Mall',-.241,.939,.078,1.428,.16,navy,'#dbe6ea')
  const rackFace=W(g,-229.862,300.181,y)
  for(let i=0;i<5;i++){
   const u=1.055*i
   let last=[u,0,.416]
   for(let j=0;j<=10;j++){
    const a=Math.PI*j/10,pt=[u,.582+.416*Math.sin(a),.416*Math.cos(a)]
    rackFace.r(last,pt,.057,silver);last=pt
   }
   rackFace.r(last,[u,0,-.416],.057,silver)
  }
  for(let i=0;i<11;i++)shrub(g,-221.017,280.026+i*.687,.69,.721,18+i,y)
  hedge(g,-216.42,311.49,317.691,.931,.831,7)
  hedge(g,-228.241,308.554,311.647,1.061,.817,85)
  for(const [m,w] of publicStairs)paving(g,-242.19,terraceX-1.64,m-w/2,m+w/2,'#b4b0a9')
 }
 function collision(id,box,b,a){
  if(id===10330){
   a.push(labRing(b))
   for(let u of [-1.914,1.886])box(-260.156,344.54-u,.43,.414)
   box(-260.29,355.26,.658,2.71)
  }
  if(id===10066){
   a.push(qmiRing(b))
   box(-253.578,543.57,.941,5.851);box(-263.636,511,.924,3.57)
   box(-253.884,548.401,.43,.31);box(-266.6,512.489,.15,1.961)
   for(let z of [534.22,537.23])box(-253.485,z,.173,.175)
   for(let x of [-277.953,-282.801])box(x,512.413,.184,.191)
  }
  if(id===10107){
   for(const [m,w] of publicStairs)for(const s of [-1,1])box(-236.362,m+s*(w/2+.098),1.531,.175)
   box(-235.557,286.698,.16,2.362);box(-229.862,302.291,.931,4.36)
   box(-220.89,302.022,3.553,3.612);box(-220.187,292.351,.642,6.702)
   for(let z of [.634,4.366,8.084,12.099,15.917])box(-222.217,288.021+z,.191,.191)
   for(let [x,z,w] of [[-222.468,280.18,3.54],[-220.157,286.12,3.84],[-215.16,313.8,7.07]])box(x,z,.73,w)
  }
 }
 return {labShell,quake,skylight,brimacombe,population,collision}
}
