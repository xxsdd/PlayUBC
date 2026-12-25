import * as T from 'three'
import {visitor,seatedVisitor} from './campus-visitors.js'

// Reserve the first two kerb-side rows and the row behind the rear door
// for walkers. The driver and quieter passengers share one draw per bus.
export function passengerCabin({w,L,doorZ},material,at){
 const xyz=[],normal=[],colors=[],indices=[],finish=[]
 function sit(seed,x,y,z){
  const g=seatedVisitor(seed).geometry,{position:p,normal:n,color:c,surfaceData:a}=g.attributes
  const off=xyz.length/3
  for(let i=0;i<p.count;i++){
   xyz.push(x+p.getX(i),y+p.getY(i),z+p.getZ(i))
   normal.push(n.getX(i),n.getY(i),n.getZ(i))
   const k=a.getY(i)
   colors.push(c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k)
   finish.push(3)
  }
  for(const i of g.index.array)indices.push(off+i)
 }
 sit(5,.61,.628,L-.91)
 const side=w-.407
 sit(4,side,.697,at(3))
 const quiet=indices.length
 sit(1,-side,.697,at(4))
 sit(6,side,.697,at(1))
 if(doorZ.length>1){
  sit(3,side,.697,at(6))
  sit(0,-side,.697,at(8))
 }
 const g=new T.BufferGeometry()
 for(const [k,a] of [['position',xyz],['normal',normal],['color',colors],['finish',finish]])
  g.setAttribute(k,new T.Float32BufferAttribute(a,k==='finish'?1:3))
 g.setIndex(indices)
 g.userData.quiet=quiet
 const mesh=new T.Mesh(g,material)
 mesh.receiveShadow=true;mesh.matrixAutoUpdate=false
 return mesh
}

const clamp=t=>Math.min(1,Math.max(0,t))
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
// A reversible, deterministic walk in bus-local metres. At an unloading
// berth it runs from the seat towards the rear exit. Settle before turning
// into the aisle so feet don't pass through the adjacent seat.
export function doorWalk(w,door,back,second,progress){
 const u=clamp(progress),row=second?2:1
 const z=door-row*(w<1.2?8.22/7:11.72/10),sx=.407-w
 const t=back?1-u:u
 const approach=ease(t/.28),step=ease((t-.28)/.26)
 const aisle=ease((t-.54)/.20),turn=ease((t-.74)/.12),seat=ease((t-.86)/.14)
 const x=-w-.59-(1-approach)*(1.33+second*.89)+step*(w+.59)+turn*sx
 const along=door-(1-approach)*(.93+second*.48)+aisle*(z-door+.42)-(turn*.24+seat*.18)
 const face=Math.PI*(.5+.5*ease((t-.49)/.1)-.5*ease((t-.68)/.09)-.5*ease((t-.755)/.11))
 return {x,z:along,seat,face:back?face-Math.PI*ease((.86-t)/.15):face,
  walk:Math.min(ease(t/.06),1-ease((t-.76)/.13))}
}

