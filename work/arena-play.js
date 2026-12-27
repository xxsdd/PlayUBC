import * as T from 'three';
import {CENTER,WATCH,RANGE,COST,COOLDOWN,ROUND_TIME,edgePoint,edgeDistance,radial,walkArena,floorAt,outsidePoint,wallRange,trace,contact} from './arena-rules.js';
import {arenaWorld} from './arena-world.js';
import {instruments} from './arena-instruments.js';
import {skillBar} from './arena-hud.js';

export const stadium='⚔ PvP Arena';
export const approach=edgePoint(Math.PI,2);
const direction=(yaw,pitch)=>[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
const add=(v,d,l)=>v.map((x,i)=>x+l*d[i]);
const unit=v=>v.map(x=>x/(Math.hypot(...v)||1));
const seconds=()=>performance.now()*.001;
const copyFighter=f=>f&&({...f,...(f.echo&&{echo:[...f.echo]}),...(f.jet&&{jet:[...f.jet]})});
// Manual crosshair convergence without steering.
export function aimRay(camera,origin,targets,limit=RANGE.bolt+10){
  const eye=camera.position.toArray(),dir=camera.getWorldDirection(new T.Vector3()).toArray();
  let depth=wallRange(eye,dir,limit);
  for(const f of targets){
    if(!f.hp)continue;
    const dx=f.x-eye[0],dz=f.z-eye[2],s=dir[0]**2+dir[2]**2;
    const t=(dir[0]*dx+dir[2]*dz)/s;
    if(t<=0||t>=depth)continue;
    const dy=eye[1]+dir[1]*t-f.y;
    if(Math.hypot(dx-t*dir[0],dz-t*dir[2],Math.max(0,.38-dy,dy-1.47))<.44)depth=t;
  }
  const p=add(eye,dir,depth);
  const delta=p.map((v,i)=>v-origin[i]);
  return delta.reduce((a,v,i)=>a+v*dir[i],0)>.01?unit(delta):dir;
}
export function arenaPlay({scene,player,camera,walker,student,app,held,stick,stop,view,setView,invalidate,land,sound,jump,jadeArt,deck}){
  let bundle=null,displays=null,me=null,id=null,fighters={},prompt=null,seq=0,clock=0;
  let savedView=false,near=false,skip=false,guard=false,shoot=false,score=false;
  let previousGuard=false;
  let packet=null,waiting=null,last=-Infinity,pending=null;
  const next={},casts=new Map(),roots=new Map(),hits=new Map();
  let fired=-Infinity,bloom=-Infinity,atlas,primed=0,rehearsal;
  let bar,deadlines={},roundEnd=0;
  function resetActions(){
    drop();last=fired=bloom=-Infinity;deadlines={};casts.clear();hits.clear();
    for(const key in next)delete next[key];
  }
  function drop(){
    guard=shoot=score=false;pending=null;
    if(packet&&packet.action!=='join'&&packet.action!=='leave')packet=null;
  }
  function ask(which){
    prompt=which;stop();app.classList.add('pointer');invalidate();
  }
  function resume(){
    prompt=null;app.classList.remove('pointer');app.focus({preventScroll:true});invalidate();
  }
  function cancel(){
    if(!prompt||waiting)return;
    skip=prompt==='join'||edgeDistance(...player.p)>-2;resume();
  }
  function confirm(){
    if(!prompt||waiting)return;
    land();player.mode='walk';player.speed=0;
    waiting=prompt;packet={action:prompt,seq:++seq};invalidate();
  }
  function leave(){
    if(!me&&!waiting)return;
    drop();stop();land();setView(savedView);
    player.p=outsidePoint(...player.p);player.pitch=0;player.speed=0;
    me=null;deadlines={};packet=waiting=null;skip=true;resume();
  }
  function disconnect(){
    leave();
    if(prompt)cancel();
    id=null;fighters={};roundEnd=0;casts.clear();roots.clear();hits.clear();
    displays?.clear();bundle?.clear();
  }
  function clockNow(){return seconds()+clock}
  function receive(data,at){
    clock=at-seconds();
    if(!data){if(id)disconnect();return}
    const nextRound=!!(me&&roundEnd&&data.roundEnd&&roundEnd!==data.roundEnd);
    roundEnd=data.roundEnd||0;
    if(nextRound){
      resetActions();bundle?.clear();displays?.clear();stop();
      if(prompt&&!waiting)resume();
    }
    id=data.id;fighters=data.fighters;
    const self=fighters[id];
    if(!self&&me){leave()}
    if(!self&&waiting==='join'&&!packet){
      waiting=null;cancel();
    }
    if(self){
      if(!me){
        savedView=view();setView(true);waiting=null;
        stop();resume();resetActions();
      }
      if(nextRound||me?.warp!==self.warp){
        player.p=[self.x,self.z];
        if(!me||!me.hp||nextRound){
          player.yaw=self.yaw;
          const ahead=self.z+48*Math.cos(self.yaw);
          player.pitch=self.x===CENTER[0]&&Math.abs(self.z-CENTER[1])===24?
            Math.atan2(floorAt(self.x,ahead)-self.y-.55,48):-.014;
          land();drop();
        }
      }
      if(me&&self.hp&&!nextRound){
        const cue=!me.hp?'respawn':self.shield&&!me.shield?'shield':
          self.reloadUntil>at&&!me.reloadUntil?'reload':null;
        if(cue){
          const from=[self.x,self.y+1,self.z];
          sound?.combat({kind:cue,owner:id,time:at,from,to:from},camera.position,player.yaw);
        }
        if(!me.hp){
          resetActions();
        }
      }
      if(!self.hp){drop();deadlines={}}
      if(me?.echo&&(self.echo?me.echo[3]!==self.echo[3]:self.cloneReady>at&&self.warp!==me.warp))land();
      if(self.cloneReady>at)next.clone=0;
      me=self;
    }
    for(const event of data.events){
      if(me?.hp&&event.owner===id&&!event.echo&&COOLDOWN[event.kind])
        deadlines[event.kind]=event.time+COOLDOWN[event.kind];
      if(event.owner===id&&!event.echo&&event.kind==='burst')bloom=event.time;
      if(!bundle)continue;
      if(event.kind==='hit'){
        hits.set(event.target,event.time);
        if(event.target===id||event.owner===id)displays?.flash(event.target===id);
      }
      if(!event.echo&&['bolt','flame','clone','burst'].includes(event.kind))casts.set(event.owner,event);
      bundle.effect(event);
      if(!event.echo&&at-event.time<.4)sound.combat(event,camera.position,player.yaw);
    }
  }
  function flameAim(){
    const p=[player.p[0],floorAt(...player.p)+player.jumpHeight+1.35,player.p[1]];
    return aimRay(camera,p,[],RANGE.flame+Math.hypot(camera.position.x-p[0],camera.position.z-p[2]));
  }
  function take(){
    previousGuard=guard;
    if(!me&&!packet)return;
    // Count the 125 ms room lockout from transmission.
    if(packet&&Object.hasOwn(COOLDOWN,packet.action))last=seconds();
    const out={shield:guard,...packet};packet=null;
    if(me?.jet&&!guard&&!out.aim)out.aim=flameAim();
    return out;
  }
  function pose(key=id){
    const fighter=fighters[key];if(!fighter?.hp)return null;
    const action=casts.get(key);
    const pitch=key===id?player.pitch:fighter.jet?Math.asin(fighter.jet[2]):action?Math.atan2(action.to[1]-action.from[1],Math.hypot(action.to[0]-action.from[0],action.to[2]-action.from[2])):0;
    const age=clockNow()-(action?.time??-Infinity);
    const motion=(delay,hold,end)=>fighter.shield?0:Math.max(0,Math.min(1,age/delay,(end-age)/(end-hold)));
    const hit=clockNow()-hits.get(key);
    const shot=key===id?seconds()-fired:action?.kind==='bolt'?age:Infinity;
    return {age,pitch,hit:hit>=0&&hit<.24?Math.min(hit/.045,(.24-hit)/.195):0,
      cast:T.MathUtils.clamp(1.4-shot*5,0,1),
      flame:action?.kind==='flame'?motion(.09,.53,.93):0,
      burst:action?.kind==='burst'?motion(.22,.55,1.15):0,
      guard:Number(fighter.shield||key===id&&guard)};
  }
  function axis(){
    const x=stick?.amount?stick.left:Number(held.has('KeyA'))-Number(held.has('KeyD'));
    const z=stick?.amount?stick.forward:Number(held.has('KeyW'))-Number(held.has('KeyS'));
    const s=Math.sin(player.yaw),c=Math.cos(player.yaw);
    return x||z?unit([x*c+z*s,-x*s+z*c]):[s,c];
  }
  function cast(action,buffer=true){
    if(!me?.hp||prompt||waiting)return;
    const activeEcho=me.echo&&me.cloneUntil>clockNow();
    if(action==='clone'&&activeEcho)action='swap';
    if(action==='clone'&&me.cloneReady>clockNow())return;
    if(guard&&action!=='dodge'&&action!=='swap')return;
    if(action==='swap'&&(!activeEcho||me.swapReady>clockNow()))return;
    if(action==='bolt'&&(me.ammo===0||me.reloadUntil>clockNow()))return;
    const t=seconds();
    if(packet||t<last+.145||t<(next[action]||0)){
      if(buffer)pending={action,until:t+(packet?.25:.18)};
      return;
    }
    if((action==='dodge'?me.st:me.mp)<COST[action])return;
    if(action==='dodge'||action==='swap')guard=false;
    const origin=[player.p[0],floorAt(...player.p)+player.jumpHeight+1.35,player.p[1]];
    packet={action,seq:++seq};
    if(action==='dodge')packet.move=axis();
    if(action==='bolt'||action==='flame'){
      const others=Object.entries(fighters).filter(([k])=>k!==id).map(([,f])=>f);
      packet.aim=action==='flame'?flameAim():aimRay(camera,origin,others);
      if(action==='bolt')fired=t;
      if(action==='bolt'&&bundle){
        let d=trace(origin,packet.aim,RANGE.bolt);
        for(const f of others)if(f.hp)d=Math.min(d,contact(origin,packet.aim,f));
        bundle.effect({kind:action,seq,owner:id,time:clockNow(),from:origin,to:add(origin,packet.aim,d),predicted:true});
      }
    }
    next[action]=t+COOLDOWN[action]+.012;pending=null;
  }
  function press(which,on){
    if(!me?.hp||prompt)return;
    if(which==='guard'){guard=on;if(on){shoot=false;pending=null}}
    else if(which==='bolt'){shoot=on;if(on)cast('bolt')}
    else if(which==='score')score=on;
  }
  function escape(){
    if(prompt)cancel();
    else if(me)ask('leave');
    else return false;
    return true;
  }
  const choices={
    join:[{id:'arena-join',label:'Join arena',key:'Enter',run:confirm},{id:'arena-out',label:'Stay outside',key:'Esc',run:cancel}],
    leave:[{id:'arena-leave',label:'Leave arena',key:'Enter',run:confirm},{id:'arena-stay',label:'Keep playing',key:'Esc',run:cancel}]
  };
  function action(id){
    if(!me||prompt)return;
    if(id==='exit')return escape();
    if(id==='view')return setView(!view());
    if(!me.hp)return;
    if(id==='jump')jump();
    else if(id==='guard'||id==='score')press(id,id==='guard'?!guard:!score);
    else cast(id);
  }
  const skills=[
    ['view','View','C'],['score','Score','Tab'],['bolt','Bolt','LMB'],['guard','Guard','RMB'],
    ['flame','Flame','Q'],['clone','Echo','F'],['burst','Lotus','R'],
    ['dodge','Dodge','Shift'],['jump','Jump','Space'],['exit','Exit','Esc']
  ].map(([skill,label,key])=>({id:'arena-'+skill,label,key,run:()=>action(skill),
    hold:['bolt','guard'].includes(skill)?on=>press(skill,on):null}));
  const short=skills.filter(s=>!['arena-view','arena-score'].includes(s.id));
  function inputs(e){
    if(!me&&!prompt||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return false;
    if(prompt){
      if(!e.repeat&&e.code!=='Escape'&&(e.code==='Enter'||e.code==='NumpadEnter'))confirm();
      return e.code!=='Escape';
    }
    if(e.code==='Tab'){score=true;return true}
    const key={KeyQ:'flame',KeyF:'clone',KeyR:'burst',ShiftLeft:'dodge',ShiftRight:'dodge'}[e.code];
    if(key){if(!e.repeat)cast(key);return true}
    return ['KeyX','KeyB','KeyV','KeyG','KeyE','KeyM','KeyH'].includes(e.code)||(!me.hp&&e.code==='Space');
  }
  function step(x,z){
    if(!me?.hp||prompt||waiting)return 0;
    const p=player.p,old=p.slice();
    if(walkArena(p[0]+x,p[1]))p[0]+=x;
    if(walkArena(p[0],p[1]+z))p[1]+=z;
    if(!skip&&edgeDistance(old[0]+x,old[1]+z)>-.48)ask('leave');
    if(edgeDistance(...p)<-2)skip=false;
    return Math.hypot(p[0]-old[0],p[1]-old[1]);
  }
  function tick(playing){
    const wasNear=near;
    near=radial(...player.p)<WATCH;
    if(near&&!atlas&&jadeArt&&typeof Image!=='undefined'){
      atlas=new Image();atlas.src=jadeArt;atlas.decode?.().catch(()=>{});
    }
    if(!near){
      if(wasNear){bundle?.clear();displays?.clear();casts.clear();roots.clear();hits.clear()}
      if(prompt&&!waiting)cancel();
      skip=false;return;
    }
    if(!me){
      const r=edgeDistance(...player.p);
      if(r<.32){
        const yaw=Math.atan2(player.p[0]-CENTER[0],player.p[1]-CENTER[1]);
        player.p=edgePoint(yaw,.35);
        player.speed=0;
      }
      if(r>5)skip=false;
      if(playing&&!prompt&&!skip&&!player.ride&&r<2.7&&id)ask('join');
    }else if(playing&&!prompt){
      if(pending&&seconds()>pending.until)pending=null;
      if(pending)cast(pending.action,false);
      if(!pending&&shoot)cast('bolt',false);
    }
  }
  // Driver compilation alone doesn't prepare texture uploads or vertex
  // bindings. Alternate the two views under the existing loading screen.
  // Never move a player, announce a spawn or send a room action here.
  function prime(){
    if(primed>=4||!near||me||!app.hasAttribute('aria-busy'))return;
    const sign=primed++%2?-1:1,x=CENTER[0],z=CENTER[1]+sign*24,y=floorAt(x,z);
    camera.position.set(x+sign*1.1,y+1.77,z+sign*1.58);
    camera.lookAt(x,y+1,z-sign*48);
    walker.group.position.set(x,y,z);walker.group.visible=true;
    walker.step(0,0,true,0);
    rehearsal=new T.Vector3(x,y,z-sign*48);
  }
  function follow(){
    const [x,z]=player.p,y=floorAt(x,z)+player.jumpHeight;
    const {pitch,yaw}=player,dir=direction(yaw,pitch);
    const eye=[x,y+1.58,z],c=Math.cos(yaw),s=Math.sin(yaw);
    // Frame the wrist clear of the silhouette. Recoil stays on the sightline.
    const zoom=camera.projectionMatrix.elements[0];
    const shot=Math.min(1,(seconds()-fired)/.18);
    // Let the flower open in frame. Keep the same aim point, clipping
    // against the same cover ray as the regular shoulder camera.
    const age=clockNow()-bloom;
    const sweep=age<.96?T.MathUtils.smoothstep(age,0,.31)*(1-T.MathUtils.smoothstep(age,.42,.96)):0;
    const distance=Math.max(1.58,Math.min(8,1.7*zoom))+2.25*sweep;
    const shoulder=Math.min(1.27,.61*distance/zoom,2.14/distance);
    const arm=dir.map((d,i)=>-distance*d+[-shoulder*c,.17+.12*(distance-1.58)+.32*sweep,shoulder*s][i]);
    const ray=unit(arm),length=Math.hypot(...arm);
    const reach=view()?Math.max(0,wallRange(eye,ray,length+.25)-.25):0;
    const pos=add(eye,ray,reach);
    const kick=.09*Math.sin(shot*Math.PI)*(1-shot);
    if(reach>=length&&kick>0){
      const back=unit(pos.map((n,i)=>n-eye[i]-48*dir[i]));
      if(wallRange(pos,back,kick+.14)>kick)for(let i=0;i<3;i++)pos[i]+=back[i]*kick;
    }
    pos[1]=Math.max(pos[1],floorAt(pos[0],pos[2])+.22);
    // Fixed convergence, independent of targets.
    camera.position.fromArray(pos);camera.lookAt(...add(eye,dir,48));
    if(reach<.72||!me.hp)walker.group.visible=false;
  }
  function draw(map,peers){
    if(!near)return;
    if(map){displays?.clear();bundle?.clear();return}
    bundle??=arenaWorld(scene,student);
    roots.clear();
    if(me)roots.set(id,walker.group);
    for(const [key,peer] of peers)if(fighters[key])roots.set(key,peer.root);
    for(const [key,event] of casts)if(clockNow()-event.time>2)casts.delete(key);
    for(const [key,at] of hits)if(clockNow()-at>.3)hits.delete(key);
    bundle.draw({time:clockNow(),camera,fighters,id,third:view(),roots,aim:me?.jet&&flameAim()});
    if(me){
      bar?.(me,clockNow(),deadlines);
      displays??=instruments(scene);
      displays.draw(camera,clockNow(),id,fighters,peers,score,prompt,guard);
    }else if(rehearsal){
      // Prime both screen and depth-tested world label render paths.
      // This state belongs to the renderer only, never to the room.
      const rival={root:{visible:true,position:rehearsal},pose:{}};
      rehearsal=null;
      displays??=instruments(scene);
      const f={hp:100,protect:3};
      displays.draw(camera,0,'warm',{warm:f,peer:f},new Map([['peer',rival]]),false,null,false);
    }else displays?.clear();
  }
  return {receive,take,disconnect,tick,step,follow,draw,prime,pose,drop,press,inputs,escape,
    bindSkills:deck?nav=>{
      bar=nav?skillBar(nav,jadeArt,deck):null;
      if(me)bar?.(me,clockNow(),deadlines);
    }:null,
    fighter:key=>fighters[key],get fast(){return !!(me||waiting)},
    get urgent(){return !!packet||guard!==previousGuard},
    get active(){return !!me},get prompt(){return prompt},
    get choices(){return choices[prompt]},get commands(){return me?(innerWidth<600?short:skills):null},
    get guarding(){return guard},
    get timer(){
      if(!me||!roundEnd)return '';
      const n=Math.max(0,Math.min(ROUND_TIME,Math.ceil(roundEnd-clockNow())));
      return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
    },
    get hint(){
      if(waiting)return 'Connecting…';
      if(prompt==='join')return 'Thunderbird Stadium · Free-for-all';
      if(prompt==='leave')return 'Leave the arena?';
      // An older cached Studio frame can still display the room's vitals.
      if(me&&!deck)return 'HP '+me.hp+' · MP '+me.mp+' · STA '+me.st;
      if(!me&&near&&id&&edgeDistance(...player.p)<5)return 'Step back and approach to join';
      return '';
    },
    snapshot:()=>({available:!!id,active:!!me,prompt,id,roundEnd,self:copyFighter(me),
      fighters:Object.fromEntries(Object.entries(fighters).map(([k,v])=>[k,copyFighter(v)]))})
  };
}
