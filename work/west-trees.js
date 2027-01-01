import {plantAt,named,shrubAt,foliageState,phaseAt} from './plants29.js'
import {cycleKey,cycle,treeYear} from './phenology28.js'
import * as THREE from 'three';
import {surveyMaps} from './surface23.js';
import {lightingBudget} from './lighting-budget.js';
// A shared set of branching saplings. Vertex shading prevents dark leaf backs.
function streetGrove(T){
 const roots=new Map(),hedges=new Map(),variants=[],types=[]
 let dirty=true,stage
 const leafState=[],tint29=new T.Color()
 function plant(x,y,z,seed,sourceX=x,sourceZ=z){
  const m=named.get(Math.abs(Math.sin(sourceX*.09+sourceZ*.14))<.34?'Acer rubrum':'Acer platanoides')
  plantAt(x,z,m,'Street planting estimate')
  roots.set(x.toFixed(2)+','+z.toFixed(2),[x,y,z,seed,m])
  dirty=true
 }
 function hedge(x,y,z,r,h,k,m=shrubAt(x,z)){
  plantAt(x,z,m)
  hedges.set(x.toFixed(2)+','+z.toFixed(2),[x,y,z,r,h,k,m])
  dirty=true
 }
 const random=s=>()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
 function crownMap(){
  const c=document.createElement('canvas');c.width=c.height=384
  const p=c.getContext('2d'),rng=random(151)
  // A tapered stem with paired leaves and open notches between the tips.
  // Keep negative space at the edge instead of stamping a solid oval.
  for(let i=0;i<16;i++){
   const x0=192+48*(rng()-.5),y0=339-rng()*76
   const a=(i-7.5)*.175+.16*(rng()-.5)
   const length=(.74+.26*rng())*Math.min((y0-24)/Math.cos(a),146/Math.abs(Math.sin(a)))
   const dx=Math.sin(a)*length,dy=-Math.cos(a)*length
   p.beginPath();p.moveTo(x0,y0);p.lineTo(x0+dx,y0+dy)
   p.strokeStyle='#8f8860';p.lineWidth=2.1;p.stroke()
   for(let j=0;j<13;j++){
    const t=.08+.9*(j+rng())/13,side=j%2?1:-1
    p.save();p.translate(x0+dx*t,y0+dy*t)
    p.rotate(a-1.57+side*(.52+rng()*.82))
    p.scale(.66+rng()*.49,.42+rng()*.64)
    p.fillStyle=['#d3dbbd','#fffef1','#d7dfce','#adbc9e','#eff4c9'][j%5]
    p.beginPath();p.moveTo(0,0);p.bezierCurveTo(8,-13,23,-15,40,0);p.bezierCurveTo(21,8,8,14,0,0);p.fill()
    p.fillStyle='#34482152';p.beginPath();p.moveTo(0,0);p.lineTo(40,0);p.bezierCurveTo(21,8,8,14,0,0);p.fill()
    p.strokeStyle='#f6f7d56b';p.lineWidth=.9;p.beginPath();p.moveTo(0,0);p.lineTo(33,0);p.stroke();p.restore()
   }
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
 }
 let leaves,wood
 function make(idx,far=false){
  if(!leaves){
   leaves=new T.MeshLambertMaterial({map:crownMap(),alphaTest:.26,alphaToCoverage:true,side:T.DoubleSide,vertexColors:true})
   // Each spray represents a volume of leaves lit from above on both sides.
   leaves.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal *= faceDirection;')}
   // Reuse the campus scan; the same geometry also works in asset-free previews.
   wood=new T.MeshStandardMaterial({color:'#735f4c',vertexColors:true,roughness:.91})
   const bark=surveyMaps('maple')
   // surveyMaps starts with neutral texels and uploads the scan in place.
   // Bind both channels before warm-up to avoid a new program on first entry.
   if(bark){
    wood.map=bark.color;wood.normalMap=bark.relief;wood.normalScale.set(.62,.62)
    wood.color.set('#e0d6c5')
   }
  }
  const rng=random(27589+idx*751)
  function batch(){
   const pts=[],cols=[],uv=[],ids=[],norm=[]
   function vertex(x,y,z,c,s,t,n){pts.push(x,y,z);cols.push(c.r,c.g,c.b);uv.push(s,t);if(n)norm.push(...n);return pts.length/3-1}
   function quad(a,b,c,d){ids.push(a,b,d,b,c,d)}
   function build(){
    const geo=new T.BufferGeometry()
    for(const [name,val,k] of [['position',pts,3],['color',cols,3],['uv',uv,2],['normal',norm,3]])if(val.length)geo.setAttribute(name,new T.Float32BufferAttribute(val,k))
    geo.setIndex(ids);if(!norm.length)geo.computeVertexNormals()
    return geo
   }
   return {vertex,quad,build}
  }
  const bark=batch(),sprays=batch(),tips=batch()
  function branch(a,b,r,R,N=5){
   if(far&&r<.04)return
   if(far)N=4
   const axis=new T.Vector3(...b).sub(new T.Vector3(...a)),length=axis.length()
   axis.normalize()
   const u=new T.Vector3(0,0,1).cross(axis).normalize(),v=axis.clone().cross(u)
   const col=new T.Color(['#faeddb','#decdbb','#f6f3e6','#eadfc8'][idx])
   const start=a[1]/1.12,wrap=r>.08?1:Math.max(.09,Math.PI*(r+R)/1.12)
   for(let i=0;i<=N;i++){
    const th=6.283185*i/N,d=u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v,Math.sin(th))
    const shade=.91+.09*Math.cos(3*th+idx),c=col.clone().multiplyScalar(shade)
    const foot=a[1]<0,base=foot?r*(1.28+.17*Math.cos(th*5)):r
    const n=d.clone().addScaledVector(axis,(base-R)/length).normalize().toArray()
    const j=bark.vertex(a[0]+base*d.x,a[1]+base*d.y,a[2]+base*d.z,foot?c.clone().multiplyScalar(.38):c,wrap*i/N,start,n)
    bark.vertex(b[0]+R*d.x,b[1]+R*d.y,b[2]+R*d.z,c,wrap*i/N,start+length/1.12,n)
    if(i)bark.quad(j-2,j,j+1,j-1)
   }
  }
  let tint=new T.Color(['#628347','#879643','#447044','#697d39'][idx])
  function spray(x,y,z,r,angle,omit=false){
   const bush=angle!==undefined,out=bush?tips:sprays
   const a=angle??rng()*6.283,theta=bush?.74-y*.46+rng()*.77-.39:rng()*1.66-.53,gain=.75+.55*rng()
   if(omit)return
   const C=Math.cos(a),S=Math.sin(a),D=Math.sin(theta),H=Math.cos(theta)
   const exposure=bush?y*.83:Math.min(1,Math.max(0,(y-3.2)*.33+.15*Math.hypot(x,z)))
   const col=tint.clone().lerp(new T.Color('#b6c96f'),.31*exposure).multiplyScalar((.44+.86*exposure)*gain)
   const n=new T.Vector3(x*.39+S*.22,.74+.25*exposure,z*.39-C*.22).normalize().toArray()
   let first
   for(let [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const j=out.vertex(x+r*(C*s-S*D*t),y+r*t*H,z+r*(S*s+C*D*t),col.clone().multiplyScalar(1+t*.32),(s+1)/2,(t+1)/2,n)
    if(first===undefined)first=j
   }
   out.quad(first,first+1,first+2,first+3)
  }
  // Round, upright, spreading and vase-shaped crowns. The same anchor
  // points at both distances avoid a visible change in the branch line.
  const base=[.012,.37,-.01],kink=[.09*Math.cos(idx),1.38,-.06]
  const fork=[.14*Math.cos(idx*2),2.07+.15*idx,.17*Math.sin(idx)]
  branch([0,-.18,0],base,.167,.137,10);branch(base,kink,.137,.103,10);branch(kink,fork,.104,.088,8)
  for(let j=0;j<11;j++){
   const a=j*2.4+idx+.41*(rng()-.5),t=j/10
   const form=[1.58-.51*t,.98-.43*t,1.85-.68*t,.91+.84*t][idx]
   const spread=(form+rng()*.42)*(1+.18*Math.sin(a*2+idx))
   const h=2.97+t*[2.12,3.42,1.74,2.5][idx]+rng()*.63
   const step=(d,Y,alpha)=>[Math.cos(alpha)*d,Y,Math.sin(alpha)*d]
   const m=step(spread*.38,fork[1]+.23+.103*j,a-.2),tip=step(spread,h,a)
   branch(fork,m,.067-.002*j,.042);branch(m,tip,.045,.018)
   for(let l=0;l<5;l++){
    const f=.54+l*.112,ang=a+(l%2?-1:1)*(.68+rng()*.72)
    const from=m.map((k,i)=>k+f*(tip[i]-k))
    const x=from[0]+Math.cos(ang)*.49,z=from[2]+Math.sin(ang)*.49,y=from[1]+.32+rng()*.59
    branch(from,[x,y,z],.024,.006,4)
    // Keep the same branch anchors in both levels. Cover a distant spray
    // with two broader cards while consuming the same random sequence.
    for(let n=0;n<6;n++){
     spray(x+rng()*.81-.4,y+rng()*.78-.36,z+rng()*.81-.4,(.42+rng()*.41)*(far?1.54:1),undefined,far&&n%3!==0)
    }
   }
  }
  // Loose shoots across a clipped hedge. Their silhouettes share the
  // transparent leaf atlas and draw call of the street trees.
  tint=new T.Color(['#496333','#66823c','#3c643e','#687b3f'][idx])
  for(let j=0;j<52;j++){
   const a=j*2.4+idx,y=.19+.76*(j+rng())/52
   const lobe=.10*Math.sin(3*a+idx)+.05*Math.cos(5*a-idx)
   const r=(.97+lobe+rng()*.09)*Math.sqrt(1-((y-.36)/.63)**2)
   // Outward-facing new growth and an uneven, lighter top line.
   spray(r*Math.cos(a),y+.07*Math.sin(a*3-idx),r*Math.sin(a),(.22+.18*rng())*(far?1.16:1),
     a-1.57+.96*(rng()-.5),far&&j%3!==0)
  }
  return [bark.build(),sprays.build(),tips.build()]
 }
 // Separate leaf and bark passes. Per-tree bounds work for both the eye
 // and each shadow camera, even when the grove spans several city blocks.
 const groups=[]
 let lastX=Infinity,lastZ=Infinity,economy
 function update(scene,eye,map=false){
  if(map){
   for(const mesh of groups)mesh.visible=false
   lastX=Infinity;return
  }
  const key=cycleKey(),changed=stage!==key||dirty
  if(!changed&&economy===lightingBudget.economy&&(eye.x-lastX)**2+(eye.z-lastZ)**2<64)return
  lastX=eye.x;lastZ=eye.z;economy=lightingBudget.economy
  if(dirty){
   dirty=false
   for(const mesh of groups){scene.remove(mesh);mesh.dispose()}
   groups.length=types.length=0
   if(!roots.size&&!hedges.size)return
   for(let i=0;i<8;i++)variants[i]??=make(i%4,i>=4)
   for(let k=0;k<2;k++){
    const parts=variants.map(g=>g[k])
    if(k)parts.push(...variants.map(g=>g[2]))
    const mesh=new T.BatchedMesh(Math.max(1,roots.size+(k?hedges.size:0)),parts.reduce((s,g)=>s+g.attributes.position.count,0),parts.reduce((s,g)=>s+g.index.count,0),k?leaves:wood)
    mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mesh.material.map,
      alphaTest:k?.5:0,side:k?T.DoubleSide:T.BackSide})
    mesh.name='West Mall • branching canopy';mesh.castShadow=mesh.receiveShadow=true
    mesh.userData.sharedFoliage=true
    mesh.sortObjects=false
    for(const part of parts)mesh.addGeometry(part)
    scene.add(mesh);groups.push(mesh)
   }
   const tree=new T.Object3D()
   for(const [x,y,z,k]of roots.values()){
    const rng=random((x*4769+z*21343+k*32759)|0),i=Math.floor(rng()*4),w=.78+rng()*.37
    types.push(i)
    tree.position.set(x,y,z);tree.rotation.y=rng()*6.283;tree.scale.set(w,.88+rng()*.40,w*(.83+rng()*.28))
    tree.updateMatrix()
    for(const mesh of groups)mesh.setMatrixAt(mesh.addInstance(i),tree.matrix)
   }
   const leaf=groups[1]
   for(const [x,y,z,r,h,k]of hedges.values()){
    const rng=random((x*4769+z*21343+k*32759)|0)
    tree.position.set(x,y,z);tree.rotation.y=rng()*6.283
    tree.scale.set(r*(.93+.12*rng()),h*(.96+.13*rng()),r*(.94+.12*rng()));tree.updateMatrix()
    const i=8+Math.floor(rng()*4)
    types.push(i);leaf.setMatrixAt(leaf.addInstance(i),tree.matrix)
   }
  }
  if(!groups.length)return
  if(changed){
   stage=key
   let id=0
   for(const list of [roots,hedges])for(const row of list.values()){
    const [x,,z]=row,m=row.at(-1)
    const [amount,r,g,b]=foliageState(m,x,z)
    // Leaf sprays only, the wood remains visible on dormant saplings.
    leafState[id]=amount>Math.abs(Math.sin(18*x+43*z))*.94
    groups[1].setColorAt(id++,tint29.setRGB(r,g,b))
   }
  }
  let id=0,active=false
  for(const [x,,z]of roots.values()){
   const d=(eye.x-x)**2+(eye.z-z)**2,near=d<(economy?260**2:185000)
   const far=d>(economy?50:88)**2
   for(const mesh of groups){
    mesh.setVisibleAt(id,near&&(mesh===groups[0]||leafState[id]))
    if(near)mesh.setGeometryIdAt(id,types[id]+(far?4:0))
   }
   active||=near;id++
  }
  groups[0].visible=active
  for(const [x,,z]of hedges.values()){
   const d=(eye.x-x)**2+(eye.z-z)**2,near=d<(economy?34:59)**2
   groups[1].setVisibleAt(id,near&&leafState[id])
   if(near)groups[1].setGeometryIdAt(id,types[id]+(d>(economy?15:27)**2?4:0))
   id++
   active||=near
  }
  groups[1].visible=active
 }
 return {plant,hedge,update,roots,hedges}
}
export const westGrove=streetGrove(THREE);
