import {weather as wx} from './campus-weather.js';
import ui from './en-CA.cjs';
import {outerSun,installLightLoops} from './solar-depth.js';
import {coastalDome} from './coastal-sky.js';
import * as T from 'three';
import {inlet} from './inlet.js';
import {lightingBudget} from './lighting-budget.js';
import {positionAt,localISO} from './campus-sun.js';
import {canvasTexture,rng,box} from './landscape.js';
import {updateGrove,groveUniforms} from './parkade-grove.js';
import {campusLamps} from './campus-lamps.js';
import {bindGlassSky} from './glass-reflections.js';
export {positionAt,isDaytime} from './campus-sun.js';
export const vancouverTime=date=>localISO(date).slice(11,16);
const smooth=T.MathUtils.smoothstep;
export const nightUniform={value:0};
export function windowLight(mat){
  mat.onBeforeCompile=shader=>{
    shader.uniforms.nightGlow=nightUniform;
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float nightGlow;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nvec2 uvw=fract(vMapUv);float hsh=fract(sin(dot(floor(vMapUv),vec2(127.1,311.7)))*43758.5453);float windowPane=step(.15,uvw.x)*step(uvw.x,.89)*step(.32,uvw.y)*step(uvw.y,.81);totalEmissiveRadiance+=vec3(.84,.53,.24)*step(.67,hsh)*windowPane*nightGlow*.52;');
  };
}
export function sunlight(scene,sun,ambient,sky,renderer,models,streetFog){
  const uniforms={top:{value:new T.Color()},horizon:{value:new T.Color()},warm:{value:new T.Color()},sunDir:{value:new T.Vector3()},twilight:{value:0},sunOn:{value:1}};
  uniforms.canopySeason=groveUniforms.groveSeason;uniforms.cloudCover={value:.14};uniforms.cloudDrift={value:0};
  const updateInlet=inlet(scene,uniforms);
  sky.material.dispose();
  sky.material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms,vertexShader:'varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:''});
  const seed=rng(1121),pts=[];for(let i=0;i<370;i++){const y=.055+seed()*.945,a=seed()*Math.PI*2,r=Math.sqrt(1-y*y);pts.push(r*Math.sin(a)*4200,y*4200,Math.cos(a)*r*4200);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));const starmat=new T.PointsMaterial({color:0xf2f1df,size:1.65,sizeAttenuation:false,transparent:true,depthWrite:false,fog:false});
  const stars=new T.Points(g,starmat);stars.renderOrder=-2;scene.add(stars);
  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;const ctx=glowCanvas.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32);
  grad.addColorStop(0,'rgba(255,230,171,.85)');grad.addColorStop(.35,'rgba(255,211,142,.45)');grad.addColorStop(1,'rgba(255,197,107,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);
  const glowMat=new T.MeshBasicMaterial({map:canvasTexture(glowCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,blending:T.AdditiveBlending,side:T.DoubleSide});
  const glassLight=new T.MeshBasicMaterial({color:0xffdf9b}),updateLamps=campusLamps(scene,glowMat);
  const headlights=models.map(m=>{const cone=new T.Mesh(new T.PlaneGeometry(3.7,13),glowMat);cone.rotation.x=-Math.PI/2;cone.position.set(0,.25,11.2);m.root.add(cone);
    const emitter=new T.Group();for(const x of [-.98,.98])box(emitter,[.35,.10,.025],[x,1.17,5.75],glassLight);m.root.add(emitter);return {cone,emitter};});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  scene.traverse(obj=>{if(obj.isMesh&&obj.material.userData?.windows)windowLight(obj.material);
    if(obj.isMesh&&obj!==sky&&obj.geometry.type==='PlaneGeometry'&&obj.geometry.parameters?.width>2000)obj.receiveShadow=true;
    // Never treat transparent decals, lamp pools or the terrain itself as
    // buildings. Explicit alpha-tested leaf casters keep their own depth pass.
    if(obj.isMesh&&!obj.isInstancedMesh&&!obj.material.transparent&&!obj.material.userData?.groundReceiver&&
       !obj.userData.lightPool&&!obj.userData.noAutoCast&&obj.geometry.attributes.position?.count>4000)obj.castShadow=true;
  });
  models.forEach(m=>m.root.traverse(o=>{if(o.isMesh)o.castShadow=true;}));
  const cinematic=new URLSearchParams(globalThis.location?.search||'').get('quality')==='ultra';
  coastalDome(sky,uniforms,cinematic,starmat);
  bindGlassSky(uniforms);
  installLightLoops(T.ShaderChunk);
  const extend=outerSun(scene,renderer,globalThis.__ubcMobile?'eco':cinematic?'ultra':'high');
  const shadowResolution=()=>Math.min(renderer.capabilities.maxTextureSize,globalThis.__ubcMobile?1024:
    lightingBudget.quality==='ultra'?4096:lightingBudget.quality==='high'?3072:2048);
  let shadowSize=shadowResolution();
  sun.shadow.mapSize.set(shadowSize,shadowSize);
  Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:18,far:390});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.000076;sun.shadow.normalBias=.024;sun.shadow.autoUpdate=false;scene.add(sun.target);
  let driftTime=0,last=-Infinity,lastMap=null,solar=null,readout='';
  const right=new T.Vector3(),up=new T.Vector3(),ray=new T.Vector3(),anchor=new T.Vector3();
  let shadowTime=-Infinity,shadowX=Infinity,shadowZ=Infinity;
  return function update(date,map,cam,elapsedSeconds=0){
    const nextSize=shadowResolution();
    if(nextSize!==shadowSize){
      shadowSize=nextSize;
      sun.shadow.mapSize.set(shadowSize,shadowSize);
      sun.shadow.map?.dispose();
      sun.shadow.map=null;
      last=shadowTime=-Infinity;
    }
    const tick=Math.floor(date.getTime()/125);
    uniforms.cloudDrift.value+=Math.max(0,Math.min(1,elapsedSeconds-driftTime))*(.009+.004*Math.hypot(wx.wx,wx.wz));
    driftTime=elapsedSeconds;
    if(tick!==last||map!==lastMap){
      last=tick;lastMap=map;
      const clock=vancouverTime(date);
      solar=positionAt(date);
      const e=solar.elevation,day=e>=-.833;
      const night=1-smooth(e,-5,1.2),cover=map?0:wx.cover;
      const astro=smooth(e,-18,-12),sea=smooth(e,-12,-6),civil=smooth(e,-6,0),blue=smooth(e,0,12);
      const warm=smooth(e,-10,-1)*(1-smooth(e,0,11));
      readout=clock+' '+(day?ui.phases.day:ui.phases.night);
      uniforms.cloudCover.value=cover;
      updateGrove(solar,date,cover,map);
      const mix=(field,a,b,c,d,f)=>field.value.set(a).lerp(new T.Color(b),astro)
        .lerp(new T.Color(c),sea).lerp(new T.Color(d),civil).lerp(new T.Color(f),blue);
      mix(uniforms.top,'#101e38','#162844','#254671','#396795','#316fae');
      mix(uniforms.horizon,'#484f65','#535f7e','#95849c','#edbc98','#bbd3e9');
      uniforms.warm.value.set('#f0b184');
      uniforms.sunDir.value.set(solar.x,solar.y,solar.z);
      uniforms.twilight.value=warm;
      uniforms.coastalWeight.value=smooth(e,-2,2)*(1-smooth(e,3,20));
      uniforms.coastalDay.value=.04*astro+.14*sea+.36*civil+.46*blue;
      uniforms.sunOn.value=smooth(e,-.833,.65);
      starmat.opacity=.46*(1-smooth(e,-18,-4));stars.visible=!map&&e< -4;sky.visible=!map;
      glowMat.opacity=night*.64;
      nightUniform.value=map?0:night;
      for(const h of headlights){h.cone.visible=!map&&night>.01;h.emitter.visible=night>.3;}
      ambient.color.set('#afcfff').lerp(new T.Color('#bfdcff'),blue);
      ambient.groundColor.set('#8f90ac').lerp(new T.Color('#c5a987'),civil);
      ambient.intensity=map?2.05:.548+.028*astro+.082*sea+.236*civil+.066*blue;
      sun.color.set('#ff9b55').lerp(new T.Color('#ffedce'),smooth(e,0,17));
      sun.intensity=map?1.3:smooth(e,0,3)*(.72+2.93*smooth(e,0,24));
      // Changing the number of shadow slots recompiles the entire campus.
      // A zero-energy sun retains its slot but never renders depth at night.
      sun.castShadow=!map;
      sun.shadow.radius=shadowSize>=4096?2.04:shadowSize>=3072?1.58:1.22;
      streetFog.color.copy(uniforms.horizon.value);
      streetFog.density=Math.hypot(.00088+.00011*night,wx.mist);
      if(!map){
        const haze=Math.max(smooth(cover,.25,1)*.84,smooth(wx.mist,.001,.009));
        const grey=new T.Color('#303748').lerp(new T.Color('#acb7c1'),uniforms.coastalDay.value);
        uniforms.horizon.value.lerp(grey,haze);
        uniforms.top.value.lerp(grey,haze);
        streetFog.color.copy(uniforms.horizon.value);
        starmat.opacity*=1-cover;
        ambient.intensity*=1-.24*haze;
        sun.intensity*=1-.96*cover*cover;
        sun.shadow.radius+=cover*1.75;
      }
    }
    updateInlet(map,elapsedSeconds);
    updateLamps(map,nightUniform.value,cam,elapsedSeconds);
    const sunActive=sun.castShadow&&sun.intensity>0;
    const {economy,pressure}=lightingBudget,hz=economy||pressure===2?15:pressure?20:30;
    if(sunActive&&(elapsedSeconds-shadowTime>=1/hz-.0001||(cam.x-shadowX)**2+(cam.z-shadowZ)**2>4)){
      // Quantise in the light's basis: small camera movements leave leaf edges on the same texels.
      ray.set(solar.x,solar.y,solar.z);right.set(ray.z,0,-ray.x).normalize();up.crossVectors(ray,right);
      const texel=92/shadowSize;
      anchor.copy(cam);
      for(let i=0;i<2;i++){
        const axis=i?up:right;
        const n=cam.dot(axis);anchor.addScaledVector(axis,Math.round(n/texel)*texel-n);
      }
      sun.target.position.copy(anchor);sun.position.copy(anchor).addScaledVector(ray,245);
      sun.shadow.needsUpdate=true;shadowTime=elapsedSeconds;shadowX=cam.x;shadowZ=cam.z;
    }else if(!sunActive){
      sun.shadow.needsUpdate=false;
      sun.target.position.copy(cam);sun.position.set(cam.x+solar.x*245,cam.y+(map?.8:solar.y)*245,cam.z+solar.z*245);
      shadowTime=-Infinity;
    }
    const farShadows=lightingBudget.quality!=='eco'&&lightingBudget.quality!=='balanced';
    extend?.(farShadows&&sun.castShadow,cam,ray,right,up,elapsedSeconds,economy||pressure>0,sunActive,sun.shadow.needsUpdate);
    sky.position.copy(cam);stars.position.set(cam.x,0,cam.z);
    return readout;
  };
}
