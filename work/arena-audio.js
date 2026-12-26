// Original Sound foley, trimmed and mixed to mono. Start and span (seconds),
// gain, then air and body frequencies used while the bank is unavailable.
const cues={
  bolt:[.05,.43,.47,1340,224],
  flame:[1.05,1.48,.38,520,128],
  burst:[2.65,2.33,.57,325,97],
  shield:[5.05,.88,.4,1720,245],
  block:[6.05,.67,.43,1750,251],
  dodge:[6.8,.51,.37,950,0],
  clone:[7.4,.99,.41,870,142],
  hit:[8.5,.39,.44,760,148],
  reload:[9,.64,.57,1820,312],
  respawn:[9.72,1.26,.46,400,281]
};
// If the bank is missing, excite a damped resonator with brushed air and
// add the strike of a membrane (or a ringing bowl). Render once per cue.
function brush(ctx,kind,length,air,body){
  const clip=ctx.createBuffer(1,Math.ceil(length*22050),22050),data=clip.getChannelData(0);
  const bell=kind==='block'||kind==='respawn'||kind==='shield';
  const wind=kind==='flame'||kind==='burst'||kind==='dodge';
  let low=0,band=0,phase=0,peak=.01;
  for(let i=0;i<data.length;i++){
    const t=i/22050,r=kind==='reload'&&t>.23?t-.23:t;
    const u=r/length,env=Math.exp(-u*(wind?3:kind==='reload'?25:7));
    const f=.000285*air*(.34+env*.78+.08*Math.sin(17*t));
    low+=f*band;
    band+=f*(Math.random()*2-1-low-.95*band);
    phase+=.000285*body*(bell?1:.45+.95*Math.exp(-r*30));
    const drum=bell?Math.sin(phase)+.4*Math.sin(phase*2.73):Math.sin(phase);
    const attack=Math.min(1,r*(wind?24:300));
    const v=attack*Math.min(1,(length-t)*12)*((low+.2*band)*env+
      drum*Math.exp(-u*(bell?5:kind==='reload'?32:12))*(wind ? .11 : .33));
    data[i]=v;peak=Math.max(peak,Math.abs(v));
  }
  for(let i=0;i<data.length;i++)data[i]*=.78/peak;
  return clip;
}
export function arenaAudio(ctx,master,load){
  let bank,alternate=false;
  const next={},backup={};
  load('arena').then(data=>ctx.decodeAudioData(data)).then(b=>{
    if(b.duration>=10.98)bank=b;
  }).catch(()=>{}); // Older Studio hosts don't publish this bank.
  return ({kind,from,to,echo},eye,yaw)=>{
    if(echo||!Array.isArray(cues[kind]))return;
    const [start,length,volume,air,body]=cues[kind],now=ctx.currentTime;
    const impact=kind==='hit'||kind==='block';
    const local=kind==='reload'||kind==='shield'||kind==='respawn';
    const [x,,z]=impact?to:from,dx=x-eye.x,dz=z-eye.z;
    const d=local?0:Math.hypot(dx,dz);
    // Limit simultaneous volleys separately from the close player's cues.
    const key=kind+(d<7);
    if(d>100||now<next[key])return;
    next[key]=now+Math.min(.24,length*.17);
    const gain=volume/(1+(d/25)**2),pan=local?0:(dz*Math.sin(yaw)-dx*Math.cos(yaw))/(d+4);
    const rate=.945+Math.random()*.11;
    const t=now+(kind==='reload' ? .18 : impact ? .06 : 0);
    const source=ctx.createBufferSource(),level=ctx.createGain(),stereo=ctx.createStereoPanner();
    source.buffer=bank??(backup[kind]??=brush(ctx,kind,length,air,body));
    source.playbackRate.value=rate;
    level.gain.value=gain;
    stereo.pan.value=pan;
    source.connect(level).connect(stereo).connect(master);
    source.onended=()=>{source.disconnect();level.disconnect();stereo.disconnect()};
    // Some MP3 decoders include the 1105-sample encoder delay.
    const delay=bank?.duration>11.023?1105/48000:0;
    const second=kind==='bolt'&&(alternate=!alternate);
    source.start(t,bank ? start+delay+(second ? .5 : 0) : 0,length);
  };
}
