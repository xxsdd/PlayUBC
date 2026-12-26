import {CENTER,RANGE,COST,GUARD_DRAIN,COOLDOWN,radial,walkArena,floorAt,outsidePoint,wallRange,
  ECHO_COST,ECHO_TIME,echoOrigins,WATCH,AMMO,RELOAD,RESPAWN,disk,edgeDistance,edgePoint} from '../arena-rules.js';

// All times use the room clock. No timers, per-frame broadcasts, or database writes.
const DAMAGE={bolt:16,flame:30,burst:50};
const COVER=Math.cos(75*Math.PI/180),FLAME=Math.cos(23*Math.PI/180);
const feet=f=>[f.x,f.y,f.z],chest=f=>[f.x,f.y+1,f.z];
const along=(p,d,n)=>[p[0]+d[0]*n,p[1]+d[1]*n,p[2]+d[2]*n];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const round=v=>Math.round(v*1000)/1000;
function vector(v,n){
  if(!Array.isArray(v)||v.length!==n||!v.every(Number.isFinite))return null;
  const len=Math.hypot(...v);
  return Math.abs(len-1)<.02?v.map(x=>x/len):null;
}

// First intersection of a manual ray and the upright target capsule. No snapping.
function contact(origin,d,f){
  const x=origin[0]-f.x,y=origin[1]-f.y,z=origin[2]-f.z;
  const radius=.44,lo=.38,hi=1.47;
  const a=d[0]**2+d[2]**2,b=x*d[0]+z*d[2],c=x*x+z*z-radius**2;
  let distance=Infinity;
  if(a>1e-8&&b*b>=a*c){
    const t=Math.max(0,(-b-Math.sqrt(b*b-a*c))/a);
    if((c<=0||b<=0)&&y+t*d[1]>=lo&&y+t*d[1]<=hi)distance=t;
  }
  for(const end of [lo,hi]){
    const h=y-end,u=b+h*d[1],v=c+h*h;
    if(v<=0)return 0;
    if(u<0&&u*u>=v)distance=Math.min(distance,-u-Math.sqrt(u*u-v));
  }
  return distance;
}

// Clip the visible bolt to the perimeter, cover and turf. Targets outside the
// ring are never in the contender map and cannot participate in hit tests.
function trace(origin,d,limit){
  const [x,z]=disk(origin[0]-CENTER[0],origin[2]-CENTER[1]),[u,v]=disk(d[0],d[2]);
  const a=u*u+v*v,b=x*u+z*v;
  if(a>1e-12)limit=Math.min(limit,(Math.sqrt(b*b+a*(1-x*x-z*z))-b)/a);
  limit=wallRange(origin,d,limit);
  if(d[1]<.3){
    for(let n=.5;n<limit;n+=.5){
      if(origin[1]+n*d[1]<=floorAt(origin[0]+d[0]*n,origin[2]+d[2]*n))return n;
    }
  }
  return limit;
}

function spawn(f,roster,now,first){
  const others=[];
  for(const other of roster.values())if(other!==f&&other.hp>0)others.push(other);
  // The first pair face down the open centre lane. Later arrivals and
  // respawns favour empty space over a fixed, campable spawn point.
  let best=-1;
  const opening=first&&roster.size<2,count=opening?2:24;
  const offset=opening?0:Math.random()*Math.PI*2;
  for(let i=0;i<count;i++){
    const yaw=i*2*Math.PI/count+offset;
    const [x,z]=opening?[CENTER[0],CENTER[1]+(i?24:-24)]:edgePoint(yaw+Math.PI,-16-(i%3)*6);
    if(!walkArena(x,z,2))continue;
    let nearest=Infinity;
    for(const other of others)nearest=Math.min(nearest,(other.x-x)**2+(other.z-z)**2);
    if(nearest>best){best=nearest;Object.assign(f,{x,z,yaw})}
  }
  Object.assign(f,{y:floorAt(f.x,f.z),hp:100,mp:100,st:100,shield:false,
    respawn:0,protect:now+3,immune:0,cloneUntil:0,warp:f.warp+1,t:now,moved:now,
    ammo:AMMO,reloadUntil:0,placed:!first,
    bank:1,ready:{},next:0,regenSt:0,regenMp:0,guardBreak:false});
}

function tick(f,now){
  if(f.hp===0||now<=f.t)return;
  const dt=now-f.t;
  f.mp=Math.min(100,f.mp+9*Math.max(0,now-Math.max(f.t,f.regenMp)));
  if(f.shield){
    f.st=Math.max(0,f.st-GUARD_DRAIN*dt);
    f.regenSt=now+.5;
    if(!f.st){f.shield=false;f.guardBreak=true}
  }else{
    f.st=Math.min(100,f.st+24*Math.max(0,now-Math.max(f.t,f.regenSt)));
    if(f.st>=15)f.guardBreak=false;
  }
  if(f.protect<=now)f.protect=0;
  if(f.cloneUntil<=now)f.cloneUntil=0;
  if(f.reloadUntil&&now>=f.reloadUntil){f.ammo=AMMO;f.reloadUntil=0}
  f.t=now;
}

