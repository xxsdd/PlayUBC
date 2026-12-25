import * as T from 'three';

// Angles are degrees above the horizon. Keep the response continuous across
// sunrise and dusk, and remove the clear-sky contribution under thick clouds.
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
export function coastalResponse(elevation,cover){
 const clear=1-smooth(cover,.18,.82);
 const low=smooth(elevation,1.8,11)*(1-smooth(elevation,19,38))*clear;
 const day=smooth(elevation,-4,13);
 return {clear,low,day};
}

// Periodic 3D field, generated once. The texture stores only scalar density,
// not a sky photograph. Reuse it for both view and light rays.
function weatherField(){
 const n=64,values=new Float32Array(n**3);
 let seed=717159;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 for(const [k,weight] of [[4,.475],[8,.263],[16,.149],[32,.079],[64,.034]]){
  const table=Float32Array.from({length:k**3},random),m=k-1;
  const f=new Float32Array(n),a=new Int32Array(n),b=new Int32Array(n);
  for(let i=0;i<n;i++){
   let t=i*k/n;a[i]=t|0;b[i]=(a[i]+1)&m;t-=a[i];f[i]=t*t*(3-2*t);
  }
  for(let z=0,h=0;z<n;z++)for(let y=0;y<n;y++){
   const p=(a[z]*k+a[y])*k,q=(b[z]*k+a[y])*k,off=(b[y]-a[y])*k;
   for(let x=0;x<n;x++){
    const i=a[x],j=b[x],u=f[x],v=f[y],w=f[z];
    const r=table[p+i]*(1-u)+table[p+j]*u,t=table[p+off+i]*(1-u)+table[p+off+j]*u;
    const l=table[q+i]*(1-u)+table[q+j]*u,o=table[q+off+i]*(1-u)+table[q+off+j]*u;
    values[h++]+=((r*(1-v)+t*v)*(1-w)+(l*(1-v)+o*v)*w)*weight;
   }
  }
 }
 const tex=new T.Data3DTexture(Uint8Array.from(values,x=>Math.round(255*x)),n,n,n);
 tex.format=T.RedFormat;tex.type=T.UnsignedByteType;
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;
 tex.generateMipmaps=true;tex.unpackAlignment=1;tex.needsUpdate=true;return tex;
}

// Sky rays and stellar visibility share the space, drift and extinction law.
// Work in angular coordinates. Camera translation must not move the clouds.
export const field=`
 uniform highp sampler3D humidity;
 uniform float cloudCover,cloudDrift;
 float airNoise(vec3 q,float mip){return textureLod(humidity,q,mip).r;}
 float massAt(vec3 pos,float mip){
   vec3 q=pos*vec3(.21,.43,.21)+vec3(.170,.287,.341);
   float n=airNoise(q,mip);
   float r=airNoise(q.zxy*3.76+vec3(.2,.3,.19),mip+.2);
   return n+.44*(r-.50);
 }
 float cloudDensity(vec3 pos,float h,float mip){
   float core=massAt(pos,mip);
   // Erode the rim, not the dense core. Flatten the floor of a bank and
   // let its rising turrets taper more gradually than its underside.
   float fringe=airNoise(pos.yzx*vec3(5.3,2.67,2.67)+vec3(.58,.91,.22),mip+.35);
   float shape=.088*(1.-smoothstep(0.,.17,h))+.110*h*h*h;
   float water=core+.208*(fringe-.5)-shape-(.591-.243*cloudCover);
   return smoothstep(-.013,.110,water);
 }
 float extinction(float y,float overcast){
   return mix(2.18,1.35,overcast)/max(.096,y+.048);
 }
 vec3 cloudPoint(vec3 p,float h){
    return p*((1.+h*.175)/max(.096,p.y+.048))+vec3(.061,.0,-.028)*cloudDrift;
 }
 float veil(vec3 p,float mip){
   vec2 uv=p.xz/(max(p.y,0.)+.124);
   vec3 q=vec3(uv*vec2(.081,.29),.52)+cloudDrift*vec3(.088,-.011,.008);
   q.y+=.035*(airNoise(q.yzx*2.7,mip)-.5);
   float fine=airNoise(q,mip)+.37*(airNoise(q*5.4,mip+.48)-.5);
   return smoothstep(.474,.72,fine)*smoothstep(.009,.155,p.y)*(.15+.38*cloudCover);
 }`;

