import * as T from 'three';

// Accumulate linear scene colour, reserving alpha for positive eye depth.
// Run after SSR reads the water mask and before bloom and exposure metering.
export function temporalResolve(shader,uniforms,buffer,draw){
  const history=[buffer(),buffer()];
  const viewProjection=new T.Matrix4(),lastPose=new T.Matrix4();
  const eye=new T.Vector3(),oldEye=new T.Vector3(),forward=new T.Vector3(),oldForward=new T.Vector3();
  const sequence=[[.125,-.375],[-.125,.375],[.375,.125],[-.375,-.125]];
  let frame=0,index=0,previous=-1,ox,oy,valid=false,active=false;
  const prev=uniforms.previousColour={value:null};
  const matrix=uniforms.previousClip={value:new T.Matrix4()};
  const weight=uniforms.frameTrust={value:0};
  const blur=uniforms.travelBlur={value:0};
  const resolve=shader(`
    uniform mat4 previousClip;
    uniform sampler2D previousColour;
    uniform float frameTrust,travelBlur;
    void main(){
      vec3 centre=texture2D(colour,tap).rgb;
      vec3 eye=pos(tap);
      float z=max(0.,-eye.z);
      gl_FragColor=vec4(centre,z);
      if(frameTrust<=0.||z<.34||z>460.)return;
      vec4 clip=previousClip*vec4(eye,1.);
      if(clip.w<=0.)return;
      vec2 uv=.5+.5*clip.xy/clip.w;
      if(any(lessThan(uv,px))||any(greaterThan(uv,1.-px)))return;
      vec4 old=texture2D(previousColour,uv);
      float delta=abs(old.a-clip.w)/(.035+.012*clip.w);
      if(delta>2.5)return;
      vec3 a=texture2D(colour,tap+vec2(px.x,0.)).rgb;
      vec3 b=texture2D(colour,tap-vec2(px.x,0.)).rgb;
      vec3 c=texture2D(colour,tap+vec2(0.,px.y)).rgb;
      vec3 d=texture2D(colour,tap-vec2(0.,px.y)).rgb;
      vec3 low=min(min(a,b),min(c,d)),high=max(max(a,b),max(c,d));
      // Limit historical energy in newly visible windows, spokes and tail lights.
      vec3 span=(high-low)*.44+.001;
      vec3 safe=clamp(old.rgb,max(min(centre,low),centre-span),min(max(centre,high),centre+span));
      vec2 velocity=(uv-tap)/px;
      float motion=length(velocity);
      float nearMask=smoothstep(1.6,6.,z);
      float confidence=frameTrust*(1.-smoothstep(.32,2.5,delta))*
        (1.-.72*smoothstep(2.,22.,motion))*(.27+.73*nearMask);
      vec3 rgb=mix(centre,safe,confidence);
      // Short shutter only on fast travel, restrained at depth edges and near the driver.
      if(travelBlur>.01&&motion>2.&&nearMask>.1){
        vec2 stepUV=velocity*px*min(.13,2.2/motion);
        vec3 trail=.5*(texture2D(colour,tap+stepUV).rgb+texture2D(colour,tap-stepUV).rgb);
        rgb=mix(rgb,clamp(trail,min(low,centre),max(high,centre)),travelBlur*nearMask*.33);
      }
      gl_FragColor=vec4(rgb,z);
    }`);
  function reset(release=false){
    valid=false;frame=0;
    if(release)for(const target of history)target.setSize(1,1);
  }
  function begin(camera,w,h,time,enabled,speed){
    active=enabled;
    if(!active){if(valid||history[0].width>1)reset(true);return}
    if(history[0].width!==w||history[0].height!==h){
      for(const target of history)target.setSize(w,h);
      reset();
    }
    camera.updateMatrixWorld();
    eye.copy(camera.position);camera.getWorldDirection(forward);
    const dt=time-previous;
    if(dt<=0||dt>.18||eye.distanceToSquared(oldEye)>12||forward.dot(oldForward)<.978)reset();
    const m=camera.projectionMatrix.elements;
    ox=m[8];oy=m[9];
    const [x,y]=sequence[frame++%4];
    m[8]+=1.46*x/w;m[9]+=1.46*y/h;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    matrix.value.multiplyMatrices(lastPose,camera.matrixWorld);
    viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    weight.value=valid?.69:0;
    blur.value=T.MathUtils.smoothstep(Math.abs(speed),14,32);
    previous=time;oldEye.copy(eye);oldForward.copy(forward);
  }
  function accumulate(){
    if(!active)return;
    prev.value=history[index].texture;
    index=1-index;
    draw(resolve,history[index]);
    uniforms.colour.value=history[index].texture;
    lastPose.copy(viewProjection);valid=true;
  }
  function finish(camera){
    if(!active)return;
    const m=camera.projectionMatrix.elements;
    m[8]=ox;m[9]=oy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  return {begin,accumulate,finish,reset};
}
