import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {catalog} from '../tools/scenes.cjs';
import {campusShell,facadeLights,crossesGlazing} from './entry-glazing.js';
import {doorView,openingGeometry} from './door-view.js';

test('all public thresholds share one mirrored aperture, with no glass over the walking lane',()=>{
  const venues=catalog(false,'test');
  assert.equal(venues.length,16);
  for(const {id} of venues){
    assert.ok(campusShell(id),id);
    const outer=facadeLights(id),inner=facadeLights(id,true);
    assert.deepEqual(inner,outer.filter(a=>a.length===5).map(([l,r,b,t,n])=>[-r,-l,b,t,n]));
    assert.equal(crossesGlazing(outer,.97,-.6,0,1,1.65),false,id);
    assert.equal(crossesGlazing(outer,0,-.6,0,1,2.91),false,id);
    const geometry=openingGeometry(id,false);
    assert.equal(geometry.index.count,6*(1+outer.length),id);
    assert.equal(geometry.attributes.pane.getX(0),0);
    for(const [i,[l,r,b,t,n,d=0]] of outer.entries()){
      assert.ok(n>0&&r>l&&t>b,id);
      assert.ok(b>3.1||l>1.3||r< -1.3,id);
      const h=(b+t)/2,mid=(l+r)/2;
      assert.equal(crossesGlazing(outer,mid-.4,d-1,.8,2,h),true,id);
      assert.equal(crossesGlazing(outer,mid,d+1,0,-2,h),true,id);
      assert.equal(geometry.attributes.pane.getX(4*i+4),1,id);
    }
    geometry.dispose();
  }
});

function setup(){
  const room={id:'rec-north',spawn:[5,-2,Math.PI/2]},d={from:[9,2],yaw:0,room};
  const campus=new T.Scene(),host=new T.Mesh(),neighbour=new T.Mesh();
  host.name='VBL10441/wall';host.layers.enable(2);neighbour.name='VBL10067/wall';
  campus.add(host,neighbour);
  const camera=new T.PerspectiveCamera(63,16/9,.13,7500);
  camera.position.set(10,4,0);camera.rotation.y=Math.PI;
  let current=null;
  const renderer={shadowMap:{autoUpdate:true,needsUpdate:true},
    getRenderTarget:()=>current,setRenderTarget:t=>current=t};
  const view=doorView(renderer,campus,()=>2,false);
  return {room,d,campus,host,neighbour,camera,renderer,view};
}

test('walk preview follows the actual chase lens, restores the shell and skips offscreen work',()=>{
  const {d,host,neighbour,campus,camera,renderer,view}=setup();
  let frames=0;
  const doors={preview:{d,model:{scene:new T.Scene(),glazed:true,preview(r,eye,through){
    frames++;
    assert.equal(typeof through,'function');
    through();
    assert.equal(host.layers.mask,5);
    assert.ok(eye.position.distanceTo(new T.Vector3(2.48,2,-3))<1e-6);
  }}}};
  const paint=now=>view.paint(doors,{active:false},{p:[9,1]},camera,now,()=>{
    assert.equal(host.layers.mask,0);assert.equal(neighbour.layers.mask,1);
    assert.equal(campus.getObjectByName('Doorway view').visible,false);
  },true);
  paint(10);
  camera.position.z=-10;camera.rotation.y=0;
  paint(110);
  assert.equal(frames,1);assert.equal(renderer.getRenderTarget(),null);
  view.hide();
});

test('a graded view reaches full brightness at the sill without repeated resizing',()=>{
  const {d,campus,camera,view}=setup();
  let clock=0,night=0;
  const model={scene:new T.Scene(),preview(r,eye,through,n){assert.equal(n,night);return true}};
  const draw=distance=>{
    camera.position.set(9,4,2.52-distance);
    view.paint({preview:{d,model}},{active:false},{},camera,clock+=100,()=>{},true,night);
    assert.equal(view.graded,true);
    return campus.getObjectByName('Doorway view').material.uniforms;
  };
  const far=draw(17),day=far.exposure.value;
  assert.equal(far.picture.value.image.width,768);
  night=1;
  assert.ok(draw(13).exposure.value<day);
  assert.equal(far.picture.value.image.width,768);
  assert.equal(draw(10).picture.value.image.width,1280);
  assert.equal(draw(14).picture.value.image.width,1280);
  assert.equal(draw(.04).exposure.value,1);
  for(night of [0,.5,1]){
    let last=draw(.5).exposure.value;
    assert.equal(last,1);
    for(let i=6;i<=90;i++){
      const exposure=draw(i*.1).exposure.value;
      assert.ok(exposure<=last&&exposure>0&&last-exposure<.025);
      last=exposure;
    }
  }
  view.hide();assert.equal(view.graded,false);
});

test('distant rooms use half the rows without moving the sightline or dropping the first near frame',()=>{
  const {d,campus,camera,view}=setup();
  const model={scene:new T.Scene(),preview(r,eye){
    const {rows,picture}=campus.getObjectByName('Doorway view').material.uniforms;
    const far=camera.position.z<-10;
    assert.equal(picture.value.image.height,far?216:720);
    // The room faces +X, the street faces +Z. Their rays must land
    // on the same display line after undoing the off-axis crop.
    const street=new T.Vector3(9,5,4.52).project(camera);
    const room=new T.Vector3(7,3,-2).project(eye);
    assert.ok(Math.abs((street.y*.5+.5)*rows.value.x+rows.value.y-(room.y*.5+.5))<1e-6);
    assert.equal(!!eye.view?.enabled,far);
    frames++;
  }};
  let frames=0;
  for(const distance of [18,8]){
    camera.position.set(9,4,2.52-distance);
    camera.rotation.set(.13,Math.PI,0,'YXZ');
    view.paint({preview:{d,model}},{active:false},{},camera,100+frames,()=>{});
  }
  assert.equal(frames,2);
  view.hide();
});

test('looking away from the door retains campus glazing, restores state on an interrupted pass and releases the texture',()=>{
  const {d,host,camera,renderer,view}=setup();
  let background;
  const room={glazed:true,scene:new T.Scene(),at:[15,-2],setCampus:t=>background=t};
  const save=camera.position.clone();
  const draw=(now,paint)=>view.paint({room,activeDoor:d},{active:true,height:2},
    {yaw:Math.PI/2,pitch:.06},camera,now,paint);
  assert.throws(()=>draw(0,eye=>{
    assert.ok(eye.far>6800);assert.equal(host.layers.mask,0);
    assert.ok(eye.position.distanceTo(new T.Vector3(9,4,12.52))<1e-5);
    throw Error('interrupted');
  }),/interrupted/);
  assert.equal(host.layers.mask,5);assert.equal(renderer.getRenderTarget(),null);
  assert.ok(renderer.shadowMap.autoUpdate&&renderer.shadowMap.needsUpdate);
  assert.ok(camera.position.equals(save));
  draw(400,()=>assert.equal(renderer.getRenderTarget().texture,background));
  assert.ok(background.isTexture);view.hide();
  assert.equal(background,null);assert.equal(room.scene.children.length,0);
});
