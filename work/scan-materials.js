// The material scans use the existing streetTex and pavingTex texture units.
// Four grayscale planes share a JPEG container, then a single RGBA upload.
// R,B = tangent normal x,y. G = encoded luma. A = linear roughness.
// See bake-scan-materials.py and scan-materials.json for provenance and sizing.
import * as T from 'three';
import road from './scan-road.jpg';
import paving from './scan-paving.jpg';
import brick from './scan-brick.jpg';
import manifest from './scan-materials.json';

const sources={
  road:[road,'asphalt_04'],paving:[paving,'concrete_pavement'],brick:[brick,'brick_wall_001']
};
const loaded=new Map();
// This function is also serialized into a worker, so all inputs are explicit.
async function unpackScan(image,tile,n,mid,sliced){
  if(image.width!==2*n||image.height!==2*n)throw Error('Invalid surface pack');
  const packed=new Uint8Array(n*n*4),rows=sliced?Math.min(n,128):n;
  tile.width=n;tile.height=rows;
  const read=tile.getContext('2d',{willReadFrequently:true});
  let start=performance.now();
  for(let c=0;c<4;c++)for(let top=0;top<n;top+=rows){
    if(sliced&&performance.now()-start>=2.5){
      if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
      else await new Promise(resolve=>setTimeout(resolve,0));
      start=performance.now();
    }
    const count=Math.min(rows,n-top);
    read.drawImage(image,(c&1)*n,(c>>1)*n+top,n,count,0,0,n,count);
    const plane=read.getImageData(0,0,n,count).data;
    // The source is stored top-left. Reverse rows once for GL UV space.
    for(let y=0;y<count;y++){
      let a=y*n*4,b=(n-top-y-1)*n*4+c;
      for(let x=0;x<n;x++,a+=4,b+=4){
        packed[b]=c===3?Math.min(255,Math.max(0,mid+((plane[a]-128+2)>>2))):plane[a];
      }
    }
  }
  tile.width=tile.height=1;
  return packed;
}
async function scanWorker(unpack,{url,n,mid}){
  try{
    const response=await fetch(url);
    if(!response.ok)throw Error();
    const image=await createImageBitmap(await response.blob());
    const data=await unpack(image,new OffscreenCanvas(n,n),n,mid,false);
    image.close();
    postMessage(data,[data.buffer]);
  }catch{postMessage(null)}
}
async function packedScan(uri,n,mid){
  // Reading a decoded image can still flush the renderer's command queue.
  // Isolate both JPEG decoding and the readback, transferring only the result.
  if(!globalThis.__ubcMobile&&globalThis.Worker&&globalThis.OffscreenCanvas&&uri.startsWith('/game/')){
    let worker,src,timeout;
    try{
      const code='onmessage=e=>('+scanWorker.toString()+')('+unpackScan.toString()+',e.data)';
      src=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      worker=new Worker(src);
      const data=await new Promise(resolve=>{
        timeout=setTimeout(()=>resolve(null),30000);
        worker.onmessage=e=>resolve(e.data);
        worker.onerror=e=>{e.preventDefault();resolve(null)};
        worker.postMessage({url:new URL(uri,location.href).href,n,mid});
      });
      if(data?.length===n*n*4)return data;
    }catch{}finally{
      clearTimeout(timeout);worker?.terminate();if(src)URL.revokeObjectURL(src);
    }
  }
  const image=await new T.ImageLoader().loadAsync(uri);
  try{await image.decode?.()}catch{} // A loaded image is still drawable on older browsers.
  return unpackScan(image,document.createElement('canvas'),n,mid,true);
}
export function materialScan(kind){
  if(loaded.has(kind))return loaded.get(kind);
  const [uri,asset]=sources[kind];
  const {size:n,roughnessPivot:mid,luminanceMean}=manifest.sources[asset].bake;
  const pixels=new Uint8Array(n*n*4);
  for(let j=0;j<pixels.length;j+=4){
    pixels[j]=128;pixels[j+1]=Math.round(luminanceMean);pixels[j+2]=128;pixels[j+3]=mid;
  }
  const tex=new T.DataTexture(pixels,n,n);
  tex.name='Campus surfaces / '+asset;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=6;
  tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  loaded.set(kind,tex);
  // Server-side geometry inspection omits image data. Retain the neutral
  // plane there, but fail fast in any browser that received a bad bundle.
  if(typeof window==='undefined'&&typeof uri!=='string')return tex;
  packedScan(uri,n,mid).then(packed=>{
    tex.image.data=packed;
    tex.needsUpdate=true;
  }).catch(e=>console.warn('Surface scan unavailable',asset,e));
  return tex;
}
