import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';

// Exercise the real building batch, including the existing cladding pass.
// Only image decoding is stubbed. No local server or WebGL context is needed.
const bundle=buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:`
    export {world} from './simulation.js';
    export {exchangeBuilder} from './exchange-mesh.js';
    export {lightingBudget,finishQuality,updateFinishQuality} from './lighting-budget.js';
    export {Scene,ShaderLib} from 'three';
  `},
  bundle:true,platform:'node',target:'node20',format:'cjs',write:false,
  loader:{'.png':'empty','.jpg':'empty','.bin':'binary'}
});
function harness(){
  const mod={exports:{}};
  const runtime={__ubcSurfaces23:Object.fromEntries(['oak','walnut','brick','metal'].map(id=>
    [id,{mean:[.4,.4,.4],512:['color','detail']}]))};
  const document={createElement:()=>({getContext:()=>({fillRect(){}})})};
  class Image{naturalWidth=512;naturalHeight=512;decode(){}}
  new Function('module','globalThis','document','Image',bundle.outputFiles[0].text)(mod,runtime,document,Image);
  const {Scene,ShaderLib,world,exchangeBuilder}=mod.exports;
  function build(id,phone=false){
    runtime.__ubcMobile=phone;
    const scene=new Scene(),site=world.buildings.find(b=>b[6]===id);
    const g=exchangeBuilder(scene,site);
    for(const [i,kind] of ['wood','brick','metal','steel'].entries())
      g.box([i*2,90,0],[2,3,.2],0x998877,kind);
    g.install();
    assert.equal(scene.children.length,1);
    const {material}=scene.children[0];
    const shader={...ShaderLib.standard,uniforms:{}};
    material.onBeforeCompile(shader);
    return {...shader,cacheKey:material.customProgramCacheKey()};
  }
  return {build,...mod.exports};
}

test('shared facade program binds the correct timber grain and existing PBR samplers',()=>{
  const {build}=harness();
  const oak=build('VBL10192'),walnut=build('VBL10139');
  assert.equal(oak.uniforms.woodStock.value,1);
  assert.equal(walnut.uniforms.woodStock.value,-1);
  assert.equal(oak.fragmentShader,walnut.fragmentShader);
  assert.equal(oak.cacheKey,walnut.cacheKey);
  assert.equal(Object.values(oak.uniforms).filter(u=>u.value?.isTexture).length,7);
  assert.match(oak.fragmentShader,/slope=slope\.yx/);
  assert.match(oak.fragmentShader,/rolledMetal/);
  assert.match(oak.fragmentShader,/edges27/);
  const chbe=build('VBL10062');
  assert.match(chbe.fragmentShader,/bool firedClay=false/);
  assert.notEqual(chbe.cacheKey,oak.cacheKey);
});

test('desktop quality follows the live budget without adding any phone wall shader code',()=>{
  const {build,lightingBudget,finishQuality,updateFinishQuality}=harness();
  const wall=build('VBL10192');
  assert.equal(wall.uniforms.facadeQuality,finishQuality);
  for(const [quality,economy,on] of [['eco',false,false],['balanced',false,false],['auto',false,false],
    ['high',false,true],['ultra',false,true],['high',true,false]]){
    Object.assign(lightingBudget,{quality,economy});
    updateFinishQuality();
    assert.equal(wall.uniforms.facadeQuality.value>.9,on);
  }
  const phone=build('VBL10192',true);
  assert.doesNotMatch(phone.fragmentShader,/facadeQuality|woodStock|rolledMetal|wall23_/);
  assert.equal(phone.uniforms.facadeQuality,undefined);
});
