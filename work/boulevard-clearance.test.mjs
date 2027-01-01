import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {crossings,crossingPosts,masts,islandGuards,rampDrop} from './boulevard-clearance.js'
import {outbound as r,xy} from './boulevard-plan.js'
import {plantingSite} from './street-planting.js'

// Exercise the real renderer's primitives, not a second set of crosswalk dimensions.
const read=name=>readFileSync(new URL(name,import.meta.url))
const input=read('boulevard-landmarks.js')+
  "\nexport {trolleyLoop};export {world,ground,canWalk,rideRoom,inside} from './simulation.js';"
const bundle=buildSync({stdin:{contents:input,resolveDir:fileURLToPath(new URL('.',import.meta.url))},
  bundle:true,platform:'node',format:'cjs',write:false,loader:{'.bin':'binary','.png':'empty','.jpg':'empty'}})
const mod={exports:{}}
new Function('module',bundle.outputFiles[0].text)(mod)
const {world,ground,canWalk,rideRoom,inside,trolleyLoop}=mod.exports
const quads=[],bases=[]
trolleyLoop({ground,sign(){},beam(){},quad:q=>quads.push(q),box:([x,y,z],[w,h,d],colour,mat,a)=>{
  if(y-h/2-ground(x,z)<.5)bases.push([x,z,w,d,a])
}})

// Decode the same 8 cm survey rings, including holes and paint order.
const raw=read('site-surfaces.bin')
let offset=0
const word=()=>{offset+=2;return raw.readUInt16LE(offset-2)}
const shapes=[]
while(offset<raw.length){
  const type=word()
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
  const rings=Array.from({length:word()},()=>Array.from({length:word()},()=>{
    const x=world.terrain.x+word()*.08,z=world.terrain.z+word()*.08
    x0=Math.min(x,x0);x1=Math.max(x,x1);z0=Math.min(z,z0);z1=Math.max(z,z1)
    return [x,z]
  }))
  shapes.unshift({type,x0,x1,z0,z1,rings})
}
function site([x,z]){
  return shapes.find(s=>x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1&&
    s.rings.reduce((hit,ring)=>hit!==inside([x,z],ring),false))?.type??0
}
test('ten zebra runs end inside the surveyed asphalt on both carriageways',()=>{
  assert.equal(crossings.length,5)
  assert.equal(quads.length,80*4)
  for(const q of quads)for(const [x,y,z] of q){
    assert.ok(site([x,z])>=6)
    assert.ok(Math.abs(y-ground(x,z)-.024)<.001)
  }
})
test('guards and wire supports stay on the verge, including the island tip',()=>{
  assert.equal(crossingPosts.length,20)
  assert.equal(masts.length,5)
  for(const p of [masts[0],...islandGuards])assert.equal(site(r.at(...p)),1)
  for(const [x,z,w,d,a] of bases)for(const l of [-w/2,0,w/2])for(const h of [-d/2,0,d/2]){
    const p=[x+Math.cos(a)*l+Math.sin(a)*h,z-Math.sin(a)*l+Math.cos(a)*h]
    assert.ok(site(p)<6,'road fixture '+p)
  }
})
test('both approaches, both lanes and each median remain passable',()=>{
  for(const [t] of crossings){
    for(let d=-22.8;d<=5;d+=.1){
      for(const dx of [-1.35,0,1.35])assert.ok(canWalk(r.at(t+dx,d)))
      assert.ok(rideRoom(r.at(t,d),Math.sin(r.angle),Math.cos(r.angle)))
      assert.ok(rampDrop(...r.at(t,d))>.11)
    }
  }
  for(const q of [[-254.117,399.728],[-242.83,478.59]])assert.ok(canWalk(xy(...q)))
  for(const q of [[-254.9,404.95],[-241.65,481.04]])assert.ok(!canWalk(xy(...q)))
})
test('the six Wesbrook saplings and the first crossing tree are in planted soil',()=>{
  for(let j=0;j<6;j++){
    const point=plantingSite(...xy(-203.89+j*8.913,132.539+j*2.506))
    assert.equal(site(point),3)
    assert.ok(canWalk(point))
  }
  const relocated=plantingSite(...world.trees[5719])
  assert.equal(site(relocated),3)
  assert.ok(Math.hypot(...relocated.map((a,i)=>a-r.at(crossings[0][0],-20.45)[i]))>3)
})
