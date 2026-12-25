import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {viewScope,wallShell} from './shader-warmup.js';
import {campusAmbience} from './campus-ambience.js';

test('nearby materials compile once per target and the original scene survives a jump',async()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.1,1200);
  const box=new T.BoxGeometry(),mat=new T.MeshStandardMaterial();
  const near=new T.Mesh(box,mat),far=new T.Mesh(box,mat),wall=new T.Mesh(box.clone(),mat);
  near.position.z=-8;far.position.z=-450;wall.position.z=-480;
  wall.name='Tower/wall';wall.geometry.setAttribute('finishType',new T.Float32BufferAttribute(new Float32Array(24),1));
  scene.add(near,far,wall);
  let target=null,compiled=[];
  const renderer={
    extensions:{has:()=>true},getRenderTarget:()=>target,setRenderTarget:v=>{target=v},
    compileAsync:async group=>{compiled.push(group.children.map(c=>c.material))}
  };
  const scope=viewScope(renderer,scene,camera);
  const hdr={};
  let draws=0;
  const draw=()=>{draws++;assert.equal(far.visible,false);assert.notEqual(wall.material,mat)};
  await scope(hdr,draw);
  assert.equal(draws,0);assert.equal(compiled[0].length,2);assert.equal(target,null);
  assert.equal(far.visible,true);assert.equal(wall.material,mat);
  scope(hdr,draw);assert.equal(draws,1);
  assert.throws(()=>scope(hdr,()=>{throw Error('GPU interrupted')}),/GPU interrupted/);
  assert.equal(scene.matrixWorldAutoUpdate,true);assert.equal(far.visible,true);assert.equal(wall.material,mat);
  camera.position.z=-440;await scope(hdr,draw);
  assert.deepEqual(compiled[1],[mat,mat]);
  await scope(null,draw);assert.equal(compiled.length,3);
});

test('the skyline keeps whole facade faces and shares the detailed vertex buffer',()=>{
  const g=new T.BufferGeometry(),points=[],indices=[];
  for(let i=0;i<220;i++){
    const k=points.length/3,w=i%2?.08:1;
    // One small triangle and a much larger one form a single tapered bay.
    points.push(i,0,0,i+w,0,0,i+w,.1,0,i,1,0);
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(indices);
  const lod=wallShell(g);
  assert.notEqual(lod,g);
  assert.equal(lod.attributes.position,g.attributes.position);
  assert.equal(g.index.count,1320);
  assert.deepEqual(Array.from(lod.index.array),indices.filter((_,i)=>i%12<6));
});

test('mobile jumps keep signs readable, then stream the original surface without pausing the render loop',async()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,1200);
  const g=new T.BoxGeometry(),m=new T.MeshStandardMaterial({color:0x356177,emissive:0x775533});
  const wall=new T.Mesh(g,m),sign=new T.Mesh(g,m.clone());
  wall.position.z=sign.position.z=-400;sign.name='Store/sign';scene.add(wall,sign);
  let target='saved',finish;
  const props=new Map(),calls=[];
  const renderer={extensions:{has:()=>true},getRenderTarget:()=>target,setRenderTarget:t=>{target=t},
    properties:{get:m=>props.get(m)||{}},
    compileAsync:group=>{
      calls.push(group.children.map(o=>o.material));
      return new Promise(ok=>{finish=()=>{props.set(m,{currentProgram:{}});ok()}});
    }};
  const scope=viewScope(renderer,scene,camera,true);
  const first=scope(null,()=>{});
  if(first){finish();await first;props.clear();calls.length=0}
  const original=sign.material;
  camera.position.z=-395;
  for(let i=0;i<5;i++){
    assert.equal(scope(null,()=>{
      assert.equal(sign.material,original);
      assert.ok(wall.material.isMeshLambertMaterial);
      assert.equal(wall.material.color.getHex(),m.color.getHex());
      assert.equal(wall.material.emissive.getHex(),m.emissive.getHex());
      return 'painted';
    }),'painted');
    assert.equal(target,'saved');assert.equal(wall.material,m);
    assert.equal(calls.length,i<3?0:1);
  }
  assert.deepEqual(calls,[[m]]);
  finish();await new Promise(ok=>setImmediate(ok));
  scope(null,()=>assert.equal(wall.material,m));
});

test('the outdoor mix uses one bank, respects night and only plays nearby bus arrivals',async()=>{
  const clips=[],loads=[];
  const node=()=>({connect:n=>n,gain:{setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){}},pan:{},playbackRate:{},start:(t,offset)=>clips.push(offset)});
  const ctx={currentTime:0,createGain:node,createStereoPanner:node,createBufferSource:node,decodeAudioData:async()=>({duration:34})};
  const run=campusAmbience(ctx,node(),async key=>loads.push(key));
  const p={p:[0,0],speed:0,yaw:0};
  const bus={stop:true,trip:{id:0},p:[31,2],dwell:15,remain:14.8};
  run(p,[bus],1,0,true);assert.deepEqual(loads,[]);
  run(p,[bus],1,0,false);
  await new Promise(ok=>setImmediate(ok));
  ctx.currentTime=1;run(p,[bus],1,0,false);assert.deepEqual(clips,[]);
  bus.p[0]=4;
  ctx.currentTime=2;run(p,[bus],1,0,false);
  ctx.currentTime=2.2;run(p,[bus],1,0,false);assert.deepEqual(clips,[29.05]);
  bus.remain=4;
  ctx.currentTime=10;run(p,[bus],0,3,false);
  assert.equal(clips.length,3);assert.ok(clips[1]<5&&clips[2]>15&&clips[2]<19);
  assert.deepEqual(loads,['life']);
});
