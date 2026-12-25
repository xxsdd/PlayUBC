// Original Sound recording, in seconds: leaves and birds, conversation,
// then a bus releasing air. No loop points or extra requests per bus.
export function campusAmbience(ctx,master,load){
  let bank,pending=false,outdoors=false,birds=0,voices=0,brake=0,next=0;
  const mix=ctx.createGain(),crowd=ctx.createGain(),park=ctx.createGain();
  crowd.connect(mix);park.connect(mix);mix.connect(master);
  function play(output,offset,length,level,fade,pan){
    const src=ctx.createBufferSource(),amp=ctx.createGain(),stereo=ctx.createStereoPanner();
    const t=ctx.currentTime,rate=.96+Math.random()*.08;
    src.buffer=bank;src.playbackRate.value=rate;
    stereo.pan.value=pan;
    src.connect(amp).connect(stereo).connect(output);
    amp.gain.setValueAtTime(0,t);
    amp.gain.linearRampToValueAtTime(level,t+fade);
    amp.gain.setValueAtTime(level,t+length/rate-Math.max(.4,fade));
    amp.gain.linearRampToValueAtTime(0,t+length/rate);
    src.onended=()=>{src.disconnect();amp.disconnect();stereo.disconnect()};
    src.start(t,offset,length);
  }
  return (player,buses,night,people,quiet)=>{
    const t=ctx.currentTime;
    if(outdoors===quiet){
      outdoors=!quiet;
      mix.gain.setTargetAtTime(quiet?0:1,t,.08);
    }
    if(quiet||t<next)return;
    next=t+.14;
    if(!bank){
      if(!pending){
        pending=true;
        load('life').then(bytes=>ctx.decodeAudioData(bytes)).then(buf=>{
          if(buf.duration>=33)bank=buf;
        }).catch(()=>{});
      }
      return;
    }
    const [x,z]=player.p,speed=Math.abs(player.speed),open=player.ride ? .14 : 1/(1+speed*.12);
    const density=Math.min(1,people/4);
    park.gain.setTargetAtTime((1-night)*open,t,.35);
    crowd.gain.setTargetAtTime(density*open*(1-.55*night),t,.4);
    if(t>=birds&&night<.3&&open>.4){
      play(park,.8+Math.random()*4,6+Math.random()*3,.26,1.2,Math.random()-.5);
      birds=t+18+Math.random()*26;
    }
    if(t>=voices&&people>=2&&open>.4){
      play(crowd,15.8+Math.random()*3,6+Math.random()*3,.25,1,Math.random()-.5);
      voices=t+13+Math.random()*17;
    }
    if(t<brake)return;
    for(const f of buses){
      if(!f.stop||!f.trip||f.dwell-f.remain<0||f.dwell-f.remain>.65)continue;
      const dx=f.p[0]-x,dz=f.p[1]-z,d=Math.hypot(dx,dz);
      if(d>25)continue;
      const right=dz*Math.sin(player.yaw)-dx*Math.cos(player.yaw);
      play(mix,29.05,3.9,.56*(1-d/27),.085,right/(d+3));
      brake=t+5;
      break;
    }
  };
}
