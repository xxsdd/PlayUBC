// Hand-built from the James Walker design. Y up, forward +Z, 1.75 m before cast scaling.
export function james(T){
 const group=new T.Group(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78})
 group.name='James Walker'
 const navy=0x233957, trim=0x14263e,skin=0xd89d79,hair=0xc6c7c3,pants=0x44454a,shoe=0x202128
 function joint(parent,name,x,y,z=0){
  const g=new T.Group();g.name=name;parent.add(g);g.position.set(x,y,z);return g
 }
 function part(g){
  const pos=[],col=[],norm=[]
  function add(geo,c,x,y,z,rz=0,rx=0){
   geo.rotateZ(rz).rotateX(rx).translate(x,y,z)
   const {position:p,normal:n}=geo.toNonIndexed().attributes,color=new T.Color(c)
   pos.push(...p.array);norm.push(...n.array)
   for(let i=0;i<p.count;i++)col.push(color.r,color.g,color.b)
  }
  return {ball:(c,x,y,z,w,h,d,r=0,N=10)=>add(new T.SphereGeometry(1,N,Math.ceil(N*.7)).scale(w,h,d),c,x,y,z,r),
   tube:(c,x,y,z,a,b,h,k=1,r=0)=>add(new T.CylinderGeometry(a,b,h,14).scale(1,1,k),c,x,y,z,r),
   box:(c,x,y,z,w,h,d,r=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,r),
   finish(){
    const geo=new T.BufferGeometry()
    for(const [key,data] of Object.entries({position:pos,normal:norm,color:col}))geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
    const m=new T.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;g.add(m)
   }}
 }
 const hips=joint(group,'Pelvis',0,.865),body=joint(hips,'Jacket',0,0),head=joint(body,'Head',0,.625)
 let b=part(body)
 b.ball(pants,0,.002,0,.19,.098,.125)
 b.tube(navy,0,.299,0,.224,.203,.485,.696)
 b.ball(navy,0,.517,0,.228,.084,.153)
 b.tube(trim,0,.052,0,.211,.211,.079,.70)
 b.tube(skin,.0,.605,0,.071,.078,.15)
 b.tube(trim,0,.574,0,.132,.113,.079,.9)
 b.box(0xaec6e3,0,.56,.12,.082,.072,.018)
 b.box(0x8893a1,0,.299,.152,.006,.475,.012)
 b.box(0xcbd2da,0,.515,.169,.011,.033,.01)
 const h=part(head)
 h.ball(skin,0,.105,0,.107,.138,.113,0,20)
 h.ball(skin,0,.058,.029,.091,.092,.09,0,16)
 h.ball(skin,0,.016,.079,.055,.045,.043)
 h.ball(0xc58a6c,0,.093,.116,.016,.036,.021)
 h.ball(skin,0,.074,.13,.021,.016,.017)
 h.ball(hair,0,.194,-.014,.116,.076,.125,0,18)
 h.ball(0x949794,0,.119,-.066,.107,.108,.065)
 for(let i=-3;i<=3;i++)h.ball(i%2?hair:0xdfdfd8,i*.023,.212-.002*i*i,.061,.046,.041,.043,.32)
 const limbs=[]
 for(const s of [-1,1]){
  h.ball(skin,s*.104,.09,0,.02,.034,.018)
  h.ball(0xacadaa,s*.094,.146,-.012,.018,.059,.061,-s*.12)
  h.ball(0xe1d5c7,s*.043,.105,.106,.022,.008,.009)
  h.ball(0x36434a,s*.042,.105,.114,.007,.007,.004)
  h.ball(0x767774,s*.044,.124,.108,.032,.006,.006,-s*.13)
  h.ball(0x8f5747,s*.018,.036,.117,.02,.003,.003,s*.16)
  b.box(navy,s*.075,.554,.13,.052,.105,.028,-s*.42)
  b.box(trim,s*.137,.208,.115,.017,.129,.03,-s*.36)
  const leg=joint(hips,'Thigh'+s,s*.099,0),shin=joint(leg,'Calf'+s,0,-.414),arm=joint(body,'Sleeve'+s,s*.223,.498),elbow=joint(arm,'Elbow'+s,0,-.293)
  let a=part(arm)
  a.ball(navy,0,0,0,.083,.082,.096)
  a.tube(navy,0,-.15,0,.081,.066,.31,1.13);a.finish()
  a=part(elbow)
  a.ball(navy,0,0,0,.067,.066,.075)
  a.tube(navy,0,-.126,0,.069,.051,.255,1.1)
  a.tube(trim,0,-.255,0,.052,.05,.038)
  a.ball(skin,0,-.326,.005,.036,.078,.048)
  a.ball(skin,-s*.022,-.308,.045,.017,.041,.019);a.finish()
  a=part(leg);a.tube(pants,0,-.196,0,.102,.079,.44,1.13);a.finish()
  a=part(shin);a.ball(pants,0,0,0,.08,.078,.09)
  a.tube(pants,0,-.19,0,.079,.069,.385,1.12)
  a.finish()
  const ankle=joint(shin,'Ankle'+s,0,-.399)
  a=part(ankle)
  a.ball(shoe,0,0,.043,.077,.063,.148)
  a.tube(0x121318,0,-.051,.045,.076,.076,.028,1.94);a.finish()
  limbs.push({s,leg,shin,arm,elbow,ankle})
 }
 b.finish();h.finish()
 let cycle=0,walk=0,t=0
 function step(_,speed,unused,dt=.016){
  dt=Math.min(.08,dt);t+=dt;walk+=((speed?1:0)-walk)*(1-Math.exp(-12*dt))
  cycle+=dt*3.8*walk
  let reach=0
  body.rotation.x=.035+.012*Math.sin(t*2)
  body.rotation.y=.07*walk*Math.sin(cycle)
  head.rotation.y=.27*(1-walk)*Math.sin(.86*t)+.045*Math.sin(t*2)
  head.rotation.x=-.036+.035*Math.cos(t*1.7)
  for(const {s,leg,shin,arm,elbow,ankle} of limbs){
   const swing=s*walk*Math.sin(cycle),bend=Math.max(0,-s*Math.cos(cycle))*walk
   leg.rotation.x=.265*swing-.22*bend
   shin.rotation.x=.49*bend
   const footPitch=leg.rotation.x+shin.rotation.x
   ankle.rotation.x=-footPitch
   reach=Math.max(reach,.414*Math.cos(leg.rotation.x)+.399*Math.cos(footPitch)+.065)
   arm.rotation.z=s*.144;arm.rotation.x=-.26*swing+.07
   elbow.rotation.x=-.19-.14*bend
  }
  hips.position.y=.985*reach
 }
 step(0,0,false,0)
 hips.scale.setScalar(.985);return {group,step}
}