// The existing stars are Three.js points, drawn after the dome. Attenuate
// the 370 vertices once rather than resampling a cloud column per fragment.
function occludeStars(material,u){
 material.onBeforeCompile=shader=>{
  for(const key of ['humidity','cloudCover','cloudDrift'])shader.uniforms[key]=u[key];
  shader.vertexShader=field+'\nvarying float starTransmission;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 p=normalize(position);
    float depth=0.;
    for(int i=0;i<min(6,textureSize(humidity,0).x);i++){
      float h=(float(i)+.5)/6.;
      depth+=cloudDensity(cloudPoint(p,h),h,.15);
    }
    float visibleSky=exp(-depth*extinction(p.y,smoothstep(.52,.96,cloudCover))/6.);
    float magnitude=fract(dot(p,vec3(57.1,185.29,12.89)));
    starTransmission=visibleSky*(1.-veil(p,.15))*(.54+1.18*magnitude*magnitude)*smoothstep(.04,.23,p.y);`);
  shader.fragmentShader='varying float starTransmission;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.a*=starTransmission*(1.-smoothstep(.32,.56,length(gl_PointCoord-.5)));`);
 };
 material.needsUpdate=true;
}

const head=field+`
 uniform float coastalWeight,coastalDay;
 uniform vec3 top,horizon,sunDir;
 uniform float twilight,sunOn;
 varying vec3 direction;
 void main(){
   vec3 p=normalize(direction);
   float y=max(.0,p.y);
   float facing=clamp(dot(p,sunDir),0.,1.);
   float radial=length(p-sunDir);
   float overcast=smoothstep(.52,.96,cloudCover);
   float gold=coastalWeight;
   float day=coastalDay;
   float direct=sunOn*(1.-.95*overcast);
   vec3 dusk=mix(vec3(.985,.68,.43),vec3(1.,.86,.68),day);
   float falloff=exp(-y*(5.15+1.8*gold));
   vec3 c=mix(top,horizon,falloff);
   c+=vec3(.016,.043,.070)*day*exp(-y*2.);
   float forward=pow(facing,10.);
   // Amber light towards the metropolitan shoreline, darker blue over
   // open water. Fog and terrain still own the immediate horizon.
   float city=smoothstep(-.67,.89,p.x+.24*p.z);
   float nightAir=(1.-day)*(1.-twilight);
   float clearance=smoothstep(.0,.16,y);
   c*=1.-.29*nightAir*clearance;
   c+=vec3(.038,.018,.006)*city*nightAir*exp(-y*6.)*clearance;
   // Keep blue between banks. Local scattering is gated to the solar
   // direction instead of brightening every part of the horizon.
   c=mix(c,vec3(.88,.61,.41),gold*.56*exp(-y*9.)*(.24+.76*forward));
   c+=vec3(.38,.135,.024)*twilight*pow(facing,8.)*exp(-y*5.);
   c+=direct*(.23+.18*gold)*exp(-radial*6.)*dusk;
   float disk=1.-smoothstep(.0041,.0059,radial);
   vec3 beam=direct*dusk*(10.2*disk+1.64*exp(-radial*49.)+.27*exp(-radial*13.));
   // A thin, wind-stretched upper deck. Measure all distances on the sky
   // dome, so the layer stays in place when the player rolls or turns.
   vec2 uv=p.xz/(y+.124);
   float horizonMask=smoothstep(.009,.155,y);
   float mip=clamp(log2(max(.001,length(fwidth(uv))*12.)),0.,2.);
   float high=veil(p,mip);
   vec3 cirrus=mix(vec3(.041,.053,.096),vec3(.72,.83,.98),day);
   cirrus=mix(cirrus,vec3(1.16,.65,.38),max(gold,twilight)*(.15+.78*forward)*(1.-overcast));
   c=mix(c,cirrus,high);
   beam*=1.-high*.77;
   float through=1.;
   vec3 total=vec3(0.);
   if(y>.008){
    float vertical=max(.096,y+.048);
    float air=1.-exp(-.087/vertical);
    float opticalStep=extinction(y,overcast)/float(SKY_STEPS);
    vec3 sunTint=mix(vec3(1.04,1.,.95),vec3(1.25,.736,.397),max(gold,twilight));
    vec3 cityLight=vec3(.015,.024,.052)+vec3(.049,.028,.014)*(.18+.82*city);
    vec3 baseColour=mix(cityLight,vec3(.224,.307,.456),day);
    baseColour*=1.-.11*day*overcast;
    float glow=twilight*(1.-overcast)*(.07+.93*forward);
    float rimGain=direct*(.15+.85*forward)*(.32+.54*gold+.34*exp(-radial*6.));
    for(int k=0;k<min(SKY_STEPS,textureSize(humidity,0).x);++k){
     float h=(float(k)+.5)/float(SKY_STEPS);
     vec3 at=cloudPoint(p,h);
     float density=cloudDensity(at,h,mip);
     if(density<.002)continue;
     vec3 lit=baseColour*(.79+.40*h+.16*density);
     if(direct+glow>.001){
       // March only to the top of the cloud. Distant blockers are
       // low-passed, while the first tap keeps the scalloped contours.
       float path=min(.42,.175*(1.-h)/max(.075,sunDir.y));
       float blocker=massAt(at+sunDir*(path*.21),mip+.34);
       #if SKY_STEPS > 6
         blocker=.67*blocker+.33*massAt(at+sunDir*(path*.66),mip+1.);
       #endif
       float shade=exp(-max(0.,blocker-(.581-.243*cloudCover))*path*33.-.36*density);
       float silver=(1.-density)*shade*rimGain;
       lit+=sunTint*(direct*shade*(.57+.53*h+.19*forward)+silver);
       lit+=vec3(.35,.102,.029)*glow*(.21+.79*shade);
     }
     float absorb=1.-exp(-density*opticalStep);
     total+=through*absorb*mix(lit,c,air*.57);
     through*=1.-absorb;
     if(through<.014)break;
    }
   }
   c=mix(c,total+c*through,horizonMask);
   c+=beam*mix(1.,through,horizonMask);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`;

