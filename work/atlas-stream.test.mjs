import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {Mesh,BoxGeometry,BufferAttribute} from 'three';

const source=buildSync({entryPoints:[fileURLToPath(new URL('./atlas-stream.js',import.meta.url))],
  write:false,bundle:true,format:'iife',globalName:'stream',loader:{'.json':'empty'}}).outputFiles[0].text;
for(const mobile of [true,false])test('trim scheduling and eviction on '+(mobile?'phone':'desktop'),()=>{
  const {stageTrim,streamTrim,streamStats}=runInNewContext(source+';stream',{AbortController,__ubcMobile:mobile});
  function trim(x,large=false){
    const g=new BoxGeometry(1,1,1).translate(x,0,0);
    if(large)g.setAttribute('extra',new BufferAttribute(new Float32Array(120000),1));
    return stageTrim(new Mesh(g));
  }
  const tick=(x,t,map=false)=>streamTrim({x,z:0},map,t);
  const distant=trim(mobile?76:136),huge=trim(18,true),near=trim(3);
  const set=Array.from({length:14},(_,i)=>trim(20+i));
  tick(0,1);
  assert.equal(near.mesh.visible,true);
  assert.equal(huge.mesh.visible,false);
  tick(0,1.01);
  assert.equal(huge.mesh.visible,true);
  assert.equal(streamStats().detailMeshes,2);
  tick(0,1.02);
  assert.equal(set.filter(r=>r.active).length,mobile?4:7);
  tick(0,1.03,true);
  assert.ok(set.every(r=>!r.mesh.visible));
  for(let i=0;i<5;i++)tick(0,1.04+i*.01);
  assert.ok(set.every(r=>r.mesh.visible));
  assert.equal(distant.active,false);
  tick(2,1.09);
  assert.equal(distant.active,true);
  tick(-800,1.10);
  assert.equal(streamStats().evictions,17);
  assert.equal(streamStats().detailTiles,0);
  tick(0,1.11);
  tick(-800,1.12);
  for(let i=0;i<8;i++)tick(-800,1.13+i*.01);
  assert.equal(streamStats().detailMeshes,0);
});
