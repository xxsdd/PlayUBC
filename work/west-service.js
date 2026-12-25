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
