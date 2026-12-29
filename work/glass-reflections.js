import {field as coastalField} from './coastal-sky.js';
import * as T from 'three';
import {reflection} from './atlas-reflection.js';
import site from './mainmall-site.json';
import profiles from './tree-profiles.json';
import {ground,world} from './simulation.js';
import {groveUniforms} from './parkade-grove.js';
import heightURI from './glass-heights.png';
import {gardenElevations} from './north-glass.js';
import {lightingBudget,finishQuality} from './lighting-budget.js';
import {surfaceNoise} from './campus-rooms.js';
import {windowDepth} from './window-depth.js';

// Share the sky's uniforms so weather, sun direction and time always match.
const sky={pane_season:groveUniforms.groveSeason,pane_grade:{value:95},pane_dark:{value:0},pane_range:{value:1},pane_finish:finishQuality};
export function bindGlassSky(uniforms){
  for(const name of ['top','horizon','sunDir','sunOn','twilight','cloudCover','cloudDrift','humidity']){
    sky['pane_'+name]=uniforms[name];
  }
}
export function updateGlass(eye,night){
  sky.pane_grade.value=ground(eye.x,eye.z);
  sky.pane_dark.value=night;
  sky.pane_range.value=lightingBudget.economy?.63:lightingBudget.quality==='high'?1.18:1;
}

const [c,s]=site.axis,[ox,oz]=site.origin;
const terrain=world.terrain;
const heightBounds=new T.Vector4(terrain.x,terrain.z,1/((terrain.nx-1)*terrain.step),1/((terrain.nz-1)*terrain.step));
let heights;
function localHeights(){
  if(!heights){
    heights=new T.TextureLoader().load(heightURI);
    // Data is stored with increasing world Z down the rows. Mipmaps would
    // flatten a narrow roof into the adjacent street.
    heights.flipY=false;
    heights.generateMipmaps=false;
    heights.minFilter=T.LinearFilter;
  }
  return heights;
}
function mall([x,z]){
  return [(x-ox)*c-(z-oz)*s,(x-ox)*s+(z-oz)*c];
}

// Four strips in one data texture, each 512 metres along Main Mall by 48 high.
// Store masonry, foliage and lit panes separately to relight them at runtime.
// Rows 0/1 are the east/west street elevations. Rows 2/3 are the two tree lines.
let strips;
function elevations(){
  if(strips)return strips;
  const pixelsPerMetre=globalThis.__ubcMobile?2:4;
  const canvas=document.createElement('canvas');
  canvas.width=512*pixelsPerMetre;canvas.height=4*48*pixelsPerMetre;
  const d=canvas.getContext('2d');
  let seed=714;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function place(row,v,level){
    d.setTransform(pixelsPerMetre,0,0,-pixelsPerMetre,
      (304+v)*pixelsPerMetre,canvas.height-(row*48+8+level-95)*pixelsPerMetre);
  }
  for(const [name,height,,rings] of world.buildings){
    const pts=rings[0].map(mall),us=pts.map(p=>p[0]),vs=pts.map(p=>p[1]);
    const near=Math.max(...us)<0?Math.max(...us):Math.min(...us);
    const a=Math.min(...vs),b=Math.max(...vs);
    if(Math.abs(near)>54||b< -304||a>208||height<4)continue;
    const level=ground(ox+c*near+s*(a+b)/2,oz-s*near+c*(a+b)/2);
    const face=(start,end,h)=>{
      place(near>0?0:1,start,level);
      const w=end-start,floors=Math.max(1,Math.round(h/3.9)),pitch=h/floors;
      const bays=Math.max(1,Math.round(w/3.95)),step=w/bays;
      d.fillStyle='#a10000';d.fillRect(0,-2,w,h+2);
      d.fillStyle='#e10000';d.fillRect(0,h-.43,w,.43);
      for(let i=0;i<bays;i++)for(let j=0;j<floors;j++){
        d.fillStyle=random()<.19?'#2900cb':'#360000';
        d.fillRect((i+.10)*step,(j+.22)*pitch,step*.8,pitch*.66);
        d.fillStyle='#740000';d.fillRect((i+.49)*step,(j+.22)*pitch,.13,pitch*.66);
      }
    };
    // The mapped height includes rear wings. Use street-facing parapets here.
    if(name==='Neville Scarfe Building'){
      face(a,46,14.5);face(46,83,12.2);face(83,110,7);face(110,b,9.1);
    }else face(a,b,name==='Biological Sciences Building'?17.65:height);
  }
  for(const [i,tree] of world.trees.entries()){
    const [u,v]=mall(tree);
    if(Math.abs(Math.abs(u)-15)>4||v< -310||v>214)continue;
    const h=Math.min(32,tree[2]||12),width=Math.min(h*1.15,profiles[i][1]||h*.72);
    place(u>0?2:3,v,ground(tree[0],tree[1]));
    d.fillStyle='#170000';d.fillRect(-.21,0,.42,h*.77);
    for(let j=0;j<20;j++){
      const x=(random()-.5)*width*.83,y=h*(.46+random()*.44)-x*x/h*.74;
      d.strokeStyle='#1b0000';d.lineWidth=.24;
      d.beginPath();d.moveTo(0,y*.57);d.lineTo(x,y);d.stroke();
      d.fillStyle=['#006700','#009100','#004d00'][j%3];
      for(let k=0;k<10;k++){
        d.beginPath();d.arc(x+(random()-.5)*width*.24,y+(random()-.5)*h*.17,
          width*(.034+random()*.055),0,Math.PI*2);d.fill();
      }
    }
  }
  strips=new T.CanvasTexture(canvas);
  strips.wrapS=T.RepeatWrapping;
  return strips;
}

