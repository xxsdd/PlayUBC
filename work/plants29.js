import {rushYear,rushStyle} from './terrace-flora.js'
import taxa from './taxa29.json' with {type:'json'}
import links from './links29.json' with {type:'json'}
import {treeYear,cycle,ramp} from './phenology28.js'
export const named=new Map()
for(const m of taxa)if(!named.has(m.species)||m.label===m.species)named.set(m.species,m)
const unknown=(deciduous,kind)=>({...named.get(deciduous?'Ulmus americana':'Tsuga heterophylla'),kind,species:'Unidentified',label:'',rank:'unresolved',season:null,leaf:deciduous?'oval':'needle',habit:deciduous?'deciduous':'evergreen conifer'})
const generic=[unknown(true,1),unknown(false,2)]
export const excluded=i=>links[i]===false
export function survey(i){const r=links[i];return r&&r[0]>=0?taxa[r[0]]:null}
export const phaseAt=(x,z)=>(x*31+z*17)%6
export const stateAt=(m,x,z)=>treeYear(m,cycle.day,phaseAt(x,z))
export function stand(x,z,h){
 // Relative moisture, forest opening and exposure are procedural proxies.
 // Shared neighbouring patches prevent a one-tree checkerboard.
 const wet=Math.sin(.045*x+.022*z)*.45+Math.cos(.051*z-.027*x)*.55
 const gap=.5+.5*Math.cos(.022*x+.007*z)*Math.sin(.032*z)
 const v=Math.sin(x*148.3+z*71.1)*27129.45,u=v-Math.floor(v)
 const n=gap>.65&&h<25&&u<.47?(wet>.09?'Alnus rubra':'Acer macrophyllum'):
  h<14&&u<.26?(wet>0?'Acer circinatum':'Acer macrophyllum'):
  wet>.36?(u<.47?'Thuja plicata':u<.82?'Tsuga heterophylla':u<.93?'Pseudotsuga menziesii':'Alnus rubra'):
  wet<-.52?(u<.69?'Pseudotsuga menziesii':u<.86?'Arbutus menziesii':'Tsuga heterophylla'):
  u<.35?'Tsuga heterophylla':u<.63?'Pseudotsuga menziesii':u<.86?'Thuja plicata':'Acer macrophyllum'
 return named.get(n)
}
const grid=new Map(),tiles=[]
export function plantAt(x,z,profile,source='Landscape estimate',common='',id='',record=null){
 if(!profile||!Number.isFinite(x+z))return
 const key=Math.floor(x/12)*4096+Math.floor(z/12)
 if(!grid.has(key))grid.set(key,new Map())
 const t={x,z,profile,source:profile.source||source,common,id,record}
 if(Number.isFinite(profile.kind))t.trunk=.17
 grid.get(key).set(profile.species+'@'+x.toFixed(2)+','+z.toFixed(2),t)
 return t
}
export function resetBeds(){tiles.length=0}
export function bedAt(x,z,profile){tiles.push({x,z,profile,source:'Planting bed estimate'})}
export function nearest(x,z){
 const hit=[]
 function visit(t){
  const d=Math.hypot(t.x-x,t.z-z)
  if(d<6)hit.push({t,d})
 }
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)grid.get((Math.floor(x/12)+i)*4096+Math.floor(z/12)+j)?.forEach(visit)
 tiles.forEach(visit);hit.sort((a,b)=>a.d-b.d)
 const unique=new Set()
 return hit.filter(({t})=>{
  const k=(t.profile.label||t.profile.species)+'|'+t.source
  if(unique.has(k))return false
  unique.add(k);return true
 })
}
export function attach(t,i,profile,source){
 const row=links[i],m=profile||survey(i)
 const fallback=generic[+(row?.[3]==='Evergreen'||row?.[3]!=='Deciduous'&&[2,6,7].includes(t.kind))]
 const known=m&&m.habit!=='unknown'
 t.profile=known?m:fallback
 if(known&&!t.oak)t.kind=m.kind
 else if(!known&&!t.oak){
  if(fallback===generic[0]&&[2,3,6,7].includes(t.kind))t.kind=1
  else if(fallback===generic[1]&&![2,6,7].includes(t.kind))t.kind=2
 }
 const origin=source||(row?.[3]==='common'?'Common name · inferred':!known?'Unidentified · model habit':m.rank==='review'?'Survey · needs review':m.rank==='genus'?'Survey · genus only':'Campus tree inventory')
 const pin=plantAt(t.x,t.z,t.profile,origin,row?.[2]||m?.common,row?.[1],t.record)
 if(pin)pin.trunk=Math.min(.82,Math.max(.095,t.dbh*.5||t.h*.014||.17))
 return t
}
const make=(species,common,habit,bud,drop,bloom=0,window=14,petal='fff1dd',extra={})=>({species,common,habit,bud,drop,bloom,window,petal,...extra})
export const plants={
 salal:make('Gaultheria shallon','Salal','evergreen shrub',0,0,150,26,'ffe1e4',{display:.23}),
 fern:make('Polystichum munitum','Sword fern','evergreen groundcover',0,0),
 box:make('Buxus sempervirens','Boxwood','evergreen shrub',0,0),
 rhodo:make('Rhododendron macrophyllum','Pacific rhododendron','evergreen shrub',0,0,154,23,'f2a5c6'),
 privet:make('Ligustrum ovalifolium','Oval-leaved privet','semi-evergreen',92,324,172,16,'fffcea',{display:.35}),
 dogwood:make('Cornus sericea','Red-osier dogwood','deciduous shrub',90,300,147,21,'fffde9',{display:.44}),
 hydrangea:make('Hydrangea macrophylla','Bigleaf hydrangea','deciduous shrub',97,310,203,48,'a2b8ef'),
 hosta:make('Hosta spp.','Hosta','perennial groundcover',105,290,199,21,'dbcfff'),
 rose:make('Rosa spp.','Garden rose','deciduous shrub',75,329,167,26,'e73561',{rose:true}),
 boston:make('Parthenocissus tricuspidata','Boston ivy','deciduous vine',112,307),
 ivy:make('Hedera helix','English ivy','evergreen vine',0,0),
 wisteria:make('Wisteria spp.','Wisteria','deciduous vine',112,306,128,17,'bc9cea'),
 climber:make('Rosa spp. (climbing)','Climbing rose','deciduous vine',78,322,171,24,'fb7e9e',{second:232}),
 grape:make('Vitis spp.','Grapevine','deciduous vine',121,308),
 heather:make('Calluna vulgaris','Heather','evergreen shrub',0,0,232,35,'d281b9')
}
export function shrubAt(x,z){
 const patch=Math.sin(Math.floor(x/6)*32.3+Math.floor(z/6)*14.1)*2765
 const u=patch-Math.floor(patch)
 if(x< -760||z< -510)return u<.50?plants.salal:u<.82?plants.fern:plants.dogwood
 return u<.14?plants.salal:u<.30?plants.box:u<.44?plants.rhodo:u<.56?plants.privet:u<.73?plants.dogwood:u<.86?plants.hydrangea:u<.94?plants.fern:plants.hosta
}
export const springFlush=(day)=>ramp(80,113,day)*ramp(159,118,day)
// Positive yaw is to the player's left in the campus coordinate system.
export function direction(dx,dz,yaw){
 if(Math.hypot(dx,dz)<.4)return 'Here'
 const octant=Math.round((Math.atan2(dx,dz)-yaw)*4/Math.PI)
 return ['Ahead','Ahead left','Left','Behind left','Behind','Behind right','Right','Ahead right'][(octant%8+8)%8]
}
export function quietSeason(m,x,z,env=cycle){
 if(!m.season||m.season==='blossom'||!m.seasonDay)return ''
 const offset=env.shift*(m.heat??1)
 const delta=env.day+phaseAt(x,z)+(m.seasonDay>218?-.45*offset:offset)-m.seasonDay
 const radius=Math.abs(delta)
 if(Math.min(radius,Math.abs(365.25-radius))>m.seasonWindow)return ''
 return {pollen:'Pollen season',catkins:'Catkin season','small flowers':'Small flowers in season','enclosed flowers':'Enclosed flowers in season'}[m.season]||''
}
export function stage(m,x,z){
 if(m.culm)return rushYear(phaseAt(x,z)).stage
 const [,fall,,drop,bud,leaf,dry,open]=stateAt(m,x,z)
 if(open>.04)return open>.73?'Full bloom':open>.32?'Flowering':drop>.35?'Fading flowers':'First flowers'
 if(drop>.1)return 'Petal fall'
 if(bud>.18&&leaf<.35)return 'Bud break'
 if(!m.bud)return springFlush(cycle.spring)>.4?'New growth':'Evergreen foliage'
 if(leaf<.01)return dry>.005?'Dormant · dry leaf remnants':'Dormant · bare'
 if(fall>.3&&leaf<.81)return m.habit==='semi-evergreen'?'Partial leaf retention':'Leaf fall'
 if(fall>.15)return 'Autumn colour'
 if(leaf<.78)return 'Leaf expansion'
 return cycle.dry>.75?'In leaf · dry spell':'In leaf'
}
plants.azalea=make('Rhododendron spp.','Evergreen azalea','evergreen shrub',0,0,129,18,'fc91bf')
plants.yellow=make('Rudbeckia spp.','Black-eyed Susan','perennial groundcover',108,300,222,48,'f7c338')
plants.rush=make('Juncus spp.','Rush','perennial groundcover',78,333,0,14,'ffffff',{straw:true})
plants.grass=make('Poaceae','Ornamental grass','perennial groundcover',81,324,0,14,'ffffff',{straw:true})
// Named shrubs, vine mats and hand-built foliage reuse the same season function.
export function foliageState(m,x,z,part='leaf'){
 if(m.culm)return rushStyle(phaseAt(x,z),part)
 const [growth,fall,flower,,bud,leaf,dry]=stateAt(m,x,z)
 if(part==='petalSpray')return [growth,.32+flower*.68+.36*fall,.67+.33*flower,.25+.75*flower]
 if(part==='flower')return [flower,1,1,1]
 const straw=m.straw?1-leaf:0,stress=cycle.dry*(m.water??1)
 const scale=m.straw?.43+.57*leaf:Math.max(leaf,bud*.1,dry)
 const colour=fall||dry>0?Math.max(fall,dry>0?1:0):0
 const red=m.redTwig||m===plants.boston||m===plants.dogwood||m.leaf==='lace'
 return [scale,1+colour*(red?3.7:2.25)+stress*.22+straw*.36,1-colour*(red?.80:.30)-stress*.21+.12*springFlush(cycle.spring)-straw*.25,1-colour*.62-stress*.16]
}
export function markPlant(g,m,point,part='leaf',base=point,show=true){
 if(show)plantAt(base[0],base[2],m,'Landscape estimate',m.common)
 g.cycle?.(m,point,part,base)
}
// Test and offline QA entry point. Omitted from production by tree shaking.
export function indexedPlants(){return Array.from(grid.values()).flatMap(c=>[...c.values()])}
export const leafFall={amount:0}
export function localFall(near){
 let weight=0
 if(cycle.day>224)for(const t of near){
  if(t.ds>32*32)break
  if(!t.profile.bud)continue
  const [,fall,,,,leaf]=stateAt(t.profile,t.x,t.z)
  weight+=fall*4*leaf*(1-leaf)*(1-Math.sqrt(t.ds)/32)
 }
 leafFall.amount=Math.min(1,weight*.49)
}

// Query trunk cylinders in the existing planting grid using the rendered pins.
export function clearTrunks(x,z,s,c){
 for(let i=Math.floor((x-3.3)/12);i<=Math.floor((x+3.3)/12);i++)
 for(let j=Math.floor((z-3.3)/12);j<=Math.floor((z+3.3)/12);j++){
  const cell=grid.get(i*4096+j)
  if(!cell)continue
  for(const t of cell.values())if(t.trunk){
   const dx=t.x-x,dz=t.z-z,u=dx*s+dz*c,v=dx*c-dz*s
   const d=u-Math.max(-.82,Math.min(1.76,u))
   if(d*d+v*v<(t.trunk+.46)**2)return false
  }
 }
 return true
}
