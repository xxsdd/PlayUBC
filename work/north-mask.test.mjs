import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {RedFormat} from 'three';
import {tideField} from './shore-tide.js';
import {northFlags,readNorthMask,readLandMask,NO_GRASS,LAWN,MULCH,PAVED,LEAF_GRASS,BED,SLAB} from './north-mask.js';

function fixture(t){
  const canvases=[],reads=[];
  globalThis.document={createElement:()=>{
    const canvas={getContext:()=>ctx};
    let start=0,source,clear;
    const ctx={
      clearRect(...args){clear=args},
      drawImage(image,...args){
        source=image;
        if(args.length===8){
          const [x,y,w,h]=args;
          assert.deepEqual(clear,[0,0,w,h]);clear=null;
          assert.deepEqual(args,[0,y,image.width,h,0,0,w,h]);
          assert.equal(x,0);
          start=y;
        }else if(args.length===4){
          assert.deepEqual(args,[0,0,canvas.width,canvas.height]);
        }else assert.deepEqual(args,[0,0]);
      },
      getImageData(x,y,width,height){
        assert.equal(width,source.width);
        assert.ok(width<=canvas.width&&height<=canvas.height);
        reads.push([start,height]);
        return {width,height,data:source.data.slice(start*width*4,(start+height)*width*4)};
      }
    };
    canvases.push(canvas);
    return canvas;
  }};
  t.after(()=>{delete globalThis.document;delete globalThis.__ubcMobile});
  return {canvases,reads};
}

test('land survey keeps exact red IDs in source order across unaligned rows and partial strips',async t=>{
  const {reads,canvases}=fixture(t);
  const width=113,height=265;
  const data=Uint8ClampedArray.from({length:width*height*4},(_,i)=>i%251);
  const pack=await readLandMask({width,height,data});
  assert.deepEqual(reads,[[0,128],[128,128],[256,9]]);
  assert.equal(pack.width,width);assert.equal(pack.height,height);
  assert.deepEqual(pack.data,Uint8Array.from(data.filter((_,i)=>i%4===0)));
  assert.equal(canvases[0].height,1);
});

test('north survey keeps every original grass, bed, litter and paving cutoff across strip boundaries',async t=>{
  const {reads}=fixture(t);
  const pixels=[];
  for(const a of [0,57,58,107,108,127,128,227,228,255])
    for(const r of [0,22,23,47,48,200,201,204,205,255])
      for(const g of [0,1,24,25,200,201,240,241,255])
        for(const b of [0,1,22,23,24,25,47,48,255])pixels.push(r,g,b,a);
  const image={width:27,height:300,data:new Uint8ClampedArray(pixels)},texture={image};
  const full=await readNorthMask(texture);
  assert.equal(texture.image,image);
  globalThis.__ubcMobile=true;
  const compact=await readNorthMask(texture);
  const strips=[[0,128],[128,128],[256,44]];
  assert.deepEqual(reads,[...strips,...strips]);
  assert.equal(full.flags.byteLength,pixels.length/4);
  assert.equal(compact.flags.byteLength,pixels.length/4);
  assert.equal(compact.data,undefined);
  for(let p=0;p<compact.flags.length;p++){
    const x=p%27,y=Math.floor(p/27),i=p*4;
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2],a=pixels[i+3];
    const f=northFlags(compact,x,y);
    assert.equal(f,northFlags(full,x,y));
    assert.equal(f,northFlags(image,x,y));
    assert.equal(f&NO_GRASS?false:f&LAWN?true:undefined,g+b>24||a<128?false:r>200?true:undefined);
    assert.equal(Boolean(f&MULCH),a<58&&r+g+b<23);
    assert.equal(Boolean(f&BED),a<108&&r+g+b<48);
    assert.equal(Boolean(f&PAVED),g>200);
    assert.equal(Boolean(f&LEAF_GRASS),r>=205);
    assert.equal(Boolean(f&SLAB),!(g<241||a<228));
  }
});

test('mobile separates the original 20 cm mask from the downsized GPU image',async t=>{
  const {reads,canvases}=fixture(t);
  globalThis.__ubcMobile=true;
  const png=readFileSync(new URL('./north-cover.png',import.meta.url));
  const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
  const data=new Uint8ClampedArray(width*height*4);
  data.set([0,255,0,255],data.length-4);
  const texture={image:{width,height,data}};
  const mask=await readNorthMask(texture);
  assert.deepEqual([mask.width,mask.height],[1340,2710]);
  assert.equal(mask.flags.byteLength,width*height);
  assert.ok(northFlags(mask,width-1,height-1)&SLAB);
  assert.ok(reads.every(([,h])=>h<=128));
  assert.equal(reads.reduce((a,[,h])=>a+h,0),height);
  assert.deepEqual([canvases[0].width,canvases[0].height],[1,1]);
  assert.deepEqual([texture.image.width,texture.image.height],[506,1024]);
});

test('phone tide grid retains the surveyed shoreline and texel centres at common sample points',t=>{
  const {terrain}=JSON.parse(readFileSync(new URL('./world.json',import.meta.url),'utf8'));
  const full=tideField(terrain);
  globalThis.__ubcMobile=true;
  t.after(()=>{delete globalThis.__ubcMobile});
  const phone=tideField(terrain);
  const a=full.tidalMap.value.image,b=phone.tidalMap.value.image;
  assert.equal(phone.tidalMap.value.format,RedFormat);
  assert.deepEqual([a.width,a.height,b.width,b.height],[1377,1745,689,873]);
  assert.deepEqual(phone.tidalBounds.value.toArray(),[terrain.x-2.5,terrain.z-2.5,b.width*5,b.height*5]);
  for(let y=0;y<b.height;y++)for(let x=0;x<b.width;x++)
    assert.equal(b.data[y*b.width+x],a.data[2*y*a.width+2*x]);
});
