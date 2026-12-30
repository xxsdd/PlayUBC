// Exercise the production transforms against both measured campus paths
// and repeatable level/graded lanes. No copy of the motion integrator here.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import g from '../qa/course.cjs';
const {support,rideRoom,clearTrunks,advanceBicycle,horseMotion,Scene,campusTrees,horseRig,student,walks,footHeight}=g;
const {sin,cos,abs,hypot}=Math,yes=()=>true;
const field=(f=()=>0)=>horseMotion(yes,f,yes);
const real=()=>horseMotion(rideRoom,support,clearTrunks,(a,b)=>walks.canStep(a,b,footHeight));
const actor=(p=[0,0],yaw=0,speed=0)=>({mode:'horse',p,yaw,speed,jumpHeight:0});
const run=(p,m,n,throttle=1,turn=0,shift=false,dt=1/60)=>{
 for(let i=0;i<n;i++)assert.ok(advanceBicycle(p,dt,throttle,turn,shift,m));
};
const close=(x,y,eps=1e-5)=>assert.ok(abs(x-y)<eps,x+' vs '+y);
campusTrees(new Scene(),{add(){}});
test('actual spawn, Main Mall cruise, acceleration, coasting, reverse, and bicycle handoff',()=>{
 const m=real(),p=actor([-484.6272743214771,43.2080977501644],Math.atan2(.46908209655,.88315456557));
 const spawn=g.initPlayer();assert.ok(m.fits(spawn.p,spawn.yaw));
 run(p,m,55,1,0,false,.075);close(p.speed*3.6,30);assert.equal(m.phase,'canter');
 run(p,m,26,1,0,true,.075);close(p.speed*3.6,48);assert.equal(m.phase,'gallop');
 assert.ok(m.jump(p));run(p,m,24,1,0,true,.075);assert.equal(m.leap,null);close(p.speed*3.6,48);
 run(p,m,36,0,0,false,.075);close(p.speed,0);assert.equal(m.phase,'standing');
 run(p,m,30,-1);assert.ok(p.speed<0);assert.equal(m.phase,'backward');
 run(p,m,24,0);p.mode='walk';assert.equal(advanceBicycle(p,.05,1,0,false,m),false);
 p.mode='bike';run(p,m,20);assert.ok(p.speed>0);run(p,m,30,-1);assert.equal(p.speed,0);
});
for(const [target,start,yaw] of [
 ['Buchanan Tower',[-385.31528831758,-145.4794580679],4.516039439535327],
 ['Ginkgo 2979',[-700.72660817001,34.80146612165578],0],
 ['Campus boundary',[-1023.0567228,747.64610059],4.319689898685965]
]){
 test(target+' stops a full sprint, blocks flight, permits retreat',()=>{
   const m=real(),p=actor(start,yaw,48/3.6),d=()=>hypot(p.p[0]-start[0],p.p[1]-start[1]);
   assert.ok(m.fits(p.p,yaw));assert.equal(m.jump(p),false);
   run(p,m,12,1,0,true,.075);
   assert.ok(d()>2.6&&d()<4.6&&m.hit&&m.fits(p.p,yaw));close(p.speed,0);
   const at=d();assert.ok(m.jump(p));run(p,m,115,0);
   close(d(),at);assert.equal(m.phase,'standing');
   run(p,m,60,-1);assert.ok(d()<at-.6);
   console.log(target,'stopped after',at.toFixed(3),'m');
 });
}
test('turn and pointer sweeps cannot rotate an elongated body through a narrow gate',()=>{
 const p=actor(),m=horseMotion((q,s)=>abs(s*2.15)<.52,()=>0,yes);
 m.rotate(p,Math.PI);assert.ok(p.yaw>0&&p.yaw<.25);
 const start=p.yaw;run(p,m,20,0,1);assert.ok(p.yaw-start<.047);
 run(p,m,18,0,-1);assert.ok(p.yaw<0);
});
test('jump rechecks obstacles introduced after it started',()=>{
 let wall=Infinity;
 const m=horseMotion((p)=>p[1]+2.15<wall,()=>0,yes),p=actor([0,0],0,48/3.6);
 assert.ok(m.jump(p));run(p,m,20,1,0,true);wall=8;
 run(p,m,90,1,0,true);assert.ok(p.p[1]+2.15<wall);assert.equal(m.leap,null);
 assert.equal(p.jumpHeight,0);assert.equal(p.speed,0);
});
const levels=[1.75,30/3.6,48/3.6];
const rig=horseRig(()=>0),rider=student(true);
rig.seat.add(rider.group);
for(const v of levels)test('four phases, contacts, no air jump, rider linkage at '+(v*3.6).toFixed(1)+' km/h',()=>{
 const m=field(),p=actor([0,0],0,v),dt=1/120,phases=new Set();
 const throttle=v? v<2?v/(30/3.6):1:0;
 m.gait=v;m.step=Number(!!v);rig.reset();
 assert.ok(m.jump(p));const j=m.leap;
 let apex=0,frontFirst=false,rearPushed=false,seatLift=0,lean=0;
 for(let i=0;i<260&&m.leap;i++){
   assert.equal(m.jump(p),false);
   run(p,m,1,throttle,0,v>9,dt);
   rig.draw(p,m,rider);rig.root.updateMatrixWorld(true);
   assert.equal(rider.group.parent,rig.seat);close(rider.group.position.length(),0);
   const torso=rider.group.children[0];lean=Math.max(lean,torso.rotation.x);seatLift=Math.max(seatLift,torso.position.y);
   phases.add(m.phase);apex=Math.max(apex,m.height);
   const [a,b,c,d]=rig.legs.map(l=>l.hoof.position.y);
   assert.ok(Math.min(a,b,c,d)>=0);
   if(m.phase==='take-off'&&a>.3&&b<.001&&d<.001)rearPushed=true;
   if(m.phase==='landing'&&a<.001&&c<.001&&b>.1&&d>.1)frontFirst=true;
   if(m.phase==='flight'&&m.air>.1&&m.air<.9)assert.ok(Math.min(a,b,c,d)>.01);
   if(m.phase==='flight')close(p.p[1],j.v*j.time,.0005);
   rig.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
 }
 for(const k of ['take-off','flight','landing','recovery'])assert.ok(phases.has(k));
 assert.ok(frontFirst&&rearPushed&&lean>.7&&seatLift>.16);
 close(apex,.235+.71*v/(48/3.6),.0004);assert.equal(m.height,0);assert.equal(m.leap,null);
 console.log('jump',v*3.6,'km/h',apex.toFixed(3),'m apex, air distance',(j.v*j.flight).toFixed(3),'m');
 assert.ok(m.jump(p));
});
for(const grade of [-.12,.12])test('graded jump '+grade+' and individual hoof levels',()=>{
 const f=(x,z)=>grade*z+.028*x,m=field(f),p=actor([1,0],0,30/3.6);
 const body=horseRig(f),r=student(true);body.seat.add(r.group);
 assert.ok(m.jump(p));run(p,m,235,0);
 body.draw(p,m,r);assert.equal(m.phase,'standing');assert.equal(m.height,0);
 for(const l of body.legs){const {x,y,z}=l.hoof.position;close(y+f(...p.p),f(x+p.p[0],z+p.p[1]),.001);}
});
test('phase follows signed travel and standing halts the stride clock',()=>{
 const m=field(),p=actor();run(p,m,60);
 const forward=m.cycle;run(p,m,100,-1);assert.ok(m.cycle>forward&&m.backing);
 run(p,m,100,0);const stopped=m.cycle;run(p,m,60,0);close(m.cycle,stopped);
});
test('west library steps admit a straight approach but stop a gallop into the handrail',()=>{
  const m=real(),yaw=2.05904747126;
  const lane=actor([-390.05291235971,11.77176591064],yaw,48/3.6);
  const rail=actor([-389.14289309240,13.48508576785],yaw,48/3.6);
  const start=rail.p;
  assert.ok(m.fits(rail.p,yaw));assert.equal(m.jump(rail),false);
  run(rail,m,12,1,0,true,.075);
  close(rail.speed,0);assert.ok(m.hit&&hypot(rail.p[0]-start[0],rail.p[1]-start[1])<4);
  m.reset();run(lane,m,6,1,0,true,.075);
  // The approach slopes downhill. Measure the flight from its apron.
  const base=support(...lane.p);run(lane,m,5,1,0,true,.075);
  assert.ok(!m.hit&&support(...lane.p)-base>1.5);
});
test('Main Mall road to south meadow, moving take-off and touchdown at local grade',()=>{
  const m=real(),p=actor([-230.06242554263,500.83995269883],2.76,30/3.6);
  const start=p.p;
  run(p,m,92);close(p.speed*3.6,30);assert.ok(!m.hit);
  assert.ok(hypot(start[0]-p.p[0],start[1]-p.p[1])>12);
  close(support(...p.p),96.273906229,.001);
  assert.ok(m.jump(p));run(p,m,36);assert.equal(m.phase,'flight');
  run(p,m,60,0);assert.equal(m.leap,null);close(p.jumpHeight,0);
  const body=horseRig(support),r=student(true);body.seat.add(r.group);
  body.draw(p,m,r);close(body.root.position.y,support(...p.p));
});


