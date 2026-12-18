import * as T from 'three';
import {createRoom} from './scene-room.js';
const info=globalThis.__playUBCRooms[0];
const renderer=new T.WebGLRenderer({antialias:true});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
document.body.appendChild(renderer.domElement);
const keys=new Set();
let yaw,pitch,previous=0;
function size(){renderer.setSize(innerWidth,innerHeight)}
size();addEventListener('resize',size);
addEventListener('blur',()=>keys.clear());
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('keydown',e=>keys.add(e.code));
addEventListener('pointermove',e=>{
  if(!e.buttons)return;
  yaw-=e.movementX*.003;pitch=T.MathUtils.clamp(pitch-e.movementY*.003,-1.4,1.4);
});
createRoom(info).then(room=>{
  function reset(){
    [room.at[0],room.at[1],yaw,pitch]=info.spawn;
    keys.clear();
  }
  reset();
  function tick(now){
    const dt=Math.min(.065,(now-previous)/1000);previous=now;
    const f=keys.has('KeyW')-keys.has('KeyS'),l=keys.has('KeyA')-keys.has('KeyD');
    yaw+=(keys.has('ArrowLeft')-keys.has('ArrowRight'))*dt*1.7;
    const d=dt*2.6/Math.max(1,Math.hypot(f,l));
    if(keys.has('KeyE')||room.move(d*(Math.sin(yaw)*f+Math.cos(yaw)*l),d*(Math.cos(yaw)*f-Math.sin(yaw)*l)))reset();
    room.render(renderer,innerWidth/innerHeight,yaw,pitch);
    window.scenePreview={id:info.id,at:room.at.slice(),yaw};
    requestAnimationFrame(tick);
  }
  tick(0);
}).catch(error=>{console.error(error);document.body.textContent=error.message});
