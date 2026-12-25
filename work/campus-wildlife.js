import * as T from 'three'
import {HAIR,studentMaterial} from './student-surfaces.js'

// Four-metre runs in surveyed grass polygons, measured from the tree
// towards the lawn in 30 degree increments. No road crossings.
export const lawns=[
 [-23.1,-5.4,3],[-92.4,-.6,3],[-145.2,282.8,1],[-397.7,-1.4,3],
 [-466.1,111.9,0],[-294.2,-113.4,1],[-351.6,-265.5,10],[-419.4,-360.1,4],
 [-475,-279.7,0],[-440.8,499.3,6],[-427,517.9,1],[-491.9,382.7,5],
 [-578,271.7,1],[-616.8,197.6,1],[-599.3,231.2,1],[-781.1,-48.9,3],
 [-355.7,317.7,0],[-59.3,316,3],[-524.3,-99.4,3],[348.2,947.9,0],[239.8,285.9,1]
]

// One draw and seven pivots. The hind feet remain planted while the chest,
// muzzle and forepaws rise together for the foraging pose.
function squirrel(){
 const p=[],n=[],c=[],a=[],index=[],weights=[],links=[]
 const chocolate=0x4f3b30,russet=0x835738,sand=0xd6b28b,eye=0x130f0c
 const sphere=new T.SphereGeometry(1,10,7),fine=new T.SphereGeometry(1,7,5)
 const q=new T.Vector3(),rgb=new T.Color()
 function part(b,col,x,y,z,w,h,d,pitch=0){
  const g=w>.024?sphere:fine,base=p.length/3,s=Math.sin(pitch),r=Math.cos(pitch)
  rgb.setHex(col)
  for(let i=0;i<g.attributes.position.count;i++){
   q.fromBufferAttribute(g.attributes.position,i)
   p.push(x+w*q.x,y+r*h*q.y-s*d*q.z,z+s*h*q.y+r*d*q.z)
   const k=.86+.18*q.y+.063*Math.sin(89*i+13*b)
   c.push(rgb.r*k,rgb.g*k,rgb.b*k)
   q.set(q.x/w,q.y/h,q.z/d).normalize()
   n.push(q.x,r*q.y-s*q.z,s*q.y+r*q.z)
   links.push(b,0,0,0);weights.push(1,0,0,0);a.push(HAIR,1)
  }
  for(const i of g.index.array)index.push(base+i)
 }
 // Pelvis, back and a lighter bib. Local +Z is forward.
 part(0,chocolate,0,.086,-.059,.066,.075,.074)
 part(1,russet,0,.019,.055,.057,.062,.108,-.035)
 part(1,sand,0,-.006,.078,.044,.047,.089)
 part(2,russet,0,0,.021,.047,.047,.06)
 part(2,sand,0,-.014,.062,.03,.025,.034)
 part(2,eye,0,-.008,.094,.012,.009,.009)
 part(2,0x82502a,0,-.043,.085,.013,.019,.013)
 part(2,chocolate,0,-.034,.085,.015,.009,.015)
 for(const s of [-1,1]){
  part(0,russet,.047*s,.056,-.055,.03,.047,.047,-.35)
  part(0,chocolate,.047*s,.011,-.022,.018,.011,.046)
  part(2,chocolate,.029*s,.045,0,.014,.026,.013,-.25)
  part(2,0xb77c59,.029*s,.046,.006,.008,.018,.01,-.25)
  part(2,sand,.038*s,.009,.048,.008,.012,.012)
  part(2,eye,.041*s,.01,.049,.008,.009,.01)
  part(2,0xffffff,.047*s,.013,.054,.002,.002,.002)
  const b=s>0?3:4
  part(b,russet,.034*s,-.039,.01,.014,.047,.014,-.19)
  part(b,chocolate,.029*s,-.069,.027,.011,.013,.028,-.17)
 }
 // Overlapping rings taper from a narrow root to a curled, silver tip.
 const arc=[[0,0,.014],[.038,-.043,.028],[.099,-.059,.045],[.151,-.041,.049],[.18,.003,.044],[.179,.052,.036],[.155,.081,.021],[.14,.086,.003]]
 const tail=new T.CatmullRomCurve3(arc.map(v=>new T.Vector3(...v)),false,'catmullrom').getPoints(21).map(v=>v.toArray())
 const silver=new T.Color(0xb59678)
 const start=p.length/3
 for(let j=0;j<tail.length;j++){
  const [y,z,R]=tail[j],prev=tail[Math.max(0,j-1)],next=tail[Math.min(j+1,tail.length-1)]
  const s=Math.atan2(next[1]-prev[1],next[0]-prev[0])
  for(let k=0;k<14;k++){
   const u=k*Math.PI/7,r=R*(1+.065*Math.cos(u*5+j))
   const x=Math.cos(u),v=-Math.sin(u)*Math.sin(s),w=Math.sin(u)*Math.cos(s)
   p.push(x*r,y+v*r,z+w*r);n.push(x,v,w)
   rgb.setHex(chocolate).lerp(silver,T.MathUtils.smoothstep(j,15,20)).multiplyScalar(.85+.25*Math.sin(k*4+j*.2)+.11*v)
   c.push(rgb.r,rgb.g,rgb.b);links.push(5,6,0,0)
   const tip=T.MathUtils.smoothstep(j,9,21)
   weights.push(1-tip,tip,0,0);a.push(HAIR,1)
   const i=start+j*14+k,l=start+j*14+(k+1)%14
   if(j)index.push(i-14,i,l,l,l-14,i-14)
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,data,size] of [['position',p,3],['normal',n,3],['color',c,3],['surfaceData',a,2],['skinWeight',weights,4]])
  g.setAttribute(key,new T.Float32BufferAttribute(data,size))
 g.setIndex(index);g.setAttribute('skinIndex',new T.Uint16BufferAttribute(links,4))
 sphere.dispose();fine.dispose()
 return g
}

