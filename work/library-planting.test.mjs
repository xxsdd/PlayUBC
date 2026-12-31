import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';

// Exercise the actual update loop and seasonal bindings without decoding images.
const bundle=buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:`
    export {gardenBeds} from './library-planting.js';
    export {TextureLoader,Texture,Group} from 'three';
  `},
  platform:'node',format:'cjs',bundle:true,write:false,loader:{'.png':'empty'},
  external:['./simulation.js','./campus-grounds.js','./surface23.js']
});
const width=1340,mask={width,flags:new Uint8Array(width*1680)};
const pixels=new Set();
for(let y=956;y<1000;y++)for(let x=210;x<270;x++){
  if(x<212&&y<958)continue;
  if(x>=246&&((x*17+y*3)%11<6))continue;
  pixels.add(y*width+x);
  mask.flags[y*width+x]=32;
}
async function garden(slow){
  let now=0,cover,resolve;
  const ready=new Promise(done=>{resolve=done});
  const stubs={
    './simulation.js':{ground:x=>10+Math.max(0,x+40)**2*.31},
    './campus-grounds.js':{plantingMask:()=>cover},
    './surface23.js':{surveyMaps:()=>({ready,color:new Texture(),relief:new Texture()})}
  };
  const mod={exports:{}};
  new Function('module','require','performance',bundle.outputFiles[0].text)(
    mod,id=>stubs[id],{now:()=>now+=slow?3:0});
  const {gardenBeds,TextureLoader,Texture,Group}=mod.exports;
  TextureLoader.prototype.load=()=>new Texture();
  const root=new Group(),update=gardenBeds(root);
  const eye={x:-40,z:-330};
  if(!slow)resolve(true);
  await new Promise(done=>setImmediate(done));
  update(eye);
  assert.equal(root.children.length,0);
  cover=mask;
  update(eye);
  assert.equal(root.children.length,0,'initialisation must not finish in one frame');
  // Allow the soil textures to resolve after plant placement begins.
  resolve(true);
  await new Promise(done=>setImmediate(done));
  for(let i=0;i<350;i++)update(eye);
  const count=root.children.length;
  update({x:500,z:500});
  assert.ok(root.children.every(m=>!m.visible));
  update(eye);
  assert.equal(root.children.length,count);
  assert.ok(root.children.every(m=>m.visible));
  return root.children;
}

test('library garden preserves 20 cm bed boundaries, terrain subdivision and seeded plants across frame budgets',async()=>{
  const normal=await garden(false),slow=await garden(true);
  function snapshot(items,soil){
    return items.filter(m=>Boolean(m.geometry.attributes.bedHeight)===soil)
      .map(m=>[m.instanceMatrix.array,m.instanceColor?.array,m.geometry.attributes.bedHeight?.array]);
  }
  assert.ok(snapshot(normal,false).length);
  for(const soil of [false,true])assert.deepEqual(snapshot(slow,soil),snapshot(normal,soil));
  const seen=new Set(),sizes=new Set();
  for(const [m] of snapshot(normal,true))for(let i=0;i<m.length;i+=16){
    const n=Math.round(m[i]*5);
    const x=Math.round((m[i+12]+86)*5-n/2),y=Math.round((m[i+14]+525)*5-n/2);
    sizes.add(n);
    if(x>=230&&x<246)assert.equal(n,1,'steeply curved terrain still subdivides');
    for(let u=x;u<x+n;u++)for(let v=y;v<y+n;v++){
      const id=v*width+u;
      assert.ok(!seen.has(id),'no overlapping tiles');
      seen.add(id);
    }
  }
  assert.deepEqual(sizes,new Set([1,2,4]));
  assert.deepEqual(seen,pixels);
});
