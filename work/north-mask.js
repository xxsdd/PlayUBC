import {fitPhoneTexture} from './phone-textures.js';

// The survey is sampled at 20 cm on the CPU. Different consumers use slightly
// different edge thresholds. Keep their decisions independent, including the
// gap between a definite lawn and a pixel with no ground-cover override.
export const NO_GRASS=1, LAWN=2, MULCH=4, PAVED=8, LEAF_GRASS=16, BED=32, SLAB=64;

function classify(data,i){
  const r=data[i],g=data[i+1],b=data[i+2],a=data[i+3],sum=r+g+b;
  return (g+b>24||a<128?NO_GRASS:0) | (r>200?LAWN:0) |
    (a<58&&sum<23?MULCH:0) | (g>200?PAVED:0) | (r>=205?LEAF_GRASS:0) |
    (a<108&&sum<48?BED:0) | (g>=241&&a>=228?SLAB:0);
}

export function northFlags(mask,x,y){
  const p=y*mask.width+x;
  return mask.flags?mask.flags[p]:classify(mask.data,p*4);
}

// Both surveys arrive during play on a slow connection. Publish only a
// complete raster, but give input and rendering time between strips.
async function readSurvey(image,cover){
  const {width,height}=image;
  if(image.decode)await image.decode().catch(()=>{});
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=Math.min(128,height);
  try{
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx)return;
    const pixels=new Uint8Array(width*height);
    let start=performance.now();
    for(let y=0;y<height;y+=canvas.height){
      if(y&&performance.now()-start>=3){
        if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
        else await new Promise(resolve=>setTimeout(resolve,0));
        start=performance.now();
      }
      const h=Math.min(canvas.height,height-y);
      ctx.clearRect(0,0,width,h);
      ctx.drawImage(image,0,y,width,h,0,0,width,h);
      const {data}=ctx.getImageData(0,0,width,h);
      for(let i=0,p=y*width;i<data.length;i+=4)pixels[p++]=cover?classify(data,i):data[i];
    }
    return pixels;
  }finally{
    canvas.width=canvas.height=1;
  }
}

export async function readNorthMask(texture){
  const {image}=texture;
  const flags=await readSurvey(image,true);
  if(globalThis.__ubcMobile)fitPhoneTexture(texture,1024);
  if(flags)return {width:image.width,height:image.height,flags};
}

export async function readLandMask(image){
  const data=await readSurvey(image,false);
  if(data)return {width:image.width,height:image.height,data};
}
