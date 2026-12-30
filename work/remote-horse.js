import {horseRig} from './horse-rig.js';
import {S,mix,clamp} from './horse-motion.mjs';

// The peer group already interpolates position and yaw. Derive the gait
// from that motion, without running collision or moving the rider twice.
export function remoteHorse(floor,rider){
  const rig=horseRig(floor),pose={p:[0,0],yaw:0};
  rig.seat.add(rider.group);
  const motion={clock:0,cycle:0,steer:0,compression:0,landing:0,extension:0};
  const rearPose={stand:true},airPose={stand:false,pre:0,flight:1,time:.5,k:0};
  let ready=false;
  function reset(){
    motion.gait=motion.step=motion.cycle=motion.lift=0;
    ready=false;
    rig.reset();
  }
  reset();
  function step(pos,yaw,dt,percent,teleport){
    const {x,y,z}=pos;
    const dx=x-pose.p[0],dz=z-pose.p[1];
    const distance=Math.hypot(dx,dz);
    if(teleport||distance>3)reset();
    const travelled=ready?distance:0;
    const gain=1-Math.exp(-14*dt);
    motion.clock+=dt;
    motion.gait=mix(motion.gait,Math.min(13.34,travelled/Math.max(.001,dt)),gain);
    const v=motion.gait;
    motion.step=S(v,0,.6);
    motion.stride=Math.max(1.38,v/(.79+S(v,1.5,4)*.63+S(v,4,8)*.25+S(v,8,13.34)*.52));
    motion.cycle+=travelled/motion.stride;
    motion.backing=dx*Math.sin(yaw)+dz*Math.cos(yaw)<0;
    motion.lift=mix(motion.lift,clamp(percent/100),ready?gain:1);
    motion.height=Math.max(0,y-floor(x,z));
    const rear=motion.lift>.01,air=S(motion.height,.035,.45);
    motion.leap=rear?rearPose:air>0?airPose:null;
    motion.tilt=-.515*motion.lift;
    motion.fold=rear?.25*motion.lift:air;
    motion.air=motion.front=motion.rear=air;
    airPose.k=clamp(v/13.34);
    pose.p[0]=x;pose.p[1]=z;pose.yaw=yaw;
    rig.draw(pose,motion,rider);
    // Keep hoof locks in world coordinates, but present in the peer frame.
    rig.root.position.set(0,-motion.height,0);
    rig.root.rotation.y=0;
    ready=true;
  }
  return {root:rig.root,reset,step};
}
