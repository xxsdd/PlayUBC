import * as T from 'three';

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
  for(int j=0;j<4;++j){
    for(int k=0;k<4;++k){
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
  for(int j=0;j<5;++j){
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
  for(int j=0;j<20;++j){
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

// Local to this bundled Three instance. Only the marked, zero-energy second
// cascade opts into the filter. Keep Three's original path for every other
// light set, every spot lamp and the map. Fail closed on chunk changes.
export function installSunFilter(chunks){
  if(chunks.shadowmap_pars_fragment.includes('float ubcSun()'))return true;
  const line=chunks.lights_fragment_begin.split('\n').find(s=>s.includes('getShadow( directionalShadowMap[ i ]'));
  if(!line)return false;
  chunks.shadowmap_pars_fragment+=filter;
  chunks.lights_fragment_begin=chunks.lights_fragment_begin.replace(line,`
    #if NUM_DIR_LIGHT_SHADOWS == 2 && defined(SHADOWMAP_TYPE_PCF)
      if(directionalLightShadows[1].shadowRadius<0.){
        #if UNROLLED_LOOP_INDEX == 0
          if(directLight.visible && receiveShadow)directLight.color*=ubcSun();
        #endif
      }else
    #endif
      {
        ${line}
      }`);
  return true;
}

export function outerSun(scene,renderer,quality){
  const ultra=quality==='ultra';
  if(quality==='eco'||quality==='balanced'||!(renderer.capabilities.maxTextures>=16)||
     renderer.capabilities.maxTextureSize<2048||!installSunFilter(T.ShaderChunk))return null;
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
  let last=-Infinity;
  return (active,eye,ray,right,up,now,low)=>{
    light.castShadow=light.visible=active;
    if(!active){last=-Infinity;return;}
    const cadence=low?1.25:ultra?.32:.60;
    if(now>=last&&now-last<cadence&&lastEye.distanceToSquared(eye)<36&&lastDir.distanceToSquared(ray)<1e-7)return;
    last=now;lastDir.copy(ray);lastEye.copy(eye);
    const pitch=2*extent/shadow.mapSize.x;
    anchor.copy(eye);
    for(const axis of [right,up]){
      const t=axis.dot(eye);
      anchor.addScaledVector(axis,Math.round(t/pitch)*pitch-t);
    }
    light.target.position.copy(anchor);
    light.position.copy(anchor).addScaledVector(ray,365);
    shadow.needsUpdate=true;
  };
}
