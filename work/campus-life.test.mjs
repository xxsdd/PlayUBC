import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {serviceEngine,transitMeshes} from './campus-shuttle.js'
import {westSchedule} from './campus-timetable.js'
import {doorWalk} from './transit-riders.js'
import {campusWildlife,lawns} from './campus-wildlife.js'
import {gullFlight} from './shore-birds.js'

function fleet(){
 const e=serviceEngine(westSchedule)
 e.load(e.dates.indexOf('2026-12-24'))
 const scene=new T.Scene(),night={value:0}
 const sign=()=>new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial())
 const ground=(x,z)=>.02*x-.01*z
 const draw=transitMeshes(T,scene,ground,e,westSchedule,sign,night,(x,z)=>ground(x,z)+.116)
 const run=(route,out)=>e.runs.find(r=>r.route===route&&r.out===out&&r.start>43200)
 function step(r,t){
  const f=e.frame(r,t),eye=new T.Vector3(f.p[0],2,f.p[1])
  draw([f],eye)
  scene.updateMatrixWorld()
  const people=scene.children.filter(m=>m.isSkinnedMesh)
  const bus=scene.children.find(m=>m.isGroup&&m.name)
  const local=people.map(m=>bus.worldToLocal(m.position.clone()))
  return {f,eye,people,bus,local}
 }
 return {e,draw,step,run,scene,night}
}

test('boarding and alighting stay inside the door gap in both bus sizes',()=>{
 for(const w of [1.245,1.1])for(const back of [true,false]){
  for(let i=0;i<=100;i++){
   const p=doorWalk(w,3,back,0,i/100)
   if(Math.abs(p.x+w)<.34)assert.equal(p.z,3)
   assert.ok(p.x>=-w-1.93&&p.x<=0)
   if(p.seat===1)assert.equal(p.x,.407-w)
  }
 }
})

test('queues precede the bus, cross only after opening, stay planted on a slope and reuse rigs',()=>{
 const {e,scene,draw,step,run,night}=fleet()
 const r=run('84',1),t=r.times[0]-31
 e.active(r.start-1)
 assert.ok(e.waiting.includes(r))
 const p=e.focus({trip:r,n:0}).p
 draw([],new T.Vector3(p[0],1,p[1]))
 const queue=scene.children.filter(m=>m.isSkinnedMesh).map(m=>m.position.clone())
 e.active(-86400)
 const a=step(r,t)
 assert.equal(a.people.length,2)
 assert.equal(a.f.dwell,31)
 assert.ok(a.people.every(m=>queue.some(q=>q.distanceTo(m.position)<1e-6)))
 assert.ok(a.people.every(({position:p})=>Math.abs(p.y-(.02*p.x-.01*p.z+.116))<1e-6))
 const atDoor=step(r,t+2.8)
 assert.ok(Math.abs(atDoor.local[0].x+1.245)<.16)
 assert.ok(atDoor.local[1].x< -2)
 for(const seconds of [14,34,42]){
  const s=step(r,t+seconds)
  for(const [i,q] of s.local.entries()){
   assert.ok(q.distanceTo(new T.Vector3(-.838,.697,5.274-1.172*(i+1)))<1e-6)
  }
 }
 const cabin=a.bus.children.find(m=>m.geometry?.userData.quiet)
 assert.equal(cabin.geometry.drawRange.count,cabin.geometry.index.count)
 draw([],a.eye)
 assert.ok(a.people.every(m=>!m.parent))
 night.value=1
 const b=step(r,t)
 assert.equal(b.people.length,1)
 assert.equal(b.people[0],a.people[0])
 assert.equal(cabin.geometry.drawRange.count,cabin.geometry.userData.quiet)
})

test('inbound passengers leave via the rear exit and the shuttle keeps its rider between stops',()=>{
 const {step,run}=fleet()
 const r=run('84',0),t=r.times[0]
 const seated=step(r,t-.1)
 assert.ok(seated.local[0].z< -1)
 const exit=step(r,t+4.1)
 assert.ok(Math.abs(exit.local[0].z+.586)<.01)
 assert.ok(step(r,t+8).local[0].x< -2)
 for(const dir of [1,0]){
  const s=run('68',dir),at=s.times[1]
  const a=step(s,at-11),b=step(s,at)
  assert.equal(a.people[0],b.people[0])
  assert.ok(a.local[0].distanceTo(b.local[0])<1e-6)
  const c=step(s,at+6.7)
  assert.ok(c.local[0].x< -2)
 }
})

test('squirrels follow the grass strip, share geometry and avoid blocked sites',()=>{
 const scene=new T.Scene(),[x,z]=lawns[0]
 const ground=(x,z)=>80+x*.04+z*.02
 const step=campusWildlife(scene,ground,()=>true)
 assert.equal(scene.children.length,2)
 assert.equal(scene.children[0].geometry,scene.children[1].geometry)
 const eye=new T.Vector3(x,80,z)
 for(let i=0;i<=90;i++){
  step(eye,i/60,0)
  const animal=scene.children.find(m=>m.visible)
  const p=animal.position
  assert.ok(p.x>=x+.84&&p.x<=x+4.48&&Math.abs(p.z-z)<1e-6)
  assert.ok(p.y>=ground(p.x,p.z)&&p.y<ground(p.x,p.z)+.11)
  scene.updateMatrixWorld()
  animal.skeleton.update()
  assert.ok(animal.skeleton.boneMatrices.every(Number.isFinite))
 }
 assert.ok(scene.children[0].position.x>x+4.4)
 step(eye,2,1)
 assert.ok(scene.children.every(m=>!m.visible))
 const blocked=new T.Scene()
 campusWildlife(blocked,ground,()=>false)(eye,5,0)
 assert.ok(blocked.children.every(m=>!m.visible))
})

test('gulls share one bounded GPU batch and disappear at night and on the map',()=>{
 const scene=new T.Scene(),sky={sunOn:{value:1},horizon:{value:new T.Color()}}
 const show=gullFlight(scene,sky),[gulls]=scene.children
 assert.equal(scene.children.length,1)
 const {attributes:{offset,flight},boundingSphere}=gulls.geometry
 assert.ok(offset.array.some(n=>n>130))
 for(let i=0;i<offset.count;i++)for(const s of [-1,1]){
  const p=new T.Vector3().fromBufferAttribute(offset,i)
  p.add(new T.Vector3(s*flight.getX(i),s*3,s*flight.getY(i)))
  assert.ok(boundingSphere.containsPoint(p))
 }
 show(true);assert.equal(gulls.visible,false)
 show(false);assert.equal(gulls.visible,true)
 sky.sunOn.value=0
 show(false);assert.equal(gulls.visible,false)
})
