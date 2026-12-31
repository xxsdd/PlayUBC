import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {transformSync} from 'esbuild';
import * as T from 'three';
import {positionAt} from './campus-sun.js';

// Exercise campusRenderer and Three's real PMREM generator. Skip unrelated
// browser services and stop at viewScope so only convolution draws are counted.
const source=readFileSync(new URL('./finish-render.js',import.meta.url),'utf8');
const mod={exports:{}},stubs={
  exterior:'',streamTrim(){},courtProbe(){},probeGrid:()=>({update(){}}),
  temporalResolve:()=>({reset(){}}),viewScope:()=>()=>{}
};
new Function('module','require',transformSync(source,{format:'cjs'}).code)(mod,id=>id==='three'?T:stubs);

function fixture(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),canvas=new EventTarget();
  const quality={active:'high'},start=Date.parse('2026-06-21T20:00:00Z');
  let target=null,draws=0;
  const render=mod.exports.campusRenderer({
    domElement:canvas,xr:{enabled:false},compile(){},render(){draws++},
    getRenderTarget:()=>target,setRenderTarget:t=>{target=t},
    getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0
  },scene,camera,null,quality);
  const sky={
    top:{value:new T.Color('#316fae')},horizon:{value:new T.Color('#bbd3e9')},
    sunDir:{value:new T.Vector3()},cloudCover:{value:.14},twilight:{value:0},sunOn:{value:1}
  };
  function tick(ms,night=0){
    sky.sunDir.value.copy(positionAt(start+ms));
    render(camera,night,ms/1000,sky);
    return scene.environment;
  }
  return {tick,canvas,sky,quality,draws:()=>draws};
}

test('solar drift accumulates against the last bake without rebuilding at every clock tick',()=>{
  const {tick,draws,quality}=fixture();
  const texture=tick(0),passes=draws();
  assert.ok(passes>0);
  assert.equal(texture.mapping,T.CubeUVReflectionMapping);
  assert.equal(texture.type,T.HalfFloatType);
  for(let ms=125;ms<=10000;ms+=125)tick(ms);
  assert.equal(draws(),passes);
  for(let ms=10125;ms<=60000;ms+=125)tick(ms);
  assert.ok(draws()>passes&&draws()<=4*passes);
  const before=draws();
  quality.active='eco';
  assert.equal(tick(60000),null);
  quality.active='high';
  assert.equal(tick(60000),texture);
  assert.equal(draws(),before);
  tick(3600000);
  assert.equal(draws(),before+passes);
});

test('gradual colour drift, weather changes and the first lit windows refresh reflections',()=>{
  const {tick,draws,sky}=fixture();
  tick(0);
  const passes=draws();
  for(let i=0;i<5;i++){
    sky.horizon.value.r+=.00045;
    tick(0);
    assert.equal(draws(),i<4?passes:2*passes);
  }
  sky.cloudCover.value=.99;
  tick(0);
  assert.equal(draws(),3*passes);
  tick(0,.0001);
  assert.equal(draws(),4*passes);
  tick(0,.0016);
  assert.equal(draws(),4*passes);
  tick(0,.003);
  assert.equal(draws(),5*passes);
});

test('day and night caches are independent and both regenerate after context restoration',()=>{
  const {tick,draws,sky,canvas}=fixture();
  const day=tick(0),passes=draws();
  sky.sunOn.value=0;
  const night=tick(43200000,1);
  assert.notEqual(day,night);
  assert.equal(tick(43300000,1),night);
  sky.sunOn.value=1;
  assert.equal(tick(0),day);
  assert.equal(draws(),2*passes);
  canvas.dispatchEvent(new Event('webglcontextlost'));
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  assert.notEqual(tick(0),day);
  sky.sunOn.value=0;
  assert.notEqual(tick(43200000,1),night);
  assert.equal(draws(),4*passes);
});
