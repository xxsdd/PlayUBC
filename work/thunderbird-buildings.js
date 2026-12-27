import * as T from 'three';
import {foundation} from './building-foundations.js';
import {world} from './simulation.js';
import {junctionNight} from './junction-art.js';
import junction from './junction.json';

const [cx,cz]=junction.center,axis=Math.atan2(.486,.874),co=Math.cos(axis),si=Math.sin(axis);
const builders={VBL10113:parkade,VBL10320:guestHouse,VBL10117:fraser,VBL10011:vista,VBL10092:pavilion,VBL10307:arena};
export const photoBuilding=b=>Object.hasOwn(builders,b[6]);
// U runs along Thunderbird Boulevard, V south along Wesbrook. All dimensions
// are in metres. Each instance is attached to the survey footprint's ground.
const local=([x,z])=>[(x-cx)*co-(z-cz)*si,(x-cx)*si+(z-cz)*co];
function material(color,pattern=''){
  const m=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:pattern==='glass'?.32:.88});
  if(!pattern)return m;
  const effects={
    brick:'vec2 b=vec2((sp.x+sp.z)*4.05,sp.y*14.);b.x+=mod(floor(b.y),2.)*.5;vec2 grout=smoothstep(vec2(.02),vec2(.105),fract(b));diffuseColor.rgb*=.82+.18*grout.x*grout.y;',
    siding:'diffuseColor.rgb*=.79+.21*smoothstep(.02,.16,fract(sp.y*5.1));',
    boards:'float s=(sp.x+sp.z)*7.;diffuseColor.rgb*=.67+.25*smoothstep(.015,.12,fract(s))+.10*fract(sin(floor(s)*73.1)*151.3);',
    glass:'float pane=fract(sin(dot(floor(vec2((sp.x+sp.z)*.46,sp.y*.31)),vec2(12.31,53.14)))*461.1);diffuseColor.rgb*=.82+.34*pane;totalEmissiveRadiance+=vec3(.42,.30,.17)*buildingNight*step(.56,pane);'
  };
  m.onBeforeCompile=s=>{
    s.uniforms.buildingNight=junctionNight;
    s.vertexShader='varying vec3 sp;\n'+s.vertexShader.replace('#include <project_vertex>',`vec4 surfacePosition=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      surfacePosition=instanceMatrix*surfacePosition;
    #endif
    sp=(modelMatrix*surfacePosition).xyz;
    #include <project_vertex>`);
    s.fragmentShader='varying vec3 sp;uniform float buildingNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+effects[pattern]);
  };
  m.customProgramCacheKey=()=>pattern;return m;
}
const mat={
  concrete:material('#c5beb0'),shadow:material('#363a39'),sand:material('#b4886d','brick'),
  cladding:material('#c7c6b4','siding'),frame:material('#e0ded3'),metal:material('#778187'),
  glass:material('#708e9a','glass'),darkglass:material('#354d56','glass'),roof:material('#686e70'),
  fascia:material('#514d47'),wood:material('#332f2f','boards'),cedar:material('#ab835e','boards'),
  brick:material('#947b6e','brick'),sage:material('#879982'),blue:material('#315575'),greenRoof:material('#77816d'),
  metalwall:material('#a8afb0','siding')
};
// Deck polygons and instanced trim use different vertex programs. Keep a
// stable material for each variant so neither steals the other's warm-up.
const trim=new WeakMap();
function trimFinish(m){
  if(!trim.has(m)){
    const copy=m.clone();
    copy.onBeforeCompile=m.onBeforeCompile;
    copy.customProgramCacheKey=m.customProgramCacheKey;
    trim.set(m,copy);
  }
  return trim.get(m);
}
function builder(group,ring){
  const parts=new Map(),polys=new Map(),o=new T.Object3D(),unit=new T.BoxGeometry();
  const points=ring.map(local),sign=Math.sign(points.reduce((s,a,i)=>{const b=points[(i+1)%points.length];return s+a[0]*b[1]-b[0]*a[1];},0));
  function box(x,y,z,w,h,d,m,ry=0,rz=0){
    if(w<=0||h<=0||d<=0)return;
    if(!parts.has(m))parts.set(m,[]);o.position.set(x,y,z);o.rotation.set(0,ry,rz,'YXZ');o.scale.set(w,h,d);o.updateMatrix();parts.get(m).push(o.matrix.clone());
  }
  function tri(m,a,b,c){if(!polys.has(m))polys.set(m,[]);polys.get(m).push(...a,...b,...c);}
  function quad(m,a,b,c,d){tri(m,a,b,c);tri(m,a,c,d);}
  function cap(y,m,outline=points){
    const vectors=outline.map(([u,v])=>new T.Vector2(u,v));
    for(const idx of T.ShapeUtils.triangulateShape(vectors,[])){
      const [a,b,c]=idx.map(k=>[outline[k][0],y,outline[k][1]]);tri(m,a,c,b);
    }
  }
  function faces(callback){
    for(const [i,a] of points.entries()){
      const b=points[(i+1)%points.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(len<.12)continue;const fx=dx/len,fz=dz/len,nx=sign*fz,nz=-sign*fx,mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      const put=(u,y,off,w,h,d,m)=>box(mx+fx*u+off*nx,y,mz+fz*u+off*nz,w,h,d,m,-Math.atan2(fz,fx));
      callback({a,b,len,mx,mz,nx,nz,put});
    }
  }
  function band(y0,y1,m){faces(({len,put})=>put(0,(y1+y0)/2,-.07,len+.03,y1-y0,.15,m));}
  function finish(){
    for(const [m,ms] of parts){
      const mesh=new T.InstancedMesh(unit,trimFinish(m),ms.length);
      ms.forEach((v,i)=>mesh.setMatrixAt(i,v));
      // One shared opaque trim program for the parkade, residences and
      // stadium. Prime it even when the decks are just outside the lens.
      if(m===mat.concrete)mesh.userData.primeShader=true;
      mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
    }
    for(const [m,v] of polys){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();const mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);}
  }
  return {box,tri,quad,cap,band,faces,points,finish};
}
function windowBay(put,u,y,w,h,trim=mat.frame){
  put(u,y,.07,w+.20,h+.20,.17,trim);put(u,y,.18,w,h,.09,mat.glass);
  put(u,y,.25,.085,h,.07,trim);put(u,y+h*.22,.25,w,.075,.07,trim);
  put(u,y-h*.51,.27,w+.34,.10,.45,trim);
}
function parkade(k){
  const {box,points}=k;
  // The detached western ramp is a separate part of the same UBC ID.
  if(points.length<5){k.band(-2,4,mat.concrete);k.cap(4,mat.roof);return;}
  const deck=3.12;
  for(let f=0;f<=5;f++){
    const y=.35+f*deck;k.cap(y,mat.roof);
    k.faces(({len,put})=>{
      put(0,y-.05,0,len,.36,.40,mat.concrete);
      if(f<5&&len>9){
        put(0,y+1.66,-5.1,len-3,2.49,.18,mat.shadow);
        put(0,y-.22,-.28,len-.18,.12,.65,mat.roof);
      }
      if(f<5)put(0,y+.57,.03,len,.95,.24,mat.concrete);
      else {put(0,y+.20,0,len,.45,.25,mat.concrete);put(0,y+.73,0,len,.055,.12,mat.metal);}
    });
  }
  for(let x=-159;x<-30;x+=8.2)for(let z=-90;z<-24;z+=8.0)box(x,7.9,z,.67,16.0,.70,mat.concrete);
  k.faces(({len,put})=>{if(len>8)for(let u=-len/2+1;u<len/2;u+=7.6)put(u,8.1,-.6,.7,16.3,.72,mat.concrete);});
  // The stair lantern at the street corner rises above the open concrete decks.
  const x=-31.4,z=-30.0;
  box(x,8.95,z,6.5,18.0,6.7,mat.sand);
  box(x+3.33,8.5,z, .12,16.3,3.30,mat.frame);box(x+3.43,8.55,z,.08,15.75,2.72,mat.darkglass);
  box(x,8.45,z+3.42,3.18,16.25,.13,mat.frame);box(x,8.5,z+3.53,2.6,15.70,.07,mat.darkglass);
  for(let h=1;h<17;h+=2.83){box(x+3.48,h,z,.11,.11,2.74,mat.frame);box(x,h,z+3.60,2.64,.11,.11,mat.frame);}
  box(x+3.49,8.45,z,.13,16,.10,mat.frame);box(x,8.45,z+3.6,.10,16,.12,mat.frame);
  box(x,18.8,z,5.5,1.95,5.7,mat.glass);
  for(const a of [-2.85,0,2.85])for(const b of [-2.65,2.65])box(x+a,19,z+b,.13,2.25,.13,mat.frame);
  box(x,20.18,z,8.2,.32,8.3,mat.frame);
  for(const z of [-48,-73,-90])box(-28.8,8.0,z,1.05,16.35,1.02,mat.sand);
}
function gable(k,u0,u1,v0,v1,eave,rise,ridgeU){
  const {quad,tri}=k;
  const u=(u0+u1)/2,v=(v0+v1)/2,peak=eave+rise;
  if(ridgeU){
    for(const side of [v0,v1])quad(mat.greenRoof,[u0,eave,side],[u1,eave,side],[u1,peak,v],[u0,peak,v]);
    for(const x of [u0,u1])tri(mat.cladding,[x,eave,v0],[x,eave,v1],[x,peak,v]);
  }else{
    for(const side of [u0,u1])quad(mat.greenRoof,[side,eave,v0],[side,eave,v1],[u,peak,v1],[u,peak,v0]);
    for(const z of [v0,v1])tri(mat.cladding,[u0,eave,z],[u1,eave,z],[u,peak,z]);
  }
}
function guestHouse(k){
  k.band(-2,2.35,mat.brick);k.band(2.35,11.45,mat.cladding);k.cap(11.45,mat.greenRoof);
  gable(k,28,58.9,-37.9,-21.5,11.45,4.85,true);
  gable(k,40.1,56.4,-30.8,-18.9,11.45,4.55,false);
  gable(k,27.1,39.8,-35.8,-21.1,11.45,3.85,false);
  k.faces(({len,put})=>{if(len<5)return;const count=Math.max(1,Math.round(len/6.3));
    for(let j=0;j<count;j++)for(const y of [3.45,6.65,9.9])windowBay(put,(j+.5)*len/count-len/2,y,Math.min(3,len/count*.6),1.63);
    put(0,11.4,.21,len+.18,.27,.54,mat.frame);
  });
  k.box(48,2.6,-18.84,13.9,.32,3.1,mat.greenRoof);
  for(const u of [41.8,47.8,54.2])k.box(u,1.27,-17.7,.18,2.54,.18,mat.frame);
}
function fraser(k){
  k.band(-2,14.8,mat.brick);k.cap(15.0,mat.roof);
  k.faces(({len,put})=>{
    put(0,14.98,.44,len+1.03,.33,1.13,mat.fascia);
    if(len<3)return;
    const n=Math.max(1,Math.round(len/3.8)),w=len/n;
    for(let j=0;j<n;j++){
      const at=(j+.5)*w-len/2;
      if(j%3===0)put(at,7.2,.03,w*.87,14.0,.21,mat.concrete);
      for(let f=0;f<4;f++)windowBay(put,at,2.2+3.35*f,Math.min(w*.71,2.38),1.52);
    }
    if(len>8){put(0,11,.16,len,.17,.37,mat.frame);put(0,3.55,.18,len,.20,.4,mat.concrete);}
  });
  k.box(32.7,3.0,36.5,11.8,.37,6.3,mat.metal);k.box(34.5,9,36.5,8.4,2.35,6.3,mat.glass);
}
function vista(k){
  k.band(-2,41.4,mat.concrete);k.cap(41.4,mat.roof);
  k.faces(({len,put,nx,nz})=>{if(len<4)return;
    const balconies=nz<-.72||nx>.8,n=Math.max(1,Math.round(len/3.35));
    for(let j=0;j<n;j++){
      const u=(j+.5)*len/n-len/2;
      put(u,20.9,.06,len/n*.85,40.4,.17,j%3===1?mat.brick:mat.sage);
      for(let f=0;f<14;f++){
        const y=1.6+2.85*f;put(u,y,.19,len/n*.76,1.8,.13,mat.glass);
        put(u,y,.29,.07,1.8,.10,mat.metal);
      }
    }
    if(balconies)for(let f=1;f<=14;f++){const y=.36+f*2.85;put(0,y,.70,len+.7,.23,1.60,mat.concrete);put(0,y+.66,1.4,len,.8,.10,mat.glass);}
    put(0,41.58,.65,len+1.3,.42,1.85,mat.frame);
  });k.box(83,42.85,36,12,2.5,14,mat.concrete);
}
function pavilion(k){
  k.band(-1.6,4.05,mat.glass);k.band(4.05,8.95,mat.wood);k.cap(9.0,mat.roof);
  k.faces(({len,put,nx})=>{
    if(len<2)return;
    put(0,4.21,.45,len+.2,.21,1.20,mat.cedar);
    for(let t=-len/2+.5;t<len/2;t+=1.48)put(t,2.02,.13,.065,4.10,.15,mat.metal);
    put(0,3.3,.13,len,.08,.13,mat.metal);
    if(len>9){
      const n=Math.max(1,Math.round(len/(nx>.8?11.4:10)));
      for(let j=0;j<n;j++){
        const t=(j+.5)*len/n-len/2,w=Math.min(5.5,len/n*.7);
        put(t,6.73,.09,w+.42,2.75,.4,mat.frame);put(t,6.73,.33,w,2.40,.09,mat.darkglass);
        put(t,6.73,.43,.12,2.40,.09,mat.frame);put(t,6.72,.44,w,.13,.09,mat.frame);
        for(const s of [-1,1]){put(t+s*(w+.32)/2,6.73,.68,.14,2.82,1.16,mat.frame);put(t,6.73+s*1.34,.69,w+.46,.16,1.2,mat.frame);}
      }
    }
  });
  for(const u of [-48,-42,-35])k.box(u,2.0,32.3,.40,4.0,.40,mat.cedar,0,.12);
}
function arena(k){
  k.band(-2,5.7,mat.concrete);k.band(5.7,16.5,mat.metalwall);k.cap(16.5,mat.roof);
  k.faces(({len,put,nx,nz})=>{
    if(len<8)return;put(0,16.7,.33,len+.6,.38,.90,mat.metal);
    if((nx>.65||nz<-.75)&&len>18){
      put(0,5.4,.11,len*.96,10.2,.18,mat.glass);
      for(let a=-len/2+.9;a<len/2;a+=2.1)put(a,5.4,.31,.11,10.2,.20,mat.metal);
      for(let h=2.9;h<11;h+=2.35)put(0,h,.32,len*.96,.11,.22,mat.metal);
      put(0,11.04,1.4,len+.7,.48,3.4,mat.metal);
      for(let a=-len/2+3;a<len/2;a+=8.2)put(a,5.45,2.55,.34,10.9,.38,mat.cedar);
    }
  });
}
export function addPhotoBuildings(scene){
  for(const b of world.buildings){
    if(!photoBuilding(b))continue;
    const ring=b[3][0];
    const group=new T.Group();group.name=b[0];group.position.set(cx,foundation(b).base,cz);group.rotation.y=axis;
    const k=builder(group,ring);builders[b[6]](k);k.finish();scene.add(group);
  }
}
