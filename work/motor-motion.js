import {clamp,canWalk,footHeight} from './simulation.js';

const spec={
  moto:{width:.34,length:1.02,base:1.46,power:8.7,limit:24,boost:32,lock:.55},
  ferrari:{width:.98,length:2.17,base:2.5,power:10.5,limit:31,boost:43,lock:.57}
};
export const powered=mode=>mode==='moto'||mode==='ferrari';
export function fits(mode,x,z,yaw,free=canWalk){
  const {width:w,length:l}=spec[mode],s=Math.sin(yaw),c=Math.cos(yaw);
  if(!free([x,z]))return false;
  for(let i=-2;i<=2;i++){
    const d=i*l/2,px=x+s*d,pz=z+c*d;
    if(!free([px-w*c,pz+w*s])||!free([px+w*c,pz-w*s])||(i!==0&&!free([px,pz])))return false;
  }
  return true;
}
// Sweep the body even when stationary so a fast drag cannot swing through walls.
export function rotateMotor(p,delta,free=canWalk){
  const steps=Math.ceil(Math.abs(delta)/.065);
  for(let i=0;i<steps;i++){
    const next=p.yaw+delta/steps;
    if(!fits(p.mode,p.p[0],p.p[1],next,free))break;
    p.yaw=next;
  }
}
export function parkingSpace(mode,[x,z],yaw){
  if(fits(mode,x,z,yaw))return [x,z];
  for(let r=.5;r<=3;r+=.5)for(let k=0;k<12;k++){
    const a=k*Math.PI/6+ yaw,px=x+r*Math.sin(a),pz=z+r*Math.cos(a);
    if(fits(mode,px,pz,yaw))return [px,pz];
  }
  return null;
}
export function resetMotor(p){
  p.steer=p.reverseTime=p.speed=0;p.braking=false;
}
const approach=(x,target,amount)=>x+clamp(target-x,-amount,amount);
export function driveMotor(p,dt,throttle,turn,boost,free=canWalk){
  const cfg=spec[p.mode],v=p.speed;
  p.steer=approach(p.steer||0,clamp(turn,-1,1),dt*(turn?4:6));
  p.braking=throttle*v<0;
  if(throttle<0&&v<=0)p.reverseTime=(p.reverseTime||0)+dt;
  else p.reverseTime=0;
  const dir=throttle<0&&(v<0||p.reverseTime>.32)?-1:throttle>0?1:0;
  if(p.braking)p.speed=approach(v,0,dt*17);
  else if(dir){
    const [x,z]=p.p,s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    const grade=(footHeight(x+s,z+c)-footHeight(x-s,z-c))*.5;
    const target=dir<0?-5:(boost?cfg.boost:cfg.limit)*throttle;
    const a=dir<0?4:Math.max(2,cfg.power*(boost?1.28:1)-grade*7-v*.14);
    p.speed=approach(v,target,a*dt);
  }else p.speed=approach(v,0,dt*(1.7+Math.abs(v)*.062));
  const travel=(p.speed+v)*.5*dt;
  if(!travel)return 0;
  const wheelAngle=cfg.lock*p.steer/(1+.013*v*v);
  const steps=Math.ceil(Math.abs(travel)/.22),length=travel/steps;
  const turnStep=length*Math.tan(wheelAngle)/cfg.base;
  for(let i=0;i<steps;i++){
    const yaw=p.yaw+turnStep;
    const x=p.p[0]+Math.sin(yaw)*length,z=p.p[1]+Math.cos(yaw)*length;
    if(!fits(p.mode,x,z,yaw,free)){const impact=Math.abs(p.speed);p.speed=0;p.braking=true;return impact}
    p.p[0]=x;p.p[1]=z;p.yaw=yaw;
  }
  return 0;
}
