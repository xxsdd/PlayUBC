import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';

// Exercise real survey geometry and the actual picker data, without booting a
// WebGL renderer or requiring the browser test assets on CI.
const root=fileURLToPath(new URL('.',import.meta.url));
const source=readFileSync(new URL('game.js',import.meta.url),'utf8');
const labels=JSON.parse(source.match(/^\s*(\["[^\n]+\])\.forEach\(\(s,i\)=>picker\.add/m)[1]);
const stops=JSON.parse(source.match(/const stops=(\[\[.*\]\]);/)[1]);
const options=[{value:'',text:''},...labels.map((text,i)=>({value:String(i+1),text:(i+1)+'   '+text}))];
const bundle=buildSync({
  stdin:{resolveDir:root,contents:"export {canWalk,dist,world} from './simulation.js';"+
    "export {commonsPlaces,arrivals} from './commons-ground.js';export * from './campus-navigation.js';"},
  platform:'node',format:'cjs',bundle:true,write:false,loader:{'.bin':'binary','.jpg':'binary','.png':'binary'}
});
const mod={exports:{}};
new Function('module',bundle.outputFiles[0].text)(mod);
const {canWalk,dist,world,commonsPlaces,arrivals,campusViews,landingPoint,relocate,mapSelection,districtLookup}=mod.exports;
const views=campusViews(stops,options);
const landmarks=new Map([...arrivals,...commonsPlaces.map(o=>[o.name,o])]);
const district=districtLookup(landmarks,new Set(commonsPlaces.map(o=>o.name)));

test('each campus view lands on accessible ground with its own label and nonzero sightline',()=>{
  assert.equal(views.length,stops.length);
  assert.ok(views.length>=180);
  assert.equal(views[0],null);
  for(const [i,v] of views.entries()){
    if(!i)continue;
    assert.equal(v.name,labels[i-1]);
    assert.ok(v.name&&Number.isFinite(v.pitch)&&dist(v.pos,v.center)>.1,'view '+i);
    assert.deepEqual(landingPoint(...v.pos),v.pos,'walkable position '+i);
    assert.equal(mapSelection(v.pos,views,district),v.name,'map position '+i);
    const player={speed:10,ride:7};
    assert.ok(relocate(player,v.pos,v.center));
    assert.deepEqual(player.p,v.pos);
    assert.equal(player.speed,0);
    assert.equal(player.ride,null);
    assert.equal(player.yaw,Math.atan2(v.center[0]-v.pos[0],v.center[1]-v.pos[1]));
  }
  assert.equal(views[59].name,views[99].name);
  assert.ok(dist(views[59].pos,views[99].pos)>6);
  assert.ok(dist(views[1].pos,[-610.35,-203.55])<.02);
  assert.ok(dist(views[179].pos,[-526.2,603.7])<.08);
});

test('manual travel at both West Parkade entrances and the service yard uses the nearby facade',()=>{
  for(const i of [153,154,179]){
    assert.equal(district(views[i].pos,'Simon Lee Pond'),'West Parkade');
  }
  const pond=landmarks.get('Simon Lee Pond');
  assert.equal(district(pond.pos),'Simon Lee Pond');
  const parkade=world.buildings.find(b=>b[6]==='VBL10284');
  const ring=parkade[3][0];
  const center=[0,1].map(k=>ring.reduce((sum,p)=>sum+p[k],0)/ring.length);
  assert.equal(mapSelection(center,views,district),'West Parkade');
  for(const [name,location] of landmarks)assert.ok(canWalk(location.pos),name);
});
