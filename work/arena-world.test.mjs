import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Scene,PerspectiveCamera,Raycaster,Vector3} from 'three';
import {arenaWorld} from './arena-world.js';
import {CENTER,WALLS,floorAt,WATCH} from './arena-rules.js';

const [x,z]=CENTER;
function setup(t){
  const noop=()=>{};
  const ctx={beginPath:noop,ellipse:noop,fill:noop,moveTo:noop,lineTo:noop,quadraticCurveTo:noop};
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{delete globalThis.document});
  const scene=new Scene(),camera=new PerspectiveCamera();
  camera.position.set(x,83,z);
  const arena=arenaWorld(scene);
  const draw=time=>arena.draw({time,camera,third:true,id:'self'});
  draw(0);
  const stage=scene.getObjectByName('Stadium arena');
  scene.updateMatrixWorld();
  return {draw,arena,stage,camera};
}

test('the sculpted cover is continuous across the playable width of all sixteen room walls',t=>{
  const {stage}=setup(t);
  const ray=new Raycaster();
  for(const [i,b] of WALLS.entries()){
    const rock=stage.getObjectByName('Stadium cover '+i);
    const length=Math.max(b.w,b.d);
    assert.ok(rock?.geometry.index);
    assert.equal(rock.position.y,floorAt(b.x,b.z));
    for(const y of [.11,.9,1.58,b.h-.26]){
      for(let j=0;j<=80;j++){
        const u=(j/80-.5)*(length-.04);
        const origin=new Vector3(u,y,1).applyMatrix4(rock.matrixWorld);
        const normal=new Vector3(0,0,-1).applyQuaternion(rock.quaternion);
        ray.set(origin,normal);
        assert.ok(ray.intersectObject(rock).length,'gap on wall '+i+' at '+u+', '+y);
      }
    }
  }
});

test('the fire trail follows the aim on both axes and expires independently of the jets',t=>{
  const {arena,stage,draw}=setup(t);
  const floor=stage.children.find(c=>c.geometry?.attributes.stamp).geometry;
  const jets=stage.children.find(c=>c.geometry?.attributes.motion);
  const base=floor.instanceCount;
  arena.effect({kind:'flame',time:0,from:[x,82,z],to:[x-6,82,z+8]});
  draw(.28);assert.ok(jets.visible);
  draw(1.2);assert.ok(!jets.visible);
  assert.equal(floor.instanceCount,base+1);
  const {stamp,shine}=floor.attributes;
  assert.deepEqual([stamp.getX(base),stamp.getY(base),stamp.getZ(base)],[x-3,z+4,5]);
  assert.ok(Math.abs(shine.getY(base)+.6)<1e-5&&Math.abs(shine.getZ(base)-.8)<1e-5);
  draw(1.8);assert.equal(floor.instanceCount,base);
});

test('one grounded snow burst per cast, including when both echoes are present',t=>{
  const {arena,stage,draw,camera}=setup(t);
  const floor=stage.children.find(c=>c.geometry?.attributes.stamp).geometry;
  const base=floor.instanceCount;
  for(const echo of [-1,0,1]){
    const from=[x+echo*1.65,81,z];
    arena.effect({kind:'burst',echo,time:0,from,to:from});
  }
  draw(.68);
  assert.equal(floor.instanceCount,base+1);
  assert.equal(floor.attributes.stamp.getX(base),x);
  camera.position.x+=WATCH+20;draw(.7);
  assert.equal(stage.visible,false);
  camera.position.x=x;draw(.72);
  assert.equal(floor.instanceCount,base);
});