// Reuse the exact coastal density volume, angular projection and wind of
// the sky dome. Use two depth slices on glass instead of a full sky march.
const reflectedField=coastalField.replace(/\b(humidity|cloudCover|cloudDrift)\b/g,'pane_$1');
const declarations=windowDepth+reflectedField+`
uniform sampler2D pane_strips,pane_heights;
uniform vec4 pane_bounds;
uniform vec3 pane_top,pane_horizon,pane_sunDir;
uniform float pane_grade,pane_season,pane_dark,pane_twilight,pane_sunOn,pane_finish;
#ifdef CAMPUS_BAYS
uniform sampler2D bayNoise;
uniform float pane_range;
#define deposits23 bayNoise
#elif defined(NORTH_WINDOWS)
uniform sampler2D deposits23;
#endif

vec4 paneStrip(vec2 q,float row,float lod){
  vec2 uv=vec2((q.x+304.)/512.,(row+clamp((q.y+8.)/48.,.055,.945))*.25);
  return textureLod(pane_strips,uv,lod);
}
vec3 paneTree(vec3 background,vec4 tree,vec3 light){
  vec3 leaves=(vec3(.017,.023,.016)+vec3(.098,.195,.058)*tree.g)*light;
  float leafAmount=smoothstep(.08,.26,tree.g);
  return mix(background,leaves,tree.a*(1.-leafAmount*(1.-pane_season)*.87));
}
#ifdef NORTH_WINDOWS
uniform sampler2D pane_garden,courtRadiance;
uniform mat4 courtVP;
uniform vec3 courtNormal,courtOrigin;
uniform float courtStrength;
// Each sampled layer has its own surveyed distance from the reflecting
// surface, so the carillon shifts against Barber as one passes Koerner.
vec3 gardenLayer(vec3 behind,vec2 point,float row,float lod,vec3 light){
  vec2 uv=vec2((point.x+358.)/352.,(point.y-83.)/48.);
  float bounds=smoothstep(0.,.022,min(uv.x,1.-uv.x))*smoothstep(0.,.032,min(uv.y,1.-uv.y));
  if(bounds<=0.)return behind;
  vec4 sampleData=textureLod(pane_garden,vec2(uv.x,(row+clamp(uv.y,.025,.975))/6.),lod);
  vec3 glass=vec3(.41,.43,.44)*light*sampleData.r+vec3(.48,.32,.17)*sampleData.b*pane_dark;
  float green=smoothstep(.03,.22,sampleData.g);
  vec3 tree=light*(vec3(.018,.027,.017)+vec3(.115,.205,.071)*sampleData.g);
  return mix(behind,mix(glass,tree,green),bounds*sampleData.a*(1.-green*(1.-pane_season)*.90));
}
#endif
// Trace the local skyline in the baked campus height field. Each sample records
// the roof and crown heights above the local grade in half-metre units.
vec3 paneLocal(vec3 p,vec3 n,vec3 r,vec3 background,vec3 light,float distanceToEye){
#ifdef CAMPUS_BAYS
  distanceToEye/=pane_range;
#endif
  if(distanceToEye>=145.||(p.y>pane_grade+42.&&r.y>.25))return background;
  const float reach[7]=float[7](5.,10.,17.,27.,40.,58.,82.);
  vec3 color=vec3(0.);
  float transmission=1.;
  // Offset by part of one texel so grazing rays leave the source facade.
  vec3 start=p+vec3(n.x,0.,n.z)*1.8;
  // The height field spans the campus. Use a uniform bound to avoid
  // expanding the complete roof/foliage trace seven times in ANGLE.
  for(int i=0;i<min(7,textureSize(pane_heights,0).x);i++){
    vec3 q=start+r*reach[i];
    vec2 uv=(q.xz-pane_bounds.xy)*pane_bounds.zw;
    if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
    vec3 h=textureLod(pane_heights,uv,0.).rgb*127.5;
#ifdef CAMPUS_BAYS
    // Refine the first solid roof hit for close windows. This keeps a long
    // diagonal building edge from stepping straight to the next 20 m sample.
    if(i>0&&distanceToEye<64.&&h.r>3.&&h.b+h.r>q.y){
      vec3 mid=start+r*(reach[i]+reach[max(0,i-1)])*.5;
      vec3 closer=textureLod(pane_heights,(mid.xz-pane_bounds.xy)*pane_bounds.zw,0.).rgb*127.5;
      float reachWeight=smoothstep(1.,3.5,closer.r)*smoothstep(-.35,.65,closer.r+closer.b-mid.y);
      reachWeight*=1.-smoothstep(42.,64.,distanceToEye);
      q=mix(q,mid,reachWeight);
      h=mix(h,closer,reachWeight);
    }
#endif
    float y=q.y-h.b;
    float roof=smoothstep(1.4,3.1,h.r)*smoothstep(-.9,.9,h.r-y);
    float crowns=smoothstep(1.3,3.7,h.g)*smoothstep(-.9,.9,h.g-y)
      *smoothstep(.16,.41,y/max(h.g,1.))*(.47+.49*pane_season);
    float soil=1.-smoothstep(-.4,.35,y);
    if(max(soil,max(roof,crowns))<.005)continue;
    vec3 surface=light*vec3(.068,.092,.075);
    if(roof>.005){
      // A coarse pattern of glazing gives a scale to each local building.
      vec2 bay=vec2(dot(q.xz,vec2(.85,.53)),y)/3.8;
      vec2 pane=1.-smoothstep(vec2(.22),vec2(.38),abs(fract(bay)-.5));
      float windowArea=pane.x*pane.y;
      float lit=step(.81,fract(dot(floor(bay),vec2(.377,.723))));
      vec3 wall=light*vec3(.23,.255,.27)*(1.-windowArea*.68);
      wall+=vec3(.36,.21,.083)*pane_dark*windowArea*lit;
      surface=mix(surface,wall,1.-soil);
    }
    vec3 leaves=light*vec3(.054,.106,.051)*(.73+.35*clamp(y/max(1.,h.g),0.,1.));
#ifdef CAMPUS_BAYS
    if(crowns>.02&&distanceToEye<93.){
      // Break up the DEM crown silhouette in world space. The moving camera
      // changes the reflected location, not the position of the leaf clusters.
      vec2 branchUV=(q.xz+vec2(.51,-.68)*q.y)*.023;
      float lobes=textureLod(bayNoise,branchUV,clamp(distanceToEye*.021,0.,2.)).b;
      float nearLeaves=1.-smoothstep(60.,93.,distanceToEye);
      crowns*=mix(1.,.41+.59*smoothstep(.12,.49,lobes),nearLeaves);
      leaves*=1.+nearLeaves*(lobes-.5)*.83;
    }
#endif
    float obstacle=max(soil,roof);
    color+=transmission*(leaves*crowns+surface*obstacle*(1.-crowns));
    transmission*=(1.-crowns)*(1.-obstacle);
    if(transmission<.02)break;
  }
  return mix(color+background*transmission,background,smoothstep(88.,145.,distanceToEye));
}
// Shared by ordinary facades, the Exchange shelters and the two libraries.
// Work in linear sky radiance, before tracing the reflected trees and roofs.
// Only a clear, low sun changes the blue gradient or colours the grazing edge.
vec3 paneSky(vec3 n,vec3 r,float distanceToEye,out vec3 light){
  float cover=clamp(pane_cloudCover,0.,1.);
  float sun=pane_sunOn*(1.-pane_dark);
  // The sine of the 1.8 / 11 / 19 / 38 degree breaks in coastalResponse.
  // Using the same direction also works for standalone material previews.
  float low=smoothstep(.0314,.191,pane_sunDir.y)*(1.-smoothstep(.326,.616,pane_sunDir.y))
    *(1.-smoothstep(.18,.82,cover))*sun;
  float alignment=clamp(dot(r,pane_sunDir),0.,1.);
  float y=max(0.,r.y);
  // Approximate the dome's horizon falloff, retaining some diffuse sky in
  // the laminate. No extra humidity sampler or nested cloud ray march.
  float height=mix(pow(y,.43),1.-exp(-6.95*y),.65*low);
  float upper=smoothstep(.07,.67,r.y);
  // A warm horizon is directional. Keep its luminance on reflected masonry
  // without tinting whole facades, tree crowns or the sky opposite the sun.
  float horizonY=dot(pane_horizon,vec3(.2126,.7152,.0722));
  vec3 diffuseSky=mix(pane_horizon,mix(vec3(horizonY),pane_top,.18),low*.63);
  light=diffuseSky*mix(.48,1.32,pane_sunOn);
  vec3 horizon=mix(diffuseSky,pane_horizon,smoothstep(.62,.98,alignment));
  vec3 daylight=mix(horizon,pane_top,height);
  float skyVis=smoothstep(.016,.165,r.y)*(1.-smoothstep(110.,235.,distanceToEye));
  if(skyVis>.001){
    float mip=clamp(.24+distanceToEye*.011+1.55*(1.-upper),.24,3.5);
    vec3 base=cloudPoint(r,.24);
    float a=cloudDensity(base,.24,mip);
    float b=cloudDensity(cloudPoint(r,.64),.64,mip+.28);
    float bank=1.-(1.-a*.86)*(1.-b*.75);
    float sunward=massAt(base+pane_sunDir*.112,mip+.38);
    float shadow=smoothstep(.39,.69,sunward);
    float silver=pow(alignment,9.)*(1.-bank)*sun;
    vec3 vapour=mix(diffuseSky*.69,vec3(.81,.851,.914)*(1.+silver),sun*(.92-.45*shadow));
    daylight=mix(daylight,vapour,bank*skyVis*(.58+.14*sun));
  }

  // Resolve the sun only while the local skyline is still available.
  // A distant bank of windows retains the gradient, not a flashing disc.
  #ifdef CAMPUS_BAYS
    distanceToEye/=pane_range;
  #endif
  float nearSky=1.-smoothstep(58.,145.,distanceToEye);
  float lobe=pow(alignment,18.);
  float edge=1.-clamp(abs(dot(n,r)),0.,1.);
  float rim=lobe*edge*edge*edge;
  float aureole=(1.-upper)*(.38+.62*nearSky)*
    (low*(lobe*lobe*.31+.48*rim)+.44*pane_twilight*sun*lobe*lobe*(1.-cover));
  // Account for the blue/green coating applied after the occluder pass.
  // Leave part of the sky in the shoulder even at extreme grazing angles.
  daylight=mix(daylight,vec3(1.19,.633,.236),min(.84,aureole));
  float disc=pow(alignment,290.)*sun*(1.-cover)*(1.-smoothstep(.74,.94,cover))*nearSky;
  daylight+=mix(vec3(1.,.83,.59)*1.6,vec3(1.16,.749,.327),low)*disc;
  return mix(vec3(.051,.070,.056)*light,daylight,smoothstep(-.07,.055,r.y));
}
vec3 paneEnvironment(vec3 p,vec3 n,vec3 r,float lod,float distanceToEye){
  vec3 light;
  vec3 result=paneSky(n,r,distanceToEye,light);

  // Intersect the reflected world ray with three different depths. The nearest
  // trunks move across more distant walls as the bicycle passes a bank of glass.
  const vec2 east=vec2(${c},${-s}),south=vec2(${s},${c});
  vec2 rel=p.xz-vec2(${ox},${oz});
  float u=dot(rel,east),v=dot(rel,south),side=sign(dot(n.xz,east));
  float depth=-u*side;
  vec2 q=vec2(v,p.y-95.);
  vec2 slope=vec2(dot(r.xz,south),r.y)/max(.09,side*dot(r.xz,east));
#ifdef NORTH_WINDOWS
  if(abs(dot(n.xz,east))>.88&&v< -14.&&v> -348.&&depth>19.&&
      (depth<58.||(side<0.&&depth>111.&&depth<136.))){
    vec2 north=vec2(v,p.y);
    float mip=max(.0,lod*.77-.16);
    if(v< -201.){
      if(side>0.){
        result=gardenLayer(result,north+slope*(depth+118.),0.,mip+.65,light);
        result=gardenLayer(result,north+slope*(depth+79.),2.,mip+.42,light);
        result=gardenLayer(result,north+slope*(depth+53.),3.,mip+.29,light);
      }else{
        result=gardenLayer(result,north+slope*(depth+40.),1.,mip+.61,light);
      }
    }else{
      vec4 opposite=paneStrip(q+(depth+34.)*slope,step(side,0.),mip+.35);
      vec3 wall=vec3(.35,.41,.44)*light*opposite.r+vec3(.45,.29,.14)*opposite.b*pane_dark;
      result=mix(result,wall,opposite.a);
    }
    result=gardenLayer(result,north+slope*(depth+15.),side>0.?4.:5.,mip+.21,light);
    result=gardenLayer(result,north+slope*(depth-15.),side>0.?5.:4.,mip,light);
    if(side<0.&&depth>111.){
      result=gardenLayer(result,north+slope*(depth-53.),3.,mip+.24,light);
      result=gardenLayer(result,north+slope*(depth-79.),2.,mip,light);
    }
    return result*vec3(.82,1.,1.06);
  }
#endif
  if(abs(dot(n.xz,east))<.94||depth<19.||depth>57.||v< -303.||v>206.){
    return paneLocal(p,n,r,result,light,distanceToEye)*vec3(.79,.95,1.);
  }
  float row=step(side,0.);
  vec4 facade=paneStrip(q+(depth+32.)*slope,row,lod+.55);
  vec3 wall=vec3(.33,.39,.42)*light*facade.r+vec3(.46,.30,.145)*facade.b*pane_dark;
  result=mix(result,wall,facade.a);
  result=paneTree(result,paneStrip(q+(depth+15.)*slope,2.+row,lod+.35),light);
  result=paneTree(result,paneStrip(q+(depth-15.)*slope,3.-row,lod),light);
  return result*vec3(.79,.95,1.);
}`;

