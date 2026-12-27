import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {viewScope,wallShell} from './shader-warmup.js';
import {campusAmbience} from './campus-ambience.js';
import {reflectSauder,piperReflection} from './south-pool.js';
import {pocketLight} from './pocket-light.js';
import {temporalResolve} from './temporal-resolve.js';

test('occlusion uses full solid faces, preserves edges and resets before reflections or exceptions',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(90,1,.1,500);
  const renderer={extensions:{has:()=>false},properties:{get:()=>({currentProgram:{}})},compileAsync:async()=>{}};
  function batch(name,g){
    g.computeBoundingBox();
    const o=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide}));
    o.matrixAutoUpdate=false;o.userData.campusStatic=true;o.name=name;scene.add(o);return o;
  }
  const face=new T.BufferGeometry();
  face.setAttribute('position',new T.Float32BufferAttribute([-5,-4,-10,5,-4,-10,5,4,-10,-5,4,-10],3));
  face.setIndex([0,1,2,0,2,3]);
  const screen=batch('Sample/wall',face);
  const box=(x,z)=>batch('Sample/window',new T.BoxGeometry(2,2,2).translate(x,0,z));
  const target=box(0,-30),edge=box(15,-30),front=box(0,-5),behind=box(0,20);
  const draw=viewScope(renderer,scene,camera);
  const visible=()=>[screen,target,edge,front,behind].map(o=>o.visible);
  const all=[true,true,true,true,true];
  assert.throws(()=>draw(null,prepare=>{
    assert.deepEqual(visible(),[true,false,true,true,false]);
    prepare(camera);assert.deepEqual(visible(),all);
    throw Error('mirror');
  }),/mirror/);
  assert.deepEqual(visible(),all);
  assert.throws(()=>draw(null,()=>{assert.equal(target.visible,false);throw Error('draw')}),/draw/);
  assert.deepEqual(visible(),all);
  screen.material.transparent=true;
  draw(null,()=>assert.equal(target.visible,true));
  screen.material.transparent=false;screen.geometry.setDrawRange(0,3);
  draw(null,()=>assert.equal(target.visible,true));
  screen.geometry.setDrawRange(0,Infinity);
  const light=new T.DirectionalLight();
  light.position.set(0,0,24);light.castShadow=true;light.shadow.autoUpdate=false;
  light.shadow.needsUpdate=true;target.castShadow=behind.castShadow=true;
  scene.add(light,light.target);
  draw(null,()=>assert.deepEqual(visible(),all));
  light.shadow.needsUpdate=false;
  draw(null,()=>assert.deepEqual(visible(),[true,false,true,true,false]));
  camera.position.x=11;
  draw(null,()=>assert.equal(target.visible,true));
});

test('mobile resolve respects capability, pressure, rotation and framebuffer ownership',()=>{
  assert.equal(pocketLight({extensions:{has:()=>false}}),null);
  const prior={},camera=new T.PerspectiveCamera();
  let target=prior,w=844,h=390,passes=0,full;
  const renderer={extensions:{has:n=>n==='EXT_color_buffer_half_float'},
    getDrawingBufferSize:s=>s.set(w,h),getRenderTarget:()=>target,setRenderTarget:t=>{target=t},
    render(quad){assert.equal(target,prior);passes++;full=quad.material.uniforms.full.value}};
  const finish=pocketLight(renderer);
  function draw(active){
    assert.equal(active,camera);assert.equal(target,finish.target);
    assert.deepEqual([target.width,target.height],[w,h]);
  }
  finish.render(camera,0,false,draw);assert.equal(full,true);
  [w,h]=[h,w];
  finish.render(camera,1,true,draw);assert.equal(full,false);
  assert.throws(()=>finish.render(camera,0,false,()=>{throw Error('interrupted')}),/interrupted/);
  assert.equal(target,prior);assert.equal(passes,2);
  finish.target.dispose();
});

