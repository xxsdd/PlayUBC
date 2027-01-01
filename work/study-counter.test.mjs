import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {GLTFLoader} from './scene-loader.js';
import {addStudyDetails} from './study-details.js';

const batch=()=>({positions:[],colors:[],indices:[],uv:[]});
const mesh=(data,material,name)=>Object.assign(new T.Mesh(undefined,material),{name,userData:data});

test('service counters use the existing desks, clear circulation aisles and batch all signs',async t=>{
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
  t.after(()=>{delete globalThis.self;delete globalThis.createImageBitmap;delete globalThis.document});
  for(const id of ['allard-law','lsc-concourse']){
    const bytes=Uint8Array.from(readFileSync(new URL('../scenes/'+id+'/room.glb',import.meta.url)));
    const {scene}=await new GLTFLoader().parseAsync(bytes.buffer,'');
    const n=scene.children.length,law=id==='allard-law';
    const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
    const desks=law?[[-2.435,-3.13,1.097],[-2.375,1.58,1.097]]:[[-3.165,6.414,1.11],[-7.74,5.937,1.11]];
    for(const [x,z,h] of desks){
      ray.ray.origin.set(x,h+.08,z);
      assert.ok(Math.abs(ray.intersectObject(scene)[0].point.y-h)<.001);
    }
    const context={fillRect(){},fillText(){},setTransform(){},resetTransform(){}};
    globalThis.document={createElement:()=>({getContext:()=>context})};
    addStudyDetails({id},scene,batch,mesh);
    delete globalThis.document;
    const items=scene.children.slice(n);
    assert.equal(items.length,3);
    const signs=scene.getObjectByName('Counter inlays');
    assert.equal(signs.userData.uv.length/2,signs.userData.positions.length/3);
    assert.ok(signs.userData.uv.every(a=>a>=0&&a<=1));
    assert.ok(items.reduce((sum,o)=>sum+o.userData.indices.length/3,0)<(law?3500:800));
    for(const {userData:{positions:p,indices,colors},material} of items){
      assert.ok(indices.every(i=>i>=0&&i<p.length/3));
      assert.equal(colors.length,(material.transparent?4:3)*p.length/3);
      assert.ok(p.every(Number.isFinite));
      for(let i=0;i<p.length;i+=3){
        const [x,z]=[p[i],p[i+2]];
        if(law){
          if(z<2.15)assert.ok(x< -1.8||x>.11,'keep staff aisle open');
          if(x>0)assert.ok(z> -2.2&&z<.91,'clear both doors');
        }else assert.ok(x>=-8.18&&x<=-2.58&&z>=5.59&&z<=7.09,'stay in café footprint');
      }
    }
    const replacement=new T.Group();
    addStudyDetails({id},replacement,batch,mesh);
    assert.equal(replacement.children.length,0);
  }
});
