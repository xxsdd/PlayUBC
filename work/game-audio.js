// All sources are synthesized locally. No audio files or extra room messages.
export function gameAudio(storage){
  const key='ubc.muted.v1';
  let muted=false,ctx,master,noise,drive,onMap=false,stepAt=0,burstAt=0,previous=0;
  try{muted=storage?.getItem(key)==='1'}catch{}
  function unlock(){
    if(document.hidden||muted||!window.AudioContext)return;
    if(!ctx){
      try{ctx=new AudioContext({latencyHint:'interactive'})}catch{return}
      master=ctx.createGain();
      const limiter=ctx.createDynamicsCompressor();
      master.gain.value=.52;
      master.connect(limiter).connect(ctx.destination);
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
    if(document.hidden)stopDrive();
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
  function startDrive(mode){
    const mix=ctx.createGain(),road=ctx.createBiquadFilter(),rubber=source('noise'),air=ctx.createGain();
    mix.gain.value=air.gain.value=0;
    mix.connect(master);road.type='bandpass';road.Q.value=.47;
    rubber.connect(road).connect(air).connect(mix);
    const sources=[rubber];
    if(mode!=='bike'){
      const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1400;
      filter.connect(mix);
      for(const [type,level] of [['triangle',.49],['sawtooth',.17],['sine',.15]]){
        const s=source(type),g=ctx.createGain();
        g.gain.value=level;s.connect(g).connect(filter);sources.push(s);
      }
    }
    for(const s of sources)s.start();
    drive={mode,sources,mix,air,road};
  }
  function update(player,map,walking,sprint){
    if(map!==onMap){onMap=map;level()}
    if(!ctx||muted||document.hidden||onMap||ctx.state!=='running'){stopDrive();return}
    const {mode}=player,v=Math.abs(player.speed),t=ctx.currentTime;
    if(drive&&drive.mode!==mode){stopDrive();stepAt=t}
    if(mode==='walk'){
      if(walking&&!player.jumpHeight&&t>=stepAt){
        hit('noise',t,.18,sprint?.115:.074,530,92);
        hit('noise',t+.03,.11,.038,3100,920);
        stepAt=t+(sprint?.254:.395);
      }
    }else{
      if(!drive)startDrive(mode);
      const {sources,mix,air,road}=drive,bike=mode==='bike',moto=mode==='moto';
      const effort=Math.min(1,v/(bike?10:moto?32:43));
      if(t>=stepAt&&v>1&&(player.braking||bike)){
        hit('noise',t,bike?.066:.21,bike?.022:.12,2800,940);
        stepAt=t+(bike?.32/(1+v):.22);
      }
      air.gain.setTargetAtTime(effort*.54,t,.08);
      road.frequency.setTargetAtTime(430+effort*1150,t,.08);
      mix.gain.setTargetAtTime(bike?.27:.105+effort*.16+(v>previous?.043:0),t,.05);
      if(!bike){
        const pitch=(moto?86:49)+effort*(moto?248:151)+Math.sin(t*14)*1.2;
        sources[1].frequency.setTargetAtTime(pitch,t,.063);
        sources[2].frequency.setTargetAtTime(pitch*(moto?2.01:1.508),t,.055);
        sources[3].frequency.setTargetAtTime(pitch*(moto?3.02:2.005),t,.062);
      }
    }
    previous=v;
  }
  return {update,firework,toggle,get enabled(){return !muted}};
}
