import test from 'node:test'
import assert from 'node:assert/strict'
import {arenaAudio} from './arena-audio.js'

const recorded=['bolt','flame','burst','shield','block','clone','hit','reload','respawn']
const kinds=[...recorded,'dodge','swap']

async function rig(seconds=11){
  const shots=[],bank={duration:seconds}
  let loads=0
  const node=()=>({
    connect(out){this.out=out;return out},
    disconnect(){this.out=null}
  })
  const ctx={
    currentTime:0,
    createGain:()=>({...node(),gain:{}}),
    createStereoPanner:()=>({...node(),pan:{
      setValueAtTime(value,t){this.value=value;this.start=t},
      linearRampToValueAtTime(value,t){this.end=value;this.until=t}
    }}),
    createBufferSource:()=>({...node(),playbackRate:{},
      start(t,offset,length){
        shots.push({source:this,t,offset,length,pan:this.out.out.pan.value,gain:this.out.gain.value})
      }
    }),
    createBuffer(ch,n,sr){
      const data=new Float32Array(n)
      return {duration:n/sr,getChannelData:()=>data}
    },
    async decodeAudioData(){return bank}
  }
  const play=arenaAudio(ctx,{},async name=>{
    assert.equal(name,'arena')
    loads++
    if(!seconds)throw Error('Missing manifest entry')
    return new ArrayBuffer(0)
  })
  await new Promise(r=>setImmediate(r))
  const cue=(kind,x=0,targetX=x,echo=0)=>{
    play({kind,from:[x,1,0],to:[targetX,1,0],echo},{x:0,z:0},0)
  }
  return {ctx,bank,cue,shots,loads:()=>loads}
}

test('recorded cues share one bank, alternate shots and stay inside the recorded segments',async()=>{
  for(const duration of [11,11.046]){
    const {ctx,bank,cue,shots,loads}=await rig(duration)
    for(const kind of recorded)cue(kind)
    ctx.currentTime=.25
    cue('bolt')
    assert.equal(loads(),1)
    assert.equal(shots.length,recorded.length+1)
    assert.ok(Math.abs(shots[0].offset-shots.at(-1).offset)>.49)
    const clips=shots.slice().sort((a,b)=>a.offset-b.offset)
    for(const [i,{source,offset,length}] of clips.entries()){
      assert.equal(source.buffer,bank)
      assert.ok(offset+length<=(clips[i+1]?.offset??duration))
      source.onended()
      assert.equal(source.out,null)
    }
  }
})

test('no echo chorus or crowd spike, with separate local hit, shot and reload cues',async()=>{
  const {cue,shots}=await rig()
  cue('bolt',1,2,-1)
  cue('bolt',-1,2,1)
  cue('bolt',101)
  assert.equal(shots.length,0)
  for(let i=0;i<48;i++)cue('bolt',26)
  cue('bolt',0)
  cue('hit',26,-4)
  cue('reload')
  cue('respawn',140)
  assert.equal(shots.length,5)
  const [far,shot,hit,reload,respawn]=shots
  assert.ok(far.gain<shot.gain&&far.pan<0)
  assert.ok(hit.pan>0&&hit.t>shot.t&&reload.t>hit.t)
  assert.equal(respawn.pan,0)
})

test('a missing or truncated bank falls back to finite cached, softly gated clips',async()=>{
  for(const duration of [0,8]){
    const {ctx,cue,shots}=await rig(duration)
    for(const kind of kinds)cue(kind)
    ctx.currentTime=.25
    cue('bolt')
    assert.equal(shots.length,kinds.length+1)
    assert.equal(shots[0].source.buffer,shots.at(-1).source.buffer)
    for(const {source,offset} of shots){
      assert.equal(offset,0)
      const data=source.buffer.getChannelData(0)
      assert.ok(data.every(v=>Math.abs(v)<.8))
      assert.ok(data.some(v=>Math.abs(v)>.01))
      assert.ok(Math.abs(data[0])<1e-4&&Math.abs(data.at(-1))<1e-3)
    }
  }
})

test('dodge and swap pan between endpoints and reuse distinct cached sounds even with the bank loaded',async()=>{
  const {ctx,bank,cue,shots,loads}=await rig()
  cue('dodge',2,-2)
  cue('swap',-20,10)
  cue('swap',-20,10)
  assert.equal(shots.length,2)
  const [dash,warp]=shots
  assert.notEqual(dash.source.buffer,warp.source.buffer)
  for(const shot of shots){
    const pan=shot.source.out.out.pan
    assert.ok(pan.value*pan.end<0)
    assert.equal(pan.start,shot.t)
    assert.ok(pan.until>shot.t&&pan.until<shot.t+.16)
    assert.equal(shot.offset,0)
    assert.notEqual(shot.source.buffer,bank)
    const samples=shot.source.buffer.getChannelData(0)
    const rms=Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length)
    assert.ok(rms>.05&&rms<.18)
  }
  ctx.currentTime=2
  cue('swap',111,50)
  assert.equal(shots.length,3)
  assert.equal(shots[2].source.buffer,warp.source.buffer)
  assert.ok(shots[2].gain<warp.gain)
  assert.equal(loads(),1)
})
