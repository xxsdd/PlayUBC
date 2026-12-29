import {surfaceStats} from './surface23.js';
// Keep the existing Three GLSL surface shaders. Their single-sampled frame
// carries log-encoded scene radiance and logarithmic eye depth (alpha) into a WebGPU pass.
// This canvas is never read back by JavaScript. A bitmap swap lets us drop a
// lost device while retaining the same DOM canvas, input and simulation.
import {WebGPURenderer,QuadMesh,NodeMaterial,CanvasTexture,LinearSRGBColorSpace,
  NearestFilter,TSL,Vector4,UnsignedByteType} from 'three/webgpu';
import {streamStats} from './atlas-stream.js';

// Log-encoded exposed linear RGB (< 12.0) and logarithmic eye depth allow
// transmission over an 8-bit OffscreenCanvas without clipping at white.
// UI/maps are passed through. Only this display pass maps radiance to sRGB.
const air=TSL.wgslFn(`
fn coastalAir(frame: texture_2d<f32>, atUV: vec2<f32>, sun: vec4<f32>, settings: vec4<f32>) -> vec4<f32> {
  let size=vec2<i32>(textureDimensions(frame));
  let here=clamp(vec2<i32>(atUV*vec2<f32>(size)),vec2<i32>(0),size-1);
  let px=textureLoad(frame,here,0);
  // Depth encoding starts at .25. A lower tag carries the same finished
  // sRGB as a full-screen indoor frame, even on a partial doorway.
  if(settings.w<0.5 || px.a<0.20){return vec4<f32>(px.rgb,1.0);}
  let night=settings.x;
  let clouds=settings.y;
  let radius=exp2(clamp((px.a-0.25)/0.75,0.0,1.0)*10.0)-1.0;
  let toSun=(sun.xy-atUV)*vec2<f32>(f32(size.x)/f32(size.y),1.0);
  let forward=pow(max(0.,1.-length(toSun)*0.82),5.)*sun.z;
  let horizon=clamp(1.-abs(atUV.y-settings.z)*1.35,0.,1.);
  let sunHue=vec3<f32>(1.,.69,.39);
  let haze=mix(vec3<f32>(.48,.65,.83),vec3<f32>(.025,.043,.081),night)+sunHue*forward*.64;
  let path=1.-exp(-max(0.,radius-5.)*(.00064+.00124*clouds));
  let transmission=path*(.43+.48*horizon)*(1.-smoothstep(500.,960.,radius));
  // A small local-contrast correction in log space. Reject silhouette taps,
  // clipped lights and sky, which otherwise create bright edge outlines.
  var encoded=px.rgb;
  if(sun.w>2.5 && radius<110.){
    var mean=vec3<f32>(0.);
    let dirs=array<vec2<i32>,4>(vec2<i32>(1,0),vec2<i32>(0,1),vec2<i32>(-1,0),vec2<i32>(0,-1));
    for(var j=0;j<4;j++){
      let neigh=textureLoad(frame,clamp(here+dirs[j],vec2<i32>(0),size-1),0);
      let w=1.-smoothstep(.002,.013,abs(neigh.a-px.a));
      mean+=clamp(px.rgb-neigh.rgb,vec3<f32>(-.038),vec3<f32>(.038))*w;
    }
    encoded+=mean*.044;
  }
  var c=(exp2(max(encoded,vec3<f32>(0.))*8.)-1.)/21.;
  c=mix(c,haze,transmission);
  // Linear toe, a soft shoulder compressed around diffuse white, and a
  // restrained neutral highlight rolloff. Keep cool shadows at dusk.
  let Y=dot(c,vec3<f32>(.2126,.7152,.0722));
  let shade=1.-smoothstep(.03,.46,Y);
  let warm=vec3<f32>(1.05,1.009,.953);
  let cool=mix(vec3<f32>(.934,.989,1.057),vec3<f32>(.994,1.01,1.024),night);
  c*=mix(warm,cool,shade);
  c=mix(vec3<f32>(Y),c,1.045-.05*night);
  c=max(c,vec3<f32>(0.));
  let centred=atUV-vec2<f32>(.5);
  c*=1.-dot(centred,centred)*.28;
  let v=c*mix(vec3<f32>(.87),vec3<f32>(1.135),night);
  let contrast=vec3<f32>(1.)+vec3<f32>(.14-.09*night)*smoothstep(vec3<f32>(.036),vec3<f32>(.35),v);
  let exposed=v*contrast;
  let over=max(exposed-.50,vec3<f32>(0.));
  let rgb=min(vec3<f32>(.50),exposed)+over/(1.+2.*over);
  let display=select(12.92*rgb,1.055*pow(rgb,vec3<f32>(1./2.4))-.055,rgb>vec3<f32>(.0031308));
  return vec4<f32>(clamp(display,vec3<f32>(0.),vec3<f32>(1.)),1.);
}`);

