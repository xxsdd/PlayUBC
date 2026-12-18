import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {world,ground,canWalk} from './simulation.js';
import junction from './junction.json';

// Thunderbird has an independent, raised, triangulated road bed. Reproduce
// its triangle split exactly; adding 35 mm to the interpolated global DEM
// would still miss the rendered surface at grade changes.
const [jx,jz]=junction.center;
const r=junction.radius,step=2*r/128;
export function roadbed(x,z){
 if(Math.max(Math.abs(x-jx),Math.abs(z-jz))>=r)return ground(x,z);
 const fx=(x-jx+r)/step,fz=(z-jz+r)/step;
 const i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j;
 const x0=jx-r+step*i,z0=jz-r+step*j;
 const b=ground(x0+step,z0),c=ground(x0,z0+step);
 return .035+(u+v<=1?(1-u-v)*ground(x0,z0)+u*b+v*c:
   (u+v-1)*ground(x0+step,z0+step)+(1-v)*b+(1-u)*c);
}

// Estimate roadside drainage along the drivable centrelines. These are
// visual details and are deliberately not included in the campus POI data.
function casting(round){
 const pieces=[],black=0x202729,iron=0x525555,edge=0x787873;
 function part(g,tint){
   const geom=g.index?g.toNonIndexed():g;
   const color=new T.Color(tint),rgb=new Float32Array(3*geom.attributes.position.count);
   for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
   geom.setAttribute('color',new T.BufferAttribute(rgb,3));pieces.push(geom);
 }
 function bar(x,z,w,d,y,col){part(new T.BoxGeometry(w,.009,d).translate(x,y-.0045,z),col);}
 if(round){
   part(new T.CylinderGeometry(.361,.38,.022,44).translate(0,-.007,0),black);
   for(const [r,w,h,tint] of [[.352,.006,.003,edge],[.321,.007,.004,iron],[.278,.004,.006,iron]])
    part(new T.TorusGeometry(r,w,5,48).rotateX(-Math.PI/2).translate(0,h,0),tint);
   part(new T.CylinderGeometry(.306,.31,.006,44).translate(0,.003,0),0x414446);
   for(let i=-5;i<=5;i++){
    const l=2*Math.sqrt(.262**2-(i*.048)**2);
    bar(0,i*.048,l,.011,.011,iron);bar(i*.048,0,.009,l,.010,edge);
   }
   for(const side of [-1,1])bar(side*.203,0,.052,.026,.012,black);
 }else{
   bar(0,0,.508,.73,.003,black);
   for(const k of [-1,1]){
    bar(.23*k,0,.032,.714,.013,iron);
    bar(0,.34*k,.447,.032,.013,edge);
    bar(.076*k,0,.018,.664,.009,iron);
   }
   for(let i=-5;i<=5;i++)bar(0,.059*i,.442,.024,.012,i%3?iron:edge);
 }
 return mergeGeometries(pieces);
}

export function roadIron(scene){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.48});
 const batches=[0,1].map(i=>{
  const m=new T.InstancedMesh(casting(i),mat,42);
  m.name='Asphalt hardware / '+(i?'inspection covers':'drain slots');
  m.userData.noAutoCast=true;m.receiveShadow=true;m.count=0;m.visible=false;
  m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m;
 });
 const cells=new Map(),key=(x,z)=>Math.floor(x/48)*8192+Math.floor(z/48);
 for(const [index,[name,w,pts]] of world.roads.entries()){
   if(w<6||!name||!pts||/Main Mall|Bus Loop|Bus Exchange|Ferry/.test(name))continue;
   let travelled=0;
   for(let j=1;j<pts.length;j++){
    const [x,z]=pts[j-1],dx=pts[j][0]-x,dz=pts[j][1]-z,d=Math.hypot(dx,dz);
    if(d<.1)continue;
    const tx=dx/d,tz=dz/d;
    for(const type of [0,1]){
     const stride=type?76:36,first=type?17+index%23:6.4+(index%5)*1.21;
     for(let s=first+Math.ceil((travelled-first)/stride)*stride-travelled;s<d;s+=stride){
      if(s<2.4||s>d-2.4||(!type&&d<10)||(type&&d<17))continue;
      const sign=(Math.floor((travelled+s)/stride)+index)%2?1:-1;
      const lateral=sign*(type?w*.17:w*.5-.88);
      const a=x+s*tx-tz*lateral,b=z+s*tz+tx*lateral;
      if(a>-84&&a<125&&b>-124&&b<84)continue;
      if(!canWalk([a,b]))continue;
      const toJunction=Math.max(Math.abs(a-jx),Math.abs(b-jz));
      if(Math.abs(toJunction-r)<.5)continue;
      // Put service covers, not storm inlets, in the centre of the crossing.
      const style=toJunction<8?1:type;
      const h=roadbed(a,b),gx=(roadbed(a+.4,b)-roadbed(a-.4,b))/.8,gz=(roadbed(a,b+.4)-roadbed(a,b-.4))/.8;
      if(gx*gx+gz*gz>.0225)continue;
      let flat=true;
      for(let k=0;k<8;k++){
       const u=.44*Math.cos(k*Math.PI/4),v=.44*Math.sin(k*Math.PI/4);
       if(Math.abs(roadbed(a+u,b+v)-h-u*gx-v*gz)>.003){flat=false;break;}
      }
      if(!flat)continue;
      const id=key(a,b),near=cells.get(id)||[];
      if(near.some(p=>(p.x-a)**2+(p.z-b)**2<3.24))continue;
      const transform=new T.Matrix4().set(tz,0,tx,a,tz*gx-tx*gz,1,tx*gx+tz*gz,h+.002,-tx,0,tz,b,0,0,0,1);
      near.push({x:a,z:b,transform,type:style});cells.set(id,near);
     }
    }
    travelled+=d;
   }
 }
 return (eye,map)=>{
   const id=key(eye.x,eye.z);
   for(const m of batches)m.count=0;
   if(!map)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
     const data=cells.get(id+i*8192+j);if(!data)continue;
     for(const {x,z,transform,type} of data){
       const m=batches[type];if(m.count>=42||(eye.x-x)**2+(eye.z-z)**2>34**2)continue;
       m.setMatrixAt(m.count++,transform);
     }
   }
   for(const m of batches){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=true;}
 };
}
