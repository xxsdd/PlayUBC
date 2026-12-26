import * as T from 'three';
import site from './library-site.json';
const [c,s]=site.axis,[x,z]=site.origin;
const east=new T.Vector3(c,0,-s);
export const reflection={
  courtRadiance:{value:null},courtVP:{value:new T.Matrix4()},courtOrigin:{value:new T.Vector3()},
  courtNormal:{value:new T.Vector3()},courtStrength:{value:0}
};
// A mirror camera behind the active bank of glazing. An asymmetric frustum
// only covers the physical facade, regardless of where the rider is looking.
// The crop plane lies just in front of the canopy, hiding the opposite side
// of the same building. Preserve the far sky dome as well as nearby trees.
export function courtProbe(){
  const lens=new T.PerspectiveCamera(),lastEye=new T.Vector3();
  let target,prior=0,stamp=-Infinity;
  return (renderer,scene,eye,seconds,tier,stats,prepareReflection)=>{
    const u=(eye.x-x)*c-(eye.z-z)*s,v=(eye.x-x)*s+(eye.z-z)*c;
    const side=u<37?1:-1;
    const wall=side===1?-39.62:115.37;
    const depth=(u-wall)*side, d=Math.hypot(depth,Math.max(0,Math.abs(v+263)-33));
    reflection.courtStrength.value=0;
    if(tier<2||d>84||depth<.6)return;
    const high=tier>2.5,size=high?1536:768;
    const moved=lastEye.distanceToSquared(eye)>(high?.025:.24);
    if(prior!==side||target?.width!==size||moved||seconds-stamp>.22||seconds<stamp){
      target??=new T.WebGLRenderTarget(size,size/2,{type:T.HalfFloatType,depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
      if(target.width!==size)target.setSize(size,size/2);
      const oldTarget=renderer.getRenderTarget(),shadow=renderer.shadowMap;
      const [auto,update]=[shadow.autoUpdate,shadow.needsUpdate];
      const a=2*wall-u;
      lens.position.set(x+c*a+s*v,eye.y,z-s*a+c*v);
      reflection.courtNormal.value.copy(east).multiplyScalar(side);
      reflection.courtOrigin.value.set(x+c*wall-s*263,eye.y,z-s*wall-c*263);
      lens.lookAt(lens.position.clone().add(reflection.courtNormal.value));
      lens.near=depth+(side===1?5.03:1.);lens.far=7500;
      const scale=lens.near/depth,centre=side*(-263-v);
      lens.projectionMatrix.makePerspective((centre-41)*scale,(centre+41)*scale,
        (117-eye.y)*scale,(84-eye.y)*scale,lens.near,lens.far);
      lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
      lens.updateMatrixWorld();
      reflection.courtVP.value.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse);
      // No framebuffer feedback, mirrored water recursion or stale camera shadows.
      reflection.courtRadiance.value=null;
      const skip=[],preview=prepareReflection?.(lens);
      try{
        scene.traverseVisible(obj=>{
          if(obj.isReflector||obj.material?.userData?.finishWater){obj.visible=false;skip.push(obj)}
          else preview?.(obj);
        });
        shadow.autoUpdate=false;shadow.needsUpdate=false;
        renderer.setRenderTarget(target);renderer.render(scene,lens);
        stats.reflectionUpdates=(stats.reflectionUpdates||0)+1;
      }finally{
        for(const m of skip)m.visible=true;
        shadow.autoUpdate=auto;shadow.needsUpdate=update;
        renderer.setRenderTarget(oldTarget);
      }
      stamp=seconds;prior=side;lastEye.copy(eye);
    }
    reflection.courtRadiance.value=target.texture;
    const fade=1-T.MathUtils.smoothstep(u,21,37);
    reflection.courtStrength.value=.942*(side===1?fade:1-T.MathUtils.smoothstep(-u,-50,-37))
      *(1-T.MathUtils.smoothstep(d,56,84))*T.MathUtils.smoothstep(depth,.6,2.2);
  };
}

