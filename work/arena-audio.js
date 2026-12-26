// Original Sound foley, trimmed and mixed to mono. Start and span (seconds),
// gain, then air and body frequencies used while the bank is unavailable.
const cues={
  bolt:[.05,.43,.47,1340,224],
  flame:[1.05,1.48,.38,520,128],
  burst:[2.65,2.33,.57,325,97],
  shield:[5.05,.88,.4,1720,245],
  block:[6.05,.67,.43,1750,251],
  dodge:[0,.44,.38],
  swap:[0,.72,.39],
  clone:[7.4,.99,.41,870,142],
  hit:[8.5,.39,.44,760,148],
  reload:[9,.64,.57,1820,312],
  respawn:[9.72,1.26,.46,400,281]
};
// One cached buffer per movement cue, including on older hosts. A dodge
// snaps immediately. A swap draws air inward before the landing and leaves
// a short glassy shimmer. Both move in stereo with the authoritative warp.
function motion(ctx,swap,length){
  const clip=ctx.createBuffer(1,Math.ceil(length*24000),24000),data=clip.getChannelData(0);
  let seed=81,low=0,band=0,phase=0,peak=.01;
  for(let i=0;i<data.length;i++){
    const t=i/24000,s=t-(swap?.105:.038),u=Math.max(s,0);
    const fall=Math.exp(-u*16),rise=s<0?Math.exp(s*(swap?24:46)):1;
    const rush=rise*Math.exp(-u*(swap?11:7));
    const slide=.46*Math.exp(-Math.abs(u-.125)*20);
    const f=.000262*(212+rise*fall*(swap?2060:645)+(swap?0:1100*slide));
    seed=Math.imul(1664525,seed)+1013904223|0;
    low+=f*band;
    band+=f*(seed/2147483648-low-.81*band);
    phase+=.000262*(63+122*fall*fall);
    const thud=(swap?.34:.23)*Math.sin(phase)*Math.exp(-u*19);
    const spark=swap?.15*(Math.sin(3690*u)+.61*Math.sin(7815*u)+.27*Math.sin(15401*u))*Math.exp(-u*7.5):0;
    const sweep=swap?rise*Math.sin(790*t+6300*t*t)*.095*Math.exp(-u*48):0;
    const v=((band+.39*low)*(swap?rush*.53:rush+slide)+sweep+Math.min(1,u*170)*(thud+spark))*
      Math.min(1,t*160,(length-t)*30);
    data[i]=v;peak=Math.max(peak,Math.abs(v));
  }
  for(let i=0;i<data.length;i++)data[i]*=.74/peak;
  return clip;
}
// If the bank is missing, excite a damped resonator with brushed air and
// add the strike of a membrane (or a ringing bowl). Render once per cue.
function brush(ctx,kind,length,air,body){
  const clip=ctx.createBuffer(1,Math.ceil(length*22050),22050),data=clip.getChannelData(0);
  const bell=kind==='block'||kind==='respawn'||kind==='shield';
  const wind=kind==='flame'||kind==='burst';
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
  const moveClip=kind=>backup[kind]??=motion(ctx,kind==='swap',cues[kind][1]);
  // Use spare frames during the approach. Early casts use the same cache.
  for(const kind of ['dodge','swap'])globalThis.requestIdleCallback?.(()=>moveClip(kind));
  load('arena').then(data=>ctx.decodeAudioData(data)).then(b=>{
    if(b.duration>=10.98)bank=b;
  }).catch(()=>{}); // Older Studio hosts don't publish this bank.
  return ({kind,from,to,echo},eye,yaw)=>{
    if(echo||!Array.isArray(cues[kind]))return;
    const [start,length,volume,air,body]=cues[kind],now=ctx.currentTime;
    const impact=kind==='hit'||kind==='block';
    const local=kind==='reload'||kind==='shield'||kind==='respawn';
    const moving=kind==='dodge'||kind==='swap';
    const [x,,z]=impact?to:from,dx=x-eye.x,dz=z-eye.z;
    const a=local?0:Math.hypot(dx,dz);
    const b=moving?Math.hypot(to[0]-eye.x,to[2]-eye.z):a;
    const d=Math.min(a,b);
    // Limit simultaneous volleys separately from the close player's cues.
    const key=kind+(d<7);
    if(d>100||now<next[key])return;
    next[key]=now+Math.min(.24,length*.17);
    const gain=volume/(1+(d/25)**2),pan=local?0:(dz*Math.sin(yaw)-dx*Math.cos(yaw))/(a+4);
    const rate=.945+Math.random()*.11;
    const t=now+(kind==='reload' ? .18 : impact ? .06 : 0);
    const source=ctx.createBufferSource(),level=ctx.createGain(),stereo=ctx.createStereoPanner();
    const recorded=!moving&&bank;
    source.buffer=moving?moveClip(kind):bank??(backup[kind]??=brush(ctx,kind,length,air,body));
    source.playbackRate.value=rate;
    level.gain.value=gain;
    stereo.pan.value=pan;
    if(moving){
      const end=((to[2]-eye.z)*Math.sin(yaw)-(to[0]-eye.x)*Math.cos(yaw))/(b+4);
      stereo.pan.setValueAtTime(pan,t);
      stereo.pan.linearRampToValueAtTime(end,t+(kind==='swap'?.105:.14)/rate);
    }
    source.connect(level).connect(stereo).connect(master);
    source.onended=()=>{source.disconnect();level.disconnect();stereo.disconnect()};
    // Some MP3 decoders include the 1105-sample encoder delay.
    const delay=bank?.duration>11.023?1105/48000:0;
    const second=kind==='bolt'&&(alternate=!alternate);
    source.start(t,recorded ? start+delay+(second ? .5 : 0) : 0,length);
  };
}
