import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {read} from '../tools/scenes.cjs';
import {createRoom} from './scene-room.js';

test('Beaty whale plate clears the cladding and the exhibit drawers leave the aisle open',async t=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  // Exercise the geometry and atlas binding without a browser rasterizer.
  const noop=()=>{},ctx={createRadialGradient:()=>({addColorStop:noop})};
  for(const k of ['save','restore','scale','translate','rotate','fillRect','fillText',
    'beginPath','ellipse','moveTo','lineTo','stroke','fill'])ctx[k]=noop;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  globalThis.Path2D=class{};
  t.after(()=>{
    delete globalThis.document;delete globalThis.Path2D;delete globalThis.__ubcMobile;
    delete globalThis.self;delete globalThis.createImageBitmap;
  });
  const {room}=read('beaty-museum',true);
  for(const mobile of [false,true]){
    globalThis.__ubcMobile=mobile;
    const active=await createRoom(room);
    try{
      active.scene.updateMatrixWorld(true);
      const objects=[];
      active.scene.traverseVisible(o=>{if(o.isMesh)objects.push(o)});
      const sign=objects.find(o=>o.material.isMeshBasicMaterial&&o.material.map&&
        Math.abs(o.position.z+12.8)<.001&&Math.abs(o.position.y-2.3)<.001);
      assert.ok(sign);
      const ray=new T.Raycaster();
      for(const [x,z] of [room.spawn,[1,-13],[-3,-11]]){
        ray.ray.origin.set(x,1.65,z);
        for(const y of [-.74,0,.74])for(const dz of [-1.99,0,1.99]){
          ray.ray.direction.set(0,y,dz).add(sign.position).sub(ray.ray.origin).normalize();
          assert.equal(ray.intersectObjects(objects,false)[0]?.object.id,sign.id);
        }
      }
      const folios=active.scene.getObjectByName('Collection folios');
      const trim=active.scene.getObjectByName('Gallery joinery');
      if(mobile){
        assert.ok(!trim&&!folios);
        continue;
      }
      assert.equal(folios.geometry.index.count,70*6);
      assert.ok(trim.geometry.index.count<6600*3);
      const p=trim.geometry.attributes.position;
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),z=p.getZ(j);
        if(x>=0||p.getY(j)>3.25)continue;
        assert.ok(x<=room.bounds[0]||room.solids.some(([l,b,r,t])=>x>=l&&x<=r&&z>=b&&z<=t));
      }
      for(let j=0;j<4;j++){
        ray.ray.origin.set(0,1.23,-7.65+3.3*j);
        ray.ray.direction.set(-1,0,0);
        assert.equal(ray.intersectObjects(objects,false)[0]?.object.id,folios.id);
      }
    }finally{active.dispose()}
  }
});