test('temporal history clears on teleport and leaves the gameplay camera unchanged',()=>{
  const camera=new T.PerspectiveCamera(),projection=camera.projectionMatrix.clone();
  const uniforms={},buffers=[];
  const taa=temporalResolve(()=>null,uniforms,()=>{
    const b=new T.WebGLRenderTarget(1,1);buffers.push(b);return b;
  },()=>{});
  uniforms.colour={value:null};
  function tick(time,speed,enabled=true){
    taa.begin(camera,800,600,time,enabled,speed);
    taa.accumulate();taa.finish(camera);
    assert.ok(camera.projectionMatrix.equals(projection));
  }
  tick(1,1);assert.equal(uniforms.frameTrust.value,0);
  tick(1.02,2);assert.ok(uniforms.frameTrust.value>0);assert.equal(uniforms.travelBlur.value,0);
  tick(1.04,40);assert.equal(uniforms.travelBlur.value,1);
  camera.position.x=400;
  tick(1.06,0);assert.equal(uniforms.frameTrust.value,0);
  tick(1.08,0,false);
  for(const b of buffers){assert.equal(b.width,1);b.dispose()}
});

test('a small turn reuses the terrain index, a reversal updates it and hidden roots catch up',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,1200);
  const g=new T.BufferGeometry(),pos=new Float32Array(9000*3);
  for(let i=0;i<9000;i++)pos[i*3+2]=i<4500?-450:450;
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  const terrain=new T.Mesh(g),root=new T.Group(),child=new T.Group();
  terrain.userData.campusGrid=true;scene.add(terrain,root);root.add(child);
  root.visible=false;root.position.x=7;child.position.x=4;
  const scope=viewScope({extensions:{has:()=>false}},scene,camera);
  const draw=()=>scope(null,()=>assert.equal(g.drawRange.count,4500));
  draw();
  const version=g.index.version;
  assert.equal(g.index.array[0],0);assert.equal(child.matrixWorld.elements[12],0);
  camera.rotation.y=.12;draw();assert.equal(g.index.version,version);
  root.visible=true;camera.rotation.y=Math.PI;draw();
  assert.equal(child.matrixWorld.elements[12],11);
  assert.equal(g.index.array[0],4500);assert.equal(g.index.version,version+1);
  camera.rotation.y=0;draw();assert.equal(g.index.array[0],0);
});

test('baked facade leaves reuse transforms until a matrix changes or a child is attached',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const frame=viewScope({extensions:{has:()=>false}},scene,camera);
  const g=new T.BoxGeometry().translate(0,0,-12),m=new T.MeshStandardMaterial();
  g.setAttribute('finishType',new T.Float32BufferAttribute(new Float32Array(24),1));
  const wall=new T.Mesh(g,m),update=wall.updateMatrixWorld;
  wall.name='Survey/wall';wall.matrixAutoUpdate=false;wall.userData.campusStatic=true;
  let calls=0;
  wall.updateMatrixWorld=function(force){calls++;update.call(this,force)};
  scene.add(wall);
  function check(z,near){
    frame(null,()=>{
      assert.equal(wall.matrixWorld.elements[14],z);
      assert.equal(wall.material===m,near);
    });
    assert.equal(wall.material,m);
  }
  check(0,true);check(0,true);assert.equal(calls,0);
  wall.matrix.makeTranslation(0,0,-400);
  check(-400,false);check(-400,false);assert.equal(calls,1);
  scene.position.z=400;check(0,true);
  scene.position.z=0;check(-400,false);
  wall.visible=false;wall.position.z=-20;wall.updateMatrix();
  frame(null,()=>assert.equal(wall.matrixWorld.elements[14],-400));
  wall.visible=true;check(-20,true);
  const child=new T.Group();child.position.z=3;wall.add(child);
  check(-20,true);assert.equal(child.matrixWorld.elements[14],-17);
  wall.matrixAutoUpdate=true;wall.position.z=-410;
  check(-410,false);assert.equal(child.matrixWorld.elements[14],-407);
});

