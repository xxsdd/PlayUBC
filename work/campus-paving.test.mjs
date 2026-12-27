import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
import {CENTER} from './arena-rules.js';

// Record the actual inventory's world-space strokes without a WebGL context.
const bundle=buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:
    "export {updateRoadTile,roadTile} from './campus-road-detail.js';"+
    "export {installPaving} from './course-relief.js';export {Scene,Mesh} from 'three';"},
  target:'es2022',bundle:true,platform:'node',format:'cjs',write:false,
  loader:{'.png':'empty','.jpg':'empty','.bin':'binary'}
});
class Path {
  moveTo(){} lineTo(){} closePath(){}
}
function fixture(){
  const road={reads:[],joints:[],calls:0,paved:false};
  class Pen extends Path {
    setTransform(){} clearRect(){} fill(){}
    beginPath(){this.lines=[];}
    moveTo(x,z){this.lines.push([x,z]);}
    lineTo(x,z){this.lines.at(-1).push(x,z);}
    stroke(){
      road.calls++;
      if(this.strokeStyle.endsWith(',135,6)'))for(const p of this.lines){
        if(Math.abs(p[0]+605)<42&&Math.abs(p[1]-209)<42)road.joints.push(p.join(','));
      }
    }
    getImageData(x,z,w,h){
      const data=new Uint8ClampedArray(w*h*4);
      if(this.canvas===game.roadTile.value.image)road.reads.push([x,z,w,h]);
      else if(road.paved)data.fill(255);
      return {data};
    }
  }
  const doc={documentElement:{dataset:{}},createElement(){
    const pen=new Pen();
    return pen.canvas={getContext:()=>pen};
  }};
  const mod={exports:{}};
  new Function('module','document','location','Path2D',bundle.outputFiles[0].text)(mod,doc,{search:''},Path);
  const game=mod.exports;
  return Object.assign(road,game);
}

test('Geography road tile batches joints without moving them across tile boundaries',()=>{
  const r=fixture();
  r.updateRoadTile({x:-605,z:209},false);
  assert.ok(r.calls<900);
  const joints=r.joints.sort();
  assert.ok(joints.length>50);
  r.joints=[];
  r.updateRoadTile({x:-595,z:209},false);
  assert.equal(r.joints.length,0);
  r.updateRoadTile({x:-575,z:209},false);
  assert.deepEqual(r.joints.sort(),joints);
});

test('paving skips empty tiles and shares one aligned ink window per paved tile',()=>{
  const r=fixture(),scene=new r.Scene(),terrain=new r.Mesh();
  terrain.material.userData.groundReceiver=true;
  scene.add(terrain);
  r.installPaving(scene);
  r.updateRoadTile({x:-605,z:209},false);
  assert.equal(r.reads.length,0);
  r.paved=true;
  r.updateRoadTile({x:-575,z:209},false);
  for(const dx of [-20.99,20.99])for(const dz of [-20.99,20.99]){
    r.updateRoadTile({x:-576+dx,z:224+dz},false);
    assert.ok(scene.getObjectByName('Campus / draped stone courses').visible);
  }
  assert.deepEqual(r.reads,[[385,385,574,574]]);
  r.updateRoadTile({x:-605,z:209},false);
  assert.equal(r.reads.length,2);
});

test('central stadium swaps share one tile and keep paved edges in range',()=>{
  const r=fixture(),scene=new r.Scene(),terrain=new r.Mesh(),[cx,cz]=CENTER;
  terrain.material.userData.groundReceiver=true;
  scene.add(terrain);
  r.installPaving(scene);
  r.paved=true;
  const move=(dx,dz)=>r.updateRoadTile({x:cx+dx,z:cz+dz},false);
  move(0,28);
  const version=r.roadTile.value.version;
  move(0,-28);
  for(const dx of [-35.99,35.99])for(const dz of [-35.99,35.99]){
    move(dx,dz);
    assert.ok(scene.getObjectByName('Campus / draped stone courses').visible);
  }
  assert.equal(r.roadTile.value.version,version);
  assert.deepEqual(r.reads,[[280,280,784,784]]);
  move(37,0);
  move(35,0);
  assert.equal(r.roadTile.value.version,version+1);
  assert.deepEqual(r.reads[1],[385,385,574,574]);
  move(32,0);
  assert.equal(r.roadTile.value.version,version+2);
});
