import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from './scene-loader.js';
import {addRoomDetails} from './room-details.js';

const file=(id,name)=>new URL('../scenes/'+id+'/'+name,import.meta.url);
const manifest=id=>JSON.parse(readFileSync(file(id,'scene.json')));
const ids=['ikb-chapman','fsc-atrium','esc-commons','macleod-hall','cirs-lobby',
  'lsc-concourse','brock-south','brock-north','arts-gallery','alumni-welcome',
  'asian-library','woodward-library','allard-law','david-lam','koerner-library'];

test('study props are batched, self-contained and stay out of walking space',()=>{
  for(const id of ids){
    const info=manifest(id),model=new T.Group(),original=JSON.stringify(info);
    addRoomDetails(info,model);
    assert.equal(JSON.stringify(info),original);
    assert.ok(model.children.length>0&&model.children.length<=6,id);
    let faces=0;
    for(const part of model.children){
      const g=part.geometry,positions=g.attributes.position;
      assert.ok(part.isMesh&&part.material.isMaterial&&!g.groups.length);
      faces+=g.index.count/3;
      for(const attr of Object.values(g.attributes)){
        assert.equal(attr.count,positions.count);
        assert.ok(attr.array.every(Number.isFinite));
      }
      for(let i=0;i<positions.count;i++){
        const x=positions.getX(i),z=positions.getZ(i);
        assert.ok(info.solids.some(([l,b,r,t])=>x>=l&&x<=r&&z>=b&&z<=t),id);
      }
    }
    assert.ok(faces<26000,id);
  }
  const other=new T.Group();
  addRoomDetails(manifest('war-gym'),other);
  addRoomDetails({...manifest('ikb-chapman'),solids:[]},other);
  assert.equal(other.children.length,0);
});

test('props rest directly on the measured tables and floor in the two main halls',async t=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  t.after(()=>{delete globalThis.self;delete globalThis.createImageBitmap});
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1.6);
  for(const id of ['ikb-chapman','fsc-atrium']){
    const bytes=Uint8Array.from(readFileSync(file(id,'room.glb')));
    const {scene}=await new GLTFLoader().parseAsync(bytes.buffer,'');
    scene.updateMatrixWorld(true);
    const props=new T.Group();
    addRoomDetails(manifest(id),props);
    const p=props.getObjectByName('Study objects').geometry.attributes.position;
    // Probe bases only, skipping the printed overlays and raised cables.
    for(const [x,z,y] of id==='ikb-chapman'
      ?[[-2.96,12.28,.795],[2.83,15.61,.5825],[-2.03,12.83,0]]
      :[[2.84,10.52,.795],[-2.4,6.27,.795],[2.25,11.08,0]]){
      ray.ray.origin.set(x,1.54,z);
      const top=ray.intersectObject(scene,true)[0].point.y;
      // The carpet has an extra 4 mm contact-shadow decal over the floor.
      const tolerance=y===0?.005:.001;
      assert.ok(Math.abs(y-top)<tolerance,id);
      let base=Infinity;
      for(let i=0;i<p.count;i++){
        if(Math.hypot(p.getX(i)-x,p.getZ(i)-z)<.21)base=Math.min(base,p.getY(i));
      }
      assert.ok(Math.abs(base-top)<tolerance,id);
    }
  }
});
