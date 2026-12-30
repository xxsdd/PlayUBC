import test from 'node:test'
import assert from 'node:assert/strict'
import {climate,treeYear,cycle} from './phenology28.js'
import {rushYear,rushStyle,bulrush,banks} from './terrace-flora.js'
import {foliageState,stage} from './plants29.js'
import {bindBed} from './beds28.js'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const date=s=>new Date('2026-'+s+'T20:00:00Z')
const december=climate(date('12-30')),june=climate(date('06-20'))
test('wetland perennial: dormant roots, spring shoots, summer spikelets, autumn senescence',()=>{
 const jan=rushYear(0,climate(date('01-04'))),dec=rushYear(0,december),apr=rushYear(0,climate(date('04-04'))),jun=rushYear(0,june),oct=rushYear(0,climate(date('10-20')))
 for(const c of [dec,jan]){assert.equal(c.stems,0);assert.equal(c.green,0);assert.equal(c.straw,1);assert.equal(c.heads,0);assert.match(c.stage,/Dormant/)}
 assert.ok(apr.stems>0&&apr.stems<.5&&apr.straw>0)
 assert.equal(jun.stems,1);assert.equal(jun.heads,1);assert.equal(jun.green,1);assert.equal(jun.straw,0)
 assert.ok(oct.green<.35&&oct.straw>0)
 for(let day=1;day<=366;day++){
  const r=rushYear(0,{...june,day})
  for(const k of ['stems','green','heads','seed','straw'])assert.ok(r[k]>=0&&r[k]<=1)
 }
 assert.ok(rushYear(0,{...climate(date('04-04')),shift:8}).stems>rushYear(0,{...climate(date('04-04')),shift:-8}).stems)
})
test('seven bank taxa retain only the evergreen leaves in late December; flowers vary individually',()=>{
 assert.equal(banks.length,7)
 for(const m of banks){
  assert.ok(m.calendar)
  const w=treeYear(m,december.day,0,december)
  assert.equal(w[0],m.bud?0:1,m.species)
  assert.equal(w[2],0)
  assert.ok(treeYear(m,m.bloom,0,{...june,shift:0})[2]>.3,m.species)
 }
 assert.equal(banks.filter(x=>x.redTwig).length,2)
 assert.equal(banks.filter(x=>!x.bud).length,1)
 assert.ok(treeYear(banks[3],99,0,{...june,shift:0})[2]>treeYear(banks[1],99,0,{...june,shift:0})[2])
})
test('geometry and identification share the same seasonal state, including a live date change',()=>{
 const old={...cycle}
 try{
  Object.assign(cycle,december)
  assert.match(stage(bulrush,0,0),/Dormant/)
  assert.equal(foliageState(bulrush,0,0,'culm')[0],0)
  assert.equal(foliageState(bulrush,0,0,'straw')[0],1)
  const geo={attributes:{position:{array:[0,1,0,0,1,0]},color:{array:[1,1,1,1,1,1]}},addEventListener(){}}
  bindBed(geo,[{start:0,end:1,tag:[bulrush,[0,0,0],'culm',[0,0,0]]},{start:1,end:2,tag:[bulrush,[0,0,0],'straw',[0,0,0]]}])
  assert.deepEqual(geo.attributes.position.array,[0,0,0,0,1,0])
  Object.assign(cycle,june)
  assert.equal(foliageState(bulrush,0,0,'culm')[0],1)
  assert.equal(foliageState(bulrush,0,0,'straw')[0],0)
 }finally{Object.assign(cycle,old)}
})
test('actual terrace plan registers all eight taxa with safe placement and source labels',()=>{
 const {terracePlanting,beds,uv,inlet,crossing,nearest,indexedPlants}=require('../qa/course.cjs')
 let tag=null,shapes=0
 const g={cycle:(...args)=>tag=args.length?args:null,tri:p=>{assert.ok(p.flat().every(Number.isFinite));shapes++},quad:p=>{assert.ok(p.flat().every(Number.isFinite));shapes++},beam:()=>{}}
 for(const [l,r,n] of beds){const w=(r-l)/n;for(let j=0;j<n;j++)for(const s of [-1,1])terracePlanting(g,l+j*w,w,j,s,0)}
 const rows=indexedPlants().filter(t=>t.profile.source?.startsWith('UBC 2018'))
 assert.ok(rows.length>1000&&shapes>10000);assert.equal(tag,null)
 const totals={}
 for(const t of rows){
  const [u,v]=uv([t.x,t.z]),d=Math.abs(v-inlet(u))
  assert.ok(Math.abs(u-crossing(v))>=2.37)
  assert.ok(t.profile.culm?d<=2.06:d>=2.46&&d<=2.64)
  assert.match(t.source,/modelled location/)
  totals[t.profile.common]=(totals[t.profile.common]||0)+1
 }
 assert.equal(Object.keys(totals).length,8)
 const first=rows.find(t=>t.profile.culm)
 assert.ok(nearest(first.x,first.z).some(r=>r.t.profile.culm))
 console.log('Water-terrace model groups:',totals)
})
