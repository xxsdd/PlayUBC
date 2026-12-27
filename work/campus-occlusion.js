import {DoubleSide,Plane,Vector3} from 'three';

// Use only complete upright quads emitted by exchangeBuilder. A footprint
// would fill in courtyards, tunnels and gaps between separate wings.
function panels(g){
  const out=[],p=g.attributes.position.array,i=g.index?.array;
  if(!i)return out;
  for(let k=0;k+5<i.length;k+=3){
    if(i[k]!==i[k+3]||i[k+2]!==i[k+4])continue;
    const a=i[k]*3,b=i[k+1]*3,c=i[k+2]*3,d=i[k+5]*3;
    k+=3;
    if(p[a+1]!==p[b+1]||p[c+1]!==p[d+1]||Math.abs(p[a+1]-p[c+1])<5||
       p[a]!==p[d]||p[b]!==p[c]||p[a+2]!==p[d+2]||p[b+2]!==p[c+2])continue;
    const span=(p[a]-p[b])**2+(p[a+2]-p[b+2])**2;
    if(span<64)continue;
    const points=[a,b,c,d].map(j=>new Vector3().fromArray(p,j));
    const centre=points[0].clone().lerp(points[2],.5);
    const plane=new Plane().setFromCoplanarPoints(...points);
    out.push({points,centre,plane,area:Math.sqrt(span)*Math.abs(p[a+1]-p[c+1])});
  }
  return out;
}

// Reject a batch only when its entire box is on the far side of the wall
// and inside all four planes through the eye. Leave a margin at the edges.
function covered(box,planes){
  const {min,max}=box;
  for(const p of planes){
    const {x,y,z}=p.normal;
    if(x*(x<0?max.x:min.x)+y*(y<0?max.y:min.y)+z*(z<0?max.z:min.z)+p.constant<.15)return false;
  }
  return true;
}

export function campusOcclusion(scene,camera){
  const cached=new WeakMap(),probes=new WeakMap(),candidates=[],blockers=[],shadows=[],masked=[];
  let otherLight=false,skipped=0;
  const cones=Array.from({length:6},()=>Array.from({length:5},()=>new Plane()));
  function restore(detail){
    for(const o of masked)o.visible=true;
    if(detail)for(let i=0;i<skipped;i++)detail(masked[i]);
    skipped=0;
    masked.length=candidates.length=blockers.length=shadows.length=0;
  }
  function begin(){
    // Keep shadow casters even behind the player. Use a scratch shadow so
    // reflections still see the matrices of the last completed depth pass.
    otherLight=false;
    for(const light of scene.children){
      const s=light.shadow;
      if(!s||!light.castShadow||!light.visible||!(s.autoUpdate||s.needsUpdate))continue;
      if(!light.isDirectionalLight){otherLight=true;return}
      let probe=probes.get(s);
      if(!probe){probe=s.clone();probes.set(s,probe)}
      probe.camera.projectionMatrix.copy(s.camera.projectionMatrix);
      probe.camera.up.copy(s.camera.up);
      probe.updateMatrices(light);shadows.push(probe.getFrustum());
    }
  }
  function casting(o,box){
    if(!o.castShadow)return false;
    if(otherLight)return true;
    for(const frustum of shadows)if(frustum.intersectsBox(box))return true;
    return false;
  }
  function skip(o,view,forecast){
    const box=o.geometry.boundingBox;
    if(!box||o.children.length||!o.frustumCulled||!o.layers.test(camera.layers))return false;
    if(!view.intersectsBox(box)){
      if(casting(o,box)||forecast&&forecast.intersectsBox(box))return false;
      o.visible=false;masked.push(o);skipped++;return true;
    }
    candidates.push(o);
    const g=o.geometry,m=o.material;
    if(!o.name.endsWith('/wall')||!m.visible||m.transparent||!m.depthWrite||m.alphaTest||
       m.side!==DoubleSide||g.drawRange.count!==Infinity||box.distanceToPoint(camera.position)>90)return false;
    let faces=cached.get(g);
    if(!faces){faces=panels(g);cached.set(g,faces)}
    for(const f of faces){
      const distance=Math.abs(f.plane.distanceToPoint(camera.position));
      if(distance<camera.near+1)continue;
      const r2=f.centre.distanceToSquared(camera.position);
      f.score=f.area*distance/(r2*Math.sqrt(r2));
      if(f.score>.065&&view.containsPoint(f.centre))blockers.push(f);
    }
    return false;
  }
  function hide(){
    if(!blockers.length)return;
    const eye=camera.position;
    let count=0;
    if(blockers.length>cones.length)blockers.sort((a,b)=>b.score-a.score);
    for(const f of blockers){
      const cone=cones[count++],v=f.points;
      cone[0].copy(f.plane);
      if(cone[0].distanceToPoint(eye)>0)cone[0].negate();
      for(let j=0;j<4;j++){
        const p=cone[j+1].setFromCoplanarPoints(eye,v[j],v[(j+1)%4]);
        if(p.distanceToPoint(f.centre)<0)p.negate();
      }
      if(count===cones.length)break;
    }
    for(const o of candidates){
      if(!o.visible)continue;
      const box=o.geometry.boundingBox;
      for(let j=0;j<count;j++)if(covered(box,cones[j])){
        if(!casting(o,box)){o.visible=false;masked.push(o)}
        break;
      }
    }
  }
  return {begin,skip,hide,restore};
}
