import * as T from 'three';

// Group every four adjacent triangles in one box. Every sixteen boxes
// share a parent bound. Levels use contiguous min/max pairs, so even a
// room-spanning roof face is indexed once, without per-cell arrays.
const stride=4*3,run=16;
function packets(boxes,start,v,ids,count){
  for(let i=0;i<count;start+=6){
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    const stop=Math.min(count,i+stride);
    for(;i<stop;i++){
      const k=3*(ids?ids[i]:i),x=v[k],y=v[k+1],z=v[k+2];
      if(x<x0)x0=x;if(x>x1)x1=x;
      if(y<y0)y0=y;if(y>y1)y1=y;
      if(z<z0)z0=z;if(z>z1)z1=z;
    }
    boxes[start]=x0;boxes[start+1]=x1;boxes[start+2]=y0;
    boxes[start+3]=y1;boxes[start+4]=z0;boxes[start+5]=z1;
  }
}
function parent(boxes){
  const layer=new Float32Array(6*Math.ceil(boxes.length/(6*run)));
  for(let k=0,i=0;i<boxes.length;k+=6){
    const stop=Math.min(boxes.length,i+6*run);
    for(let q=0;q<6;q++)layer[k+q]=boxes[i+q];
    for(i+=6;i<stop;i+=6)for(let q=0;q<6;q+=2){
      if(boxes[i+q]<layer[k+q])layer[k+q]=boxes[i+q];
      if(boxes[i+q+1]>layer[k+q+1])layer[k+q+1]=boxes[i+q+1];
    }
  }
  return layer;
}

