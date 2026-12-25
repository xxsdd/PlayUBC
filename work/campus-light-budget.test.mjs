import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {collectLocalLights,installLightLoops,installSunFilter} from './solar-depth.js';
import {registerStreetLight,updateStreetShadow} from './local-street-light.js';

test('day and night share a shader layout, with a single native street shadow',()=>{
  installLightLoops(T.ShaderChunk);
  assert.ok(installSunFilter(T.ShaderChunk));
  const code=T.ShaderChunk.lights_fragment_begin;
  installLightLoops(T.ShaderChunk);
  assert.equal(T.ShaderChunk.lights_fragment_begin,code);
  assert.match(code,/campusLamps/);
  assert.match(code,/ubcSun\(\)/);
  assert.match(T.ShaderChunk.shadowmap_pars_fragment,/min\(17,int\(shadowMapSize.x\)\)/);
  const scene=new T.Scene(),eye=new T.Vector3();
  const lights=Array.from({length:18},(_,i)=>i<10?
    new T.SpotLight(0xffddaa,80,22,1,.5):new T.PointLight(0xffffff,40,18));
  scene.add(...lights);
  for(let i=0;i<10;i++){
    lights[i].position.set(i*4,6,0);
    lights[i].target.position.set(i*4,0,0);
    registerStreetLight(scene,lights[i]);
  }
  const pack=collectLocalLights(scene);
  const rows=T.UniformsUtils.clone(T.ShaderLib.standard.uniforms).campusLamps.value;
  assert.equal(T.ShaderLib.lambert.uniforms.campusLamps.value,rows);
  for(const i of [0,4,8]){
    eye.x=i*4;
    updateStreetShadow(scene,eye,true,i);
    pack(true);
    assert.deepEqual(lights.filter(l=>l.layers.isEnabled(0)),[lights[i]]);
    assert.ok(lights[i].castShadow);
    assert.equal(rows[0]*4,rows.length);
    assert.deepEqual([...rows.slice(12,15)],[0,1,0]);
    assert.deepEqual([...rows.slice(-8,-4)],[40,40,40,-2]);
  }
  pack(false);
  assert.equal(rows[0],1);
});

test('unavailable lighting chunks leave the stock renderer untouched',()=>{
  const chunks={lights_fragment_begin:'// unsupported'};
  installLightLoops(chunks);
  assert.deepEqual(chunks,{lights_fragment_begin:'// unsupported'});
});
