import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';

// Real tree inventory and terrain, with a solid lawn mask and no WebGL.
const bundle=buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:
    "export {campusTrees} from './campus-trees.js';export {lightingBudget} from './lighting-budget.js';"+
    "export {turfMaterial,nearbyBlades} from './turf.js';export {Scene,Vector3,TextureLoader,MeshStandardMaterial} from 'three';"},
  bundle:true,platform:'node',format:'cjs',write:false,loader:{'.png':'empty','.jpg':'empty','.bin':'binary'}
});
const pen=new Proxy({getImageData:()=>({data:[255,0,0,255]})},{get:(o,k)=>o[k]??(()=>pen)});
const doc={documentElement:{dataset:{previewDate:'2026-06-15'}},
  createElement:()=>({getContext:()=>pen}),createElementNS:()=>({addEventListener(){}})};
const mod={exports:{}};
new Function('module','document','location',bundle.outputFiles[0].text)(mod,doc,{search:''});
const {campusTrees,lightingBudget,Scene,Vector3,TextureLoader,MeshStandardMaterial,turfMaterial,nearbyBlades}=mod.exports;

test('Geography keeps tree coverage and switches detail under sustained pressure',()=>{
  const scene=new Scene(),eye=new Vector3(-610,85,108),batches=[];
  const update=campusTrees(scene,{add:meshes=>batches.push(meshes)});
  function measure(pressure){
    lightingBudget.pressure=pressure;
    update(eye,false);
    let triangles=0,trees=0;
    for(const group of batches){
      trees+=group[0].count;
      for(const m of group){
        triangles+=m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
        if(!m.count)continue;
        for(const a of [m.instanceMatrix,m.instanceColor,...Object.values(m.geometry.attributes).filter(a=>a.isInstancedBufferAttribute)]){
          assert.deepEqual(a.updateRanges,[{start:0,count:m.count*a.itemSize}]);
        }
      }
    }
    return {triangles,trees};
  }
  const full=measure(0),light=measure(2);
  assert.ok(full.trees>1000);
  assert.equal(light.trees,full.trees);
  assert.ok(light.triangles<full.triangles*.93);
  assert.deepEqual(measure(0),full);
});

test('recycled lawn patches reproduce the same roots and terrain normals after travel',async()=>{
  TextureLoader.prototype.loadAsync=async()=>({image:{width:1,height:1}});
  turfMaterial(new MeshStandardMaterial());
  await new Promise(resolve=>setImmediate(resolve));
  lightingBudget.quality='high';
  const scene=new Scene(),eye=new Vector3(-610,85,108),update=nearbyBlades(scene);
  const capture=()=>scene.children.map(m=>m.instanceMatrix.array.slice(0,m.count*16));
  update(eye,false);
  const initial=capture();
  assert.ok(initial[0].length>0);
  for(const x of [450,10,300,-610])update(eye.setX(x),false);
  assert.ok(capture()[0].length<initial[0].length);
  for(let i=0;i<4;i++)update(eye,false);
  assert.deepEqual(capture(),initial);
});
