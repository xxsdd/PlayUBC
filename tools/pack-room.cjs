// Lossless shipping pass for the static rooms. Run node tools/pack-room.cjs
// to measure, or add --write to replace only smaller, checked GLBs.
// Preserve glTF ordering (including the two texture indices in scene extras)
// and preserve trailing floor and irradiance views for the offline bakers.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {inspectGLB}=require('../work/scene-format.mjs');

const align=n=>(n+3)&~3;
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
const types={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const size=a=>widths[a.type]*types[a.componentType]?.BYTES_PER_ELEMENT;

function decode(bytes){
  const end=20+bytes.readUInt32LE(12),g=JSON.parse(bytes.subarray(20,end)),bin=bytes.subarray(end+8);
  const views=g.bufferViews.map(({byteOffset=0,byteLength})=>bin.subarray(byteOffset,byteOffset+byteLength));
  return {g,views};
}

function updateRange(a,values){
  if(!a.min&&!a.max)return;
  const width=widths[a.type];
  const lo=Array(width).fill(Infinity),hi=Array(width).fill(-Infinity);
  values.forEach((v,i)=>{
    const n=i%width;
    lo[n]=Math.min(lo[n],v);
    hi[n]=Math.max(hi[n],v);
  });
  if(a.min)a.min=lo;
  if(a.max)a.max=hi;
}

function optimise({g,views}){
  // Only repack privately owned dense streams. Leave shared, interleaved
  // or instanced data intact, including the foliage and its alpha cutout.
  const refs=new Map(),owners=new Map();
  const count=(map,i)=>map.set(i,(map.get(i)||0)+1);
  const primitives=g.meshes.flatMap(m=>m.primitives);
  for(const a of g.accessors)count(owners,a.bufferView);
  for(const im of g.images||[])count(owners,im.bufferView);
  for(const n of g.nodes)
    for(const i of Object.values(n.extensions?.EXT_mesh_gpu_instancing?.attributes||{}))count(refs,i);
  for(const p of primitives)
    for(const i of [p.indices,...Object.values(p.attributes)])count(refs,i);
  const privateStream=i=>{
    const a=g.accessors[i],v=a.bufferView;
    return refs.get(i)===1&&owners.get(v)===1&&!a.byteOffset&&
      (g.bufferViews[v].byteStride??size(a))===size(a)&&views[v].length===a.count*size(a);
  };
  const array=a=>{
    const v=views[a.bufferView];
    return new types[a.componentType](v.buffer,v.byteOffset,a.count*widths[a.type]);
  };
  const replace=(a,type,values)=>{
    views[a.bufferView]=Buffer.from(values.buffer,values.byteOffset,values.byteLength);
    a.componentType=type;
    if(g.bufferViews[a.bufferView].byteStride)g.bufferViews[a.bufferView].byteStride=size(a);
    updateRange(a,values);
  };
  for(const p of primitives){
    const ids=Object.values(p.attributes);
    if(p.indices===undefined||![...ids,p.indices].every(privateStream))continue;
    const ix=g.accessors[p.indices],index=array(ix);
    const attrs=ids.map(i=>g.accessors[i]),n=attrs[0].count;
    if(ix.type!=='SCALAR'||![5121,5123,5125].includes(ix.componentType)||attrs.some(a=>a.count!==n))continue;
    assert(index.every(i=>i<n),'Out of bounds triangle index');

    // Welding compares the full corner, not just XYZ. Hard edges, UV seams,
    // per-face shading, triangle order and winding must all survive.
    const remap=new Uint32Array(n),seen=new Map(),unique=[];
    const streams=attrs.map(a=>({src:views[a.bufferView],step:size(a)}));
    for(let i=0;i<n;i++){
      let key='';
      for(const {src,step} of streams)key+=src.toString('latin1',i*step,(i+1)*step);
      if(!seen.has(key)){
        seen.set(key,unique.length);
        unique.push(i);
      }
      remap[i]=seen.get(key);
    }
    if(unique.length<n){
      for(const a of attrs){
        const src=views[a.bufferView],step=size(a),dst=Buffer.alloc(unique.length*step);
        unique.forEach((i,j)=>src.copy(dst,j*step,i*step,i*step+step));
        views[a.bufferView]=dst;
        a.count=unique.length;
      }
    }
    // Max unsigned value is reserved for primitive restart.
    const kind=unique.length<=255?5121:unique.length<=65535?5123:5125;
    if(unique.length<n||kind<ix.componentType)replace(ix,kind,types[kind].from(index,i=>remap[i]));

    // A normalized unsigned short pair is a core glTF UV with 4-byte
    // alignment. Keep floats unless the values round-trip exactly.
    for(const [key,i] of Object.entries(p.attributes)){
      const a=g.accessors[i];
      if(!key.startsWith('TEXCOORD_')||a.type!=='VEC2'||a.componentType!==5126)continue;
      const uv=array(a);
      if(!uv.every(v=>v>=0&&v<=1&&Object.is(Math.fround(Math.round(v*65535)/65535),v)))continue;
      replace(a,5123,Uint16Array.from(uv,v=>Math.round(v*65535)));
      a.normalized=true;
    }
  }
}

function encode({g,views}){
  const images=new Set((g.images||[]).map(i=>i.bufferView));
  // A row of four posts and a row of twelve often have identical index
  // prefixes. Keep independent glTF views, sharing just the aligned bytes.
  const format=g.bufferViews.map(()=>null);
  for(const a of g.accessors)format[a.bufferView]=a.type+'/'+a.componentType;
  const order=views.map((_,i)=>i).filter(i=>!images.has(i)).sort((a,b)=>views[b].length-views[a].length);
  const blocks=[];
  let offset=0;
  for(const i of [...order,...images]){
    const data=views[i],v=g.bufferViews[i];
    v.byteLength=data.length;
    let start;
    if(!images.has(i)&&format[i])for(const block of blocks){
      if(format[i]!==block.format)continue;
      const k=block.data.indexOf(data);
      if(k>=0&&k%4===0){start=block.at+k;break}
    }
    v.byteOffset=start??offset;
    if(start!==undefined)continue;
    blocks.push({at:offset,data,format:format[i]});
    offset+=align(data.length);
  }
  g.buffers[0].byteLength=offset;
  const json=Buffer.from(JSON.stringify(g)),n=align(json.length),out=Buffer.alloc(28+n+offset);
  [0x46546c67,2,out.length,n,0x4e4f534a].forEach((x,i)=>out.writeUInt32LE(x,i*4));
  json.copy(out,20);
  out.fill(32,20+json.length,20+n);
  out.writeUInt32LE(offset,n+20);
  out.writeUInt32LE(0x004e4942,n+24);
  for(const {at,data} of blocks)data.copy(out,n+28+at);
  return out;
}

function packRoom(bytes){
  const before=inspectGLB(bytes);
  const room=decode(bytes);
  optimise(room);
  const result=encode(room);
  assert.deepEqual(inspectGLB(result),before);
  return result.length<bytes.length?result:bytes;
}
module.exports={packRoom,decode,encode};
if(require.main===module){
  const {read,dir}=require('./scenes.cjs');
  const write=process.argv.includes('--write');
  let saved=0;
  for(const id of require('./tour-rooms.json')){
    const {model}=read(id),packed=packRoom(model);
    console.log(id,model.length,packed.length,model.length-packed.length);
    if(write&&packed.length<model.length)fs.writeFileSync(path.join(dir,id,'room.glb'),packed);
    saved+=model.length-packed.length;
  }
  console.log('Bytes saved',saved);
}
