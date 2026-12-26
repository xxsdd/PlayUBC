import {vehicleAudio} from './vehicle-audio.js';
import {bicycleAudio} from './bicycle-audio.js';
import {shoePlayer} from './footsteps.js';
import {campusMusic} from './campus-music.js';
import {campusAmbience} from './campus-ambience.js';

async function loadAudio(name){
  const url=globalThis.__playUBCAudio?.[name];
  if(!url)throw Error('Missing audio manifest');
  // The standalone build embeds the bytes. Shader compilation can keep the
  // main thread busy past the network deadline even for a local data URL.
  const response=await fetch(url,url.startsWith('data:')?undefined:{signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw Error('Audio asset '+response.status);
  return response.arrayBuffer();
}
export function gameAudio(storage){
  const key='ubc.muted.v1';
  let selectMusic,environment;
  let muted=false,ctx,master,noise,bicycle,onMap=false,burstAt=0,motors,walk,lastMode='walk',startPending=false;
  try{muted=storage?.getItem(key)==='1'}catch{}
  function unlock(){
    if(document.hidden||muted||!window.AudioContext)return;
    if(!ctx){
      try{ctx=new AudioContext({latencyHint:'interactive'})}catch{return}
      master=ctx.createGain();
      const limiter=ctx.createDynamicsCompressor();
      master.gain.value=.52;
      master.connect(limiter).connect(ctx.destination);
      selectMusic=campusMusic(ctx,master,loadAudio);
      if(globalThis.__playUBCAudio?.life)environment=campusAmbience(ctx,master,loadAudio);
      motors=vehicleAudio(ctx,master,loadAudio);
      bicycle=bicycleAudio(ctx,master);
      motors.ready.then(bank=>{if(bank)walk=shoePlayer(ctx,master,bank)});
      noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }
  function level(){
    if(!ctx)return;
    const t=ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(muted||document.hidden||onMap?0:.52,t,.012);
  }
  function toggle(){
    muted=!muted;
    try{storage?.setItem(key,muted?'1':'0')}catch{}
    unlock();level();
  }
  for(const type of ['pointerdown','pointerup','keydown'])addEventListener(type,unlock,true);
  document.addEventListener('visibilitychange',()=>{
    level();
    if(document.hidden){bicycle?.stop();motors?.stop();walk?.(0,0);startPending=false}
    else unlock();
  });
  function source(type){
    if(type==='noise'){
      const s=ctx.createBufferSource();s.buffer=noise;s.loop=true;return s;
    }
    const s=ctx.createOscillator();s.type=type;return s;
  }
  // Short enveloped filtered noise, or a pitched sweep, with optional stereo pan.
  function hit(type,t,duration,volume,from,to,pan=0){
    const s=source(type),g=ctx.createGain();
    let pitch=s.frequency;
    if(type==='noise'){
      const filter=ctx.createBiquadFilter();
      filter.type='bandpass';filter.Q.value=.7;
      pitch=filter.frequency;
      s.connect(filter).connect(g);
    }else s.connect(g);
    pitch.setValueAtTime(from,t);pitch.exponentialRampToValueAtTime(to,t+duration);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.006);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    if(ctx.createStereoPanner&&pan){
      const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p).connect(master);
    }else g.connect(master);
    s.start(t);s.stop(t+duration+.01);
  }
  function firework(origin,end,flight,age,camera){
    if(!ctx||ctx.state!=='running'||muted||document.hidden||onMap||age>flight+.12)return;
    const now=ctx.currentTime;
    // Bound voices even when a crowded room launches many events at once.
    if(now<burstAt)return;
    const distance=end.distanceTo(camera.position);
    if(distance>155)return;
    burstAt=now+.085;
    const gain=1/(1+(distance/37)**2);
    const pan=point=>point.clone().sub(camera.position).normalize()
      .applyQuaternion(camera.quaternion.clone().invert()).x*.85;
    const dt=Math.max(0,flight-age);
    if(dt>.055){
      hit('noise',now,dt,.22*gain,820,4400,pan(origin));
      hit('sine',now,dt,.047*gain,660,1780,pan(origin));
    }
    const t=now+dt+distance/343,p=pan(end);
    hit('sine',t,.61,.55*gain,133,35,p);
    hit('noise',t,.86,.83*gain,1630,72,p);
    for(let i=0;i<6;i++)hit('noise',t+.06+i*.062+Math.random()*.035,.117,
      gain*.14*(1-i*.11),4800,1210,p+(i%2?.13:-.13));
  }
  function update(player,map,distance,sprint,throttle=0,impact=0,chase=true,dt=0){
    if(map!==onMap){onMap=map;level()}
    const {mode}=player;
    const powered=mode==='ferrari'||mode==='moto';
    if(mode!==lastMode){startPending=powered;lastMode=mode}
    if(!ctx||muted||document.hidden||onMap||ctx.state!=='running'){
      bicycle?.stop();motors?.stop();walk?.(0,0);
      if(muted||document.hidden||onMap)startPending=false;
      return;
    }
    walk?.(mode==='walk'&&!player.jumpHeight&&!player.ride?distance:0,dt);
    if(mode!=='bike')bicycle.stop();
    if(powered){
      if(motors.update(player,throttle,sprint,impact,chase,startPending))startPending=false;
      return;
    }
    motors.stop();
    if(mode==='bike')bicycle.update(player,throttle);
  }
  function music(isNight){
    if(ctx?.state==='running'&&!muted&&!document.hidden&&!onMap)selectMusic(isNight);
  }
  function ambience(player,buses,night,people,inside){
    environment?.(player,buses,night,people,inside||muted||document.hidden||onMap||ctx.state!=='running');
  }
  let lastCombat=-1;
  function combat(event,eye,yaw){
    if(!ctx||ctx.state!=='running'||muted||document.hidden||onMap)return;
    const now=ctx.currentTime;
    if(now-lastCombat<.034)return;
    const [x,,z]=event.from,dx=x-eye.x,dz=z-eye.z,d=Math.hypot(dx,dz);
    if(d>90)return;
    lastCombat=now;
    const gain=.12/(1+(d/19)**2),pan=(dz*Math.sin(yaw)-dx*Math.cos(yaw))/Math.max(d,1);
    const layer=(type,duration,v,a,b)=>hit(type,now,duration,v*gain,a,b,pan);
    switch(event.kind){
      case 'bolt':layer('sine',.155,.95,820,136);layer('noise',.098,.76,4600,1600);break;
      case 'flame':layer('noise',.85,2,1500,215);layer('sine',.35,.8,130,52);break;
      case 'burst':layer('sine',.8,1.85,110,31);layer('noise',1,1.9,2300,105);break;
      case 'hit':layer('noise',.18,1.5,1200,180);layer('sine',.13,.9,160,42);break;
      case 'block':layer('triangle',.21,.9,780,400);layer('noise',.08,1,4500,900);break;
      default:layer('noise',.36,.9,410,3300);layer('sine',.22,.45,240,680);
    }
  }
  return {update,music,ambience,firework,combat,toggle,get enabled(){return !muted}};
}
