import {vehicleAudio} from './vehicle-audio.js';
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
  let muted=false,ctx,master,noise,drive,onMap=false,stepAt=0,burstAt=0,motors,walk,lastMode='walk',startPending=false;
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
    if(document.hidden){stopDrive();motors?.stop();walk?.(0,0);startPending=false}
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
  function stopDrive(){
    if(!drive)return;
    const t=ctx.currentTime;
    drive.mix.gain.setTargetAtTime(0,t,.018);
    for(const s of drive.sources)s.stop(t+.12);
    drive=null;
  }
  function startBike(){
    const mix=ctx.createGain(),road=ctx.createBiquadFilter(),rubber=source('noise'),air=ctx.createGain();
    mix.gain.value=air.gain.value=0;
    mix.connect(master);road.type='bandpass';road.Q.value=.47;
    rubber.connect(road).connect(air).connect(mix);
    rubber.start();
    drive={sources:[rubber],mix,air,road};
  }
  function update(player,map,distance,sprint,throttle=0,impact=0,chase=true,dt=0){
    if(map!==onMap){onMap=map;level()}
    const {mode}=player;
    const powered=mode==='ferrari'||mode==='moto';
    if(mode!==lastMode){startPending=powered;lastMode=mode}
    if(!ctx||muted||document.hidden||onMap||ctx.state!=='running'){
      stopDrive();motors?.stop();walk?.(0,0);
      if(muted||document.hidden||onMap)startPending=false;
      return;
    }
    const v=Math.abs(player.speed),t=ctx.currentTime;
    walk?.(mode==='walk'&&!player.jumpHeight&&!player.ride?distance:0,dt);
    if(drive&&mode!=='bike'){stopDrive();stepAt=t}
    if(powered){
      if(motors.update(player,throttle,sprint,impact,chase,startPending))startPending=false;
      return;
    }
    motors.stop();
    if(mode==='bike'){
      if(!drive)startBike();
      const {mix,air,road}=drive;
      const effort=Math.min(1,v/10);
      if(t>=stepAt&&v>1){
        hit('noise',t,.066,.022,2800,940);
        stepAt=t+.32/(1+v);
      }
      air.gain.setTargetAtTime(effort*.54,t,.08);
      road.frequency.setTargetAtTime(430+effort*1150,t,.08);
      mix.gain.setTargetAtTime(.27,t,.05);
    }
  }
  function music(isNight){
    if(ctx?.state==='running'&&!muted&&!document.hidden&&!onMap)selectMusic(isNight);
  }
  function ambience(player,buses,night,people,inside){
    environment?.(player,buses,night,people,inside||muted||document.hidden||onMap||ctx.state!=='running');
  }
  return {update,music,ambience,firework,toggle,get enabled(){return !muted}};
}