function travel(f,dx,dz,n){
  // Sweep intermediate points as well: latency and dashes must not allow
  // either side to hop through a thin energy wall.
  let t=0;
  while(t<n){
    const step=Math.min(t+.15,n);
    if(!walkArena(f.x+dx*step,f.z+dz*step))break;
    t=step;
  }
  f.x+=dx*t;f.z+=dz*t;
  return t;
}

function move(f,p,now){
  const dx=p.x-f.x,dz=p.z-f.z,n=Math.hypot(dx,dz);
  f.bank=Math.min(2.4,f.bank+Math.max(0,now-f.moved)*8);
  f.moved=now;
  f.yaw=p.yaw;
  if(n>1e-6){
    const travelled=travel(f,dx/n,dz/n,Math.min(f.bank,n));
    f.bank-=travelled;
    if(n-travelled>.035)f.warp++;
  }
  const ground=floorAt(f.x,f.z);
  // Single jump peaks at 0.636 m above the turf.
  f.y=Math.max(ground,Math.min(ground+.70,p.y));
}
function describe(f){
  const {yaw,hp,shield,kills,deaths,streak,respawn,protect,warp}=f;
  return {x:round(f.x),y:round(f.y),z:round(f.z),yaw:round(yaw),hp,
    mp:Math.floor(f.mp),st:Math.floor(f.st),shield,kills,deaths,streak,respawn,protect,warp,
    cloneUntil:f.cloneUntil,ammo:f.ammo,reloadUntil:f.reloadUntil};
}
function exterior(pose){
  const [x,z]=outsidePoint(pose.x,pose.z);
  return {...pose,x,z,y:floorAt(x,z)};
}

