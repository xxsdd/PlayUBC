import test from 'node:test';
import assert from 'node:assert/strict';
import {fitPhoneTexture,textureSize} from './phone-textures.js';

test('desktop and already-sized Studio images keep their exact source',t=>{
  const source={width:2150,height:2725};
  const texture={image:source};
  fitPhoneTexture(texture,1024,true);
  assert.equal(texture.image,source);
  globalThis.__ubcMobile=true;
  t.after(()=>{delete globalThis.__ubcMobile});
  const packed={width:808,height:1024};
  texture.image=packed;
  fitPhoneTexture(texture,1024,true);
  assert.equal(texture.image,packed);
  assert.deepEqual(textureSize({width:1721,height:2181},1024),[808,1024]);
  assert.deepEqual(textureSize({width:4096,height:1},512),[512,1]);
});

test('phone resizes legacy photos once and keeps land IDs discrete',t=>{
  const calls=[];
  globalThis.__ubcMobile=true;
  globalThis.document={createElement:()=>({getContext:()=>({
    drawImage(...args){calls.push([this.imageSmoothingEnabled,...args])}
  })})};
  t.after(()=>{delete globalThis.document;delete globalThis.__ubcMobile});
  for(const [width,height,limit,w,h,land] of [
    [1616,2048,1024,808,1024,false],
    [1024,768,512,512,384,false],
    [2150,2725,1024,808,1024,true]
  ]){
    const source={width,height},texture={image:source};
    fitPhoneTexture(texture,limit,land);
    assert.deepEqual([texture.image.width,texture.image.height],[w,h]);
    assert.deepEqual(calls.pop(),[!land,source,0,0,w,h]);
    fitPhoneTexture(texture,limit,land);
    assert.equal(calls.length,0);
  }
  globalThis.document.createElement=()=>({getContext:()=>null});
  const original={width:1616,height:2048},texture={image:original};
  fitPhoneTexture(texture,1024);
  assert.equal(texture.image,original);
});
