import {dropShader,rainLevel} from './campus-weather.js';
import * as T from 'three';

// The reflected buildings use a separate light rig and shader variants.
export const pondReflections=new WeakMap();

// Mirror only the museum geometry. The pool edge follows the survey surface,
// while rays are projected onto the mean water level to keep the pillars upright.
export function reflectHall(pool,meshes,night){
  const proxy=new T.Scene(),mirror=new T.PerspectiveCamera();
  pondReflections.set(pool,proxy);
  const still=pool.name.startsWith('VBL10230/');
  mirror.matrixAutoUpdate=false;
  const sky=new T.HemisphereLight(),sun=new T.DirectionalLight();
  proxy.add(sky,sun);
  for(const [mesh] of meshes){
    if(mesh!==pool)proxy.add(new T.Mesh(mesh.geometry,mesh.material));
  }
  const matrix=new T.Matrix4(),center=pool.geometry.boundingSphere.center;
  const level=center.y;
  const reflection=new T.Matrix4().makeScale(1,-1,1).setPosition(0,2*level,0);
  const flip=new T.Matrix4().makeScale(-1,1,1);
  const opacity={value:0},picture={value:null},waterTime={value:0};
  let rt;
  const mat=pool.material,prior=mat.onBeforeCompile;
  mat.userData.finishWater=true;
  mat.customProgramCacheKey=()=>still?'nitobe-water-projection-v2':'moa-water-projection-v2';
  mat.onBeforeCompile=(shader,renderer)=>{
    prior.call(mat,shader,renderer);
    Object.assign(shader.uniforms,{rainRate:rainLevel,hallMatrix:{value:matrix},hallImage:picture,hallFade:opacity,meanY:{value:level},waterTime});
    shader.fragmentShader=dropShader+'uniform mat4 hallMatrix; uniform sampler2D hallImage; uniform float hallFade, meanY, waterTime;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(hallFade>.001) {
          vec4 uvw=hallMatrix*vec4(stageP.x,meanY,stageP.z,1.);
          vec2 uv=uvw.xy/uvw.w*.5+.5;
          float band=stageP.x*.371-stageP.z*.928;
          float along=stageP.x*.928+stageP.z*.371;
          vec2 wave=texture2D(detailBits,vec2(band*.022,along*.52)+vec2(.07, .042)*waterTime).rg-.5;
          uv+=wave*${still?'vec2(.004,.008)':'vec2(.009,.017)'}+.0013*sin(vec2(27.,5.)*along+waterTime*1.7+band*.3);
          vec2 rimEdge=min(uv,vec2(1.)-uv);
          vec4 reflected=texture2D(hallImage,uv);
          float edge=smoothstep(.0,.019,min(rimEdge.x,rimEdge.y));
          float fresnel=pow(1.-abs(normalize(cameraPosition-stageP).y),2.);
          vec3 baseCol=mix(vec3(.019,.048,.05),vec3(.003,.007,.011),terminalNight);
          float reeds=texture2D(detailBits,stageP.xz*vec2(.011,.022)).r;
          vec3 skyTint=mix(vec3(.092,.144,.169),vec3(.002,.005,.009),terminalNight);
          ${still?`// The sheltered pond reflects the canopy between the mirrored maples.
          skyTint=mix(mix(vec3(.022,.049,.017),vec3(.119,.156,.051),
            smoothstep(.28,.75,reeds+wave.x*.09)),vec3(.003,.006,.008),terminalNight);
          baseCol=mix(vec3(.03,.042,.011),baseCol,terminalNight);`:''}
          vec3 waterCol=mix(baseCol,outgoingLight,.19+.14*wave.x);
          waterCol=mix(waterCol,skyTint,(.26+fresnel*.56)*(.77+.31*reeds));
          waterCol=mix(waterCol,reflected.rgb*vec3(.92,.97,.99),reflected.a*(.65+.33*fresnel)*edge);
          outgoingLight=mix(outgoingLight,waterCol,hallFade);
        }
        if(rainRate>.01)outgoingLight+=vec3(.21,.25,.29)*dropRings(stageP.xz,waterTime)*(1.-terminalNight*.7);
        #include <opaque_fragment>
        #ifdef FINISH_REFLECTIONS
          gl_FragColor.a=-.38;
        #endif`);
  };
  pool.onBeforeRender=(renderer,scene,camera)=>{
    const distance=center.distanceTo(camera.position);
    opacity.value=camera.isPerspectiveCamera?1-T.MathUtils.smoothstep(distance,78,122):0;
    if(!opacity.value)return;
    if(!rt){
      rt=new T.WebGLRenderTarget(640,360,{type:T.HalfFloatType});
      picture.value=rt.texture;
    }
    waterTime.value=performance.now()*.001;
    for(const source of scene.children){
      if(source.isHemisphereLight)sky.copy(source,false);
      if(source.isDirectionalLight){sun.position.copy(source.position).sub(source.target.position);sun.color.copy(source.color);sun.intensity=source.intensity;}
    }
    if(!sky.intensity)sky.intensity=.3*(1-night.value);
    mirror.matrix.multiplyMatrices(reflection,camera.matrixWorld).multiply(flip);
    mirror.updateMatrixWorld(true);
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const target=renderer.getRenderTarget(),clear=renderer.getClearAlpha();
    try{
      renderer.setRenderTarget(rt);
      renderer.setClearAlpha(0);
      renderer.state.buffers.depth.setMask(true);
      renderer.clear();
      renderer.render(proxy,mirror);
    }finally{
      renderer.setRenderTarget(target);
      renderer.setClearAlpha(clear);
    }
  };
  pool.geometry.addEventListener('dispose',()=>rt?.dispose());
}