export function coastalDome(sky,u,cinematic,stars){
 u.humidity={value:weatherField()};u.coastalWeight={value:0};u.coastalDay={value:0};
 sky.material.fragmentShader='#define SKY_STEPS '+(cinematic?12:6)+'\n'+head;
 if(stars)occludeStars(stars,u);
 // Opaque buildings and trees write depth first. Hidden sky pixels can
 // then skip the cloud integration even when a canopy fills the frame.
 sky.renderOrder=500;
 sky.material.needsUpdate=true;
}

export function tuneSun(sun,ambient,fog,u,elevation,cover,map){
 const {low,clear,day}=coastalResponse(elevation,cover);
 u.coastalWeight.value=low;u.coastalDay.value=day;
 if(map)return;
 // The existing weather system has just recomputed its own values.
 // Blend from those values only on time/weather changes, never each frame.
 u.top.value.lerp(new T.Color(.042,.224,.59),low);
 u.horizon.value.lerp(new T.Color(.82,.705,.585),low);
 u.twilight.value=Math.max(u.twilight.value,.45*low);
 sun.color.lerp(new T.Color('#ffdcad'),low);
 sun.intensity=T.MathUtils.lerp(sun.intensity,6.06,low);
 ambient.color.lerp(new T.Color('#c1cee6'),low);
 ambient.groundColor.lerp(new T.Color('#e2af8d'),low);
 ambient.intensity=T.MathUtils.lerp(ambient.intensity,1.08,low);
 sun.shadow.radius=T.MathUtils.lerp(sun.shadow.radius,1.55,low);
 fog.color.lerp(new T.Color(.825,.735,.646),low);
 fog.density=T.MathUtils.lerp(fog.density,.00246,low*clear);
}
