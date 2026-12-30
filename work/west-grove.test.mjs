import test from 'node:test';
import {cycle,climate} from './phenology28.js';
import assert from 'node:assert/strict';
import {Scene, Vector3} from 'three';
import {westGrove as grove} from './west-trees.js';
import {lightingBudget} from './lighting-budget.js';

test('hedges reuse canopy batches, and distant trees retain only the coarse silhouette', t=>{
  const doc=globalThis.document,eco=lightingBudget.economy;
  const snapshot={...cycle}
  Object.assign(cycle,climate(new Date('2026-07-01T18:00:00Z')))
  t.after(()=>Object.assign(cycle,snapshot))
  t.after(()=>{
    if(doc===undefined)delete globalThis.document;
    else globalThis.document=doc;
    lightingBudget.economy=eco;
  });
  const pen=new Proxy({},{get:(o,k)=>o[k]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>pen})};
  lightingBudget.economy=false;
  const scene=new Scene(), eye=new Vector3();
  grove.update(scene,eye);
  grove.update(scene,eye.setX(12));
  assert.equal(scene.children.length,0);
  grove.plant(0,0,0,7);
  grove.hedge(1,0,1,.94,1,4);
  grove.hedge(1,0,1,.94,1,4);
  grove.update(scene,eye);
  assert.equal(scene.children.length,2);
  const [bark,canopy]=scene.children;
  assert.equal(bark.instanceCount,1);
  assert.equal(canopy.instanceCount,2);
  assert.equal(canopy.getVisibleAt(1),true);
  const count=m=>m.getGeometryRangeAt(m.getGeometryIdAt(0)).indexCount;
  const nearCount=count(bark)+count(canopy);
  const closeHedge=canopy.getGeometryIdAt(1);
  grove.update(scene,eye.setX(45));
  const midHedge=canopy.getGeometryIdAt(1);
  assert.ok(canopy.getGeometryRangeAt(midHedge).indexCount<.4*canopy.getGeometryRangeAt(closeHedge).indexCount);
  grove.update(scene,eye.setX(125));
  assert.ok(count(bark)+count(canopy)<nearCount/2);
  assert.equal(canopy.getVisibleAt(1),false);
  assert.equal(canopy.getVisibleAt(0),true);
  grove.update(scene,eye.setX(65));
  assert.equal(count(bark)+count(canopy),nearCount);
  lightingBudget.economy=true;
  grove.update(scene,eye);
  assert.ok(count(bark)+count(canopy)<nearCount/2);
  grove.update(scene,eye.setX(0),true);
  assert.ok(!bark.visible&&!canopy.visible);
  grove.update(scene,eye);
  assert.ok(bark.visible&&canopy.visible&&canopy.getVisibleAt(1));
  assert.equal(canopy.getGeometryIdAt(1),closeHedge);
  assert.equal(count(bark)+count(canopy),nearCount);
  // Dormant street trees must retain trunks at both detail levels.
  Object.assign(cycle,climate(new Date('2026-12-23T18:00:00Z')))
  for(const x of [0,125]){
    grove.update(scene,eye.setX(x))
    assert.ok(bark.getVisibleAt(0))
    assert.equal(canopy.getVisibleAt(0),false)
  }
  Object.assign(cycle,climate(new Date('2027-07-01T18:00:00Z')))
  grove.update(scene,eye)
  assert.ok(canopy.getVisibleAt(0))
});
