import {BufferAttribute,DynamicDrawUsage,Vector3,Frustum,Matrix4,Sphere,Box3,Group,MeshLambertMaterial,DoubleSide} from 'three';

// Split only the static, world-space terrain and facade index lists. A single
// draw per material remains, but triangles in cells behind the camera are
// never sent to the GPU. Keep nearby shadow casters on all sides.
function cellIndex(mesh,margin){
  const g=mesh.geometry,pos=g.attributes.position,idx=g.index?.array;
  const length=idx?.length??pos.count;
  if(length<9000)return null;
  const cells=new Map(),pt=new Vector3();
  for(let i=0;i<length;i+=3){
    pt.fromBufferAttribute(pos,idx?idx[i]:i);
    const key=Math.floor(pt.x/140)*4096+Math.floor(pt.z/140);
    let cell=cells.get(key);
    if(!cell){cell={box:new Box3(),ids:[]};cells.set(key,cell)}
    for(let j=i;j<i+3;j++){
      const k=idx?idx[j]:j;
      cell.ids.push(k);cell.box.expandByPoint(pt.fromBufferAttribute(pos,k));
    }
  }
  const Index=pos.count<65535?Uint16Array:Uint32Array;
  for(const cell of cells.values()){
    cell.ids=new Index(cell.ids);
    cell.sphere=cell.box.getBoundingSphere(new Sphere());
    cell.sphere.radius+=28;
  }
  const buf=new BufferAttribute(new Index(length),1).setUsage(DynamicDrawUsage);
  g.setIndex(buf);
  return (eye,view)=>{
    let n=0;
    for(const {sphere,ids} of cells.values()){
      if(sphere.distanceToPoint(eye)>margin&&!view.intersectsSphere(sphere))continue;
      buf.array.set(ids,n);n+=ids.length;
    }
    g.setDrawRange(0,n);
    buf.clearUpdateRanges();
    if(n){buf.addUpdateRange(0,n);buf.needsUpdate=true}
  };
}

function viewCells(scene,camera,mobile){
  const update=scene.children.filter(m=>m.userData.campusGrid).map(m=>cellIndex(m,mobile?74:158)).filter(Boolean);
  const eye=new Vector3(Infinity,0,0),matrix=new Matrix4(),view=new Frustum();
  const previous=new Matrix4(),pose=camera.quaternion.clone();
  return ()=>{
    if(eye.distanceToSquared(camera.position)<12**2&&pose.angleTo(camera.quaternion)<.055&&previous.equals(camera.projectionMatrix))return;
    camera.updateMatrixWorld();eye.copy(camera.position);pose.copy(camera.quaternion);
    previous.copy(camera.projectionMatrix);
    // Widen by 12% for small turns between index updates.
    matrix.copy(previous);matrix.elements[0]*=.88;matrix.elements[5]*=.88;
    view.setFromProjectionMatrix(matrix.multiply(camera.matrixWorldInverse));
    for(const refresh of update)refresh(eye,view);
  };
}


// Mesh detail and shader preparation use the same view. Keep the near
// shadow casters, but never compile the whole city just to enter a street.
export function viewScope(renderer,scene,camera,mobile=false){
  const updateCells=viewCells(scene,camera,mobile);
  const bounds=new Sphere(),hidden=[],distant=[];
  const facade=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
  const previous=new Vector3(Infinity,0,0),view=new Frustum(),matrix=new Matrix4();
  const parallel=renderer.extensions.has('KHR_parallel_shader_compile');
  const batch=new Group();
  let prepared=new WeakMap(),lastTarget;
  function detail(o){
    if(!o.isMesh||!o.frustumCulled||o.isInstancedMesh||o.isBatchedMesh||o.isSkinnedMesh||o.userData.campusGrid)return;
    const g=o.geometry;
    if(!g.boundingSphere)g.computeBoundingSphere();
    bounds.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
    // Preserve terrain, sky and the skyline. Beyond scan range the full-size
    // facades keep their vertex colours and room lights, without compiling
    // a different surface shader for every block behind the foreground.
    if(bounds.radius>180)return;
    const distance=bounds.distanceToPoint(camera.position);
    if(distance<(mobile?110:161)+.45*bounds.radius)return;
    if(g.attributes.finishType&&o.name.endsWith('/wall')){
      distant.push(o,o.material);o.material=facade;
    }else if(!g.attributes.finishType&&bounds.radius>27){
      return;
    }else if(!g.attributes.finishType||!o.name.endsWith('/window')){
      hidden.push(o);o.visible=false;
    }
  }
  function prepare(o){
    if(!o.isMesh||!o.material||prepared.get(o)===o.material||!o.layers.test(camera.layers))return;
    if(o.frustumCulled&&!view.intersectsObject(o))return;
    prepared.set(o,o.material);
    const leaf=Object.create(o);leaf.children=[];batch.children.push(leaf);
  }

  return (target,draw,progress)=>{
    const changed=target!==lastTarget;
    if(changed){prepared=new WeakMap();lastTarget=target}
    const jump=changed||previous.distanceToSquared(camera.position)>50**2;
    previous.copy(camera.position);
    updateCells();
    const auto=scene.matrixWorldAutoUpdate;
    if(auto)scene.updateMatrixWorld();
    scene.matrixWorldAutoUpdate=false;
    try{
      scene.traverseVisible(detail);
      if(jump&&parallel){
        camera.updateMatrixWorld();
        view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
        scene.traverseVisible(prepare);
        if(batch.children.length){
          // compileAsync submits the batch before returning; only polling
          // continues asynchronously. Restore live objects immediately.
          const prior=renderer.getRenderTarget();
          try{
            progress?.(.28);
            renderer.setRenderTarget(target);
            return renderer.compileAsync(batch,camera,scene).then(()=>progress?.(.94));
          }finally{renderer.setRenderTarget(prior)}
        }
      }
      return draw();
    }finally{
      scene.matrixWorldAutoUpdate=auto;
      batch.children.length=0;
      for(const o of hidden)o.visible=true;
      for(let i=0;i<distant.length;i+=2)distant[i].material=distant[i+1];
      hidden.length=distant.length=0;
    }
  };
}
