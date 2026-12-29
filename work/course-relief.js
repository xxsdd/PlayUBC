import {roadIron} from './asphalt-fixtures.js';
import {northFlags,SLAB} from './north-mask.js';
// Physical paving at wheel height. The original, continuous ground supplies
// both the recessed joints and the distance LOD. Reuse its exact UVs and
// material so light, photographic wear and mapping never change at the seam.
import * as T from 'three';
import {world,ground} from './simulation.js';
import site from './library-site.json';

const [ox,oz]=site.origin,[c,s]=site.axis,t=world.terrain;
const sx=(t.nx-1)*t.step,sz=(t.nz-1)*t.step;
const stationC=Math.cos(28*Math.PI/180),stationS=Math.sin(28*Math.PI/180);
const signs=[[-1,-1],[-1,1],[1,1],[1,-1]];
// Five top vertices trace a rectangle with one clipped arris. The broken
// corner spans an actual face sloping down into the existing joint bed.
const ring=5, stride=ring*2;
const tri=[0,1,3,1,2,3,3,4,0];
for(let i=0;i<ring;i++){
  const j=(i+1)%ring;
  tri.push(i,i+ring,j+ring,i,j+ring,j);
}
let north,scene,active,patios;
// District patios use smaller brick than poured panels, even when a
// centreline is absent. Retain only the one bit per survey texel we need.
export function bindPavingLand(image){
  if(!image?.width||typeof window==='undefined')return;
  const w=image.width,h=image.height,canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
  const data=ctx.getImageData(0,0,w,h).data,bits=new Uint8Array(Math.ceil(w*h/8));
  for(let i=0;i<w*h;i++)if(data[4*i]===6)bits[i>>3]|=1<<(i&7);
  canvas.width=canvas.height=1;
  patios=(x,z)=>{
    const i=Math.floor((z-t.z)*h/sz)*w+Math.floor((x-t.x)*w/sx);
    return bits[i>>3]&(1<<(i&7));
  };
  if(active)active.lastX=Infinity;
}
export function bindPavingRaster(image){north=image;if(active)active.lastX=Infinity;}
export function installPaving(sceneRoot){
  if(!sceneRoot?.isScene)return;
  scene=sceneRoot;active=null;
}

