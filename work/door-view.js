import * as T from 'three';

// Perspective through the entrance, with the eye expressed first in the
// source doorway frame, then in the destination frame. The oblique near
// plane discards the back of the facade even at an oblique approach.
export function doorView(renderer,outside,ground,phone){
  const eye=new T.PerspectiveCamera(),original=new T.PerspectiveCamera(),clip=new T.Plane(),normal=new T.Vector3();
  const coeff=new T.Vector4(),corner=new T.Vector4(),point=new T.Vector3();
  const surface=new T.Mesh(new T.PlaneGeometry(2.6,3.1),new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{picture:{value:null}},
    vertexShader:'varying vec4 projected;void main(){projected=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=projected;}',
    fragmentShader:`uniform sampler2D picture;
      varying vec4 projected;
      void main(){
        gl_FragColor=texture2D(picture,.5+.5*projected.xy/projected.w);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  surface.name='Doorway view';surface.renderOrder=1;
  const surround=new T.Group(),trim=new T.MeshStandardMaterial({color:0x37464b,roughness:.48,metalness:.35});
  for(const s of [-1,0,1]){
    const bar=new T.Mesh(new T.BoxGeometry(s?.105:2.82,s?3.12:.11,.13),trim);
    bar.position.set(1.35*s,s?1.55:3.15,0);surround.add(bar);
  }
  let target,oldKey='',last=0;
  function hide(){
    surface.removeFromParent();surround.removeFromParent();
    target?.dispose();target=null;surface.material.uniforms.picture.value=null;oldKey='';
  }
  function paint(doors,drone,player,camera,now,renderCampus){
    const room=doors.room,peek=doors.preview,d=room?doors.activeDoor:peek?.d;
    if(!drone.active||!d){if(target||surface.parent)hide();return}
    const [x,z,h]=d.room.spawn,yaw=d.yaw;
    const a=d.from[0]+Math.sin(yaw)*.52,b=d.from[1]+Math.cos(yaw)*.52;
    const base=ground(a,b),dest=room?outside:peek.model.scene,src=room?room.scene:outside;
    const sx=room?x:a,sz=room?z:b,angle=room?h+Math.PI:yaw;
    const tx=room?a:x,tz=room?b:z,turn=room?yaw+Math.PI:h;
    const [px,pz]=room?room.at:player.p;
    const depth=(px-sx)*Math.sin(angle)+(pz-sz)*Math.cos(angle);
    const side=(px-sx)*Math.cos(angle)-(pz-sz)*Math.sin(angle);
    const dx=tx+Math.cos(turn)*side+Math.sin(turn)*depth;
    const dz=tz-Math.sin(turn)*side+Math.cos(turn)*depth;
    if(surface.parent!==src){
      surface.removeFromParent();surround.removeFromParent();src.add(surface);
      if(room)src.add(surround);
      oldKey='';
    }
    surround.position.set(sx,room?0:base,sz);surround.rotation.y=angle;
    surface.position.copy(surround.position);surface.position.y+=1.55;
    // Leave the jamb in place. Only the screen-projected image has to
    // clear the lens while the eye is crossing the last few centimetres.
    const clearance=Math.max(0,.16+depth);
    surface.position.x+=clearance*Math.sin(angle);
    surface.position.z+=clearance*Math.cos(angle);
    surface.rotation.y=angle;
    const range=Math.hypot(side,depth);
    const facing=Math.cos(player.yaw-angle)*(-depth)-Math.sin(player.yaw-angle)*side;
    surface.visible=depth<0&&range<19;
    if(!surface.visible||facing< -1.5||range>11&&facing<range*.35){surface.visible=false;return}
    if(!target){
      const w=phone?448:896;
      target=new T.WebGLRenderTarget(w,Math.round(w/Math.max(.88,camera.aspect)));
      surface.material.uniforms.picture.value=target.texture;
    }
    // Only draw a second view for a visible opening. Hold a distant
    // thumbnail between frames but track every frame for the crossing.
    const key=[room?'out':'in',d.room.id,dx,dz,drone.height,player.pitch,player.yaw,camera.aspect].join('|');
    if(oldKey&&(oldKey===key&&now-last<350||range>4&&now-last<(phone?120:56)))return;
    oldKey=key;last=now;
    eye.position.set(dx,drone.height+(room?base:0),dz);
    eye.rotation.set(player.pitch,player.yaw+turn-angle-Math.PI,0,'YXZ');
    eye.fov=camera.fov;eye.aspect=camera.aspect;eye.near=.035;eye.far=room?4500:320;
    eye.updateProjectionMatrix();eye.updateMatrixWorld();
    normal.set(Math.sin(turn),0,Math.cos(turn));point.set(tx,0,tz).addScaledVector(normal,.025);
    clip.setFromNormalAndCoplanarPoint(normal,point).applyMatrix4(eye.matrixWorldInverse);
    coeff.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
    corner.set(Math.sign(coeff.x),Math.sign(coeff.y),1,1).applyMatrix4(eye.projectionMatrixInverse);
    const dot=coeff.dot(corner);
    if(dot<.001){surface.visible=false;return}
    coeff.multiplyScalar(2/dot);
    const m=eye.projectionMatrix.elements;
    m[2]=coeff.x;m[6]=coeff.y;m[10]=coeff.z+1;m[14]=coeff.w;
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const previous=renderer.getRenderTarget(),shadow=renderer.shadowMap;
    const auto=shadow.autoUpdate,update=shadow.needsUpdate;
    try{
      // Preserve the campus shader variants. Disabling the shadow feature
      // would recompile the entire visible district on the first look back.
      if(room){shadow.autoUpdate=false;shadow.needsUpdate=false}
      renderer.setRenderTarget(target);
      if(room){
        original.copy(camera,false);
        try{
          camera.copy(eye,false);
          // Use normal cell culling and the warm campus programs for the
          // reverse view, rather than submitting every building on campus.
          renderCampus(camera,0,now*.001,null,false,0,true);
        }finally{camera.copy(original,false)}
      }else renderer.render(dest,eye);
    }finally{
      renderer.setRenderTarget(previous);shadow.autoUpdate=auto;shadow.needsUpdate=update;
    }
  }
  return {paint,hide};
}
