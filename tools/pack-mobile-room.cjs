// Build-time only. Never overwrite the reviewed room or ship codecs to phones.
const assert=require('node:assert/strict');
const fromWork=require('node:module').createRequire(require.resolve('../work/package.json'));
const jpeg=fromWork('jpeg-js'),{PNG}=fromWork('pngjs');
const {inspectGLB}=require('../work/scene-format.mjs');
const {bakeIndex,roomVolume}=require('../work/room-finish.js');
const {decode,encode}=require('./pack-room.cjs');

// Box-filter in source pixel space, including fractional edges. Accumulate
// premultiplied colour so transparent leaf borders don't acquire a dark halo.
function resize(bytes,type){
  const png=type==='image/png';
  if(png){
    if(Math.max(bytes.readUInt32BE(16),bytes.readUInt32BE(20))<=512)return bytes;
    // Some Blender exports count the GLB alignment bytes after PNG's IEND.
    let n=bytes.length;
    while(n>bytes.length-3&&bytes[n-1]===0)n--;
    bytes=bytes.subarray(0,n);
  }
  const {data,width:w,height:h}=png?PNG.sync.read(bytes):jpeg.decode(bytes,{maxResolutionInMP:5});
  const scale=512/Math.max(w,h);
  if(scale>=1)return bytes;
  const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
  const out=Buffer.alloc(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const l=x*w/width,r=(x+1)*w/width,t=y*h/height,b=(y+1)*h/height;
    let red=0,green=0,blue=0,alpha=0;
    for(let j=Math.floor(t);j<b;j++)for(let i=Math.floor(l);i<r;i++){
      const p=(j*w+i)*4;
      const weight=(Math.min(i+1,r)-Math.max(i,l))*(Math.min(j+1,b)-Math.max(j,t))*data[p+3];
      red+=data[p]*weight;green+=data[p+1]*weight;blue+=data[p+2]*weight;alpha+=weight;
    }
    const p=(y*width+x)*4;
    if(alpha){
      out[p]=Math.round(red/alpha);out[p+1]=Math.round(green/alpha);out[p+2]=Math.round(blue/alpha);
      out[p+3]=Math.round(alpha/((r-l)*(b-t)));
    }
  }
  const image={data:out,width,height};
  return png?PNG.sync.write(image):jpeg.encode(image,85).data;
}

function compact(items,removed){
  const map=[],kept=[];
  items.forEach((item,i)=>{
    if(!removed.has(i)){map[i]=kept.length;kept.push(item)}
  });
  return {kept,map};
}

function packMobileRoom(bytes){
  const before=inspectGLB(bytes);
  const {g,views}=decode(bytes);
  if(!g.images?.length)return bytes;
  const removed=new Set([bakeIndex(g),roomVolume(g)?.texture].filter(Number.isInteger));
  if(removed.size){
    const extras=g.scenes[0].extras;
    delete extras.playubcFloor;delete extras.playubcIrradiance;
    // Some venues append garden and water textures *after* the lightmaps.
    // Preserve all material bindings, including those in glTF extensions.
    const bindings=[];
    function collect(obj){
      for(const [key,value] of Object.entries(obj)){
        if(!value||typeof value!=='object'||key==='extras')continue;
        if(key.endsWith('Texture')&&Number.isInteger(value.index)){
          bindings.push(value);removed.delete(value.index);
        }else collect(value);
      }
    }
    collect(g.materials||[]);
    const images=new Set([...removed].map(i=>g.textures[i].source));
    const textures=compact(g.textures,removed);
    g.textures=textures.kept;
    for(const binding of bindings)binding.index=textures.map[binding.index];
    for(const texture of g.textures)images.delete(texture.source);
    const drop=new Set([...images].map(i=>g.images[i].bufferView));
    const sources=compact(g.images,images);
    g.images=sources.kept;
    for(const texture of g.textures)texture.source=sources.map[texture.source];
    const refs=[...g.accessors,...g.images];
    for(const ref of refs)drop.delete(ref.bufferView);
    const buffers=compact(g.bufferViews,drop);
    g.bufferViews=buffers.kept;
    for(const ref of refs)ref.bufferView=buffers.map[ref.bufferView];
    for(const index of [...drop].sort((a,b)=>b-a))views.splice(index,1);
    if(!g.images.length)delete g.images;
    if(!g.textures.length)delete g.textures;
  }
  const occupied=new Set(g.accessors.map(a=>a.bufferView));
  for(const {bufferView:i,mimeType} of g.images||[]){
    if(occupied.has(i))continue;
    views[i]=resize(views[i],mimeType);
    occupied.add(i);
  }
  const out=encode({g,views}),after=inspectGLB(out);
  assert.ok(after.pixels<=before.pixels);
  assert.deepEqual({...after,pixels:before.pixels},before);
  return out;
}
module.exports={packMobileRoom};