for(const grade of [0,.12,-.12])test('stationary rear anchors both hind soles on grade '+grade+' at every substep',()=>{
  const f=(x,z)=>grade*z+.028*x;
  const body=horseRig(f),r=student(true);body.seat.add(r.group);
  for(const speed of [0,.05,-.05]){
    const m=horseMotion((q)=>q[1]<=.01,f,yes),p=actor([4,0],.27,speed);
    body.reset();body.draw(p,m,r);body.root.updateMatrixWorld(true);
    const before=body.legs.map(l=>l.hoof.position.clone());
    assert.ok(m.jump(p));assert.equal(m.leap.v,0);
    let peak=0,seen=new Set(),minFront=Infinity;
    for(let i=0;i<230&&m.leap;i++){
      const duration=m.leap.pre+m.leap.hold+m.leap.lower+m.leap.settle;
      // Apply controls and repeated jump while rearing. Do not advance
      // beyond the last substep, when movement may resume normally.
      const active=m.leap.time+1/120<duration-1e-7;
      assert.equal(m.jump(p),false);
      m.rotate(p,1.2);
      run(p,m,1,active?1:0,active?.6:0,true,1/120);
      body.draw(p,m,r);body.root.updateMatrixWorld(true);
      assert.equal(m.height,0);assert.equal(p.jumpHeight,0);
      close(p.speed,0);close(p.yaw,.27);assert.deepEqual(p.p,[4,0]);
      seen.add(m.phase);
      for(let k=0;k<body.legs.length;k++){
        const l=body.legs[k],{x,y,z}=l.hoof.position;
        const wx=p.p[0]+cos(p.yaw)*x+sin(p.yaw)*z,wz=p.p[1]-sin(p.yaw)*x+cos(p.yaw)*z;
        const gap=y+f(...p.p)-f(wx,wz);
        if(l.fore){peak=Math.max(peak,gap);if(m.lift>.99)minFront=Math.min(minFront,gap);}
        else {close(l.hoof.position.distanceTo(before[k]),0,1e-8);close(gap,0,1e-8);close(l.hoof.rotation.x,0);}
      }
      assert.equal(r.group.parent,body.seat);close(r.group.position.length(),0);
      body.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    }
    for(const phase of ['rearing','lowering','recovery','standing'])assert.ok(seen.has(phase));
    assert.ok(!seen.has('flight')&&peak>.86&&peak<1.02&&minFront>.86);
    assert.equal(m.leap,null);assert.equal(m.phase,'standing');
    close(m.lift,0);close(m.display,0);
    body.legs.forEach((l,k)=>close(l.hoof.position.distanceTo(before[k]),0,1e-8));
    assert.ok(m.jump(p));
  }
});
