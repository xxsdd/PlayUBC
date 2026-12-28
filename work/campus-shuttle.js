import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {transitRiders,passengerCabin} from './transit-riders.js'

// Clock uses Vancouver civil dates. A 25:10 trip belongs to yesterday's service.
export function serviceEngine(data){
 const dates=Object.keys(data.dates),limit=(x,a,b)=>Math.min(b,Math.max(a,x))
 const code=Object.fromEntries(Object.entries(data.codes).map(([k,v])=>[v,+k]))
 const rad=28*Math.PI/180,co=Math.cos(rad),si=Math.sin(rad)
 const xy=([x,z])=>[x*co+z*si,z*co-x*si]
 function path(points){
  const d=[0]
  for(let i=1;i<points.length;i++)d.push(d[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  function at(t){
   let l=0,h=d.length-1
   while(h-l>1){const m=l+h>>1;if(t>d[m])l=m;else h=m}
   const k=limit((t-d[l])/(d[h]-d[l]||1),0,1)
   return points[l].map((a,j)=>a+(points[h][j]-a)*k)
  }
  return {d,at,length:d.at(-1)}
 }
 const schedulePaths={}
 for(const [k,v] of Object.entries(data.lines))schedulePaths[k]=path(v.shape)
 const stops={1:[1,5],2:[-25,5],3:[-49,5],4:[-19,29],5:[9,29],6:[44,29],7:[71,29],0:[36,-14]}
 const chain={9:34,10:79,11:141},angle=Math.atan2(69.7,260.6)
 const trolley=(t,k=1.55)=>[-177.4+t*Math.cos(angle)-k*Math.sin(angle),123.6+t*Math.sin(angle)+k*Math.cos(angle)]
 for(let n of [9,10,11])stops[n]=trolley(chain[n])
 const turn=[[-54,6.2],[-59,9],[-61,14],[-61,19],[-58,24],[-53,27],[-46,28.5]]
 const cache={}
 function terminal(bay,route,out,slot){
  const key=[bay,route,out,slot].join('/')
  if(cache[key])return cache[key]
  let before=[],after=[],center=stops[bay],off=slot*(route==='99'?19.8:15)
  if(bay>=9){
   let t=chain[bay]-off
   center=trolley(t)
   before=[[141,194],[84,178],[22,162],[-68,137],[-126,119],[-162,107],[-172,104],[-177,105],[-181,108],[-183,113],[-182,118],[-178,123],trolley(7),trolley(t-12)]
   after=[trolley(t+12),trolley(256,0),[96,194],[114,196],[217,224],[356,261]]
  }else if(!out){
   let z=-14-off;center=[36,z]
   before=[[104,-8],[106,-67],[113,-120],[112,-128],[102,-132],[46,-133],[39,-131],[36,-125]]
   after=[[36,z+8],[35,0],[31,4],[25,5],[16,5]]
  }else{
   center=[center[0]+(bay<4?1:-1)*off,center[1]]
   before=bay<4?[[36,-24],[36,-6],[34,0],[30,4],[24,5]]:[[-56,16],[-55,22],[-50,26],[-43,29]]
   after=bay<4?[...turn,[48,29]]:[]
   if(['84','44'].includes(route))after.push([90,29],[97,27],[101,22],[102,14],[104,-38],[111,-108],[134,-191])
   else{
    after.push([86,29],[92,31],[96,37],[96,49],[96,166])
    if(['99','N17'].includes(route))after.push([97,184],[100,191],[109,195],[195,218],[332,255])
    else after.push([96,199],[98,340],[100,480])
   }
  }
  const p=path([...before,center,...after].map(xy)),d=p.d[before.length]
  return cache[key]={p,d}
 }
 function pose(p,d){
  const a=p.at(d-2.3),b=p.at(d+2.3),yaw=Math.atan2(b[0]-a[0],b[1]-a[1])
  // A chord through the rear axle supplies a deterministic trailer yaw
  // even when the timetable jumps or runs in accelerated mode.
  const tail=p.at(d-10.6),pivot=p.at(d-6.38)
  const delta=Math.atan2(pivot[0]-tail[0],pivot[1]-tail[1])-yaw
  const bend=d<10.6?0:limit(Math.atan2(Math.sin(delta),Math.cos(delta)),-.61,.61)
  return {p:p.at(d),yaw,bend,forward:[Math.sin(yaw),Math.cos(yaw)],right:[-Math.cos(yaw),Math.sin(yaw)]}
 }
 const ease=(t,k=.13)=>t<k?t*t/(2*k*(1-k)):t>1-k?1-(1-t)**2/(2*k*(1-k)):(t-k/2)/(1-k)
 const posAt=(p,a,b,t)=>pose(p,a+(b-a)*ease(limit(t,0,1)))
 const links={}
 for(let [id,l] of Object.entries(data.lines)){
  const out=l.stops[0].id==='60158'
  const loc=out?[[36,-18],[36,-5],[34,.3],[29,4],[23,5],[12,5]].map(xy):[[36,-6],[34,1],[29,4],[18,5]].map(xy)
  links[id]=path(out?[...loc,l.shape[0]]:[l.shape.at(-1),...loc])
 }
 function frame(trip,time){
  const {id,route,bay,out,shape,times,slot}=trip,a=times[0],b=times.at(-1)
  if(time<trip.start||time>trip.end)return null
  let f,stop=null,next=null,remain=0,opacity=1,dwell=0
  if(shape){
   const line=data.lines[shape],pts=line.stops,p=schedulePaths[shape],q=links[shape]
   if(time<a){
    next=pts[0]
    if(out&&time<a-32){f=posAt(q,0,q.length,(time-a+45)/13);opacity=limit((time-a+45)/3,0,1)}
    else {f=pose(p,0);stop=pts[0];remain=a-time;next=pts[1];dwell=32}
   }else if(time>=b){
    if(!out&&time>b+17){f=posAt(q,0,q.length,(time-b-17)/12);opacity=limit((b+29-time)/3,0,1)}
    else{f=pose(p,p.length);stop=pts.at(-1);dwell=out?9:17;remain=Math.max(0,b+dwell-time)}
   }else{
    let j=0
    while(j+1<times.length&&time>=times[j+1])j++
    const until=times[j]+(j?Math.min(7,.18*(times[j+1]-times[j])):0)
    next=pts[j+1]
    if(time<until){f=pose(p,pts[j].d);stop=pts[j];remain=until-time;dwell=until-times[j]}
    else f=posAt(p,pts[j].d,pts[j+1].d,(time-until)/(times[j+1]-until))
   }
  }else{
   const {p,d}=terminal(bay,route,out,slot),arrive=a-(out?31:0),leave=a+(out?0:17+slot*3)
   if(time<arrive)f=posAt(p,0,d,(time-trip.start)/(arrive-trip.start))
   else if(time>leave)f=posAt(p,d,p.length,(time-leave)/(trip.end-leave))
   else{f=pose(p,d);stop={id:data.codes[bay],name:bay?'UBC Exchange · Bay '+bay:'Unloading Only'};remain=leave-time;dwell=leave-arrive}
   opacity=limit(Math.min(time-trip.start,trip.end-time)/3,0,1)
  }
  f.door=f.p.map((x,k)=>x+f.forward[k]*4+f.right[k]*1.9)
  return {...f,trip,time,stop,next,dwell,remain,opacity,vehicle:{id,label:route},leg:{name:data.names[trip.name]}}
 }
 function key(r,out,n){return r+':'+out+':'+n}
 let day=-1,runs=[],board={},buckets=new Map(),waiting=[],now=0
 function load(index){
  if(index===day)return
  day=index;runs=[];board={};buckets=new Map();waiting.length=0
  for(let o=-1;o<=1;o++)for(const k of data.dates[dates[index+o]]||[]){
   for(const [route,bay,out,name,shape,...raw] of data.services[k]){
    const times=raw.map(t=>t+o*86400),a=times[0],b=times.at(-1)
    if(b< -120||a>=172800)continue
    const start=a-(shape?(out?45:10):out?31+(bay>=9?64:bay<=3?16:27):42)
    const end=b+(shape?(out?9:29):out?65:bay?35:26)
    runs.push({id:runs.length,route,bay,out,name,shape,times,start,end,slot:0})
   }
  }
  runs.sort((a,b)=>a.times.at(-1)-b.times.at(-1)||Number(!!b.shape)-Number(!!a.shape))
  const counts={},shuttleTimes=new Set(runs.filter(t=>t.shape&&t.out).map(t=>t.times[0]))
  const through=new Set(runs.filter(t=>t.shape&&!t.out).map(t=>t.times[0]))
  const pullouts=new Set(runs.filter(t=>t.bay>=9&&t.out).map(t=>t.bay+"-"+t.times[0]))
  for(const t of runs){
   const k=t.bay+'-'+t.times.at(-1)
   if(!t.out||!t.shape){if(!t.out||t.bay<9){t.slot=counts[k]||0;counts[k]=t.slot+1;if(!t.out&&t.bay>=9&&pullouts.has(k))t.slot++}
    if(!t.shape&&t.out&&t.bay===1&&shuttleTimes.has(t.times[0]))t.slot++
   }
   if(t.shape){
    if(t.out&&through.has(t.times.at(-1)))t.end=t.times.at(-1)
    if(!t.out)t.start=t.times[0]}
   if(!t.shape&&!t.out&&!t.bay){t.start+=t.slot*2;t.end+=t.slot*5}
   if(t.shape&&t.out&&through.has(t.times.at(-1)))t.handoff=true
   t.times.forEach((v,n)=>{
    const q=key(t.route,t.out,n)
    ;(board[q]??=[]).push({time:v,trip:t,n})
   })
   // Let the boarding queue reach the curb before its bus comes into view.
   if(t.start<=86490)for(let j=Math.floor((t.start-(t.out?90:0))/60);j<=Math.floor(t.end/60);j++){
    if(!buckets.has(j))buckets.set(j,[])
    buckets.get(j).push(t)
   }
  }
  for(const a of Object.values(board))a.sort((x,y)=>x.time-y.time)
 }
 function active(t){
  const trips=buckets.get(Math.floor(t/60)),frames=[]
  now=t;waiting.length=0
  if(trips)for(const trip of trips){
   if(t<trip.start){
    if(trip.out&&t>=trip.start-90)waiting.push(trip)
    continue
   }
   if(trip.handoff&&t>=trip.end)continue
   const f=frame(trip,t)
   if(f)frames.push(f)
  }
  return frames
 }
 function focus(e){
  const r=e.trip
  if(r.shape)return pose(schedulePaths[r.shape],data.lines[r.shape].stops[e.n].d)
  const {p,d}=terminal(r.bay,r.route,r.out,r.slot)
  return pose(p,d)
 }
 return {load,active,focus,dates,frame,xy,stops,code,waiting,get now(){return now},get board(){return board},get runs(){return runs}}
}

// The campus takes its time from the wall clock, never from the timetable's
// frame increments. Only a deliberate lighting preview may override it.
export function timetableClock(dates,preset=null,read=()=>new Date()){
 const day=86400000,first=Date.parse(dates[0])/day
 let previewShift=0,manual=false,last=null,skySeconds
 const clock={speed:1,tick,set,setSpeed,switchDay}
 function tick(ms,hidden=false){
  const base=preset||read()
  const date=clock.date=previewShift?new Date(base.getTime()+previewShift):base
  // Match sun.js in browsers with older Canadian timezone data.
  const offset=date.getTime()>=Date.UTC(2026,2,8,10)?7:
   Number(new Intl.DateTimeFormat('en',{timeZone:'America/Vancouver',timeZoneName:'shortOffset'}).formatToParts(date).find(p=>p.type==='timeZoneName').value.slice(4))
  const local=date.getTime()-offset*3600000,midnight=Math.floor(local/day)
  skySeconds=(local-midnight*day)/1000
  clock.night=skySeconds<21600||skySeconds>=64800
  if(!manual){
   let i=midnight-first
   // Beyond the static GTFS coverage, replay a matching weekday with
   // adjacent service days for overnight trips. Never pin the sky date.
   if(i<0)i=7+(i%7+7)%7
   if(i>=dates.length)i=dates.length-14+(i-dates.length)%7
   clock.index=i;clock.now=skySeconds
   // Evening ride presets lock the sky but their buses should keep moving.
   if(preset)manual=true
  }else if(last!==null&&!hidden){
   set(clock.index,clock.now+Math.min(Math.max((ms-last)/1000,0),5)*clock.speed)
  }
  last=ms
 }
 function set(i,t){
  manual=true;last=null
  i+=Math.floor(t/86400)
  clock.index=Math.max(0,Math.min(dates.length-1,i))
  clock.now=i<0?0:i>=dates.length?86399:(t%86400+86400)%86400
  if(i!==clock.index)clock.speed=0
 }
 function setSpeed(v){
  clock.speed=v;last=null;manual=v!==1
  if(!manual)tick(null)
 }
 function switchDay(){
  previewShift=previewShift?0:Math.round(((clock.night?41400:81900)-skySeconds)*1000)
  if(preset&&clock.speed===1)manual=false
  tick(null)
 }
 tick(null)
 return clock
}

export function campusBoard(nav,toggle,data,engine,preset,visit){
 const dates=engine.dates,clock=timetableClock(dates,preset)
 let prev=-1,shown='',events=[]
 const wrap=document.createElement('div'),css=document.createElement('style')
 wrap.id='nextBus'
 css.textContent=`
 #marine-trial{overflow:visible;max-width:calc(100vw - 18px)}
 #nextBus{position:absolute;top:calc(100% + 7px);right:0;z-index:6;color:#eff9f8;font:13px/1.32 system-ui,sans-serif;letter-spacing:0;white-space:normal;text-align:left}
 #nextBus *{box-sizing:border-box}
 #nextBus button{color:inherit;border:0;min-height:30px;padding:6px 9px;font-size:12px;cursor:pointer;border-radius:8px}
 #nextBus .nbtag,#nextBus section{background:#0b2231f5;box-shadow:0 4px 18px #07182535;border:1px solid #c1dfec40}
 #nextBus .nbtag{display:flex;align-items:center;gap:9px;border-radius:22px;margin-left:auto;font-variant-numeric:tabular-nums;padding:5px 12px}
 #nextBus .nbtag b{color:#a6f3cb;letter-spacing:1px;font-size:11px}
 #nextBus .nbtag svg{width:16px;height:16px;fill:#a6f3cb}
 #nextBus section[hidden]{display:none}#nextBus section{width:min(348px,calc(100vw - 24px));margin-top:5px;border-radius:15px;padding:15px;overflow-y:auto;max-height:calc(100dvh - 155px);overscroll-behavior:contain}
 #nextBus header{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px}
 #nextBus h3{color:#f0f9fe;font:650 16px/1.25 system-ui;margin:0}
 #nextBus .nbrow{display:flex;gap:5px;margin:5px 0}
 #nextBus input,#nextBus select{background:#223d4d;color:#fff;border-radius:7px;border:1px solid #ffffff1a;padding:6px;min-width:0;flex:1;height:34px;font:500 12px system-ui;color-scheme:dark}
 #nextBus input[type=date]{flex:1.4}
 #nextBus select{width:100%;max-width:100%;display:block}
 #nextBus [data-speed]{flex:1;background:#213c4e}
 #nextBus button.on,#nextBus button:hover{background:#a5edd4;color:#112735}
 #nextBus .nblabel{font:bold 10px system-ui;color:#a8c3d4;letter-spacing:1.25px;margin:14px 0 7px;text-transform:uppercase}
 #nextBus .nbtrip{display:grid;width:100%;grid-template-columns:63px 1fr 49px;align-items:center;text-align:left;border-top:1px solid #ffffff16;min-height:40px;border-radius:5px;font-weight:500;gap:6px;padding:4px 2px}
 #nextBus .nbtrip span{white-space:normal;font-size:11px}
 #nextBus .nbtrip b{font-variant-numeric:tabular-nums;font-size:12px}
 #nextBus .nbtrip em{text-align:center;color:#a5edd4;font-style:normal;font-size:11px}
 #nextBus .nbtrip:hover em{color:inherit}
 #nextBus small{display:block;white-space:normal;font-size:11px;color:#bdd1db;margin:7px 0}
 #nextBus .nbfocus{background:#28645e;width:100%;margin-top:6px}
 #nextBus .nbstatus{color:#a5edd4;font-weight:600;margin:9px 0}
 @media(max-width:830px){#marine-trial{right:9px;max-width:calc(100vw - 18px)}#marine-trial>select{flex:1;min-width:0}#nextBus section{max-height:calc(100dvh - 164px)}}
 `
 document.head.append(css)
 wrap.innerHTML=`<button type="button" class="nbtag" aria-expanded="false" aria-label="Bus timetable"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M3 5Q3 1 12 1T21 5V19H19V22H16V19H8V22H5V19H3ZM5 6V12H19V6ZM6 14V17H9V14ZM15 14V17H18V14ZM8 3V4H16V3Z"/></svg><b>BUS</b><span></span><i>▾</i></button>
 <section hidden><header><h3>UBC Exchange</h3><button class="nbclose" aria-label="Close timetable">✕</button></header>
 <div class="nblabel">Vancouver · simulation clock</div>
 <div class="nbrow"><input type="date" aria-label="Service date"><input type="time" aria-label="Local time"></div>
 <div class="nbrow">${[0,1,5,15,60].map(x=>'<button data-speed="'+x+'">'+(x?x+'×':'Pause')+'</button>').join('')}</div>
 <div class="nblabel">Route &amp; direction</div>
 <div class="nbrow"><select class="nbr" aria-label="Route"></select><select class="nbdir" aria-label="Direction"><option value="1">Outbound</option><option value="0">Inbound</option></select></div>
 <select class="nbs" aria-label="Stop"></select>
 <button class="nbfocus">View stop at current time</button>
 <div class="nbstatus"></div><div class="nblabel nbl"></div><div class="nblist"></div>
 <small>Select View to jump to a scheduled bus. This is a simulation. Intermediate shuttle times marked ~ are estimates.</small>
 <small>Bay 12 · HandyDART is booked on demand.</small>
 <small>Route and arrival data used in this product or service is provided by permission of TransLink. TransLink assumes no responsibility for the accuracy or currency of the Data used in this product or service.</small></section>`
 nav.append(wrap)
 const q=s=>wrap.querySelector(s),panel=q('section'),date=q('[type=date]'),time=q('[type=time]'),route=q('.nbr'),dir=q('.nbdir'),stop=q('.nbs')
 const routeNames={'68':'Shuttle','33':'29th Ave','84':'VCC–Clark','44':'Downtown','N17':'NightBus','R4':'RapidBus','49':'Metrotown','25':'Brentwood','99':'B-Line','9':'Boundary','14':'Hastings','4':'Powell'}
 for(const r of ['68','33','84','44','N17','R4','49','25','99','9','14','4'])route.add(new Option(r+' · '+routeNames[r],r))
 const pad=x=>String(x).padStart(2,'0')
 function fmt(t,seconds=false){t=(Math.floor(t)%86400+86400)%86400;return pad(Math.floor(t/3600))+':'+pad(Math.floor(t/60)%60)+(seconds?':'+pad(t%60):'')}
 date.min=dates[0];date.max=dates.at(-1)
 function fill(){
  const r=route.value,o=+dir.value
  stop.replaceChildren()
  if(r==='68'){
   const leg=data.lines[o?'321485':'321484']
   leg.stops.forEach((s,i)=>stop.add(new Option((i+1)+' · '+s.name+'  #'+s.id,i)))
  }else{
   const bay=data.services.flat().find(v=>v[0]===r&&v[2]===o)[1]
   stop.add(new Option((bay?'Bay '+bay:'Unloading Only')+'  ·  #'+data.codes[bay],0))
  }
  stop.value='0';shown='';refresh(true)
 }
 function refresh(force){
  const {index,now,speed}=clock
  engine.load(index)
  const tick=Math.floor(now)
  if(!force&&tick===prev)return
  prev=tick
  const text=fmt(now,true)
  q('.nbtag span').textContent=text+'  '+(speed===1?'':speed?speed+'×':'Ⅱ')
  toggle.textContent=clock.night?'Day':'Night'
  if(document.activeElement!==date)date.value=dates[index]
  if(document.activeElement!==time)time.value=text.slice(0,5)
  if(panel.hidden)return
  const r=route.value,o=+dir.value,n=+stop.value,key=[r,o,n].join(':')
  const list=engine.board[key]||[]
  const estimate=r==='68'&&data.lines[o?'321485':'321484'].stops[n].estimated
  const leaving=r==='68'?n===0:o
  const dwell=leaving?0:estimate?7:17
  const i=list.findIndex(e=>e.time>=now-dwell)
  const stamp=[key,index,i].join('-')
  if(stamp!==shown||force){
   shown=stamp
   events=i<0?[]:list.slice(i,i+4)
   q('.nbl').textContent=(leaving?'Departures':'Arrivals')+(estimate?' · estimated':'')+'  /  '+list.filter(v=>v.time>=0&&v.time<86400).length+' today'
   q('.nblist').replaceChildren()
   for(const e of events){
    const b=document.createElement('button');b.className='nbtrip'
    const txt=data.names[e.trip.name].replace(/^([^ ]+) .*?\/To /,'$1 ').replace('Commercial-Broadway','Comm–Broadway')
    b.innerHTML='<b>'+(estimate?'~':'')+fmt(e.time,estimate)+'</b><span></span><em>View ›</em>'
    b.querySelector('span').textContent=(e.time>=86400?'Tomorrow · ':'')+txt
    b.onclick=()=>{clock.speed=1;set(index,e.time-(leaving?43:14));look(e)}
    q('.nblist').append(b)
   }
  }
  let dt=events.length?Math.ceil(events[0].time-now):0
  q('.nbstatus').textContent=!events.length?'No upcoming service in this window':dt<=0?'At stop':(leaving?'Departs in ':'Arrives in ')+(dt>=3600?Math.floor(dt/3600)+' h ':'')+Math.floor(dt%3600/60)+' min '+pad(dt%60)+' s'
 }
 function look(e){
  if(!e)return
  if(visit(engine.focus(e))){togglePanel(false);return}
  q('.nbstatus').textContent='No clear viewpoint. Try a nearby stop.'
 }
 q('.nbfocus').onclick=()=>{
  const key=[route.value,dir.value,stop.value].join(':')
  const t=events[0]||engine.board[key]?.[0]
  if(t)look(t)
  else{
   const row=data.services.flat().find(r=>r[0]===route.value&&r[2]===+dir.value)
   look({trip:{bay:row[1],out:row[2],route:row[0],shape:row[4],slot:0},n:+stop.value})
  }
 }
 function togglePanel(open){panel.hidden=!open;q('.nbtag i').textContent=open?'▴':'▾';q('.nbtag').setAttribute('aria-expanded',String(open));refresh(true)}
 q('.nbtag').onclick=()=>togglePanel(panel.hidden);q('.nbclose').onclick=()=>togglePanel(false)
 function highlight(){for(const b of wrap.querySelectorAll('[data-speed]'))b.classList.toggle('on',Number(b.dataset.speed)===clock.speed)}
 let hold=false
 function setSpeed(v){hold=false;clock.setSpeed(v);highlight();refresh(true)}
 for(const b of wrap.querySelectorAll('[data-speed]'))b.onclick=()=>setSpeed(Number(b.dataset.speed))
 function set(i,t){
  hold=false;clock.set(i,t);highlight();refresh(true)
 }
 date.onchange=()=>{if(dates.includes(date.value))set(dates.indexOf(date.value),clock.now);else date.value=dates[clock.index]}
 time.onchange=()=>{if(time.value)set(clock.index,time.valueAsNumber/1000)}
 route.onchange=dir.onchange=fill;stop.onchange=()=>refresh(true)
 for(const name of ['keydown','keyup','pointerdown','wheel'])wrap.addEventListener(name,e=>e.stopPropagation())
 highlight();fill()
 return {holdView(on){hold=on},tick(ms){
  const {speed,night,index}=clock
  clock.tick(ms,document.hidden||hold)
  if(speed!==clock.speed)highlight()
  refresh(index!==clock.index||night!==clock.night)
  return engine.active(clock.now)
 },switchDay(){clock.switchDay();refresh(true);return true},set,setSpeed,get now(){return clock.now},get date(){return clock.date}}
}

// Local +Z points toward the windscreen. Share shell geometry across all trips.
export function transitMeshes(T,scene,ground,engine,data,sign,night,support){
 const riders=transitRiders(scene,ground,engine,night,support)
 const models={},pools=[],screens={},ink=0x16242e,silver=0xb4c2c8,white=0xe8f0ee,gold=0xf2b83d
 const cube=new T.BoxGeometry(),matrix=new T.Matrix4()
 // A shared finish attribute keeps the cabin, cast alloy, paint and lamps
 // in one opaque draw. Only the actual tinted panes need a second pass.
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.12})
 solid.onBeforeCompile=s=>{
  s.uniforms.busNight=night
  s.vertexShader='attribute float finish; varying float busFinish;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n busFinish=finish;')
  s.fragmentShader='uniform float busNight; varying float busFinish;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   if(busFinish>3.5){
    totalEmissiveRadiance+=diffuseColor.rgb*(.12+2.55*busNight);
   }else if(busFinish>2.5){
    // Warm reflected light from the strips over the aisle.
    totalEmissiveRadiance+=diffuseColor.rgb*busNight*vec3(.89,.68,.48);
    roughnessFactor=.78;
   }else if(busFinish>1.5){
    float horizon=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix).y;
    roughnessFactor=.32; metalnessFactor=.53;
    totalEmissiveRadiance+=diffuseColor.rgb*(.09+.22*exp(-abs(horizon-.21)*8.))*(1.-.7*busNight);
   }else if(busFinish>.5){roughnessFactor=.83;metalnessFactor=.02;}
  `)
 }
 // Three stores one current program per material. A ready bus shell does
 // not mean its instanced door variant is linked. Let both stream separately.
 const doorFinish=solid.clone()
 doorFinish.onBeforeCompile=solid.onBeforeCompile
 const glass=new T.MeshStandardMaterial({color:0x315661,roughness:.14,transparent:true,depthWrite:false,opacity:.38})
 glass.onBeforeCompile=s=>{
  s.uniforms.busNight=night
  s.fragmentShader='uniform float busNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 look=normalize(vViewPosition);
   float edge=pow(1.-clamp(dot(normal,look),0.,1.),3.);
   float h=inverseTransformDirection(reflect(-look,normal),viewMatrix).y;
   vec3 sky=mix(vec3(.045,.067,.085),vec3(.21,.43,.69),smoothstep(-.08,.42,h));
   outgoingLight+=sky*(.69+edge)*(1.-.9*busNight);
   outgoingLight+=vec3(.47,.63,.73)*exp(-abs(h-.095)*15.)*mix(.41,.13,busNight);
   diffuseColor.a+=.49*edge-.11*busNight;
   #include <opaque_fragment>
  `)
 }
 function contact(L,w){
  // One inexpensive footprint and two soft beams instead of dynamic
  // spotlights per trip. Only nearby buses draw the road overlay.
  const m=new T.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
  m.onBeforeCompile=s=>{
   s.uniforms.busNight=night
   s.uniforms.busExtent={value:new T.Vector2(w,L)}
   s.vertexShader='varying vec2 busRoad;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n busRoad=position.xz;')
   s.fragmentShader='varying vec2 busRoad;uniform float busNight;uniform vec2 busExtent;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 q=abs(busRoad)-busExtent;
    float shade=.66*(1.-smoothstep(-.47,.63,max(q.x,q.y)));
    float ahead=busRoad.y-busExtent.y;
    float beam=smoothstep(.08,1.65,ahead)*(1.-smoothstep(2.,10.,ahead));
    beam*=1.-smoothstep(.06,.69+max(ahead,0.)*.32,abs(q.x+.28));
    float back=1.-smoothstep(.15,1.75,length(vec2(q.x+.2,busRoad.y+busExtent.y+.34)));
    outgoingLight=mix(vec3(.006,.009,.012),vec3(.84,.035,.008),busNight*back);
    outgoingLight=mix(outgoingLight,vec3(.97,.80,.51),busNight*beam);
    diffuseColor.a=max(shade,busNight*max(.42*beam,.31*back));
    #include <opaque_fragment>
   `)
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(8,2*L+12).rotateX(-Math.PI/2).translate(0,.073,4),m)
  mesh.userData.noAutoCast=true
  return mesh
 }
 function make(type){
  const articulated=type==='bline',shuttle=type==='shuttle',trolley=type==='wire',rapid=type==='rapid'
  const w=shuttle?1.1:1.245,L=shuttle?4.2:5.95,blue=rapid?0x168564:articulated?0x174eb2:0x1059ae
  const xyz=[],colors=[],normal=[],index=[],finish=[]
  function part(geo,x,y,z,col,rx=0,ry=0,rz=0,skin=col===ink?1:col===silver?2:0,sx=1,sy=1,sz=1){
   if(rx)geo.rotateX(rx);if(ry)geo.rotateY(ry);if(rz)geo.rotateZ(rz)
   const off=xyz.length/3,c=new T.Color(col)
   const a=geo.attributes.position.array,n=geo.attributes.normal.array
   for(let j=0;j<a.length;j+=3){xyz.push(a[j]*sx+x,a[j+1]*sy+y,a[j+2]*sz+z);normal.push(n[j],n[j+1],n[j+2]);colors.push(c.r,c.g,c.b);finish.push(skin)}
   if(geo.index)for(const id of geo.index.array)index.push(id+off)
   else for(let id=0;id<a.length/3;id++)index.push(id+off)
   if(geo!==cube)geo.dispose()
  }
  function batch(){
   const geo=new T.BufferGeometry()
   for(const [n,a] of [['position',xyz],['normal',normal],['color',colors],['finish',finish]])geo.setAttribute(n,new T.Float32BufferAttribute(a,n==='finish'?1:3))
   geo.setIndex(index)
   xyz.length=colors.length=normal.length=finish.length=index.length=0
   return geo
  }
  // Axis-aligned boxes can share the same unit normals and index data.
  function box(x,y,z,a,b,d,c,skin){part(cube,x,y,z,c,0,0,0,skin,a,b,d)}
  const led=(x,y,z,a,b,d,c)=>box(x,y,z,a,b,d,c,4)
  const bays=shuttle?7:10,delta=(2*L-.18)/bays,at=j=>L-.09-(j+.5)*delta
  function alloyWheel(side,z){
   part(new T.TorusGeometry(.537,.033,5,22,Math.PI),side*(w+.081),.513,z,ink,0,Math.PI/2)
   for(const [r,c,x,d] of [[.509,0x151921,-.038,.31],[.322,silver,.129,.032],[.253,0x38424a,.146,.018],[.137,silver,.17,.046]])
    part(new T.CylinderGeometry(r,r,d,28),side*(w+x),.513,z,c,0,0,Math.PI/2,c===silver?2:1)
   for(let k=0;k<10;k++){
    const a=k*Math.PI/5
    part(new T.CylinderGeometry(.025,.025,.023,6),side*(w+.164),.513+.193*Math.cos(a),z+.193*Math.sin(a),silver,0,0,Math.PI/2)
   }
   part(new T.TorusGeometry(.296,.014,5,24),side*(w+.158),.513,z,silver,0,Math.PI/2)
  }
  // A sweep below the window line, split at each door opening.
  function swoosh(side,z,width,rear=false){
   const curve=t=>articulated?(rear?.8+.15*Math.sin((t+5)*.61):.51+.53*((L-t)/(2*L))):.47+.56/(1+Math.exp((t-2)*1.26))
   for(let i=0;i<3;i++){
    const l=z+width*(i/3-.5),r=l+width/3,y=curve(l),h=curve(r)
    for(const [a,b,c,d,col] of [[y,h,y+.084,h+.084,gold],[y+.084,h+.084,1.187,1.187,blue]]){
     const x=side*(w+.043),v=new T.BufferGeometry()
     v.setAttribute('position',new T.Float32BufferAttribute([x,a,l,x,b,r,x,c,l,x,d,r],3))
     v.setIndex(side<0?[0,1,2,2,1,3]:[0,2,1,2,3,1]);v.computeVertexNormals()
     part(v,0,0,0,col)
    }
   }
  }
  function ac(z,length){
   box(0,3.137,z,1.96,.16,length,0xaab5bc)
   part(new RoundedBoxGeometry(1.84,.215,length-.22,2,.09),0,3.247,z,white)
   for(const side of [-1,1])for(let j=0;j<7;j++)box(side*.918,3.252,z+(j-3)*.122,.033,.092,.067,0x50626b)
   for(const s of [-1,1])part(new T.CylinderGeometry(.356,.377,.039,20),s*.45,3.35,z,ink)
  }
  const entries=shuttle?[0]:[0,5]
  box(0,.454,0,w*2-.08,.25,2*L,ink)
  box(0,.584,0,w*2-.08,.022,2*L,0x6d726f,3)
  box(0,2.705,0,2*w,.38,2*L,ink)
  box(0,2.506,0,2*w-.09,.034,2*L-.16,0xb4b7ac,3)
  part(new RoundedBoxGeometry(2*w,.237,2*L,2,.104),0,2.987,0,articulated?blue:white)
  box(0,3.086,0,w*2-.126,.065,L*2-.158,articulated?blue:white)
  ac(articulated?2.62:-.46,shuttle?2.7:4.12)
  box(0,.485,L+.175,.39,.165,.018,white)
  for(let j=-3;j<=3;j++)box(.043*j,.485,L+.19,.021,.072,.013,blue)
  for(const x of [-1.04,-.21,0,.21,1.04])led(x,2.98,L-.004,.112,.052,.064,0xff9518)
  for(const side of [-1,1]){
   box(side*(w-.063),2.706,L+.025,.131,.437,.123,articulated?blue:silver)
   box(side*.739,.452,L+.177,.31,.057,.039,silver)
   led(side*.895,1.052,L+.088,.184,.059,.045,0xff9221)
   part(new RoundedBoxGeometry(.482,.211,.088,2,.04),side*(w-.25),.795,L+.067,ink)
  }
  box(0,.57,L+.049,2*w,.48,.105,blue);box(0,.36,L+.106,2*w,.15,.12,ink)
  box(0,.95,L+.04,2*w,.095,.061,gold)
  box(0,.934,L,2*w,.465,.066,silver)
  box(0,1.17,L+.045,2*w,.061,.075,ink)
  box(0,1.84,L+.09,.046,1.37,.043,ink)
  // Dashboard, operator seat and card reader inside the windscreen.
  box(.53,1.184,L-.24,.96,.182,.39,0x26313a,3)
  box(.61,1.371,L-1.11,.55,.72,.135,0x285671,3)
  box(.61,1.029,L-.91,.55,.097,.46,0x38657b,3)
  part(new T.TorusGeometry(.182,.024,6,16),.61,1.37,L-.5,ink,-.84)
  box(-.42,1.53,L-1.17,.041,1.88,.041,gold,3)
  box(-.42,1.54,L-1.17,.206,.293,.192,ink)
  led(-.515,1.58,L-1.17,.029,.108,.109,0x4adcb8)
  // Folded bicycle rack with two angled retaining arms.
  for(const y of [.538,.771,.974])box(0,y,L+.244,1.117,.041,.046,silver)
  for(const side of [-1,1]){
   box(side*.37,.507,L+.18,.106,.132,.218,ink)
   part(new T.BoxGeometry(.05,.63,.044),side*.422,.764,L+.279,ink,0,0,-side*.291)
   box(side*.518,1.053,L+.282,.136,.064,.062,gold)
  }
  if(!articulated){
  box(0,.871,-L,2*w,1.13,.055,silver)
  box(0,.404,-L-.05,2*w,.19,.116,ink)
  for(let j=0;j<6;j++)box(0,.77+.091*j,-L-.05,w*1.39,.055,.055,ink)
  }
  for(let side of [-1,1]){
   led(side*.52,2.472,0,.117,.031,2*L-.65,0xffefcf)
   box(side*.65,2.28,0,.035,.035,2*L-.58,gold,3)
   box(side*(w-.044),1.43,L,.117,2.2,.177,ink)
   box(side*(w-.08),1.95,-L,.205,1.13,.122,ink)
   part(new T.BoxGeometry(.022,.69,.025),side*.4,1.48,L+.101,ink,0,0,side*.85)
   part(new T.BoxGeometry(.032,.74,.024),side*.152,1.78,L+.115,ink,0,0,side*.06)
   box(side*(w+.02),2.81,0,.057,.092,2*L,blue)
   box(side*(w+.01),2.706,0,.038,.122,2*L,articulated?blue:0x374656)
   for(let j=0;j<bays;j++){
    const z=at(j),door=side===-1&&entries.includes(j)
    if(door){
     box(-w-.044,.332,z,.204,.064,delta-.12,silver,2)
     box(-w,.58,z,.166,.06,delta,gold,3)
     led(-w-.05,2.505,z,.052,.044,delta-.07,0xfff3d4)
    }
    else {
     box(side*(w-.023),.786,z,.094,.96,delta-.005,articulated?white:silver)
     box(side*(w+.018),.756,z-delta/2,.027,.658,.017,0x46535c)
     if(j%2)box(side*(w+.03),.934,z-.402,.026,.052,.129,ink)
     swoosh(side,z,delta)
     box(side*(w+.018),1.245,z,.041,.113,delta,ink)
     box(side*(w+.025),.414,z,.034,.068,delta,ink)
     box(side*w,1.91,z-delta/2,.073,1.26,.088,ink)
     box(side*(w+.04),2.23,z,.046,.046,delta-.032,ink)
     if(j>0&&j<bays-1){
      box(side*(w-.407),.852,z,.58,.52,.30,0x303d44,3)
      box(side*(w-.407),1.095,z,.60,.104,.459,0x38657b,3)
      box(side*(w-.407),1.37,z-.21,.59,.605,.105,0x285671,3)
      box(side*(w-.407),1.679,z-.21,.51,.038,.047,silver,3)
      // Mount grab poles on the aisle edge of the backrest, clear of knees.
      if(j%2===0)box(side*(w-.716),1.43,z-.218,.041,1.72,.04,gold,3)
     }
    }
   }
   box(side*(w+.02),1.883,-L+.04,.10,1.25,.127,ink)
   if(!articulated)for(let j=0;j<6;j++)box(side*(w+.037),.63+j*.076,-L+.62,.044,.039,.779,ink)
   for(const z of [-L+.17,L-.17])led(side*(w+.057),2.812,z,.029,.048,.103,0xffa930)
   for(const z of [-L+1.96,L-2.26])alloyWheel(side,z)
   box(side*(w-.25),.78,L+.096,.434,.158,.063,ink)
   for(const dx of [-.123,0,.123])led(side*(w-.25+dx),.78,L+.131,.095,.086,.041,dx>0?0xff9b21:0xfff7d2)
   if(!articulated)box(side*(w-.156),.92,-L-.06,.155,.482,.068,ink)
   if(!articulated)for(const dy of [-.14,0,.14])led(side*(w-.156),.92+dy,-L-.094,.115,.103,.028,dy>0?0xffa52e:0xec2115)
   box(side*(w+.115),2.446,L+.022,.359,.047,.069,ink)
   part(new RoundedBoxGeometry(.21,.437,.146,2,.061),side*(w+.27),2.238,L+.022,ink)
   box(side*(w+.27),2.238,L-.045,.139,.367,.025,silver)
   if(trolley){
    box(side*.343,3.34,-.65,.19,.313,.31,ink)
    part(new T.BoxGeometry(.05,.063,6.05),side*.343,4.825,-3.36,0x986b22,.464)
   }
  }
  if(!articulated)led(0,2.933,-L,.65,.048,.068,0xea1d0e)
  const root=new T.Group(),shell=new T.Mesh(batch(),solid)
  shell.castShadow=shell.receiveShadow=true;root.add(shell)
  box(0,1.84,L+.045,2*w-.17,1.35,.056,white)
  if(!articulated)box(0,1.95,-L-.01,w*1.66,1.06,.068,white)
  for(const side of [-1,1])for(let j=0;j<bays;j++){
   if(side===-1&&entries.includes(j))continue
   box(side*(w+.007),1.91,at(j),.029,1.24,delta-.078,white)
  }
  root.add(new T.Mesh(batch(),glass),contact(L,w))
  // Open glazing within each folding frame keeps the aisle visible.
  for(const side of [-1,1])box(0,0,side*.239,.066,2.15,.066,ink)
  box(0,1.025,0,.065,.1,.448,ink)
  box(0,.219,0,.065,.041,.448,ink)
  box(0,-.752,0,.065,.643,.448,ink)
  for(const a of [-1,1])box(0,.776,a*.235,.069,.424,.085,ink)
  box(-.04,-.515,0,.017,.062,.525,gold)
  box(-.036,-.772,0,.015,.347,.481,blue)
  box(.028,.112,0,.028,1.49,.038,gold,3)
  box(-.041,-1.013,0,.022,.047,.496,silver)
  const doors=new T.InstancedMesh(batch(),doorFinish,entries.length*2)
  root.add(doors)
  for(const child of root.children)child.matrixAutoUpdate=false
  if(articulated){
   // 11.9 m + 0.86 m of bellows + 5.36 m rear saloon. Pivot midway through the folds.
   const trailer=new T.Group(),tail=5.79,start=.43,m=-(tail+start)/2
   trailer.name='B-Line trailer';trailer.position.z=-L-.43
   root.add(trailer)
   const bellows=new T.Group()
   bellows.name='Bellows';bellows.position.z=trailer.position.z;root.add(bellows)
   box(0,1.67,0,2.31,2.62,1.51,0x272934)
   for(let j=-6;j<=6;j++)box(0,1.68,j*.078,2.51,2.745,.038,j%2?0x96999b:0x777a80)
   bellows.add(new T.Mesh(batch(),solid))
   box(0,.461,m,2*w-.09,.263,tail-start,ink)
   box(0,.582,m,2*w-.18,.033,tail-start,0x77838b)
   for(const s of [-1,1])box(s*(w-.025),1.72,-5.739,.104,2.26,.16,ink)
   part(new RoundedBoxGeometry(2*w,.601,tail-start,2,.081),0,2.805,m,white)
   box(0,2.58,m,2*w+.02,.176,tail-start,ink)
   ac(m,2.93)
   const rearEntry=-start-1.5*delta
   for(const side of [-1,1]){
    for(let j=0;j<5;j++){
     const width=j<4?delta:tail-start-4*delta,z=-start-j*delta-width/2
     if(side===-1&&j===1){
      box(-w,.347,z,.15,.069,delta-.09,silver)
      led(-w,2.494,z,.064,.038,delta-.06,0xffeccc)
      continue
     }
     box(side*w,.775,z,.077,.951,width,white)
     swoosh(side,z,width,true)
     box(side*w,1.241,z,.106,.11,width,ink)
     box(side*w,1.91,z+width/2,.107,1.31,.079,ink)
     box(side*w,2.231,z,.074,.051,width,ink)
     box(side*.831,.986,z,.572,.196,.497,0x294c72,3)
     box(side*.831,1.359,z-.232,.572,.595,.095,0x285671,3)
     if(j%2===0)box(side*.52,1.55,z-.22,.042,1.84,.042,gold,3)
    }
    led(side*.53,2.48,m,.115,.038,4.97,0xffefcf)
    box(side*.59,2.28,m,.034,.036,4.84,gold,3)
    alloyWheel(side,-4.16)
    for(let i=0;i<7;i++)box(side*(w+.044),.53+i*.072,-5.22,.033,.037,.8,ink)
    for(const dy of [-.14,0,.14])led(side*(w-.143),.89+dy,-tail-.084,.17,.117,.041,dy>0?0xffa52e:0xe42311)
    for(const z of [-.66,-5.65])led(side*(w+.035),2.918,z,.033,.054,.113,0xffa930)
   }
   box(0,1.56,-tail,2*w,2.55,.118,white)
   box(0,.364,-tail-.058,2*w,.18,.161,ink)
   for(let i=0;i<6;i++)box(0,.726+i*.087,-tail-.068,1.656,.049,.023,ink)
   box(0,1.908,-tail-.045,2.12,1.12,.066,ink)
   led(0,2.952,-tail-.022,.625,.062,.049,0xef241a)
   const shell=new T.Mesh(batch(),solid)
   shell.castShadow=shell.receiveShadow=true
   trailer.add(shell)
   for(const side of [-1,1])for(let j=0;j<5;j++){
    if(side<0&&j===1)continue
    const width=j<4?delta:tail-start-4*delta
    box(side*(w+.007),1.91,-start-j*delta-width/2,.029,1.24,width-.052,white)
   }
   box(0,1.908,-tail-.09,1.977,1.013,.049,white)
   const pair=new T.InstancedMesh(doors.geometry,doorFinish,2)
   pair.name='Rear entry';pair.position.z=rearEntry
   trailer.add(new T.Mesh(batch(),glass),pair)
  }
  const model={root,L,w,doorZ:entries.map(at),available:[],count:0}
  model.cabin=passengerCabin(model,solid,at)
  pools.push(model)
  return model
 }
 function label(id){
  let name=data.names[id].replace(/^([^ ]+) .*?\/To /,'$1  ').replace(/ Station/,' Stn').replace('Commercial-Broadway','Comm–Broadway')
  return name.toUpperCase()
 }
 function getVehicle(f){
  const r=f.trip.route,type=r==='99'?'bline':r==='68'?'shuttle':['4','14','9'].includes(r)?'wire':r==='R4'?'rapid':'city'
  // Trips can enter or leave anywhere in the sorted timetable. Keep a
  // high-water pool per body style so reordering never replaces a shell.
  const model=models[type]??=make(type)
  const {root,L,w,available}=model,j=model.count++
  let v=available[j]
  if(!v){
   const mesh=root.clone(),doors=mesh.children.find(m=>m.isInstancedMesh)
   const cabin=model.cabin.clone()
   mesh.add(cabin)
   const trailer=mesh.getObjectByName('B-Line trailer'),fold=mesh.getObjectByName('Bellows'),pair=mesh.getObjectByName('Rear entry')
   available[j]=v={model,mesh,doors,cabin,trailer,fold,pair,contact:mesh.children.find(m=>m.userData.noAutoCast),labels:[]}
  }
  if(!v.mesh.parent)scene.add(v.mesh)
  if(v.id!==f.trip.name){
   v.id=f.trip.name
   const text=r==='99'?(f.trip.out?'99  B-LINE  COMMERCIAL':'99  UBC B-LINE'):label(v.id)
   function panel(slot,x,y,z,rotation,width,caption){
    const k=width+'#'+caption
    const screen=screens[k]??=sign(caption,{worldWidth:width,worldHeight:.315,width:768,height:96,font:'bold 53px monospace',fg:'#ffbc54',bg:'#14181b'})
    if(v.labels[slot]){v.labels[slot].material=screen.material;return}
    const m=v.labels[slot]=screen.clone()
    m.position.set(x,y,z);m.rotation.y=rotation;m.updateMatrix();m.matrixAutoUpdate=false;(slot===2&&v.trailer?v.trailer:v.mesh).add(m)
   }
   panel(0,0,2.716,L+.07,0,w*1.8,text)
   panel(1,-w-.07,2.665,L-2.79,-Math.PI/2,2.86,text)
   panel(2,0,2.714,v.trailer?-5.89:-L-.07,Math.PI,.8,r)
   v.mesh.name=text
  }
  return v
 }
 const signs=[],post=new T.CylinderGeometry(.051,.067,3.67,12)
 const steel=new T.MeshStandardMaterial({color:0x617587,metalness:.43,roughness:.37})
 const posts=new T.InstancedMesh(post,steel,Object.keys(engine.stops).length)
 posts.castShadow=posts.receiveShadow=true
 for(const [b0,pt]of Object.entries(engine.stops)){
  let b=+b0
  if(b>=9)continue
  let [x,z]=pt,lines=['Drop-off','33  ·  68','84','44  ·  N17','R4','49','25','99']
  if(!b)x-=5.8;else z+=b<=3?-5.24:5.93
  const [u,v]=engine.xy([x,z]),h=ground(u,v)
  posts.setMatrixAt(signs.length,matrix.makeTranslation(u,h+1.83,v))
  // Rotate both signs as one, keeping their faces clear of the steel post.
  const header=new T.Group()
  header.position.set(u,h,v);signs.push(header);scene.add(header)
  for(let [caption,Y,bg,fg]of [[b?'BAY  '+b:'UBC',1,'#173a60','#fff'],[lines[b],0,'#eff6ef','#0d3955']]){
   const m=sign(caption,{worldWidth:1.29,worldHeight:.395,font:'bold 54px Arial',fg,bg})
   m.position.set(0,Y?3.49:3.09,.086);m.updateMatrix();m.matrixAutoUpdate=false;header.add(m)
  }
 }
 posts.count=signs.length
 if(posts.count)scene.add(posts)
 return (frames,eye)=>{
  for(const pool of pools)pool.count=0
  riders.begin(eye)
  for(const m of signs)m.rotation.y=Math.atan2(eye.x-m.position.x,eye.z-m.position.z)
  for(const f of frames){
   let [x,z]=f.p
   const distanceSq=(eye.x-x)**2+(eye.z-z)**2
   if(distanceSq>620**2)continue
   const v=getVehicle(f),[sx,sz]=f.forward
   if(v.mesh.position.x!==x||v.mesh.position.z!==z||v.yaw!==f.yaw){
    const ya=ground(x-3*sx,z-3*sz),yb=ground(x+3*sx,z+3*sz)
    v.mesh.position.set(x,(ya+yb)/2+.085,z)
    v.mesh.rotation.set(-Math.atan2(yb-ya,6),f.yaw,0,'YXZ')
    if(v.trailer){
     const a=f.bend||0
     v.trailer.rotation.y=a
     v.fold.rotation.y=a*.5
     const X=x-6.38*sx,Z=z-6.38*sz
     const behind=ground(X-4.16*Math.sin(f.yaw+a),Z-4.16*Math.cos(f.yaw+a))
     v.trailer.rotation.x=Math.atan2(behind-((ya+yb)/2-6.38*(yb-ya)/6),4.16)
    }
    v.yaw=f.yaw
   }
   v.mesh.visible=f.opacity>.03
   v.contact.visible=distanceSq<110**2
   v.cabin.visible=distanceSq<78**2
   if(distanceSq<90**2&&f.trip.times)riders.service(f,v)
   // Hinge at each jamb. Straight sliding leaves overshoot the nose of the bus.
   const opening=f.dwell?(f.dwell-f.remain)/.6:1
   const open=f.stop?Math.max(0,Math.min(1,opening,f.remain*1.25))*1.48:0
   if(v.open!==open){
    v.open=open
    const dx=-v.model.w-.067+.27*Math.sin(open),dz=.28+.27*(1-Math.cos(open))
    let i=0
    for(const entry of v.model.doorZ)for(const s of [-1,1]){
     matrix.makeRotationY(-s*open).setPosition(dx,1.41,entry+s*dz)
     v.doors.setMatrixAt(i++,matrix)
    }
    if(v.pair){
     for(const s of [-1,1])v.pair.setMatrixAt(s<0?0:1,matrix.makeRotationY(-s*open).setPosition(dx,1.41,s*dz))
     v.pair.instanceMatrix.needsUpdate=true
     v.pair.computeBoundingSphere()
    }
    v.doors.instanceMatrix.needsUpdate=true
    v.doors.computeBoundingSphere()
   }
  }
  riders.end()
  // Invisible meshes would still have all their world matrices recomputed.
  for(const {available,count} of pools)for(let i=count;i<available.length;i++){
   const {mesh}=available[i]
   if(mesh.parent)scene.remove(mesh)
  }
 }
}
