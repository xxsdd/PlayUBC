import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Scene,PerspectiveCamera,Raycaster,Vector3,Mesh} from 'three';
import {arenaWorld} from './arena-world.js';
import {lightingBudget} from './lighting-budget.js';
import {CENTER,WALLS,floorAt,WATCH} from './arena-rules.js';

const [x,z]=CENTER;
function setup(t,makeStudent){
  const noop=()=>{};
  const ctx={beginPath:noop,ellipse:noop,fill:noop,moveTo:noop,lineTo:noop,quadraticCurveTo:noop};
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{delete globalThis.document});
  const scene=new Scene(),camera=new PerspectiveCamera();
  camera.position.set(x,83,z);
  const arena=arenaWorld(scene,makeStudent);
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

test('only deliberate guard input places a shield, including during spawn immunity',t=>{
  const {arena,stage,camera}=setup(t);
  const self={hp:100,protect:3,x,y:floorAt(x,z),z,yaw:0};
  const draw=time=>arena.draw({time,camera,third:true,id:'self',fighters:{self}});
  const shields=()=>stage.children.filter(m=>m.material?.uniforms?.born&&m.visible);
  draw(.1);assert.equal(shields().length,0);
  self.shield=true;draw(.2);assert.equal(shields().length,1);
  arena.effect({kind:'block',time:.25,from:[x,82,z+9],to:[x,82,z],target:'self'});
  self.shield=false;draw(.32);assert.equal(shields().length,0);
});

test('warm guard and echo batches stay hidden until needed and are reused',t=>{
  let rigs=0;
  const {arena,stage,camera}=setup(t,()=>{
    rigs++;
    const group=new Mesh();group.name='Torso';
    return {group,step(){}};
  });
  const count=stage.children.length;
  const parts=stage.children.filter(m=>m.isInstancedMesh&&m.renderOrder===12);
  const guard=stage.children.find(m=>m.material?.uniforms?.born);
  assert.ok(parts.length&&parts.every(m=>m.instanceColor&&!m.visible));
  assert.equal(guard.visible,false);
  const self={hp:100,x,y:floorAt(x,z),z,yaw:0,shield:true,cloneUntil:15,echo:[x,z,Math.PI/2,0,12]};
  const draw=time=>arena.draw({time,camera,third:true,id:'self',fighters:{self}});
  draw(1);
  assert.ok(guard.visible&&parts.some(m=>m.visible&&m.count));
  self.shield=false;draw(16);
  assert.ok(!guard.visible&&parts.every(m=>!m.visible));
  assert.equal(stage.children.length,count);
  assert.equal(rigs,1);
});

test('newly emitted flame follows a travelling echo without dragging old fire across a swap',t=>{
  const {arena,stage,camera}=setup(t);
  const flame=stage.children.find(c=>c.geometry?.attributes.motion);
  const y=floorAt(x,z),self={hp:100,x,y,z,cloneUntil:15,echo:[x,z,Math.PI/2,0,12]};
  const draw=()=>arena.draw({time:.48,camera,third:true,id:'self',fighters:{self}});
  arena.effect({kind:'flame',owner:'self',echo:1,time:0,from:[x,y+1.35,z],to:[x,y+1.35,z+15]});
  draw();
  const {origin}=flame.geometry.attributes;
  const points=()=>Array.from({length:flame.geometry.instanceCount},(_,i)=>origin.getX(i));
  const initial=points();
  assert.ok(initial.some((v,i)=>v>x+1.25&&origin.getZ(i)<z+4));
  self.echo=[x-29,z,Math.PI/2,.3,10];
  draw();assert.deepEqual(points(),initial);
});

test('one full grounded snow burst at each independent cast origin',t=>{
  const {arena,stage,draw,camera}=setup(t);
  const floor=stage.children.find(c=>c.geometry?.attributes.stamp).geometry;
  const base=floor.instanceCount;
  for(const echo of [0,1]){
    const from=[x+echo*14,81,z];
    arena.effect({kind:'burst',echo,time:0,from,to:from});
  }
  draw(.68);
  assert.equal(floor.instanceCount,base+2);
  assert.deepEqual([base,base+1].map(i=>floor.attributes.stamp.getX(i)).sort((a,b)=>a-b),[x,x+14]);
  assert.equal(floor.attributes.stamp.getZ(base),floor.attributes.stamp.getZ(base+1));
  camera.position.x+=WATCH+20;draw(.7);
  assert.equal(stage.visible,false);
  camera.position.x=x;draw(.72);
  assert.equal(floor.instanceCount,base);
});

test('a travelling bolt and its brush share a head without aliasing its tail',t=>{
  const {arena,stage,draw}=setup(t);
  const dust=stage.children.find(c=>c.geometry?.attributes.aStart).geometry;
  const brush=stage.children.find(c=>c.geometry?.attributes.pigment).geometry;
  arena.effect({kind:'bolt',time:0,from:[x,82,z],to:[x+20,82,z]});
  draw(0);
  draw(.08);
  const {aStart,aEnd}=dust.attributes;
  assert.equal(aStart.getX(0),Math.fround(x+.08/(.092+20*.0037)*20));
  assert.equal(aStart.getX(0),aStart.getX(2));
  assert.equal(aStart.getX(0),brush.attributes.position.getX(0));
  assert.ok(aEnd.getX(2)<aStart.getX(2));
});

for(const mobile of [false,true])test('crowded casts retain distinct range cues under load, mobile='+mobile,t=>{
  const old={...lightingBudget};
  t.after(()=>{
    delete globalThis.__ubcMobile;
    delete lightingBudget.reduced;
    Object.assign(lightingBudget,old);
  });
  globalThis.__ubcMobile=mobile;
  const {arena,stage,draw}=setup(t);
  const floor=stage.children.find(c=>c.geometry?.attributes.stamp).geometry;
  const dust=stage.children.find(c=>c.geometry?.attributes.aStart).geometry;
  const {stamp,shine}=floor.attributes;
  const base=floor.instanceCount;
  for(let i=0;i<8;i++){
    const from=[x+i,81,z];
    arena.effect({kind:'burst',time:0,from,to:from});
  }
  const sample=()=>{
    draw(.3);
    const seals=[];
    for(let i=base;i<floor.instanceCount;i++)if(shine.getW(i)===-4)seals.push(stamp.getX(i));
    assert.deepEqual(seals,Array.from({length:8},(_,i)=>x+7-i));
    assert.equal(stamp.updateRanges[0].start,base*4);
    return dust.instanceCount;
  };
  const full=sample();
  assert.ok(full<dust.attributes.aStart.count);
  lightingBudget.economy=true;
  const eco=sample();
  lightingBudget.reduced=true;
  const reduced=sample();
  assert.ok(full>eco&&eco>reduced&&reduced>0);
  draw(2);
  assert.equal(dust.instanceCount,0);
  assert.equal(floor.instanceCount,base);
  const version=stamp.version;
  draw(3);
  assert.equal(stamp.version,version);
});
