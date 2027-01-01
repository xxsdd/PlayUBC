import {plantingSite} from './street-planting.js'
import * as T from 'three';
import {lightingBudget} from './lighting-budget.js';
import {westGrove} from './west-trees.js';

// The contact atlas is already sampled by the ground material. Keep wall
// occlusion in R, add fixture irradiance in G and soft tree-foot contact in
// B. One-time splats in campus coordinates, independent of view and weather.
// Do not change the old lamp decal until a complete atlas is available.
export const groundLights={strength:{value:0},packed:{value:0}};
let registry;
// Road heads point across the verge. Throw is longer along the street than
// across it. Convert these two world-space axes to pixels separately, as the
// contact atlas need not have square world texels. Soffits stay radial.
export function lampFootprint(f){
  const h=Math.max(2.2,f.height),r=!!f.road,tall=r&&h>5;
  const reach=r?(f.aim??.75):0;
  const u=r?f.dx:1,v=r?f.dz:0;
  return {x:f.x+reach*u,z:f.z+reach*v,u,v,
    across:h*(tall?2.18:r?1.96:1.76),along:h*(tall?2.96:r?2.70:1.76),
    flux:Math.min(.98,f.energy/(h*h)*(r?.33:.095))};
}
export function fillGroundLights(texture,terrain,trees){
  if(!registry||!texture.image?.width)return;
  const {width:w,height:h}=texture.image;
  const field=document.createElement('canvas');
  field.width=w;field.height=h;
  const ctx=field.getContext('2d');
  ctx.drawImage(texture.image,0,0);
  ctx.globalCompositeOperation='multiply';
  ctx.fillStyle='#ff0000';ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  const dx=w/((terrain.nx-1)*terrain.step),dz=h/((terrain.nz-1)*terrain.step);
  function profile(rgb,stops){
    const tile=document.createElement('canvas');tile.width=tile.height=64;
    const brush=tile.getContext('2d');
    const g=brush.createRadialGradient(32,32,0,32,32,32);
    for(const [d,a] of stops)g.addColorStop(d,'rgba('+rgb+','+a+')');
    brush.fillStyle=g;brush.fillRect(0,0,64,64);return tile;
  }
  // Two radii keep the centre compact while the skirt dies off smoothly
  // along the pavement. Half-power radius is close to emitter height.
  const pool=profile('0,255,0',[[0,1],[.12,.94],[.24,.73],[.41,.43],[.6,.18],[.83,.042],[1,0]]);
  const root=profile('0,0,255',[[0,1],[.17,.93],[.35,.61],[.66,.16],[1,0]]);
  function shade(x,z,r=1.87){
    ctx.drawImage(root,(x-r-terrain.x)*dx,(z-r-terrain.z)*dz,2*r*dx,2*r*dz);
  }
  for(const [x,z] of trees)shade(...(plantingSite(x,z)??[x,z]));
  for(const [x,,z] of westGrove.roots.values())shade(x,z);
  for(const [x,,z,r] of westGrove.hedges.values())shade(x,z,r*1.68);
  for(const f of registry.fixtures){
    const {x,z,u,v,across,along,flux}=lampFootprint(f);
    ctx.globalAlpha=flux;
    ctx.setTransform(u*dx,v*dz,-v*dx,u*dz,(x-terrain.x)*dx,(z-terrain.z)*dz);
    ctx.drawImage(pool,-across,-along,2*across,2*along);
  }
  ctx.setTransform(1,0,0,1,0,0);
  texture.image=field;texture.needsUpdate=true;
  groundLights.packed.value=1;
  // Keep a trace on raised surfaces outside the terrain material. The old
  // coarse decal can cut into slopes and should never dominate the new pass.
  if(registry.distant)registry.distant.color.setRGB(.096,.076,.056);
}

// Static lights are indexed once. Only nearby fixtures can affect the rider.
export function fixtureIndex(fixtures){
  const size=32,cells=new Map(),cell=(x,z)=>x+','+z;
  for(const f of fixtures){
    const k=cell(Math.floor(f.x/size),Math.floor(f.z/size));
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(f);
  }
  return (x,z)=>{
    const nearby=[],cx=Math.floor(x/size),cz=Math.floor(z/size);
    for(let i=cx-2;i<=cx+2;i++)for(let j=cz-2;j<=cz+2;j++){
      for(const f of cells.get(cell(i,j))??[]){
        const d=(x-f.x)**2+(z-f.z)**2;if(d<48**2)nearby.push([d,f]);
      }
    }
    nearby.sort((a,b)=>a[0]-b[0]);return nearby.map(row=>row[1]);
  };
}

