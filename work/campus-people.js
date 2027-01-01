import * as T from 'three';
import {studentMaterial,SKIN,FABRIC,HAIR,GLASS} from './student-surfaces.js';

// Six everyday outfits on real body proportions. Bodies, clothes, hair and skin
// come from the CC0 MakeHuman assets (NOTICE.md). The movement stays with the
// existing walkers and riders: this module only turns their joints into bones.
export const LOOKS=['ma','fa','mb','fb','mc','fc'];
export let BONES=[];
let bytes,view,head,meta,pictures,detailView,waiting;
// people-pack.js hands over the models. Tools that never load it, such as the
// room preview, keep the small sculpted people of campus-visitors.js and the
// original student of student-plain.js.
// A code preview can run on packaged files from before the pack existed.
export function installPeople(packed,colours,cutout,stream=false){
  if(!packed?.byteLength)return;
  bytes=packed instanceof Uint8Array?packed:new Uint8Array(packed);
  view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  head=view.getUint32(0,true);meta=JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+head)));
  pictures={colours,cutout};BONES=meta.bones;
  detailView=null;
  waiting=stream&&meta.detail?[]:null;
  return waiting?meta.detail:null;
}
// The figure, material and posed skeleton stay in place. Only replace
// the buffers of the shared wardrobe geometry, one item per idle slice.
export function finishPeople(data,enqueue){
  if(!waiting)return;
  const jobs=waiting;
  waiting=null;
  if(!data||data.byteLength!==meta.detail.length)return;
  detailView=new DataView(data.buffer,data.byteOffset,data.byteLength);
  function next(){
    jobs.pop()();
    if(jobs.length)enqueue(next);
  }
  if(jobs.length)enqueue(next);
}
export const peopleReady=()=>!!meta;
const down=new T.Vector3(0,-1,0),one=new T.Vector3(1,1,1);
// Centre of the plain white texel used by accessories without a picture.
const WHITE=[(1984+32)/2048,(1856+32)/2048];

let fabric;
export function peopleMaterial(){
  if(fabric)return fabric;
  fabric=studentMaterial();
  if(typeof document==='undefined'||!pictures?.colours)return fabric;
  const load=(url,colour)=>{
    const texture=new T.TextureLoader().load(url);
    texture.flipY=false;texture.anisotropy=4;
    if(colour)texture.colorSpace=T.SRGBColorSpace;
    return texture;
  };
  fabric.map=load(pictures.colours,true);
  fabric.alphaMap=load(pictures.cutout,false);
  fabric.alphaTest=.42;
  return fabric;
}

const measured=new Map();
// Joint positions in the rest pose, with the head origin between the eyes and
// the crown like the original heads, so hats and helmets keep their place.
export function anatomy(look){
  if(measured.has(look))return measured.get(look);
  const j=Object.fromEntries(Object.entries(meta.looks[look].joints).map(([k,p])=>[k,new T.Vector3(...p)]));
  const g=decode(look,'lo'),eye=new T.Vector3(),p=new T.Vector3();
  let n=0,front=-9;
  for(let i=0;i<g.count;i++)if(g.kind[i]===6){
    p.fromArray(g.position,i*3);eye.add(p);front=Math.max(front,p.z);n++;
  }
  eye.divideScalar(n);
  const crown=new T.Vector3(0,eye.y+.012,front-.092);
  const limb=(a,b)=>({at:a,length:a.distanceTo(b),turn:new T.Quaternion().setFromUnitVectors(down,b.clone().sub(a).normalize())});
  const limbs={};
  for(const s of 'lr'){
    limbs['thigh'+s]=limb(j['thigh'+s],j['shin'+s]);limbs['shin'+s]=limb(j['shin'+s],j['foot'+s]);
    limbs['upper'+s]=limb(j['upper'+s],j['fore'+s]);limbs['fore'+s]=limb(j['fore'+s],j['hand'+s]);
  }
  const body={joints:j,limbs,hip:j.hips.y,
    neck:crown.clone().sub(j.hips),
    shoulder:new T.Vector3(j.upperl.x,j.upperl.y-j.hips.y,j.upperl.z-j.hips.z),
    socket:Math.min(.1,j.thighl.x),crown,ankle:j.footl.y};
  measured.set(look,body);return body;
}

