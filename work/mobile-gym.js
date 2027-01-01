import {Box3,BufferAttribute,BufferGeometry,DoubleSide,Frustum,Matrix4,Sphere} from 'three';

// Each short length of knotted cord was exported as an open triangular
// prism. Keep its broadest double-sided face as seen from the court. The
// vertices, UVs and normals are authored data, including the taper at the
// bottom of each net. Non-net geometry in these batches stays untouched.
function cords(mesh,side){
  const g=mesh.geometry,p=g.attributes.position,src=g.index.array;
  if(mesh.material.side!==DoubleSide||g.groups.length||!p||p.count!==(side?6119:6210))return;
  const strands=side?384:864;
  const dst=new src.constructor(src.length-strands*12);
  let n=0;
  for(let i=0;i<src.length;){
    const a=src[i],b=src[i+1],c=src[i+2],d=src[i+5],e=src[i+7],f=src[i+8];
    const y=p.getY(a);
    if(y>=2.62&&y<=3.06&&src[i+3]===a&&src[i+4]===c&&src[i+6]===b&&
        src[i+9]===b&&src[i+10]===f&&src[i+11]===c&&src[i+12]===e&&
        src[i+13]===a&&src[i+14]===d&&src[i+15]===e&&src[i+16]===d&&src[i+17]===f){
      let best=i,width=0;
      for(let k=i;k<i+18;k+=6){
        const u=src[k],v=src[k+1];
        const span=Math.abs(side?p.getZ(u)-p.getZ(v):p.getX(u)-p.getX(v));
        if(span>width){width=span;best=k}
      }
      for(let k=0;k<6;k++)dst[n++]=src[best+k];
      i+=18;
    }else{
      dst[n++]=src[i++];dst[n++]=src[i++];dst[n++]=src[i++];
    }
  }
  return n===dst.length?new BufferAttribute(dst,1):null;
}

// The phone sees the surveyed outdoor model through the windows, even
// without a live campus render. The original batch spans 413 m.
// These triangle ends follow the original building and tree-line batches.
// Preserve every face and vertex in order, sharing the original attribute
// arrays. Smaller local indices halve index memory and let Three cull the
// blocks behind the player without an extra camera, LOD swap or texture.
const blocks=[[1188,3700,7216,11284],[14440,16876],[21730,26584,29680],
  [32466,37488,44032],[45964,49146,54364,55772]];

// Trim only the invisible ends of each run. Keeping internal gaps costs a few
// extra triangles, but all sixteen blocks need at most five submissions.
// No vertex or index data changes when turning or crossing the threshold.
function cropRun(ranges){
  const frustum=new Frustum(),projection=new Matrix4();
  return function(renderer,scene,camera,geometry){
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld);
    frustum.setFromProjectionMatrix(projection);
    let first=0,last=ranges.length-1;
    while(first<=last&&!frustum.intersectsBox(ranges[first].box))first++;
    while(last>first&&!frustum.intersectsBox(ranges[last].box))last--;
    if(first>last)geometry.setDrawRange(0,0);
    else geometry.setDrawRange(ranges[first].start,ranges[last].end-ranges[first].start);
  };
}
function exteriorBlocks(mesh){
  const g=mesh.geometry,src=g.index.array;
  const attrs=Object.entries(g.attributes);
  if(!mesh.parent||g.groups.length||g.attributes.position?.count!==66018||
     g.attributes.position.itemSize!==3||g.attributes.position.normalized||
     !g.attributes.color||attrs.some(([,a])=>!a.isBufferAttribute||a.count!==66018))return;
  const parts=[];
  let first=0,base=0;
  for(const group of blocks){
    const stop=group[group.length-1]*3,indices=new Uint16Array(stop-first);
    const ranges=[],box=new Box3(),p=g.attributes.position;
    let last=base-1;
    let start=first;
    for(const end of group){
      const from=last+1;
      for(let i=start;i<end*3;i++){
        const vertex=src[i];
        if(vertex<from||vertex-base>=65535)return;
        indices[i-first]=vertex-base;
        if(vertex>last)last=vertex;
      }
      const bounds=new Box3().setFromArray(p.array.subarray(3*from,3*(last+1)));
      box.union(bounds);
      ranges.push({start:start-first,end:end*3-first,box:bounds});
      start=end*3;
    }
    const part=new BufferGeometry();
    part.setIndex(new BufferAttribute(indices,1));
    for(const [key,a] of attrs){
      const data=a.array.subarray(base*a.itemSize,(last+1)*a.itemSize);
      part.setAttribute(key,new BufferAttribute(data,a.itemSize,a.normalized));
    }
    part.boundingBox=box;
    part.boundingSphere=box.getBoundingSphere(new Sphere());
    parts.push({part,ranges});
    base=last+1;
    first=stop;
  }
  if(base!==g.attributes.position.count)return;
  for(let i=0;i<parts.length;i++){
    const chunk=i?mesh.clone(false):mesh;
    chunk.geometry=parts[i].part;
    chunk.onBeforeRender=cropRun(parts[i].ranges);
    if(i)mesh.parent.add(chunk);
  }
}

export function compactMobileGym(model){
  let side,end,exterior;
  model.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||!o.geometry.index)return;
    if(o.material.name==='Porcelain'&&o.geometry.index.count===4606*3)side=o;
    if(o.material.name==='Canvas rail'&&o.geometry.index.count===5724*3)end=o;
    if(o.material.name==='Outdoor scenery'&&o.geometry.index.count===55772*3)exterior=o;
  });
  if(side&&end){
    const left=cords(side,true),right=cords(end,false);
    if(left&&right){side.geometry.setIndex(left);end.geometry.setIndex(right)}
  }
  if(exterior)exteriorBlocks(exterior);
}
