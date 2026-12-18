import {leafSprayGeometry} from './campus-canopy.js';
import * as T from 'three';
import tower from './tower-site.json';
import site from './east-site.json';
import {ground} from './simulation.js';
import {studyView} from './street-views.js';

const month=new Date(studyView?.date??Date.now()-7*3600000).getUTCMonth();
export const summerTrees=new Set(!document.documentElement.dataset.start&&month>=3&&month<=9?site.trees.concat(tower.trees).map(t=>t[0]):[]);

// A leaf spray with lit upper surfaces, dark undersides and gaps between terminal twigs.
function spray(random){
  const cv=document.createElement('canvas');cv.width=cv.height=256;
  const ctx=cv.getContext('2d');
  for(let i=0;i<118;i++){
    const angle=random()*Math.PI*2,r=Math.sqrt(random())*91;
    const x=127+Math.cos(angle)*r,y=126+Math.sin(angle)*r*.83;
    const a=angle+.52*(random()-.5),length=14+random()*27,dx=Math.cos(a),dy=Math.sin(a);
    ctx.strokeStyle='#5c6040';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+dx*length*.55,y+dy*length*.33,x+dx*length,y+dy*length);ctx.stroke();
    for(let j=0;j<7;j++){
      const f=(j+1)/8,side=j%2===0?1:-1,p=x+dx*length*f-dy*side*4,q=y+dy*length*f+dx*side*4;
      const shade=23+random()*18+(1-y/230)*5;
      ctx.fillStyle='hsl('+(74+random()*24)+' 29% '+shade+'%)';ctx.beginPath();
      ctx.ellipse(p,q,4+random()*2.8,1.9+random()*1.6,a+side*.71,0,Math.PI*2);ctx.fill();
    }
  }
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

export function courtyardCanopies(root){
  if(!summerTrees.size)return;
  let state=450901;
  const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
  const wood=[],foliage=[],up=new T.Vector3(0,1,0),dummy=new T.Object3D(),[ox,oz]=site.origin,[c,s]=site.axis;
  function branch(a,b,r){
    const delta=b.clone().sub(a);dummy.position.copy(a).lerp(b,.5);dummy.scale.set(r,delta.length(),r);
    dummy.quaternion.setFromUnitVectors(up,delta.normalize());dummy.updateMatrix();wood.push(dummy.matrix.clone());
  }
  for(const [,u,v,h,diameter] of site.trees.concat(tower.trees)){
    const y=ground(ox+c*u+s*v,oz-s*u+c*v),base=new T.Vector3(u,y-.08,v);
    const top=new T.Vector3(u+.12,y+h*.71,v-.11);branch(base,top,Math.max(.085,diameter*.034));
    const phase=random()*6.28;
    for(let k=0;k<14;k++){
      const angle=k*2.4+phase,level=k/14,spread=diameter*(.18+.22*Math.sin(Math.PI*(.16+level*.83)));
      const start=base.clone().lerp(top,.45+.49*level);
      const tip=new T.Vector3(u+Math.cos(angle)*spread,y+h*(.58+level*.34),v+Math.sin(angle)*spread);
      const elbow=start.clone().lerp(tip,.49);elbow.y-=h*.047;
      branch(start,elbow,diameter*(.009+.007*(1-level)));branch(elbow,tip,diameter*.007);
      for(let j=0;j<12;j++){
        const yaw=random()*6.28,offset=Math.sqrt(random())*diameter*.18;
        dummy.position.set(tip.x+Math.cos(yaw)*offset,tip.y+(random()-.5)*h*.131,tip.z+Math.sin(yaw)*offset);
        dummy.rotation.set((random()-.5)*1.55,random()*6.28,(random()-.5)*1.5,'YXZ');
        const width=diameter*(.20+random()*.14);
        dummy.scale.set(width,width*(.72+random()*.34),1);dummy.updateMatrix();foliage.push(dummy.matrix.clone());
      }
    }
  }
  function add(geo,mat,items){
    const mesh=new T.InstancedMesh(geo,mat,items.length);
    items.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;
  }
  add(new T.CylinderGeometry(.59,1,1,8),new T.MeshStandardMaterial({color:0x645748,roughness:.98}),wood);
  const tex=spray(random),mat=new T.MeshLambertMaterial({map:tex,alphaTest:.39,side:T.DoubleSide});
  const mesh=add(leafSprayGeometry(),mat,foliage);
  mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tex,alphaTest:.46,side:T.DoubleSide});
}

