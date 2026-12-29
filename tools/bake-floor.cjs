// Offline only. See docs/public-interiors.md. Run on validated local rooms.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const {createCanvas,ImageData}=require('@napi-rs/canvas');
const {read}=require('./scenes.cjs');
const {inspectGLB}=require('../work/scene-format.mjs');
const T=require('../work/node_modules/three');
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const base=path.resolve(__dirname,'../scenes');
function geometry(model,count,bounds){
  const data=new Float32Array(4+count*10);
  data.set(bounds);
  let p=4;
  const v=new T.Vector3(),matrix=new T.Matrix4();
  model.updateMatrixWorld(true);
  model.traverse(o=>{
    if(!o.isMesh||/^(Outdoor|Exterior) /i.test(o.material.name))return;
    const {index,attributes:{position}}=o.geometry;
    const count=index?.count??position.count;
    const glass=/^(outside|window glass|skyglass|sky|skylight|north glazing|tempered curtain wall|window light|panorama|window view)$/i.test(o.material.name)||
      (o.material.transparent&&o.material.opacity<=.2&&o.geometry.boundingBox?.getSize(v).y>2.5);
    for(let n=0;n<(o.isInstancedMesh?o.count:1);n++){
      if(o.isInstancedMesh){o.getMatrixAt(n,matrix);matrix.premultiply(o.matrixWorld)}
      else matrix.copy(o.matrixWorld);
      for(let j=0;j<count;j++){
        v.fromBufferAttribute(position,index?index.getX(j):j).applyMatrix4(matrix);
        data[p++]=v.x;data[p++]=v.y;data[p++]=v.z;
        if(j%3===2)data[p++]=glass?1:0;
      }
    }
  });
  if(p<=4||p>data.length||(p-4)%10)throw Error('Unexpected mesh topology');
  return data.subarray(0,p);
}
function pack(bytes,jpg){
  const end=20+bytes.readUInt32LE(12);
  const g=JSON.parse(bytes.subarray(20,end));
  const extras=g.scenes[0].extras??={};
  g.images??=[];g.textures??=[];
  let offset=bytes.length-end-8;
  if(extras.playubcFloor!==undefined){
    // The bake is always the final chunk. Refuse to overwrite other assets.
    if(extras.playubcFloor!==g.textures.length-1||g.textures.at(-1).source!==g.images.length-1||
       g.images.at(-1).bufferView!==g.bufferViews.length-1||g.images.at(-1).name!=='Floor visibility')throw Error('Re-export unbaked model first');
    g.textures.pop();g.images.pop();offset=g.bufferViews.pop().byteOffset;
  }
  const bufferView=g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:jpg.length})-1;
  const source=g.images.push({name:'Floor visibility',mimeType:'image/jpeg',bufferView})-1;
  extras.playubcFloor=g.textures.push({source})-1;
  const binSize=g.buffers[0].byteLength=(offset+jpg.length+3)&~3;
  const json=Buffer.from(JSON.stringify(g)),size=(json.length+3)&~3;
  const result=Buffer.alloc(28+size+binSize);
  result.fill(32,20,size+20);
  [0x46546c67,2,result.length,size,0x4e4f534a].forEach((x,i)=>result.writeUInt32LE(x,4*i));
  json.copy(result,20);
  result.writeUInt32LE(binSize,20+size);result.writeUInt32LE(0x004e4942,24+size);
  bytes.copy(result,28+size,end+8,end+8+offset);
  jpg.copy(result,28+size+offset);
  inspectGLB(result);
  return result;
}
async function main(){
  const [exe,...ids]=process.argv.slice(2);
  if(!exe||!ids.length)throw Error('Provide baker path and room names');
  const {GLTFLoader}=await import('../work/scene-loader.js');
  for(const id of ids){
    const {room}=read(id);
    const file=path.join(base,id,'room.glb'),bytes=fs.readFileSync(file);
    const {triangles}=inspectGLB(bytes);
    const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
    const corners=room.bounds.map((n,i)=>n+(i<2?-1:1));
    const mesh=geometry(scene,triangles,corners);
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ubc-bake-'));
    const src=path.join(dir,'faces.bin'),dst=path.join(dir,'pixels.bin');
    try{
      fs.writeFileSync(src,mesh);
      execFileSync(exe,[src,dst],{windowsHide:true});
      const pixels=new Uint8ClampedArray(fs.readFileSync(dst));
      const canvas=createCanvas(1024,1024);
      canvas.getContext('2d').putImageData(new ImageData(pixels,1024,1024),0,0);
      const jpeg=canvas.toBuffer('image/jpeg',93);
      const next=pack(bytes,jpeg);
      if(!bytes.equals(fs.readFileSync(file)))throw Error('Source changed during bake');
      fs.writeFileSync(file,next);
      console.log(id,Math.round(jpeg.length/1024)+' KiB');
    }finally{
      for(const f of [src,dst])fs.rmSync(f,{force:true});
      fs.rmdirSync(dir);
    }
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
