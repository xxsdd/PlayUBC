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
export function roadsidePlanting(scene){
  const parent=new T.Group(),billboards=[],wood=[],boxes=[],litter=[],sprays=[],groveWood=[];
  const dummy=new T.Object3D(),color=new T.Color();let seed=4758;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function stamp(batch,x,y,z,sx,sy,sz,rx,ry,rz,tint){
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();batch.push([dummy.matrix.clone(),tint]);
  }
  const month=new Date(studyView?.date??Date.now()).getUTCMonth(),leafy=!document.documentElement.dataset.start&&month>=3&&month<10;
  const up=new T.Vector3(0,1,0);
  function limb(a,b,r,tint,batch=wood){
    const dir=b.clone().sub(a);dummy.position.copy(a).lerp(b,.5);dummy.scale.set(r,dir.length(),r);
    dummy.quaternion.setFromUnitVectors(up,dir.normalize());dummy.updateMatrix();batch.push([dummy.matrix.clone(),tint]);
  }
  function winterTree(x,z,h,r){
    const base=ground(x,z),root=new T.Vector3(x,base,z),fork=root.clone().add(new T.Vector3(.05,h*.32,-.04));
    limb(root,fork,Math.max(.10,h*.019),0x6f6659);
    function shoot(start,a,rise,length,thick,depth){
      const mid=start.clone().add(new T.Vector3(Math.cos(a)*length*.52,rise*.42,Math.sin(a)*length*.52));
      const bend=a+(rand()-.5)*.48,end=mid.clone().add(new T.Vector3(Math.cos(bend)*length*.50,rise*.58,Math.sin(bend)*length*.50));
      limb(start,mid,thick,depth>1?0x71675b:0x797467);limb(mid,end,thick*.70,0x736c60);
      if(!depth)return;
      const spread=.30+rand()*.48;
      shoot(mid,bend-spread,rise*(.62+rand()*.30),length*(.49+rand()*.27),thick*.42,depth-1);
      shoot(end,bend+spread,rise*(.49+rand()*.22),length*(.49+rand()*.22),thick*.47,depth-1);
    }
    const peak=fork.clone().add(new T.Vector3(r*.07,h*.36,-r*.03));limb(fork,peak,h*.012,0x706659);
    for(let j=0;j<9;j++){
      const t=j/9,start=fork.clone().lerp(peak,t);
      shoot(start,j*2.4+rand()*.65,h*(.20+.07*rand()),r*(.27+.30*(1-t)),h*(.011-.005*t),3);
    }
    shoot(peak,rand()*6.28,h*.13,r*.16,h*.005,3);
  }
  function cluster(x,y,z,w,h,tint){
    const a=rand()*Math.PI;
    for(let i=0;i<3;i++)stamp(billboards,x,y,z,w,h,1,(rand()-.5)*.38,a+i*Math.PI/3,(rand()-.5)*.26,tint);
  }
  function crown(x,z,h,r,trunk){
    const y=ground(x,z),n=trunk?29:16;
    if(trunk)stamp(wood,x,y+h*.25,z,h*.022,h*.52,h*.022,0,rand(),0,0x766653);
    if(!leafy)return;
    for(let i=0;i<n;i++){
      const a=i*2.40+rand()*.5,b=(i+.3)/n,radius=Math.sqrt(Math.max(0,1-(2*b-1)**2))*r;
      cluster(x+Math.cos(a)*radius*.65,y+(trunk?.40:.39)*h+h*.54*b,z+Math.sin(a)*radius*.65,r*(1.08+rand()*.40),h*(.18+rand()*.18),[0xe0e7c6,0xbac9a1,0xdae2c0,0xd0d7b6][i%4]);
    }
  }
  function spreadingTree(x,z,h,r){
    const base=ground(x,z),at=(dx,y,dz)=>new T.Vector3(x+dx,base+y,z+dz);
    const root=at(0,-.04,0),fork=at(.17,h*.25,-.18);
    limb(root,fork,h*.021,0xd6c9b2,groveWood);
    // The foliage follows alternating, outward-growing scaffold branches.
    // Open gaps between sprays let the stair lantern and sky show through.
    for(let i=0;i<10;i++){
      const angle=i*2.4+rand()*.42,f=i/10;
      const out=r*(.79-.40*f),endY=h*(.52+.41*f);
      const start=fork.clone().lerp(at(-.25,h*.62,.19),f);
      if(i===9)limb(fork,start,h*.014,0xcfc2aa,groveWood);
      const mid=at(Math.cos(angle)*out*.47,endY*.83,Math.sin(angle)*out*.47);
      limb(start,mid,h*(.012-.005*f),0xd6c8b3,groveWood);
      for(const side of [-1,1]){
        const a=angle+side*(.23+.28*rand()),len=out*(.94+.22*rand());
        const tip=at(Math.cos(a)*len,endY+h*(rand()-.46)*.10,Math.sin(a)*len);
        limb(mid,tip,h*.0062,0xdbccad,groveWood);
        for(let j=0;j<9;j++){
          const sprig=mid.clone().lerp(tip,.27+.117*j);
          const spread=(j%2?1:-1)*r*(.12+rand()*.13);
          const dx=Math.sin(a)*spread,dz=-Math.cos(a)*spread;
          const tint=[0xe9e8ba,0xd0d49c,0xa6b48b,0xe2e1b0][(i+j)%4];
          const w=r*(.43+rand()*.26),length=r*(.43+rand()*.24);
          for(const turn of [0,1.28])
            stamp(sprays,sprig.x+dx,sprig.y+r*(.04+.11*rand()),sprig.z+dz,w,length,1,
              -.40+rand()*.80,a+turn+(rand()-.5)*.56,(rand()-.5)*1.34,tint);
        }
      }
    }
  }
  for(const [i,[x,z,height]] of world.trees.entries()){
    if(Math.hypot(x-cx,z-cz)>107||profiles[i][0]!==1)continue;
    const surveyed=localTree(x,z);
    if(surveyed){
      if(leafy)spreadingTree(x,z,surveyed[2],surveyed[3]);
      else winterTree(x,z,surveyed[2],surveyed[3]);
      continue;
    }
    const h=Math.min(24,Math.max(2.4,height||guestHousePlantHeight(x,z)||10)),r=Math.min(8,Math.max(1.5,profiles[i][1]/2||h*.30));
    if(leafy)crown(x,z,h,r,false);else winterTree(x,z,h,r);
  }
  // The matched views show a mature canopy beside the parking ramp and a
  // planted median. Survey trees already near these locations take precedence.
  const extra=[[-43,-12,19,8.1],[-27,-18,12.7,5.8],[18,-29,16.0,7.4]];
  for(const s of [28,43,60,77,94,110])extra.push([.55,s,9.2,3.7]);
  for(const [u,v,h,r] of extra){
    const [x,z]=pos(u,v);if(world.trees.some(p=>Math.hypot(p[0]-x,p[1]-z)<3.6))continue;
    if(leafy)crown(x,z,h,r,true);else winterTree(x,z,h,r);
  }
  // Desiccated leaves accumulate in the root beds and the inside lip of the
  // south median. Use folded, two-tone leaves at actual scale, visible close up.
  if(!leafy){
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
    mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh);
  }
  const tex=new T.TextureLoader().load(foliageImage);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  instances(new T.PlaneGeometry(),new T.MeshLambertMaterial({map:tex,alphaTest:.30,side:T.DoubleSide}),billboards,true);
  instances(new T.CylinderGeometry(.65,1,1,5,1,true),new T.MeshLambertMaterial(),wood,true);
  const bark=new T.TextureLoader().load(barkImage);bark.colorSpace=T.SRGBColorSpace;bark.wrapT=T.RepeatWrapping;bark.repeat.y=3;
  instances(new T.CylinderGeometry(.67,1,1,8,1,true),new T.MeshLambertMaterial({map:bark}),groveWood,true);
  if(sprays.length){
    const leaf=new T.TextureLoader().load(leafSpray);leaf.colorSpace=T.SRGBColorSpace;leaf.anisotropy=6;
    instances(leafSprayGeometry(),new T.MeshLambertMaterial({map:leaf,alphaTest:.32,side:T.DoubleSide}),sprays,true);
  }
  instances(new T.BoxGeometry(),new T.MeshStandardMaterial(),boxes,true);
  if(litter.length){
    const leaf=new T.BufferGeometry();
    leaf.setAttribute('position',new T.Float32BufferAttribute([0,0,-.55,-.39,0,0,0,.012,.18,0,.012,.18,.32,0,-.05,0,0,-.55,-.39,0,0,0,0,.55,0,.012,.18,0,.012,.18,0,0,.55,.32,0,-.05],3));
    leaf.computeVertexNormals();instances(leaf,new T.MeshLambertMaterial({side:T.DoubleSide}),litter,false);
  }
  scene.add(parent);return parent;
}
