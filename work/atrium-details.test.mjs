import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from './scene-loader.js';
import {addRoomDetails} from './room-details.js';

// The camera tests cover the images. Here keep the procedural display mesh
// in the budget and exercise it without a native canvas or GPU dependency.
function canvas(){
  const gradient=()=>({addColorStop(){}});
  return {getContext:()=>({createLinearGradient:gradient,createRadialGradient:gradient,
    arc(){},beginPath(){},moveTo(){},lineTo(){},fill(){},stroke(){},fillRect(){}})};
}

for(const id of ['sauder-atrium','pharm-atrium']){
  test(id+' retains its original walkable floor and fits a three-draw fixture budget',async t=>{
    globalThis.self=globalThis;
    globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
    t.after(()=>{delete globalThis.self;delete globalThis.createImageBitmap;delete globalThis.document});
    const load=name=>readFileSync(new URL('../scenes/'+id+'/'+name,import.meta.url));
    const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(load('room.glb')).buffer,'');
    const info=JSON.parse(load('scene.json')),before=structuredClone(info.solids);
    const find=name=>scene.children.find(o=>o.material?.name===name);
    const ceiling=find('Sawn ash soffit'),oak=find('oak')?.material.map;
    const faces=ceiling?.geometry.toNonIndexed().attributes.position.array.slice();
    const empty=new T.Group();
    addRoomDetails(info,empty);
    assert.equal(empty.children.length,0);
    globalThis.document={createElement:canvas};
    addRoomDetails(info,scene);
    assert.deepEqual(info.solids,before);
    const names=['Atrium joinery','Fixture hardware','Atrium display'];
    const draws=scene.children.filter(part=>names.includes(part.name));
    assert.deepEqual(draws.map(o=>o.name).sort(),names.sort());
    let triangles=0;
    for(const part of draws){
      const g=part.geometry,p=g.attributes.position;
      triangles+=g.index.count/3;
      assert.equal(g.groups.length,0);
      assert.ok(g.index.array.every(i=>i<p.count));
      for(const attr of Object.values(g.attributes)){
        assert.equal(attr.count,p.count);assert.ok(attr.array.every(Number.isFinite));
      }
      for(let i=0;i<p.count;i++){
        if(p.getY(i)>2.6)continue;
        const x=p.getX(i),z=p.getZ(i);
        assert.ok(before.some(([l,b,r,t])=>x>=l&&x<=r&&z>=b&&z<=t),part.name+' at '+x+', '+z);
      }
    }
    const screen=scene.getObjectByName('Atrium display');
    assert.ok(screen.material.map.isCanvasTexture);
    const normal=new T.Vector3().fromBufferAttribute(screen.geometry.attributes.normal,0);
    if(id==='pharm-atrium'){
      assert.ok(triangles<16500&&normal.z>.999);
      assert.deepEqual(ceiling.geometry.toNonIndexed().attributes.position.array,faces);
      assert.equal(find('oak').material.map,oak);
      assert.notEqual(ceiling.material.map,oak);
      assert.equal(ceiling.material.map.image.data.byteLength,256*256*4);
    }else{
      assert.ok(triangles<5000&&normal.x>.999);
      for(const z of [-10.519,-1.185,3.024,12.254]){
        const ray=new T.Raycaster(new T.Vector3(3.285,.83,z),new T.Vector3(0,-1,0));
        const top=ray.intersectObjects(draws)[0].point.y;
        assert.ok(Math.abs(top-.7195)<.001);
        const base=ray.intersectObject(scene.children[0],true)[0].point.y;
        assert.ok(Math.abs(base-.6925)<.001);
      }
    }
  });
}
