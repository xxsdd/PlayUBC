import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {catalog} from '../tools/scenes.cjs';
import {addEntryPortals} from './entry-portals.js';

// Use the rendered campus collision data, including stairs and bridge rails.
const env={exports:{}};
const source=buildSync({stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:`
  export {footHeight,canWalk} from './simulation.js';
  export {walks} from './boulevard-buildings.js';
  export {door} from './scene-doors.js';
`},platform:'node',format:'cjs',bundle:true,write:false,external:['./scene-room.js','./scene-registry.js']});
new Function('module','require',source.outputFiles[0].text)(env,()=>({}));
const {footHeight,canWalk,walks,door}=env.exports;
const doors=catalog(false,'fixture').map(room=>({room,...door(room.site)}));
const local=({from,yaw},depth,offset=0)=>[
  from[0]+Math.sin(yaw)*depth+Math.cos(yaw)*offset,
  from[1]+Math.cos(yaw)*depth-Math.sin(yaw)*offset
];

test('each public door admits a straight walk from four metres away across its width',()=>{
  for(const d of doors)for(let i=-12;i<=12;i++){
    let p=local(d,-4,i/10);
    assert.ok(canWalk(p),d.room.id);
    for(let j=1;j<=46;j++){
      const q=local(d,Math.min(.52,-4+j*.1),i/10);
      assert.ok(canWalk(q)&&walks.canStep(p,q,footHeight),d.room.id+' '+i+' step '+j);
      p=q;
    }
  }
});

test('the public porticos frame the crossing plane without obscuring the view',()=>{
  const scene=new T.Scene(),draw=addEntryPortals(scene,doors,footHeight);
  const far=new T.Vector3(8900,93,8900);
  draw(far);
  assert.equal(scene.children.length,0);
  for(const d of doors){
    const [x,z]=local(d,.52),y=footHeight(x,z);
    const eye=new T.Vector3(x,y+1.65,z);
    draw(eye);scene.updateMatrixWorld(true);
    const group=scene.getObjectByName('Entry / '+d.room.id);
    assert.ok(group?.visible,d.room.id);
    assert.ok(group.position.distanceTo(new T.Vector3(x,y,z))<1e-6);
    assert.equal(group.rotation.y,d.yaw);
    const ray=new T.Raycaster();
    for(const offset of [-1.299,-.94,0,.94,1.299])for(const h of [.02,.25,1,1.65,2.99,3.099]){
      const [u,v]=local(d,-3,offset);
      ray.set(new T.Vector3(u,y+h,v),new T.Vector3(Math.sin(d.yaw),0,Math.cos(d.yaw)));
      assert.equal(ray.intersectObject(group).length,0,d.room.id+' '+offset+' '+h);
    }
    assert.ok(group.children.length<=4);
    assert.ok(group.children.reduce((sum,m)=>sum+m.geometry.index.count/3,0)<1600);
    draw(far);
    assert.equal(group.visible,false);
    draw(eye);assert.equal(scene.getObjectByName(group.name),group);
  }
  assert.equal(scene.children.length,doors.length);
});
