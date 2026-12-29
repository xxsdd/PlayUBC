import * as T from 'three';

// Flight can cross desks, balconies and stairs at different heights. Store
// actual triangles rather than extruding the walking rectangles to the roof.
// Built only for the one room being flown, never on normal phone visits.
export function roomFlight(model,info,at){
  const cells=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const mat=new T.Matrix4(),ray=new T.Ray(),hit=new T.Vector3();
  const cell=x=>Math.floor(x*.5),key=(x,y,z)=>x+512*(y+512*z);
  const chunks=[],wide=[];
  const [l,bottom,r,t]=info.bounds;
  let top=0;
  model.updateMatrixWorld(true);
  model.traverse(o=>{
    if(!o.isMesh||/^(Outdoor|Exterior) /i.test(o.material.name))return;
    const {position}=o.geometry.attributes,index=o.geometry.index;
    for(let n=0;n<(o.isInstancedMesh?o.count:1);n++){
      if(o.isInstancedMesh){o.getMatrixAt(n,mat);mat.premultiply(o.matrixWorld)}
      else mat.copy(o.matrixWorld);
      const v=new Float32Array(position.count*3);
      for(let j=0;j<position.count;j++){
        a.fromBufferAttribute(position,j).applyMatrix4(mat).toArray(v,3*j);
        if(Number.isFinite(a.y))top=Math.max(top,Math.min(70,a.y));
      }
      const ids=index?.array,base=chunks.push({v,ids})-1;
      for(let i=0;i<(ids?.length??position.count);i+=3){
        a.fromArray(v,3*(ids?ids[i]:i));b.fromArray(v,3*(ids?ids[i+1]:i+1));c.fromArray(v,3*(ids?ids[i+2]:i+2));
        const x0=cell(Math.max(l-.2,Math.min(a.x,b.x,c.x))),x1=cell(Math.min(r+.2,Math.max(a.x,b.x,c.x)));
        const y0=cell(Math.max(0,Math.min(a.y,b.y,c.y))),y1=cell(Math.min(70,Math.max(a.y,b.y,c.y)));
        const z0=cell(Math.max(bottom-.2,Math.min(a.z,b.z,c.z))),z1=cell(Math.min(t+.2,Math.max(a.z,b.z,c.z)));
        if(!(x0<=x1&&y0<=y1&&z0<=z1))continue;
        // Large diagonal faces would otherwise populate millions of bins.
        if((x1-x0+1)*(y1-y0+1)*(z1-z0+1)>2048){wide.push(base,i);continue}
        for(let x=x0;x<=x1;x++)
          for(let z=z0;z<=z1;z++)
            for(let y=y0;y<=y1;y++){
              const k=key(x,y,z);
              let s=cells.get(k);
              if(!s){s=[];cells.set(k,s)}
              s.push(base,i);
            }
      }
    }
  });
  // Sweep through every bin intersected by the camera near plane's centre.
  // A 15 cm stand-off keeps glass and beams ahead of the lens.
  const p=new T.Vector3(),end=new T.Vector3(),lo=new T.Vector3(),hi=new T.Vector3();
  function blocked(s,span){
    for(let j=0;j<s.length;j+=2){
      const {v,ids}=chunks[s[j]],i=s[j+1];
      a.fromArray(v,3*(ids?ids[i]:i));b.fromArray(v,3*(ids?ids[i+1]:i+1));c.fromArray(v,3*(ids?ids[i+2]:i+2));
      if(ray.intersectTriangle(a,b,c,false,hit)&&hit.distanceToSquared(p)<span*span)return true;
    }
    return false;
  }
  function free(axis,delta){
    const span=Math.abs(delta)+.15;
    ray.origin.copy(p);ray.direction.set(0,0,0).setComponent(axis,Math.sign(delta));
    if(blocked(wide,span))return false;
    ray.at(span,end);lo.copy(p).min(end);hi.copy(p).max(end);
    for(let x=cell(lo.x);x<=cell(hi.x);x++)for(let y=cell(lo.y);y<=cell(hi.y);y++)
      for(let z=cell(lo.z);z<=cell(hi.z);z++){
        const s=cells.get(key(x,y,z));if(s&&blocked(s,span))return false;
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
