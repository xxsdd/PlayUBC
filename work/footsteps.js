// Trigger soles from travelled distance, never from a repeating wall clock.
export function footfalls(random=Math.random){
  const bags={walk:[],run:[]},last={};
  let progress=.81,running=false,side=1,next=0,stride=1;
  function reset(){progress=.81;running=false;stride=1}
  function step(t,distance,dt){
    if(!(dt>0&&distance>0)){reset();return}
    const speed=distance/dt;
    running=speed>(running?3.5:4.1);
    const length=running?1.18+.14*speed:.63+.258*speed;
    progress+=distance/(length*stride);
    if(progress<1||t<next)return;
    progress=Math.min(.3,progress-1);
    next=t+(running?.205:.305);
    stride=.968+.064*random();
    side=-side;
    const kind=running?'run':'walk',bag=bags[kind];
    if(!bag.length){
      for(let i=0;i<(running?12:9);i++)bag.push(i);
      for(let i=bag.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));
        [bag[j],bag[i]]=[bag[i],bag[j]];
      }
      const end=bag.length-1;
      if(bag[end]===last[kind])[bag[0],bag[end]]=[bag[end],bag[0]];
    }
    last[kind]=bag.pop();
    return {name:kind+last[kind],pan:side*.105,
      rate:(running?.889:.915)+.079*random(),
      gain:.76*(.9+.15*random())*Math.min(1,.55+speed*.18)};
  }
  return {step,reset};
}

export function shoePlayer(ctx,master,bank){
  const gait=footfalls();
  const tone=ctx.createBiquadFilter();
  tone.type='lowpass';tone.frequency.value=5800;tone.Q.value=-3;
  tone.connect(master);
  return function walk(distance,dt){
    const cue=gait.step(ctx.currentTime,distance,dt);
    if(!cue)return;
    const shoe=ctx.createBufferSource(),level=ctx.createGain();
    shoe.buffer=bank[cue.name];
    shoe.playbackRate.value=cue.rate;
    level.gain.value=cue.gain;
    shoe.connect(level);
    if(ctx.createStereoPanner){
      const stereo=ctx.createStereoPanner();
      stereo.pan.value=cue.pan;
      level.connect(stereo).connect(tone);
    }else level.connect(tone);
    shoe.start(ctx.currentTime);
  };
}