test('arena decals and idle particles link in the background without hiding cover',async()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),arena=new T.Group();
  const mesh=()=>new T.Mesh(new T.BoxGeometry(),new T.ShaderMaterial());
  const floor=mesh(),wall=mesh(),jet=mesh();
  arena.userData.streamEffects=true;arena.visible=false;arena.position.z=-10;
  floor.userData.groundDetail=true;jet.visible=false;
  scene.add(arena);arena.add(floor,wall,jet);
  const ready=new Set(),batches=[];
  const scope=viewScope({extensions:{has:()=>true},getRenderTarget:()=>null,setRenderTarget(){},
    properties:{get:m=>({currentProgram:ready.has(m)})},
    async compileAsync(group){
      batches.push(group.children.map(c=>c.material));
      for(const o of group.children)ready.add(o.material);
    }},scene,camera);
  for(let i=0;i<22;i++)scope(null,()=>{});
  assert.equal(batches.length,0);
  arena.visible=true;
  scope(null,()=>{
    assert.equal(wall.visible,true);assert.equal(floor.visible,false);assert.equal(jet.visible,false);
  });
  assert.equal(floor.visible,true);
  assert.deepEqual(batches,[[floor.material,jet.material]]);
  await new Promise(resolve=>setImmediate(resolve));
  scope(null,()=>assert.equal(floor.visible,true));
  assert.equal(batches.length,1);
});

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

test('cold walls share a frame budget and sparse shells preserve every surviving vertex',()=>{
  const g=new T.BufferGeometry(),positions=[],indices=[],wanted=[];
  for(let i=0;i<1800;i++){
    const j=i*4,x=i%6,size=i%5?.05:1;
    positions.push(x,0,0,x+size,0,0,x+size,1,0,x,1,0);
    indices.push(j,j+1,j+2,j,j+2,j+3);
    if(size===1)wanted.push(j,j+1,j+2,j,j+2,j+3);
  }
  const attr=new T.Float32BufferAttribute(positions,3);
  g.setAttribute('position',attr);
  g.setAttribute('color',attr.clone());
  g.setAttribute('finishType',new T.Float32BufferAttribute(new Float32Array(attr.count),1));
  g.setIndex(indices);
  const shell=wallShell(g);
  assert.equal(shell.attributes.position.count,1440);
  for(const key of ['position','color']){
    const a=shell.attributes[key];
    assert.deepEqual(Array.from(shell.index.array,i=>[a.getX(i),a.getY(i)]),wanted.map(i=>[attr.getX(i),attr.getY(i)]));
  }
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.1,1200);
  const walls=[40,42,4].map(d=>{
    const m=new T.Mesh(g.clone(),new T.MeshStandardMaterial());m.name=d+'/wall';
    m.position.z=-d;scene.add(m);return m;
  });
  const scope=viewScope({extensions:{has:()=>false}},scene,camera,true);
  const read=()=>walls.map(w=>w.geometry.attributes.position.count);
  scope(null,()=>assert.deepEqual(read(),[7200,1440,7200]));
  assert.deepEqual(read(),[7200,7200,7200]);
  scope(null,()=>assert.deepEqual(read(),[7200,7200,7200]));
});

