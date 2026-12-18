import junction from './junction.json';
import {makePath, pointOn} from './simulation.js';

export {junction};
export const signalCycle=34;
export const paths=junction.lanes.map(lane=>makePath(lane.path));
export function lightState(time,group){
  const t=((time+signalCycle-group*17)%signalCycle+signalCycle)%signalCycle;
  return t<13?'green':t<15.5?'amber':'red';
}
export function carState(index,time){
  const laneIndex=index%4,lane=junction.lanes[laneIndex],path=paths[laneIndex];
  const follower=index>=4;
  const phase=((time+signalCycle-lane.group*17)%signalCycle+signalCycle)%signalCycle;
  const waitAt=lane.stop-(follower?12:5.7);
  const go=phase-(follower?2.5:.7);
  const maxSpeed=9.8, acceleration=3.5, ramp=maxSpeed/acceleration;
  let distance, speed, visible=true;
  if(phase<16.9){
    const seconds=Math.max(0,go);
    speed=Math.min(maxSpeed,seconds*acceleration);
    distance=waitAt+(seconds<ramp?.5*acceleration*seconds**2:maxSpeed*(seconds-ramp/2));
    visible=distance<path.length-2;
  }else{
    // Approach at cruising speed, then decelerate to the individual queue position.
    const left=Math.max(0,(follower?32.2:29.5)-phase),brake=2.8;
    speed=Math.min(maxSpeed,left*brake);
    distance=waitAt-(left<maxSpeed/brake?.5*brake*left**2:maxSpeed*(left-maxSpeed/(2*brake)));
    visible=distance>2;
  }
  const p=pointOn(path,distance),a=pointOn(path,distance-.9),b=pointOn(path,distance+.9);
  return {p,yaw:Math.atan2(b[0]-a[0],b[1]-a[1]),speed,distance,visible,braking:phase>=17&&speed<9.7||phase<3&&speed<1};
}
