import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {compactMobileAttributes,compactRoomAttributes,mobileBoxFaces} from './mobile-attributes.js';

test('room packing preserves axes and tiled UVs, limits shading error and retains buffers for context restoration',()=>{
  const g=new T.BufferGeometry();
  const original={
    position:new T.Float32BufferAttribute([-70,1.2502,1.25,0,1,1],3),
    normal:new T.Float32BufferAttribute([-.532,0,.847,1,-1,.12],3),
    color:new T.BufferAttribute(new Uint8Array([32,102,20,0,0,255]),3,true),
    uv:new T.Float32BufferAttribute([0,.23,1,3.75],2)
  };
  for(const [k,a] of Object.entries(original))g.setAttribute(k,a);
  compactRoomAttributes(g);
  const n=g.attributes.normal;
  assert.ok(n.normalized&&n.array instanceof Int16Array);
  assert.equal(n.array.byteLength,original.normal.array.byteLength/2);
  for(let v=0;v<n.count;v++)for(let k=0;k<3;k++)
    assert.ok(Math.abs(n.getComponent(v,k)-original.normal.getComponent(v,k))<=.5/32767);
  for(const key of ['position','color','uv'])assert.equal(g.attributes[key],original[key]);
  g.setAttribute('uv',new T.Float32BufferAttribute([0,.23,1,.6],2));
  compactRoomAttributes(g);
  g.dispose();
  assert.equal(g.attributes.normal,n);
  assert.ok(g.attributes.uv.normalized&&g.attributes.uv.array instanceof Uint16Array);
  assert.ok(Math.abs(g.attributes.uv.getY(0)-.23)<.00001);
});

test('phone trim preserves broad faces, rails, structural pieces and emissive details',()=>{
  assert.equal(mobileBoxFaces(.07,.24,.05,'steel'),0);
  assert.equal(mobileBoxFaces(2,1,.04,'metal'),4);
  assert.equal(mobileBoxFaces(.04,1,2,'metal'),1);
  assert.equal(mobileBoxFaces(2,.04,-1,'wood'),2);
  assert.equal(mobileBoxFaces(.08,5,.08,'steel'),5);
  assert.equal(mobileBoxFaces(.09,1,.08,'wood'),0);
  assert.equal(mobileBoxFaces(-.04,2.8,.04,'steel'),5);
  for(const name of ['stone','concrete','glass','light','sign','warmglass','gardenTile'])
    assert.equal(mobileBoxFaces(.01,.06,.05,name),7);
});

test('phone diffuse batches keep world coordinates, signed normals and special UVs',()=>{
  for(const surface of ['wall','boxwood','maple','window','clear','pond']){
    const g=new T.BufferGeometry(),diffuse=['wall','boxwood','maple'].includes(surface);
    const p=new T.Float32BufferAttribute([521.75,2.02,38.52,597,2.05,44],3);
    const uv=new T.Float32BufferAttribute([0,-1,.125,.5],2);
    g.setAttribute('position',p);
    g.setAttribute('uv',uv);
    g.setAttribute('normal',new T.Float32BufferAttribute([-.177,-.281,-1,1,.878,.045],3));
    g.setAttribute('color',new T.Float32BufferAttribute([.78,.109,1,.003,.01,.931],3));
    const before={...g.attributes};
    compactMobileAttributes(g,surface);
    assert.equal(g.attributes.position,p);
    assert.equal(g.attributes.uv,uv);
    for(const key of ['normal','color']){
      const a=g.attributes[key],scale=key==='normal'?(diffuse?127:32767):(diffuse?255:65535);
      assert.equal(a.array.BYTES_PER_ELEMENT,diffuse?1:2);
      assert.ok(a.normalized);
      for(let i=0;i<a.count;i++)for(const read of ['getX','getY','getZ']){
        assert.ok(Math.abs(a[read](i)-before[key][read](i))<=.50001/scale);
      }
    }
  }
});
import {wallShell} from './shader-warmup.js';

