import {signalMasts,parkadeLamps} from './curbside-lamps.js';
import {registerStreetLight} from './local-street-light.js';
import * as T from 'three';
import {foundation,doorGrade} from './building-foundations.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import roadImage from './thunderbird-surface.jpg';
import {photoBuilding} from './thunderbird-buildings.js';
import {roadsidePlanting} from './thunderbird-verges.js';
import {concreteKerb,cycleMarkings} from './thunderbird-pavement.js';
import carPack from './junction-cars.json';
import {world,ground,bounds} from './simulation.js';
import {canvasTexture} from './landscape.js';
import {inJunction,junctionNight} from './junction-art.js';
import {turfMaterial} from './turf.js';
import {junction,lightState,carState} from './junction-traffic.js';

const V=(x,y,z)=>new T.Vector3(x,y,z);
const standard=color=>new T.MeshStandardMaterial({color,roughness:.73,metalness:.16});
const metal=standard('#798488'),black=standard('#232b2e'),amber=standard('#b38832');
const white=new T.MeshBasicMaterial({color:0xffe6ba});
function block(parent,x,y,z,w,h,d,mat){
  const obj=new T.Mesh(new T.BoxGeometry(w,h,d),mat);obj.position.set(x,y,z);parent.add(obj);return obj;
}
function pipe(parent,a,b,r0,r1,mat){
  const dir=b.clone().sub(a),mesh=new T.Mesh(new T.CylinderGeometry(r1,r0,dir.length(),10),mat);
  mesh.position.copy(a).lerp(b,.5);mesh.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());parent.add(mesh);return mesh;
}
export function combine(group){
  const batches=new Map();
  for(const m of [...group.children]){
    if(!m.isMesh||m.isInstancedMesh)continue;
    m.updateMatrix();let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
    g.applyMatrix4(m.matrix);if(!batches.has(m.material))batches.set(m.material,[]);batches.get(m.material).push(g);
    group.remove(m);m.geometry.dispose();
  }
  for(const [m,geoms] of batches){const geo=mergeGeometries(geoms);geoms.forEach(g=>g.dispose());group.add(new T.Mesh(geo,m));}
}
export function gleam(){
  const c=document.createElement('canvas');c.width=c.height=96;const d=c.getContext('2d'),g=d.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.10,'rgba(255,255,255,.73)');g.addColorStop(.34,'rgba(255,255,255,.16)');g.addColorStop(1,'rgba(255,255,255,0)');
  d.fillStyle=g;d.fillRect(0,0,96,96);return canvasTexture(c);
}
export function signMaterial(name){
  const c=document.createElement('canvas');c.width=1024;c.height=176;const d=c.getContext('2d');
  d.fillStyle='#254778';d.fillRect(0,0,1024,176);d.strokeStyle='#a6becd';d.lineWidth=3;d.strokeRect(9,9,1006,158);
  d.fillStyle='#f4f5e7';d.textBaseline='middle';d.textAlign='center';d.font='600 90px Arial';d.fillText(name,512,91,954);
  return new T.MeshBasicMaterial({map:canvasTexture(c),color:0xe0e5dc});
}
export function streetBladeGeometry(width,height){
  const front=new T.PlaneGeometry(width,height),rear=new T.PlaneGeometry(width,height);
  front.translate(0,0,.019);rear.rotateY(Math.PI);rear.translate(0,0,-.019);
  const combined=mergeGeometries([front,rear]);front.dispose();rear.dispose();return combined;
}
function lampPoint(j){
  const [dx,dz]=j.forward,[x,z]=j.pole;
  return [x+dz*2.4+dx*1.6,z-dx*2.4+dz*1.6];
}
export const renderedHeight=ground;
function roadDetails(){
  const group=new T.Group(),kerbs=[],paint=[];
  function ribbon(batch,a,b,width,top,raised=false){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.03)return;
    const nx=-(b[1]-a[1])/len*width/2,nz=(b[0]-a[0])/len*width/2;
    const corners=[a,b].flatMap(p=>[[p[0]+nx,p[1]+nz],[p[0]-nx,p[1]-nz]]);
    const points=corners.map(([x,z])=>[x,renderedHeight(x,z)+top,z]);
    for(const j of [0,2,1,1,2,3])batch.push(...points[j]);
    if(raised)for(const [i,j] of [[0,2],[3,1]]){
      const p=points[i],q=points[j],low=p.slice(),lowQ=q.slice();low[1]-=.125;lowQ[1]-=.125;
      batch.push(...low,...q,...p,...low,...lowQ,...q);
    }
  }
  for(const path of junction.kerbs)for(let j=1;j<path.length;j++)ribbon(kerbs,path[j-1],path[j],.32,.17,true);
  for(const path of junction.crossings){
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(!len)continue;
      for(const side of [-1,1]){
        const nx=side*1.28*dz/len,nz=-side*1.28*dx/len;
        ribbon(paint,[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],.19,.072);
      }
    }
  }
  for(const l of junction.lanes){
    const [dx,dz]=l.forward,x=l.signal[0]-dx*3,z=l.signal[1]-dz*3;
    ribbon(paint,[x-dz*2.6,z+dx*2.6],[x+dz*2.6,z-dx*2.6],.42,.075);
  }
  for(const [vertices,color] of [[kerbs,'#acaaa0'],[paint,'#dedbcb']]){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
    const mat=vertices===kerbs?concreteKerb():new T.MeshLambertMaterial({color,side:T.DoubleSide});group.add(new T.Mesh(geo,mat));
  }
  return group;
}
function buildingDetails(){
  const group=new T.Group(),concrete=standard('#a29c92'),trim=standard('#69716f'),rail=standard('#6e7978'),door=standard('#444f52');
  const leds=new T.MeshBasicMaterial({color:'#ead1a7'}),address=new Map();
  for(const b of world.buildings){
    if(photoBuilding(b))continue;
    const [name,h,,rings]=b,ring=rings[0],[x0,z0,x1,z1]=bounds(ring),cx=(x0+x1)/2,cz=(z0+z1)/2;
    if(!inJunction(cx,cz,162))continue;
    const podium=/Parkade|Sports Centre|Pavilion|Pharmaceutical/.test(name),floorCount=Math.max(2,Math.round(h/(podium?3.6:3.12)));
    const {base}=foundation(b);
    const faces=[];
    for(let j=0;j<ring.length;j++){
      const a=ring[j],b=ring[(j+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(len<5)continue;const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,fx=dx/len,fz=dz/len;
      const k=(-fz*(x-cx)+fx*(z-cz))>=0?1:-1,nx=-fz*k,nz=fx*k;
      const place=(u,y,offset,w,hh,dd,m)=>{const mesh=block(group,x+u*fx+nx*offset,y,z+u*fz+nz*offset,w,hh,dd,m);mesh.rotation.y=-Math.atan2(fz,fx);return mesh;};
      place(0,base+h+.08,.09,len+.15,.28,.44,trim);
      if(Math.hypot(x-junction.center[0],z-junction.center[1])>140)continue;
      faces.push({place,x,z,nx,nz,len,angle:-Math.atan2(fz,fx)});
      if(podium){for(let f=1;f<floorCount;f++)place(0,base+h*f/floorCount,.16,len,.28,.4,concrete);}
      else if(len>11){
        for(let u=-len/2+4;u<len/2-2;u+=10)for(let f=1;f<Math.min(6,floorCount);f++){
          const y=base+.12+h*f/floorCount;
          place(u,y,.53,3.0,.14,1.05,concrete);
          place(u,y+.84,1.02,3.04,.065,.08,rail);
          for(const side of [-1,1]){place(u+1.46*side,y+.42,1.02,.07,.84,.08,rail);place(u+1.46*side,y+.84,.56,.07,.065,.95,rail);}
        }
      }
    }
    const front=faces.filter(f=>f.len>7).sort((a,b)=>Math.hypot(a.x-junction.center[0],a.z-junction.center[1])-Math.hypot(b.x-junction.center[0],b.z-junction.center[1]))[0];
    if(!front||!name||address.has(name)||Math.hypot(front.x-junction.center[0],front.z-junction.center[1])>100)continue;
    address.set(name,true);const y=doorGrade(front.x,front.z,front.nx,front.nz,1.45);
    front.place(0,y+1.13,.08,2.9,2.25,.20,door);
    front.place(0,y+1.12,.21,.09,2.25,.09,trim);
    front.place(0,y+2.84,.79,5.1,.20,1.68,trim);
    front.place(0,y+2.72,1.42,4.4,.05,.08,leds);
    const sign=new T.Mesh(new T.PlaneGeometry(Math.min(front.len*.8,6.3),.77),signMaterial(name));
    sign.rotation.y=Math.atan2(front.nx,front.nz);sign.position.set(front.x+.24*front.nx,y+3.47,front.z+.24*front.nz);group.add(sign);
  }
  combine(group);return group;
}
function terrainSurface(lamps){
  const [cx,cz]=junction.center,r=junction.radius,n=128,s=896;
  const c=document.createElement('canvas');c.width=c.height=s;const d=c.getContext('2d');d.fillStyle='#000';d.fillRect(0,0,s,s);
  function pool(x,z,lx,lz,color){
    const scale=s/(2*r);d.save();d.translate((x-cx+r)*scale,(z-cz+r)*scale);d.scale(lx*scale,lz*scale);
    const g=d.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(.42,'rgba(123,86,49,.65)');g.addColorStop(1,'rgba(35,30,27,0)');
    d.fillStyle=g;d.fillRect(-1,-1,2,2);d.restore();
  }
  d.globalCompositeOperation='lighter';
  lamps.forEach(([x,z])=>pool(x,z,11,9,'rgba(176,132,79,.82)'));
  const col=new T.TextureLoader().load(roadImage);col.colorSpace=T.SRGBColorSpace;col.anisotropy=8;
  const mat=new T.MeshStandardMaterial({map:col,roughness:.76,metalness:.10,emissive:0xffffff,emissiveMap:canvasTexture(c),polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  // Keep the pavement texture and night mask in the temporary shader during a camera jump.
  mat.userData.bayLight=junctionNight;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.jNight=junctionNight;shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float jNight;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=jNight*(.19+diffuseColor.rgb*1.8);');
  };
  const geometry=new T.PlaneGeometry(2*r,2*r,n,n);geometry.rotateX(-Math.PI/2);
  const pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=cx+pos.getX(i),z=cz+pos.getZ(i);
    pos.setXYZ(i,x,renderedHeight(x,z)+.035,z);
  }
  geometry.computeVertexNormals();const mesh=new T.Mesh(geometry,turfMaterial(mat,true));mesh.receiveShadow=true;return mesh;
}
function addPole(g,lane,sign,signalMats){
  const [x,z]=lane.pole,[dx,dz]=lane.forward,y=ground(x,z);
  const mast=(off,up,ahead=0)=>V(x+dz*off+dx*ahead,y+up,z-dx*off+dz*ahead);
  pipe(g,mast(0,.02),mast(0,7.2),.15,.078,metal);pipe(g,mast(0,.02),mast(0,.38),.24,.20,black);
  pipe(g,mast(0,5.7),mast(2.2,6.03),.085,.065,metal);pipe(g,mast(2.2,6.03),mast(9.25,6.13),.065,.047,metal);
  pipe(g,mast(0,6.7),mast(8.9,6.12),.024,.018,metal);
  const yaw=Math.atan2(-dx,-dz),face=new T.Group();face.rotation.y=yaw;
  face.position.copy(mast(8.9,5.55));g.add(face);
  block(face,0,0,0,.57,1.43,.18,amber);block(face,0,0,.12,.42,1.25,.20,black);
  for(const [i,mat] of signalMats.entries()){
    const h=.41-i*.41;
    const hood=new T.Mesh(new T.CylinderGeometry(.178,.17,.26,16,1,true,Math.PI*.45,Math.PI*1.10),black);
    hood.rotation.x=Math.PI/2;hood.rotation.y=Math.PI;hood.position.set(0,h,.30);face.add(hood);
    const lens=new T.Mesh(new T.CircleGeometry(.145,22),mat);lens.position.set(0,h,.245);face.add(lens);
  }
  combine(face);
  const blade=new T.Mesh(streetBladeGeometry(2.85,.47),sign);blade.position.copy(mast(3.65,5.36));blade.rotation.y=yaw;g.add(blade);
  for(const off of [2.56,4.74])pipe(g,mast(off,5.55),mast(off,5.98),.025,.018,metal);
  block(g,x,y+1.20,z,.25,.29,.25,amber);
  const cross=new T.Group();cross.position.copy(mast(0,2.8));cross.rotation.y=yaw+.70;g.add(cross);
  block(cross,0,0,0,.43,.55,.22,black);
  const hand=signalMats.hand;const palm=block(cross,0,-.015,.135,.115,.12,.012,hand);
  for(let n=0;n<4;n++)block(cross,-.044+n*.031,.077,.135,.018,.088+n%2*.025,.012,hand);
  palm.rotation.z=.06;combine(cross);
}
export function streetLamp(g,point,head,glows,glowTex,height){
  const [x,z]=point,[hx,hz]=head,y=ground(x,z);
  const a=V(x,y,z),b=V(x,y+height-1,z),c=V(hx,y+height,hz);
  pipe(g,a,b,.108,.071,metal);pipe(g,b,c,.071,.04,metal);
  const yaw=Math.atan2(hx-x,hz-z),cap=block(g,hx,y+height,hz,.48,.16,.99,black);cap.rotation.y=yaw;
  const led=block(g,hx,y+height-.09,hz,.37,.05,.77,white);led.rotation.y=yaw;
  const flare=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0xffcf85,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
  flare.position.set(hx,y+height-.12,hz);flare.scale.set(2.7,2.0,1);g.add(flare);glows.push(flare);
  return [hx,y+height-.12,hz];
}
function unpack(value, Type){
  const bytes=Uint8Array.from(atob(value),c=>c.charCodeAt(0));return new Type(bytes.buffer);
}
function carModel(i,glowTex){
  const root=new T.Group(),suv=i%3===1,model=carPack[suv?'suv':'sedan'];
  const geometry=new T.BufferGeometry(),part=unpack(model.part,Uint8Array),rgb=unpack(model.colors,Uint8Array);
  geometry.setIndex(new T.BufferAttribute(unpack(model.index,Uint16Array),1));
  geometry.setAttribute('position',new T.BufferAttribute(unpack(model.pos,Float32Array),3));
  geometry.setAttribute('normal',new T.BufferAttribute(unpack(model.normal,Float32Array),3));
  geometry.setAttribute('partID',new T.Float32BufferAttribute(part,1));
  const palette=['#82929e','#936b68','#d8d5c6','#68858c','#a7adac','#7b8d97','#c7a884','#557773'];
  const paint=new T.Color(palette[i]),color=new T.Color(),colors=[];
  part.forEach((type,j)=>{
    color.setRGB(rgb[j*3]/255,rgb[j*3+1]/255,rgb[j*3+2]/255,T.SRGBColorSpace);
    if(type===1)color.copy(paint).multiplyScalar(.7+rgb[j*3]/280);
    if(type===4)color.set('#667e8b');
    colors.push(color.r,color.g,color.b);
  });
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const tailMat=new T.MeshBasicMaterial(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.16,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.night=junctionNight;
    shader.vertexShader='attribute float partID; varying float part; varying float upness;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npart=partID;upness=normal.y;');
    shader.fragmentShader='varying float part; varying float upness; uniform float night;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      if(abs(part-3.)<.48)totalEmissiveRadiance+=vec3(.96,.82,.62)*night;
      if(abs(part-4.)<.48)totalEmissiveRadiance+=vec3(.032,.046,.060)*night*(.5+max(0.,upness));
      if(abs(part-1.)<.48)totalEmissiveRadiance+=vec3(.040,.046,.054)*max(0.,upness)*night;`);
  };
  const mesh=new T.Mesh(geometry,mat);mesh.scale.set(1.31,suv?1.35:1.21,1.78);root.add(mesh);
  const trim=new T.Group();
  for(const side of [-1,1]){
    const h=suv?1.12:.992;
    block(trim,side*.832,h*.79,-.21,.036,.039,.19,metal);
    block(trim,side*.837,h*.79,-.91,.036,.039,.19,metal);
    block(trim,side*.925,h,.73,.251,.114,.166,black);
    block(trim,side*.925,h,.637,.208,.083,.024,metal);
    block(trim,side*.562,h*.731,suv?2.242:2.071,.25,.035,.048,white);
    for(const z of [1.175,-1.175]){
      const v=z+(suv?.178:0),r=suv?.379:.34;
      const hub=(x,y,d)=>V(side*x,r+y,v+d)
      pipe(trim,hub(.623,0,0),hub(.856,0,0),r,r,black);
      pipe(trim,hub(.856,0,0),hub(.869,0,0),.219,.219,metal);
      pipe(trim,hub(.869,0,0),hub(.878,0,0),.18,.18,black);
      for(let k=0;k<6;k++)pipe(trim,hub(.882,0,0),hub(.882,.184*Math.sin(k*Math.PI/3),.184*Math.cos(k*Math.PI/3)),.027,.016,metal);
    }
  }
  const nose=suv?2.405:2.23;
  block(trim,0,.488,nose,.725,.242,.037,black);
  for(let j=0;j<4;j++)block(trim,0,.396+.062*j,nose+.022,.68,.016,.021,metal);
  block(trim,0,.462,nose+.048,.337,.125,.029,white);
  combine(trim);root.add(trim);
  const shadow=new T.Mesh(new T.PlaneGeometry(2.75,5.75),new T.MeshBasicMaterial({map:glowTex,color:'#13151a',transparent:true,depthWrite:false,opacity:.85}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.08;root.add(shadow);
  for(const sign of [-1,1]){
    const rearZ=suv?-2.19:-2.275,tailY=suv?.84:.72;
    block(root,sign*.63,tailY,rearZ,.29,.115,.13,tailMat);
    const tailGlow=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:'#ff4636',transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.30}));
    tailGlow.position.set(sign*.63,tailY,rearZ-.06);tailGlow.scale.set(.65,.30,1);root.add(tailGlow);
  }
  root.rotation.order='YXZ';return {root,tailMat};
}
export function addJunction(scene){
  const planting=roadsidePlanting(scene);
  const group=new T.Group(),hardware=new T.Group(),glowTex=gleam(),glows=[],emitters=[],lampHeads=[];
  const signals=[0,1].map(()=>{const mats=[0,1,2].map(()=>new T.MeshBasicMaterial());mats.hand=new T.MeshBasicMaterial();return mats;});
  const signs=junction.names.map(signMaterial);
  // Keep the signal and its streetlight on one mast outside the marked
  // carriageways and crossings. Simulation lane paths and stops stay fixed.
  junction.lanes.forEach(original=>{
    const lane={...original,pole:signalMasts[original.node]??original.pole};
    addPole(hardware,lane,signs[1-lane.group],signals[lane.group]);
    const p=lampPoint(lane);lampHeads.push(p);emitters.push(streetLamp(hardware,lane.pole,p,glows,glowTex,8.05));
  });
  // Aim away from the parkade on both sides of the building.
  for(const p of parkadeLamps){
    const side=(p[0]*.469472+p[1]*.882948)<730?-1:1;
    const h=[p[0]+side*.535,p[1]+side*1.007];
    lampHeads.push(h);emitters.push(streetLamp(hardware,p,h,glows,glowTex,5.65));
  }
  // Approach lighting is placed once in the campus verge inventory.
  combine(hardware);
  const surface=terrainSurface(lampHeads);
  group.add(hardware,roadDetails(),cycleMarkings(),buildingDetails());scene.add(surface);
  const lights=Array.from({length:4},()=>{const light=new T.SpotLight(0xffd59c,0,34,.93,.74,2);scene.add(light,light.target);return light;});
  for(const light of lights)registerStreetLight(scene,light);
  const headlights=Array.from({length:2},()=>{const light=new T.SpotLight(0xffe9c9,0,24,.30,.65,2);scene.add(light,light.target);return light;});
  const cars=Array.from({length:8},(_,i)=>carModel(i,glowTex));cars.forEach(car=>group.add(car.root));scene.add(group);
  const sceneLights=[...lights,...headlights];
  let lastLights=-1,lastEye=null;
  return (time,map,eye,night)=>{
    junctionNight.value=night;group.visible=!map&&inJunction(eye.x,eye.z,355);surface.visible=group.visible||map;planting.visible=group.visible;
    // As at the Exchange, avoid recompiling all lit materials on entry.
    for(const light of sceneLights)light.visible=!map;
    if(!group.visible){for(const light of sceneLights)light.intensity=0;lastEye=null;return;}
    if(!lastEye||Math.hypot(eye.x-lastEye.x,eye.z-lastEye.z)>3){
      lastEye=eye.clone();
      const order=emitters.map(p=>({p,d:(p[0]-eye.x)**2+(p[2]-eye.z)**2})).sort((a,b)=>a.d-b.d);
      lights.forEach((light,i)=>{const [x,y,z]=order[i].p;light.position.set(x,y,z);light.target.position.set(x,y-7,z);});
    }
    lights.forEach(l=>l.intensity=night*245);glows.forEach(g=>g.material.opacity=.52*night);
    if(Math.floor(time*4)!==lastLights){lastLights=Math.floor(time*4);
      signals.forEach((m,i)=>{const state=lightState(time,i);
        ['red','amber','green'].forEach((s,k)=>m[k].color.set(s===state?['#ff5045','#ffd77c','#5cffa6'][k]:['#472725','#51412b','#264139'][k]));
        m.hand.color.set(state==='green'?'#ff9955':'#b88459');});
    }
    cars.forEach(({root,tailMat},i)=>{const state=carState(i,time);root.visible=state.visible;if(!root.visible)return;
      const [x,z]=state.p,dx=Math.sin(state.yaw),dz=Math.cos(state.yaw);
      root.position.set(x,ground(x,z)+.035,z);root.rotation.y=state.yaw;root.rotation.x=-Math.atan((ground(x+dx,z+dz)-ground(x-dx,z-dz))/2);
      tailMat.color.set(state.braking?'#ff5147':'#aa302f');
    });
    const nearby=cars.filter(c=>c.root.visible).sort((a,b)=>a.root.position.distanceToSquared(eye)-b.root.position.distanceToSquared(eye));
    headlights.forEach((light,i)=>{const car=nearby[i];light.intensity=car?night*58:0;if(!car)return;
      const p=car.root.position,dx=Math.sin(car.root.rotation.y),dz=Math.cos(car.root.rotation.y);
      light.position.set(p.x+2*dx,p.y+.78,p.z+2*dz);
      light.target.position.set(p.x+12*dx,ground(p.x+12*dx,p.z+12*dz),p.z+12*dz);
    });
  };
}