export function roomFlight(model,info,at){
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const mat=new T.Matrix4(),identity=new T.Matrix4(),ray=new T.Ray(),hit=new T.Vector3();
  const chunks=[],[l,bottom,r,t]=info.bounds;
  let top=0;
  model.updateMatrixWorld(true);
  model.traverse(o=>{
    if(!o.isMesh||/^(Outdoor|Exterior) /i.test(o.material.name))return;
    const {position}=o.geometry.attributes,ids=o.geometry.index?.array;
    const count=ids?.length??position.count,size=Math.ceil(count/stride),copies=o.isInstancedMesh?o.count:1;
    const leaves=new Float32Array(6*size*copies);
    // Static GLBs can use their existing positions directly. For thousands of
    // transformed seats, reuse one scratch array and retain only their bounds.
    const direct=!o.isInstancedMesh&&o.matrixWorld.equals(identity)&&position.isBufferAttribute&&
      !position.normalized&&position.itemSize===3&&position.array instanceof Float32Array;
    const v=direct?position.array:new Float32Array(position.count*3);
    for(let n=0;n<copies;n++){
      if(direct){
        for(let i=1;i<v.length;i+=3)if(v[i]>top&&Number.isFinite(v[i]))top=Math.min(70,v[i]);
      }else{
        if(o.isInstancedMesh){o.getMatrixAt(n,mat);mat.premultiply(o.matrixWorld)}
        else mat.copy(o.matrixWorld);
        for(let j=0;j<position.count;j++){
          a.fromBufferAttribute(position,j).applyMatrix4(mat).toArray(v,3*j);
          if(Number.isFinite(a.y))top=Math.max(top,Math.min(70,a.y));
        }
      }
      packets(leaves,6*size*n,v,ids,count);
    }
    const groups=parent(leaves);
    chunks.push({o,v:o.isInstancedMesh?null:v,ids,count,size,leaves,groups,roots:parent(groups)});
  });
  const p=new T.Vector3(),end=new T.Vector3(),lo=new T.Vector3(),hi=new T.Vector3();
  function overlaps(box,k){
    return box[k]<=hi.x&&box[k+1]>=lo.x&&box[k+2]<=hi.y&&box[k+3]>=lo.y&&box[k+4]<=hi.z&&box[k+5]>=lo.z;
  }
  // Match the Float32 coordinates used to build each instance bound.
  function point(vertex,position,j){
    vertex.fromBufferAttribute(position,j).applyMatrix4(mat);
    vertex.set(Math.fround(vertex.x),Math.fround(vertex.y),Math.fround(vertex.z));
  }
  // Keep the door reveal's two-metre grid clipping for cameras starting
  // just outside the room. Only check exact triangle hits, never the grid
  // covering a whole floor or roof during construction.
  const cell=x=>Math.floor(x*.5);
  function inside(){
    const x0=cell(Math.max(l-.2,Math.min(a.x,b.x,c.x))),x1=cell(Math.min(r+.2,Math.max(a.x,b.x,c.x)));
    const y0=cell(Math.max(0,Math.min(a.y,b.y,c.y))),y1=cell(Math.min(70,Math.max(a.y,b.y,c.y)));
    const z0=cell(Math.max(bottom-.2,Math.min(a.z,b.z,c.z))),z1=cell(Math.min(t+.2,Math.max(a.z,b.z,c.z)));
    if(!(x0<=x1&&y0<=y1&&z0<=z1))return false;
    return (x1-x0+1)*(y1-y0+1)*(z1-z0+1)>2048||
      (cell(hi.x)>=x0&&cell(lo.x)<=x1&&cell(hi.y)>=y0&&cell(lo.y)<=y1&&cell(hi.z)>=z0&&cell(lo.z)<=z1);
  }
  function blocked({o,v,ids,count,size},packet,span){
    const first=(packet%size)*stride,limit=Math.min(count,first+stride);
    if(!v){
      o.getMatrixAt(Math.floor(packet/size),mat);
      mat.premultiply(o.matrixWorld);
    }
    for(let i=first;i<limit;i+=3){
      const ia=ids?ids[i]:i,ib=ids?ids[i+1]:i+1,ic=ids?ids[i+2]:i+2;
      if(v){
        a.fromArray(v,3*ia);b.fromArray(v,3*ib);c.fromArray(v,3*ic);
      }else{
        const {position}=o.geometry.attributes;
        point(a,position,ia);point(b,position,ib);point(c,position,ic);
      }
      if(Math.min(a.y,b.y,c.y)>hi.y||Math.max(a.y,b.y,c.y)<lo.y||
         Math.min(a.x,b.x,c.x)>hi.x||Math.max(a.x,b.x,c.x)<lo.x||
         Math.min(a.z,b.z,c.z)>hi.z||Math.max(a.z,b.z,c.z)<lo.z)continue;
      if(ray.intersectTriangle(a,b,c,false,hit)&&hit.distanceToSquared(p)<span*span&&inside())return true;
    }
    return false;
  }
  function free(axis,delta){
    // Stop 15 cm short of glass or beams in front of the moving lens.
    const span=Math.abs(delta)+.15;
    ray.origin.copy(p);ray.direction.set(0,0,0).setComponent(axis,Math.sign(delta));
    ray.at(span,end);lo.copy(p).min(end);hi.copy(p).max(end);
    for(const chunk of chunks){
      const {leaves,groups,roots}=chunk;
      for(let g=0;g<roots.length;g+=6){
        if(!overlaps(roots,g))continue;
        const stop=Math.min(groups.length,(g+6)*run);
        for(let j=g*run;j<stop;j+=6){
          if(!overlaps(groups,j))continue;
          const last=Math.min(leaves.length,(j+6)*run);
          for(let k=j*run;k<last;k+=6){
            if(overlaps(leaves,k)&&blocked(chunk,k/6,span))return false;
          }
        }
      }
    }
    return true;
  }
  return function fly(height,x,y,z){
    p.set(at[0],height,at[1]);
    if(y&&p.y+y>.25&&p.y+y<top-.13&&free(1,y))p.y+=y;
    if(x&&p.x+x>l&&p.x+x<r&&free(0,x))p.x+=x;
    if(z&&p.z+z>bottom&&p.z+z<t&&free(2,z))p.z+=z;
    at[0]=p.x;at[1]=p.z;
    return p.y;
  };
}
