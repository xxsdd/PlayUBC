import {route} from './route.mjs'
import assert from 'node:assert/strict'
const walk=([x,y])=>!(x>=4&&x<=8&&y<5&&y>-5)
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
let it=route([0,0],[15,0],walk,dist),r
do r=it.next();while(!r.done)
assert.deepEqual(r.value.at(-1),[15,0])
assert(r.value.every(walk))
console.log('Detour passed')