// A single streaming buffer for each finish. No mesh per brick, no dynamic
// index uploads and no camera-dependent randomness. Only the used prefix
// is updated after a cell change. Both rings are real, lit geometry.
function batch(material,terminal){
  const limit=terminal?3400:4300,g=new T.BufferGeometry();
  const attr=(name,size)=>{
    const a=new T.BufferAttribute(new Float32Array(limit*stride*size),size);
    a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a.array;
  };
  const pos=attr('position',3),normal=attr('normal',3),uv=attr('uv',2);
  if(terminal){
    const paint=attr('color',3),skin=attr('finishType',1);
    const colour=new T.Color('#aaa9a0');
    for(let i=0;i<skin.length;i++)colour.toArray(paint,i*3);
    skin.fill(8);
    // The mixed station material also shades walls. The horizontal batch
    // has no façade reveals, so provide explicit zero edge distances.
    g.setAttribute('edgeDistance27',new T.BufferAttribute(new Uint16Array(4*skin.length),4));
  }
  const index=new Uint16Array(limit*tri.length);
  for(let i=0;i<limit;i++)for(let j=0;j<tri.length;j++)index[i*tri.length+j]=i*stride+tri[j];
  g.setIndex(new T.BufferAttribute(index,1));
  const mesh=new T.Mesh(g,material);
  mesh.name=terminal?'Exchange / platform brick relief':'Campus / draped stone courses';
  mesh.receiveShadow=true;mesh.visible=false;mesh.frustumCulled=false;
  mesh.userData.noAutoCast=true;mesh.userData.indicesPerPlate=tri.length;mesh.renderOrder=-1;
  let count=0;
  const levels=new Float64Array(4);
  function plate(x,z,dx,dz,w,d,salience,seed){
    if(count>=limit)return;
    const brick=d<.45,h=brick?.0049:.0091;
    const rise=h*(.75+.47*seed)*salience;
    const chamfer=(brick?.0065:.017)*(.77+.38*seed);
    const gap=brick?.0028:.0068,elevation=terminal?.116:0;
    const hw=w*.5-gap,hd=d*.5-gap;
    for(let i=0;i<4;i++){
      const a=signs[i][0]*hw,b=signs[i][1]*hd;
      levels[i]=ground(x+dx*a+dz*b,z-dz*a+dx*b);
    }
    const gx=(levels[0]-levels[2]+levels[1]-levels[3])/(4*hw);
    const gz=(levels[0]-levels[2]+levels[3]-levels[1])/(4*hd);
    // Reject grade breaks sharper than the slab can accommodate; never
    // bridge a planter, swale or the crease of a steep DEM triangle.
    if(gx*gx+gz*gz>.0225||Math.abs(levels[0]+levels[2]-levels[1]-levels[3])>.009||
       Math.abs((levels[0]+levels[2])*.5-ground(x,z))>.0032)return;
    // The cell seed remains fixed through camera motion and LOD updates.
    // Most blocks have an intact sawn corner. A smaller group is spalled,
    // with unequal distances to the fracture on the two adjoining edges.
    const bits=(Math.imul(seed*4294967296,0x9e3779b1)>>>0);
    const start=bits&3;
    const damaged=((bits>>>2)&255)<(brick?33:57);
    const reach=damaged?(brick?.024:.074):(brick?.0025:.004);
    const left=reach*(.41+((bits>>>10)&255)/380);
    const right=reach*(.39+((bits>>>18)&255)/342);
    const n=count++*stride;
    for(let i=0;i<stride;i++){
      const side=i%ring,corner=(start+Math.max(0,side-1))%4;
      const [a,b]=signs[corner],outer=i>=ring,broken=side<2;
      let u=a*(hw-(outer?0:chamfer)),v=b*(hd-(outer?0:chamfer));
      if(broken){
        const amount=(side?right:left)*(outer&&damaged?.75:1);
        if((start&1)===side)u-=a*amount;
        else v-=b*amount;
      }
      const px=x+dx*u+dz*v,pz=z-dz*u+dx*v;
      const k=3*(n+i);
      pos[k]=px;pos[k+1]=ground(px,pz)+elevation+(outer?-.002:rise);pos[k+2]=pz;
      const bevel=outer?(damaged&&broken?.54:.29)*salience:0;
      const nx=gx+bevel*a,nz=gz+bevel*b;
      const inv=1/Math.sqrt(1+nx*nx+nz*nz);
      normal[k]=(dx*nx+dz*nz)*inv;normal[k+1]=inv;normal[k+2]=(dx*nz-dz*nx)*inv;
      uv[2*(n+i)]=(px-t.x)/sx;uv[2*(n+i)+1]=1-(pz-t.z)/sz;
    }
  }
  function flush(){
    g.setDrawRange(0,count*tri.length);
    mesh.visible=count>0;
    for(const a of [g.attributes.position,g.attributes.normal,g.attributes.uv]){
      a.clearUpdateRanges();
      if(count)a.addUpdateRange(0,count*stride*a.itemSize);
      a.needsUpdate=true;
    }
    count=0;
  }
  return {mesh,plate,flush};
}

// Match the fragment shader's physical pitches, row offsets and local axes.
// Safely inset candidate slabs using corners and edge midpoints, avoiding
// grass, kerbs, raised beds and the asphalt at path turns and crossings.
function courses(batch,eye,originX,originZ,dx,dz,shiftU,shiftV,w,d,stagger,radius,accept){
  const X=eye.x-originX,Z=eye.z-originZ;
  const centreU=dx*X-dz*Z,centreV=dz*X+dx*Z;
  const a0=Math.floor((centreU-radius+shiftU)/w),a1=Math.ceil((centreU+radius+shiftU)/w);
  const b0=Math.floor((centreV-radius+shiftV)/d),b1=Math.ceil((centreV+radius+shiftV)/d);
  for(let j=b0;j<b1;j++){
    const v=(j+.5)*d-shiftV,off=stagger&&(j&1)?.5:0;
    for(let i=a0;i<=a1;i++){
      const u=(i+.5-off)*w-shiftU,r2=(u-centreU)**2+(v-centreV)**2;
      if(r2>=radius*radius||!accept(u,v))continue;
      const hw=w*.5+.032,hd=d*.5+.032;
      if(!accept(u-hw,v-hd)||!accept(u+hw,v-hd)||!accept(u-hw,v+hd)||!accept(u+hw,v+hd))continue;
      if(d>.45&&(!accept(u-hw,v)||!accept(u+hw,v)||!accept(u,v-hd)||!accept(u,v+hd)))continue;
      const h=Math.imul(i,73856093)^Math.imul(j,19349663);
      const seed=(Math.imul(h^(h>>>13),1274126177)>>>0)/4294967296;
      const weight=.08+.92*Math.min(1,(1-r2/(radius*radius))*1.52);
      batch.plate(originX+dx*u+dz*v,originZ-dz*u+dx*v,dx,dz,w,d,weight,seed);
    }
  }
}

