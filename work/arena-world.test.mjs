import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Scene,PerspectiveCamera,Raycaster,Vector3,Mesh} from 'three';
import {arenaWorld} from './arena-world.js';
import {lightingBudget} from './lighting-budget.js';
import {CENTER,WALLS,floorAt,WATCH,wallRange,walkArena} from './arena-rules.js';

const [x,z]=CENTER;
function setup(t,makeStudent){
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
    for(const y of [.11,.9,1.58,b.h-.26].filter(y=>y<=b.h-.25)){
      for(let j=0;j<=80;j++){
        const u=(j/80-.5)*(length-.04);
        const tilt=u*(b.d>b.w?-b.slope:b.slope);
        const origin=new Vector3(u,y+tilt,2).applyMatrix4(rock.matrixWorld);
        const normal=new Vector3(0,0,-1).applyQuaternion(rock.quaternion);
        ray.set(origin,normal);
        assert.ok(ray.intersectObject(rock).length,'gap on wall '+i+' at '+u+', '+y);
        assert.ok(wallRange(origin.toArray(),normal.toArray(),4)<2);
      }
    }
  }
});

test('cover tracks the banks and low shelves let a standing fighter aim over them',t=>{
  const {stage}=setup(t),ray=new Raycaster();
  const low=WALLS.filter(b=>b.h<1.2);
  assert.equal(low.length,6);
  assert.ok(low.some(b=>b.y>floorAt(x,z)+2));
  for(const [i,b] of WALLS.entries()){
    const rock=stage.getObjectByName('Stadium cover '+i);
    const across=b.w>b.d;
    const dir=across?[0,0,1]:[1,0,0];
    const half=Math.min(b.w,b.d)/2;
    for(const sign of [-1,1])for(const ratio of [-.48,0,.48]){
      const u=ratio*Math.max(b.w,b.d);
      const X=b.x+(across?u:0),Z=b.z+(across?0:u);
      const ground=floorAt(X,Z);
      assert.ok(Math.abs(ground-b.y-b.slope*u)<.15);
      const aim=dir.map(k=>k*sign);
      const origin=[X-2*aim[0],0,Z-2*aim[2]];
      assert.ok(walkArena(origin[0],origin[2]));
      assert.ok(Math.abs(wallRange(origin,aim,4,.42)-(2-half-.42))<1e-6);
      origin[1]=ground+.55;
      assert.ok(Math.abs(wallRange(origin,aim,4)-(2-half))<1e-6);
      origin[1]=floorAt(origin[0],origin[2])+1.35;
      assert.equal(wallRange(origin,aim,4)===4,b.h<1.2);
      ray.set(new Vector3(...origin),new Vector3(...aim));
      assert.equal(ray.intersectObject(rock).length===0,b.h<1.2);
    }
  }
});

test('stadium parapets stay inside room bounds to within their shallow inlay and render as one batch each',t=>{
  const {stage}=setup(t);
  let triangles=0;
  const p=new Vector3();
  for(const [i,b] of WALLS.entries()){
    const wall=stage.getObjectByName('Stadium cover '+i);
    assert.equal(wall.children.length,0);
    assert.equal(Array.isArray(wall.material),false);
    assert.equal(wall.material.transparent,false);
    const {index,attributes:{position}}=wall.geometry;
    triangles+=index.count/3;
    let top=-Infinity;
    for(let j=0;j<position.count;j++){
      p.fromBufferAttribute(position,j).applyMatrix4(wall.matrixWorld);
      assert.ok(Math.abs(p.x-b.x)<=b.w/2+.03&&Math.abs(p.z-b.z)<=b.d/2+.03);
      const y=p.y-b.y-b.slope*(b.w>b.d?p.x-b.x:p.z-b.z);
      assert.ok(y>=-.221&&y<=b.h+.001);
      top=Math.max(top,y);
    }
    assert.ok(Math.abs(top-b.h)<.001);
  }
  assert.ok(triangles<4000,'all sixteen covers including maple reliefs');
});

test('both spawns can reach the far side by either flank with two metres of clearance',()=>{
  const path=[[0,-24],[-23,-20],[-37,-9],[-44,4],[-44,24],[-46,36],[-31,38],[-11,35],[-6,28],[0,24]];
  for(const sign of [-1,1])for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i];
    const start=[x+sign*a,0,z+sign*b],delta=[sign*(c-a),0,sign*(d-b)];
    assert.equal(wallRange(start,delta,1,2),1);
    for(let k=0;k<=100;k++)
      assert.ok(walkArena(start[0]+delta[0]*k/100,start[2]+delta[2]*k/100,2));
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
  const y=floorAt(x,z),self={hp:100,x,y,z,jet:[7,0,0,1],cloneUntil:15,echo:[x,z,Math.PI/2,0,12]};
  const draw=()=>arena.draw({time:.48,camera,third:true,id:'self',fighters:{self}});
  arena.effect({kind:'flame',seq:7,owner:'self',echo:1,time:0,from:[x,y+1.35,z],to:[x,y+1.35,z+15]});
  draw();
  const {origin}=flame.geometry.attributes;
  const points=()=>Array.from({length:flame.geometry.instanceCount},(_,i)=>origin.getX(i));
  const initial=points();
  assert.ok(initial.some((v,i)=>v>x+1.25&&origin.getZ(i)<z+4));
  self.echo=[x-29,z,Math.PI/2,.3,10];
  delete self.jet;
  draw();assert.ok(points().length&&points().every(v=>v>x-2));
});

