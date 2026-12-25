import {test} from 'node:test';
import assert from 'node:assert/strict';
import world from './world.json' with {type:'json'};
import {avenueSites} from './boulevard-buildings.js';
import {roomLayout} from './west-finish.js';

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
