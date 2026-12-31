import * as T from 'three';
import {projectDaylight} from './room-daylight.js';

// A floor bake belongs to a particular, static GLB. Its image is an optional
// scene extra so third-party rooms, mobile and the glTF viewer stay usable.
export function bakeIndex(json){
  const index=json.scenes?.[0]?.extras?.playubcFloor;
  if(!Number.isSafeInteger(index)||index<0)return;
  const image=json.images?.[json.textures?.[index]?.source];
  if(image?.name==='Floor visibility'&&image.mimeType==='image/jpeg')return index;
}

export function roomVolume(json){
  const value=json.scenes?.[0]?.extras?.playubcIrradiance;
  if(value?.version!==1||!Number.isFinite(value.height)||value.height<=0||value.height>64||
     !Number.isSafeInteger(value.texture)||value.texture<0)return;
  const image=json.images?.[json.textures?.[value.texture]?.source];
  if(image?.name==='Room irradiance'&&image.mimeType==='image/jpeg')return value;
}

export function roomTier(mobile,budget,floatTarget){
  if(mobile||budget.economy||budget.forceEco||budget.reduced||budget.quality==='eco'||!floatTarget)return 0;
  return ['auto','high','ultra',undefined].includes(budget.quality)?2:1;
}

// Indoor frame costs and the outdoor streaming budget are independent.
// Step down for the rest of this visit instead of toggling GPU allocations.
export function roomPacing(){
  let last,mode,ceiling=2,slow=0;
  return (time,requested)=>{
    if(mode!==requested){
      mode=requested;ceiling=2;slow=0;last=time;
    }
    const dt=time-last;
    last=time;
    if(dt>0&&dt<1000){
      slow=Math.max(0,slow+(dt>36?Math.min(100,dt):-2*dt));
      if(slow>=1900){ceiling=Math.max(0,Math.min(ceiling,requested)-1);slow=0}
    }
    return Math.min(ceiling,requested);
  };
}

// The floor captures a blurred, half-resolution reflection. In a carpeted
// room only the tile runner or hard surfaces should reflect the ceiling.
const polished=new Set(['ikb-chapman','war-gym','src-courts','esb-atrium','lsc-concourse',
  'life-commons','thunderbird-arena','pharm-atrium','sauder-atrium','fsc-atrium','rec-north',
  'brain-welcome','moa-hall','cirs-lobby','alumni-welcome','macleod-hall','nest-pizza']);

