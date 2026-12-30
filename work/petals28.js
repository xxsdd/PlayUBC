import * as T from 'three'
import {cycle,treeYear,ramp} from './phenology28.js'
import {roseSites} from './beds28.js'
import {weather} from './campus-weather.js'
import {ground} from './simulation.js'
export function petalDrift(scene){
 const limit=globalThis.__ubcMobile?360:1050
 const mesh=new T.InstancedMesh(new T.CircleGeometry(1,5),new T.MeshLambertMaterial({side:T.DoubleSide}),limit)
 mesh.frustumCulled=false;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const obj=new T.Object3D(),pink=new T.Color('#ffcede'),ivory=new T.Color('#ffefe7'),rose=new T.Color('#d24b72')
 const rand=k=>{const v=Math.sin(k*329.31)*13767;return v-Math.floor(v)}
 scene.add(mesh)
 return (eye,map,seconds,near)=>{
  mesh.visible=false
  if(map||weather.pack>.4)return
  let n=0
  function scatter(x,y,z,r,h,amount,color,flowers){
   const key=x*13+z*3
   for(let j=0;j<(flowers?9:118)*amount&&n<limit;j++){
    const k=key+j,a=rand(k)*6.28,reach=r*Math.sqrt(rand(k+14.2))
    const falling=j%4===0
    const t=(rand(k+.23)+seconds*(.11+.06*rand(k+.41)))%1
    const u=x+reach*Math.sin(a)+(falling?.16*Math.sin(t*9+a)+weather.wx*.09*t:0)
    const v=z+reach*Math.cos(a)+(falling?.12*Math.sin(t*12)+weather.wz*.09*t:0)
    const surface=flowers?y:ground(u,v)+.047
    obj.position.set(u,surface+(falling?h*(1-t):0),v)
    obj.rotation.set(-1.57+(falling?Math.cos(a+t*12):0),falling?a:0,a+t*(falling?4:0))
    const size=(.019+.028*rand(k+1.9))*(falling?ramp(0,.12,t)*ramp(1,.9,t):1)
    obj.scale.set(size,size*.68,size);obj.updateMatrix()
    mesh.setMatrixAt(n,obj.matrix);mesh.setColorAt(n++,color)
   }
  }
  for(const t of near){
   if(t.ds>30**2||n===limit)break
   if(!+t.profile?.bloom)continue
   const amount=treeYear(t.profile,cycle.day,(t.x*31+t.z*17)%6)[3]
   if(amount)scatter(t.x,t.y,t.z,(t.major||t.h*t.width*.7)*.55,t.h*.65,amount,ivory.set('#'+t.profile.petal),false)
  }
  if(cycle.rose>.01&&Math.hypot(eye.x+613,eye.z+208)<85)
   for(const [x,y,z] of roseSites)if((x-eye.x)**2+(z-eye.z)**2<14**2)scatter(x,y,z,.36,.52,cycle.rose*(.32+.4*ramp(210,280,cycle.day)),rose,true)
  if(n){mesh.visible=true;mesh.count=n;mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true}
 }
}
