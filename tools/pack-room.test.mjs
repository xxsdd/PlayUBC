import test from 'node:test';
import assert from 'node:assert/strict';
import {GLTFLoader} from '../work/scene-loader.js';
import {packRoom} from './pack-room.cjs';

// Two triangles meet at a UV seam. The origin matches exactly, whereas
// the two vertices at (1,1,0) sample different texels and must not weld.
function fixture(){
  const streams=[
    new Float32Array([0,0,0, 1,0,0, 1,1,0, 0,0,0, 1,1,0, 0,1,0]),
    new Float32Array([0,0, 1,0, 1,1, 0,0, 0,1, 0,0]),
    new Uint32Array([0,1,2,3,4,5])
  ];
  const bin=Buffer.concat(streams.map(a=>Buffer.from(a.buffer)));
  let byteOffset=0;
  const doc={
    asset:{version:'2.0'},scenes:[{nodes:[0]}],nodes:[{mesh:0}],
    meshes:[{primitives:[{attributes:{POSITION:0,TEXCOORD_0:1},indices:2}]}],
    buffers:[{byteLength:bin.length}],
    bufferViews:streams.map(({byteLength})=>{
      const view={buffer:0,byteOffset,byteLength};byteOffset+=byteLength;return view;
    }),
    accessors:[
      {bufferView:0,type:'VEC3',componentType:5126,count:6,min:[0,0,0],max:[1,1,0]},
      {bufferView:1,type:'VEC2',componentType:5126,count:6,min:[0,0],max:[1,1]},
      {bufferView:2,type:'SCALAR',componentType:5125,count:6,min:[0],max:[5]}
    ]
  };
  const json=JSON.stringify(doc),size=(json.length+3)&~3,header=Buffer.alloc(28+size,32);
  [0x46546c67,2,header.length+bin.length,size,0x4e4f534a].forEach((n,i)=>header.writeUInt32LE(n,4*i));
  header.write(json,20);
  header.writeUInt32LE(bin.length,20+size);header.writeUInt32LE(0x004e4942,24+size);
  return Buffer.concat([header,bin]);
}

test('room packing preserves triangle attributes and UV seams through Three',async()=>{
  const source=fixture(),packed=packRoom(source);
  assert.ok(packed.length<source.length);
  assert.deepEqual(packRoom(packed),packed);
  async function load(bytes){
    const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
    return scene.children[0].geometry;
  }
  const a=await load(source),b=await load(packed);
  assert.equal(b.attributes.position.count,5);
  assert.equal(b.index.count,a.index.count);
  for(const key of ['position','uv']){
    const from=a.attributes[key],to=b.attributes[key];
    for(let i=0;i<a.index.count;i++)for(let c=0;c<from.itemSize;c++)
      assert.equal(to.getComponent(b.index.getX(i),c),from.getComponent(a.index.getX(i),c));
  }
});
