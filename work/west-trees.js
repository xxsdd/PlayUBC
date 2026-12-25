import * as THREE from 'three';
// A shared set of branching saplings. Vertex shading prevents dark leaf backs.
function streetGrove(T){
 const roots=new Map(),done=new Set(),items=[],variants=[]
 function plant(x,y,z,seed){roots.set(x.toFixed(2)+','+z.toFixed(2),[x,y,z,seed])}
 const random=s=>()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
 function crownMap(){
  const c=document.createElement('canvas');c.width=c.height=384
  const p=c.getContext('2d'),rng=random(151)
  for(let i=0;i<245;i++){
   const a=rng()*6.28,r=158*Math.sqrt(rng()),x=192+r*Math.cos(a),y=198+r*.93*Math.sin(a)
   p.save();p.translate(x,y);p.rotate(a+1.8*rng());p.scale(.58+rng()*.55,.6+rng()*.58)
   p.fillStyle=['#d3dbbd','#fffef1','#d7dfce','#adbc9e','#eff4c9'][i%5]
   p.beginPath();p.moveTo(-17,0);p.bezierCurveTo(-7,-14,5,-12,20,0);p.bezierCurveTo(7,7,-8,14,-17,0);p.fill()
   p.fillStyle='#34482135';p.beginPath();p.moveTo(-16,0);p.lineTo(18,0);p.bezierCurveTo(7,6,-8,14,-16,0);p.fill();p.restore()
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
 }
 let leaves,wood
 function make(idx){
  if(!leaves){
   leaves=new T.MeshStandardMaterial({map:crownMap(),alphaTest:.31,emissive:0x17220c,side:T.DoubleSide,vertexColors:true,roughness:.91})
   // Each spray represents a volume of leaves lit from above on both sides.
   leaves.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal *= faceDirection;')}
   wood=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1})
  }
  const rng=random(27589+idx*751),group=new T.Group()
  function batch(mat){
   const pts=[],cols=[],uv=[],ids=[],norm=[]
   function vertex(x,y,z,c,s,t,n){pts.push(x,y,z);cols.push(c.r,c.g,c.b);uv.push(s,t);if(n)norm.push(...n);return pts.length/3-1}
   function quad(a,b,c,d){ids.push(a,b,d,b,c,d)}
   function build(){
    const geo=new T.BufferGeometry()
    for(const [name,val,k] of [['position',pts,3],['color',cols,3],['uv',uv,2],['normal',norm,3]])if(val.length)geo.setAttribute(name,new T.Float32BufferAttribute(val,k))
    geo.setIndex(ids);if(!norm.length)geo.computeVertexNormals()
    const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;group.add(m)
   }
   return {vertex,quad,build}
  }
  const bark=batch(wood),sprays=batch(leaves)
  function branch(a,b,r,R,N=5){
   const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
   const u=new T.Vector3(0,0,1).cross(axis).normalize(),v=axis.clone().cross(u)
   const col=new T.Color(['#72503a','#5d4834','#6e5945','#7a634b'][idx])
   let first
   for(let i=0;i<=N;i++){
    const th=6.283185*i/N,d=u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v,Math.sin(th))
    const c=col.clone().multiplyScalar(.63+.56*rng())
    const j=bark.vertex(a[0]+r*d.x,a[1]+r*d.y,a[2]+r*d.z,c,0,0)
    bark.vertex(b[0]+R*d.x,b[1]+R*d.y,b[2]+R*d.z,c,0,0)
    if(i)bark.quad(j-2,j,j+1,j-1)
   }
  }
  const tint=new T.Color(['#688d32','#779534','#527f39','#5f8738'][idx])
  function spray(x,y,z,r){
   const a=rng()*6.283,theta=rng()*1.66-.53,C=Math.cos(a),S=Math.sin(a),D=Math.sin(theta),H=Math.cos(theta)
   const col=tint.clone().multiplyScalar((.49+Math.min(1,Math.max(0,(y-2.45)*.34)))*(.77+.49*rng()))
   let first
   for(let [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const j=sprays.vertex(x+r*(C*s-S*D*t),y+r*t*H,z+r*(S*s+C*D*t),col.clone().multiplyScalar(1+t*.16),(s+1)/2,(t+1)/2,[S*.34,.94,-C*.34])
    if(first===undefined)first=j
   }
   sprays.quad(first,first+1,first+2,first+3)
  }
  const kink=[.08,1.38,-.06],fork=[-.04,2.14,.07];branch([0,-.18,0],kink,.147,.103,10);branch(kink,fork,.104,.088,8)
  for(let j=0;j<11;j++){
   let a=j*2.4+idx,spread=1.59-.081*j+rng()*.4,h=2.98+j*.203+rng()*.35
   const step=(d,Y,alpha)=>[Math.cos(alpha)*d,Y,Math.sin(alpha)*d]
   const m=step(spread*.38,2.36+.109*j,a-.2),tip=step(spread,h,a)
   branch(fork,m,.067-.002*j,.042);branch(m,tip,.045,.018)
   for(let l=0;l<5;l++){
    const f=.54+l*.112,ang=a+(l%2?-1:1)*(.68+rng()*.72)
    const from=m.map((k,i)=>k+f*(tip[i]-k))
    const x=from[0]+Math.cos(ang)*.49,z=from[2]+Math.sin(ang)*.49,y=from[1]+.32+rng()*.59
    branch(from,[x,y,z],.024,.006,4)
    for(let n=0;n<6;n++)spray(x+rng()*.81-.4,y+rng()*.78-.36,z+rng()*.81-.4,.42+rng()*.45)
   }
  }
  bark.build();sprays.build();return group
 }
 function update(scene,eye){
  if(roots.size!==done.size)for(const [key,[x,y,z,k]]of roots)if(!done.has(key)){
   done.add(key);const rng=random((x*4769+z*21343+k*32759)|0),i=Math.floor(rng()*4)
   const g=(variants[i]??=make(i)).clone(),w=.79+rng()*.37
   g.name='West Mall • branching canopy';g.position.set(x,y,z);g.rotation.y=rng()*6.283;g.scale.set(w,.92+rng()*.33,w*(.91+rng()*.2))
   scene.add(g);items.push(g)
  }
  for(const g of items)g.visible=(eye.x-g.position.x)**2+(eye.z-g.position.z)**2<185000
 }
 return {plant,update,roots}
}

export const westGrove=streetGrove(THREE);