const shadowScenes=new WeakMap();
export function registerStreetLight(scene,light){
  let state=shadowScenes.get(scene);
  if(!state){state={lights:[],current:null,time:-Infinity,head:new T.Vector3()};shadowScenes.set(scene,state);}
  light.shadow.mapSize.set(512,512);light.shadow.camera.near=.45;
  light.shadow.normalBias=.025;light.shadow.bias=-.00045;light.shadow.autoUpdate=false;
  state.lights.push(light);
}
// The Thunderbird intersection, bus exchange and ordinary campus roads share
// this budget. Only one light renders a shadow map, including where areas overlap.
export function updateStreetShadow(scene,eye,enabled,time){
  const state=shadowScenes.get(scene);if(!state)return;
  let chosen=null,best=20;
  if(enabled)for(const light of state.lights){
    if(!light.visible||light.intensity<=.1)continue;
    const d=Math.hypot(light.position.x-eye.x,light.position.z-eye.z)-(light===state.current?1:0);
    if(d<best){best=d;chosen=light;}
  }
  // Changing NUM_SPOT_LIGHT_SHADOWS at a lamp boundary recompiles all lit
  // materials. Keep one slot bound all day, even during a cross-fade.
  // A dark slot reuses its frozen texture and performs no extra shadow pass.
  if(!chosen&&state.standby?.visible)chosen=state.standby;
  if(state.current!==chosen){
    if(state.current)state.current.castShadow=false;
    state.current=chosen;state.time=-Infinity;
  }
  if(!chosen)return;
  chosen.castShadow=true;
  if(!enabled||chosen.intensity===0){
    chosen.shadow.needsUpdate=false;
    state.time=-Infinity;
    return;
  }
  if(time-state.time>=1/(lightingBudget.economy?15:30)-.0001||state.head.distanceToSquared(chosen.position)>.25){
    chosen.shadow.needsUpdate=true;state.time=time;state.head.copy(chosen.position);
  }
}

export function localStreetLighting(scene,fixtures){
  registry={fixtures,distant:scene.children.find(m=>m.userData.lightPool)?.material};
  const neighbours=fixtureIndex(fixtures);
  const ultra=new URLSearchParams(globalThis.location?.search||'').get('quality')==='ultra';
  const slots=Array.from({length:ultra?8:4},()=>{
    const light=new T.PointLight(0xffdfb3,0,18,2);light.userData.localWalkway=true;scene.add(light);
    return {light,fixture:null,gain:0};
  });
  // One downward shadow map is sufficient at bicycle speed. Other fixtures
  // provide overlapping fill while the rider moves between two pools.
  // Spread the shared shadow cone across the path, including the verge trees.
  // Keep a centre-weighted falloff so the next lamp can blend in smoothly.
  const key=new T.SpotLight(0xffdea9,0,23,1.205,.74,2);
  // Split a fixed on-axis budget between the shadow-casting spot and its
  // associated fill. Changing shadow owner should not pulse the old pool.
  const roadFlux=ultra?1.37:1.21,shadowFlux=roadFlux*.80;
  registerStreetLight(scene,key);
  if(ultra)key.shadow.mapSize.set(1024,1024);
  shadowScenes.get(scene).standby=key;
  scene.add(key,key.target);
  let cachedX=Infinity,cachedZ=Infinity,near=[],primary=null,nextPrimary=null,keyGain=0,lastTime=null;
  return (map,night,eye,time)=>{
    const dt=lastTime===null?.05:T.MathUtils.clamp(time-lastTime,0,.15);lastTime=time;
    const active=!map&&night>.012;
    groundLights.strength.value=active?night:0;
    if(!active){
      key.visible=!map;key.intensity=0;keyGain=0;primary=null;cachedX=Infinity;
      for(const slot of slots){slot.light.visible=!map;slot.light.intensity=slot.light.userData.lampFlux28=0;slot.fixture=null;slot.gain=0;}
      return;
    }
    if(Math.hypot(eye.x-cachedX,eye.z-cachedZ)>.55){
      near=neighbours(eye.x,eye.z);cachedX=eye.x;cachedZ=eye.z;
      const closest=near.find(f=>f.road);
      const dist=f=>Math.hypot(f.x-eye.x,f.z-eye.z);
      nextPrimary=closest&&dist(closest)<19?closest:null;
      if(nextPrimary&&primary&&dist(primary)<19&&dist(primary)<dist(nextPrimary)+2)nextPrimary=primary;
    }
    if(primary!==nextPrimary){
      keyGain=Math.max(0,keyGain-5*dt);
      if(keyGain===0)primary=nextPrimary;
    }else keyGain=Math.min(1,keyGain+5*dt);
    const shadowGain=shadowFlux*keyGain*keyGain*(3-2*keyGain);
    key.visible=true;key.intensity=0;
    if(primary){
      const f=primary,aim=f.aim??.75;
      key.position.set(f.x,f.y,f.z);
      key.color.setHex(f.height>5?0xffe0ba:0xffd19b);
      key.distance=f.height>5?24:19;
      key.target.position.set(f.x+f.dx*aim,f.y-f.height,f.z+f.dz*aim);
      key.intensity=night*f.energy*shadowGain;
    }
    const wanted=near.slice(0,slots.length);
    for(const slot of slots){
      if(slot.fixture&&!wanted.includes(slot.fixture)){
        slot.gain=Math.max(0,slot.gain-dt*5);
        if(!slot.gain)slot.fixture=null;
      }
      if(!slot.fixture)slot.fixture=wanted.find(f=>!slots.some(s=>s.fixture===f))??null;
      const f=slot.fixture;slot.light.visible=true;
      if(!f){slot.light.intensity=slot.light.userData.lampFlux28=0;continue;}
      if(wanted.includes(f))slot.gain=Math.min(1,slot.gain+dt*5);
      slot.light.position.set(f.x,f.y,f.z);
      slot.light.color.setHex(f.road?(f.height>5?0xffe0ba:0xffd19b):0xffdaaa);
      slot.light.distance=f.road?(f.height>5?24:19):16;
      const flux=f.road?roadFlux:(ultra?1.11:1);
      const source=night*f.energy*slot.gain;
      // Haze responds to the whole lamp, independent of shadow allocation.
      slot.light.userData.lampFlux28=source*flux;
      slot.light.intensity=source*(flux-(f===primary?shadowGain:0));
    }
  };
}

