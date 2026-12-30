import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {plants,attach,named,shrubAt,stand,foliageState,stage,survey,nearest,direction,quietSeason} from './plants29.js'
import {cycle,climate,treeYear} from './phenology28.js'
import {bindBed,bindInstances,updateBeds} from './beds28.js'
import * as T from 'three'
const read=k=>JSON.parse(readFileSync(new URL(k+'.json',import.meta.url)))
const all=read('taxa29'),links=read('links29'),date=s=>new Date('2026-'+s+'T20:00:00Z')
const set=s=>Object.assign(cycle,climate(date(s),[]))
test('taxonomy coverage, case and spelling variants, protected records',()=>{
 assert.equal(all.length,501);assert.equal(links.length,9324)
 assert.equal(all.filter(t=>t.rank==='unresolved').length,7)
 assert.equal(links.filter((r,i)=>survey(i)?.species==='Ginkgo biloba').length,49)
 for(const m of all){
  if(m.rank==='unresolved')continue
  assert.ok(m.kind&&m.leaf&&+m.density&&m.species&&m.habit&&m.bud>=0&&m.drop>=0)
  if(m.habit.startsWith('evergreen'))assert.equal(m.bud,0)
  if(m.habit.startsWith('deciduous'))assert.ok(m.bud>0&&m.drop>m.bud&&![2,3,6,7].includes(m.kind),m.label)
 }
})
test('every labelled model, all days and extreme weather inputs are bounded',()=>{
 for(const m of [...all,...Object.values(plants)])for(const shift of [-11,11])for(let i=1;i<=366;i++){
  const env={...cycle,shift,dry:shift>0?1:0,frost:shift<0?1:0}
  const a=treeYear(m,i,shift/2,env)
  if(!a.every(v=>v>=0&&v<=1))assert.fail(m.species+' on day '+i+' '+a)
  if(m.habit.startsWith('deciduous')&&(i<16||i>353))assert.equal(a[5],0,m.species)
 }
})
test('winter exceptions are botanical, not silhouette classes',()=>{
 set('12-23')
 for(const k of ['Ginkgo biloba','Acer rubrum','Ulmus americana','Larix decidua','Taxodium ascendens','Metasequoia glyptostroboides','Pseudolarix amabilis','Acer palmatum']){
  assert.equal(treeYear(named.get(k),cycle.day)[0],0,k)
 }
 for(const k of ['Quercus ilex','Quercus myrsinifolia','Magnolia grandiflora','Prunus lusitanica','Thuja plicata'])assert.ok(treeYear(named.get(k),cycle.day)[5]>.92,k)
 assert.equal(treeYear(named.get('Ginkgo biloba'),110)[2],0)
 for(const k of ['boston','wisteria','climber','rose','dogwood','hosta','hydrangea'])assert.equal(foliageState(plants[k],0,0)[0],0)
 for(const k of ['salal','fern','ivy','box'])assert.equal(foliageState(plants[k],0,0)[0],1)
 const before=foliageState(plants.privet,0,0)[0];cycle.frost=1
 assert.ok(before>foliageState(plants.privet,0,0)[0])
 assert.match(stage(plants.boston,1,1),/Dormant/)
})
test('independent spring, summer, winter flowering windows and climate response',()=>{
 set('04-06')
 const cherry=all.find(p=>p.label.includes('Akebono')),late=named.get('Prunus serrulata'),winter=named.get('Hamamelis mollis')
 assert.ok(treeYear(cherry,96)[2]>.95&&treeYear(late,96)[2]===0)
 assert.equal(treeYear(winter,44)[2],1)
 assert.equal(treeYear(plants.wisteria,128)[2],1)
 assert.equal(treeYear(plants.climber,171)[2],1)
 const warm={...cycle,shift:8},cold={...cycle,shift:-8}
 assert.ok(treeYear(cherry,86,0,warm)[2]>treeYear(cherry,86,0,cold)[2])
 assert.ok(treeYear(cherry,104,0,warm)[2]<treeYear(cherry,104,0,cold)[2])
 assert.equal(treeYear(named.get('Prunus lusitanica'),167)[2],1)
})
test('repeated winter to summer changes restore anchored mats and fixed instance transforms',()=>{
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),2)
 for(let i=0;i<2;i++){mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(i,2,3));mesh.setColorAt(i,new T.Color())}
 set('12-23');bindInstances(mesh,(i,x,z)=>[i?plants.ivy:plants.boston,x,z])
 const a=mesh.instanceMatrix.array
 const g={attributes:{position:{array:[1,1,1]},color:{array:[1,1,1]}},addEventListener(){}}
 bindBed(g,[{start:0,end:1,tag:[plants.boston,[0,0,0],'leaf',[0,0,0]]}])
 for(let i=0;i<3;i++){
  assert.equal(a[0],0);assert.equal(a[16],1);assert.equal(a[14],3)
  assert.deepEqual(g.attributes.position.array,[0,0,0])
  set('06-20');updateBeds();assert.equal(a[0],1);assert.deepEqual(g.attributes.position.array,[1,1,1])
  set('12-23');updateBeds()
 }
 mesh.dispose()
})
test('flowering and pollen windows retain evidence limits without generating spurious petal canopies',()=>{
 for(const t of all){
  if(['review','unresolved'].includes(t.rank)){assert.ok(!t.season);continue}
  assert.ok(t.seasonDay>0&&t.seasonDay<=366&&t.seasonWindow>0,t.label)
  assert.ok(['genus','species','cultivar'].includes(t.seasonBasis))
  if(t.season==='blossom'){assert.equal(t.seasonDay,t.bloom);continue}
  assert.ok(quietSeason(t,0,0,{day:t.seasonDay,shift:0}))
  assert.equal(treeYear(t,t.seasonDay)[2],0)
  assert.equal(treeYear(t,t.seasonDay)[3],0)
 }
 const g=named.get('Ginkgo biloba')
 assert.equal(quietSeason(g,0,0,{day:118,shift:0}),'Pollen season')
 assert.equal(quietSeason(g,0,0,{day:355,shift:0}),'')
 assert.equal(quietSeason(named.get('Garrya elliptica'),0,0,{day:360,shift:0}),'Catkin season')
})
test('plant bearings rotate with the view including across north and near the trunk',()=>{
 assert.equal(direction(0,2,0),'Ahead')
 assert.equal(direction(-2,0,0),'Right')
 assert.equal(direction(-2,0,Math.PI/2),'Behind')
 assert.equal(direction(2,-2,-Math.PI),'Ahead right')
 assert.equal(direction(.1,-.1,0),'Here')
})
test('forest patches are deterministic, mixed and independent of player location',()=>{
 const n=new Set()
 for(let x=-1000;x<1000;x+=9)for(let z=-400;z<400;z+=16){
  const m=stand(x,z,13);assert.equal(stand(x,z,13),m);n.add(m.species)
 }
 for(const k of ['Alnus rubra','Acer macrophyllum','Thuja plicata','Pseudotsuga menziesii','Tsuga heterophylla'])assert.ok(n.has(k))
})
const bundle=buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:
    "export {indexedPlants,nearest} from './plants29.js';export {cycle,climate} from './phenology28.js';export {campusTrees} from './campus-trees.js';export {lightingBudget} from './lighting-budget.js';"+
    "export {turfMaterial,nearbyBlades} from './turf.js';export {Scene,Vector3,TextureLoader,MeshStandardMaterial} from 'three';"},
  bundle:true,platform:'node',format:'cjs',write:false,loader:{'.png':'empty','.jpg':'empty','.bin':'binary'}
});
const pen=new Proxy({getImageData:()=>({data:[255,0,0,255]})},{get:(o,k)=>o[k]??(()=>pen)});
const doc={documentElement:{dataset:{previewDate:'2026-06-15'}},
  createElement:()=>({getContext:()=>pen}),createElementNS:()=>({addEventListener(){}})};
