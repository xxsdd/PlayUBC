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
export function sceneDoors(player,stop,notice){
  const doors=scenes.map(room=>({room,...door(room.site)}));
  let current=null,pending=null,room=null,timeout;
  const distance=d=>Math.hypot(d.from[0]-player.p[0],d.from[1]-player.p[1]);
  const state=()=>({list:doors.map(({room:r,from})=>({id:r.id,title:r.title,site:r.site,author:r.author,door:from.slice()})),
    loading:pending&&current.room.id,active:room?.info.id??null,at:room?.at.slice()??null});
  function leave(){
    if(!current)return false;
    clearTimeout(timeout);
    pending?.abort();pending=null;
    room?.dispose();room=null;
    player.p=current.from.slice();player.yaw=current.yaw+Math.PI;player.pitch=0;
    stop();current=null;return true;
  }
  function enter(d){
    if(!d||current)return false;
    stop();current=d;
    const task=pending=new AbortController();
    // A GLB parse already in progress cannot be interrupted like fetch.
    // Return control immediately, even if an image decoder is still busy.
    timeout=setTimeout(()=>{if(task===pending)leave()},30000);
    createRoom(d.room,task.signal).then(result=>{
      if(task!==pending||task.signal.aborted){result.dispose();if(task===pending)leave();return}
      clearTimeout(timeout);
      pending=null;room=result;
      player.p=d.from.slice();player.yaw=d.room.spawn[2];player.pitch=d.room.spawn[3];
      stop();notice(d.room.title+' · @'+d.room.author);
    }).catch(error=>{
      if(pending===task){console.warn('Interior unavailable',error);leave()}
    });
    return true;
  }
  function interact(){
    if(current)return leave();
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
      if(dot>0&&depth<=.52+1e-6&&depth+dot>=.52-1e-6&&Math.abs(x*sz-z*sx)<1.3)return enter(d);
    }
    return false;
  }
  const query=new URLSearchParams(location.search);
  const initial=doors.find(d=>d.room.id===(query.get('scene')||query.get('door')));
  if(initial){
    const {from,yaw}=initial;
    Object.assign(player,{p:from.slice(),mode:'walk',yaw,pitch:0});
    if(query.has('scene'))enter(initial);
  }
  return {get room(){return room},get busy(){return !!current},doors,state,interact,leave,step};
}
