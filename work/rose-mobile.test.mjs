import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {rose,roseObstacles} from './commons-rose.js';

// Each cultivar has a unique heart colour. The flower must retain its
// centre, tilt, scale and palette even when it uses fewer outer petals.
const hearts=new Set(['#f7c59e','#ffe4c5','#ffe497','#fff2b9','#ffc66d']);
const petals=new Set(['#8d2837','#de2945','#ff6578','#bb5552','#ff906f','#ffb899',
  '#ba8367','#ffce9a','#ffebd5','#982b53','#ef5b92','#ffadd8','#6f546d','#af80b7','#e6c9e5']);

function record(phone){
  globalThis.__ubcMobile=phone;
  const structure=createHash('sha256'),blooms=[],shrubs=[];
  let greenery=0,flowers=0,shoulders=0,firstSide=false;
  const vines={wisteria:[],climbingRose:[]};
  let activeCycle;
  const isVine=color=>['#bc9cea','#9562ce'].includes(color)?'wisteria':['#fb7e9e','#d93966'].includes(color)?'climbingRose':null;
  function surface(points,color,material){
    const vine=isVine(color);
    if(vine)vines[vine].push([color,points]);
    if(material==='boxwood'){
      assert.notEqual(activeCycle,'rose','flower cycle must be closed before drawing foliage');
      greenery+=points.length;
      // The first side per bush always starts at the same base and rim.
      // Its cap triangle supplies the original crown, height and hue.
      if(color==='#37582e'){
        firstSide=shoulders++%(phone?5:8)===0;
        if(firstSide)shrubs.push([points[0],points[3]]);
      }else if(firstSide&&points.length===3){
        shrubs.at(-1).push(points[0],points[2],color);
        firstSide=false;
      }
    }else if(hearts.has(color)||petals.has(color)){
      flowers+=points.length;
      if(hearts.has(color))blooms.push([color,points]);
    }else structure.update(JSON.stringify([points,color,material]));
  }
  const capture=kind=>(...args)=>structure.update(JSON.stringify([kind,...args]));
  rose({ground:(x,z)=>84+x*.001+z*.004,box:capture('box'),beam:capture('beam'),
    sign:capture('sign'),quad:surface,tri:surface,cycle:m=>{activeCycle=m}});
  return {greenery,flowers,blooms,shrubs,vines,structure:structure.digest('hex'),obstacles:roseObstacles()};
}

test('mobile Rose Garden preserves flower and shrub anchors, seed order and architecture',t=>{
  t.after(()=>{delete globalThis.__ubcMobile});
  const desktop=record(false),phone=record(true);
  assert.equal(desktop.shrubs.length,2436);
  assert.equal(desktop.blooms.length,5176-96); // 96 generic arbour blooms replaced by classified vine blooms
  assert.deepEqual(phone.shrubs,desktop.shrubs);
  assert.deepEqual(phone.blooms,desktop.blooms);
  assert.equal(desktop.vines.wisteria.length,48*3*10);
  assert.equal(desktop.vines.climbingRose.length,48*3*6);
  assert.deepEqual(phone.vines,desktop.vines);
  assert.equal(phone.structure,desktop.structure);
  assert.deepEqual(phone.obstacles,desktop.obstacles);
  assert.equal(desktop.greenery,325770);
  assert.equal(desktop.flowers,57*desktop.blooms.length);
  assert.ok(phone.greenery<desktop.greenery*.53);
  assert.ok(phone.flowers<desktop.flowers*.45);
  assert.ok(phone.greenery+phone.flowers<(desktop.greenery+desktop.flowers)*.49);
});