// Curved surfaces use the campus height field in every direction, without
// assuming a fixed street elevation or importing the facade film pass.
export function campusReflection(shader){
  Object.assign(shader.uniforms,sky,{pane_heights:{value:localHeights()}});
  shader.uniforms.pane_bounds={value:heightBounds};
  shader.fragmentShader=declarations+'\n'+shader.fragmentShader;
}

// Chain existing room/curtain shaders. The reflected contribution replaces only
// non-emissive light, preserving interior windows and the botanical light boxes.
export function reflectiveGlass(mat,mask='1.'){
  const previous=mat.onBeforeCompile,program=mat.customProgramCacheKey();
  const map=localHeights();
  mat.customProgramCacheKey=()=>program+'-glass-'+mask;
  mat.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    Object.assign(shader.uniforms,sky,{pane_strips:{value:elevations()},
      pane_heights:{value:map},pane_bounds:{value:heightBounds}});
    if(mat.defines.NORTH_WINDOWS)Object.assign(shader.uniforms,reflection);
    if(mat.defines.NORTH_WINDOWS)shader.uniforms.pane_garden={value:gardenElevations()};
    if(mat.defines.NORTH_WINDOWS)shader.uniforms.deposits23={value:surfaceNoise()};
    shader.fragmentShader=declarations+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float paneMask=${mask};
      float paneDistance=length(vViewPosition);
      if(!isOrthographic&&paneMask>.01&&paneDistance<260.){
        vec3 paneIncident=-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 paneNormal=inverseTransformDirection(normal,viewMatrix);
        vec3 paneRay=reflect(normalize(paneIncident),paneNormal);
#ifdef EDGE_GLASS27
        // Insulated units bow slightly at the centre. The reflected
        // silhouettes still line up at the seals of adjacent panels.
        vec2 size27=edges27.xy+edges27.zw;
        vec2 pos27=edges27.xy/max(size27,vec2(.01));
        vec2 sag27=sin(3.141593*pos27.yx)*cos(3.141593*pos27);
        float broad27=smoothstep(.42,1.31,min(size27.x,size27.y))*(1.-smoothstep(48.,115.,paneDistance));
        vec3 tangent27=vec3(paneNormal.z,0.,-paneNormal.x);
        paneRay=normalize(paneRay+.011*broad27*(tangent27*sag27.x+vec3(0.,sag27.y,0.)));
#endif
#if defined(CAMPUS_BAYS) || defined(NORTH_WINDOWS)
        // Sparse mineral marks and cleaning streaks fixed to the pane. LOD
        // is explicit so oblique views and cut-out glass edges stay stable.
        float film=0.;
        if(paneDistance<53.){
          #ifdef CAMPUS_BAYS
            vec2 glassMetres=grid*vec2(3.25,3.69);
            vec2 glassCell=clamp(paneXY,0.,1.);
          #else
            vec2 glassMetres=vec2(a,libPos.y);
            vec2 glassCell=vec2(fract(bay*2.),storey);
          #endif
          float footprint=paneDistance/max(.16,abs(dot(paneNormal,paneRay)));
          float blur=clamp(log2(.046*footprint+.45),0.,4.);
          vec3 mottled=textureLod(deposits23,glassMetres*vec2(.037,.021),blur).rgb;
          vec3 filmData=textureLod(deposits23,glassMetres*vec2(.16,.093),blur+.41).rgb;
          float drip=smoothstep(.42,.86,filmData.g*.67+mottled.r*.33);
          float chalk=smoothstep(.77,.99,filmData.b*.81+mottled.b*.19);
          float nearSill=1.-smoothstep(.0,.095,glassCell.y+.034*(mottled.r-.5));
          float deposits=(.043+.097*nearSill)*drip+.112*chalk+.02*mottled.b;
          #ifdef KOERNER_SCREEN
            // Work in metres from the outer glass edge. The short trails
            // stem from the bolts in rings-library, not a screen texture.
            float px=mod(bay*4.032,4.032);
            px-=step(2.008,px)*2.008;
            float py=storey*4.201;
            float dropY=py<.236?.236-py:py<2.117?2.117-py:3.971-py;
            float head=1.-smoothstep(.008,.049,abs(px-.065+.025*(mottled.b-.5)));
            float run=head*step(0.,dropY)*(1.-smoothstep(.035,.55,dropY));
            float crust=1.-smoothstep(.006,.051,abs(py-.285+.041*(mottled.b-.5)));
            float wick=1.-smoothstep(.021,.082,min(px,abs(2.008-px)));
            deposits+=(.15*run+.092*crust+.055*wick)*(.34+.66*drip);
          #elif defined(NORTH_WINDOWS)
            if(stacks){
              float rise=mod(libPos.y-90.795,5.5);
              float lip=1.-smoothstep(.013,.141,rise+.061*(mottled.g-.5));
              float jamb=abs(glassCell.x-.5)*1.61;
              float bead=smoothstep(.468,.592,jamb);
              deposits+=(.089*lip+.043*bead)*(.22+.78*drip);
            }
          #endif
          film=deposits*(1.-smoothstep(7.,53.,paneDistance))*clamp(paneMask,.0,1.);
        }
#endif
#ifdef CAMPUS_BAYS
        // Small, fixed tilts vary by pane without frame-to-frame randomness.
        paneRay=normalize(paneRay+(facadeAcross*(tenant-.5)+vec3(0.,fract(tenant*4.3)-.5,0.))*.007);
#endif
#ifdef NORTH_WINDOWS
        // Neighbouring panes have slightly different slopes. Keep the tilt
        // tied to the bay rather than the screen to avoid swimming highlights.
        vec3 southTangent=vec3(southDir.x,0.,southDir.y);
        vec2 onPane=vec2(fract(bay*2.),fract(floorY*2.));
        vec2 bow=(onPane-.5)*vec2(.008,.005);
        float panelSeed=fract(variation*7.17+floor(bay*2.)*.65+floor(floorY*2.)*.212);
        vec2 tilt=vec2(variation-.5,panelSeed-.5)*.006;
        if(koerner)tilt+=bow;
        paneRay=normalize(paneRay+tilt.x*southTangent+vec3(0.,tilt.y,0.));
#endif
        float cosine=clamp(abs(dot(paneNormal,paneRay)),0.,1.);
        float lod=clamp(log2(1.+paneDistance*.008/max(.10,cosine)),0.,3.);
        vec3 env=paneEnvironment(cameraPosition+paneIncident,paneNormal,paneRay,lod,paneDistance);
        // Schlick reflectance of the outer air/glass interface. The dark
        // backing and solar film account for the remaining head-on return.
        float outerPane=.04+.96*pow(1.-cosine,5.);
        float weight=mix(.31,.97,outerPane)*paneMask*(1.-smoothstep(155.,260.,paneDistance));
        // Taller panes see more sky above the viewer, darker pavement below.
        // A neutral coating keeps reflections readable without whitening lit rooms.
        float optic=pane_finish*(1.-smoothstep(55.,135.,paneDistance));
        float skyEdge=smoothstep(-.13,.34,paneRay.y);
        env*=mix(vec3(1.),mix(vec3(.74,.79,.86),vec3(1.04,1.09,1.13),skyEdge),optic);
        weight*=1.+optic*.19*(1.-pane_dark);
#ifdef EDGE_GLASS27
        weight=min(.91,weight*(1.+.21*broad27));
        env*=mix(vec3(1.),vec3(.90,1.02,1.07),broad27);
#endif
#ifdef CAMPUS_BAYS
        float finish=bayStyle==2.?1.37:bayStyle==4.?1.05:1.14;
        // A different balance between reflected sky and the visible room for
        // each physical bay. Keep it constant across the whole window.
        float solarFilm=fract(tenant*13.713+baySeed*6.38);
        float coating=mix(.66,1.21,smoothstep(.06,.92,solarFilm));
        float narrow=1.-smoothstep(.10,.37,max(revealWidth.x,revealWidth.y));
        weight=min(.86,weight*finish*mix(1.,coating,detail*narrow)*(1.-.43*bayBlind));
        // Preserve head-on views into rooms and restore the neutral outer
        // pane at shallow angles. Do not affect painted frames or railings.
        float clearPane=glazingArea*detail*narrow*step(.5,useCode);
        float outside=pow(1.-cosine,3.);
        // Dark rooms make the reflection easier to see, especially at dusk.
        // Leave a diffuse veil over blinds but keep the outer glass specular.
        float roomShine=smoothstep(.018,.22,dot(totalEmissiveRadiance,vec3(.21,.72,.07)));
        float coat30=mix(.93,.53,roomShine)*mix(1.,.75,bayBlind);
        float occupancy=fract(baySeed*23.857+tenant*9.1);
        float dimmer=mix(.48,1.035,smoothstep(.08,.62,occupancy));
        float aperture35=clearPane*optic*pane_dark;
        vec3 light35=totalEmissiveRadiance;
        totalEmissiveRadiance*=mix(vec3(1.),dimmer*mix(vec3(1.05,.91,.78),vec3(.92,1.01,1.16),solarFilm),aperture35);
        outgoingLight+=totalEmissiveRadiance-light35;
        weight=mix(weight,mix(weight*coat30,.946,outside),clearPane);
        outgoingLight-=totalEmissiveRadiance*outside*.88*clearPane;
        env-=totalEmissiveRadiance*outside*.88*clearPane;
        env*=mix(vec3(1.),mix(vec3(.83,.93,.98),vec3(1.05,1.025,.96),solarFilm),detail*narrow);
        env*=mix(vec3(.89,.97,1.12),vec3(1.05,1.04,.93),baySeed);
#endif
#ifdef NORTH_WINDOWS
        float along=dot(paneRay,courtNormal);
        vec3 delta=cameraPosition+paneIncident-courtOrigin;
        if(courtStrength>.0 && dot(paneNormal,courtNormal)>.91 && along>.09 && abs(dot(delta,courtNormal))<19.){
          float reach=(46.-dot(delta,courtNormal))/along;
          vec4 clip=courtVP*vec4(cameraPosition+paneIncident+paneRay*reach,1.);
          vec2 coord=clip.xy/clip.w*.5+.5;
          vec2 edges=min(coord,1.-coord);
          float amount=smoothstep(.015,.13,min(edges.x,edges.y))*courtStrength;
          vec3 court=textureLod(courtRadiance,coord,clamp(.065+lod*.75+film*5.9,0.,3.)).rgb;
          env=mix(env,court,amount);
        }
        weight*=mix(1.16,.52,finMask);
        weight=min(.89,weight*(1.-.18*blinds));
        env*=mix(vec3(1.),vec3(.75,.91,.82),finMask);
        if(koerner && across && libPos.y>94.59){
          // Blue-selective coating. At grazing angles the clear outer
          // laminate contributes more of its neutral reflected light.
          float fresnel=pow(1.-cosine,4.);
          float frit=1.-smoothstep(.0,.032,min(min(onPane.x,1.-onPane.x),min(onPane.y,1.-onPane.y)));
          frit*=1.-smoothstep(.034,.131,max(fwidth(floorY),fwidth(bay)));
          vec3 blue=vec3(.321,.483,.658)*(.87+.24*panelSeed);
          #ifndef KOERNER_SCREEN
          blue=vec3(.33,.52,.711)*(.965+.060*panelSeed);
          #endif
          // At dusk the bright sky gives way to warm points in the
          // courtyard. Keep those lights visible through the blue coating.
          blue=mix(blue,vec3(.69,.781,.86),.63*smoothstep(.04,.96,pane_dark));
          env*=mix(blue,vec3(.91,.976,.995),fresnel)*(.98-.19*frit);
          weight=mix(.48,.922,fresnel)*(1.-smoothstep(155.,260.,paneDistance));
          #ifdef KOERNER_SCREEN
            // Reduce the mirror term only within the clear part of the bay.
            // Reflected trees and the uncoated outer surface remain visible.
            float vision=smoothstep(.065,.16,storey)*(1.-smoothstep(.79,.955,storey));
            weight*=1.-(.29+.27*blinds)*vision*(1.-fresnel)*(1.-.73*pane_dark);
          #endif
          // Fade direct transmission at grazing angles and retain the
          // first specular layer all the way to the edges of each pane.
          // Different study bays use different banks of task lighting.
          // Index whole bays, keeping adjacent panes on the same circuit.
          float bank35=fract(dot(floor(vec2(bay,floorY)),vec2(.387,.723))+.17);
          vec3 watts35=mix(vec3(.46,.44,.43),vec3(1.,.96,.91),smoothstep(.08,.56,bank35));
          watts35*=mix(vec3(1.),vec3(.83,.99,1.24),smoothstep(.58,.82,bank35));
          vec3 source35=totalEmissiveRadiance;
          totalEmissiveRadiance*=mix(vec3(1.),watts35,optic*pane_dark);
          outgoingLight+=totalEmissiveRadiance-source35;
          outgoingLight-=totalEmissiveRadiance*fresnel*.84;
          env-=totalEmissiveRadiance*fresnel*.84;
        }else if(westFront){
          // Recessed glass catches less of the sky near the stone jambs.
          // On the pointed lights the lead lines interrupt both layers.
          float frame=min(fract(bay*2.),1.-fract(bay*2.));
          float aperture=stacks?smoothstep(.07,.175,frame):.79;
          weight*=mix(.56,.94,aperture);
          env*=leadedReflection;
        }
#endif
#ifdef EDGE_GLASS27
        env*=shade27;
#endif
        outgoingLight=mix(outgoingLight,env+totalEmissiveRadiance,min(.97,weight));
#if defined(CAMPUS_BAYS) || defined(NORTH_WINDOWS)
        vec3 scattered=pane_horizon*vec3(.49,.469,.425)+totalEmissiveRadiance*.54;
        outgoingLight=mix(outgoingLight,scattered,film);
#endif
      }
#ifdef EAST_RESEARCH
      // Keep the individual reflected silhouettes and night interiors.
      // The glazed return uses blue-green solar control units; the dark
      // ribbon windows and the lobby under the black hood are more shaded.
      vec2 eastMallPos=vec2(dot(stageP.xz,vec2(.882948,-.469472)),dot(stageP.xz,vec2(.469472,.882948)));
      vec3 transmit=vec3(.58,.61,.62);
      if(eastMallPos.y<309. && eastMallPos.x< -246.){
        bool lab=eastMallPos.y>294.44 && eastMallPos.x> -293.43;
        transmit=lab?vec3(.155,.68,.522):vec3(.344,.353,.344);
      }else if(eastMallPos.y>503.){
        transmit=stageP.y<101.9 ? vec3(.26,.18,.182) : vec3(.475,.412,.405);
      }else if(eastMallPos.x> -242.){
        transmit=vec3(.35,.396,.445);
      }
      outgoingLight*=mix(transmit,vec3(.91,.925,.957),terminalNight);
#endif
      #include <opaque_fragment>`);
  };
  return mat;
}
