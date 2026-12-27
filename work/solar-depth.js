import * as T from 'three';
import {handheldHDR} from './lighting-budget.js';

// One directional emitter, two orthographic depth captures. The second light
// contributes no energy. It gives Three the correct skinning, foliage cutouts,
// culling and normal bias for the outer capture without a second scene.
const extent=144;
const filter=String.raw`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS == 2 && defined(SHADOWMAP_TYPE_PCF)
float ubcBorder(vec2 uv){
  vec2 e=min(uv,1.-uv);
  return min(e.x,e.y);
}
// Stable, sub-texel tent filter. A 3x3 binomial kernel is translated within
// a 4x4 footprint instead of snapping 17 comparisons as the receiver moves.
float ubcTent(sampler2D tex,vec3 q,vec2 res){
  vec2 st=q.xy*res-.5, f=fract(st);
  vec4 wx=mix(vec4(1.,2.,1.,0.),vec4(0.,1.,2.,1.),f.x);
  vec4 wy=mix(vec4(1.,2.,1.,0.),vec4(0.,1.,2.,1.),f.y);
  ivec2 origin=ivec2(floor(st))-ivec2(1);
  float sum=0.;
  // Keep the D3D compiler from inlining 16 packed-depth reads separately
  // at each call site. Both shadow textures are at least 1024 square.
  int taps=min(4,int(res.x));
  for(int j=0;j<taps;++j){
    for(int k=0;k<taps;++k){
      float z=unpackRGBAToDepth(texelFetch(tex,origin+ivec2(k,j),0));
      sum+=wx[k]*wy[j]*step(q.z,z);
    }
  }
  return sum*.0625;
}
float ubcPenumbra(vec3 q,vec2 res,float softness){
  // Estimate penumbra from receiver/blocker separation along the sun ray.
  // 372 m shadow depth, 92 m span. Small contact gaps stay crisp. Bound
  // softness for high structures so isolated leaf silhouettes don't vanish.
  vec2 texel=1./res;
  float blocked=0.,travel=0.;
  vec2 axis=vec2(.94,.34);
  for(int j=0;j<min(5,int(res.x));++j){
    vec2 at=q.xy+texel*axis*(j==0?0.:1.76);
    float dz=q.z-unpackRGBAToDepth(textureLod(directionalShadowMap[0],at,0.));
    float ok=step(.0001,dz);
    blocked+=ok;
    travel+=ok*clamp(dz*372.,0.,24.);
    axis=vec2(-axis.y,axis.x);
  }
  float radius=clamp(travel/max(1.,blocked)*.00465*res.x/92.,.92,3.65);
  radius*=clamp(softness*.54,.88,1.42);
  if(radius<1.15)return ubcTent(directionalShadowMap[0],q,res);
  // A flat receiver needs no extra bias. Compensate steep faces using
  // the footprint of the filter rather than detaching all contact edges.
  float z=q.z-.000038*(radius-1.);
  float a=0.;
  vec2 v=vec2(.985,.172);
  for(int j=0;j<min(20,int(res.x));++j){
    vec2 uv=q.xy+texel*v*radius*sqrt((float(j)+.5)*.05);
    a+=step(z,unpackRGBAToDepth(textureLod(directionalShadowMap[0],uv,0.)));
    v=mat2(-.73737,.67549,-.67549,-.73737)*v;
  }
  return a*.05;
}
float ubcSun(){
  vec3 nearQ=vDirectionalShadowCoord[0].xyz;
  vec3 farQ=vDirectionalShadowCoord[1].xyz;
  nearQ.z+=directionalLightShadows[0].shadowBias;
  farQ.z+=directionalLightShadows[1].shadowBias;
  float local=smoothstep(.012,.124,ubcBorder(nearQ.xy))*step(0.,nearQ.z)*step(nearQ.z,1.);
  float region=smoothstep(.008,.16,ubcBorder(farQ.xy))*step(0.,farQ.z)*step(farQ.z,1.);
  float a=1.,b=1.;
  if(local>.0){
    vec2 res=directionalLightShadows[0].shadowMapSize;
    a=res.x>3000.?ubcPenumbra(nearQ,res,directionalLightShadows[0].shadowRadius)
                 :ubcTent(directionalShadowMap[0],nearQ,res);
  }
  if(local<1. && region>.0)
    b=mix(1.,ubcTent(directionalShadowMap[1],farQ,directionalLightShadows[1].shadowMapSize),region);
  return mix(1.,mix(b,a,local),directionalLightShadows[0].shadowIntensity);
}
#endif
`;

