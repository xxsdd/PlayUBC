import * as T from 'three';
import {handheldHDR} from './lighting-budget.js';

// A single linear-light resolve on tile GPUs. Keep the scene framebuffer
// format stable when stepping down so materials don't have to compile twice.
export function pocketLight(renderer){
  if(!handheldHDR(renderer))return null;
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
  const size=new T.Vector2(),lens=new T.OrthographicCamera();
  const u={hdr:{value:target.texture},depth:{value:target.depthTexture},
    px:{value:new T.Vector2()},clipPlane:{value:new T.Vector2()},night:{value:0},full:{value:true}};
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D hdr,depth;
      uniform vec2 px,clipPlane;
      uniform float night;
      uniform bool full;
      float L(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
      float eye(vec2 p){return clipPlane.x/(1.-texture2D(depth,p).r*clipPlane.y);}
      // Opposite taps cancel on slopes. Reject sky and unrelated foreground.
      float contact(vec2 v,float z){
        vec2 dz=z-vec2(eye(st+v),eye(st-v));
        float span=.075+.015*z;
        return smoothstep(.008,span,dz.x+dz.y)*
          (1.-smoothstep(span,span*3.,max(abs(dz.x),abs(dz.y))));
      }
      void main(){
        float z=eye(st);
        vec3 c=max(texture2D(hdr,st).rgb,0.);
        vec2 dx=vec2(px.x,0.),dy=vec2(0.,px.y);
        vec3 x=texture2D(hdr,st+dx).rgb+texture2D(hdr,st-dx).rgb;
        vec3 y=texture2D(hdr,st+dy).rgb+texture2D(hdr,st-dy).rgb;
        vec3 avg=.25*(x+y);
        float edge=smoothstep(.08,.61,abs(L(avg)-L(c))/(.045+L(avg+c)));
        c=mix(c,avg,.45*edge);
        if(full&&z<38.){
          float a=contact(3.*dx,z)+contact(3.*dy,z);
          c*=1.-.20*a*(1.-smoothstep(12.,38.,z));
        }
        if(full&&night>.01){
          vec2 d=px*vec2(3.6,1.6);
          vec3 bloom=texture2D(hdr,st+d).rgb+texture2D(hdr,st-d).rgb+
                     texture2D(hdr,st+vec2(-d.y,d.x)).rgb+texture2D(hdr,st+vec2(d.y,-d.x)).rgb;
          c+=night*.095*clamp(.25*bloom-.28,0.,1.4);
        }
        float air=(1.-exp(-.0028*max(z-9.,0.)))*(1.-smoothstep(180.,520.,z));
        c=mix(c,mix(vec3(.43,.61,.83),vec3(.026,.049,.104),night),air);
        c*=mix(1.04,1.37,night);
        float light=L(c);
        c*=mix(vec3(.78,.91,1.11),vec3(1.10,1.045,.94),smoothstep(.018,.38,light));
        c=mix(vec3(L(c)),c,1.09);
        c=max(c,0.);
        // Luminance shoulder preserves window colour instead of clipping RGB.
        c*=(.78+.49*smoothstep(.012,.22,light))/(1.+.61*light);
        c*=1.-.21*dot(st-.5,st-.5);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }));
  quad.frustumCulled=false;
  return {target,render(camera,night,reduced,draw){
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x,size.y);
    u.px.value.set(1/size.x,1/size.y);
    u.clipPlane.value.set(camera.near,1-camera.near/camera.far);
    u.night.value=night;
    u.full.value=!reduced;
    const saved=renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    try{draw(camera)}finally{renderer.setRenderTarget(saved)}
    renderer.render(quad,lens);
  }};
}