export async function prepareOutput(canvas){
  const query=new URLSearchParams(location.search),q=query.get('renderer');
  const requested=['webgl','webgpu'].includes(q)?q:'auto';
  const stats={requested,backend:'webgl',scene:'webgl2',fallback:null,frames:0,webgpuFrames:0};
  const api={source:canvas,stats,read:()=>({...stats,...streamStats(),...surfaceStats()})};
  // Only Ultra samples neighbouring pixels in the second API. All other
  // Auto presets can shade directly from full-precision radiance and depth.
  if(requested==='webgl'||requested==='auto'&&query.get('quality')!=='ultra')return api;
  if(!navigator.gpu||!globalThis.OffscreenCanvas){stats.fallback='unavailable';return api}
  let renderer,device;
  try{
    const adapter=await navigator.gpu.requestAdapter({powerPreference:'high-performance'});
    if(!adapter||adapter.info?.isFallbackAdapter){stats.fallback='no hardware adapter';return api}
    device=await adapter.requestDevice();
    const stage=new OffscreenCanvas(4,4),source=new OffscreenCanvas(4,4);
    renderer=new WebGPURenderer({canvas:stage,device,depth:false,alpha:false,antialias:false,colorBufferType:UnsignedByteType});
    renderer.outputColorSpace=LinearSRGBColorSpace;
    const lost=reason=>{stats.backend='webgl';stats.fallback=reason};
    renderer.onDeviceLost=()=>lost('lost device');
    device.addEventListener('uncapturederror',e=>{console.error(e.error.message);lost('validation')});
    await renderer.init();
    if(!renderer.backend.isWebGPUBackend)throw Error('adapter not initialized');
    const input=new CanvasTexture(source);
    input.flipY=false;input.generateMipmaps=false;input.minFilter=input.magFilter=NearestFilter;
    const solar=TSL.uniform(new Vector4()),params=TSL.uniform(new Vector4());
    const mat=new NodeMaterial();
    mat.depthTest=false;mat.depthWrite=false;
    mat.fragmentNode=air(TSL.texture(input),TSL.screenUV,solar,params);
    const screen=new QuadMesh(mat);
    const sink=canvas.getContext('bitmaprenderer',{alpha:false});
    if(!sink)throw Error('bitmaprenderer unavailable');
    stats.backend='webgpu';
    let w=0,h=0;
    api.source=source;
    api.resize=()=>{
      if(w===source.width&&h===source.height)return;
      canvas.width=w=source.width;canvas.height=h=source.height;
      if(stats.backend==='webgpu'){
        renderer.setSize(w,h,false);
        // GPUTexture sizes are immutable. Retire the previous view on resize.
        input.dispose();input.needsUpdate=true;
      }
    };
    api.present=(sky,night,sun,tier,horizon)=>{
      if(stats.backend==='webgpu'){
        try{
          solar.value.set(sun.x,1-sun.y,sun.z,tier);
          params.value.set(night,sky.cloudCover.value,horizon,tier>0?1:0);
          input.needsUpdate=true;screen.render(renderer);
          sink.transferFromImageBitmap(stage.transferToImageBitmap());
          stats.webgpuFrames++;
          return;
        }catch(e){lost('present');console.warn('WebGPU presentation unavailable',e)}
      }
      sink.transferFromImageBitmap(source.transferToImageBitmap());
    };
    return api;
  }catch(e){stats.fallback='initialization';console.warn('WebGPU initialization unavailable',e);device?.destroy();return api}
}

