import {clamp,footHeight as ground,canWalk} from './simulation.js';

export function advanceBicycle(player,dt,throttle,turn,sprint=false,horse=null){
  if(player.mode==='horse'&&horse){horse.advance(player,dt,throttle,turn,sprint,sweepRide);return true;}
  if(player.mode!=='bike')return false;
  const sin=Math.sin(player.yaw),cos=Math.cos(player.yaw);
  const rise=(ground(player.p[0]+sin*3,player.p[1]+cos*3)-ground(...player.p))/3;
  const brake=throttle<0,boost=sprint&&throttle>0,drive=throttle>0?2.5*throttle*(boost?1.45:1):0;
  const drag=(.18+.08*player.speed)+clamp(rise*7,-1.4,3);
  const cruise=7.5;
  // Ease down from a sprint when the shift key is released.
  const cap=boost?cruise*1.35:Math.max(cruise,player.speed-2.5*dt);
  player.speed=clamp(player.speed+(drive-drag-(brake?7.4:0))*dt,0,cap);
  player.yaw+=turn*dt*(.78+clamp(player.speed/4,0,.70));
  sweepRide(player,player.speed*dt,canWalk);
  return true;
}

// Share the bicycle's short sweeps, with signed travel for backing up.
export function sweepRide(player,distance,fits,maxStep=.28){
  const length=Math.abs(distance),sign=Math.sign(distance);
  let done=0;
  if(length>.0001)while(done<length-.00001){
    const step=Math.min(maxStep,length-done),s=step*sign;
    const p=[player.p[0]+Math.sin(player.yaw)*s,player.p[1]+Math.cos(player.yaw)*s];
    if(!fits(p)){player.speed=0;break;}
    player.p=p;done+=step;
  }
  return sign*done;
}
