import {almanac,localISO} from './campus-sun.js'
export const clamp=x=>Math.min(1,Math.max(0,x))
export const ramp=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const key='playubc.ubc.growing-season.28',msDay=86400000
const historyURL='https://api.open-meteo.com/v1/forecast?latitude=49.2606&longitude=-123.2460&timezone=America%2FVancouver&daily=temperature_2m_mean,precipitation_sum&past_days=45&forecast_days=1'
let history=[],current,deadline=0,busy=false
const stamp=d=>localISO(d).slice(0,10)
const valid=([d,t,r])=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(t)&&t>=-50&&t<55&&Number.isFinite(r)&&r>=0&&r<500
try{const a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a)&&a.every(valid))history=a.slice(-45)}catch{}
export function observe(c){current=c}
export async function refreshHistory(date){
 const now=+date,today=stamp(date)
 if(globalThis.navigator?.onLine===false||busy||now<deadline||history.at(-1)?.[0]===stamp(now-msDay))return
 busy=true;deadline=now+3600000
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000)
 try{
  const res=await fetch(historyURL,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'})
  if(!res.ok)return
  const {daily:a}=await res.json()
  const rows=a.time.map((d,i)=>[d,a.temperature_2m_mean[i],a.precipitation_sum[i]]).filter(r=>valid(r)&&r[0]<today)
  if(rows.length<7||rows.at(-1)[0]!==stamp(now-msDay))return
  history=rows.slice(-45);deadline=0
  localStorage.setItem(key,JSON.stringify(history))
 }catch{}finally{busy=false;clearTimeout(timer)}
}
// A bounded coastal seasonal reference, not a station normal. Accumulate
// positive degree-days relative to 5 C, compare only days with observations.
const baseline=d=>11.1-7.3*Math.cos(2*Math.PI*(d-19)/365.25)
export function climate(date,records=history,live=current){
 const iso=localISO(date),ymd=iso.slice(0,10),today=Date.parse(ymd+'T00:00Z')
 const day=(Date.parse(iso.slice(0,19)+'Z')-Date.UTC(+iso.slice(0,4),0,0))/msDay
 const sun=almanac(ymd),hours=(sun[5].date-sun[3].date)/3600000
 let cold=0,gdd=0,reference=0,rain=0,count=0,days=0
 for(const [d,t,mm] of records){
  const age=(today-Date.parse(d+'T00:00Z'))/msDay
  if(age<1||age>45)continue
  days++;gdd+=Math.max(0,t-5);reference+=Math.max(0,baseline(day-age)-5)
  if(age<=14){cold+=Math.max(0,3-t);rain+=mm;count++}
 }
 const fresh=live&&Math.abs(live.time*1000-date)<5400000
 const anomaly=fresh?Math.max(-10,Math.min(10,live.temperature_2m-baseline(day))):0
 const dry=clamp((count>=10?clamp(1-rain/20):0)*ramp(135,188,day)*ramp(285,245,day)+Math.max(0,anomaly)*.009)
 const shift=Math.min(11,Math.max(-11,(gdd-reference)/13+anomaly*.16)) * ramp(9,11.5,hours)
 const spring=day+shift,autumn=day-shift*.45+dry*5
 const leaf=ramp(62,128,spring)*ramp(332,285,autumn)
 const roseLeaf=ramp(68,125,spring)*ramp(345,287,autumn)
 const rose=ramp(137,166,spring)*ramp(305,263,autumn)*ramp(11,14,hours)*(1-dry*.48)
 const frost=clamp(cold/31+(fresh?Math.max(0,2-live.temperature_2m)*.065:0))
 return {day,hours,frost,days,gdd,rain,shift,dry,leaf,roseLeaf,rose,spring,autumn}
}
export const cycle=climate(new Date())
let last=-Infinity,goal=cycle
export function updateClimate(date,now){
 if(now-last<15000)return
 last=now;goal=climate(date)
 if(typeof document!=='undefined'&&!document.hidden)refreshHistory(date)
 for(const k of Object.keys(goal)){
  const max=k==='shift'?.12:['frost','dry','roseLeaf','rose','leaf'].includes(k)?.018:Infinity
  cycle[k]+=Math.max(-max,Math.min(max,goal[k]-cycle[k]))
 }
 cycle.spring=cycle.day+cycle.shift;cycle.autumn=cycle.day-cycle.shift*.45+cycle.dry*5
}
// One state shared by the close mesh, its shadow, distant impostor and field guide.
// Crown occupancy and actual leaf mass are distinct: flowers may precede leaves.
export function treeYear(m,n,phase=0,env=cycle){
 const shift=env.shift*(m.heat??1),water=env.dry*(m.water??1),frost=env.frost||0
 const early=n+phase+shift,late=n+phase-shift*.45+water*5+frost*3
 const start=+m.bud,end=+m.drop||0,ever=!start
 const bud=ever?0:ramp(start-17,start-4,early)*ramp(start+13,start-3,early)
 const leaf=ever?1:ramp(start-5,start+22,early)*ramp(end+9,end-(m.abscission??24),late)
 const fall=ever?0:ramp(end-49,end-15,late)
 // Semi-evergreens lose more foliage in a prolonged freeze. Evergreen flush
 // changes colour only. Retained oak and beech leaves are dry, never green.
 const retained=m.habit==='semi-evergreen'?.58*(1-frost*.88):0
 const foliage=Math.max(leaf,retained)*(1-.12*water)
 const dead=(m.marcescence||0)*(1-leaf)*(1-frost)*Math.max(ramp(end-7,end+10,late),ramp(70,25,early))
 const w=m.window||12
 let bloom=0,drop=0
 function flush(day,strength){
  if(!day)return
  const dt=(day>218?late:early)-day
  bloom=Math.max(bloom,strength*ramp(-w,-1,dt)*ramp(w+1,1,dt)*(1-water*.28))
  drop=Math.max(drop,strength*ramp(0,.66*w,dt)*ramp(w+7,w-2,dt))
 }
 flush(+m.bloom,1);flush(m.second,.35)
 if(m.rose)bloom=env.rose*(.89+.11*Math.cos((early-174)*.16))
 const visible=bloom*(m.display??1)
 return [clamp(Math.max(bud*.14,foliage,visible,dead)),fall,visible,drop,bud,foliage,dead,bloom]
}
export function cycleKey(){
 return [cycle.day,cycle.shift,cycle.dry,cycle.frost].map(v=>Math.round(v*16)).join('/')
}
