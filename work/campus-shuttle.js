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
  let before=[],after=[],center=stops[bay],off=slot*15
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
  return {p:p.at(d),yaw,forward:[Math.sin(yaw),Math.cos(yaw)],right:[-Math.cos(yaw),Math.sin(yaw)]}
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
  let f,stop=null,next=null,remain=0,opacity=1
  if(shape){
   const line=data.lines[shape],pts=line.stops,p=schedulePaths[shape],q=links[shape]
   if(time<a){
    next=pts[0]
    if(out&&time<a-32){f=posAt(q,0,q.length,(time-a+45)/13);opacity=limit((time-a+45)/3,0,1)}
    else {f=pose(p,0);stop=pts[0];remain=a-time;next=pts[1]}
   }else if(time>=b){
    if(!out&&time>b+17){f=posAt(q,0,q.length,(time-b-17)/12);opacity=limit((b+29-time)/3,0,1)}
    else{f=pose(p,p.length);stop=pts.at(-1);remain=Math.max(0,b+(out?9:17)-time)}
   }else{
    let j=0
    while(j+1<times.length&&time>=times[j+1])j++
    const until=times[j]+(j?Math.min(7,.18*(times[j+1]-times[j])):0)
    next=pts[j+1]
    if(time<until){f=pose(p,pts[j].d);stop=pts[j];remain=until-time}
    else f=posAt(p,pts[j].d,pts[j+1].d,(time-until)/(times[j+1]-until))
   }
  }else{
   const {p,d}=terminal(bay,route,out,slot),arrive=a-(out?31:0),leave=a+(out?0:17+slot*3)
   if(time<arrive)f=posAt(p,0,d,(time-trip.start)/(arrive-trip.start))
   else if(time>leave)f=posAt(p,d,p.length,(time-leave)/(trip.end-leave))
   else{f=pose(p,d);stop={id:data.codes[bay],name:bay?'UBC Exchange · Bay '+bay:'Unloading Only'};remain=leave-time}
   opacity=limit(Math.min(time-trip.start,trip.end-time)/3,0,1)
  }
  f.door=f.p.map((x,k)=>x+f.forward[k]*4+f.right[k]*1.9)
  return {...f,trip,stop,next,remain,opacity,vehicle:{id,label:route},leg:{name:data.names[trip.name]}}
 }
 function key(r,out,n){return r+':'+out+':'+n}
 let day=-1,runs=[],board={},buckets=new Map()
 function load(index){
  if(index===day)return
  day=index;runs=[];board={};buckets=new Map()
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
   if(t.start<=86400)for(let j=Math.floor(t.start/60);j<=Math.floor(t.end/60);j++){
    if(!buckets.has(j))buckets.set(j,[])
    buckets.get(j).push(t)
   }
  }
  for(const a of Object.values(board))a.sort((x,y)=>x.time-y.time)
 }
 function active(t){
  return (buckets.get(Math.floor(t/60))||[]).filter(r=>!r.handoff||t<r.end).map(r=>frame(r,t)).filter(Boolean)
 }
 function focus(e){
  const r=e.trip
  if(r.shape)return pose(schedulePaths[r.shape],data.lines[r.shape].stops[e.n].d)
  const {p,d}=terminal(r.bay,r.route,r.out,r.slot)
  return pose(p,d)
 }
 return {load,active,focus,dates,frame,xy,stops,code,get board(){return board},get runs(){return runs}}
}

export function campusBoard(nav,toggle,data,engine,clock,visit){
 const dates=engine.dates
 let index=dates.indexOf('2026-12-24'),now=11.5*3600,speed=1,last=null,prev=-1,shown='',events=[]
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
  const tick=Math.floor(now)
  if(!force&&tick===prev)return
  prev=tick
  const text=fmt(now,true)
  q('.nbtag span').textContent=text+'  '+(speed===1?'':speed?speed+'×':'Ⅱ')
  toggle.textContent=(now>=19*3600||now<6*3600)?'Day':'Night'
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
    b.onclick=()=>{setSpeed(1);set(index,e.time-(leaving?43:14));look(e)}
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
 function setSpeed(v){speed=v;last=null;for(const b of wrap.querySelectorAll('[data-speed]'))b.classList.toggle('on',Number(b.dataset.speed)===v);refresh(true)}
 for(const b of wrap.querySelectorAll('[data-speed]'))b.onclick=()=>setSpeed(Number(b.dataset.speed))
 function sync(){
  const dateCode=dates[index]
  // British Columbia observes UTC−07 throughout the embedded calendar.
  const offset=7
  clock.setTime(Date.parse(dateCode+'T00:00:00Z')+(offset*3600+now)*1000)
 }
 function set(i,t){
  i+=Math.floor(t/86400);now=(t%86400+86400)%86400
  if(i<0||i>=dates.length){i=i<0?0:dates.length-1;now=i?86399:0;speed=0}
  index=i;engine.load(i);sync();last=null;refresh(true)
 }
 date.onchange=()=>{if(dates.includes(date.value))set(dates.indexOf(date.value),now);else date.value=dates[index]}
 time.onchange=()=>{if(time.value)set(index,time.valueAsNumber/1000)}
 route.onchange=dir.onchange=fill;stop.onchange=()=>refresh(true)
 for(const name of ['keydown','keyup','pointerdown','wheel'])wrap.addEventListener(name,e=>e.stopPropagation())
 set(index,now);setSpeed(1);fill()
 return {tick(ms){
  if(last!==null&&!document.hidden)now+=Math.min(Math.max((ms-last)/1000,0),5)*speed
  last=ms
  if(now>=86400)set(index,now)
  sync();refresh(false)
  return engine.active(now)
 },switchDay(){set(index,now>=68400||now<21600?41400:81900);return true},set,setSpeed,get now(){return now}}
}

