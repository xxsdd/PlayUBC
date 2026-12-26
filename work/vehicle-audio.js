import {transmission} from './vehicle-drive.js';

const layers=['Idle','Low','Mid','High','Top'];
// Reference RPM estimated from the exhaust pulse rate in each recording.
const rpmBands={car:[1560,1860,3300,4680,5550],moto:[1260,3330,5250,10500,11700]};
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const smooth=(param,value,t,tau=.03)=>param.setTargetAtTime(value,t,tau);

async function unpack(ctx,loadAudio){
  // Decode once. Copy the exact loop bounds at the actual output sample rate.
  const atlas=await ctx.decodeAudioData(await loadAudio('bank'));
  const marks=globalThis.__playUBCAudio.marks;
  const scale=atlas.sampleRate/marks.rate;
  // Some MP3 decoders return the encoder delay and trailing frame padding.
  const offset=atlas.length-marks.frames*scale>1104*scale?1105:0;
  const frame=x=>Math.round((x+offset)*scale);
  const bank={};
  for(const [key,[start,len]] of Object.entries(marks.clips)){
    const from=frame(start),end=frame(start+len);
    if(end>atlas.length)throw new Error('Incomplete engine recording');
    const buffer=ctx.createBuffer(1,end-from,atlas.sampleRate);
    buffer.copyToChannel(atlas.getChannelData(0).subarray(from,end),0);
    bank[key]=buffer;
  }
  return bank;
}

export function vehicleAudio(ctx,master,loadAudio){
  let bank,voice;
  const ready=unpack(ctx,loadAudio).then(decoded=>{bank=decoded;return decoded}).catch(err=>{
    console.warn('Drive and step recordings unavailable',err);
  });
  function mount(mode,speed,start){
    const moto=mode==='moto',kind=moto?'moto':'car',bands=rpmBands[kind];
    const drive=transmission(mode,speed),born=ctx.currentTime;
    const bus=ctx.createGain(),motor=ctx.createBiquadFilter(),active=new Set();
    bus.gain.value=0;
    motor.type='lowpass';motor.Q.value=-2;motor.frequency.value=2400;
    // Tame the persistent exhaust band without dulling tyres or gear changes.
    const tone=ctx.createBiquadFilter();
    tone.type='peaking';
    tone.frequency.value=moto?395:2800;
    tone.Q.value=moto?1.1:.85;
    tone.gain.value=moto?-2.6:-3.8;
    motor.connect(tone).connect(bus).connect(master);
    function play(name,gain,rate=1,loop=false,out=bus){
      const node=ctx.createBufferSource(),level=ctx.createGain();
      node.buffer=bank[name];node.loop=loop;node.playbackRate.value=rate;
      level.gain.value=gain;
      node.connect(level).connect(out);
      active.add(node);
      node.onended=()=>{active.delete(node);node.disconnect();level.disconnect()};
      node.start(ctx.currentTime);
      return {rate:node.playbackRate,volume:level.gain};
    }
    // Keep all layers on one crank clock even when inaudible. A per-layer
    // speed clamp would let neighbouring recordings drift out of phase.
    const loops=layers.map((layer,i)=>play(kind+layer,0,(moto?1350:975)/bands[i],true,motor));
    const air=play('air',0,1,true),skid=play('skid',0,1,true);
    const starter=start?play(kind+'Start',.72):null;
    let rolling=!start;
    function update(player,throttle,boost,impact,chase){
      const t=ctx.currentTime,age=t-born;
      const {rpm,load,wind,skid:slip,shift,pop,hit}=drive(t,player.speed,throttle,boost,player.braking,impact);
      if(!rolling&&(Math.abs(player.speed)>.15||age>(moto?.75:1.36))){
        rolling=true;
        smooth(starter.volume,0,t,.115);
      }
      const cabin=!chase&&!moto;
      // The entire vehicle, including starter, shifts and wind, shares the trim.
      smooth(bus.gain,(moto?.31:.33)*(cabin?.86:1),t);
      smooth(motor.frequency,(cabin?.52:1)*(1320+load*6800+rpm*.16),t,.075);
      // Equal-power blend of two neighbouring RPM recordings, pitch matched.
      let lo=0;
      while(lo<bands.length-2&&rpm>bands[lo+1])lo++;
      const blend=clamp(Math.log(rpm/bands[lo])/Math.log(bands[lo+1]/bands[lo]),0,1)*Math.PI/2;
      const strength=(rolling?1:.045)*(.39+.15*Math.min(1,rpm/bands[4])+.50*load);
      for(let i=0;i<loops.length;i++){
        const weight=i===lo?Math.cos(blend):i===lo+1?Math.sin(blend):0;
        smooth(loops[i].rate,rpm/bands[i],t,.033);
        smooth(loops[i].volume,strength*weight,t,.055);
      }
      smooth(air.volume,wind*(moto?(chase?.34:.42):(cabin?.11:.23)),t,.12);
      smooth(air.rate,.77+wind*.42,t,.1);
      smooth(skid.volume,slip*(moto?.22:.28),t,.055);
      smooth(skid.rate,.84+.21*slip,t,.07);
      if(shift)play(kind+'Shift',shift>0?.15:.075,shift>0?1:.88);
      if(pop)play('pop',.28,.94+Math.random()*.1);
      if(hit){
        const force=Math.min(1,hit/24);
        play(hit<11?'tap':'crash',.22+.59*force,1.09-.18*force);
        if(hit>=6)play('metal',.11+.18*force,moto?1.13:.96);
      }
    }
    function stop(){
      const t=ctx.currentTime;
      smooth(bus.gain,0,t,.016);
      for(const node of active)node.stop(t+.105);
    }
    return {mode,update,stop};
  }
  function stop(){voice?.stop();voice=null}
  function update(player,throttle,boost,impact,chase,start){
    if(!bank)return false;
    if(voice?.mode!==player.mode){
      stop();voice=mount(player.mode,player.speed,start);
    }
    voice.update(player,throttle,boost,impact,chase);
    return true;
  }
  return {ready,update,stop};
}