export function campusWildlife(scene,ground,canWalk){
 const geometry=squirrel(),fur=studentMaterial()
 const patches=lawns.map(([x,z,angle],i)=>{
  const yaw=angle*Math.PI/6,dx=Math.sin(yaw),dz=Math.cos(yaw)
  // Recheck the corridor at load time so a contributor's new wall or
  // stairs cannot trap a critter inside the new geometry.
  for(let d=.72;d<=4.9;d+=.28){
   if(!canWalk([x+dx*d,z+dz*d]))return null
  }
  return {x,z,dx,dz,yaw,heading:yaw,d:1.2+(i*1.39)%2.4,i,wait:0}
 }).filter(Boolean)
 // Nearest pair only, sharing geometry and material across the whole map.
 const actors=[0,1].map(()=>{
  const m=new T.SkinnedMesh(geometry,fur),bones=Array.from({length:7},()=>new T.Bone())
  m.add(...bones);m.bind(new T.Skeleton(bones),new T.Matrix4())
  m.name='Lawn squirrel';m.visible=false;m.castShadow=m.receiveShadow=true
  m.boundingSphere=new T.Sphere(new T.Vector3(0,.17,0),.37)
  scene.add(m)
  return {m,bones}
 })
 let last=0
 function show(actor,h,eye,t,dt){
  const {m,bones}=actor
  m.visible=!!h
  if(!h)return
  const phase=t+h.i*13.7
  const along=(eye.x-h.x)*h.dx+(eye.z-h.z)*h.dz
  const near=Math.hypot(h.x+h.dx*h.d-eye.x,h.z+h.dz*h.d-eye.z)<2.75
  if(near){
   h.wait=t+1.3
   h.target=along>=h.d ? .85 : 4.47
  }else if(t>=h.wait){
   h.wait=t+3.4+2.3*Math.abs(Math.sin(phase))
   h.target=h.d>2.55?1.35+.4*Math.cos(phase):3.76+.58*Math.sin(phase)
  }
  const gap=(h.target??h.d)-h.d,delta=Math.min(Math.abs(gap),dt*(near?3.9:2.14))
  h.d+=Math.sign(gap)*delta
  const run=T.MathUtils.smoothstep(Math.abs(gap),.01,.55)
  const up=(1-run)*T.MathUtils.smoothstep(Math.sin(phase*1.22),-.53,.23)
  const facing=h.yaw+(gap<0?Math.PI:0),turn=facing-h.heading
  if(run>.05)h.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*21)
  const x=h.x+h.dx*h.d,z=h.z+h.dz*h.d
  const hop=run*Math.sin(h.d*5.93)**2
  const turf=x>=-80&&x<=120&&z>=-120&&z<=80 ? .035 : .009
  m.position.set(x,ground(x,z)+turf+hop*.071,z)
  m.rotation.y=h.heading+.08*Math.sin(phase*1.87)*(1-run)
  const [rump,chest,head,left,right,tail,tip]=bones
  const pitch=-.93*up-.115*hop,cos=Math.cos(pitch),sin=Math.sin(pitch)
  rump.rotation.x=hop*.13
  chest.position.set(0,.083,-.053);chest.rotation.x=pitch
  head.position.set(0,.083+.037*cos-.151*sin,-.053+.037*sin+.151*cos)
  const glance=(.38-.18*up)*Math.sin(phase*2.6)*(1-run)
  head.rotation.set(.35-.43*up+.12*Math.sin(phase*9),glance,0)
  for(const paw of [left,right]){
   paw.position.set((paw===left?-.008:.008)*up,.083-.099*sin,-.053+.099*cos)
   paw.rotation.set(-.03-1.42*up+.57*run*Math.cos(h.d*11.86),glance*up,0,'YXZ')
  }
  tail.position.set(0,.092,-.098)
  tail.rotation.set(-.32-.88*run+.08*Math.sin(phase*8),0,.25*Math.sin(phase*3.54))
  tip.position.copy(tail.position);tip.rotation.copy(tail.rotation)
  tip.rotation.z+=.18*Math.sin(phase*7.6)
 }
 return (eye,t,night)=>{
  let one,two,d1=29**2,d2=d1
  if(!night)for(const h of patches){
   const d=(eye.x-h.x)**2+(eye.z-h.z)**2
   if(d<d1){two=one;d2=d1;one=h;d1=d}
   else if(d<d2){two=h;d2=d}
  }
  const dt=Math.max(0,Math.min(.08,t-last));last=t
  show(actors[0],one,eye,t,dt);show(actors[1],two,eye,t,dt)
 }
}
