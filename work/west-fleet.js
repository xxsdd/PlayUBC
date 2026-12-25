// Local +Z points toward the windscreen. Share shell geometry across all trips.
export function transitMeshes(T,scene,ground,engine,data,sign){
 const models={},available=[],screens={},ink=0x16242e,glass=0x29404e,silver=0xc0cdcf,white=0xe8f0ee,gold=0xf2b83d
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.68})
 function make(type){
  const shuttle=type==='shuttle',trolley=type==='wire',rapid=type==='rapid'
  const w=shuttle?1.1:1.245,L=shuttle?4.2:5.95,blue=rapid?0x168564:0x12518e
  const xyz=[],colors=[],normal=[],index=[]
  function part(geo,x,y,z,col,rx=0,ry=0,rz=0){
   if(rx)geo.rotateX(rx);if(ry)geo.rotateY(ry);if(rz)geo.rotateZ(rz)
   const off=xyz.length/3,c=new T.Color(col)
   const a=geo.attributes.position.array,n=geo.attributes.normal.array
   for(let j=0;j<a.length;j+=3){xyz.push(a[j]+x,a[j+1]+y,a[j+2]+z);normal.push(n[j],n[j+1],n[j+2]);colors.push(c.r,c.g,c.b)}
   for(const id of geo.index.array)index.push(id+off)
   geo.dispose()
  }
  function box(x,y,z,a,b,d,c,rx=0){part(new T.BoxGeometry(a,b,d),x,y,z,c,rx)}
  box(0,1.61,0,w*2,2.57,2*L,ink);box(0,.71,0,2*w+.045,.81,2*L+.04,silver)
  box(0,2.99,0,w*2-.015,.24,L*2-.07,white);box(0,3.17,-1,w*1.57,.18,L*.84,0xa6b5bc)
  box(0,.57,L+.049,2*w,.48,.105,blue);box(0,.36,L+.106,2*w,.15,.12,ink)
  box(0,.95,L+.04,2*w,.095,.061,gold)
  box(0,1.84,L+.045,2*w-.17,1.35,.064,glass)
  box(0,1.84,L+.09,.046,1.37,.043,ink)
  box(0,1.95,-L-.01,w*1.66,1.06,.08,glass)
  for(let j=0;j<6;j++)box(0,.77+.091*j,-L-.05,w*1.39,.055,.055,ink)
  for(let side of [-1,1]){
   box(side*(w+.027),1.13,0,.047,.074,2*L,gold)
   box(side*(w+.025),.683,L-1.6,.043,.78,3.18,blue)
   box(side*(w+.02),2.81,0,.057,.092,2*L,blue)
   const bays=shuttle?7:10
   for(let j=0;j<bays;j++){
    const delta=(2*L-.18)/bays,z=L-.09-(j+.5)*delta
    const door=side===-1&&(j===0||(!shuttle&&j===5))
    if(door)box(-w-.04,1.395,z,.045,2.28,delta,ink)
    else {
     box(side*(w+.018),1.91,z,.033,1.24,delta-.082,glass)
     box(side*(w+.04),2.23,z,.046,.046,delta-.032,ink)
     box(side*(w+.04),2.485,z,.022,.023,delta-.083,0x819caf)
    }
   }
   for(let z of [-L+1.96,L-2.26]){
    for(let [r,c,x] of [[.509,0x18212a,-.055],[.319,silver,.101],[.253,0x50616a,.113],[.135,0xa8b7bd,.129]])
     part(new T.CylinderGeometry(r,r,.31,22),side*(w+x),.513,z,c,0,0,Math.PI/2)
   }
   box(side*(w-.25),.78,L+.131,.304,.118,.041,0xfff7d2)
   box(side*(w-.156),.92,-L-.077,.145,.445,.068,0xe24731)
   box(side*(w+.115),2.38,L-.23,.319,.047,.069,ink)
   box(side*(w+.256),2.185,L-.23,.149,.421,.17,ink)
   if(trolley)box(side*.343,4.825,-3.36,.05,.063,6.05,0x986b22,.464)
  }
  const geo=new T.BufferGeometry()
  for(const [n,a] of [['position',xyz],['normal',normal],['color',colors]])geo.setAttribute(n,new T.Float32BufferAttribute(a,3))
  geo.setIndex(index);const root=new T.Group(),shell=new T.Mesh(geo,solid)
  shell.castShadow=shell.receiveShadow=true;root.add(shell)
  const g=new T.BoxGeometry(.09,2.15,.534),doorMat=new T.MeshStandardMaterial({color:0x435a61})
  for(const j of shuttle?[0]:[0,5])for(const s of [-1,1]){
   const door=new T.Mesh(g,doorMat)
   door.position.set(-w-.103,1.41,L-.09-(j+.5)*(2*L-.18)/(shuttle?7:10)+.28*s)
   door.userData={s,z:door.position.z}
   root.add(door)
  }
  return {root,L,w}
 }
 function label(id){
  let name=data.names[id].replace(/^([^ ]+) .*?\/To /,'$1  ').replace(/ Station/,' Stn').replace('Commercial-Broadway','Comm–Broadway')
  return name.toUpperCase()
 }
 function getVehicle(f,j){
  const r=f.trip.route,type=r==='68'?'shuttle':['4','14','9'].includes(r)?'wire':r==='R4'?'rapid':'city'
  const {root,L,w}=models[type]??=make(type)
  let v=available[j]
  if(v?.type!==type){
   if(v)scene.remove(v.mesh)
   const mesh=root.clone(),doors=mesh.children.slice(1);scene.add(mesh)
   available[j]=v={type,mesh,doors,labels:[]}
  }
  if(v.id!==f.trip.name){
   v.id=f.trip.name
   for(const m of v.labels)v.mesh.remove(m)
   const text=label(v.id)
   function panel(x,y,z,rotation,width,caption){
    const k=width+'#'+caption
    const m=(screens[k]??=sign(caption,{worldWidth:width,worldHeight:.315,width:768,height:96,font:'bold 53px monospace',fg:'#ffbc54',bg:'#14181b'})).clone()
    m.position.set(x,y,z);m.rotation.y=rotation;v.mesh.add(m);return m
   }
   v.labels=[panel(0,2.716,L+.07,0,w*1.8,text),panel(-w-.07,2.665,L-2.79,-Math.PI/2,2.86,text),panel(0,2.714,-L-.07,Math.PI,.8,r)]
   v.mesh.name=text
  }
  return v
 }
 const signs=[]
 for(const [b0,pt]of Object.entries(engine.stops)){
  let b=+b0
  if(b>=9)continue
  let [x,z]=pt,lines=['Drop-off','33  ·  68','84','44  ·  N17','R4','49','25','99']
  if(!b)x-=5.8;else z+=b<=3?-5.24:5.93
  const [u,v]=engine.xy([x,z]),h=ground(u,v)
  const rod=new T.Mesh(new T.CylinderGeometry(.051,.067,3.67,9),new T.MeshStandardMaterial({color:0x425668}))
  rod.position.set(u,h+1.83,v);scene.add(rod)
  for(let [caption,Y,bg,fg]of [[b?'BAY  '+b:'UBC',1,'#173a60','#fff'],[lines[b],0,'#eff6ef','#0d3955']]){
   const m=sign(caption,{worldWidth:1.29,worldHeight:.395,font:'bold 54px Arial',fg,bg})
   m.position.set(u,h+(Y?3.49:3.09),v);signs.push(m);scene.add(m)
  }
 }
 return (frames,eye)=>{
  let count=0
  for(const m of signs)m.rotation.y=Math.atan2(eye.x-m.position.x,eye.z-m.position.z)
  for(const f of frames){
   let [x,z]=f.p
   if((eye.x-x)**2+(eye.z-z)**2>620**2)continue
   const v=getVehicle(f,count++),[sx,sz]=f.forward
   const ya=ground(x-3*sx,z-3*sz),yb=ground(x+3*sx,z+3*sz)
   v.mesh.position.set(x,(ya+yb)/2+.085,z)
   v.mesh.rotation.set(-Math.atan2(yb-ya,6),f.yaw,0,'YXZ')
   v.mesh.visible=f.opacity>.03
   for(const door of v.doors)door.position.z=door.userData.z+door.userData.s*(f.stop?Math.min(.48,Math.max(0,f.remain)*.6):0)
  }
  for(let i=count;i<available.length;i++)available[i].mesh.visible=false
 }
}
