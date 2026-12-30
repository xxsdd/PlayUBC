import {plants,plantAt} from './plants29.js'
import {cycle} from './phenology28.js'
import {leafSprayGeometry} from './campus-canopy.js';
import * as T from 'three';
import {world,ground} from './simulation.js';
import {studyView,guestHousePlantHeight} from './street-views.js';
import foliageImage from './thunderbird-foliage.png';
import leafSpray from './parkade-leaf-spray.png';
import barkImage from './bark-albedo.jpg';
import profiles from './tree-profiles.json';
import junction from './junction.json';
import {localTree} from './parkade-grove.js';
const [cx,cz]=junction.center,axis=Math.atan2(.486,.874),co=Math.cos(axis),si=Math.sin(axis);
const pos=(u,v)=>[cx+co*u+si*v,cz-si*u+co*v];
export function medianTrees(){
  const extra=[[-43,-12,19,8.1],[-27,-18,12.7,5.8],[18,-29,16.0,7.4]]
  for(const s of [28,43,60,77,94,110])extra.push([.55,s,9.2,3.7])
  return extra.flatMap(([u,v,h,r])=>{
    const [x,z]=pos(u,v)
    return world.trees.some(p=>Math.hypot(p[0]-x,p[1]-z)<3.6)?[]:[[x,z,h,1,r*2]]
  })
}
export function roadsidePlanting(scene){
  const parent=new T.Group(),billboards=[],wood=[],boxes=[],litter=[],sprays=[],groveWood=[];
  const dummy=new T.Object3D(),color=new T.Color();let seed=4758;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function stamp(batch,x,y,z,sx,sy,sz,rx,ry,rz,tint){
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();batch.push([dummy.matrix.clone(),tint]);
  }
  function cluster(x,y,z,w,h,tint){
    plantAt(x,z,plants.box,'Hedge estimate')
    const a=rand()*Math.PI;
    for(let i=0;i<3;i++)stamp(billboards,x,y,z,w,h,1,(rand()-.5)*.38,a+i*Math.PI/3,(rand()-.5)*.26,tint);
  }
  // Desiccated leaves accumulate in the root beds and the inside lip of the
  // south median. Use folded, two-tone leaves at actual scale, visible close up.
  {
    for(const [x,z] of world.trees){
      const dx=x-cx,dz=z-cz,u=co*dx-si*dz,v=si*dx+co*dz;
      if(Math.abs(u)>2.8||v<18||v>109)continue;
      for(let i=0;i<135;i++){
        const angle=rand()*Math.PI*2,rad=.23+Math.sqrt(rand())*1.61;
        const px=x+Math.cos(angle)*rad,pz=z+Math.sin(angle)*rad;
        const side=co*(px-cx)-si*(pz-cz);
        if(side<-.92||side>2.1)continue;
        const w=.047+rand()*.062;
        stamp(litter,px,ground(px,pz)+.064,pz,w,1,w*(1.25+rand()*.65),0,rand()*6.28,0,
          [0x68583b,0x8c7649,0x9b8154,0x594e3b,0x776544][i%5]);
      }
    }
  }
  function hedge(a,b,height,width){
    const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.65);
    for(let i=0;i<=count;i++){
      const t=i/count,[x,z]=pos(a[0]*(1-t)+b[0]*t+(rand()-.5)*.34,a[1]*(1-t)+b[1]*t+(rand()-.5)*.34);
      cluster(x,ground(x,z)+height*.49,z,width*(.84+rand()*.28),height*(.9+rand()*.22),0xb4c694);
    }
  }
  hedge([-28,-35],[-25,-70],1.28,1.90);hedge([-35,-20],[-70,-19.6],1.3,1.85);
  hedge([24,20],[24,60],.91,1.5);hedge([41,-16.8],[54,-16.8],.90,1.34);
  hedge([-33,39],[-33,62],.73,1.23);
  // Blue campus call station beside the parking stair and the Fraser corner hydrant.
  function fitting(u,v,h,w,depth,base,tint){const [x,z]=pos(u,v);stamp(boxes,x,ground(x,z)+base+h/2,z,w,h,depth,0,axis,0,tint);}
  fitting(-23,-31,2.95,.36,.33,0,0x2677a8);fitting(-23,-31, .25,.44,.39,2.95,0xc2d7da);
  fitting(-22.79,-31,.36,.06,.21,1.03,0xc7ccbd);fitting(22,20,.71,.26,.25,0,0xb43d32);fitting(22,20,.24,.28,.27,.69,0xe9b64c);
  fitting(22,20,.15,.45,.14,.45,0xcaa543);
  function instances(geometry,m,entries,shadow){
    if(!entries.length)return;const mesh=new T.InstancedMesh(geometry,m,entries.length);
    entries.forEach(([mx,tint],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,color.setHex(tint));});
    if(entries===litter)mesh.onBeforeRender=()=>{mesh.count=Math.round(entries.length*(1-cycle.leaf))}
    mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh);
  }
  const tex=new T.TextureLoader().load(foliageImage);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  instances(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:tex,alphaTest:.30,side:T.DoubleSide}),billboards,true);
  instances(new T.BoxGeometry(),new T.MeshStandardMaterial(),boxes,true);
  if(litter.length){
    const leaf=new T.BufferGeometry();
    leaf.setAttribute('position',new T.Float32BufferAttribute([0,0,-.55,-.39,0,0,0,.012,.18,0,.012,.18,.32,0,-.05,0,0,-.55,-.39,0,0,0,0,.55,0,.012,.18,0,.012,.18,0,0,.55,.32,0,-.05],3));
    leaf.computeVertexNormals();instances(leaf,new T.MeshLambertMaterial({side:T.DoubleSide}),litter,false);
  }
  scene.add(parent);return parent;
}
