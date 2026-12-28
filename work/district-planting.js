const clearEntries=[
  [-613,-601,-251,-240],[-557,-537,-260,-240],[-526,-509,-234,-225],[-435,-400,-331,-311],
  [-573,-554,-446,-412],[-587,-577,-420,-408],[-616,-609,-397,-383],[-517,-498,-394,-359],[-541,-535,-398,-386],
  [-519.38,-505.05,-249.96,-244.68],[-505.36,-500.38,-259.38,-244.36],[-657.9,-636.15,128.25,142.45],[-626.91,-615.22,-166,-118.06]
];
import {reservedStreet} from './boulevard-plan.js';
import {gardenSite} from './rose-levels.js';
import {inLaneCourt} from './commons-marine.js';
import {inHomePath} from './survey-homes.js';
import * as T from 'three';
import {canWalk,ground} from './simulation.js';
import {siteClass} from './site-surfaces.js';
import {shrub,shrubMaterial} from './library-planting.js';
import {lightingBudget} from './lighting-budget.js';
import library from './library-site.json';
import junction from './junction.json';
const [ox,oz]=library.origin,[c,s]=library.axis;
function reserved(x,z){
  if(reservedStreet(x,z)||gardenSite(x,z)||inLaneCourt(x,z)||inHomePath(x,z))return true;
  const U=x*.882948-z*.469472,V=x*.469472+z*.882948;
  // Only keep generic planting outside the newly paved entry paths.
  if(U>=-243&&U<=-215&&V>=279&&V<309.5){
    if(U> -236.02||Math.abs(V-282.86)<2.67||Math.abs(V-294.22)<2.913||Math.abs(V-304.79)<2.02)return true;
  }
  if(U> -267&&U< -253&&V>341.97&&V<347.04||U> -265&&U< -253&&V>591.85&&V<604.07)return true;
  if((U+448.8)**2+(V+265.38)**2<10.83**2)return true;
  if(U> -658&&U< -400&&V> -446&&V<143&&clearEntries.some(([l,r,a,b])=>U>l&&U<r&&V>a&&V<b))return true;
  if(U> -788&&U< -771&&V> -306&&V< -296)return true;
  if(U> -484&&U< -471&&V> -16&&V<68||U> -431&&U< -402&&V>264&&V<338||
      U> -427&&U< -416&&V>425&&V<447||U> -426&&U< -409&&V>516&&V<531)return true;
  const u=(x-ox)*c-(z-oz)*s,v=(x-ox)*s+(z-oz)*c;
  // Dedicated planting, pool decks, transit platforms and the parkade corner.
  if(u>-52&&u<137&&v> -346&&v< -186||u>25&&u<170&&v> -510&&v<= -346)return true;
  if(x>-80&&x<120&&z> -120&&z<80)return true;
  return Math.max(Math.abs(x-junction.center[0]),Math.abs(z-junction.center[1]))<junction.radius;
}
function hash(x,z,seed){
  let n=Math.imul(x,1597334677)^Math.imul(z,3812015801)^seed;
  n=Math.imul(n^(n>>>16),0x7feb352d);
  return ((n^(n>>>15))>>>0)/4294967296;
}
// Repeatable clusters stay in the same planting bed after changing tiles.
// Keep open a full plant radius at the edge of paths, water and buildings.
export function districtPlanting(scene,plants){
  const limit=2200,mesh=new T.InstancedMesh(shrub(),shrubMaterial(),limit);
  mesh.name='UBC surveyed planting beds';mesh.frustumCulled=false;
  mesh.receiveShadow=true;mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
  const mat=new T.Object3D(),shade=new T.Color();
  // There may be no beds at spawn. Reserve the per-plant colour attribute
  // before warm-up so the first occupied block doesn't require a new shader.
  mesh.setColorAt(0,shade);
  mesh.instanceColor.setUsage(T.DynamicDrawUsage);
  plants?.add([mesh],[mesh.instanceColor]);
  let lastX=Infinity,lastZ=Infinity,economy;
  return (eye,map)=>{
    mesh.visible=!map;
    if(map||economy===lightingBudget.economy&&Math.hypot(eye.x-lastX,eye.z-lastZ)<5.5)return;
    lastX=eye.x;lastZ=eye.z;economy=lightingBudget.economy;
    const radius=economy?29:46,ox=Math.floor(eye.x),oz=Math.floor(eye.z);
    let n=0;
    for(let u=-radius;u<=radius;u++)for(let v=-radius;v<=radius;v++){
      const d2=u*u+v*v;if(d2>radius*radius||n===limit)continue;
      const i=u+ox,j=v+oz,x=i+hash(i,j,7443),z=j+hash(i,j,37645);
      if(siteClass(x,z)!==3||reserved(x,z))continue;
      const drift=.5*Math.sin(x*.92+z*.21)+.5*Math.cos(z*.83-x*.18);
      const garden=(x+95)**2+(z-991)**2<66**2||(x+577)**2+(z-356)**2<77**2;
      if(hash(i,j,76100)>(garden?.46+.57*drift:.53+.40*drift))continue;
      const w=.75+hash(i,j,25195)*.45,r=.53*w;
      if(siteClass(x+r,z)!==3||siteClass(x-r,z)!==3||siteClass(x,z-r)!==3||siteClass(x,z+r)!==3)continue;
      if(!canWalk([x,z]))continue;
      const height=w*(.64+.20*drift+hash(i,j,63790)*.51);
      const f=1.-T.MathUtils.smoothstep(d2,(radius-11)**2,radius**2),a=hash(i,j,861755)*Math.PI*2;
      mat.position.set(x,ground(x,z)-.027,z);
      // Vary the habit, not just the hue. Taller shoots narrow at the
      // sides, and low groundcover spreads along the edge of the bed.
      const erect=hash(i,j,799),reach=w*f*(garden?.81+.68*hash(i,j,781):1);
      mat.scale.set(reach*(1.-.16*erect),height*f*(garden?.59+.93*erect:.64+.58*erect),
        reach*(.77+.23*hash(i,j,782)));
      mat.rotation.set(.14*(hash(i,j,789)-.5),a,.19*(hash(i,j,731)-.5),'YXZ');mat.updateMatrix();
      mesh.setMatrixAt(n,mat.matrix);
      const hue=hash(i,j,39467);
      if(garden)mesh.setColorAt(n++,shade.setRGB(.71+.71*hue,1.06+.62*hue,.72+.52*hue));
      else mesh.setColorAt(n++,shade.setRGB(.72+.60*hue,.85+.43*hue,.98-.17*hue));
    }
    mesh.castShadow=!economy;mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  };
}