// Rest space to the space of one joint. unit: the rig scales a limb of length 1.
export function bindings(look,lengths,unit=false,held=false){
  const body=anatomy(look),out={};
  const frame=(at,turn=new T.Quaternion())=>new T.Matrix4().compose(at,turn,one).invert();
  out.hips=out.torso=frame(body.joints.hips);
  out.head=frame(body.crown);
  for(const s of 'lr'){
    for(const name of ['thigh','shin','upper','fore']){
      const l=body.limbs[name+s];
      out[name+s]=frame(l.at,l.turn).premultiply(new T.Matrix4().makeScale(1,(unit?1:lengths[name])/l.length,1));
    }
    const l=body.limbs['fore'+s];
    // The hand keeps its size and hangs from the end of the sleeve.
    // held: the rig moves hand and sleeve as one piece.
    out['hand'+s]=frame(body.joints['hand'+s],l.turn);
    if(held)out['hand'+s].premultiply(new T.Matrix4().makeTranslation(0,-lengths.fore,0));
    out['foot'+s]=frame(body.joints['foot'+s]);
  }
  return BONES.map(name=>out[name]);
}

// Where the clothes end at a point of the chest or back, in torso space.
// Straps and packs lie on this surface instead of a fixed depth.
export function surface(look,x,y,front=true){
  const body=anatomy(look),g=decode(look,'hi'),h=body.hip,sign=front?1:-1;
  for(let r=.03;r<.2;r*=1.5){
    let z=-9;
    for(let i=0;i<g.count;i++){
      // Only cloth that faces this way: the other side of the chest is close by.
      if(g.kind[i]!==1||g.normal[i*3+2]*sign<.25)continue;
      const dx=g.position[i*3]-x,dy=g.position[i*3+1]-h-y;
      if(dx*dx+dy*dy<r*r)z=Math.max(z,sign*(g.position[i*3+2]-body.joints.hips.z));
    }
    if(z>0)return sign*z;
  }
  return sign*.11;
}

const decoded=new Map();
function decode(look,lod){
  const detail=lod==='hi'&&meta.detail?.looks[look];
  if(detail&&!detailView)return decode(look,'lo');
  const key=look+lod;
  if(decoded.has(key))return decoded.get(key);
  const [start,count,tail,size]=detail||meta.looks[look][lod],base=detail?0:4+head,step=meta.stride;
  const source=detail?detailView:view;
  const g={count,position:new Float32Array(count*3),normal:new Float32Array(count*3),uv:new Float32Array(count*2),
    joint:new Uint8Array(count*4),weight:new Uint8Array(count*4),kind:new Uint8Array(count),index:new Uint16Array(size)};
  const n=new T.Vector3();
  for(let i=0;i<count;i++){
    const o=base+start+i*step;
    for(let k=0;k<3;k++){
      g.position[i*3+k]=source.getInt16(o+k*2,true)/meta.scale;
      g.joint[i*4+k]=source.getUint8(o+12+k);g.weight[i*4+k]=source.getUint8(o+15+k);
    }
    const x=source.getInt8(o+6)/127,y=source.getInt8(o+7)/127,z=1-Math.abs(x)-Math.abs(y),t=Math.max(-z,0);
    n.set(x+(x>=0?-t:t),y+(y>=0?-t:t),z).normalize().toArray(g.normal,i*3);
    g.uv[i*2]=source.getUint16(o+8,true)/65535;g.uv[i*2+1]=source.getUint16(o+10,true)/65535;
    g.kind[i]=source.getUint8(o+18);
  }
  for(let i=0;i<size;i++)g.index[i]=source.getUint16(base+tail+i*2,true);
  decoded.set(key,g);return g;
}

