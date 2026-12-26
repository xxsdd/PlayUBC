// The crank and rim rates match the animation in bikes.js. Run the teeth on
// the audio clock so a slow frame never drops or doubles a mechanical sound.
const rate=24000,cruise=7.5,tau=2*Math.PI;
const random=()=>Math.random()*2-1;

function textures(ctx){
  function buffer(length,fill){
    const buf=ctx.createBuffer(1,Math.round(length),rate);
    const a=buf.getChannelData(0);
    fill(a);
    let power=0;
    for(const v of a)power+=v*v;
    const scale=.1/Math.sqrt(power/a.length);
    for(let i=0;i<a.length;i++)a[i]*=scale;
    return buf;
  }
  // Tyre contact: a soft low-mid bed with a slowly wandering grain.
  // Blend the extra lead-in into the tail to join without a drop in energy.
  const tyre=buffer(8.47*rate,a=>{
    const overlap=2400,lead=new Float32Array(overlap);
    let warm=0,body=0,rumble=0,grain=0;
    for(let i=-overlap;i<a.length;i++){
      warm+=.21*(random()-warm);
      body+=.092*(warm-body);
      rumble+=.032*(body-rumble);
      grain+=.00032*(random()-grain);
      const sample=(body-rumble+.04*(warm-body))*(1+Math.max(-.22,Math.min(.22,grain*8)));
      if(i<0)lead[i+overlap]=sample;
      else a[i]=sample;
    }
    for(let i=0;i<overlap;i++){
      const j=a.length-overlap+i,angle=i/overlap*tau/4;
      a[j]=a[j]*Math.cos(angle)+lead[i]*Math.sin(angle);
    }
  });
  // Soft chain engagement under load, lighter ratchet on the freewheel.
  // Vary the strike and decay of every tooth, not the duration of a turn.
  function mechanism(chain){
    const teeth=chain?42:18,turns=chain?5:11;
    const turn=tau*rate/(cruise*(chain?1.15:1/.36));
    return buffer(turns*turn,a=>{
      for(let k=0;k<teeth*turns;k++){
        const at=Math.round((k+.13*random())*turn/teeth);
        const weight=(.75+.25*random())*(chain?1+.27*Math.cos(2*tau*k/teeth):1);
        const decay=(chain?152:39)*(1+.23*random());
        // Damped freehub transients modelled on a Sound bicycle Foley take.
        const pitch=tau/rate*(1+.045*random());
        let edge=0,body=0;
        for(let j=0;j<decay*6;j++){
          edge+=(chain?.37:.67)*(random()-edge);
          body+=.18*(edge-body);
          const phase=j*pitch;
          const pawl=chain?0:.27*Math.sin(3703*phase)+.16*Math.sin(1863*phase)+.14*Math.sin(3093*phase);
          a[(a.length+at+j)%a.length]+=(edge-body+pawl)*weight*Math.exp(-j/decay)*Math.min(1,j/12);
        }
      }
    });
  }
  return [tyre,mechanism(true),mechanism(false)];
}

export function bicycleAudio(ctx,master){
  let bank,voices;
  function start(buffer){
    const source=ctx.createBufferSource(),level=ctx.createGain();
    source.buffer=buffer;source.loop=true;
    level.gain.value=0;
    source.connect(level).connect(master);
    source.onended=()=>{source.disconnect();level.disconnect()};
    source.start(ctx.currentTime,Math.random()*buffer.duration);
    return {source,gain:level.gain,set(t,volume,pitch){
      level.gain.setTargetAtTime(volume,t,.055);
      source.playbackRate.setTargetAtTime(pitch,t,.07);
    }};
  }
  function stop(){
    if(!voices)return;
    const t=ctx.currentTime;
    for(const {source,gain} of voices){
      gain.setTargetAtTime(0,t,.018);
      source.stop(t+.13);
    }
    voices=null;
  }
  function update(player,throttle){
    const v=player.speed;
    if(v<.12||player.jumpHeight){stop();return}
    bank??=textures(ctx);
    voices??=bank.map(start);
    const t=ctx.currentTime,s=Math.min(1.35,v/cruise);
    const effort=Math.min(1,Math.max(0,throttle));
    const brake=throttle<0;
    const level=Math.min(1,s*3)*Math.sqrt(s);
    const [tyre,chain,hub]=voices;
    tyre.set(t,level*(brake?.156:.119),.46+.54*s);
    chain.set(t,level*.016*effort,s);
    hub.set(t,level*(effort?0:brake?.011:.019),s);
  }
  return {update,stop};
}
