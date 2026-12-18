import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// In the handlebar frame. The palm is over the grip, fingers curl around
// the far side, thumb closes below. Both arms follow pitch and banking.
export function handlebarHands(){
  const parts=[],up=new T.Vector3(0,1,0);
  const skin=0xce8965,coat=0xca5532,cuff=0x882f23;
  function part(geo,pos,color,q){
    if(q)geo.applyQuaternion(q);
    geo.translate(...pos);
    const g=geo.toNonIndexed(),tint=new T.Color(color);
    const rgb=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
    for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,tint.r,tint.g,tint.b);
    g.setAttribute('color',rgb);parts.push(g);
  }
  function joint(p,r,color=skin){part(new T.SphereGeometry(1,16,12).scale(...r),p,color)}
  function link(a,b,r,R,color=skin){
    const A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A);
    part(new T.CylinderGeometry(R,r,dir.length(),18),A.lerp(B,.5).toArray(),color,new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
  }
  for(const side of [-1,1]){
    const p=(x,y,z)=>[side*(.298+x),1.12+y,.275+z-.214*x];
    link(p(.126,.129,-.43),p(.022,.047,-.122),.081,.057,coat);
    link(p(.038,.060,-.17),p(.033,.055,-.155),.067,.066,0xf3ddbb);
    link(p(.025,.048,-.132),p(.012,.039,-.093),.057,.046,cuff);
    link(p(.013,.04,-.103),p(.002,.041,-.023),.04,.037);
    joint(p(.001,.044,-.019),[.054,.029,.062]);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.023,r=.0127-.0005*j;
      const knuckle=p(x,.051,.014),middle=p(x,.027,.044-.002*j),tip=p(x,-.013,.042-.002*j);
      joint(knuckle,[r,.016,.022]);link(knuckle,middle,r,r);joint(middle,[r,r,r]);
      link(middle,tip,r,r*.89);joint(tip,[r*.9,r*.95,r*.9]);
    }
    const thumb=p(-.057,.006,-.043);
    link(p(-.024,.038,-.053),thumb,.024,.018);joint(thumb,[.018,.018,.018]);
    link(thumb,p(-.061,-.034,-.018),.018,.015);
  }
  const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.81}));
  mesh.name='Rider · first person hands';mesh.visible=false;mesh.receiveShadow=true;
  return mesh;
}
