import test from 'node:test'
import assert from 'node:assert/strict'
import {climate,treeYear,refreshHistory} from './phenology28.js'
import {bindBed} from './beds28.js'
import {cycle} from './phenology28.js'
import {readFileSync} from 'node:fs'
const d=s=>new Date('2026-'+s+'T20:00:00Z')
const hist=(now,t,r=1)=>Array.from({length:45},(_,i)=>[new Date(+now-(45-i)*86400000).toISOString().slice(0,10),t,r])
const c=d('04-04'),summer=d('06-23'),winter=d('12-23'),cherry={bud:99,drop:300,bloom:90}
test('Vancouver daylight, winter rest and summer flush',()=>{
 const a=climate(winter),b=climate(summer)
 assert.equal(a.rose+a.roseLeaf+a.leaf,0);assert.equal(b.rose*b.leaf,1)
 assert.ok(a.hours<9&&b.hours>16)
 assert.equal(treeYear(cherry,a.day,0,a)[0],0)
 assert.equal(treeYear({bud:0},a.day,0,a)[0],1)
})
test('warm and late springs, degree day ceiling',()=>{
 const hot=climate(c,hist(c,14)),cold=climate(c,hist(c,2))
 assert.equal(hot.gdd,405);assert.ok(hot.shift>0&&hot.shift<=11&&cold.shift<0)
 assert.ok(treeYear(cherry,82,0,hot)[2]>treeYear(cherry,82,0,cold)[2])
})
test('seasonal rain deficit and live temperature',()=>{
 const a=climate(summer,hist(summer,18,0)),b=climate(summer,hist(summer,18,4))
 assert.ok(a.rose<b.rose&&a.dry>b.dry)
 assert.ok(climate(c,[],{time:+c/1000,temperature_2m:16}).shift>0)
})
test('bud, full bloom, petal loss, colour and dormancy',()=>{
 const e=climate(c)
 for(const [day,id] of [[90,2],[93,4],[98,3],[164,0],[287,1]])assert.ok(treeYear(cherry,day,0,e)[id]>.9)
 assert.equal(treeYear(cherry,323,0,e)[0],0)
})
test('all species profiles have finite annual stages',()=>{
 const models=JSON.parse(readFileSync(new URL('models27.json',import.meta.url)))
 assert.ok(Object.keys(models).length>=20)
 for(const m of Object.values(models))for(let i=1;i<=366;i++)assert.ok(treeYear(m,i,0).every(x=>x>=0&&x<=1))
})
test('rose buds vanish even at maximum phase in winter',()=>{
 const prev={...cycle}
 try{
 Object.assign(cycle,climate(winter))
 const g={attributes:{position:{array:[1,1,1]},color:{array:[1,1,1]}},addEventListener(){}}
 bindBed(g,[{start:0,end:1,tag:['rose',[0,0,0],6]}])
 assert.deepEqual(g.attributes.position.array,[0,0,0])
 }finally{Object.assign(cycle,prev)}
})
test('history caches successful days and preserves usable records offline',async()=>{
 const saved=globalThis.fetch,rows=hist(c,9);let calls=0
 try{
 globalThis.fetch=async url=>{calls++;assert.match(url,/49.2606.*-123.2460/);return {ok:true,json:async()=>({daily:{time:rows.map(r=>r[0]),temperature_2m_mean:rows.map(r=>r[1]),precipitation_sum:rows.map(r=>r[2])}})}}
 await refreshHistory(c);await refreshHistory(c);assert.equal(calls,1);assert.equal(climate(c).days,45)
 globalThis.fetch=async()=>{throw Error('offline')}
 await refreshHistory(d('04-05'));assert.equal(climate(d('04-05')).days,44);assert.equal(climate(winter).days,0)
 }finally{globalThis.fetch=saved}
})
