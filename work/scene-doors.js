import {arrivals,spot} from './commons-ground.js';
import {thresholds} from './room-sites.js';
import {scenes} from './scene-registry.js';
import {createRoom} from './scene-room.js';
import {facadeLights,crossesGlazing} from './entry-glazing.js';
import {openFloor} from './scene-format.mjs';

// Prefer surveyed approaches over the distant camera used for navigation.
export function door(site){
  if(site==='AMS Student Nest')return {from:[-116.995248,128.915853],yaw:.48869219+Math.PI};
  if(Object.hasOwn(thresholds,site)){
    const [u,v,du,dv]=thresholds[site], [x,z]=spot(du,dv);
    return {from:spot(u,v),yaw:Math.atan2(x,z)};
  }
  const {pos,center}=arrivals.get(site);
  return {from:pos.slice(),yaw:Math.atan2(center[0]-pos[0],center[1]-pos[1])};
}
export function sceneDoors(player,stop,notice,drone){
  const doors=scenes.map(room=>({room,...door(room.site)}));
  const glass=new Map(doors.map(d=>[d,facadeLights(d.room.id)]));
  const returns=new Map(doors.map(d=>[d,glass.get(d).filter(p=>p.length===5)]));
  let current=null,pending=null,room=null,timeout,warm=null,arrival=null;
  const distance=d=>Math.hypot(d.from[0]-player.p[0],d.from[1]-player.p[1]);
  const state=()=>({list:doors.map(({room:r,from})=>({id:r.id,title:r.title,site:r.site,author:r.author,door:from.slice()})),
    drone:{active:!!drone?.active,height:drone?.height??1.63},
    loading:pending&&current.room.id,active:room?.info.id??null,at:room?.at.slice()??null});
  function discard(){
    if(!warm)return;
    clearTimeout(warm.timer);
    warm.task.abort();warm.model?.dispose();warm=null;
  }
  // Retry two transient failures while the same entrance is in view. Leaving
  // its preload radius drops the whole slot, including any scheduled retry.
  function failure(slot,error){
    slot.error=error;
    const delay=[1200,4800][slot.attempt];
    slot.retry=delay?performance.now()+delay:Infinity;
  }
  // Keep at most one room decoded and reuse its exact instance on entry.
  function prepare(walking=false,phone=false){
    if(current)return;
    if(!drone?.active&&!walking){discard();return}
    const radius=phone?9:26;
    let nearby,best=radius;
    if(!drone?.active||drone.height<11)for(const d of doors){
      const r=distance(d);
      if(r<best){best=r;nearby=d}
    }
    if(warm&&nearby!==warm.d&&(nearby||distance(warm.d)>radius+5||drone?.height>14))discard();
    if(!nearby||warm&&(!warm.error||performance.now()<warm.retry))return;
    const attempt=warm?warm.attempt+1:0;
    discard();
    const task=new AbortController(),slot=warm={task,d:nearby,attempt};
    slot.timer=setTimeout(()=>{
      if(warm!==slot||slot.model)return;
      failure(slot,Error('Entrance preload timed out'));
      task.abort();
    },30000);
    slot.promise=createRoom(nearby.room,task.signal).then(model=>{
      if(task.signal.aborted){model.dispose();return}
      return slot.model=model;
    }).catch(error=>{if(!task.signal.aborted)failure(slot,error)})
      .finally(()=>clearTimeout(slot.timer));
  }
  // Both halves share an orthonormal door frame. Its origin doubles as
  // the return threshold even when the authored walking exit is off-axis.
  function transfer(from,angle,to,heading,offset){
    const x=player.p[0]-from[0],z=player.p[1]-from[1];
    const lateral=Math.max(-1.14,Math.min(1.14,x*Math.cos(angle)-z*Math.sin(angle)));
    to[0]+=offset*Math.sin(heading)+lateral*Math.cos(heading);
    to[1]+=offset*Math.cos(heading)-lateral*Math.sin(heading);
    player.yaw+=heading-angle;
  }
  function leave(crossing=false){
    discard();
    if(!current)return false;
    clearTimeout(timeout);
    pending?.abort();pending=null;
    const out=current.from.slice();
    if(crossing&&arrival&&room){
      player.p=room.at;
      transfer(arrival,arrival[2],out,current.yaw,.44);
    }else{player.yaw=current.yaw+Math.PI;player.pitch=0}
    player.p=out;
    if(crossing&&room){
      // Re-use the reverse view if the player turns straight back around.
      room.at[0]=room.info.spawn[0];room.at[1]=room.info.spawn[1];
      warm={d:current,task:new AbortController(),model:room};
    }else room?.dispose();
    room=null;arrival=null;
    if(!crossing)stop();
    current=null;return true;
  }
  function reverse(dx,dz){
    if(!room||(drone?.active&&drone.height>2.95))return false;
    arrival??=room.info.spawn;
    const [x,z,h]=arrival,s=Math.sin(h),c=Math.cos(h);
    const a=room.at[0]-x,b=room.at[1]-z,step=s*dx+c*dz;
    const depth=a*s+b*c;
    if(step>=0||depth+step>.045||depth<=-.3)return false;
    const f=Math.max(0,(.045-depth)/step);
    if(Math.abs((a+dx*f)*c-(b+dz*f)*s)>1.14)return false;
    room.at[0]+=dx*f;room.at[1]+=dz*f;
    return leave(true);
  }
  function attach(d,result,crossing){
    clearTimeout(timeout);
    pending=null;room=result;
    const [x,z,h,pitch]=d.room.spawn;
    room.enableFlight?.();
    if(drone?.active||crossing){
      arrival=[x,z,h];
      transfer(d.from,d.yaw,room.at,h,.055);
      if(drone?.active)drone.settle();
      else{
        if(!openFloor(d.room,...room.at)){room.at[0]=x;room.at[1]=z}
        stop();notice(d.room.title+' · @'+d.room.author);
      }
    }else{
      player.yaw=h;player.pitch=pitch;stop();notice(d.room.title+' · @'+d.room.author);
    }
    player.p=d.from.slice();
  }
  function cancelEntry(task,attempt,error){
    if(task!==pending)return;
    clearTimeout(timeout);
    // Stay on the outside of the threshold. Preserve the actual camera and
    // approach vector, including a drone flying diagonally through the door.
    const d=current;
    pending=null;current=null;task.abort();
    warm={task,d,attempt,cancelled:!error};
    if(error)failure(warm,error);
  }
  function enter(d,crossing=false){
    if(!d||current)return false;
    if(!drone?.active)stop();
    current=d;
    const slot=warm?.d===d&&!warm.error&&!warm.cancelled?warm:null;
    if(!slot)discard();
    else clearTimeout(slot.timer);
    warm=null;
    if(slot?.model){attach(d,slot.model,crossing);return true}
    const task=pending=slot?.task??new AbortController();
    // A GLB parse already in progress cannot be interrupted like fetch.
    // Return control immediately, even if an image decoder is still busy.
    timeout=setTimeout(()=>cancelEntry(task,slot?.attempt??0,Error('Room timed out')),30000);
    (slot?.promise??createRoom(d.room,task.signal)).then(result=>{
      if(task!==pending||task.signal.aborted){result?.dispose();if(task===pending)leave();return}
      if(!result)throw slot?.error??Error('Room unavailable');
      attach(d,result,crossing);
    }).catch(error=>{
      if(pending===task){console.warn('Interior unavailable',error);cancelEntry(task,slot?.attempt??0,error)}
    });
    return true;
  }
  function interact(){
    if(current)return leave();
    if(drone?.active&&drone.height>2.91)return false;
    if(player.mode!=='walk'||player.ride)return false;
    return enter(doors.find(d=>distance(d)<3.5));
  }
  function step(dx,dz){
    if(pending){
      const h=current.yaw;
      if(dx*Math.sin(h)+dz*Math.cos(h)>=-1e-6)return true;
      cancelEntry(pending,0);
      return false;
    }
    if(room){
      if(reverse(dx,dz))return true;
      const [x,z,h]=room.info.spawn,s=Math.sin(h),c=Math.cos(h);
      const a=room.at[0]-x,b=room.at[1]-z;
      if(crossesGlazing(returns.get(current),a*c-b*s,a*s+b*c,dx*c-dz*s,dx*s+dz*c,1.63))return true;
      if(room.move(dx,dz))leave();
      return true;
    }
    if(dx||dz)for(const d of doors){
      if(Math.abs(d.from[0]-player.p[0])>14||Math.abs(d.from[1]-player.p[1])>14)continue;
      const sx=Math.sin(d.yaw),sz=Math.cos(d.yaw),x=player.p[0]-d.from[0],z=player.p[1]-d.from[1];
      const dot=dx*sx+dz*sz,depth=x*sx+z*sz;
      const height=drone?.active?drone.height:1.63;
      if(crossesGlazing(glass.get(d),x*sz-z*sx,depth-.52,dx*sz-dz*sx,dot,height))return true;
      if(height>2.91){
        if(height<3.43&&Math.abs(x*sz-z*sx)<1.52&&(depth-.52)*(depth+dot-.52)<=0)return true;
        continue;
      }
      // A 2.6 m/s walk reaches the 52 cm threshold at exactly 200 ms.
      // Reprojecting the next frame's world coordinates can round to the
      // other side of that plane. Keep both frames inclusive within 1 µm.
      if(dot>0&&depth<=.52+1e-6&&depth+dot>=.52-1e-6){
        const f=Math.min(1,Math.max(0,(.52-depth)/dot));
        if(Math.abs((x+dx*f)*sz-(z+dz*f)*sx)>=(drone?.active?1.14:1.3))continue;
        // Holding forward on a failed connection must not start a request
        // on every frame. Backing out and returning or E still retries.
        if(warm?.d===d&&warm.error&&depth>=.52-1e-6)return true;
        player.p[0]+=dx*f;player.p[1]+=dz*f;
        return enter(d,true);
      }
    }
    return false;
  }
  const query=new URLSearchParams(location.search);
  const initial=doors.find(d=>d.room.id===(query.get('scene')||query.get('door')));
  if(initial){
    const {from,yaw}=initial;
    Object.assign(player,{p:from.slice(),mode:'walk',yaw,pitch:0});
    if(drone?.active&&!query.has('scene')){
      player.p[0]-=3.5*Math.sin(yaw);player.p[1]-=3.5*Math.cos(yaw);
    }
    if(query.has('scene'))enter(initial);
  }
  return {get room(){return room},get busy(){return !!current},get loading(){return !!pending},
    get preview(){return warm?.model?warm:null},get activeDoor(){return current},prepare,reverse,doors,state,interact,leave,step};
}