// kind: 0 skin, 1 top, 2 trousers, 3 shirt under a jacket, 4 shoes, 5 hair, 6 eyes, 7 brows
const tags=[SKIN,FABRIC,FABRIC,FABRIC,0,HAIR,GLASS,HAIR];
// The pictures carry shading around this grey; a tint divides it out again.
const grey=[1,.40,.40,.36,.36,.31,1,.156];
// add: {position,color,surfaceData,joint} of rigid accessories in joint space.
export function dressed(look,options){
  const {lod='hi',top,trousers,shirt=0xe9e4d8,shoes=0xe8e6df,hair,capped=false,bind,add=null,remap=null}=options;
  const src=decode(look,lod),extra=add?add.position.length/3:0,total=src.count+extra;
  const position=new Float32Array(total*3),normal=new Float32Array(total*3),uv=new Float32Array(total*2),
    color=new Float32Array(total*3),surface=new Float32Array(total*2),joint=new Uint8Array(total*4),weight=new Uint8Array(total*4);
  position.set(src.position);normal.set(src.normal);uv.set(src.uv);joint.set(src.joint);weight.set(src.weight);
  const paint=[0xf3e3d9,top,trousers,shirt,shoes,hair,0xffffff,hair].map((c,k)=>new T.Color(c).multiplyScalar(1/grey[k]));
  for(let i=0;i<src.count;i++){
    const k=src.kind[i];
    paint[k].toArray(color,i*3);surface[i*2]=tags[k];surface[i*2+1]=1;
  }
  const crown=anatomy(look).crown.y,index=[];
  for(let i=0;i<src.index.length;i+=3){
    const a=src.index[i],b=src.index[i+1],c=src.index[i+2];
    // Under a hat or helmet only the hair below the brim is drawn.
    if(capped&&src.kind[a]===5&&Math.max(src.position[a*3+1],src.position[b*3+1],src.position[c*3+1])>crown+.024)continue;
    index.push(a,b,c);
  }
  const g=new T.BufferGeometry();
  if(add){
    const inverse=bind.map(m=>m.clone().invert()),v=new T.Vector3(),m3=inverse.map(m=>new T.Matrix3().getNormalMatrix(m));
    const local=new T.BufferGeometry();
    local.setAttribute('position',new T.Float32BufferAttribute(add.position,3));local.setIndex(add.index);local.computeVertexNormals();
    const n=local.attributes.normal;
    for(let i=0;i<extra;i++){
      const at=src.count+i,b=add.joint[i];
      v.fromArray(add.position,i*3).applyMatrix4(inverse[b]).toArray(position,at*3);
      v.fromBufferAttribute(n,i).applyMatrix3(m3[b]).normalize().toArray(normal,at*3);
      for(let k=0;k<3;k++)color[at*3+k]=add.color[i*3+k];
      surface[at*2]=add.surfaceData[i*2];surface[at*2+1]=add.surfaceData[i*2+1];
      uv[at*2]=WHITE[0];uv[at*2+1]=WHITE[1];joint[at*4]=b;weight[at*4]=255;
    }
    for(const i of add.index)index.push(i+src.count);
    local.dispose();
  }
  if(remap)for(let i=0;i<joint.length;i++)joint[i]=remap[joint[i]];
  for(const [name,array,size] of [['position',position,3],['normal',normal,3],['color',color,3],['surfaceData',surface,2],['uv',uv,2]])
    g.setAttribute(name,new T.BufferAttribute(array,size));
  g.setAttribute('skinIndex',new T.BufferAttribute(joint,4));
  g.setAttribute('skinWeight',new T.BufferAttribute(weight,4,true));
  g.setIndex(index);
  if(waiting&&lod==='hi'&&meta.detail.looks[look]){
    waiting.push(()=>{
      const full=dressed(look,options);
      g.dispose();
      g.index=full.index;g.attributes=full.attributes;
      g.boundingBox=g.boundingSphere=null;
    });
  }
  return g;
}

// joints[i] is the object that carries bone i. Their matrices are local to the
// figure, so neither the camera nor the shadow pass walks a bone tree.
export class PeopleSkeleton extends T.Skeleton{
  constructor(joints,bind){
    super(joints,bind);this.joints=joints;this.bind=bind;
  }
  update(){
    if(!this.joints)return;
    for(let i=0;i<this.joints.length;i++)
      product.multiplyMatrices(this.joints[i].matrix,this.bind[i]).toArray(this.boneMatrices,16*i);
    if(this.boneTexture)this.boneTexture.needsUpdate=true;
  }
}
const product=new T.Matrix4();
export function skinned(geometry,joints,bind){
  const mesh=new T.SkinnedMesh(geometry,peopleMaterial());
  mesh.bindMode=T.DetachedBindMode;
  mesh.bind(new PeopleSkeleton(joints,bind),new T.Matrix4());
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.25);
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}