const vertexShader=`
varying vec2 coord;
void main(){
  coord=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
}`;
const fragmentShader=`
varying vec2 coord;
uniform sampler2D lighting,depthMap,visibility,reflection;
uniform vec4 area;
uniform vec3 eye;
uniform mat3 basis;
uniform vec2 pixel,invScale,clip,principal,tilt;
uniform float gloss,daylightLevel;
#ifdef HAS_VOLUME
  uniform sampler2D atlas;
  uniform vec4 volume;
  uniform float volumeHeight;
  // Six signed axes. Each 4x4 grid packs 16 horizontal layers. Clamp
  // inside the half-texel boundary before filtering a layer.
  vec3 irradianceAt(vec2 uv,float slice,vec3 normal){
    vec2 p=(uv+vec2(mod(slice,4.),floor(slice*.25)))*.25;
    vec3 dirs=vec3(0.,2.,4.)+step(normal,vec3(0.));
    vec3 ys=(p.y+dirs)/6.;
    vec3 weights=normal*normal;
    return texture2D(atlas,vec2(p.x,ys.x)).rgb*weights.x+
           texture2D(atlas,vec2(p.x,ys.y)).rgb*weights.y+
           texture2D(atlas,vec2(p.x,ys.z)).rgb*weights.z;
  }
  vec3 bounce(vec3 world,vec3 normal){
    vec2 p=(world.xz+normal.xz*.28-volume.xy)*volume.zw;
    vec2 uv=clamp(p,vec2(.5/64.),vec2(1.-.5/64.));
    float layer=clamp((world.y+normal.y*.21)*16./volumeHeight-.5,0.,15.);
    return mix(irradianceAt(uv,floor(layer),normal),irradianceAt(uv,ceil(layer),normal),fract(layer));
  }
#endif
#ifdef DAYLIGHT
  uniform sampler2D sunMask;
  uniform highp sampler2DShadow sunDepth;
  uniform mat4 sunProjection;
  uniform vec3 sunDir;
  uniform vec2 sunStep;
  float throughGlass(vec3 world, vec3 normal){
    float facing=dot(normal,sunDir);
    if(facing<=.04)return 0.;
    vec3 bias=normal*sunStep.y*1.27+sunDir*.006;
    vec3 q=(sunProjection*vec4(world+bias,1.)).xyz*.5+.5;
    vec2 stepUV=sunStep.x*vec2(.64,.29);
    float light=0.;
    for(int i=0;i<4;i++){
      vec2 at=q.xy+stepUV;
      light+=step(texture2D(sunMask,at).r,q.z)*texture(sunDepth,vec3(at,q.z));
      stepUV=vec2(-stepUV.y,stepUV.x);
    }
    return light*.25*facing;
  }
#endif
vec3 positionAt(vec2 uv){
  float raw=texture2D(depthMap,uv).r;
  // At a doorway the near plane follows the sill, not the lens. Its
  // depth coefficients vary across the viewport when looking diagonally.
  vec2 ray=(uv*2.-1.+principal)*invScale;
  float z=clip.x/max(.000001,clip.y+dot(tilt,ray)-raw);
  return vec3(ray,-1.)*min(320.,z);
}
// Near-field ambient occlusion. Opposite taps and a fixed spiral avoid
// animated screen noise on desks, shelf backs and railings.
float contact(vec3 p,vec3 n){
  float radius=clamp(-p.z*.064,.22,.87);
  vec2 extent=min(vec2(60.)*pixel,.5*radius/(-p.z*invScale));
  vec2 dir=vec2(.91,.415);
  float sum=0.;
  for(int i=0;i<8;i++){
    float t=(float(i)+.56)/8.;
    vec2 delta=dir*extent*(.032+t*t);
    for(int k=-1;k<=1;k+=2){
      vec3 v=positionAt(coord+delta*float(k))-p;
      float d2=dot(v,v);
      float angle=dot(n,v)*inversesqrt(d2+.000025);
      // Keep the short-range occlusion of a foot or a chair leg. A
      // distant surface inside the spiral contributes much less than
      // one touching the receiver, even when both subtend the same angle.
      float falloff=max(0.,1.-d2/(radius*radius));
      sum+=max(0.,angle-.084)*falloff*falloff;
    }
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  return max(.43,1.-sum*.193);
}
void main(){
  vec3 p=positionAt(coord);
  vec3 n=normalize(cross(dFdx(p),dFdy(p))+vec3(0.,0.,1e-10));
  vec3 world=basis*p+eye;
  vec3 wn=basis*n;
  vec3 c=texture2D(lighting,coord).rgb;
  // Soften high-contrast edges without allocating another multisampled HDR buffer.
  vec3 nw=texture2D(lighting,coord-.57*pixel).rgb;
  vec3 se=texture2D(lighting,coord+.57*pixel).rgb;
  vec3 ne=texture2D(lighting,coord+.57*pixel*vec2(1.,-1.)).rgb;
  vec3 sw=texture2D(lighting,coord+.57*pixel*vec2(-1.,1.)).rgb;
  float edge=length(max(abs(ne-sw),abs(nw-se)));
  c=mix(c,(nw+se+ne+sw)*.25,.54*smoothstep(.10,.62,edge));
  float discontinuity=smoothstep(.015,.065,fwidth(p.z)/max(.1,-p.z));
  float ao=mix(contact(p,n),1.,discontinuity);
  float floorMask=(1.-smoothstep(.018,.32,abs(world.y)))*smoothstep(.45,.97,wn.y);
  vec2 uv=(world.xz-area.xy)*area.zw;
  // The indoor bake stops at the shell. Clamping it across the gardens
  // stretches a single mullion shadow all the way to the next building.
  vec2 border=min(uv,1.-uv)/area.zw;
  float indoors=smoothstep(.0,.64,min(border.x,border.y));
  floorMask*=indoors;
  #ifdef HAS_VOLUME
    vec3 fill=bounce(world,wn);
    c*=mix(vec3(1.),vec3(.65,.626,.61)+fill*.80,indoors*(1.-.8*discontinuity));
    #ifdef RECITAL
      // Fixed lighting bars over the recital platform. Compute the footprint
      // here rather than adding a bank of dynamic lights to every material.
      vec2 onStage=(world.xz-vec2(0.,-6.7))*vec2(.165,.268);
      float beam=1.-smoothstep(.53,1.14,dot(onStage,onStage));
      float light=beam*max(wn.y,0.)*(1.-smoothstep(.7,1.5,world.y));
      float apron=(1.-smoothstep(-4.,.4,world.z))*(1.-smoothstep(2.,6.,world.y));
      c*=vec3(.64,.605,.58)+apron*vec3(.86,.79,.71)+light*vec3(1.98,1.82,1.57);
    #endif
    #ifdef RUNNER
      // Broad diffuse fill across the reading desks from the clerestory.
      c*=1.+vec3(.44,.46,.5)*(1.-smoothstep(1.35,5.4,world.y))*indoors;
    #endif
  #endif
  #ifdef HAS_BAKE
    vec3 mask=texture2D(visibility,clamp(uv,0.,1.)).rgb;
    // Apply the static footprint at the receiver, fading rapidly up
    // chair legs. Shape the penumbra without crushing the dark core.
    float nearBase=indoors*(1.-smoothstep(.013,.34,abs(world.y)));
    float blocked=clamp(mask.r*nearBase,0.,1.);
    float shade=1.-blocked*(1.29-.49*blocked);
    vec3 direct=floorMask*mask.g*vec3(1.66,1.34,.89);
    #ifdef DAYLIGHT
      float sunlight=indoors*throughGlass(world,wn)*(1.-discontinuity);
      direct=max(direct,sunlight*vec3(2.24,1.87,1.35));
    #endif
    // Window light already has its own shadow test. Avoid multiplying
    // the direct term by a second deep shadow around a support.
    c*=shade*(1.+floorMask*mask.b*.47)+daylightLevel*direct*(1.-blocked*.58);
    // Only soften depth occlusion where the bake already shadows the
    // floor. Moving feet and bags still get contact on clean tiles.
    ao=mix(ao,1.,.56*floorMask*blocked);
  #endif
  c*=ao;
  #ifdef HAS_MIRROR
    if(floorMask>.01&&gloss>0.){
      vec2 at=vec2(coord.x,1.-coord.y);
      vec2 blur=pixel*vec2(1.7,4.2);
      vec3 spec=.3*texture2D(reflection,at).rgb;
      spec+=.175*(texture2D(reflection,at+blur).rgb+texture2D(reflection,at-blur).rgb);
      blur*=vec2(-1.,1.68);
      spec+=.175*(texture2D(reflection,at+blur).rgb+texture2D(reflection,at-blur).rgb);
      float a=gloss;
      #ifdef RUNNER
        a*=1.-smoothstep(1.42,1.52,abs(world.x));
      #endif
      float fresnel=pow(1.-clamp(dot(n,normalize(-p)),0.,1.),3.);
      #ifdef HAS_BAKE
        a*=1.-blocked*.88;
      #endif
      c=mix(c,min(spec,vec3(2.3)),a*(.26+fresnel)*floorMask*ao);
    }
  #endif
  // Retain shadow detail on dark carpets and trusses. A flat black
  // cutoff would erase the contact detail and sharpen the doorway edge.
  c=max(c*.72,c-vec3(.008))*1.18;
  c=c*(1.+.15*c)/(.94+.73*c);
  c*=1.-.19*dot(coord-.5,coord-.5);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

// Reflect the eye and pitch across the floor. Place the oblique near clip
// plane just above it, so the underside of the slab cannot hide the room.
function mirrorCamera(source,camera){
  camera.copy(source);
  camera.position.y*=-1;
  camera.rotation.x*=-1;
  // An architectural shift lens also needs its principal point reflected.
  camera.projectionMatrix.elements[9]*=-1;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.updateMatrixWorld();
  const plane=new T.Plane(new T.Vector3(0,1,0),-.022).applyMatrix4(camera.matrixWorldInverse);
  const clip=new T.Vector4(...plane.normal,plane.constant);
  const q=new T.Vector4(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(camera.projectionMatrixInverse);
  const denominator=clip.dot(q);
  if(denominator<1e-5)return false;
  clip.multiplyScalar(2/denominator);
  const m=camera.projectionMatrix.elements;
  m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  return true;
}

export function roomFinish(info,bake,tier,renderer,room,probes){
  const [x,z,right,back]=info.bounds;
  const size=new T.Vector2(),view=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  });
  const mirror=tier===2&&polished.has(info.id)?new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}):null;
  const reflected=new T.PerspectiveCamera(),direction=new T.Vector3();
  const lastView=new T.Matrix4(),lastProjection=new T.Matrix4();
  const values={lighting:view.texture,depthMap:view.depthTexture,visibility:bake,reflection:mirror?.texture,
    eye:new T.Vector3(),basis:new T.Matrix3(),invScale:new T.Vector2(),pixel:new T.Vector2(),principal:new T.Vector2(),
    area:new T.Vector4(x-1,z-1,1/(right-x+2),1/(back-z+2)),clip:new T.Vector2(),
    tilt:new T.Vector2(),daylightLevel:1,
    gloss:info.id==='ikb-chapman'?.38:info.id==='thunderbird-arena'?.235:.13};
  const defines={};
  if(tier===2&&probes){
    defines.HAS_VOLUME=1;
    if(info.id==='roy-barnett')defines.RECITAL=1;
    values.atlas=probes.texture;
    values.volumeHeight=probes.height;
    values.volume=new T.Vector4(x,z,1/(right-x),1/(back-z));
  }
  const daylight=tier===2&&bake&&room?projectDaylight(room,renderer):null;
  if(daylight){
    defines.DAYLIGHT=1;
    Object.assign(values,daylight.uniforms);
  }
  if(bake)defines.HAS_BAKE=1;
  if(mirror)defines.HAS_MIRROR=1;
  if(info.id==='ikb-chapman')defines.RUNNER=1;
  const material=new T.ShaderMaterial({defines,uniforms:Object.fromEntries(
    Object.entries(values).map(([k,value])=>[k,{value}])),vertexShader,fragmentShader,
    depthTest:false,depthWrite:false,toneMapped:false});
  const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const quad=new T.Mesh(geometry,material);
  quad.frustumCulled=false;
  return {tier,render(scene,camera,output=null,backdrop=null,daylightLevel=1){
    if(output)size.set(output.width,output.height);
    else renderer.getDrawingBufferSize(size);
    const scale=Math.min(1,Math.sqrt((tier===2?3686400:2073600)/Math.max(1,size.x*size.y)));
    const w=Math.max(1,Math.round(size.x*scale)),h=Math.max(1,Math.round(size.y*scale));
    view.setSize(w,h);
    // A mirror camera uses its own near plane. Fade the reflection in
    // beyond the sill instead of seeing the back of a wall in the floor.
    if(mirror&&output)material.uniforms.gloss.value=0;
    if(mirror&&!output){
      material.uniforms.gloss.value=0;
      // At the threshold the outer pass has no floor capture. Match
      // that response and skip the invisible draw while crossing.
      const entry=info.spawn?T.MathUtils.smoothstep(
        Math.hypot(camera.position.x-info.spawn[0],camera.position.z-info.spawn[1]),.42,2.15):1;
      if(entry>0&&camera.getWorldDirection(direction).y<Math.sin(camera.fov*Math.PI/360)){
        const mw=Math.ceil(w*.42),mh=Math.ceil(h*.42);
        if(lastView.equals(camera.matrixWorld)&&lastProjection.equals(camera.projectionMatrix)&&
            mirror.width===mw&&mirror.height===mh){
          material.uniforms.gloss.value=values.gloss;
        }else if(mirrorCamera(camera,reflected)){
          mirror.setSize(mw,mh);
          renderer.setRenderTarget(mirror);
          renderer.render(scene,reflected);
          lastView.copy(camera.matrixWorld);
          lastProjection.copy(camera.projectionMatrix);
          material.uniforms.gloss.value=values.gloss;
        }
      }
      material.uniforms.gloss.value*=entry;
    }
    renderer.setRenderTarget(view);
    if(backdrop)backdrop();
    const auto=renderer.autoClear;
    try{
      if(backdrop){renderer.autoClear=false;renderer.clearDepth()}
      renderer.render(scene,camera);
    }finally{renderer.autoClear=auto}
    const p=camera.projectionMatrix.elements;
    values.clip.set(-.5*p[14],.5*(1-p[10]));
    values.tilt.set(.5*p[2],.5*p[6]);
    material.uniforms.daylightLevel.value=daylightLevel;
    values.basis.setFromMatrix4(camera.matrixWorld);
    values.eye.copy(camera.position);
    values.invScale.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
    values.principal.set(camera.projectionMatrix.elements[8],camera.projectionMatrix.elements[9]);
    values.pixel.set(1/w,1/h);
    renderer.setRenderTarget(output);
    renderer.render(quad,camera);
  },dispose(){
    daylight?.dispose();
    mirror?.dispose();view.dispose();geometry.dispose();material.dispose();
  }};
}