export class Arena {
  constructor(){
    this.roster=new Map();
    this.sequences=new Map();
    this.cursors=new Map();
    this.serial=0;
    this.events=[];
    this.nextRespawn=Infinity;
  }
  remove(id){
    this.roster.delete(id);
    this.sequences.delete(id);
    this.cursors.delete(id);
    this.events=this.events.filter(e=>e.owner!==id&&e.target!==id);
  }
  emit(owner,seq,kind,time,from,to,detail){
    if(this.events.length>=128)this.events.shift();
    this.events.push({id:++this.serial,owner,seq,kind,time,from:from.map(round),to:to.map(round),...detail});
  }
  damage(f,target,seq,amount,now,from,to,echo){
    if(target.protect>now||target.immune>now||target.hp===0)return;
    const dx=from[0]-target.x,dz=from[2]-target.z;
    if(target.shield&&dx*Math.sin(target.yaw)+dz*Math.cos(target.yaw)>=COVER*Math.hypot(dx,dz)){
      target.st=Math.max(0,target.st-Math.ceil(amount*.4));
      if(target.st===0){target.shield=false;target.guardBreak=true;target.regenSt=now+.5}
      this.emit(f.id,seq,'block',now,from,to,{...echo,target:target.id,damage:0});
      return;
    }
    const damage=Math.min(amount,target.hp);
    target.hp-=damage;
    this.emit(f.id,seq,'hit',now,from,to,{...echo,target:target.id,damage});
    if(target.hp===0){
      target.respawn=now+RESPAWN;
      this.nextRespawn=Math.min(this.nextRespawn,target.respawn);
      target.shield=false;
      target.cloneUntil=0;
      target.reloadUntil=0;
      target.deaths++;target.streak=0;
      f.kills++;f.streak++;
    }
  }
  cast(f,packet,now){
    const {action,seq}=packet;
    if(!Object.hasOwn(COOLDOWN,action)||now<f.next)return;
    // A 250 ms cadence does not divide evenly across 95 ms pose packets.
    // Borrow one partial tick, never reset the deadline to an early arrival.
    const due=f.ready[action]||0;
    if(now+(action==='bolt'?.075:0)<due)return;
    if(action==='dodge'){
      const dir=vector(packet.move,2);
      if(!dir||f.st<COST.dodge)return;
      const from=feet(f);
      if(travel(f,dir[0],dir[1],4.5)===0)return;
      f.y=floorAt(f.x,f.z);
      f.warp++;f.shield=false;f.st-=COST.dodge;f.regenSt=now+.5;f.immune=now+.2;
      this.emit(f.id,seq,action,now,from,feet(f));
    }else{
      if(f.shield||f.mp<COST[action])return;
      const aim=vector(packet.aim,3);
      if(!aim&&(action==='flame'||action==='bolt'))return;
      if(action==='bolt'){
        if(!f.ammo)return;
        if(--f.ammo===0)f.reloadUntil=now+RELOAD;
      }
      f.protect=0;
      f.mp-=COST[action];
      if(COST[action])f.regenMp=now+.8;
      if(action==='clone'){
        f.cloneUntil=now+ECHO_TIME;
        this.emit(f.id,seq,action,now,feet(f),along(feet(f),[Math.sin(f.yaw),0,Math.cos(f.yaw)],1));
      }else{
        // A single validated cast: first resolve the manual shot, then
        // evaluate both safe echo positions against their own cover.
        const point=this.attack(f,action,seq,aim,now);
        if(f.cloneUntil>now&&f.mp>=ECHO_COST[action]){
          const echoes=echoOrigins(f,now);
          if(echoes.length){
            f.mp-=ECHO_COST[action];
            f.regenMp=now+.8;
            for(const echo of echoes)this.attack(f,action,seq,aim,now,echo,point);
          }
        }
      }
    }
    f.ready[action]=Math.max(now,due)+COOLDOWN[action];
    f.next=now+.125;
  }
  attack(f,action,seq,aim,now,source=f,point){
    const origin=[source.x,source.y+1.35,source.z],range=RANGE[action];
    const echo=source===f?undefined:{echo:source.side};
    const damage=echo?Math.round(.3*DAMAGE[action]):DAMAGE[action];
    if(action==='bolt'){
      // Converge on the owner's exact first contact, never a chosen enemy.
      // A KO by the base shot must not let echoes punch through to the rear.
      let limit=range;
      if(point){
        const ray=point.map((v,i)=>v-origin[i]),distance=Math.hypot(...ray);
        if(distance>.0001)aim=ray.map(v=>v/distance);
        limit=Math.min(limit,distance+.0001);
      }
      let best=trace(origin,aim,limit),victim;
      for(const other of this.roster.values()){
        if(other===f||!other.hp||other.immune>now)continue;
        const d=contact(origin,aim,other);
        if(d<best){best=d;victim=other}
      }
      const to=along(origin,aim,best);
      this.emit(f.id,seq,action,now,origin,to,echo);
      if(victim)this.damage(f,victim,seq,damage,now,origin,to,echo);
      return to;
    }
    if(action==='flame')this.emit(f.id,seq,action,now,origin,along(origin,aim,trace(origin,aim,range)),echo);
    else this.emit(f.id,seq,action,now,feet(source),feet(source),echo);
    for(const other of this.roster.values()){
      if(other===f||!other.hp)continue;
      const to=chest(other),v=to.map((x,i)=>x-origin[i]),length=Math.hypot(...v);
      if(length>range||action==='flame'&&dot(v,aim)<length*FLAME)continue;
      if(wallRange(origin,v,1)<1)continue;
      this.damage(f,other,seq,damage,now,origin,to,echo);
    }
  }
  update(id,pose,packet,now){
    // Revive on the first room tick, even when the knocked-out client's
    // browser is throttled. Remote commuters do no roster work otherwise.
    if(now>=this.nextRespawn){
      this.nextRespawn=Infinity;
      for(const member of this.roster.values()){
        if(member.hp)continue;
        if(now>=member.respawn)spawn(member,this.roster,now,false);
        else this.nextRespawn=Math.min(this.nextRespawn,member.respawn);
      }
    }
    let f=this.roster.get(id);
    if(!f&&radial(pose.x,pose.z)>WATCH)return {pose};
    for(const other of this.roster.values())tick(other,now);
    const fresh=Number.isSafeInteger(packet?.seq)&&packet.seq>(this.sequences.get(id)||0)&&
      typeof packet.action==='string';
    if(fresh)this.sequences.set(id,packet.seq);
    if(f&&fresh&&packet.action==='leave'){
      pose=exterior({...pose,x:f.x,z:f.z,mode:'walk'});
      this.roster.delete(id);
      this.events=this.events.filter(e=>e.owner!==id&&e.target!==id);
      f=null;
    }else if(!f){
      const gap=edgeDistance(pose.x,pose.z);
      if(fresh&&packet.action==='join'&&gap>=-.2&&gap<=6&&pose.mode==='walk'){
        f={id,warp:0,kills:0,deaths:0,streak:0};
        spawn(f,this.roster,now,true);
        this.roster.set(id,f);
      }else if(gap<0)pose=exterior(pose);
    }else if(f.placed){
      // Return the authoritative warp once before accepting owner movement.
      // This packet is still from the previous life and may contain a shot.
      f.placed=false;
    }else if(f.hp){
      move(f,pose,now);
      f.shield=packet?.shield===true&&!f.guardBreak&&f.st>0&&now>=f.immune;
      if(fresh)this.cast(f,packet,now);
    }
    if(f)pose={...pose,x:f.x,y:f.y,z:f.z,yaw:f.yaw,mode:'walk'};
    const fighters={};
    for(const member of this.roster.values())fighters[member.id]=describe(member);
    const cursor=this.cursors.get(id)||0;
    while(this.events.length&&now-this.events[0].time>ECHO_TIME)this.events.shift();
    const events=this.events.filter(e=>e.id>cursor&&(e.kind==='clone'?
      fighters[e.owner]?.cloneUntil>now:now-e.time<=.85));
    this.cursors.set(id,this.serial);
    return {pose,arena:{id,fighters,events}};
  }
}
