import test from 'node:test'
import assert from 'node:assert/strict'
import {conditions,season,endpoint,weather,blendWeather,weatherStation} from './campus-weather.js'
import {localISO,isDaytime} from './campus-sun.js'
const c={time:Date.now()/1000,temperature_2m:10,weather_code:0,precipitation:0,rain:0,snowfall:0,wind_speed_10m:6,wind_direction_10m:90,cloud_cover:0,visibility:20000}
test('fixed coordinates, no key',()=>{
 const u=new URL(endpoint)
 assert.equal(u.searchParams.get('latitude'),'49.2606')
 assert.equal(+u.searchParams.get('longitude'),-123.246)
 assert.ok(!u.searchParams.has('apikey'))
})
test('precipitation, fog and ground are independent',()=>{
 const read=x=>conditions({...c,...x})
 assert.equal(read({}).pack,0)
 assert.equal(read({weather_code:45,visibility:180}).rain,0)
 assert.ok(read({weather_code:45,visibility:180}).mist>.01)
 assert.equal(read({weather_code:3}).label,'Overcast')
 assert.equal(read({weather_code:75,temperature_2m:-4,snowfall:1,precipitation:1}).rain,0)
 assert.equal(read({weather_code:75,temperature_2m:4,snowfall:1}).pack,0)
 assert.ok(read({temperature_2m:-2,relative_humidity_2m:90}).pack>0)
 assert.ok(read({rain:3}).wet>read({rain:.06}).wet)
 assert.equal(read({}).wx,-6)
 assert.throws(()=>read({visibility:null}))
})
test('Pacific civil time follows the historical and permanent changes',()=>{
 const pairs=[['2025-11-02T08:59:59Z','01:59:59'],['2025-11-02T09:00:00Z','01:00:00'],['2026-03-08T09:59:59Z','01:59:59'],['2026-03-08T10:00:00Z','03:00:00'],['2026-11-01T09:00:00Z','02:00:00'],['2027-01-01T07:00:00Z','00:00:00']]
 for(const [iso,t] of pairs)assert.equal(localISO(new Date(iso)).slice(11,19),t)
 assert.equal(isDaytime(new Date('2026-12-21T15:59Z')),false)
 assert.equal(isDaytime(new Date('2026-12-21T16:15Z')),true)
})
test('green-up, full canopy, autumn colour, dormant winter',()=>{
 const s=m=>season(new Date('2026-'+m+'-15T19:00Z'))
 assert.ok(s('04').green>0&&s('04').green<s('07').green)
 assert.ok(s('10').fall>.8)
 assert.equal(s('12').green,0)
})
test('one scheduled fetch per 15 minutes, fresh cache and stale fallback, smooth transitions',async()=>{
 let time=Date.now(),calls=0,cache=null,timer,offline=false
 const fields={b:{},small:{},span:{}},element={append(){},querySelector:k=>fields[k]}
 globalThis.document={head:element,createElement:()=>element,querySelector:()=>element,addEventListener(){}}
 globalThis.window={addEventListener(){}}
 globalThis.localStorage={getItem:()=>cache,setItem:(k,v)=>cache=v}
 globalThis.fetch=async()=>{calls++;if(offline)throw Error();return {ok:true,json:async()=>({current:{...c,weather_code:65,rain:4}})}}
 const prior=globalThis.setTimeout,now=Date.now
 Date.now=()=>time
 globalThis.setTimeout=(f,d)=>{if(d>9000)timer={f,d}}
 try{
  weatherStation()
  await new Promise(r=>setImmediate(r))
  assert.equal(timer.d,900000)
  assert.equal(calls,1)
  assert.equal(fields.span.textContent,'Heavy rain')
  blendWeather(.016);assert.ok(weather.rain>0&&weather.rain<.01)
  blendWeather(40);assert.ok(weather.rain>.95)
  time+=120000;weatherStation();assert.equal(calls,1)
  assert.equal(timer.d,780000)
  offline=true;time+=780000
  await timer.f()
  assert.equal(calls,2);assert.match(fields.small.textContent,/Cached/)
  assert.equal(fields.span.textContent,'Heavy rain')
  cache='invalid';weatherStation()
  await new Promise(r=>setImmediate(r))
  assert.match(fields.small.textContent,/Default/)
 }finally{globalThis.setTimeout=prior;Date.now=now}
})
