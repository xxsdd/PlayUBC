// Bake campus commuter bikes, locks and steel furniture to a pair of
// batches per site. No live bike state or cloned materials are retained.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {streetGrade} from './street-grade.js';
import {fixtures} from './street-sites25.js';
import {ground} from './simulation.js';

const steel=0xa8b0ac,iron=0x394243,black=0x1d2629;
const paint=[0,0xba5033,0x187685,0x38425d,0xebad42,0x73916b];
const cube=new T.BoxGeometry(),post=new T.CylinderGeometry(1,1,1,10);
const up=new T.Vector3(0,1,0),axis=new T.Vector3();
// These temporary pieces only supply transforms and a tint to bake().
// They never render, so skip allocating a throwaway material for each.
function block(g,color,x,y,z,w,h,d){
 const o=new T.Mesh(cube,null);o.position.set(x,y,z);o.scale.set(w,h,d);o.userData.tint=color;g.add(o);return o;
}
function rod(g,color,a,b,r){
 const o=new T.Mesh(post,null),p=new T.Vector3(...a),q=new T.Vector3(...b);
 o.position.copy(p).lerp(q,.5);o.scale.set(r,p.distanceTo(q),r);
 o.quaternion.setFromUnitVectors(up,axis.subVectors(q,p).normalize());o.userData.tint=color;g.add(o);
}
function arc(g,color,coords,r,n=15){
 const curve=new T.CatmullRomCurve3(coords.map(p=>new T.Vector3(...p)));
 const o=new T.Mesh(new T.TubeGeometry(curve,n,r,7,false),null);
 o.userData.tint=color;g.add(o);
}
// Player bike parts arrive as expanded triangle lists. They occur at many
// racks. Index each source once, matching exact float bits for both position
// and normal to preserve the hard/soft seams on frames, tyres and cables.
function indexed(geo,cache){
 if(geo.index)return geo;
 if(cache.has(geo))return cache.get(geo);
 const {position,normal}=geo.attributes;
 const bits=a=>new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length);
 const p=bits(position),n=bits(normal),unique=new Map(),indices=[],pos=[],norm=[];
 for(let i=0;i<p.length;i+=3){
  const key=[p[i],p[i+1],p[i+2],n[i],n[i+1],n[i+2]].join(',');
  let id=unique.get(key);
  if(id===undefined){
   id=unique.size;unique.set(key,id);
   for(let j=i;j<i+3;j++){pos.push(position.array[j]);norm.push(normal.array[j])}
  }
  indices.push(id);
 }
 const part=new T.BufferGeometry();
 part.setIndex(indices);
 part.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 part.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
 cache.set(geo,part);return part;
}
function bake(group,cache){
 group.updateMatrixWorld(true);
 // Write the transformed vertices once into the final buffers. A shared
 // spoke or hoop keeps its original indices, including hard-edge seams.
 let vertices=0,corners=0;
 const parts=[];
 group.traverse(o=>{
  if(!o.isMesh)return;
  const geo=indexed(o.geometry,cache);
  parts.push({o,geo});
  vertices+=geo.attributes.position.count;
  corners+=geo.index.count;
 });
 const pos=new Float32Array(vertices*3),norm=new Float32Array(vertices*3),colors=new Float32Array(vertices*3);
 const indices=vertices<65536?new Uint16Array(corners):new Uint32Array(corners);
 const color=new T.Color(),normalMatrix=new T.Matrix3();
 let vertex=0,corner=0;
 for(const {o,geo} of parts){
  const {index,attributes:{position,normal}}=geo;
  normalMatrix.getNormalMatrix(o.matrixWorld);
  if(o.userData.tint===undefined)color.copy(o.material.color);else color.setHex(o.userData.tint);
  const start=vertex*3,end=start+position.count*3;
  new T.BufferAttribute(pos.subarray(start,end),3).copyArray(position.array).applyMatrix4(o.matrixWorld);
  new T.BufferAttribute(norm.subarray(start,end),3).copyArray(normal.array).applyNormalMatrix(normalMatrix);
  for(let i=start;i<end;i+=3)color.toArray(colors,i);
  for(let i=0;i<index.count;i++)indices[corner++]=vertex+index.array[i];
  vertex+=position.count;
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.BufferAttribute(pos,3));
 geom.setAttribute('normal',new T.BufferAttribute(norm,3));
 geom.setAttribute('color',new T.BufferAttribute(colors,3));
 geom.setIndex(new T.BufferAttribute(indices,1));
 geom.computeBoundingSphere();return geom;
}
function hoop(g,x,y,level){
 for(const s of [-1,1]){
  const z=s*.371,base=level(x,z);
  rod(g,iron,[x,base-.024,z],[x,base+.028,z],.079);
  rod(g,steel,[x,base+.027,z],[x,y+.681,z],.025);
  for(const t of [-1,1])rod(g,steel,[x+t*.05,base+.028,z],[x+t*.05,base+.039,z],.009);
 }
 arc(g,steel,[[x,y+.68,-.371],[x,y+.78,-.34],[x,y+.826,-.25],[x,y+.826,.25],[x,y+.78,.34],[x,y+.68,.371]],.025);
}
function accessory(g,style,side){
 // U-lock with rubberized sleeve looping over the top tube to the rack.
 const k=-side;
 arc(g,style===4?0x973632:black,[[.065*k,.68,.345],[.065*k,.912,.345],[.015*k,.959,.345],[-.056*k,.938,.345],[-.064*k,.68,.345]],.014);
 rod(g,black,[.09*k,.69,.345],[-.081*k,.69,.345],.022);
 block(g,0xe6a441,.06*k,.69,.345,.027,.037,.041);
 if(style<=2||style===5){
  for(const s of [-1,1]){const x=s*.085;
   rod(g,iron,[x,.36,-.64],[x,.77,-.818],.009);
   rod(g,iron,[x,.36,-.64],[x,.77,-.48],.009);
   rod(g,iron,[x,.77,-.49],[x*.39,.807,-.19],.009);
  }
  block(g,iron,0,.765,-.655,.19,.027,.45);
  block(g,0xb9251c,0,.747,-.887,.087,.038,.013);
  if(style===2){
   block(g,0x835237,.152,.635,-.65,.146,.292,.32);
   block(g,0xa87042,.158,.758,-.65,.173,.078,.352);
   for(const z of [-.56,-.74])block(g,0x352d29,.238,.67,z,.023,.193,.02);
  }
 }
 if(style===1||style===4){
  // Open wire basket with separate rim, return stays and mesh uprights.
  block(g,iron,0,.843,.687,.36,.018,.264);
  for(const s of [-1,1]){
   rod(g,iron,[s*.116,.841,.714],[s*.047,.43,.681],.008);
   for(const y of [.943,1.055]){
    rod(g,iron,[-.194,y,.687+s*.142],[.194,y,.687+s*.142],.008);
    rod(g,iron,[s*.194,y,.545],[s*.194,y,.829],.008);
   }
   for(let j=-3;j<=3;j++){
    rod(g,iron,[j*.056,.848,.687+s*.132],[j*.064,1.055,.687+s*.142],.004);
    rod(g,iron,[s*.178,.848,.687+j*.043],[s*.194,1.055,.687+j*.046],.004);
   }
  }
 }
}
export function furniture(scene,regular,crank,wheels,orange){
 const body=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.27});
 // Compact soft occlusion at feet and tyres also works under the night sky.
 const shadow=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
  vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;void main(){float t=max(0.,1.-dot(p,p));gl_FragColor=vec4(.014,.021,.027,t*t*.66);}'});
 const grade=streetGrade(),cache=new WeakMap();
 const batches=fixtures.map(({point,center,yaw,slots,lift},order)=>{
  const g=new T.Group(),patches=[];
  const y0=ground(...center)+lift,level=(x,z)=>{const p=point(x,z);return grade(p,ground(...p)+lift)-y0;};
  function patch(x,z,w,d){
   const p=new T.PlaneGeometry(w,d,2,4).rotateX(-Math.PI/2).translate(x,0,z),a=p.attributes.position;
   // Raised pavers reach 11 mm above grade. Keep the contact patch above them.
   for(let j=0;j<a.count;j++)a.setY(j,level(a.getX(j),a.getZ(j))+.014);
   patches.push(p);
  }
  if(slots)for(const [i,{x,style}] of slots.entries()){
   hoop(g,x,level(x,0),level);
   for(const a of [-.371,.371])patch(x,a,.41,.39);
   if(!style)continue;
   const b=regular.clone();
   b.visible=true;
   b.traverse(m=>{if(m.material===orange)m.userData.tint=paint[style];});
   const pedal=crank.clone();pedal.rotation.x=(style*2+i)*.78;
   for(const m of pedal.children)if(m.geometry.type==='BoxGeometry')m.rotation.x=-pedal.rotation.x;
   b.add(pedal,...wheels.map(w=>w.clone()));
   const flip=(i+order)%3===1?-1:1,side=i%2?1:-1;
   const bx=x+.164*side,bz=.056*Math.sin(5*i+order),turn=flip===1?0:Math.PI;
   const tilt=turn+.069*Math.sin(2*order+i),sn=Math.sin(tilt),cs=Math.cos(tilt);
   const contact=z=>level(bx+sn*z,bz+cs*z),a=contact(-.64),d=contact(.68);
   b.position.set(bx,a+(d-a)*.64/1.32,bz);
   b.rotation.set(Math.atan2(a-d,1.32),tilt,side*flip*.145,'YXZ');
   accessory(b,style,side*flip);g.add(b);
   patch(bx,bz,1.08,2.67);
   for(const z of [-.64,.68])patch(bx+sn*z,bz+cs*z,.25,.57);
  }else for(const side of [-1,1]){
   const x=side*.305,y=level(x,0),band=side>0?0x226587:0x34645a;
   block(g,black,x,y+.46,0,.521,.86,.505);
   for(const sign of [-1,1]){
    for(let j=-4;j<=4;j++){
     const col=j%2===0?0x535d59:0x484f4c;
     block(g,col,x+j*.057,y+.435,sign*.261,.049,.701,.022);
     block(g,col,x+sign*.271,y+.435,j*.056,.022,.701,.049);
    }
    block(g,band,x,y+.834,sign*.255,.539,.113,.042);
    block(g,iron,x+sign*.246,y+.973,0,.055,.199,.53);
    block(g,steel,x,y+.901,sign*.251,.484,.014,.046);
   }
   block(g,black,x,y+.97,0,.42,.18,.1);
   block(g,band,x,y+1.084,0,.585,.052,.562);
   block(g,steel,x,y+1.113,0,.56,.013,.54);
   block(g,iron,x,y+.053,0,.57,.08,.548);
   patch(x,0,1.22,1.14);
  }
  const o=new T.Group(),mesh=new T.Mesh(bake(g,cache),body);
  mesh.castShadow=mesh.receiveShadow=true;
  const contact=new T.Mesh(mergeGeometries(patches),shadow);
  contact.userData.noAutoCast=true;
  o.add(mesh,contact);o.position.set(center[0],y0,center[1]);o.rotation.y=yaw;scene.add(o);return o;
 });
 return (p,map)=>{for(const group of batches)group.visible=!map&&(group.position.x-p[0])**2+(group.position.z-p[1])**2<132*132;};
}
