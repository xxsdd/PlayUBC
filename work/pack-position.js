import {arrivals} from './commons-ground.js';
import {canWalk,footHeight} from './simulation.js';
export function position(p){
  const {pos,center}=arrivals.get(p.site);
  const x=pos[0]+p.offset[0],z=pos[1]+p.offset[1],y=footHeight(x,z);
  const large=p.parts.length||['cafe','pavilion'].includes(p.kind);
  const radius=large?2:.35;
  for(const dx of [-radius,0,radius]) for(const dz of [-radius,0,radius]){
    if(!canWalk([x+dx,z+dz])||Math.abs(footHeight(x+dx,z+dz)-y)>.32)throw Error('Choose a clear, level offset for '+p.id);
  }
  const bearing=Math.atan2(center[0]-pos[0],center[1]-pos[1]);
  const distance=large?6:p.kind==='cat'?2.35:3.7;
  for(let i=0;i<16;i++){
    const yaw=bearing+i*Math.PI/8;
    const from=[x-Math.sin(yaw)*distance,z-Math.cos(yaw)*distance];
    if([.25,.5,.75,1].every(t=>canWalk([x+(from[0]-x)*t,z+(from[1]-z)*t]))&&Math.abs(footHeight(...from)-y)<.6)
      return {x,y,z,from,yaw,pitch:p.kind==='cat'?-.43:large?-.04:-.18};
  }
  throw Error('No approach for '+p.id);
}
