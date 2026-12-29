import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {embed} from './irradiance.cjs';
import {bakeIndex,roomVolume} from '../work/room-finish.js';

function read(blob){
  const end=20+blob.readUInt32LE(12),json=JSON.parse(blob.subarray(20,end));
  function image(i){
    const {byteOffset,byteLength}=json.bufferViews[json.images[json.textures[i].source].bufferView];
    return blob.subarray(end+8+byteOffset,end+8+byteOffset+byteLength);
  }
  return {json,image};
}
test('replacing a directional lighting volume preserves floor and static mesh bytes',()=>{
  const model=readFileSync(new URL('../scenes/ikb-chapman/room.glb',import.meta.url));
  const {json,image}=read(model);
  const spec=roomVolume(json),floor=bakeIndex(json);
  assert.ok(spec&&floor===spec.texture+1);
  const second=embed(model,image(spec.texture),spec.height);
  assert.deepEqual(second,model);
  const other=read(embed(model,image(spec.texture),spec.height+1));
  assert.equal(roomVolume(other.json).height,spec.height+1);
  assert.deepEqual(other.image(floor),image(floor));
  assert.deepEqual(other.json.meshes,json.meshes);
});