// Local +Z points toward the windscreen. Share shell geometry across all trips.
export function transitMeshes(T,scene,ground,engine,data,sign){
 const models={},available=[],screens={},ink=0x16242e,glass=0x29404e,silver=0xc0cdcf,white=0xe8f0ee,gold=0xf2b83d
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.68})
 function make(type){
  const shuttle=type==='shuttle',trolley=type==='wire',rapid=type==='rapid'
  const w=shuttle?1.1:1.245,L=shuttle?4.2:5.95,blue=rapid?0x168564:0x12518e
  const xyz=[],colors=[],normal=[],index=[]
  function part(geo,x,y,z,col,rx=0,ry=0,rz=0){
   if(rx)geo.rotateX(rx);if(ry)geo.rotateY(ry);if(rz)geo.rotateZ(rz)
   const off=xyz.length/3,c=new T.Color(col)
   const a=geo.attributes.position.array,n=geo.attributes.normal.array
   for(let j=0;j<a.length;j+=3){xyz.push(a[j]+x,a[j+1]+y,a[j+2]+z);normal.push(n[j],n[j+1],n[j+2]);colors.push(c.r,c.g,c.b)}
   for(const id of geo.index.array)index.push(id+off)
   geo.dispose()
  }
  function box(x,y,z,a,b,d,c,rx=0){part(new T.BoxGeometry(a,b,d),x,y,z,c,rx)}
  box(0,1.61,0,w*2,2.57,2*L,ink);box(0,.71,0,2*w+.045,.81,2*L+.04,silver)
  box(0,2.99,0,w*2-.015,.24,L*2-.07,white);box(0,3.17,-1,w*1.57,.18,L*.84,0xa6b5bc)
  box(0,.57,L+.049,2*w,.48,.105,blue);box(0,.36,L+.106,2*w,.15,.12,ink)
  box(0,.95,L+.04,2*w,.095,.061,gold)
  box(0,1.84,L+.045,2*w-.17,1.35,.064,glass)
  box(0,1.84,L+.09,.046,1.37,.043,ink)
  box(0,1.95,-L-.01,w*1.66,1.06,.08,glass)
  for(let j=0;j<6;j++)box(0,.77+.091*j,-L-.05,w*1.39,.055,.055,ink)
  for(let side of [-1,1]){
   box(side*(w+.027),1.13,0,.047,.074,2*L,gold)
   box(side*(w+.025),.683,L-1.6,.043,.78,3.18,blue)
   box(side*(w+.02),2.81,0,.057,.092,2*L,blue)
   const bays=shuttle?7:10
   for(let j=0;j<bays;j++){
    const delta=(2*L-.18)/bays,z=L-.09-(j+.5)*delta
    const door=side===-1&&(j===0||(!shuttle&&j===5))
    if(door)box(-w-.04,1.395,z,.045,2.28,delta,ink)
    else {
     box(side*(w+.018),1.91,z,.033,1.24,delta-.082,glass)
     box(side*(w+.04),2.23,z,.046,.046,delta-.032,ink)
     box(side*(w+.04),2.485,z,.022,.023,delta-.083,0x819caf)
    }
   }
   for(let z of [-L+1.96,L-2.26]){
    for(let [r,c,x] of [[.509,0x18212a,-.055],[.319,silver,.101],[.253,0x50616a,.113],[.135,0xa8b7bd,.129]])
     part(new T.CylinderGeometry(r,r,.31,22),side*(w+x),.513,z,c,0,0,Math.PI/2)
   }
   box(side*(w-.25),.78,L+.131,.304,.118,.041,0xfff7d2)
   box(side*(w-.156),.92,-L-.077,.145,.445,.068,0xe24731)
   box(side*(w+.115),2.38,L-.23,.319,.047,.069,ink)
   box(side*(w+.256),2.185,L-.23,.149,.421,.17,ink)
   if(trolley)box(side*.343,4.825,-3.36,.05,.063,6.05,0x986b22,.464)
  }
  const geo=new T.BufferGeometry()
  for(const [n,a] of [['position',xyz],['normal',normal],['color',colors]])geo.setAttribute(n,new T.Float32BufferAttribute(a,3))
  geo.setIndex(index);const root=new T.Group(),shell=new T.Mesh(geo,solid)
  shell.castShadow=shell.receiveShadow=true;root.add(shell)
  const g=new T.BoxGeometry(.09,2.15,.534),doorMat=new T.MeshStandardMaterial({color:0x435a61})
  for(const j of shuttle?[0]:[0,5])for(const s of [-1,1]){
   const door=new T.Mesh(g,doorMat)
   door.position.set(-w-.103,1.41,L-.09-(j+.5)*(2*L-.18)/(shuttle?7:10)+.28*s)
   door.userData={s,z:door.position.z}
   root.add(door)
  }
  return {root,L,w}
 }
 function label(id){
  let name=data.names[id].replace(/^([^ ]+) .*?\/To /,'$1  ').replace(/ Station/,' Stn').replace('Commercial-Broadway','Comm–Broadway')
  return name.toUpperCase()
 }
 function getVehicle(f,j){
  const r=f.trip.route,type=r==='68'?'shuttle':['4','14','9'].includes(r)?'wire':r==='R4'?'rapid':'city'
  const {root,L,w}=models[type]??=make(type)
  let v=available[j]
  if(v?.type!==type){
   if(v)scene.remove(v.mesh)
   const mesh=root.clone(),doors=mesh.children.slice(1);scene.add(mesh)
   available[j]=v={type,mesh,doors,labels:[]}
  }
  if(v.id!==f.trip.name){
   v.id=f.trip.name
   for(const m of v.labels)v.mesh.remove(m)
   const text=label(v.id)
   function panel(x,y,z,rotation,width,caption){
    const k=width+'#'+caption
    const m=(screens[k]??=sign(caption,{worldWidth:width,worldHeight:.315,width:768,height:96,font:'bold 53px monospace',fg:'#ffbc54',bg:'#14181b'})).clone()
    m.position.set(x,y,z);m.rotation.y=rotation;v.mesh.add(m);return m
   }
   v.labels=[panel(0,2.716,L+.07,0,w*1.8,text),panel(-w-.07,2.665,L-2.79,-Math.PI/2,2.86,text),panel(0,2.714,-L-.07,Math.PI,.8,r)]
   v.mesh.name=text
  }
  return v
 }
 const signs=[]
 for(const [b0,pt]of Object.entries(engine.stops)){
  let b=+b0
  if(b>=9)continue
  let [x,z]=pt,lines=['Drop-off','33  ·  68','84','44  ·  N17','R4','49','25','99']
  if(!b)x-=5.8;else z+=b<=3?-5.24:5.93
  const [u,v]=engine.xy([x,z]),h=ground(u,v)
  const rod=new T.Mesh(new T.CylinderGeometry(.051,.067,3.67,9),new T.MeshStandardMaterial({color:0x425668}))
  rod.position.set(u,h+1.83,v);scene.add(rod)
  for(let [caption,Y,bg,fg]of [[b?'BAY  '+b:'UBC',1,'#173a60','#fff'],[lines[b],0,'#eff6ef','#0d3955']]){
   const m=sign(caption,{worldWidth:1.29,worldHeight:.395,font:'bold 54px Arial',fg,bg})
   m.position.set(u,h+(Y?3.49:3.09),v);signs.push(m);scene.add(m)
  }
 }
 return (frames,eye)=>{
  let count=0
  for(const m of signs)m.rotation.y=Math.atan2(eye.x-m.position.x,eye.z-m.position.z)
  for(const f of frames){
   let [x,z]=f.p
   if((eye.x-x)**2+(eye.z-z)**2>620**2)continue
   const v=getVehicle(f,count++),[sx,sz]=f.forward
   const ya=ground(x-3*sx,z-3*sz),yb=ground(x+3*sx,z+3*sz)
   v.mesh.position.set(x,(ya+yb)/2+.085,z)
   v.mesh.rotation.set(-Math.atan2(yb-ya,6),f.yaw,0,'YXZ')
   v.mesh.visible=f.opacity>.03
   for(const door of v.doors)door.position.z=door.userData.z+door.userData.s*(f.stop?Math.min(.48,Math.max(0,f.remain)*.6):0)
  }
  for(let i=count;i<available.length;i++)available[i].mesh.visible=false
 }
}