// Use schedule seconds throughout. Pausing, accelerating or jumping the
// timetable keeps the people, hinges and vehicle in the same state.
export function transitRiders(scene,ground,engine,night,support){
 const pools=Array.from({length:8},()=>({count:0,rigs:[]})),stops=new WeakMap()
 const busy=new Set()
 let eye
 function anchor(trip,n){
  let poses=stops.get(trip)
  if(!poses)stops.set(trip,poses=[])
  return poses[n]??=engine.focus({trip,n})
 }
 function place(seed,frame,pose,t,mesh,w){
  const {x,z,seat,walk,face}=pose
  // Shorten the stride and step up before crossing the yellow sill.
  const onboard=mesh?ease((x+w+.59)/.46):0
  const pitch=mesh?mesh.rotation.x:0,h=.595+.102*seat
  const along=z+onboard*(z*(Math.cos(pitch)-1)+h*Math.sin(pitch))
  const dx=frame.p[0]-frame.right[0]*x+frame.forward[0]*along
  const dz=frame.p[1]-frame.right[1]*x+frame.forward[1]*along
  if((eye.x-dx)**2+(eye.z-dz)**2>48**2)return
  const pool=pools[seed%8],index=pool.count++
  const actor=pool.rigs[index]??=visitor(seed%8,'seat')
  const m=actor.group
  if(!m.parent)scene.add(m)
  // Sample the elevated boarding slab, caching stationary queue positions.
  if(onboard<1&&(dx!==actor.x||dz!==actor.z)){
   actor.x=dx;actor.z=dz
   const pavement=ground(dx,dz)+.068
   actor.curb=support?Math.max(pavement,support(dx,dz)):pavement
  }
  const curb=onboard<1?actor.curb:0
  const deck=mesh?mesh.position.y+h*Math.cos(pitch)-z*Math.sin(pitch):0
  m.position.set(dx,curb*(1-onboard)+deck*onboard,dz)
  m.rotation.set(pitch*seat,frame.yaw+face,0,'YXZ')
  m.castShadow=onboard<.9
  actor.step(t,walk*(.34+.66*ease(Math.abs(x+w+.19)/.52)),seat)
 }
 function queue(trip,frame,t,bus,door,w,elapsed,back,n=0,duration=31,stop=0){
  // Keep the same actor on the seat through a shuttle direction change.
  const seed=trip.shape?(trip.out?1:4)+Math.floor(Math.max(0,stop-back)/2):trip.bay*3+(back?2:0)+n
  const span=Math.min(n?6.84:5.48,duration-1.5)
  if(span<1)return
  const walk=(elapsed-.72-n*3.67)/span
  const pose=doorWalk(w,door,back,n,walk)
  if(back&&walk>1){
   // Clear the bus lane, continuing along the platform after the bus leaves.
   const s=Math.min(5,(walk-1)*span)
   pose.face-=ease(s)*Math.PI*.5
   pose.x-=Math.min(s,trip.bay>=9 ? .23 : .78)
   pose.z-=1.23*(s-.49*ease(s))
   pose.walk=ease(s/.26)*(1-ease(s-4))
  }
  place(seed,frame,pose,t,bus,w)
 }
 function begin(camera){
  eye=camera
  for(const pool of pools)pool.count=0
  busy.clear()
 }
 function service(f,v){
  const {trip,time}=f,{shape,out,times,bay}=trip,{w,doorZ}=v.model
  const cabin=v.cabin.geometry
  cabin.setDrawRange(0,night.value?cabin.userData.quiet:cabin.index.count)
  const start=times[0]-(shape?32:31)
  if(out&&time<times[0]+4)busy.add(bay)
  let n=0
  if(shape){
   // Number 68 interlines through two directions. Board and discharge
   // alternately at intermediate stops with room for a whole crossing.
   const last=times.length-1
   while(n<last&&times[n+1]<=time+9)n++
   if(n===last-1)n--
   if(n>0&&n<last&&Math.min(7,.18*(times[n+1]-times[n]))<4)n--
  }
  const back=shape?n%2===1||n===times.length-1:!out
  const arrived=n||!out?times[n]:start
  const elapsed=shape&&!n&&!out?31:time-arrived
  if(back&&elapsed>14)return
  const duration=shape&&n&&n<times.length-1?Math.min(7,.18*(times[n+1]-times[n])):31
  const outside=back?elapsed>duration:elapsed<0
  const anchorPose=outside?anchor(trip,n):f
  const door=back?doorZ.at(-1):doorZ[0]
  queue(trip,anchorPose,time,outside?null:v.mesh,door,w,elapsed,back,0,duration,n)
  if(!shape&&out&&!night.value)queue(trip,anchorPose,time,outside?null:v.mesh,door,w,elapsed,false,1)
 }
 function end(){
  for(const trip of engine.waiting){
   if(busy.has(trip.bay))continue
   busy.add(trip.bay)
   const stand=anchor(trip,0)
   if((eye.x-stand.p[0])**2+(eye.z-stand.p[1])**2>55**2)continue
   const shuttle=trip.route==='68',door=shuttle?4.11-4.11/7:5.274,w=shuttle?1.1:1.245
   queue(trip,stand,engine.now,null,door,w,-1,false)
   if(!shuttle&&!night.value)queue(trip,stand,engine.now,null,door,w,-1,false,1)
  }
  for(const pool of pools)for(let i=pool.count;i<pool.rigs.length;i++){
   const m=pool.rigs[i].group
   if(m.parent)scene.remove(m)
  }
 }
 return {begin,service,end}
}
