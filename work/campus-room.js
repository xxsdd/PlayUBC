import * as T from 'three';
import {student,outfitCount} from './campus-avatar.js';
import {motorModel} from './motor-models.js';
import {powered} from './motor-motion.js';
import {playerLabel} from './player-label.js';
import {cleanText} from './cloudflare/social.mjs';
import {remoteHorse} from './remote-horse.js';
import {support} from './finish-contact.js';

// One id for each open game, including multiple windows on the same machine.
export function campusRoom(scene,bikes,readPose,fireworks,onClock,arena){
  const http=/^https?:$/.test(location.protocol)&&!document.documentElement.hasAttribute('data-trial');
  const live=http&&document.documentElement.hasAttribute('data-live-room');
  const id=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  const peers=new Map(),seen=new Map();
  const history=[],muted=new Set(),self=playerLabel(true);
  scene.add(self.sprite);
  let identityMode=live?'choose':http?'lan':'offline';
  let preferred='',nickname='',chatSeq=0,outgoing=null,ownBubble=null,lastChat=-Infinity;
  function savedName(){
    try{return cleanText(localStorage.getItem('ubc.nickname.v1'),16);}catch{return '';}
  }
  if(!live)preferred=savedName();
  function joinGuest(){
    if(identityMode!=='choose')return false;
    const random=crypto.getRandomValues(new Uint32Array(1))[0];
    preferred='Guest-'+random.toString(16).toUpperCase().padStart(8,'0');
    identityMode='guest';
    next=0;
    return true;
  }
  function setNickname(value){
    const name=cleanText(value,16);
    if(!name)return false;
    if(live)identityMode='named';
    preferred=name;
    try{localStorage.setItem('ubc.nickname.v1',name);}catch{}
    next=0;
    return true;
  }
  function sendChat(value){
    const text=cleanText(value,120),now=performance.now();
    if(!text||online===null||outgoing||now-lastChat<1050)return false;
    lastChat=now;
    outgoing={seq:++chatSeq,text};
    next=0;
    return true;
  }
  function chatHistory(){return history.filter(m=>!muted.has(m.nickname.toLowerCase())).map(m=>({...m}));}
  function mute(name,on){
    const key=name.toLowerCase();
    if(on)muted.add(key);else muted.delete(key);
    for(const peer of peers.values())if(peer.pose.nickname?.toLowerCase()===key)peer.bubble=null;
  }
  function chatUpdate(data,now){
    nickname=data.nickname||preferred;
    if(data.chatStatus==='invalid'||data.chatStatus==='slow'){
      window.dispatchEvent(new CustomEvent('ubc:chat-error',{detail:data.chatStatus}));
    }
    for(const entry of data.messages||[]){
      if(muted.has(entry.nickname.toLowerCase()))continue;
      history.push(entry);
      if(history.length>30)history.shift();
      const bubble={text:entry.text,until:now+5500};
      const peer=peers.get(entry.id);
      if(peer)peer.bubble=bubble;
      else if(entry.nickname===nickname)ownBubble=bubble;
      window.dispatchEvent(new CustomEvent('ubc:chat',{detail:{...entry}}));
    }
  }
  let online=null,ready=false,busy=false,closed=false,next=0,pending=null,last=-Infinity,seq=0;
  function remove(key){
    peers.get(key).label?.dispose();
    scene.remove(peers.get(key).root);
    peers.delete(key);
  }
  function sync(poses,removed){
    if(removed){
      for(const key of removed)if(peers.has(key))remove(key);
    }else{
      for(const key of peers.keys())if(!Object.hasOwn(poses,key))remove(key);
    }
    for(const [key,pose] of Object.entries(poses)){
      let peer=peers.get(key);
      if(!peer){
        const root=new T.Group();
        root.position.set(pose.x,pose.y,pose.z);
        root.rotation.y=pose.yaw;
        scene.add(root);
        // Everyone sees the same visitor in the same clothes.
        let sum=0;for(const c of String(key))sum=(sum*31+c.charCodeAt(0))>>>0;
        peer={root,phase:0,mode:null,outfit:sum%outfitCount};
        peers.set(key,peer);
      }
      peer.pose=pose;
    }
  }
  function animate(dt,camera,third,viewHeight){
    const now=performance.now();
    const own=readPose();
    self.sprite.visible=false;
    if(third&&online!==null&&!arena?.active){
      const p=own;
      const d=Math.hypot(camera.position.x-p.x,camera.position.z-p.z);
      if(d>1){
        self.sprite.position.set(p.x,0,p.z);
        self.update(nickname,ownBubble?.until>now?ownBubble.text:'',d,viewHeight,camera,p.mode==='bike');
        self.sprite.position.y+=p.y+(p.mode==='horse'?.86+.005*(p.rear||0):0);
      }
    }
    const blend=1-Math.exp(-16*dt);
    for(const [key,peer] of peers){
      const {root,pose:p}=peer,pos=root.position,fighter=arena?.fighter(key);
      // A room tick can revive someone before their next ordinary pose packet.
      if(fighter?.hp)Object.assign(p,{x:fighter.x,y:fighter.y,z:fighter.z,yaw:fighter.yaw,mode:'walk'});
      const distance=Math.hypot(p.x-pos.x,p.y-pos.y,p.z-pos.z);
      // A short swap can land on the far side of cover. Never glide through
      // that cover on a peer's screen, even below the normal teleport cutoff.
      const jump=distance>6||distance>1&&fighter&&peer.warp!=null&&peer.warp!==fighter.warp;
      peer.warp=fighter?.warp;
      const travel=jump?0:distance*blend;
      if(jump)pos.set(p.x,p.y,p.z);
      else {
        pos.x+=(p.x-pos.x)*blend;pos.y+=(p.y-pos.y)*blend;pos.z+=(p.z-pos.z)*blend;
      }
      const turn=p.yaw-root.rotation.y;
      root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(jump?1:blend);
      const eye=camera.position;
      const motor=powered(p.mode),bike=p.mode==='bike',horse=p.mode==='horse',range2=pos.distanceToSquared(eye);
      const overlap=Math.hypot(pos.x-eye.x,pos.z-eye.z)<(p.mode==='ferrari'?2.25:.62)&&Math.abs(eye.y-pos.y-1)<1.25;
      // Shared spawn and teleport points can put two guests in the same seat.
      const stacked=(motor||horse||own.mode==='horse'||powered(own.mode))&&Math.abs(own.y-pos.y)<1.6&&
        Math.hypot(pos.x-own.x,pos.z-own.z)<(own.mode==='ferrari'||p.mode==='ferrari'?1.17:.5);
      const range=horse?(globalThis.__ubcMobile?42:84):fighter?190:160;
      root.visible=range2<range*range&&!overlap&&!stacked&&!fighter?.respawn;
      if(!root.visible)continue;
      const far=motor&&range2>((globalThis.__ubcMobile?30:55)+(peer.far?0:7))**2;
      if(peer.mode!==p.mode||peer.far!==far){
        peer.far=far;
        peer.mode=p.mode;
        root.clear();
        peer.label??=playerLabel();
        root.add(peer.label.sprite);
        if(motor){
          const key=far?p.mode+'Far':p.mode;
          peer.motor=peer[key]??=motorModel(p.mode,false,far);
          root.add(peer.motor.root);
        }else if(horse){
          peer.mount??=remoteHorse(support,student(true,peer.outfit));
          peer.mount.reset();
          root.add(peer.mount.root);
        }else{
          peer.avatar=bike?(peer.cyclist??=student(true,peer.outfit)):(peer.walker??=student(false,peer.outfit));
          root.add(peer.avatar.group);
        }
        if(bike){
          peer.cycle??=bikes.peerBike();
          peer.cycle.bike.visible=true;
          root.add(peer.cycle.bike);
        }
      }
      peer.phase+=travel*(bike?1.15:3.6);
      if(bike)peer.cycle.spin(peer.phase);
      if(horse){
        peer.mount.step(pos,root.rotation.y,dt,p.rear||0,jump);
      }else if(motor&&!far){
        const distance=travel*Math.sign((p.x-pos.x)*Math.sin(p.yaw)+(p.z-pos.z)*Math.cos(p.yaw));
        peer.motor.animate(distance,T.MathUtils.clamp(Math.sin(turn)*5,-1,1),distance/Math.max(.001,dt),false,false,dt);
      }else if(!motor)peer.avatar.step(peer.phase,p.mode==='bus'?0:Math.min(1,travel/Math.max(.01,dt)),false,dt,arena?.pose(key));
      if(fighter&&arena.active)peer.label.sprite.visible=false;
      else {
        peer.label.update(p.nickname,peer.bubble?.until>now?peer.bubble.text:'',pos.distanceTo(eye),viewHeight,camera,bike);
        if(horse&&peer.label.sprite.visible)peer.label.sprite.position.y+=.86+.005*(p.rear||0);
      }
    }
  }
  function receive(data,at){
    const end=performance.now(),lag=Math.max(0,(end-at)/2000);
    sync(data.players,data.delta?data.removed:undefined);
    online=data.online??peers.size+1;
    chatUpdate(data,end);
    onClock(data.time+lag-end/1000);
    arena?.receive(data.arena,data.time+lag);
    for(const [key,expiry] of seen)if(expiry<end)seen.delete(key);
    for(const f of data.flares||[]){
      const key=f.id+':'+f.seq;
      if(seen.has(key))continue;
      seen.set(key,end+3000);
      fireworks.spawn(f,end/1000-(data.time-f.time+lag));
    }
  }
  function takePose(at){
    const {pitch,...current}=readPose();
    const packet=pending&&at-pending.at<400?pending.packet:current;
    pending=null;
    const chat=outgoing;
    outgoing=null;
    return {...packet,nickname:preferred,chat:chat||undefined,arena:live?arena?.take():undefined};
  }
  let socket=null,sent=null,backoff=1200,loading=false,announced=false,transmitted=-Infinity;
  function setLoading(value){
    if(!live)return;
    loading=value;
    next=0;
    poll(performance.now());
  }
  function disconnect(){
    const previous=socket;
    socket=null;sent=null;online=null;pending=null;outgoing=null;sync({});onClock(null);
    arena?.disconnect();
    next=performance.now()+backoff+Math.random()*400;
    backoff=Math.min(15000,backoff*2);
    previous?.close();
  }
  function livePoll(now){
    if(sent!==null){
      if(now-sent>(announced?60000:8000))disconnect();
      return;
    }
    if(!socket){
      sent=now;
      const url=new URL('/room/live',location.href);
      url.protocol=location.protocol==='https:'?'wss:':'ws:';
      const ws=socket=new WebSocket(url);
      ws.onopen=()=>{if(socket===ws){sent=null;next=0;poll(performance.now());}};
      ws.onmessage=event=>{
        if(socket!==ws||sent===null)return;
        try{
          receive(JSON.parse(event.data),sent);
          sent=null;backoff=1200;
          if(announced!==loading){next=0;poll(performance.now())}
        }catch{disconnect();}
      };
      ws.onclose=ws.onerror=()=>{if(socket===ws)disconnect();};
      return;
    }
    sent=transmitted=now;
    announced=loading;
    socket.send(JSON.stringify({...takePose(now),delta:true,loading:loading||undefined}));
    next=now+(document.hidden?850:arena?.fast?95:online===1?700:140);
  }
  async function poll(now){
    if(!http||identityMode==='choose'||closed||busy)return;
    if(now<next&&!(live&&socket&&arena?.urgent&&now-transmitted>=84))return;
    if(live){
      try{livePoll(now);}catch{disconnect();}
      return;
    }
    busy=true;
    try{
      if(!ready){
        const check=await fetch('./room/clock',{cache:'no-store',signal:AbortSignal.timeout(2500)});
        if(!check.ok||!Number.isFinite((await check.json()).time))throw Error('no room');
        if(closed)return;
        ready=true;
      }
      const at=performance.now();
      const packet=takePose(at);
      next=at+(document.hidden?850:130);
      const response=await fetch('./room/pose',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id,...packet}),signal:AbortSignal.timeout(2500)});
      if(!response.ok)throw Error('no slot');
      const data=await response.json();
      if(closed)return;
      receive(data,at);
    }catch{
      ready=false;online=null;pending=null;outgoing=null;sync({});onClock(null);
      next=performance.now()+3000;
    }finally{busy=false;}
  }
  function celebrate(){
    const now=performance.now();
    if(now-last<720)return;
    last=now;
    const {pitch,...pose}=readPose();
    const flare={seq:++seq,pitch:T.MathUtils.clamp(pitch,-1.05,1.05)};
    fireworks.spawn({...pose,...flare},now/1000);
    if(online!==null){
      pending={at:now,packet:{...pose,flare}};
      next=0;poll(now);
    }
  }
  addEventListener('pagehide',()=>{
    closed=true;
    if(live)disconnect();
    if(ready)navigator.sendBeacon('./room/leave',new Blob([JSON.stringify({id})],{type:'application/json'}));
  });
  addEventListener('pageshow',()=>{closed=false;next=0;});
  if(http)setInterval(()=>{if(document.hidden)poll(performance.now());},900);
  return {poll,setLoading,animate,celebrate,joinGuest,savedName,setNickname,sendChat,chatHistory,mute,peers,get online(){return online;},
    get choosing(){return identityMode==='choose';},
    get nickname(){return online===null?preferred:nickname;},
    snapshot:()=>({online,identityMode,nickname:online===null?preferred:nickname,peers:Array.from(peers.values(),p=>({...p.pose})),activeFlares:fireworks.count})};
}