test('static facade streams save space and retain their decoded values',()=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-935,2,2686,42,1,0],3));
  g.setAttribute('normal',new T.Float32BufferAttribute([-1,0,1,-.237,.32,.996],3));
  g.setAttribute('color',new T.Float32BufferAttribute([.00182,1,0,.9,.2,.613],3));
  g.setAttribute('finishType',new T.Float32BufferAttribute([23,255],1));
  g.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,0],2));
  g.setAttribute('edgeDistance27',new T.BufferAttribute(new Uint16Array(8),4));
  g.setAttribute('roomData',new T.Float32BufferAttribute([1,2,3,.3],2));
  g.attributes.color.name='paint';
  g.setIndex([0,1,0]);
  const original={...g.attributes},index=g.index;
  compactMobileAttributes(g);
  for(const [key,Type,scale] of [
    ['normal',Int16Array,32767],['color',Uint16Array,65535],
    ['finishType',Uint8Array,1],['uv',Uint8Array,1]
  ]){
    const a=g.getAttribute(key),b=original[key];
    assert.ok(a.array instanceof Type);
    assert.equal(a.normalized,scale!==1);
    assert.equal(a.gpuType,T.FloatType);
    assert.equal(a.count,b.count);
    assert.equal(a.itemSize,b.itemSize);
    assert.equal(a.name,b.name);
    assert.ok(a.array.byteLength<=b.array.byteLength/2);
    for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++){
      const error=Math.abs(a.getComponent(i,j)-b.getComponent(i,j));
      assert.ok(error<=(scale===1?0:.5/scale+1e-12),key+' error '+error);
    }
  }
  for(const k of ['position','edgeDistance27','roomData'])assert.equal(g.attributes[k],original[k]);
  assert.equal(g.index,index);
  const packed={...g.attributes};
  compactMobileAttributes(g);
  for(const key in packed)assert.equal(g.attributes[key],packed[key]);
});

test('keep the entire original stream if any value cannot be represented',()=>{
  for(const [key,size,values] of [
    ['finishType',1,[.5,-1,256]],['uv',2,[.125,-414,482]],
    ['color',3,[-.001,1.01]],['normal',3,[-1.01,1.01]]
  ])for(const value of [...values,NaN,Infinity,-Infinity]){
    const g=new T.BufferGeometry();
    const a=new T.BufferAttribute(new Float32Array(size*2),size);
    a.array[a.array.length-1]=value;
    g.setAttribute(key,a);
    compactMobileAttributes(g);
    assert.equal(g.getAttribute(key),a);
  }
});

test('leave dynamic, instanced, interleaved and nonstandard formats intact',()=>{
  const g=new T.BufferGeometry();
  g.setAttribute('normal',new T.BufferAttribute(new Float32Array(3),3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('color',new T.InstancedBufferAttribute(new Float32Array(3),3));
  g.setAttribute('uv',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Float32Array(4),4),2,0));
  g.setAttribute('finishType',new T.Float32BufferAttribute([4,1],2));
  const old={...g.attributes};
  compactMobileAttributes(g);
  for(const k in old)assert.equal(g.getAttribute(k),old[k]);
});

test('far wall compaction copies normalized mobile attributes without a second quantization',()=>{
  const pos=[],idx=[];
  for(let i=0;i<800;i++){
    const n=i*4,w=i===799?2:.01;
    pos.push(i,0,0,i+w,0,0,i+w,1,0,i,1,0);
    idx.push(n,n+1,n+2,n,n+2,n+3);
  }
  const g=new T.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(pos.length).fill(.19),3));
  g.setAttribute('finishType',new T.BufferAttribute(new Float32Array(pos.length/3),1));
  g.computeVertexNormals();
  compactMobileAttributes(g);
  const shell=wallShell(g);
  assert.equal(shell.attributes.position.count,4);
  for(const k of ['normal','color']){
    const a=shell.attributes[k],b=g.attributes[k];
    assert.equal(a.normalized,true);
    assert.deepEqual(a.array,b.array.slice(-12));
  }
});
