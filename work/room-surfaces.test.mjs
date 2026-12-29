import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {addRoomSurfaces} from './room-surfaces.js';
import {roomVolume} from './room-finish.js';

test('lighting data needs a known version, texture and chamber height',()=>{
  const extras={playubcIrradiance:{version:1,texture:0,height:14}};
  const doc={scenes:[{extras}],images:[{mimeType:'image/jpeg',name:'Room irradiance'}],textures:[{source:0}]};
  const spec=extras.playubcIrradiance;
  assert.equal(roomVolume(doc),spec);
  for(const bad of [{height:NaN},{height:0},{height:65},{height:'14'},{texture:'0'},
    {texture:-1},{texture:2},{texture:.5},{version:2}]){
    extras.playubcIrradiance={...spec,...bad};
    assert.equal(roomVolume(doc),undefined);
  }
  extras.playubcIrradiance=spec;
  doc.images[0].name='Floor visibility';
  assert.equal(roomVolume(doc),undefined);
  assert.equal(roomVolume({}),undefined);
});

test('indoor detail tiles share by finish, preserving existing normal maps, lamps and glass',()=>{
  const model=new T.Group(),g=new T.BoxGeometry(),textures=new Set();
  const material=(name,props={})=>{
    const m=new T.MeshStandardMaterial({name,...props});
    model.add(new T.Mesh(g,m));return m;
  };
  const timber=material('oak'),veneer=material('maple'),floor=material('marble');
  const excluded=[material('lamp',{emissive:0xffffff}),material('wood',{normalMap:new T.Texture()}),
    material('stone',{transparent:true}),material('sky')];
  addRoomSurfaces(model,textures);
  assert.equal(textures.size,2);
  const compile=m=>{
    const shader={...T.ShaderLib.standard,uniforms:{}};
    m.onBeforeCompile(shader);
    assert.match(shader.fragmentShader,/roughnessFactor=clamp/);
    return shader.uniforms.roomGrain.value;
  };
  const wood=compile(timber);
  assert.equal(wood,compile(veneer));
  assert.ok(textures.has(wood));
  assert.notEqual(wood,compile(floor));
  for(const m of excluded)assert.equal(m.onBeforeCompile,T.Material.prototype.onBeforeCompile);
  for(const tex of textures)tex.dispose();
});
