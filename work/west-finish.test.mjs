import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
import world from './world.json' with {type:'json'};
import {avenueSites} from './boulevard-buildings.js';
import {roomLayout,wallGradeUV} from './west-finish.js';

test('weathering follows sloping foundations and skips trim and paving',()=>{
  const ground=(x,z)=>90+.2*x-.3*z;
  const a=[-5,65,10],b=[5,65,10],c=[5,101,10],d=[-5,101,10];
  assert.deepEqual(wallGradeUV([a,b,c,d],ground),[86,0,88,0,88,1,86,1]);
  assert.deepEqual(wallGradeUV([b,a,d,c],ground),[88,0,86,0,86,1,88,1]);
  assert.equal(wallGradeUV([a,b,c],ground),undefined);
  assert.equal(wallGradeUV([a,b,[5,65,20],[-5,65,20]],ground),undefined);
  assert.equal(wallGradeUV([a,b,[5,65.4,10],[-5,65.4,10]],ground),undefined);
});

test('all Main Mall stair flights shade their joints and close down to grade',()=>{
  // The mall builder also imports browser-side terrain. Use the same JSON
  // and asset resolution as the game without creating a renderer.
  const bundle=buildSync({
    stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:
      "export {mallFronts} from './mall-fronts.js';export {flights} from './boulevard-plan.js';"},
    platform:'node',format:'cjs',bundle:true,write:false,loader:{'.bin':'binary','.jpg':'binary','.png':'binary'}
  });
  const mod={exports:{}};
  new Function('module',bundle.outputFiles[0].text)(mod);
  const {mallFronts,flights}=mod.exports,ground=(x,z)=>86+.005*x-.012*z;
  let risers=0,skirts=0,treads=0;
  mallFronts({ground,quad(points,color,kind,uv){
    if(!uv)return;
    if(kind==='stone'){
      assert.deepEqual(uv,[0,-1,0,0,0,0,0,-1]);
      treads++;
    }else{
      assert.equal(kind,'concrete');
      assert.deepEqual(uv,[0,0,0,-1,0,-1,0,0]);
      risers++;
      if(points.slice(1,3).every(([x,y,z])=>y<=ground(x,z)))skirts++;
    }
  }},[]);
  const segments=flights.reduce((s,f)=>s+Math.ceil(f.w/2.4),0);
  assert.equal(skirts,segments);
  assert.equal(risers,flights.reduce((s,f)=>s+f.n*Math.ceil(f.w/2.4),0));
  assert.equal(treads,risers-segments);
});

test('each street model has night lighting and the dorms keep dark rooms',()=>{
  const sites=new Map();
  for(const b of world.buildings){
    const id=b[6];
    if(!Object.hasOwn(avenueSites,id))continue;
    const stats=sites.get(id)??{lit:0,dark:0,lights:0};
    sites.set(id,stats);
    const face=(p,color,kind)=>{
      if(kind==='light')stats.lights++;
      if(!['glass','warmglass','darkglass'].includes(kind))return;
      const [room,level]=roomLayout(p,id,kind);
      assert.ok(Number.isInteger(room)&&room>=0&&room<48,id);
      assert.ok(level>=0&&level<=1,id);
      if(level>.1)stats.lit++;
      else stats.dark++;
    };
    // Only geometry and finish assignments are needed here, not the GPU.
    const builder={ground:()=>86,base:86,quad:face,tri:face,beam(){},sign(){},
      box:(p,size,color,kind)=>face([p,p,p],color,kind)};
    avenueSites[id][0](builder,b);
  }
  for(const [id,s] of sites)assert.ok(s.lit+s.lights>0,id);
  for(const id of ['VBL10310','VBL10311','VBL10312','VBL10304']){
    const {lit,dark}=sites.get(id);
    assert.ok(lit>0&&dark>0,id);
  }
  for(const id of ['VBL10207','VBL10284'])assert.ok(sites.get(id).lights>0);
});

test('a pane retains its atlas cell across opposite windings and glazed entries stay lit',()=>{
  const p=[[0,90,0],[1,90,0],[1,92,0],[0,92,0]];
  const read=points=>roomLayout(points,'VBL10131','warmglass');
  assert.deepEqual(read(p),read(p.toReversed()));
  assert.ok(read(p)[1]>.5);
});
