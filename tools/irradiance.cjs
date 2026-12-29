// Offline interchange with bake-room.py. Only validated static rooms are read.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {root,read}=require('./scenes.cjs');
const {inspectGLB}=require('../work/scene-format.mjs');
const T=require('../work/node_modules/three');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');

function geometry(scene,triangles){
  const rows=new Float32Array(triangles*13);
  const matrix=new T.Matrix4(),p=new T.Vector3(),color=new T.Color(),paint=new T.Color();
  let offset=0,height=0;
  scene.updateMatrixWorld(true);
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const {index,attributes:a}=o.geometry,m=o.material;
    if(/^(Outdoor|Exterior) /i.test(m.name))return;
    const window=/^(outside|window glass|sky|skyglass|skylight|north glazing|inset daylight|tempered curtain wall|window light|panorama|lead|window view)$/i.test(m.name);
    const light=/^(light|shade|luminaire|lighting|ceiling lights?|lamp|wallwash.*)$/i.test(m.name);
    const emission=window?2:light?1:(m.emissive?.r||0)>.48?1:0;
    if(!emission&&m.transparent&&m.opacity<.35)return;
    for(let n=0;n<(o.isInstancedMesh?o.count:1);n++){
      if(o.isInstancedMesh){o.getMatrixAt(n,matrix);matrix.premultiply(o.matrixWorld)}
      else matrix.copy(o.matrixWorld);
      for(let j=0;j<(index?.count??a.position.count);j++){
        const k=index?index.getX(j):j;
        p.fromBufferAttribute(a.position,k).applyMatrix4(matrix);
        if(!Number.isFinite(p.x+p.y+p.z))throw Error('Invalid position in source GLB');
        height=Math.max(height,p.y);
        rows[offset++]=p.x;rows[offset++]=p.y;rows[offset++]=p.z;
        if(j%3===0)color.copy(m.color||paint);
        if(j%3===2){
          if(a.color)color.multiply(paint.fromBufferAttribute(a.color,k));
          if(![color.r,color.g,color.b].every(Number.isFinite))throw Error('Invalid surface colour');
          rows[offset++]=color.r;rows[offset++]=color.g;rows[offset++]=color.b;
          rows[offset++]=emission||(m.isMeshBasicMaterial&&Math.min(color.r,color.g,color.b)>.65?1:0);
        }
      }
    }
  });
  if(!offset)throw Error('Empty room geometry');
  return {pixels:rows.subarray(0,offset),height:Math.min(64,Math.max(3,Math.ceil(height)))};
}

// Keep the independently refreshable floor texture last. Only write into a
// room with our own, known trailing layout. Never discard other authors' data.
function embed(bytes,jpg,height){
  const end=20+bytes.readUInt32LE(12),g=JSON.parse(bytes.subarray(20,end));
  const extras=g.scenes[0].extras;
  function remove(index,name){
    if(index!==g.textures.length-1||g.textures.at(-1).source!==g.images.length-1||
       g.images.at(-1).bufferView!==g.bufferViews.length-1||g.images.at(-1).name!==name)
      throw Error('Unrecognized room texture layout');
    g.textures.pop();g.images.pop();
    return g.bufferViews.pop();
  }
  const floor=remove(extras.playubcFloor,'Floor visibility');
  const mask=bytes.subarray(end+8+floor.byteOffset,end+8+floor.byteOffset+floor.byteLength);
  const previous=extras.playubcIrradiance;
  let offset=previous?remove(previous.texture,'Room irradiance').byteOffset:floor.byteOffset;
  const chunks=[bytes.subarray(end+8,end+8+offset)];
  function add(name,data){
    const bufferView=g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length})-1;
    const source=g.images.push({name,mimeType:'image/jpeg',bufferView})-1;
    const pad=(4-data.length%4)%4;
    chunks.push(data,Buffer.alloc(pad));offset+=data.length+pad;
    return g.textures.push({source})-1;
  }
  extras.playubcIrradiance={texture:add('Room irradiance',jpg),height,version:1};
  extras.playubcFloor=add('Floor visibility',mask);
  g.buffers[0].byteLength=offset;
  const json=Buffer.from(JSON.stringify(g)),size=(json.length+3)&~3;
  const header=Buffer.alloc(28+size,32);
  [0x46546c67,2,header.length+offset,size,0x4e4f534a].forEach((n,i)=>header.writeUInt32LE(n,i*4));
  json.copy(header,20);header.writeUInt32LE(offset,size+20);header.writeUInt32LE(0x004e4942,size+24);
  const out=Buffer.concat([header,...chunks]);
  inspectGLB(out);
  return out;
}
async function run(){
  const [task,output,...selected]=process.argv.slice(2);
  if(!['prepare','pack'].includes(task)||!output)throw Error('Expected prepare|pack output [ids...]');
  const ids=selected.length?selected:fs.readdirSync(path.join(root,'scenes')).sort();
  fs.mkdirSync(output,{recursive:true});
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  const {GLTFLoader}=await import('../work/scene-loader.js');
  for(const id of ids){
    const {model,room,stats}=read(id);
    const target=path.join(output,id);
    if(task==='prepare'){
      const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(model).buffer,'');
      const {pixels,height}=geometry(scene,stats.triangles);
      fs.writeFileSync(target+'.bin',pixels);
      fs.writeFileSync(target+'.json',JSON.stringify({bounds:room.bounds,height,hash:digest(model)}));
      console.log(id, pixels.length/13,height);
    }else{
      const {createCanvas,ImageData}=require('@napi-rs/canvas');
      const config=JSON.parse(fs.readFileSync(target+'.json'));
      const raw=fs.readFileSync(target+'.rgba'),w=Math.sqrt(raw.length/24);
      if(w!==256)throw Error('Expected 64 samples per horizontal axis');
      const canvas=createCanvas(w,6*w);
      canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(raw),w,6*w),0,0);
      const out=embed(model,canvas.toBuffer('image/jpeg',95),config.height);
      const file=path.join(root,'scenes',id,'room.glb');
      if(out.equals(model))continue;
      if(digest(fs.readFileSync(file))!==config.hash)throw Error('Source changed since prepare: '+id);
      fs.writeFileSync(file,out);console.log(id,out.length-model.length);
    }
  }
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
module.exports={embed};
