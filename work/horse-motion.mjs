// Metres and seconds. Predict safe landings but keep testing the entire
// footprint at every substep, even in the airborne part of a stride.
const {sin,cos,abs,min,max}=Math;
export const clamp=(x,l=0,h=1)=>max(l,min(h,x));
export const S=(x,l=0,h=1)=>{const a=clamp((x-l)/(h-l));return a*a*(3-2*a)};
export const mix=(a,b,t)=>a+(b-a)*t;
const approach=(x,target,amount)=>x+clamp(target-x,-amount,amount);
export function horseMotion(room,floor,trunks,canStep=()=>true){
  const m={fits,rotate,advance,jump,reset,describe};
  function reset(){
    Object.assign(m,{leap:null,phase:'standing',height:0,cycle:0,clock:0,steer:0,step:0,
      lift:0,display:0,compression:0,front:0,rear:0,fold:0,tilt:0,extension:0,landing:0,air:0,hit:false,
      gait:0,stride:1.58,backing:false,pivot:0,delta:0});
  }
  reset();
  function fits([x,z],yaw){
    const s=sin(yaw),c=cos(yaw);
    if(!trunks(x,z,s,c)||!room([x,z],s,c))return false;
    const y=floor(x,z);
    for(const d of [-.73,.68])for(const r of [-.21,.21]){
      if(abs(floor(x+d*s+r*c,z+d*c-r*s)-y)>.55)return false;
    }
    return true;
  }
  function rotate(p,angle){
    if(m.leap||!Number.isFinite(angle))return;
    const n=Math.ceil(abs(angle)/.047);
    for(let i=0;i<n;i++){
      const yaw=p.yaw+angle/n;
      if(!fits(p.p,yaw))break;
      p.yaw=yaw;m.pivot+=angle/n;
    }
  }
  function jump(p){
    if(m.leap||p.ride||p.mode!=='horse'||p.jumpHeight>.001||!fits(p.p,p.yaw))return false;
    // Stationary input is a rear, not a vertical jump. The hind feet
    // stay planted for the entire action, including lowering and settling.
    const stand=abs(p.speed)<.10;
    if(stand){
      p.speed=0;
      const y=floor(...p.p);
      m.leap={time:0,pre:.62,hold:.18,lower:.62,settle:.18,flight:0,k:0,v:0,launch:y,end:y,stand:true};
      m.height=m.air=m.gait=m.step=m.steer=m.pivot=0;
      m.phase='rearing';return true;
    }
    const v=p.speed,k=clamp(abs(v)/(48/3.6)),pre=.30-.084*k;
    const flight=Math.sqrt(8*(.235+.71*k)/9.81);
    const s=sin(p.yaw),c=cos(p.yaw),[x,z]=p.p;
    const at=t=>[x+s*t*v,z+c*t*v],launch=floor(...at(pre)),end=floor(...at(pre+flight));
    const n=Math.ceil(abs(v)*(pre+flight)/.115);
    let prev=floor(x,z);
    for(let i=1;i<=n;i++){
      const t=i/n*(pre+flight),pt=at(t),y=floor(...pt),u=(t-pre)/flight;
      if(!fits(pt,p.yaw)||abs(y-prev)>.31||
         (u>0&&y>mix(launch,end,u)+4.905*flight*flight*u*(1-u)+.045))return false;
      prev=y;
    }
    m.leap={time:0,pre,flight,k,v,launch,end,stand};
    m.phase='take-off';return true;
  }
  function rearPose(p){
    const j=m.leap,t=j.time,down=j.pre+j.hold,finish=down+j.lower,total=finish+j.settle;
    const raise=S(t,.055,j.pre)*(1-S(t,down,finish));
    // Rotation changes the body's balance above the same two hind hooves.
    m.phase=t<down?'rearing':t<finish?'lowering':'recovery';
    m.height=0;m.air=0;m.rear=0;
    m.lift=raise;m.front=raise;m.display=S(t,0,j.pre)*(1-S(t,down,total));
    m.fold=.25*raise;m.extension=.02*raise;
    m.landing=0;m.compression=.045*sin(Math.PI*S(t,0,.19));
    m.tilt=-.515*raise;
    if(t>=total){
      m.leap=null;m.phase=phaseName(p.speed);
      m.height=m.air=m.lift=m.front=m.rear=m.display=m.fold=m.extension=m.landing=m.compression=m.tilt=0;
    }
  }
  function jumpPose(p){
    if(m.leap.stand){rearPose(p);return;}
    const j=m.leap,t=j.time,pre=j.pre,u=clamp((t-pre)/j.flight),after=t-pre-j.flight;
    const a=clamp(t/pre),recover=S(after,.148,.428),load=sin(Math.PI*S(a,0,.84));
    const push=S(a,.38,1),reach=S(u,.48,1),touch=S(after,0,.155);
    m.phase=t<pre-1e-8?'take-off':after< -1e-8?'flight':after<.155?'landing':'recovery';
    m.air=u;
    m.lift=0;m.display=0;
    m.front=S(a,.3,1)*(1-reach);
    m.rear=S(u,0,.41)*(1-touch);
    m.extension=S(a,.2,1)*(1-S(after,.02,.35));
    m.fold=S(a,.42,1)*(1-recover);
    m.landing=sin(Math.PI*S(after,0,.33));
    m.compression=.105*load+.117*m.landing;
    m.tilt=-.32*m.lift-.215*push+.402*S(u,.07,.98)-.187*S(after,0,.31);
    m.height=after<0&&t>pre?max(0,mix(j.launch,j.end,u)+4.905*j.flight*j.flight*u*(1-u)-floor(...p.p)):0;
    if(after>=.428){m.leap=null;m.air=0;m.tilt=0;m.phase=phaseName(p.speed);}
  }
  function phaseName(v){
    return v<-.01?'backward':v>10.1?'gallop':v>5.3?'canter':v>2.35?'trot':v>.01?'walk':'standing';
  }
  function advance(p,dt,throttle,turn,sprint,sweep){
    m.delta=0;m.hit=false;
    const n=max(1,Math.ceil(dt*75)),h=dt/n;
    for(let i=0;i<n;i++){
      m.clock+=h;
      const j=m.leap,locked=j&&j.time<j.pre+j.flight;
      if(j?.stand){
        // Ignore steering, throttle and sprint until both forehooves
        // have returned to the ground and the balance has settled.
        p.speed=0;j.time+=h;jumpPose(p);continue;
      }
      if(!j)rotate(p,turn*h*(1.46-.64*S(abs(p.speed),4,14)));
      if(locked)p.speed=j.v;
      else{
        const target=throttle>=0?throttle*(sprint?48:30)/3.6:throttle*1.95;
        const slope=(floor(p.p[0]+sin(p.yaw),p.p[1]+cos(p.yaw))-floor(...p.p))*Math.sign(target);
        const accel=!target?5.5:target*p.speed<0?7.8:target<0?2.5:
          abs(p.speed)>target?5:(sprint?4.3:2.05+1.2*S(p.speed,1.5,4))*clamp(1-1.65*slope,.35,1.25);
        p.speed=approach(p.speed,target,h*accel);
      }
      const d=p.speed*h,y=floor(...p.p);
      const moved=sweep(p,d,q=>fits(q,p.yaw)&&abs(floor(...q)-y)<.32&&canStep(p.p,q),.12);
      if(abs(moved-d)>.00011){
        m.hit=true;
        if(j){j.v=0;j.end=floor(...p.p);}
      }
      m.delta+=moved;
      if(j){j.time+=h;jumpPose(p);}
      else m.phase=phaseName(p.speed);
      const v=abs(p.speed),rate=.79+S(v,1.5,4)*.63+S(v,4,8)*.25+S(v,8,13.34)*.52;
      m.stride=max(1.38,v/rate);
      m.cycle+=abs(moved)/m.stride;
      if(v>.01)m.backing=p.speed<0;
    }
    const spin=clamp(m.pivot/max(dt,.001),-1,1);
    m.cycle+=abs(m.pivot)*.63*(1-S(abs(p.speed),.3,2));
    m.pivot=0;
    m.steer=mix(m.steer,spin,1-Math.exp(-10*dt));
    m.step=mix(m.step,max(S(abs(p.speed),0,.54),abs(spin)),1-Math.exp(-15*dt));
    m.gait=mix(m.gait,abs(p.speed),1-Math.exp(-10*dt));
    p.jumpHeight=m.height;
  }
  function describe(){return {phase:m.phase,cycle:m.cycle,height:m.height,front:m.front,rear:m.rear,
    lift:m.lift,inPlace:!!m.leap?.stand,pitch:m.tilt,load:m.compression,contact:m.hit,turn:m.steer,fold:m.fold};}
  return m;
}