test('a wall just outside the unjittered lens does not trigger synchronous compilation',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(90,1,.1,100);
  const saved=camera.projectionMatrix.clone(),material=new T.MeshStandardMaterial();
  const wall=new T.Mesh(new T.BoxGeometry(.01,.01,.01),material);
  wall.position.set(10.02,0,-10);scene.add(wall);
  const renderer={extensions:{has:()=>false},properties:{get:()=>({})},compileAsync:async()=>{}};
  const frame=viewScope(renderer,scene,camera);
  frame(null,()=>assert.ok(wall.material.isMeshLambertMaterial));
  assert.equal(wall.material,material);
  assert.ok(camera.projectionMatrix.equals(saved));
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

// Three installs currentProgram when linking starts, before compileAsync settles.
// Hold that promise open so every intermediate draw can be checked.
function streamingScene(parallel,mobile){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,1200);
  const geometry=new T.BoxGeometry(),materials=new Map(),props=new Map(),ready=new Set(),jobs=[];
  const saved={},output=mobile?null:{};
  let target=saved;
  const renderer={
    extensions:{has:()=>parallel},properties:{get:m=>props.get(m)||{}},
    getRenderTarget:()=>target,setRenderTarget:t=>{target=t},
    compileAsync:group=>{
      assert.equal(target,output);
      const batch=group.children.map(o=>o.material);
      assert.equal(batch.length,1);
      const material=batch[0];
      assert.ok(material.isMeshStandardMaterial);
      assert.ok(!props.has(material),'a pending or ready material must not be resubmitted');
      // Without KHR, Three reports isReady() immediately despite delaying
      // the compileAsync callback. Do not switch until that promise settles.
      props.set(material,{currentProgram:{isReady:()=>!parallel||ready.has(material)}});
      return new Promise(resolve=>jobs.push({material,finish:async()=>{
        ready.add(material);resolve();await new Promise(ok=>setImmediate(ok));
      }}));
    }
  };
  const scope=viewScope(renderer,scene,camera,mobile);
  function add(x,z){
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial());
    mesh.position.set(x,0,z);materials.set(mesh,mesh.material);scene.add(mesh);
    return mesh;
  }
  function frame(...visible){
    assert.equal(scope(output,()=>{
      assert.equal(target,saved);
      for(const mesh of visible){
        const original=materials.get(mesh);
        if(ready.has(original))assert.equal(mesh.material,original);
        else assert.ok(mesh.material.isMeshLambertMaterial,'draw a proxy until the shader is ready');
      }
      return 'painted';
    }),'painted');
    assert.equal(target,saved);
    assert.equal(scene.matrixWorldAutoUpdate,true);
    for(const [mesh,mat] of materials)assert.equal(mesh.material,mat);
  }
  async function drain(...visible){
    for(let i=0;i<visible.length;i++){
      for(let n=0;n<64&&!jobs.length;n++)frame(...visible);
      assert.equal(jobs.length,1,'one material at a time');
      const job=jobs.shift();
      assert.ok(visible.some(mesh=>materials.get(mesh)===job.material));
      frame(...visible);
      assert.equal(jobs.length,0,'wait for the current compile without blocking draws');
      await job.finish();
    }
    frame(...visible);
    for(const mesh of visible)assert.ok(ready.has(materials.get(mesh)));
  }
  return {camera,add,frame,drain,jobs};
}

test('without parallel shader compilation, startup and long jumps still stream one material at a time',async()=>{
  for(const mobile of [false,true]){
    const {camera,add,drain}=streamingScene(false,mobile);
    await drain(add(-1,-8),add(1,-8));
    camera.position.z=-300;
    await drain(add(-1,-310),add(1,-310));
  }
});

test('mobile streams newly visible materials after an idle turn or a short move',async()=>{
  const {camera,add,frame,drain}=streamingScene(true,true);
  const behind=add(0,10),side=add(15,10),nearby=add(16,10);
  // Leave any startup grace period before looking back.
  for(let i=0;i<64;i++)frame();
  camera.rotation.y=Math.PI;
  await drain(behind);
  for(let i=0;i<64;i++)frame(behind);
  camera.position.x=15;
  await drain(side,nearby);
});

