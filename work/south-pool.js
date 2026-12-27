import * as T from 'three';

// Register the basin without attaching a recursive onBeforeRender hook. The
// main scene itself renders into HDR, so a non-null target isn't a reliable
// test for a secondary camera (the old mirror was skipped at high quality).
const basins=new WeakMap();
export function reflectSauder(water){
  const mirror=new T.PerspectiveCamera();
  mirror.matrixAutoUpdate=false;
  const transform=new T.Matrix4(),amount={value:0},image={value:null};
  Object.assign(water.material.uniforms,{
    plazaMatrix:{value:transform},plazaFade:amount,plazaImage:image
  });
  let target,previous=-Infinity;
  const centre=new T.Vector3(),plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4();
  const flip=new T.Matrix4().makeScale(-1,1,1),reflect=new T.Matrix4().makeScale(1,-1,1);
  const horizon=new T.Vector3(0,1,0);
  const lens=new T.Matrix4(),frustum=new T.Frustum(),lastLens=new T.Matrix4();
  water.geometry.computeBoundingSphere();
  let host=water;
  while(host.parent)host=host.parent;
  // The root may not have been mounted when the basin is created.
  water.addEventListener('added',()=>{let scene=water;while(scene.parent)scene=scene.parent;basins.set(scene,draw)});
  function draw(renderer,scene,camera,seconds,tier,reflection){
    amount.value=0;
    if(tier<=0)return;
    water.updateWorldMatrix(true,false);
    centre.setFromMatrixPosition(water.matrixWorld);
    const d=camera.position.distanceTo(centre);
    if(d>52||camera.position.y<=centre.y+.03)return;
    camera.updateMatrixWorld();
    lens.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(lens);
    // The basin is a horizontal disk. A 20 m high bounding sphere used to
    // request a full mirror pass even when looking above the fountain.
    const radius=water.geometry.boundingSphere.radius*water.matrixWorld.getMaxScaleOnAxis();
    for(const p of frustum.planes){
      if(p.distanceToPoint(centre)<-radius*Math.hypot(p.normal.x,p.normal.z)-.05)return;
    }
    amount.value=1-T.MathUtils.smoothstep(d,29,52);
    // Ripples and jets animate in the main pass. Reuse the reflected
    // scene for a few frames when the camera and projection are identical.
    const pocket=tier<1,still=lastLens.equals(lens);
    const hz=pocket?(still?1:8):tier===3?55:still?8:tier===1?14:23;
    if(seconds-previous<1/hz&&seconds>=previous&&target)return;
    previous=seconds;lastLens.copy(lens);
    const w=pocket?288:tier===3?1280:720;
    if(!target){
      target=new T.WebGLRenderTarget(w,Math.round(w/camera.aspect),{
        type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
      image.value=target.texture;
    }
    target.setSize(w,Math.max(64,Math.min(pocket?512:1536,Math.round(w/camera.aspect))));
    reflect.setPosition(0,2*centre.y,0);
    mirror.matrix.multiplyMatrices(reflect,camera.matrixWorld).multiply(flip);
    mirror.matrix.decompose(mirror.position,mirror.quaternion,mirror.scale);
    mirror.updateMatrixWorld(true);
    mirror.near=camera.near;mirror.far=camera.far;mirror.aspect=camera.aspect;
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    // The water plane replaces the near plane. This removes below-grade
    // terrain without clipping the skyline reflected at grazing incidence.
    plane.setFromNormalAndCoplanarPoint(horizon,centre).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const m=mirror.projectionMatrix.elements;
    q.set((Math.sign(clip.x)+m[8])/m[0],(Math.sign(clip.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
    if(clip.dot(q)<=.0001){amount.value=0;return}
    clip.multiplyScalar(2/clip.dot(q));
    m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    transform.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const shadow=renderer.shadowMap,auto=shadow.autoUpdate,dirty=shadow.needsUpdate;
    const old=renderer.getRenderTarget(),hidden=[];
    const preview=pocket?null:reflection?.(mirror);
    try{
      scene.traverseVisible(obj=>{
        // A phone mirror may see an entire cold block behind the player.
        // Only reuse already linked draws; never warm hidden materials here.
        const cold=pocket&&obj.material&&renderer.properties&&
          (obj.material.transparent||!renderer.properties.get(obj.material).currentProgram);
        if(obj===water||obj.isReflector||obj.material?.userData?.finishWater||cold){obj.visible=false;hidden.push(obj)}
        else preview?.(obj);
      });
      shadow.autoUpdate=false;shadow.needsUpdate=false;
      renderer.setRenderTarget(target);renderer.render(scene,mirror);
    }finally{
      for(const obj of hidden)obj.visible=true;
      shadow.autoUpdate=auto;shadow.needsUpdate=dirty;
      renderer.setRenderTarget(old);
    }
  }
  basins.set(host,draw);
  water.geometry.addEventListener('dispose',()=>{target?.dispose();basins.delete(host)});
}
export function piperReflection(renderer,scene,camera,seconds,tier,reflection){
  basins.get(scene)?.(renderer,scene,camera,seconds,tier,reflection);
}
