import * as THREE from 'three';
import {surveyMaps} from './surface23.js';
import {lightingBudget} from './lighting-budget.js';
// A shared set of branching saplings. Vertex shading prevents dark leaf backs.
function streetGrove(T){
 const roots=new Map(),hedges=new Map(),variants=[],types=[]
 let dirty=true
 function plant(x,y,z,seed){
  roots.set(x.toFixed(2)+','+z.toFixed(2),[x,y,z,seed])
  dirty=true
 }
 function hedge(x,y,z,r,h,k){
  hedges.set(x.toFixed(2)+','+z.toFixed(2),[x,y,z,r,h,k])
  dirty=true
 }
 const random=s=>()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
 function crownMap(){
  const c=document.createElement('canvas');c.width=c.height=384
  const p=c.getContext('2d'),rng=random(151)
  for(let i=0;i<245;i++){
   const a=rng()*6.28,r=158*Math.sqrt(rng()),x=192+r*Math.cos(a),y=198+r*.93*Math.sin(a)
   p.save();p.translate(x,y);p.rotate(a+1.8*rng());p.scale(.58+rng()*.55,.6+rng()*.58)
   p.fillStyle=['#d3dbbd','#fffef1','#d7dfce','#adbc9e','#eff4c9'][i%5]
   p.beginPath();p.moveTo(-17,0);p.bezierCurveTo(-7,-14,5,-12,20,0);p.bezierCurveTo(7,7,-8,14,-17,0);p.fill()
   p.fillStyle='#34482143';p.beginPath();p.moveTo(-16,0);p.lineTo(18,0);p.bezierCurveTo(7,6,-8,14,-16,0);p.fill()
   p.strokeStyle='#f6f7d56b';p.lineWidth=.85;p.beginPath();p.moveTo(-16,0);p.lineTo(15,0);p.stroke();p.restore()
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
  let tint=new T.Color(['#628347','#869843','#447044','#647d37'][idx])
  function spray(x,y,z,r,angle,omit=false){
   const bush=angle!==undefined,out=bush?tips:sprays
   const a=angle??rng()*6.283,theta=bush?y*1.21+rng()*.63-.36:rng()*1.66-.53,gain=.77+.49*rng()
   if(omit)return
   const C=Math.cos(a),S=Math.sin(a),D=Math.sin(theta),H=Math.cos(theta)
   const exposure=bush?y*.83:Math.min(1,Math.max(0,(y-3.2)*.33+.15*Math.hypot(x,z)))
   const col=tint.clone().lerp(new T.Color('#b7c458'),.38*exposure).multiplyScalar((.53+.69*exposure)*gain)
   const n=new T.Vector3(x*.24+S*.22,.87+.25*exposure,z*.24-C*.22).normalize().toArray()
   let first
   for(let [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const j=out.vertex(x+r*(C*s-S*D*t),y+r*t*H,z+r*(S*s+C*D*t),col.clone().multiplyScalar(1+t*.16),(s+1)/2,(t+1)/2,n)
    if(first===undefined)first=j
   }
   out.quad(first,first+1,first+2,first+3)
  }
  const base=[.012,.37,-.01],kink=[.08,1.38,-.06],fork=[-.04,2.14,.07]
  branch([0,-.18,0],base,.167,.137,10);branch(base,kink,.137,.103,10);branch(kink,fork,.104,.088,8)
  for(let j=0;j<11;j++){
   let a=j*2.4+idx,spread=(1.65-.086*j+rng()*.45)*(1+.18*Math.sin(a*2+idx)),h=2.89+j*(.18+idx*.021)+rng()*.53
   const step=(d,Y,alpha)=>[Math.cos(alpha)*d,Y,Math.sin(alpha)*d]
   const m=step(spread*.38,2.36+.109*j,a-.2),tip=step(spread,h,a)
   branch(fork,m,.067-.002*j,.042);branch(m,tip,.045,.018)
   for(let l=0;l<5;l++){
    const f=.54+l*.112,ang=a+(l%2?-1:1)*(.68+rng()*.72)
    const from=m.map((k,i)=>k+f*(tip[i]-k))
    const x=from[0]+Math.cos(ang)*.49,z=from[2]+Math.sin(ang)*.49,y=from[1]+.32+rng()*.59
    branch(from,[x,y,z],.024,.006,4)
    // Keep the same branch anchors in both levels. Cover a distant spray
    // with two broader cards while consuming the same random sequence.
    for(let n=0;n<6;n++){
     spray(x+rng()*.81-.4,y+rng()*.78-.36,z+rng()*.81-.4,(.39+rng()*.41)*(far?1.33:1),undefined,far&&n%3!==0)
    }
   }
  }
  // Loose shoots across a clipped hedge. Their silhouettes share the
  // transparent leaf atlas and draw call of the street trees.
  if(!far){
   tint=new T.Color(['#557439','#709142','#476742','#627e39'][idx])
   for(let j=0;j<50;j++){
    const a=j*2.4+idx, y=.16+.81*(j+rng())/50
    const r=(.89+.07*Math.sin(3*a+idx)+rng()*.13)*Math.sqrt(1-((y-.36)/.62)**2)
    spray(r*Math.cos(a),y,r*Math.sin(a),.19+.18*rng(),a+1.57+.83*(rng()-.5))
   }
  }
  return [bark.build(),sprays.build(),far?null:tips.build()]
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
  if(!dirty&&economy===lightingBudget.economy&&(eye.x-lastX)**2+(eye.z-lastZ)**2<64)return
  lastX=eye.x;lastZ=eye.z;economy=lightingBudget.economy
  if(dirty){
   dirty=false
   for(const mesh of groups){scene.remove(mesh);mesh.dispose()}
   groups.length=types.length=0
   if(!roots.size&&!hedges.size)return
   for(let i=0;i<8;i++)variants[i]??=make(i%4,i>=4)
   for(let k=0;k<2;k++){
    const parts=variants.map(g=>g[k])
    if(k)parts.push(...variants.slice(0,4).map(g=>g[2]))
    const mesh=new T.BatchedMesh(Math.max(1,roots.size+(k?hedges.size:0)),parts.reduce((s,g)=>s+g.attributes.position.count,0),parts.reduce((s,g)=>s+g.index.count,0),k?leaves:wood)
    mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mesh.material.map,
      alphaTest:k?.5:0,side:k?T.DoubleSide:T.BackSide})
    mesh.name='West Mall • branching canopy';mesh.castShadow=mesh.receiveShadow=true
    mesh.sortObjects=false
    for(const part of parts)mesh.addGeometry(part)
    scene.add(mesh);groups.push(mesh)
   }
   const tree=new T.Object3D()
   for(const [x,y,z,k]of roots.values()){
    const rng=random((x*4769+z*21343+k*32759)|0),i=Math.floor(rng()*4),w=.79+rng()*.37
    types.push(i)
    tree.position.set(x,y,z);tree.rotation.y=rng()*6.283;tree.scale.set(w,.92+rng()*.33,w*(.91+rng()*.2))
    tree.updateMatrix()
    for(const mesh of groups)mesh.setMatrixAt(mesh.addInstance(i),tree.matrix)
   }
   const leaf=groups[1]
   for(const [x,y,z,r,h,k]of hedges.values()){
    const rng=random((x*4769+z*21343+k*32759)|0)
    tree.position.set(x,y,z);tree.rotation.y=rng()*6.283;tree.scale.set(r*.97,h,r*.94);tree.updateMatrix()
    leaf.setMatrixAt(leaf.addInstance(8+Math.floor(rng()*4)),tree.matrix)
   }
  }
  if(!groups.length)return
  let id=0,active=false
  for(const [x,,z]of roots.values()){
   const d=(eye.x-x)**2+(eye.z-z)**2,near=d<(economy?260**2:185000)
   const far=d>(economy?50:88)**2
   for(const mesh of groups){
    mesh.setVisibleAt(id,near)
    if(near)mesh.setGeometryIdAt(id,types[id]+(far?4:0))
   }
   active||=near;id++
  }
  groups[0].visible=active
  for(const [x,,z]of hedges.values()){
   const near=(eye.x-x)**2+(eye.z-z)**2<(economy?34:59)**2
   groups[1].setVisibleAt(id++,near)
   active||=near
  }
  groups[1].visible=active
 }
 return {plant,hedge,update,roots,hedges}
}
export const westGrove=streetGrove(THREE);