test('motion primes only approaching facades, before either the detail or frustum boundary',async t=>{
  let now=100;
  t.mock.method(performance,'now',()=>now);
  for(const mobile of [true,false]){
    const {camera,add,frame,jobs}=streamingScene(false,mobile);
    const range=mobile?92:158;
    const front=add(0,-range-14),rear=add(0,range+14);
    front.userData.surveyShell=rear.userData.surveyShell=true;
    const move=(x,z)=>{now+=20;camera.position.set(x,0,z);frame()};
    for(let i=0;i<24;i++)move(0,0);
    move(0,-.05);
    assert.equal(jobs.length,0,'walking should not request distant facades');
    move(0,-.5);
    assert.deepEqual(jobs.map(j=>j.material),[front.material]);
    await jobs.shift().finish();
    add(-20,-12);
    const right=add(20,-12);
    move(.42,-.5);
    assert.deepEqual(jobs.map(j=>j.material),[right.material]);
    await jobs.shift().finish();
    move(.42,-.5);
    assert.equal(jobs.length,0,'no stationary background sweeps');
    move(-60,-.5);
    assert.equal(jobs.length,0,'never extrapolate a jump');
  }
});

test('a visible shader always takes the streaming slot before a forecast-only material',async t=>{
  let now=100;
  t.mock.method(performance,'now',()=>now);
  const {camera,add,frame,jobs}=streamingScene(true,true);
  const side=add(18,-8);
  for(let i=0;i<24;i++){now+=20;frame()}
  const main=add(0,-6);
  for(const material of [main.material,side.material]){
    now+=20;camera.position.x+=.36;frame(main);
    assert.deepEqual(jobs.map(j=>j.material),[material]);
    await jobs.shift().finish();
  }
});

test('uploads at most one uncached large map per frame and drops old work after a teleport',async()=>{
  for(const jump of [false,true]){
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,1200);
    const map=()=>{
      const t=new T.Texture({width:512,height:512});
      t.needsUpdate=true;return t;
    };
    const scan=map(),albedo=map(),cached=map();
    const m=new T.MeshStandardMaterial({map:albedo,normalMap:cached,roughnessMap:albedo});
    const o=new T.Mesh(new T.BoxGeometry(),m);o.position.z=-5;scene.add(o);
    const props=new Map([[cached,{__version:cached.version}]]),uploads=[];
    const renderer={
      extensions:{has:()=>false},getRenderTarget:()=>null,setRenderTarget(){},
      properties:{get:k=>props.get(k)||{}},
      compileAsync:async group=>{
        assert.equal(group.children[0].material,m);
        props.set(m,{currentProgram:{},uniforms:{siteScan:{value:scan}}});
      },
      initTexture:t=>uploads.push(t)
    };
    const scope=viewScope(renderer,scene,camera);
    const frame=()=>scope(null,()=>assert.ok(o.material.isMeshLambertMaterial));
    for(let i=0;i<24;i++)frame();
    await new Promise(ok=>setImmediate(ok));
    assert.equal(uploads.length,0);
    frame();assert.equal(uploads.length,1);
    assert.equal(o.material,m);
    if(jump){
      camera.position.z=-300;
      for(let i=0;i<8;i++)scope(null,()=>{});
      assert.equal(uploads.length,1);
    }else{
      frame();assert.deepEqual(new Set(uploads),new Set([scan,albedo]));
      scope(null,()=>assert.equal(o.material,m));
      assert.equal(uploads.length,2);
    }
  }
});

