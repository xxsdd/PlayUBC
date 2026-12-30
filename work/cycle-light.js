import * as T from 'three';
import {canWalk} from './simulation.js';

// A shaped ground projection avoids a separate shadow map and extra light
// permutations for a single headlamp. Stop the beam at the first obstacle.
export const cycleLamp={beamPose:{value:new T.Vector4()},beamRange:{value:new T.Vector2()}};
const probe=new T.Vector4();
export function updateCycleLamp(player,map,night){
  const range=cycleLamp.beamRange.value,pose=cycleLamp.beamPose.value;
  if(map||night<.02||player.ride||player.mode==='walk'||player.mode==='horse'){range.set(0,0);return;}
  const [x,z]=player.p,u=Math.sin(player.yaw),v=Math.cos(player.yaw);
  const offset=player.mode==='ferrari'?2.1:player.mode==='moto'?.94:.60;
  const ax=x+u*offset,az=z+v*offset;
  if(range.x===0||Math.hypot(probe.x-ax,probe.y-az)>.38||Math.abs(probe.z-u)+Math.abs(probe.w-v)>.034){
    let end=11;
    for(let d=0;d<11;d+=.50)if(!canWalk([ax+d*u,az+d*v])){end=d;break;}
    range.y=end;
    probe.set(ax,az,u,v);
  }
  pose.set(ax,az,u,v);
  range.x=night;
}
