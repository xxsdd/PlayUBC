import {exterior} from './ambient-light.js';
import {temporalResolve} from './temporal-resolve.js';
import {viewScope} from './shader-warmup.js';
import * as T from 'three';
import {piperReflection} from './south-pool.js';
import {courtProbe} from './atlas-reflection.js';
import {streamTrim,probeGrid} from './atlas-stream.js';

// Fullscreen work always stays in linear light, including the two variable
// resolution buffers. Encode to the display only in the final output pass.
const vertexShader=`
varying vec2 tap;
void main(){tap=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const shared=`
varying vec2 tap;
uniform sampler2D colour,depth,detail,smear,halo,adaptation;
uniform vec2 px,halfStep;
uniform mat4 worldCamera;
uniform sampler2D probes;
uniform vec3 grid;
uniform float encodeEye;
uniform vec3 upView,solar;
uniform mat4 proj,inv;
uniform float night,seconds,tier,brilliance;
float lum(vec3 rgb){return dot(rgb,vec3(.2126,.7152,.0722));}
// At half resolution a lighting pixel lies on a full-resolution texel edge.
// Anchor its whole normal stencil to one depth texel, or rounding can pick
// the centre row twice and invent a horizon across an otherwise flat field.
vec2 receiverUV(vec2 pixel){return (floor(pixel*(halfStep/px))+.5)*px;}
vec3 pos(vec2 uv){
  float d=texture2D(depth,uv).r;
  vec4 p=inv*vec4(uv*2.-1.,d*2.-1.,1.);
  return p.xyz/p.w;
}
vec3 inward(vec3 a,vec3 b){return abs(a.z)<abs(b.z)?a:b;}
vec3 norm(vec3 p,vec2 uv){
  vec3 dx=inward(pos(uv+vec2(px.x,0.))-p,p-pos(uv-vec2(px.x,0.)));
  vec3 dy=inward(pos(uv+vec2(0.,px.y))-p,p-pos(uv-vec2(0.,px.y)));
  vec3 n=cross(dx,dy);
  return n*inversesqrt(max(dot(n,n),1e-18));
}
`;
const geometryPass=shared+`
// Horizon-weighted spiral in view space. Distances use metres, so the
// occlusion radius does not inflate at distant silhouettes.
float obscurance(vec3 p,vec3 n,vec2 uv){
  float steps=tier>2.5?16.:tier>2.?12.:tier>1.5?10.:6.;
  vec2 dir=vec2(.92388,.38268);
  if(mod(gl_FragCoord.x,2.)<1.)dir=vec2(-dir.y,dir.x);
  if(mod(gl_FragCoord.y,2.)<1.)dir=-dir;
  float total=0.,foot=0.;
  float size=min(.08,.73*proj[1][1]*.5/(-p.z));
  for(int i=0;i<int(steps);i++){
    float r=(float(i)+.58)/steps;
    vec3 v=pos(uv+dir*vec2(px.x/px.y,1.)*(size*r*r+1.7*px.y))-p;
    float d2=dot(v,v);
    float angle=max(0.,(dot(n,v)-.009)*inversesqrt(d2+.00002)-.055);
    total+=angle*max(0.,1.-1.85*d2);
    // Smaller, grazing contacts around tyres, seat feet and curbs.
    foot+=max(0.,angle-.045)*max(0.,1.-32.*d2);
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  float tight=(tier>2.?2.14:1.42)*foot*(1.-smoothstep(7.,23.,-p.z));
  return min(tier>2.?.64:.55,(2.94*total+tight)/steps)*(1.-smoothstep(17.,53.,-p.z));
}
vec3 reflected(vec3 p,vec3 n,vec3 base,float mask){
  vec3 view=normalize(p);
  // Ray march marked water or damp paving only. For distant/missing rays
  // preserve the original planar or procedural environment reflection.
  vec3 slope=normalize(mix(upView,n,.24));
  vec3 ray=reflect(view,slope);
  if(dot(ray,upView)<.018)return base;
  float limit=tier>2.5?36.:tier>2.?28.:22.;
  float last=.055,prev=-1.;
  for(int i=1;i<=int(limit);i++){
    float t=.08+float(i)*(.064+float(i)*31./(limit*limit));
    vec3 q=p+ray*t;
    if(q.z>-.18)break;
    vec4 clip=proj*vec4(q,1.);
    vec2 at=clip.xy/clip.w*.5+.5;
    if(any(lessThan(at,vec2(.002)))||any(greaterThan(at,vec2(.998))))break;
    float delta=pos(at).z-q.z;
    if(prev<0.&&delta>=0.&&delta<.24+(t-last)*1.45){
      float a=last,b=t;
      for(int k=0;k<4;k++){
        float m=.5*(a+b);
        vec3 hit=p+ray*m;
        vec4 cc=proj*vec4(hit,1.);
        at=cc.xy/cc.w*.5+.5;
        if(pos(at).z-hit.z>0.)b=m;else a=m;
      }
      vec3 hp=pos(at);
      if(abs(hp.z-(p+ray*b).z)>.23||dot(hp-p,upView)<.065)break;
      vec2 edge=min(at,1.-at);
      float weight=mask*smoothstep(.012,.12,min(edge.x,edge.y))*(1.-smoothstep(13.,32.,t));
      vec3 rc=min(texture2D(colour,at).rgb,vec3(2.8));
      return mix(base,rc*vec3(.8,.91,.97),weight);
    }
    last=t;prev=delta;
  }
  return base;
}

// Add the diffuse radiance of nearby, visible surfaces. The probe bake handles
// off-camera and large-scale occlusion. Use metre-scale bounds, cosine
// weighting and a smooth compact kernel to avoid halos across depth edges.
vec3 diffuseTransfer(vec3 p,vec3 n,vec3 base,vec2 uv){
  float amount=1.-smoothstep(13.,35.,-p.z);
  if(amount<=0.||tier<=2.)return vec3(0.);
  float samples=tier>2.5?20.:10.;
  vec2 dir=vec2(.83147,.55557);
  vec2 rad=min(.18,proj[1][1]*1.6/max(.5,-p.z))*vec2(px.x/px.y,1.);
  vec3 gain=vec3(0.);
  float weights=0.;
  for(int i=0;i<int(samples);i++){
    float t=(float(i)+.42)/samples;
    vec2 st=uv+dir*rad*(.12+.88*t)*sqrt(t);
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    vec3 delta=pos(st)-p;
    float d2=dot(delta,delta);
    float a=max(0.,dot(n,delta)-.018)*inversesqrt(.001+d2);
    vec2 edge=min(st,1.-st);
    float w=a*max(0.,1.-d2*.106)*smoothstep(.0,.06,min(edge.x,edge.y))/(1.+d2*.48);
    vec3 source=max(texture2D(colour,st).rgb,0.);
    // Compress the source before gathering, preserving the colour of
    // a warm reveal on the paving without speckle from a light fixture.
    // A sparse gather must not project ten copies of a small emitter
    // onto the road. Saturated emitters already have a local light pool.
    float peak=max(source.r,max(source.g,source.b));
    float chroma=(peak-min(source.r,min(source.g,source.b)))/(.035+peak);
    float accent=smoothstep(.63,.92,chroma)*smoothstep(.10,.58,peak);
    vec3 reflected30=source*(1.-.984*accent)/(1.+.61*lum(source)+.54*peak);
    float close30=1.-smoothstep(.09,2.6,d2);
    gain+=reflected30*(.78+.77*close30)*w;
    weights+=w;
  }
  vec3 tint=min(vec3(1.),.15+sqrt(max(base,vec3(0.)))*1.35);
  // Soft shoulder preserves chromaticity in tight corners.
  float scale=20./samples;
  vec3 bounce=gain*scale*(.122+.055*night)*tint/(1.+.114*weights*scale);
  return bounce*amount/(1.+6.8*lum(bounce));
}
#include <packing>
uniform sampler2D sunDepth;
uniform mat4 lightFromView;
uniform vec3 sunAxis;
uniform float sunPower;
uniform vec4 lamps[8];
// Integrate the illuminated haze in the camera ray's nearest segment. The
// surface depth truncates the segment at intervening branches and walls.
vec3 lampScatter(vec3 p){
  if(tier<2.||night<.01)return vec3(0.);
  vec3 dir=mat3(worldCamera)*normalize(p);
  float total=0.;
  for(int i=0;i<8;i++){
    if(tier==2.&&i==4)break;
    vec4 f=lamps[i];
    if(f.w<=0.)continue;
    vec3 centre=f.xyz-worldCamera[3].xyz-vec3(0.,1.36,0.);
    float rayDist=dot(centre,dir);
    vec3 delta=dir*rayDist-centre;
    float width=max(.55,1.46-.37*delta.y);
    float distribution=dot(delta.xz,delta.xz)/(width*width)+.29*delta.y*delta.y;
    float opacity=smoothstep(-1.55,1.55,length(p)-rayDist)*smoothstep(0.,2.,rayDist);
    total+=f.w*opacity*(exp(-distribution*1.6)+.20*exp(-distribution*.53));
  }
  return vec3(.035,.023,.011)*total;
}
// Integrate single scattering through the real directional shadow map. The
// camera and receiver live in light space, including offscreen occluders.
vec3 airColumn(vec3 p){
  if(tier<=2.||sunPower<=0.)return vec3(0.);
  float distanceToSurface=min(length(p),52.);
  vec3 viewRay=normalize(p);
  float mu=clamp(dot(viewRay,sunAxis),-1.,1.);
  // Directional scattering is strongest in a narrow forward lobe. Limit
  // the isotropic floor, otherwise the entire shaded side turns grey.
  float aligned=max(0.,mu);
  float angular=.055+.19*aligned+pow(aligned,8.)*1.19+pow(aligned,38.)*1.43;
  vec3 start=lightFromView[3].xyz;
  vec3 delta=(lightFromView*vec4(viewRay*distanceToSurface,0.)).xyz;
  float radiance=0.;
  float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  float taps=tier>2.5?22.:9.;
  for(int i=0;i<int(taps);i++){
    float t=(float(i)+offset)/taps;
    vec3 q=start+delta*t;
    vec2 edge=min(q.xy,1.-q.xy);
    float valid=smoothstep(.0,.095,min(edge.x,edge.y));
    float z=unpackRGBAToDepth(texture2D(sunDepth,q.xy));
    radiance+=step(q.z-.00005,z)*valid*exp(-.028*t*distanceToSurface);
  }
  float high=smoothstep(.10,.55,dot(sunAxis,upView));
  vec3 tint=mix(vec3(1.,.697,.388),vec3(1.,.905,.736),high);
  return tint*radiance*sunPower*angular*distanceToSurface*(.00132/taps);
}
void main(){
  vec2 uv=receiverUV(gl_FragCoord.xy);
  vec4 sample0=texture2D(colour,uv);
  vec3 p=pos(uv),change=vec3(0.);
  float ao=0.;
  if(p.z> -54.){
    vec3 n=norm(p,uv);
    ao=obscurance(p,n,uv);
    if(tier>1.5&&sample0.a<-.012){
      vec3 r=reflected(p,n,sample0.rgb,clamp(-sample0.a,0.,.72));
      change=r-sample0.rgb;
    }
    change+=diffuseTransfer(p,n,sample0.rgb,uv);
  }
  gl_FragColor=vec4(change+airColumn(p)+lampScatter(p),ao);
}`;
const bloomPass=shared+`
uniform vec2 axis;
uniform bool extract;
vec3 bright(vec2 uv){
  vec3 c=texture2D(smear,uv).rgb;
  if(!extract)return c;
  float v=max(c.r,max(c.g,c.b));
  float cut=mix(1.05,.32,night);
  return min(vec3(3.),c)*smoothstep(cut*.61,cut*1.42,v);
}
void main(){
  vec3 sum=bright(tap)*.219;
  sum+=.253*(bright(tap-1.33*axis)+bright(tap+1.33*axis));
  sum+=.111*(bright(tap-3.34*axis)+bright(tap+3.34*axis));
  sum+=.0265*(bright(tap-5.31*axis)+bright(tap+5.31*axis));
  // Output average scene luminance separately from extracted highlights.
  gl_FragColor=vec4(sum,lum(texture2D(colour,tap).rgb));
}`;
const displayPass=shared+exterior+`
uniform bool roomInView;
uniform sampler2D streetFrame;
// Reconstruct low-resolution lighting at the actual full-resolution
// receiver. Test each source sample's depth before interpolation. A direct
// bilinear read would bleed sky shafts onto a near wall or darken the far
// side of a thin branch. The same weights apply to AO and colour transfer.
vec4 resolveLight(vec3 eye){
  vec2 p=tap/halfStep-.5;
  vec2 t=fract(p);
  ivec2 ij=ivec2(floor(p)),corner=textureSize(detail,0)-ivec2(1);
  vec4 light=vec4(0.);
  float total=0.;
  for(int j=0;j<2;j++){
    for(int i=0;i<2;i++){
      ivec2 id=clamp(ij+ivec2(i,j),ivec2(0),corner);
      vec2 uv=receiverUV(vec2(id)+.5);
      vec2 k=mix(1.-t,t,vec2(i,j));
      float dz=(pos(uv).z-eye.z)/(.041-.016*eye.z);
      float w=k.x*k.y/(1.+dz*dz);
      light+=texelFetch(detail,id,0)*w;
      total+=w;
    }
  }
  return light/max(.09,total);
}
void main(){
  // A finished indoor view already includes daylight, contact shadows
  // and highlight rolloff. Read the original mask before temporal history
  // replaces its alpha with eye depth. Only sample it near a visible room.
  if(roomInView){
    vec4 pane=texture2D(streetFrame,tap);
    if(pane.a>1.5){
      gl_FragColor=vec4(pane.rgb,encodeEye>.5?.125:1.);
      #include <colorspace_fragment>
      return;
    }
  }
  vec3 c=texture2D(colour,tap).rgb;
  vec3 eye=pos(tap);float z=eye.z;
  float contact=0.;
  if(z> -55.||tier>2.5){
    vec4 f=resolveLight(eye);
    contact=f.a;
    float dark=f.a*(1.-smoothstep(.32,1.15,lum(c)))*mix(1.12,.96,night);
    c*=1.-dark*vec3(1.,.96,.89);
    c+=f.rgb;
  }
  if(grid.z>.5&&z> -124.)c=outsideFill(c,eye,norm(eye,tap),contact);
  // Forward scatter in the distant air only. Avoid the sky (no depth)
  // and preserve the near-field shadow integration under roofs and trees.
  if(z < -5. && z > -920. && skyState.y>.02){
    vec3 ray=mat3(worldCamera)*normalize(eye);
    float lowSun=smoothstep(.033,.19,outdoorSun.y)*(1.-smoothstep(.32,.62,outdoorSun.y));
    float direction=pow(max(0.,dot(ray,outdoorSun)),7.);
    float distanceFog=1.-exp(-max(length(eye)-6.,0.)*(.00036+.0023*direction));
    float strength=distanceFog*lowSun*skyState.y*(1.-smoothstep(510.,920.,-z));
    vec3 shade=mix(vec3(.56,.60,.69),vec3(1.05,.745,.45),direction);
    c=mix(c,shade,strength);
  }
  // Multi-scale glare in linear light. Wide, faint scatter from large
  // windows is distinct from the tight halo around a lantern or headlight.
  vec3 glow=textureLod(halo,tap,0.).rgb;
  vec3 soft=textureLod(halo,tap,1.8).rgb;
  vec3 wide=textureLod(halo,tap,3.1).rgb;
  c=max(c,0.)+glow*mix(.039,.122,night)+soft*mix(.017,.074,night)+wide*mix(.009,.048,night);
  c*=brilliance*texture2D(adaptation,vec2(.5)).r;
  if(tier>2.){
    // Protect lamp cores without flattening twilight midtones or tinting sky.
    float excess=max(0.,lum(c)-.72);
    c*=1.-.31*excess/(1.+excess);
  }
  // Broad, bounded mid-tone contrast in linear space. Keep luminance in
  // deep shade readable, protect emissive windows and leave sky untouched.
  float level=lum(c);
  float zone=(1.-smoothstep(105.,340.,-z))*smoothstep(.003,.044,level)
             *(1.-smoothstep(.42,1.2,level));
  c*=1.+zone*mix(-.19,.115,smoothstep(.056,.34,level))*(1.-.63*night);
  // Sky bounce in occluded areas, warm direct sunlight and a separate
  // distance veil. Apply before either display transfer, never to the sky.
  float surface=1.-smoothstep(180.,520.,-z);
  vec3 bounceTint=mix(vec3(.84,.956,1.09),vec3(1.06,1.025,.97),smoothstep(.025,.34,level));
  c*=mix(vec3(1.),bounceTint,surface*(1.-smoothstep(.75,1.8,level)));
  c=mix(c,mix(vec3(.45,.61,.84),vec3(.032,.058,.124),night),
        surface*(1.-exp(-.00165*max(0.,-z-11.))));
  if(encodeEye>.5){
    // sRGB conversion is deferred to the WebGPU presenter. Preserve
    // highlights through the transfer with matched log companding.
    float encoded=.25+.75*clamp(log2(1.+max(-z,0.))*.1,0.,1.);
    gl_FragColor=vec4(log2(1.+21.*max(c,0.))*.125,encoded);
    return;
  }
  // Match coastalAir without encoding depth or copying the canvas to a
  // second graphics context. Here tap and solar both use bottom-up UVs.
  float radius=max(0.,-z);
  vec2 toSun=(solar.xy-tap)*vec2(px.y/px.x,1.);
  float forward=pow(max(0.,1.-length(toSun)*.82),5.)*solar.z;
  float horizon=clamp(1.-abs(.5-tap.y-.5*worldCamera[1][2])*1.35,0.,1.);
  vec3 mist=mix(vec3(.48,.65,.83),vec3(.025,.043,.081),night)+vec3(1.,.69,.39)*forward*.64;
  float path=1.-exp(-max(0.,radius-5.)*(.00064+.00124*skyState.z));
  c=mix(c,mist,path*(.43+.48*horizon)*(1.-smoothstep(500.,960.,radius)));
  float L=lum(c);
  c*=mix(mix(vec3(.934,.989,1.057),vec3(.994,1.01,1.024),night),vec3(1.05,1.009,.953),smoothstep(.03,.46,L));
  c=max(vec3(0.),mix(vec3(L),c,1.045-.05*night));
  c*=(1.-.28*dot(tap-.5,tap-.5))*mix(.87,1.135,night);
  c*=1.+(.14-.09*night)*smoothstep(vec3(.036),vec3(.35),c);
  vec3 extra=max(c-.5,0.);
  gl_FragColor=vec4(min(c,vec3(.5))+extra/(1.+2.*extra),1.);
  #include <colorspace_fragment>
}`;
const meterPass=shared+`
uniform float settle;
void main(){
  // Bright sky may occupy half the frame. Weight the lower centre (road)
  // as well as the average of the full frame. Adapt over time in stops.
  float meter=textureLod(halo,vec2(.5),12.).a;
  // A passing stripe of sunlight under the bicycle must not change the
  // exposure of the whole street. Meter the roadway on both sides too.
  float local=textureLod(halo,vec2(.5,.35),6.).a*.44;
  local+=.28*(textureLod(halo,vec2(.29,.41),6.).a+textureLod(halo,vec2(.71,.41),6.).a);
  float target=clamp(pow(mix(.245,.046,night)/(.018+mix(meter,local,.4)),.32),.88,1.26);
  float previous=texture2D(adaptation,vec2(.5)).r;
  float a=settle<0.?1.:1.-exp(-settle*(target>previous?1.14:2.6));
  gl_FragColor=vec4(mix(previous,target,a),0.,0.,1.);
}`;
function environment(renderer,scene){
  const width=256,height=128,data=new Float32Array(width*height*4);
  const source=new T.DataTexture(data,width,height,T.RGBAFormat,T.FloatType);
  source.mapping=T.EquirectangularReflectionMapping;
  source.colorSpace=T.LinearSRGBColorSpace;
  const cache=[null,null];
  let pm;
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    // Restored targets have no PMREM pixels, even if the sky is unchanged.
    for(const saved of cache)if(saved){
      if(scene.environment===saved.target.texture)scene.environment=null;
      saved.target.dispose();
    }
    cache.fill(null);
    source.dispose();
    pm?.dispose();
    pm=null;
  });
  // Compare against the last bake, so sub-threshold clock ticks accumulate.
  // A .0015 chord is under 1/16 of a 256-wide equirectangular texel.
  const close=(a,b)=>Math.abs(a-b)<=.002;
  const sameColour=(a,b)=>close(a.r,b.r)&&close(a.g,b.g)&&close(a.b,b.b);
  const radiance=new T.Color(),nadir=new T.Color();
  return (s,night)=>{
    const {sunDir,top,horizon,cloudCover,twilight,sunOn}=s;
    const dir=sunDir.value,day=1-night,cloud=cloudCover.value;
    const phase=night>.5?1:0;
    const saved=cache[phase];
    const directional=day!==0||sunOn.value!==0||twilight.value!==0;
    scene.environmentIntensity=.108+.322*day+.08*twilight.value;
    if(saved&&saved.rooms===!!night&&saved.directional===directional&&
       (!directional||saved.dir.distanceToSquared(dir)<=.0015*.0015)&&
       close(saved.cloud,cloud)&&close(saved.day,day)&&close(saved.rim,twilight.value)&&close(saved.on,sunOn.value)&&
       sameColour(saved.top,top.value)&&sameColour(saved.horizon,horizon.value)){
      scene.environment=saved.target.texture;
      return;
    }
    nadir.setRGB(.14,.16,.105).multiplyScalar(.07+.93*day);
    for(let row=0,k=0;row<height;row++){
      const theta=((row+.5)/height-.5)*Math.PI,y=Math.sin(theta),r=Math.cos(theta);
      for(let col=0;col<width;col++){
        const a=((col+.5)/width-.5)*Math.PI*2;
        const align=Math.max(0,Math.cos(a)*r*dir.x+y*dir.y+Math.sin(a)*r*dir.z);
        const line=.028+.026*Math.sin(a*13)+.017*Math.cos(a*27)+.018*Math.sin(a*63);
        // A broken skyline gives polished surfaces a dark treeline and
        // warm cladding under the sky. Bake once per lighting state.
        const block=Math.floor(col/13),roof=.095+.072*Math.sin(block*7.1);
        if(y>-.048&&y<roof&&col%13<9){
          const sunlit=.6+.4*Math.cos(a)*dir.x+.4*Math.sin(a)*dir.z;
          const room=night&&row%2&&((col*3+row*7)%11<3)?.82:0;
          const bounce=day*(.048+sunlit*.19);
          radiance.setRGB(bounce+room,.86*bounce+.54*room,.68*bounce+.22*room);
        }else if(y<line)radiance.copy(nadir).multiplyScalar(.54+.48*Math.min(1.,(line-y)*5.));
        else radiance.copy(horizon.value).lerp(top.value,Math.sqrt(Math.min(y>0?y:0,1.))).multiplyScalar(1.25+.35*cloud);
        const disk=Math.pow(align,1980)*16+Math.pow(align,34)*.68;
        // Near-horizon indirect warmth at sunset is directional, independent
        // of view heading and distinct from the white core of the solar disc.
        const rim=twilight.value*Math.pow(align,5)*Math.exp(-Math.abs(y)*3.9)*(.73-.44*cloud);
        radiance.r+=rim; radiance.g+=.42*rim; radiance.b+=.155*rim;
        const q=disk*sunOn.value*(1-.87*cloud);
        data[k++]=radiance.r+q;data[k++]=radiance.g+q*(1-.38*twilight.value);
        data[k++]=radiance.b+q*(.91-.46*twilight.value);data[k++]=1;
      }
    }
    source.needsUpdate=true;
    pm??=new T.PMREMGenerator(renderer);
    const next=pm.fromEquirectangular(source,saved?.target);
    if(saved&&saved.target!==next)saved.target.dispose();
    scene.environment=next.texture;
    cache[phase]={dir:dir.clone(),directional,rooms:!!night,day,cloud,rim:twilight.value,on:sunOn.value,
      top:top.value.clone(),horizon:horizon.value.clone(),target:next};
  };
}

export function campusRenderer(renderer,scene,camera,display,quality,progress){
  const local=probeGrid(),mirror=courtProbe();
  const keyLight=scene.children.find(obj=>obj.isDirectionalLight);
  const nearLights=scene.children.filter(obj=>obj.userData?.localWalkway);
  const lampData=Array.from({length:8},()=>new T.Vector4(0,0,0,0));
  const lightFromView=new T.Matrix4(),sunAxis=new T.Vector3();
  const levels={eco:0,balanced:1,high:2,ultra:3};
  let env;
  const v=x=>({value:x}),screen=new T.Vector2();
  const u={outdoor:v(local.field),outdoorSun:v(new T.Vector3()),skyState:v(new T.Vector4()),lamps:v(lampData),sunPower:v(0),sunDepth:v(null),lightFromView:v(lightFromView),sunAxis:v(sunAxis),adaptation:v(null),settle:v(-1),probes:v(local.texture),grid:v(local.origin),worldCamera:v(camera.matrixWorld),encodeEye:v(0),colour:v(null),depth:v(null),detail:v(null),smear:v(null),halo:v(null),
    roomInView:v(false),streetFrame:v(null),
    inv:v(camera.projectionMatrixInverse),proj:v(camera.projectionMatrix),upView:v(new T.Vector3()),
    solar:v(new T.Vector3()),night:v(0),seconds:v(0),tier:v(0),brilliance:v(1),axis:v(new T.Vector2()),extract:v(false),
    px:v(new T.Vector2()),halfStep:v(new T.Vector2())};
  const triangle=new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const shade=fragmentShader=>new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,depthWrite:false,depthTest:false,toneMapped:false});
  const meterMaterial=shade(meterPass),geom=shade(geometryPass),bloom=shade(bloomPass),displayMat=shade(displayPass);
  const quad=new T.Mesh(triangle,geom);quad.frustumCulled=false;
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  function full(material,target){
    quad.material=material;renderer.setRenderTarget(target);renderer.render(quad,ortho);
  }
  function buffer(depthBuffer=false){
    return new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer,
      minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
  }
  const hdr=buffer(true),effects=buffer(),xGlow=buffer(),yGlow=buffer();
  const temporal=temporalResolve(code=>shade(shared+code),u,buffer,full);
  const meters=[buffer(),buffer()];
  let lastTime=-Infinity,meterIndex=0,eyeX=Infinity,eyeZ=Infinity;
  yGlow.texture.generateMipmaps=true;yGlow.texture.minFilter=T.LinearMipmapLinearFilter;
  hdr.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const water=new Set();
  scene.traverse(o=>{if(o.material?.userData?.finishWater)water.add(o.material)});
  const scope=viewScope(renderer,scene,camera);
  let started=false,prior=-1,priorHigh=false,usingHDR=false;
  return (active,night,seconds,sky,prepare=false,speed=0,doorway=false,gradedRoom=false)=>{
    const map=active!==camera;
    streamTrim(camera.position,map,seconds);
    const rank=levels[quality.active];
    if(doorway)return scope(rank?hdr:null,()=>renderer.render(scene,camera));
    if(rank&&!map)local.update(camera.position);
    u.encodeEye.value=display?.stats.backend==='webgpu'?1:0;
    const swapTarget=!map&&!!rank!==usingHDR;
    if(swapTarget){
      usingHDR=!!rank;
      temporal.reset(true);
      for(const mat of water){
        if(rank)mat.defines={...mat.defines,FINISH_REFLECTIONS:1};
        else delete mat.defines.FINISH_REFLECTIONS;
        mat.needsUpdate=true;
      }
      if(!rank){
        for(const target of [hdr,effects,xGlow,yGlow])target.setSize(1,1);
        scene.environment=null;lastTime=-Infinity;
      }
    }
    if(!map&&!rank)prior=0;
    if(!map&&rank){env??=environment(renderer,scene);env(sky,night);}
    const report=started?null:progress;
    started=true;
    if(map)return draw();
    return scope(rank?hdr:null,draw,report);
    function draw(reflection){
      if(display)display.stats.frames++;
      if(map||rank===0){renderer.render(scene,active);display?.present?.(sky,night,u.solar.value,0,0);return;}
      renderer.getDrawingBufferSize(screen);
      const w=screen.x,h=screen.y,s=rank===1?3:2;
      // Spend Auto's multisample budget on temporal stability at 1080p
      // and below. The pressure fallback (Balanced) drops both.
      const autoHistory=rank===2&&!quality.explicitHigh&&w*h<=1920*1080;
      if(w!==hdr.width||h!==hdr.height||rank!==prior||quality.explicitHigh!==priorHigh){
        priorHigh=quality.explicitHigh;
        const enhanced=rank===2&&quality.explicitHigh&&w*h<=1920*1080;
        const msaa=Math.min(rank===3||enhanced?4:rank===2&&!autoHistory?2:0,renderer.capabilities.maxSamples);
        if(msaa!==hdr.samples){hdr.dispose();hdr.samples=msaa;}
        hdr.setSize(w,h);effects.setSize(Math.ceil(w/s),Math.ceil(h/s));
        xGlow.setSize(Math.ceil(w/4),Math.ceil(h/4));yGlow.setSize(xGlow.width,xGlow.height);
        u.px.value.set(1/w,1/h);u.halfStep.value.set(1/effects.width,1/effects.height);
        prior=rank;
      }
      u.outdoorSun.value.copy(sky.sunDir.value);
      u.skyState.value.set(sky.canopySeason?.value??1,sky.sunOn.value*(1.-.91*sky.cloudCover.value),sky.cloudCover.value,sky.twilight.value);
      // Manual high adds short-range reflected light. Drop extra taps under sustained load.
      if(u.night.value!==night){temporal.reset();lastTime=-Infinity;}
      u.tier.value=quality.enhanced?2.25:rank;u.seconds.value=seconds;u.night.value=night;
      u.brilliance.value=1.028+.203*night+.105*sky.twilight.value;
      if(display)mirror(renderer,scene,camera.position,seconds,rank,display.stats,reflection);
      piperReflection(renderer,scene,camera,seconds,rank,reflection);
      const fine=rank===3||quality.enhanced;
      temporal.begin(camera,w,h,seconds,autoHistory||(fine&&w*h<=3686400),speed);
      renderer.setRenderTarget(hdr);renderer.render(scene,camera);
      u.upView.value.set(0,1,0).transformDirection(camera.matrixWorldInverse);
      const projected=u.solar.value.copy(sky.sunDir.value).transformDirection(camera.matrixWorldInverse);
      if(projected.z<-.15){
        projected.applyMatrix4(camera.projectionMatrix).multiplyScalar(.5).addScalar(.5);
        projected.z=sky.sunOn.value*(1.-sky.cloudCover.value*.92);
      }else projected.set(-1,-1,0);
      u.colour.value=hdr.texture;u.depth.value=hdr.depthTexture;
      const directional=fine&&keyLight?.castShadow&&keyLight.intensity>0&&keyLight.shadow.map;
      u.sunPower.value=directional?sky.sunOn.value*(1.-sky.cloudCover.value):0;
      if(directional){
        u.sunDepth.value=keyLight.shadow.map.texture;
        lightFromView.multiplyMatrices(keyLight.shadow.matrix,camera.matrixWorld);
        sunAxis.copy(sky.sunDir.value).transformDirection(camera.matrixWorldInverse);
      }else u.sunDepth.value=null;
      if(night>.01&&rank>=2){
        for(let i=0;i<8;i++){
          const point=nearLights[i];
          if(point?.visible&&point.intensity>.01){
            const a=point.position;
            lampData[i].set(a.x,a.y,a.z,T.MathUtils.clamp((point.userData.lampFlux28??point.intensity)/42,0,1.8));
          }else lampData[i].w=0;
        }
      }
      full(geom,effects);u.detail.value=effects.texture;
      temporal.accumulate();
      u.smear.value=u.colour.value;u.axis.value.set(1/xGlow.width,0);u.extract.value=true;
      full(bloom,xGlow);
      u.smear.value=xGlow.texture;u.axis.value.set(0,1/yGlow.height);u.extract.value=false;
      full(bloom,yGlow);u.halo.value=yGlow.texture;
      const gap=seconds-lastTime;
      const moved=Math.hypot(eyeX-camera.position.x,eyeZ-camera.position.z);
      u.settle.value=gap<0||gap>1||moved>6?-1:gap;
      lastTime=seconds;eyeX=camera.position.x;eyeZ=camera.position.z;
      u.adaptation.value=meters[meterIndex].texture;meterIndex=1-meterIndex;
      full(meterMaterial,meters[meterIndex]);u.adaptation.value=meters[meterIndex].texture;
      u.roomInView.value=gradedRoom;
      u.streetFrame.value=hdr.texture;
      full(displayMat,null);
      temporal.finish(camera);
      display?.present?.(sky,night,projected,rank,.5+.5*camera.matrixWorldInverse.elements[9]);
    }
  };
}