const mod={exports:{}};
new Function('module','document','location',bundle.outputFiles[0].text)(mod,doc,{search:''});
test('actual campus registration and GPU attributes at both distances',()=>{
 const {campusTrees,Scene,Vector3,indexedPlants,nearest,cycle,climate}=mod.exports
 const scene=new Scene(),groups=[]
 const update=campusTrees(scene,{add:meshes=>groups.push(meshes)})
 const sites=indexedPlants(),gs=sites.filter(t=>t.profile.species==='Ginkgo biloba')
 const counts={}
 for(const t of sites)counts[t.source]=(counts[t.source]||0)+1
 console.log('Tree registry',sites.length,counts,'Ginkgo',gs.length)
 assert.equal(gs.length,49)
 const g=gs.find(t=>t.id==='2979')
 assert.ok(g);assert.equal(nearest(g.x,g.z)[0].t.id,'2979')
 let sec=0
 function render(when,distance,target){
  Object.assign(cycle,climate(date(when),[]))
  update(new Vector3(target.x+distance,91,target.z),false,sec+=2)
  for(const batch of groups){
   const m=batch.at(-1),mx=m.instanceMatrix.array,attr=m.geometry.attributes.botany
   if(!attr)continue
   for(let i=0;i<m.count;i++)if(Math.hypot(mx[16*i+12]-target.x,mx[16*i+14]-target.z)<.001){
    assert.equal(batch.length,distance>200?1:2)
    return [attr.getX(i),attr.getY(i),attr.getZ(i)]
   }
  }
  assert.fail('Tree missing at '+distance+' m')
 }
 const flower=sites.find(t=>t.profile.label?.includes('Akebono'))
 for(const d of [5,215]){
  assert.deepEqual(render('12-23',d,g),[-1,0,0])
  const summer=render('06-20',d,g);assert.ok(summer[1]>.5&&summer[0]===6)
  assert.ok(render('04-06',d,flower)[2]>.35)
  assert.equal(render('12-23',d,flower)[2],0)
 }
})
