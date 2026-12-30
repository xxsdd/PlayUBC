import {observe} from './phenology28.js'
import {localISO} from './campus-sun.js'
export const endpoint='https://api.open-meteo.com/v1/forecast?latitude=49.2606&longitude=-123.2460&current=temperature_2m,weather_code,precipitation,rain,showers,snowfall,wind_speed_10m,wind_direction_10m,cloud_cover,visibility,snow_depth,relative_humidity_2m&hourly=temperature_2m,weather_code,precipitation,snowfall,visibility&forecast_days=2&wind_speed_unit=ms&timeformat=unixtime'
const key='playubc.weather.49.2606.-123.246.v1',period=900000
const clamp=x=>Math.min(1,Math.max(0,x))
export function conditions(c){
 if(!c||['time','temperature_2m','weather_code','precipitation','snowfall','cloud_cover','visibility','wind_speed_10m','wind_direction_10m'].some(k=>!Number.isFinite(c[k]))||c.visibility<0||Math.abs(c.temperature_2m)>70)throw Error('Invalid weather')
 const code=c.weather_code,t=c.temperature_2m,wind=Math.min(35,c.wind_speed_10m),a=c.wind_direction_10m*Math.PI/180
 const rate=3600/(c.interval||900),flakes=code>=71&&code<=77||code===85||code===86
 const snow=clamp(Math.max(flakes?.32:0,Math.sqrt(Math.max(0,c.snowfall)*rate/2)))
 const mm=Math.max((c.rain||0)+(c.showers||0),snow?0:c.precipitation,0)*rate
 const rain=clamp(Math.max([65,67,82,95,96,99].includes(code)?.9:code>=51&&code<=67||code>=80&&code<=82?.21:0,Math.sqrt(mm/10)))
 const vis=Math.max(40,c.visibility),fog=code===45||code===48||vis<1000
 const cover=Math.max(c.cloud_cover/100,code===3?.95:code===2?.48:code===1?.17:0,rain||snow?.76:0,fog?.82:0)
 const label=rain&&snow?'Rain & snow':snow?'Snow':code>=95?'Thunderstorm':rain>=.78?'Heavy rain':rain>0?(code<60&&code>=51?'Drizzle':rain<.43?'Light rain':'Rain'):fog?'Fog':cover>.85?'Overcast':cover>.48?'Cloudy':cover>.12?'Partly cloudy':'Clear'
 const frost=t<=0&&c.relative_humidity_2m>=82&&!rain?.13:0
 const pack=Math.max(frost,clamp((c.snow_depth||0)*24)*clamp((5-t)/4),snow*clamp((2-t)/2)*.8)
 return {label,temp:t,cover:clamp(cover),rain,snow,pack,wet:clamp(rain*1.8+snow*clamp(t/2)),mist:Math.max(fog?.0023:0,1.9/vis),wx:-Math.sin(a)*wind,wz:Math.cos(a)*wind}
}
const base={label:'Partly cloudy',temp:12,cover:.28,rain:0,snow:0,pack:0,wet:0,mist:0,wx:0,wz:0}
export const weather={...base},rainLevel={value:0},snowLevel={value:0},wetLevel={value:0}
let target=base
export function blendWeather(dt){
 const k=1-Math.exp(-Math.max(0,Math.min(60,dt))/6)
 for(const field of ['cover','rain','snow','wet','mist','wx','wz','pack']){
  const d=target[field]-weather[field]
  weather[field]+=Math.abs(d)<.00001?d:d*k
 }
 rainLevel.value=weather.rain;snowLevel.value=weather.pack;wetLevel.value=weather.wet
}
export function season(date){
 const iso=localISO(date),n=+iso.slice(5,7)+(+iso.slice(8,10)-1)/31
 return {green:clamp((n-3.18)/1.85)*clamp((11.85-n)/1.55),fall:clamp((n-9.25)/1.2)*clamp((12-n)/.95)}
}
export function weatherStation(){
 const box=document.querySelector('.clockbox'),line=document.createElement('div')
 line.id='campusWeather'
 line.innerHTML='<div><b></b><span></span></div><div><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a><small></small></div>'
 box.append(line)
 const css=document.createElement('style')
 css.textContent=`#campusWeather{grid-column:1/-1;width:100%;font:600 12px/1.4 system-ui;font-variant-numeric:tabular-nums}#campusWeather div{display:flex;align-items:center;justify-content:space-between;gap:5px}#campusWeather b{color:#a5edd4;font-size:14px}#campusWeather a,#campusWeather small{color:#bdd5dd;font:500 10px/1.4 system-ui}#campusWeather a{text-decoration:underline;text-underline-offset:2px}@media(max-width:580px),(max-height:480px){#campusWeather,#campusWeather b{font-size:11px}#campusWeather small,#campusWeather a{font-size:9px}}`
 document.head.append(css)
 let record,deadline=0,busy=false,timer
 function show(mode){
  const c=record?.current
  target=c?conditions(c):base;observe(c)
  const stamp=c?localISO(c.time*1000):''
  line.querySelector('b').textContent=target.temp.toFixed(1)+' °C'
  line.querySelector('span').textContent=target.label
  line.querySelector('small').textContent=c?(mode==='Cached'?'Cached '+stamp.slice(5,10):'Updated')+' '+stamp.slice(11,16):mode
  line.title=c?'Vancouver · '+stamp.slice(0,16).replace('T',' ')+' · '+c.wind_speed_10m+' m/s · '+c.cloud_cover+'% cloud · '+(c.visibility/1000).toFixed(1)+' km visibility':'Default campus weather'
 }
 function cached(){
  try{
   const r=JSON.parse(localStorage.getItem(key))
   if(r&&Number.isFinite(r.at)&&r.at<=Date.now()&&(!record||r.at>record.at)){conditions(r.current);record=r;deadline=r.at+period}
  }catch{}
 }
 function schedule(){clearTimeout(timer);timer=setTimeout(refresh,Math.max(1000,deadline-Date.now()))}
 async function refresh(){
  if(busy||document.hidden)return
  cached()
  if(Date.now()<deadline){schedule();return}
  if(globalThis.navigator?.onLine===false){
   show(record?'Cached':'Default · offline');deadline=Date.now()+period;schedule();return
  }
  busy=true
  let timeout
  try{
   const controller=new AbortController()
   timeout=setTimeout(()=>controller.abort(),9000)
   const res=await fetch(endpoint,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
   if(!res.ok)throw Error('Weather unavailable')
   const {current}=await res.json()
   conditions(current)
   if(Math.abs(Date.now()-current.time*1000)>5400000||current.time<(record?.current.time||0))throw Error('Old forecast')
   record={current,at:Date.now()}
   try{localStorage.setItem(key,JSON.stringify(record))}catch{}
   show('Updated')
  }catch{show(record?'Cached':'Default · offline')}
  finally{busy=false;clearTimeout(timeout);deadline=Date.now()+period;schedule()}
 }
 cached();show(record?'Cached':'Default · loading')
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('online',()=>{if(!record||Date.now()-record.at>=period)deadline=0;refresh()})
 window.addEventListener('storage',e=>{if(e.key===key){cached();show('Cached');schedule()}})
 refresh()
}
export const dropShader=`
uniform float rainRate;
float dropRings(vec2 point,float sec){
 vec2 cell=point*2.3;
 float seed=fract(sin(dot(floor(cell),vec2(12.89,71.34)))*4385.42);
 float age=fract(sec*1.56+seed*39.);
 float r=length(fract(cell)-.5);
 return rainRate*step(seed,.22+.72*rainRate)*(1.-age)*(1.-smoothstep(.012,.048,abs(r-age*.47)));
}`
