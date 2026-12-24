// Each MP3 contains 250 ms of the opposite end on either side of the loop.
// Exclude those guards while playing so the codec never starts on silence.
const seconds=120,guard=.25,crossfade=4;
export function campusMusic(ctx,master,loadAudio){
  let requested,playing,pending;
  async function select(night){
    const name=night?'night':'day';
    if(requested===name)return;
    requested=name;
    if(playing?.name===name||pending)return;
    pending=name;
    try{
      // The old voice continues until the next recording is fully decoded.
      // Keep only the active score in PCM except during a transition.
      const buffer=await ctx.decodeAudioData(await loadAudio(name));
      if(requested!==name)return;
      if(buffer.duration<seconds+guard*2-.01)throw Error('Truncated campus music');
      const source=ctx.createBufferSource(),level=ctx.createGain();
      source.buffer=buffer;
      source.loop=true;
      source.loopStart=guard;
      source.loopEnd=guard+seconds;
      source.connect(level).connect(master);
      source.onended=()=>{source.disconnect();level.disconnect()};
      const t=ctx.currentTime;
      level.gain.setValueAtTime(0,t);
      level.gain.linearRampToValueAtTime(night?.34:.30,t+(playing?crossfade:1.4));
      source.start(t,guard);
      if(playing){
        const prior=playing.gain;
        if(prior.cancelAndHoldAtTime)prior.cancelAndHoldAtTime(t);
        else{
          const value=prior.value;
          prior.cancelScheduledValues(t);
          prior.setValueAtTime(value,t);
        }
        prior.linearRampToValueAtTime(0,t+crossfade);
        playing.source.stop(t+crossfade+.02);
      }
      playing={name,source,gain:level.gain};
    }catch(err){
      console.warn('Campus music unavailable',err);
    }finally{
      pending=null;
      // A clock change during decoding discards the stale request.
      if(requested!==name&&requested!==playing?.name){
        const latest=requested;
        requested=null;
        await select(latest==='night');
      }
    }
  }
  return night=>{
    if(requested!==(night?'night':'day'))return select(night);
  };
}
