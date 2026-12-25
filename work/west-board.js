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
