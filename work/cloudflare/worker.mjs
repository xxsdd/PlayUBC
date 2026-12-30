import {DurableObject} from 'cloudflare:workers';
import {assignName,roomChat} from './social.mjs';
import {Presence} from './presence.mjs';
import {Arena} from './arena.mjs';

export default {
  fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname!=='/room/live')return new Response(null,{status:404});
    if(request.method!=='GET'||request.headers.get('Upgrade')?.toLowerCase()!=='websocket')
      return new Response(null,{status:426});
    // Also reject clients using old, immutable Pages deployment URLs.
    if(url.hostname.endsWith('.pages.dev')||request.headers.get('Origin')!==url.origin)
      return new Response(null,{status:403});
    return env.CAMPUS.getByName('point-grey').fetch(request);
  }
};

export function parsePose(raw){
  if(typeof raw!=='string'||raw.length>1500)return null;
  let p;
  try{p=JSON.parse(raw)}catch{return null}
  if(!p||!['bike','walk','moto','ferrari','horse'].includes(p.mode))return null;
  const {x,y,z,yaw,mode,flare}=p;
  if(![x,y,z,yaw].every(n=>Number.isFinite(n)&&Math.abs(n)<100000))return null;
  if(flare!==undefined&&(!Number.isSafeInteger(flare?.seq)||flare.seq<1||
      !Number.isFinite(flare.pitch)||Math.abs(flare.pitch)>1.05))return null;
  const pose={x,y,z,yaw,mode};
  if(mode==='horse'&&p.rear!==undefined){
    if(!Number.isInteger(p.rear)||p.rear<0||p.rear>100)return null;
    if(p.rear)pose.rear=p.rear;
  }
  return {pose,arena:p.arena,flare,nickname:p.nickname,chat:p.chat,delta:p.delta===true,loading:p.loading===true};
}

export class Campus extends DurableObject {
  constructor(ctx,env){
    super(ctx,env);
    // Attachments survive hibernation, but never outlive a connection.
    this.members=new Map(ctx.getWebSockets().map(ws=>[ws,ws.deserializeAttachment()]));
    this.epoch=this.members.values().next().value?.epoch??Date.now();
    this.presence=new Presence();
    this.arena=new Arena();
    this.cursors=new WeakMap();
    this.effects=new Set();
    this.nextPrune=0;
    for(const m of this.members.values()){
      this.presence.update(m.id,m.pose);
      if(m.events.length)this.effects.add(m);
    }
  }
  leave(ws){
    const m=this.members.get(ws);
    if(!m)return;
    this.members.delete(ws);
    this.arena.remove(m.id);
    this.presence.update(m.id,null);
    this.effects.delete(m);
    this.cursors.delete(ws);
  }
  prune(now){
    if(now<this.nextPrune)return;
    this.nextPrune=now+500;
    for(const [ws,m] of this.members){
      if(now-m.seen>(m.loading?60000:12000)||ws.readyState!==1){
        this.leave(ws);
        if(ws.readyState===1)ws.close(1000,'idle');
      }
    }
  }
  fetch(){
    const now=Date.now();
    this.prune(now);
    const [client,ws]=Object.values(new WebSocketPair());
    const member={id:crypto.randomUUID(),epoch:this.epoch,seen:now,credit:12,last:null,seq:0,events:[],pose:null};
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment(member);
    this.members.set(ws,member);
    return new Response(null,{status:101,webSocket:client});
  }
  webSocketMessage(ws,raw){
    const now=Date.now();
    this.prune(now);
    const m=this.members.get(ws);
    if(!m)return;
    const packet=parsePose(raw);
    if(!packet){ws.close(1008,'invalid pose');this.leave(ws);return}
    const {flare,nickname,chat,delta}=packet;
    const time=(now-this.epoch)/1000;
    m.credit=Math.min(12,m.credit+(now-m.seen)/80)-1;
    if(m.credit<0){ws.close(1008,'too fast');this.leave(ws);return}
    const {pose,arena}=this.arena.update(m.id,packet.pose,packet.arena,time);
    if(!m.pose?.nickname||m.preferred!==nickname){
      const taken=new Set();
      for(const other of this.members.values()){
        if(other!==m&&other.pose?.nickname)taken.add(other.pose.nickname.toLowerCase());
      }
      pose.nickname=assignName(nickname,m.id,taken);
      m.preferred=typeof nickname==='string'&&nickname.length<=32?nickname:null;
    }else pose.nickname=m.pose.nickname;
    m.pose=pose;m.seen=now;m.loading=packet.loading;
    this.presence.update(m.id,pose);
    m.events=m.events.filter(f=>time-f.time<2.2);
    if(flare&&!arena?.fighters[m.id]&&flare.seq>m.seq&&(m.last===null||now-m.last>=550)){
      m.seq=flare.seq;m.last=now;
      m.events.push({id:m.id,seq:m.seq,time,...pose,pitch:flare.pitch});
      this.effects.add(m);
    }
    const social=roomChat(this.members,m,chat,time);
    // Do not serialize message bodies into hibernation attachments.
    const {inbox,...state}=m;
    ws.serializeAttachment(state);
    const flares=[];
    for(const other of this.effects){
      if(!other.events.length||time-other.events.at(-1).time>=2.2){this.effects.delete(other);continue;}
      if(other===m)continue;
      for(const f of other.events)if(time-f.time<2.2)flares.push(f);
    }
    const update=this.presence.snapshot(m.id,delta?this.cursors.get(ws):undefined);
    ws.send(JSON.stringify({...update,flares,time,arena,...social}));
    this.cursors.set(ws,this.presence.version);
  }
  webSocketClose(ws){this.leave(ws);ws.close(1000)}
  webSocketError(ws){this.leave(ws)}
}