// Retrieve an interior window of each published raster only on a tile
// change. Local texels remain identical as the camera crosses tile origins.
function sampleWindow(canvas,frame,radius){
  const n=canvas.width,scale=n/frame.z;
  // Allow 20 m for paving and corners beyond the tile centre drift.
  const half=Math.ceil(radius*scale),start=n/2-half,side=2*half;
  const data=canvas.getContext('2d').getImageData(start,start,side,side).data;
  return {data,offset:(x,z)=>4*((Math.floor((z-frame.y)*scale)-start)*side+Math.floor((x-frame.x)*scale)-start)};
}
export function movePaving(eye,map,frame,land,road){
  if(!scene)return;
  if(!active){
    const terrain=scene.children.find(m=>m.material?.userData?.groundReceiver);
    if(!terrain)return;
    const terminal=scene.children.find(m=>m.name==='VBL10354/wall');
    const walk=batch(terrain.material,false),station=terminal?batch(terminal.material,true):null;
    scene.add(walk.mesh);if(station)scene.add(station.mesh);
    active={walk,station,iron:roadIron(scene),lastX:Infinity,lastZ:Infinity};
  }
  const {walk,station}=active;
  if(map){
    active.iron(eye,true);walk.mesh.visible=false;if(station)station.mesh.visible=false;
    active.lastX=Infinity;return;
  }
  if((eye.x-active.lastX)**2+(eye.z-active.lastZ)**2<1.35**2)return;
  active.lastX=eye.x;active.lastZ=eye.z;active.iron(eye,false);
  if(station){
    const u=stationC*eye.x-stationS*eye.z,v=stationS*eye.x+stationC*eye.z;
    if(u> -55&&u<104&&v>17&&v<49){
      courses(station,eye,0,0,stationC,stationS,0,0,.32,.16,true,9.3,
        (a,b)=>a> -43.85&&a<91.46&&b>29.76&&b<37.77);
    }
    station.flush();
  }
  const U=c*(eye.x-ox)-s*(eye.z-oz),V=s*(eye.x-ox)+c*(eye.z-oz);
  function classAt(u,v){
    if(u> -65&&u<134&&v> -336&&v<8){
      if(!north||v> -19)return 0; // Piper uses its own raised stone geometry.
      if(!(northFlags(north,Math.floor((u+86)*5),Math.floor((v+525)*5))&SLAB))return 0;
      if(v>=-310&&v<=-207&&u>=-42&&u<=15)return 1;
      const lane=Math.abs(u+.14-.0018*(v+70));
      if(lane>6.42&&lane<13.11&&v>=-174&&v<=-18.82)return 2;
      if(u>100.7&&u<115.9&&Math.abs(v+263.4)<15.3)return 0;
      if(u>98&&u<118&&Math.abs(v+263.4)<14.71)return 3;
      if(u>37.45&&u<57.25&&v> -259.49&&v< -256.01)return 0;
      return 4;
    }
    const x=ox+c*u+s*v,z=oz-s*u+c*v;
    if((x>-84&&x<123&&z>-123&&z<83)||!land||!road)return 0;
    if(active.left!==frame.x||active.top!==frame.y){
      active.left=frame.x;active.top=frame.y;
      active.plan=land();active.ink=null;
    }
    const {plan}=active,i=plan.offset(x,z);
    if(plan.data[i]<239||plan.data[i+3]<238)return 0;
    // Avoid a synchronous road readback until the first paved texel.
    const ink=active.ink??=sampleWindow(road,frame,plan.radius);
    const j=ink.offset(x,z),kind=ink.data[j];
    if(kind>132&&ink.data[j+3]>24)return 0;
    return (kind>=77&&ink.data[j+3]>160)||patios?.(x,z)?6:5;
  }
  const grid=(id,u,v,w,d,stagger,range)=>courses(walk,eye,ox,oz,c,s,u,v,w,d,stagger,range,
    (a,b)=>classAt(a,b)===id);
  if(V> -356&&V<30&&U>-86&&U<154){
    if(V> -330&&V< -186&&U>-65&&U<36)grid(1,42.655,307.435,1.12,.94,false,18);
    if(V> -188&&V< -7&&Math.abs(U)<24)grid(2,1.34,.22,.359,.176,true,7.7);
    if(Math.abs(V+263.4)<29&&U>84&&U<132)
      courses(walk,eye,ox,oz,-s,c,-263.4,-112.5,.72,.354,true,11,(a,b)=>classAt(b,-a)===3);
    grid(4,1.34,.22,1.42,1.72,false,18);
  }
  if(U< -46||U>115||V< -317||V> -11){
    grid(5,0,0,1.38,1.78,false,16);
    grid(6,0,0,.38,.187,true,7.3);
  }
  walk.flush();
}
