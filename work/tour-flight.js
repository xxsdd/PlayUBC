// The free camera borrows local navigation coordinates. The network and
// achievements keep the launch pose, even across indoor coordinate systems.
export function tourFlight(player,world,canWalk,inside,ground){
  let origin=null,height=1.65,previous=false,roofs;
  const terrain=world.terrain;
  function toggle(walkChase){
    if(origin){
      Object.assign(player,origin);
      origin=null;height=1.65;
      return previous;
    }
    previous=walkChase;
    origin={p:player.p.slice(),yaw:player.yaw,pitch:player.pitch,mode:'walk'};
    height=1.65;
    return false;
  }
  function roof(p){
    // Preserve surveyed arcades and exterior door recesses below the roof.
    if(canWalk(p,true))return 0;
    if(!roofs){
      roofs=world.buildings.map(([,h,,rings])=>{
        let l=Infinity,b=l,r=-l,t=r;
        for(const [x,z] of rings[0]){l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,z);t=Math.max(t,z)}
        return {h:h||14,rings,l,b,r,t};
      });
    }
    let h=2.8;
    for(const box of roofs){
      if(p[0]<box.l||p[0]>box.r||p[1]<box.b||p[1]>box.t)continue;
      if(inside(p,box.rings[0])&&!box.rings.slice(1).some(hole=>inside(p,hole)))h=Math.max(h,box.h+1.8);
    }
    return h;
  }
  const allowed=p=>p[0]>terrain.x&&p[1]>terrain.z&&p[0]<terrain.x+terrain.step*(terrain.nx-1)&&
    p[1]<terrain.z+terrain.step*(terrain.nz-1);
  function advance(dt,forward,left,up,fast,doors){
    const room=doors.room;
    const speed=(room?(fast?6.5:2.8):(fast?24:4.8))*dt/Math.max(1,Math.hypot(forward,left));
    const sn=Math.sin(player.yaw),cs=Math.cos(player.yaw);
    const x=(sn*forward+cs*left)*speed,z=(cs*forward-sn*left)*speed,y=up*dt*(room?2.65:fast?12:3.7);
    if(!x&&!y&&!z)return;
    if(doors.loading&&doors.step?.(x,z)!==false)return;
    if(room){
      if(doors.reverse(x,z))return;
      height=room.fly(height,x,y,z);
      return;
    }
    const p=player.p;
    const steps=Math.ceil(Math.max(Math.hypot(x,z),Math.abs(y))/.14)||1;
    for(let i=0;i<steps;i++){
      const next=height+y/steps;
      if(y>0||next>roof(p)+.28)height=Math.min(145,Math.max(.32,next));
      if(doors.step(x/steps,z/steps))return;
      for(const [axis,delta] of [[0,x],[1,z]]){
        if(!delta)continue;
        const q=p.slice();q[axis]+=delta/steps;
        if(allowed(q)&&height>roof(q)+.22&&Math.abs(ground(...p)-ground(...q))<height+.65)p[axis]=q[axis];
      }
    }
  }
  return {get active(){return !!origin},get height(){return height},get body(){return origin??player},
    toggle,advance,settle(){height=Math.min(height,2.86)}};
}