test('a moving flame follows the live wrist and aim on both clients, then leaves its last trajectory',t=>{
  const {arena,stage,camera}=setup(t);
  const mesh=stage.children.find(c=>c.geometry?.attributes.motion);
  const {origin,motion}=mesh.geometry.attributes;
  const body=new Mesh(),hand=new Mesh();
  hand.name='hand';hand.position.set(-.16,1.25,.45);body.add(hand);
  body.position.set(x,floorAt(x,z),z);
  const f={hp:100,jet:[8,0,0,1]};
  const draw=(time,aim)=>arena.draw({time,camera,third:true,id:aim?'caster':'peer',
    aim,fighters:{caster:f},roots:new Map([['caster',body]])});
  const check=()=>{
    const i=mesh.geometry.instanceCount-1;
    assert.ok(i>0);
    const p=new Vector3().fromBufferAttribute(origin,i);
    assert.ok(p.distanceTo(hand.getWorldPosition(new Vector3()))<.52);
    return new Vector3().fromBufferAttribute(motion,i);
  };
  arena.effect({kind:'flame',seq:8,owner:'caster',time:0,from:[x,82,z],to:[x,82,z+15]});
  draw(.21);assert.ok(check().z>.96);
  body.position.set(x+2,81.5,z+1);body.rotation.y=Math.PI/2;
  draw(.36,[1,0,0]);assert.ok(check().x>.96);
  f.jet=[8,-1,0,0];body.position.x-=1;body.rotation.y=-Math.PI/2;
  draw(.54);assert.ok(check().x<-.96);
  delete f.jet;body.position.x+=30;
  draw(.71);
  assert.ok(mesh.visible&&origin.getX(mesh.geometry.instanceCount-1)<x+2);
  draw(1);assert.equal(mesh.visible,false);
});

test('a moving shooter emits one bolt from the wrist and server confirmation never restarts it',t=>{
  const {arena,stage,camera}=setup(t);
  const mesh=stage.children.find(c=>c.geometry?.attributes.aStart);
  const {aStart}=mesh.geometry.attributes;
  const hand=new Mesh();hand.name='hand';hand.position.set(x+1.2,82.3,z+.49);
  const draw=time=>arena.draw({time,camera,id:'self',third:true,roots:new Map([['self',hand]])});
  const e={kind:'bolt',owner:'self',seq:9,time:0,from:[x,82,z],to:[x+20,82,z]};
  arena.effect({...e,predicted:true});draw(0);
  const head=()=>new Vector3().fromBufferAttribute(aStart,0);
  const start=hand.position.clone();assert.ok(start.distanceTo(head())<.0001);
  hand.position.z+=3;draw(.06);
  const mid=head();assert.ok(mid.x>start.x&&mid.z<=start.z);
  arena.effect({...e,time:.081,from:[x+2,82,z+2],to:[x+18,82,z]});draw(.09);
  assert.ok(head().x>mid.x&&head().z<start.z);
  assert.ok([...Array(mesh.geometry.instanceCount).keys()].every(i=>aStart.getZ(i)<z+1));
});

test('both lotus fans share one draw, then dissolve before the independent ground prints',t=>{
  const {arena,stage,draw,camera}=setup(t);
  const floor=stage.children.find(c=>c.geometry?.attributes.stamp).geometry;
  const base=floor.instanceCount;
  for(const echo of [0,1]){
    const from=[x+echo*14,81,z];
    arena.effect({kind:'burst',echo,time:0,from,to:from});
  }
  draw(.68);
  const lotus=stage.children.find(c=>c.geometry?.attributes.fan);
  const fans=lotus.geometry.attributes.fan;
  assert.equal(lotus.geometry.instanceCount,2*fans.meshPerAttribute);
  assert.deepEqual([fans.getX(0),fans.getX(1)],[x+14,x]);
  assert.ok(Math.abs(fans.getY(0)-floorAt(x+14,z))<1e-4);
  assert.equal(floor.instanceCount,base+2);
  assert.deepEqual([base,base+1].map(i=>floor.attributes.stamp.getX(i)).sort((a,b)=>a-b),[x,x+14]);
  assert.equal(floor.attributes.stamp.getZ(base),floor.attributes.stamp.getZ(base+1));
  draw(1);
  assert.equal(floor.instanceCount,base+2);
  assert.equal(lotus.visible,false);
  camera.position.x+=WATCH+20;draw(1.1);
  assert.equal(stage.visible,false);
  camera.position.x=x;draw(1.12);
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
