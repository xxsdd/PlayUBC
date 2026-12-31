import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {gunzipSync} from 'node:zlib';
import {roomPacks} from '../work/cloudflare/build.cjs';
import {inspectGLB} from '../work/scene-format.mjs';
import {decode} from './pack-room.cjs';
import {catalog,read} from './scenes.cjs';

const jpeg=createRequire(new URL('../work/package.json',import.meta.url))('jpeg-js');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

test('tour phone packs keep geometry, collision catalog and material bindings',()=>{
  const rooms=catalog(),original=structuredClone(rooms);
  // Produce each gzip via the Pages build path without writing any files.
  for(const room of rooms){
    const {model,stats}=read(room.id);
    let data,url;
    const packs=roomPacks([room],(bytes,ext)=>{
      assert.equal(ext,'bin');
      data=gunzipSync(bytes);
      return url='/game/'+digest(bytes).slice(0,24)+'.bin';
    },true);
    assert.deepEqual(packs[room.sha256],[url,data.length,digest(data)]);
    const a=decode(model),b=decode(data);
    const {pixels,...geometry}=inspectGLB(data);
    assert.ok(pixels<=stats.pixels);
    assert.deepEqual({...geometry,pixels:stats.pixels},stats);
    for(const key of ['nodes','meshes','samplers'])assert.deepEqual(b.g[key],a.g[key]);
    for(const key of ['playubcIrradiance','playubcFloor'])assert.equal(b.g.scenes[0].extras?.[key],undefined);
    assert.equal(a.g.accessors.length,b.g.accessors.length);
    for(const [i,accessor] of a.g.accessors.entries()){
      const other=b.g.accessors[i];
      assert.deepEqual({...other,bufferView:accessor.bufferView},accessor);
      assert.deepEqual(b.views[other.bufferView],a.views[accessor.bufferView]);
    }
    // Garden textures can come after the removed bakes. Verify every
    // reference still points to the same image and uses the same sampler.
    function resolved(g){
      return JSON.stringify(g.materials,(key,value)=>{
        if(!key.endsWith('Texture')||!Number.isInteger(value?.index))return value;
        const t=g.textures[value.index],image=g.images[t.source];
        return {...value,index:{...t,source:{...image,bufferView:undefined}}};
      });
    }
    assert.equal(resolved(b.g),resolved(a.g));
    for(const image of b.g.images||[]){
      assert.ok(!['Room irradiance','Floor visibility'].includes(image.name));
      const raw=b.views[image.bufferView];
      const {width,height}=image.mimeType==='image/png'
        ?{width:raw.readUInt32BE(16),height:raw.readUInt32BE(20)}:jpeg.decode(raw);
      assert.ok(Math.max(width,height)<=512,room.id);
    }
  }
  assert.deepEqual(rooms,original);
  assert.throws(()=>roomPacks([{...rooms[0],sha256:'0'.repeat(64)}],()=>{},true),/changed during build/);
});
