import {DoubleSide,Matrix4,Plane,Vector3} from 'three';

// A full grid row across the sight cone is a conservative occluder. The
// surface is linear between adjacent row vertices. Never infer a ridge
// from a single sample or from the height at the centre of a building.
function behindRidge(grid,eye,{min,max}){
  const {nx,nz,step,h}=grid;
  const alongZ=Math.abs(min.z+max.z-2*eye.z)>=Math.abs(min.x+max.x-2*eye.x);
  const v=alongZ?'z':'x',u=alongZ?'x':'z';
  const sign=min[v]>eye[v]?1:-1;
  const near=sign>0?min[v]-eye[v]:eye[v]-max[v];
  if(near<210)return false;
  // Hold the test across small camera movements, including head bob.
  // At each cross section bound all possible projections of the eight
  // corners from every point in the cached 8 x 8 x 1 m eye box.
  const far=near+max[v]-min[v],y=eye.y+.5;
  const du=alongZ?1:nx,dv=alongZ?nx:1;
  const columns=alongZ?nx:nz,rows=alongZ?nz:nx;
  const first=Math.round((eye[v]-grid[v])/step)+sign*2;
  for(let j=first;j>=0&&j<rows;j+=sign){
    const d=(grid[v]+step*j-eye[v])*sign;
    if(d>=near-4)break;
    const a=(d-4)/(far-4),b=(d+4)/(near+4);
    const top=y+(max.y-y)*(max.y>y?b:a)+.2;
    const l=eye[u]-4,r=eye[u]+4;
    const lo=Math.floor((l+(min[u]-l)*(min[u]<l?b:a)-grid[u])/step);
    const hi=Math.ceil((r+(max[u]-r)*(max[u]>r?b:a)-grid[u])/step);
    if(lo<0||hi>=columns)continue;
    let i=lo;
    while(i<=hi&&h[j*dv+i*du]>top)i++;
    if(i>hi)return true;
  }
  return false;
}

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
  const land=scene.children.find(o=>o.userData.terrainGrid);
  const centre=new Vector3(Infinity,0,0),identity=new Matrix4();
  let ridges=new WeakMap(),grid;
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
    grid=land?.visible&&land.material.visible&&land.material.depthWrite&&!land.material.transparent&&
      land.matrixWorld.equals(identity)&&land.layers.test(camera.layers)&&camera.isPerspectiveCamera?
      land.userData.terrainGrid:null;
    const eye=camera.position;
    if(grid&&(Math.abs(eye.x-centre.x)>4||Math.abs(eye.z-centre.z)>4||Math.abs(eye.y-centre.y)>.5)){
      centre.copy(eye);ridges=new WeakMap();
    }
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
    if(grid){
      let blocked=ridges.get(box);
      if(blocked===undefined){blocked=behindRidge(grid,centre,box);ridges.set(box,blocked)}
      if(blocked&&!casting(o,box)){o.visible=false;masked.push(o);skipped++;return true}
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
