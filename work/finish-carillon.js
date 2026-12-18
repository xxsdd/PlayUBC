import * as T from 'three';
import asset from './finish-carillon.json';

// A narrow, synchronous glTF 2.0 reader for our single embedded Blender
// module. Exporter bakes transforms, coordinates are metres and Y up.
export function carillonModule(root){
  const data=Uint8Array.from(atob(asset),c=>c.charCodeAt(0));
  const header=new DataView(data.buffer);
  if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2)throw Error('Invalid clock asset');
  const end=20+header.getUint32(12,true);
  const gltf=JSON.parse(new TextDecoder().decode(data.subarray(20,end)));
  function attribute(i){
    const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView];
    const ArrayType=({5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array})[a.componentType];
    const components=a.type==='VEC3'?3:1;
    if(v.byteStride&&v.byteStride!==ArrayType.BYTES_PER_ELEMENT*components)throw Error('Unexpected clock stride');
    return new T.BufferAttribute(new ArrayType(data.buffer,end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*components),components);
  }
  const group=new T.Group();group.name='Ladner / carillon hardware';
  for(const part of gltf.meshes)for(const p of part.primitives){
    const {baseColorFactor:c,metallicFactor:metalness,roughnessFactor:roughness}=gltf.materials[p.material].pbrMetallicRoughness;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',attribute(p.attributes.POSITION));
    geometry.setAttribute('normal',attribute(p.attributes.NORMAL));geometry.setIndex(attribute(p.indices));
    const mat=new T.MeshStandardMaterial({color:new T.Color(...c.slice(0,3)),metalness,roughness});
    const mesh=new T.InstancedMesh(geometry,mat,4);
    for(let k=0;k<4;k++)mesh.setMatrixAt(k,new T.Matrix4().makeRotationY(k*Math.PI/2));
    mesh.computeBoundingSphere();group.add(mesh);
  }
  const lod=new T.LOD();
  lod.addLevel(group,0);lod.addLevel(new T.Group(),175,.09);
  root.add(lod);
}

