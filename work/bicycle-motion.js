import {clamp,footHeight as ground,canWalk} from './simulation.js';

export function advanceBicycle(player,dt,throttle,turn,sprint=false){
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
  const length=player.speed*dt,step=Math.min(.28,length);
  if(length>.0001){
    let done=0;while(done<length-.00001){
      const s=Math.min(step,length-done),p=[player.p[0]+Math.sin(player.yaw)*s,player.p[1]+Math.cos(player.yaw)*s];
      if(!canWalk(p)){player.speed=0;break;}player.p=p;done+=s;
    }
  }
  return true;
}
