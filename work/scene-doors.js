import {arrivals,spot} from './commons-ground.js';
import {thresholds} from './room-sites.js';
import {scenes} from './scene-registry.js';
import {createRoom} from './scene-room.js';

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
  let current=null,pending=null,room=null,timeout,warm=null,arrival=null;
  const distance=d=>Math.hypot(d.from[0]-player.p[0],d.from[1]-player.p[1]);
  const state=()=>({list:doors.map(({room:r,from})=>({id:r.id,title:r.title,site:r.site,author:r.author,door:from.slice()})),
    drone:{active:!!drone?.active,height:drone?.height??1.63},
    loading:pending&&current.room.id,active:room?.info.id??null,at:room?.at.slice()??null});
  function discard(){
    if(!warm)return;
    warm.task.abort();warm.model?.dispose();warm=null;
  }
  // Keep at most one room decoded and reuse its exact instance on entry.
  function prepare(){
    if(current)return;
    if(!drone?.active){discard();return}
    const nearby=doors.find(d=>distance(d)<16&&drone.height<6);
    if(warm&&(!nearby||nearby!==warm.d)&&(nearby||distance(warm.d)>20||drone.height>10))discard();
    if(!nearby||warm)return;
    const task=new AbortController(),slot=warm={task,d:nearby};
    slot.promise=createRoom(nearby.room,task.signal).then(model=>{
      if(task.signal.aborted){model.dispose();return}
      return slot.model=model;
    }).catch(error=>{slot.error=error});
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
  function leave(flying=false){
    discard();
    if(!current)return false;
    clearTimeout(timeout);
    pending?.abort();pending=null;
    const out=current.from.slice();
    if(flying&&arrival&&room){
      player.p=room.at;
      transfer(arrival,arrival[2],out,current.yaw,.44);
    }else{player.yaw=current.yaw+Math.PI;player.pitch=0}
    player.p=out;
    if(flying&&room){
      // Re-use the reverse view if the pilot turns straight back around.
      room.at[0]=room.info.spawn[0];room.at[1]=room.info.spawn[1];
      warm={d:current,task:new AbortController(),model:room};
    }else room?.dispose();
    room=null;arrival=null;
    if(!flying)stop();
    current=null;return true;
  }
  function reverse(dx,dz){
    if(!room||!drone?.active||drone.height>2.95)return false;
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
  function attach(d,result){
    clearTimeout(timeout);
    pending=null;room=result;
    const [x,z,h,pitch]=d.room.spawn;
    if(drone?.active){
      room.enableFlight?.();
      arrival=[x,z,h];
      transfer(d.from,d.yaw,room.at,h,.055);
      drone.settle();
    }else{
      player.yaw=h;player.pitch=pitch;stop();notice(d.room.title+' · @'+d.room.author);
    }
    player.p=d.from.slice();
  }
  function enter(d){
    if(!d||current)return false;
    if(!drone?.active)stop();
    current=d;
    const slot=warm?.d===d&&!warm.error?warm:null;
    if(!slot)discard();
    warm=null;
    if(slot?.model){attach(d,slot.model);return true}
    const task=pending=slot?.task??new AbortController();
    // A GLB parse already in progress cannot be interrupted like fetch.
    // Return control immediately, even if an image decoder is still busy.
    timeout=setTimeout(()=>{if(task===pending)leave()},30000);
    (slot?.promise??createRoom(d.room,task.signal)).then(result=>{
      if(task!==pending||task.signal.aborted){result?.dispose();if(task===pending)leave();return}
      if(!result)throw slot?.error??Error('Room unavailable');
      attach(d,result);
    }).catch(error=>{
      if(pending===task){console.warn('Interior unavailable',error);leave()}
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
    if(pending)return true;
    if(room){
      if(room.move(dx,dz))leave();
      return true;
    }
    if(dx||dz)for(const d of doors){
      if(distance(d)>2.5)continue;
      const sx=Math.sin(d.yaw),sz=Math.cos(d.yaw),x=player.p[0]-d.from[0],z=player.p[1]-d.from[1];
      const dot=dx*sx+dz*sz,depth=x*sx+z*sz;
      // A 2.6 m/s walk reaches the 52 cm threshold at exactly 200 ms.
      // Reprojecting the next frame's world coordinates can round to the
      // other side of that plane. Keep both frames inclusive within 1 µm.
      if(dot>0&&depth<=.52+1e-6&&depth+dot>=.52-1e-6){
        const f=drone?.active?Math.min(1,Math.max(0,(.52-depth)/dot)):0;
        if(Math.abs((x+dx*f)*sz-(z+dz*f)*sx)>=(drone?.active?1.14:1.3))continue;
        player.p[0]+=dx*f;player.p[1]+=dz*f;
        return enter(d);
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
