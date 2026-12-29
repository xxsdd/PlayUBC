import {Vector2} from 'three';

// The pools use separate baked bed and normal maps. Their UVs span the
// whole basin, +U towards +X and +V towards -Z. Express wave lengths and
// refraction offsets in metres so the spa and race pool share a scale.
const waves=`
  uniform float poolTime;
  uniform vec2 poolSpan;
`;
const swell=`
  vec2 poolXY=uv*poolSpan;
  float poolEdge=min(min(poolXY.x,poolXY.y),min(poolSpan.x-poolXY.x,poolSpan.y-poolXY.y));
  transformed.y+=smoothstep(0.,.65,poolEdge)*(
    .005*sin(dot(poolXY,vec2(.87,.34))-poolTime*2.96)
   +.003*sin(dot(poolXY,vec2(-.47,1.28))-poolTime*3.65));
`;
const refractBed=`
  vec2 poolXY=vMapUv*poolSpan;
  vec2 poolEdge=min(poolXY,poolSpan-poolXY);
  float offshore=smoothstep(0.,.42,min(poolEdge.x,poolEdge.y));
  // Cross waves from the two walls modulate a pair of finer wave trains.
  // Filter the short waves when looking across many metres per pixel.
  vec3 phase=vec3(dot(poolXY,vec2(2.52,1.13)),dot(poolXY,vec2(-1.68,5.26)),
    dot(poolXY,vec2(7.26,-4.39)))-poolTime*vec3(4.94,7.21,8.95);
  vec3 broad=sin(phase);
  float detail=1.-smoothstep(.13,.69,length(fwidth(poolXY)));
  vec2 slope=vec2(.029,.013)*broad.x+vec2(-.011,.034)*broad.y
    +detail*vec2(.026,-.016)*broad.z;
  vec2 drift=vec2(.21,-.115)*poolTime;
  vec2 ripple=texture2D(normalMap,(poolXY+drift+.24*slope)/poolSpan).rg*2.-1.;
  #ifndef LIGHT_POOL
    vec2 chop=vec2(poolXY.y,-poolXY.x)*1.37+vec2(-.142,.192)*poolTime;
    ripple=.78*ripple+.58*(texture2D(normalMap,(chop+.3*slope)/poolSpan).gr*2.-1.);
  #endif
  slope=(slope+.72*ripple)*mix(.28,1.,offshore);
  // The tiles and black lane markings stay anchored to the bed. Only the
  // sight ray through the moving surface shifts, fading out at the walls.
  vec2 bedUV=vMapUv+offshore*(.91*slope+.012*broad.yz)/poolSpan;
  vec3 bed=textureGrad(map,bedUV,dFdx(vMapUv),dFdy(vMapUv)).rgb;
  float focus=abs(dot(broad,vec3(.37,.31,.32))+.85*ripple.x);
  float caustic=1.-smoothstep(.02,.15,focus);
  bed*=vec3(.51,.99,1.14)*(.89+detail*(.21*caustic+.11*broad.y));
  diffuseColor.rgb*=bed;
`;

// Use Three's lighting and reflection probe with moving tangent normals,
// and a soft strip of daylight reflected by crests at grazing angles.
const normal=`
  normal=normalize(tbn*vec3(slope,1.));
`;
const light=`
  totalEmissiveRadiance*=bed;
  vec3 poolView=normalize(vViewPosition);
  vec3 poolRay=inverseTransformDirection(reflect(-poolView,normal),viewMatrix);
  float skyStrip=smoothstep(.08,.17,poolRay.y)*(1.-smoothstep(.22,.34,poolRay.y));
  float glint=smoothstep(.045,.15,abs(slope.x)+.58*abs(slope.y));
  totalEmissiveRadiance+=vec3(.63,.85,1.)*skyStrip*(.034+.36*glint)*detail;
`;

export function roomWater(info,model,mobile){
  if(info.id!=='ubc-aquatic')return;
  const time={value:0};
  let animated=false;
  model.traverse(o=>{
    const m=o.material;
    if(!o.isMesh||!m?.isMeshStandardMaterial||!m.normalMap||!m.map||
       !m.name.startsWith('Water / wavy lane reflections '))return;
    const geometry=o.geometry;
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox;
    const span=new Vector2(max.x-min.x,max.z-min.z);
    if(!(span.x>0&&span.y>0))return;
    animated=true;
    m.metalness=0;
    m.roughness=.17;
    m.customProgramCacheKey=()=>mobile?'pool-light-v1':'pool-v1';
    m.onBeforeCompile=shader=>{
      shader.uniforms.poolTime=time;
      shader.uniforms.poolSpan={value:span};
      shader.vertexShader=waves+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n'+swell);
      shader.fragmentShader=(mobile?'#define LIGHT_POOL\n':'')+waves+shader.fragmentShader
        .replace('#include <map_fragment>',refractBed)
        .replace('#include <normal_fragment_maps>',normal)
        .replace('#include <emissivemap_fragment>',light);
    };
  });
  if(animated)return {step(seconds){time.value=seconds}};
}