// Keep the same directional and local slots all day. The driver otherwise
// duplicates the full material shader for each lamp, then compiles a second
// set at night. Three sorts the sole shadow caster first. It stays native,
// and the remaining (unshadowed) lights share one compact world-space loop.
// Scene lights are direct children, in metres, with inverse-square falloff.
const rows=new Float32Array((1+3*17)*4),axis=new T.Vector3();
// The stock PCF filter is a 3x3 grid plus the same eight neighbours at
// half radius. Preserve all 17 taps, but keep one packed-depth read in
// the compiled loop. This also serves the single-cascade mobile renderer.
function compactPCF(chunks){
  const src=chunks.shadowmap_pars_fragment;
  const fn=src.indexOf('float getShadow(');
  const start=src.indexOf('vec2 texelSize',fn);
  const end=src.indexOf('#elif',start);
  if(fn<0||start<0||end<0||src.slice(start,end).match(/texture2DCompare\(/g)?.length!==17)return;
  chunks.shadowmap_pars_fragment=src.slice(0,start)+`
    vec2 stepUV=shadowRadius/shadowMapSize;
    shadow=0.;
    for(int j=0;j<min(17,int(shadowMapSize.x));++j){
      int cell=j<9?j:(j<13?j-9:j-8);
      vec2 off=vec2(cell%3-1,cell/3-1)*(j<9?1.:.5);
      vec2 at=shadowCoord.xy+stepUV*off;
      shadow+=step(shadowCoord.z,unpackRGBAToDepth(textureLod(shadowMap,at,0.)));
    }
    shadow*=1./17.;
  `+src.slice(end);
}
export function collectLocalLights(scene){
  const lights=scene.children.filter(o=>o.isPointLight||o.isSpotLight);
  if(!T.ShaderChunk.lights_fragment_begin.includes('campusLamps')||lights.length>18)return ()=>{};
  return night=>{
    let casters=0;
    for(const lamp of lights)if(lamp.castShadow&&lamp.visible&&lamp.isSpotLight)casters++;
    if(casters!==1){
      for(const lamp of lights)lamp.layers.enable(0);
      rows[0]=1;
      return;
    }
    let j=4;
    for(const lamp of lights){
      // Keep only the shadow caster in Three's native light list. The
      // other slots would otherwise be uploaded for every material.
      if(lamp.castShadow){lamp.layers.enable(0);continue}
      lamp.layers.disable(0);
      if(!night||!lamp.visible||!lamp.intensity)continue;
      const {position,color,intensity,angle,penumbra}=lamp;
      position.toArray(rows,j);rows[j+3]=lamp.distance;
      rows[j+4]=color.r*intensity;rows[j+5]=color.g*intensity;rows[j+6]=color.b*intensity;
      rows[j+7]=lamp.isSpotLight?Math.cos(angle):-2;
      if(lamp.isSpotLight){
        axis.subVectors(position,lamp.target.position).normalize().toArray(rows,j+8);
        rows[j+11]=Math.cos(angle*(1-penumbra));
      }
      j+=12;
    }
    rows[0]=j/4;
  };
}
export function installLightLoops(chunks){
  const src=chunks.lights_fragment_begin;
  if(src.includes('campusLamp'))return;
  const direct=src.split('\n').find(s=>s.includes('RE_Direct( directLight,'));
  const end=src.indexOf('#if ( NUM_DIR_LIGHTS > 0 )');
  if(!direct||end<0)return;
  compactPCF(chunks);
  for(const lib of Object.values(T.ShaderLib)){
    if(lib.uniforms.spotLights)lib.uniforms.campusLamps={value:rows};
  }
  chunks.lights_pars_begin='uniform vec4 campusLamps[52];\n'+chunks.lights_pars_begin;
  const local=`
    #if NUM_SPOT_LIGHTS == 1 && NUM_SPOT_LIGHT_SHADOWS == 1 && defined(RE_Direct)
      for(int i=1;i<int(campusLamps[0].x);i+=3){
        vec4 p=campusLamps[i];
        vec3 toLight=(viewMatrix*vec4(p.xyz,1.)).xyz-geometryPosition;
        float d2=dot(toLight,toLight);
        if(d2>=p.w*p.w)continue;
        vec4 rgb=campusLamps[i+1];
        directLight.direction=toLight*inversesqrt(max(.000001,d2));
        float cone=1.;
        if(rgb.a> -1.){
          vec4 axis=campusLamps[i+2];
          cone=getSpotAttenuation(rgb.a,axis.w,dot(mat3(viewMatrix)*axis.xyz,directLight.direction));
          if(cone<=0.)continue;
        }
        directLight.color=rgb.xyz*cone*getDistanceAttenuation(sqrt(d2),p.w,2.);
        directLight.visible=true;
        ${direct}
      }
    #endif
  `;
  const sun=src.slice(end).replace('getDirectionalLightInfo( directionalLight, directLight );',
    'if(directionalLight.color!=vec3(0.)){\n$&').replace(direct,direct+'\n}');
  chunks.lights_fragment_begin=src.slice(0,end)+local+sun;
}

// Local to this bundled Three instance. Only the marked, zero-energy second
// cascade opts into the filter. Keep Three's original path for every other
// light set, every spot lamp and the map. Fail closed on chunk changes.
export function installSunFilter(chunks){
  if(chunks.shadowmap_pars_fragment.includes('float ubcSun()'))return true;
  const line=chunks.lights_fragment_begin.split('\n').find(s=>s.includes('getShadow( directionalShadowMap[ i ]'));
  if(!line)return false;
  chunks.shadowmap_pars_fragment+=filter;
  chunks.lights_fragment_begin=chunks.lights_fragment_begin.replace(line,`
    #if NUM_DIR_LIGHT_SHADOWS == 2 && NUM_SPOT_LIGHT_SHADOWS == 1 && defined(SHADOWMAP_TYPE_PCF)
      #if UNROLLED_LOOP_INDEX == 0
        if(receiveShadow)directLight.color*=ubcSun();
      #endif
    #elif NUM_DIR_LIGHT_SHADOWS == 2 && defined(SHADOWMAP_TYPE_PCF)
      if(directionalLightShadows[1].shadowRadius<0.){
        #if UNROLLED_LOOP_INDEX == 0
          if(directLight.visible && receiveShadow)directLight.color*=ubcSun();
        #endif
      }else{
        ${line}
      }
    #else
      ${line}
    #endif`);
  return true;
}

// Submit the actual terrain program before building the rest of campus. The
// driver can link it while JS generates buildings. Only the light counts,
// fog and output colour space matter here. No shadow textures are rendered.
// viewScope still waits for the real program (or a different variant if the
// lighting changed) before presenting the first frame.
export function prepareTerrain(renderer,mesh,camera,fog,quality){
  if(!renderer.extensions.has('KHR_parallel_shader_compile'))return;
  const rig=new T.Scene(),sun=new T.DirectionalLight(),street=new T.SpotLight();
  rig.fog=fog;
  sun.castShadow=street.castShadow=true;
  rig.add(sun,street,new T.HemisphereLight());
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  installLightLoops(T.ShaderChunk);
  if(useOuterSun(renderer,quality))rig.add(sun.clone());
  const prior=renderer.getRenderTarget();
  // Match the first draw's output transfer. A default-framebuffer compile
  // can't be reused when the phone resolves linear colour off screen.
  const linear=quality!=='eco'||(globalThis.__ubcMobile&&handheldHDR(renderer));
  const target=linear?new T.WebGLRenderTarget(1,1):null;
  try{
    renderer.setRenderTarget(target);
    renderer.compile(mesh,camera,rig);
    renderer.getContext().flush();
  }finally{
    renderer.setRenderTarget(prior);
    target?.dispose();
  }
}

function useOuterSun(renderer,quality){
  return quality!=='eco'&&quality!=='balanced'&&renderer.capabilities.maxTextures>=16&&
    renderer.capabilities.maxTextureSize>=2048&&installSunFilter(T.ShaderChunk);
}
export function outerSun(scene,renderer,quality){
  const ultra=quality==='ultra';
  if(!useOuterSun(renderer,quality))return null;
  const light=new T.DirectionalLight(0xffffff,0);
  light.name='Campus outer solar depth';
  const shadow=light.shadow;
  shadow.mapSize.set(2048,2048);
  shadow.radius=-1; // uniform sentinel, never passed to the stock PCF kernel
  shadow.autoUpdate=false;
  shadow.bias=-.00026;shadow.normalBias=.132;
  Object.assign(shadow.camera,{left:-extent,right:extent,bottom:-extent,top:extent,near:10,far:670});
  shadow.camera.updateProjectionMatrix();
  scene.add(light,light.target);
  const anchor=new T.Vector3(),lastDir=new T.Vector3(),lastEye=new T.Vector3();
  let last=-Infinity,defer;
  return (active,eye,ray,right,up,now,low,day=true,nearDue=false)=>{
    light.castShadow=light.visible=active;
    if(!active||!day){last=-Infinity;shadow.needsUpdate=false;return;}
    const cadence=low?1.25:ultra?.32:.60;
    if(last!==-Infinity&&now>=last&&lastDir.distanceToSquared(ray)<1e-7){
      const d=lastEye.distanceToSquared(eye);
      if(now-last<cadence&&d<(low?100:36))return;
      // Avoid two depth passes on one frame, except on jumps or a slow device.
      if(nearDue&&d<225&&(defer??=now+.08)>now)return;
    }
    defer=undefined;
    last=now;lastDir.copy(ray);lastEye.copy(eye);
    const pitch=2*extent/shadow.mapSize.x;
    anchor.copy(eye);
    for(let i=0;i<2;i++){
      const axis=i?up:right;
      const t=axis.dot(eye);
      anchor.addScaledVector(axis,Math.round(t/pitch)*pitch-t);
    }
    light.target.position.copy(anchor);
    light.position.copy(anchor).addScaledVector(ray,365);
    shadow.needsUpdate=true;
  };
}
