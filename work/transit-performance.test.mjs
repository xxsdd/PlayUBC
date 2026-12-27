import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {serviceEngine,transitMeshes} from './campus-shuttle.js'
import {westSchedule} from './campus-timetable.js'

function setup(){
  const engine=serviceEngine(westSchedule)
  engine.load(engine.dates.indexOf('2026-12-24'))
  const scene=new T.Scene(),eye=new T.Vector3(0,2,0)
  let samples=0,labels=0
  const ground=(x,z)=>{samples++;return x*.01-z*.005}
  const sign=(text,o)=>{
    labels++
    return new T.Mesh(new T.PlaneGeometry(o.worldWidth,o.worldHeight),new T.MeshBasicMaterial({name:text}))
  }
  const update=transitMeshes(T,scene,ground,engine,westSchedule,sign,{value:1})
  return {engine,scene,eye,update,get samples(){return samples},get labels(){return labels}}
}

function drawCounts(scene){
  let draws=0,triangles=0
  scene.traverseVisible(m=>{
    if(!m.isMesh)return
    draws++
    triangles+=m.geometry.index.count/3*(m.isInstancedMesh?m.count:1)
  })
  return {draws,triangles}
}

test('instanced folding doors and regular shells can link independently',()=>{
  const {engine,eye,scene,update}=setup()
  update(engine.active(12*3600),eye)
  const bus=scene.children.find(o=>o.visible&&o.children.some(m=>m.isInstancedMesh))
  const doors=bus.children.find(m=>m.isInstancedMesh),shell=bus.children.find(m=>m.castShadow)
  assert.notEqual(shell.material,doors.material)
  assert.equal(shell.material.onBeforeCompile,doors.material.onBeforeCompile)
})

test('the active campus fleet matches the timetable after trips rotate through the exchange',()=>{
  const {engine,eye,scene,update}=setup()
  let peak=0
  for(let t=0;t<86400;t+=89){
    const frames=engine.active(t)
    update(frames,eye)
    const expected=frames.filter(f=>Math.hypot(...f.p)<=620&&f.opacity>.03)
    const visible=scene.children.filter(m=>m.isGroup&&m.name&&m.visible)
    assert.equal(visible.length,expected.length)
    for(const f of expected){
      const bus=visible.find(m=>m.position.x===f.p[0]&&m.position.z===f.p[1]&&m.name.startsWith(f.trip.route+' '))
      assert.ok(bus,'route '+f.trip.route+' at '+t)
    }
    peak=Math.max(peak,expected.length)
  }
  assert.ok(peak>=5)
})

test('stopped trips reuse terrain and instance data, including after a nearby bus disappears',()=>{
  const state=setup(),{eye,scene,update}=state
  function trip(route,x){
    const name=westSchedule.names.findIndex(caption=>caption.startsWith(route+' '))
    return {trip:{route,name},p:[x,2],forward:[0,1],yaw:0,opacity:1,stop:true,remain:10}
  }
  const regular=trip('84',10),rapid=trip('R4',20)
  update([rapid,regular],eye)
  const bus=scene.children.find(m=>m.name.startsWith('84 '))
  const doors=bus.children.find(m=>m.isInstancedMesh)
  assert.equal(doors.count,4)
  const samples=state.samples,version=doors.instanceMatrix.version
  update([regular],eye)
  assert.equal(bus.parent,scene)
  assert.equal(state.samples,samples)
  assert.equal(doors.instanceMatrix.version,version)
  regular.remain=0
  update([regular],eye)
  assert.ok(doors.instanceMatrix.version>version)
  assert.equal(state.samples,samples)
  update([],eye)
  assert.equal(bus.parent,null)
  update([trip('44',12)],eye)
  assert.equal(bus.parent,scene)
  assert.ok(bus.name.startsWith('44 '))
  assert.equal(bus.children.filter(m=>m.material.name.startsWith('44')).length,3)
  assert.equal(state.samples,samples+2)
})

// Opt-in CPU microbenchmark. The renderer does its own frustum culling,
// so these are maximum visible draw counts, excluding shadow passes.
if(process.env.TRANSIT_BENCH){
  const sample=setup(),{engine,eye,scene,update}=sample
  const original=T.Object3D.prototype.clone
  let clones=0
  T.Object3D.prototype.clone=function(...args){clones++;return original.apply(this,args)}
  try{
    const run=(start,rate,n)=>{
      const before=sample.samples,prior=clones
      let maxDraw=0,peak=0
      const timings=[]
      for(let i=0;i<n;i++){
        const stamp=performance.now()
        const frames=engine.active(start+i*rate/60)
        update(frames,eye)
        scene.updateMatrixWorld()
        timings.push(performance.now()-stamp)
        if(i%10===0){
          const {draws,triangles}=drawCounts(scene)
          maxDraw=Math.max(maxDraw,draws);peak=Math.max(peak,triangles)
        }
      }
      timings.sort((a,b)=>a-b)
      const us=q=>Math.round(timings[Math.floor(q*n)]*1000)
      return {rate,n,clones:clones-prior,ground:sample.samples-before,maxDraw,peak,p50us:us(.5),p99us:us(.99),p999us:us(.999)}
    }
    console.log('first 30min accelerated',run(43200,60,1800))
    console.log('normal',run(43200,1,18000))
    console.log('accelerated',run(43200,60,18000))
  }finally{T.Object3D.prototype.clone=original}
}