test('plaza mirror skips the empty sky and reuses a still view, then refreshes on motion',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.1,500);
  const water=new T.Mesh(new T.CircleGeometry(8.51,128),new T.ShaderMaterial());
  water.rotation.x=-Math.PI/2;scene.add(water);reflectSauder(water);
  const shadowMap={autoUpdate:true,needsUpdate:true};
  let draws=0,target=null;
  const renderer={getRenderTarget:()=>target,setRenderTarget:t=>{target=t},shadowMap,
    render(){assert.equal(water.visible,false);draws++}};
  camera.position.set(0,3,10);camera.lookAt(0,14,0);
  const draw=seconds=>piperReflection(renderer,scene,camera,seconds,2);
  draw(0);assert.equal(draws,0);
  camera.lookAt(0,0,0);draw(.1);draw(.16);assert.equal(draws,1);
  camera.position.x=.1;draw(.17);assert.equal(draws,2);
  draw(.35);assert.equal(draws,3);
  camera.aspect=.4;camera.updateProjectionMatrix();
  piperReflection(renderer,scene,camera,1,.5);
  const u=water.material.uniforms;
  assert.equal(u.plazaImage.value.image.width,288);
  assert.equal(u.plazaImage.value.image.height,512);
  piperReflection(renderer,scene,camera,1.7,.5);assert.equal(draws,4);
  piperReflection(renderer,scene,camera,1.8,0);assert.equal(u.plazaFade.value,0);
  assert.equal(target,null);assert.equal(water.visible,true);
  assert.deepEqual(shadowMap,{autoUpdate:true,needsUpdate:true});
  water.geometry.dispose();
});

test('a building visible only in a reflection enters the same queue and is restored',async()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),lens=camera.clone();
  lens.rotation.y=Math.PI;lens.updateMatrixWorld();
  const material=new T.MeshStandardMaterial({transparent:true,opacity:.4});
  const pane=new T.Mesh(new T.BoxGeometry(),material);
  pane.position.z=8;scene.add(pane);
  const props=new Map(),jobs=[];
  const renderer={
    extensions:{has:()=>true},properties:{get:m=>props.get(m)||{}},
    getRenderTarget:()=>null,setRenderTarget(){},
    async compileAsync(group){
      for(const o of group.children){
        jobs.push(o.material);props.set(o.material,{currentProgram:{}});
      }
    }
  };
  const scope=viewScope(renderer,scene,camera);
  for(let i=0;i<24;i++)scope(null,()=>{});
  assert.equal(jobs.length,0);
  function mirror(prepare){
    assert.equal(pane.material,material);
    scene.traverseVisible(prepare(lens));
    return pane.material;
  }
  const proxy=scope(null,mirror);
  assert.ok(proxy.isMeshBasicMaterial&&proxy.forceSinglePass);
  assert.equal(proxy.opacity,.4);
  assert.equal(pane.material,material);
  assert.deepEqual(jobs,[material]);
  await new Promise(ok=>setImmediate(ok));
  assert.equal(scope(null,mirror),material);
});

test('a new fallback program gets time to link without stalling draws or delaying cached programs',async t=>{
  let time=0,flushes=0;
  t.mock.method(performance,'now',()=>time);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),program={},props=new Map();
  const geometry=new T.BoxGeometry(),first=new T.MeshStandardMaterial(),second=first.clone();
  const wall=new T.Mesh(geometry,first),other=new T.Mesh(geometry,second);
  wall.position.z=other.position.z=-5;
  scene.add(wall,other);
  const renderer={
    extensions:{has:()=>false},properties:{get:m=>props.get(m)||{}},info:{programs:[]},
    getRenderTarget:()=>null,setRenderTarget(){},getContext:()=>({flush:()=>flushes++}),
    async compileAsync(group){
      assert.equal(group.children.length,1);
      const m=group.children[0].material;
      if(!this.info.programs.length)this.info.programs.push(program);
      props.set(m,{currentProgram:program});
    }
  };
  const scope=viewScope(renderer,scene,camera,true);
  const frame=()=>scope(null,()=>[wall.material,other.material]);
  for(let i=0;i<28;i++){
    assert.ok(frame().every(m=>m.isMeshLambertMaterial));
    await new Promise(ok=>setImmediate(ok));
  }
  assert.equal(props.size,2);
  assert.equal(flushes,1);
  time+=2000;
  frame();
  assert.deepEqual(frame(),[first,second]);
  assert.equal(wall.material,first);
  assert.equal(other.material,second);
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
