import * as T from 'three';
import {facadeLights,campusShell} from './entry-glazing.js';

// One projection for the entire bank of glass. Drawing a texture in local
// UV coordinates here would repeat the furniture in every separate pane.
export function openingGeometry(id,reverse){
  const p=[],g=[],frame=[],indices=[];
  for(const [l,r,b,t,n=1,offset=0] of [[-1.31,1.31,-.035,3.11],...facadeLights(id,reverse)]){
    const i=p.length/3,z=i?offset+.032:0;
    p.push(l,b,z, r,b,z, r,t,z, l,t,z);
    indices.push(i,i+1,i+2,i,i+2,i+3);
    // The same number and spacing of mullions as frameLights. Track
    // distances to the channels in metres, independent of camera zoom.
    for(let j=0;j<4;j++){
      g.push(i?1:0);
      frame.push(j===1||j===2?n:0,(r-l)/n,j<2?0:t-b,j<2?t-b:0);
    }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geom.setAttribute('pane',new T.Float32BufferAttribute(g,1));
  geom.setAttribute('channel',new T.Float32BufferAttribute(frame,4));
  geom.setIndex(indices);
  return geom;
}

// The campus buildings have closed backs, including opaque night windows.
// Exclude just the host from this eye, even when cell culling updates
// visibility. Keep nearby buildings, trees and the real ground in place.
function shellMeshes(scene,id){
  const prefix=campusShell(id)+'/',list=[];
  scene.traverse(o=>{
    if(o.name==='Entry / '+id){
      o.traverse(m=>{if(m.isMesh)list.push([m,m.layers.mask])});
    }
    if(!o.isMesh)return;
    if(o.name.startsWith(prefix)||
      (id==='ikb-chapman'&&/^(Library masonry\/|Irving K. Barber Learning Centre )/.test(o.name))||
      (id==='koerner-library'&&/^(Walter C\. Koerner Library |Koerner )/.test(o.name)))
      list.push([o,o.layers.mask]);
  });
  return list;
}

// Perspective through the entrance, with the eye expressed first in the
// source doorway frame, then in the destination frame. The oblique near
// plane discards the back of the facade even at an oblique approach.
export function doorView(renderer,outside,ground,phone){
  const eye=new T.PerspectiveCamera(),original=new T.PerspectiveCamera(),clip=new T.Plane(),normal=new T.Vector3();
  const coeff=new T.Vector4(),corner=new T.Vector4(),point=new T.Vector3();
  const bounds=new T.Matrix4(),frustum=new T.Frustum();
  const surface=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{picture:{value:null},entering:{value:0},exposure:{value:1},
      rows:{value:new T.Vector2(1,0)}},
    vertexShader:`attribute float pane;attribute vec4 channel;
      varying float glass;varying vec4 projected,frame;
      void main(){
        glass=pane;frame=channel;
        projected=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=projected;
      }`,
    fragmentShader:`uniform sampler2D picture;
      uniform float entering,exposure;
      uniform vec2 rows;
      varying vec4 projected,frame;
      varying float glass;
      void main(){
        vec2 uv=.5+.5*projected.xy/projected.w;
        uv.y=uv.y*rows.x+rows.y;
        gl_FragColor=texture2D(picture,uv);
        // Both the inexpensive direct pass and the finished room arrive
        // in linear light. At the sill neither needs a second tone curve.
        gl_FragColor.rgb*=exposure;
        // The present glass material supplies all reflected light. Only
        // slight absorption and the shadow of the gasket belong here.
        // Do not tint the walking lane or lift the blacks after dark.
        if(glass>.5){
          float jamb=abs(fract(frame.x+.5)-.5)*frame.y;
          float edge=min(jamb,min(frame.z,frame.w));
          gl_FragColor.rgb*=vec3(.96,.988,.981)*mix(.75,1.,smoothstep(.024,.112,edge));
        }
        // Values above one in the floating-point street target mark
        // finished room pixels (below zero is reserved for water).
        gl_FragColor.a=entering==2.?2.:1.;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  surface.name='Doorway view';surface.renderOrder=1;
  let target,oldKey='',last=0,layout='',shell=[],active=null,distant=false;
  // Far away most room pixels would be covered by the solid building.
  // Project every opening, including the recessed side bays. Use two
  // discrete heights with hysteresis, never resize on each camera move.
  function stripCentre(){
    const p=surface.geometry.attributes.position;
    bounds.multiply(surface.matrixWorld);
    let low=1,high=0;
    for(let i=0;i<p.count;i++){
      corner.set(p.getX(i),p.getY(i),p.getZ(i),1).applyMatrix4(bounds);
      if(corner.w<=.01)return -1;
      const y=.5+.5*corner.y/corner.w;
      low=Math.min(low,y);high=Math.max(high,y);
    }
    const half=surface.material.uniforms.rows.value.x>1;
    return high-low<(half?.46:.38)?(high+low)*.5:-1;
  }
  function hide(){
    surface.removeFromParent();
    active?.setCampus?.(null);active=null;shell=[];layout='';
    target?.dispose();target=null;surface.material.uniforms.picture.value=null;oldKey='';
  }
  function paint(doors,drone,player,camera,now,renderCampus,high=false,night=0){
    const room=doors.room,peek=doors.preview,d=room?doors.activeDoor:peek?.d;
    if(!d){if(target||surface.parent)hide();return}
    const [x,z,h]=d.room.spawn,yaw=d.yaw;
    const a=d.from[0]+Math.sin(yaw)*.52,b=d.from[1]+Math.cos(yaw)*.52;
    const base=ground(a,b),dest=room?outside:peek.model.scene,src=room?room.scene:outside;
    const sx=room?x:a,sz=room?z:b,angle=room?h+Math.PI:yaw;
    const tx=room?a:x,tz=room?b:z,turn=room?yaw+Math.PI:h;
    const walking=!room&&!drone.active;
    const [px,pz]=room?room.at:walking?[camera.position.x,camera.position.z]:player.p;
    if(walking)camera.getWorldDirection(point);
    const heading=walking?Math.atan2(point.x,point.z):player.yaw;
    const pitch=walking?Math.asin(point.y):player.pitch;
    const height=walking?camera.position.y-base:drone.active?drone.height:1.63;
    const fov=camera.fov;
    const depth=(px-sx)*Math.sin(angle)+(pz-sz)*Math.cos(angle);
    const side=(px-sx)*Math.cos(angle)-(pz-sz)*Math.sin(angle);
    const dx=tx+Math.cos(turn)*side+Math.sin(turn)*depth;
    const dz=tz-Math.sin(turn)*side+Math.cos(turn)*depth;
    const next=d.room.id+(room?'/in':'/out');
    if(surface.parent!==src||layout!==next){
      active?.setCampus?.(null);
      layout=next;active=room;
      shell=shellMeshes(outside,d.room.id);
      surface.material.uniforms.entering.value=room?0:1;
      surface.geometry.dispose();surface.geometry=openingGeometry(d.room.id,!!room);
      surface.removeFromParent();src.add(surface);
      oldKey='';
    }
    surface.position.set(sx,room?0:base,sz);
    // Leave the jamb in place. Only the screen-projected image has to
    // clear the lens while the eye is crossing the last few centimetres.
    const clearance=Math.max(0,.16+depth);
    surface.position.x+=clearance*Math.sin(angle);
    surface.position.z+=clearance*Math.cos(angle);
    surface.rotation.y=angle;
    const range=Math.hypot(side,depth);
    // Interpolate in exposure stops, using depth along the door normal.
    // Keep the last step at unity on either side of the threshold. An
    // oblique approach or a sidestep must not pump the room brightness.
    const shaded=['rec-north','fsc-atrium','pharm-atrium','moa-hall','chan-shun'].includes(d.room.id);
    const stops=(shaded?1.13:.64)+night*.46;
    const fade=T.MathUtils.smoothstep(-depth,.52,shaded?8.4:10.5);
    surface.material.uniforms.exposure.value=room?1:2**(-fade*stops);
    const facing=Math.cos(heading-angle)*(-depth)-Math.sin(heading-angle)*side;
    const windows=room?.glazed&&!phone;
    surface.visible=depth<=.001&&facing> -3&&(room||range<34);
    if(!room&&surface.visible){
      camera.updateMatrixWorld();
      surface.updateMatrixWorld();
      bounds.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      surface.visible=frustum.setFromProjectionMatrix(bounds).intersectsObject(surface);
    }
    if(!surface.visible&&!windows)return;
    if(!target){
      const hdr=!phone&&renderer.extensions?.has('EXT_color_buffer_float');
      target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType});
      surface.material.uniforms.picture.value=target.texture;
    }
    // Hysteresis prevents reallocating both lighting targets as the
    // user hovers near the resolution boundary. Keep the sill full size.
    distant=!room&&range>(distant?12:15);
    const width=phone?512:Math.min(distant?768:1536,Math.max(640,renderer.domElement?.width||1280));
    const through=high&&!room&&!phone&&peek.model.glazed&&range<16;
    // A live background shares the original campus lens and needs all rows.
    const centre=!room&&!through&&(distant||phone)?stripCentre():-1;
    const full=Math.max(1,Math.round(width/Math.max(phone?.59:.82,camera.aspect)));
    const rows=centre<0?full:Math.ceil(full*.5);
    const bottom=T.MathUtils.clamp(Math.round(centre*full-rows*.5),0,full-rows);
    if(windows)room.setCampus(target.texture);
    // Only draw a second view for a visible opening. Hold a distant
    // thumbnail between frames but track every frame for the crossing.
    const key=[layout,dx,dz,height,pitch,heading,camera.aspect,fov,width,high,night].join('|');
    const water=d.room.id==='ubc-aquatic'&&!room;
    if(oldKey&&target.width===width&&target.height===rows&&
      (oldKey===key&&now-last<(room?250:water?30:65)||range>6&&now-last<(phone?65:16)))return;
    target.setSize(width,rows);
    surface.material.uniforms.rows.value.set(full/rows,-bottom/rows);
    oldKey=key;last=now;
    eye.position.set(dx,height+(room?base:0),dz);
    eye.rotation.set(pitch,heading+turn-angle-Math.PI,0,'YXZ');
    eye.fov=fov;eye.aspect=camera.aspect;eye.near=.035;eye.far=room?Math.max(7500,camera.far):320;
    if(rows===full)eye.clearViewOffset();
    else eye.setViewOffset(full*camera.aspect,full,0,full-rows-bottom,full*camera.aspect,rows);
    eye.updateMatrixWorld();
    // Once inside, glazing can face every direction. A door near plane
    // would also cut away buildings and trees visible through side glass.
    const acrossDoor=room&&surface.visible&&Math.cos(heading-angle)>.32&&range<13;
    if(!room||!windows||acrossDoor){
      normal.set(Math.sin(turn),0,Math.cos(turn));point.set(tx,0,tz).addScaledVector(normal,.025);
      clip.setFromNormalAndCoplanarPoint(normal,point).applyMatrix4(eye.matrixWorldInverse);
      coeff.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant);
      corner.set(Math.sign(coeff.x),Math.sign(coeff.y),1,1).applyMatrix4(eye.projectionMatrixInverse);
      const dot=coeff.dot(corner);
      if(dot<.001){surface.visible=false;oldKey='';return}
      coeff.multiplyScalar(2/dot);
      const m=eye.projectionMatrix.elements;
      m[2]=coeff.x;m[6]=coeff.y;m[10]=coeff.z+1;m[14]=coeff.w;
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    }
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
          if(!acrossDoor)for(const [o] of shell)o.layers.mask=0;
          // Use normal cell culling and the warm campus programs for the
          // reverse view, rather than submitting every building on campus.
          renderCampus(camera,0,now*.001,null,false,0,true);
        }finally{
          for(const [o,mask] of shell)o.layers.mask=mask;
          camera.copy(original,false);
        }
      }else{
        const backdrop=through?()=>{
          // Reuse the same colour buffer for a view through both banks
          // of glass. Never submit the live window into its own texture.
          surface.visible=false;
          try{
            shadow.autoUpdate=false;shadow.needsUpdate=false;
            for(const [o] of shell)o.layers.mask=0;
            renderCampus(camera,0,now*.001,null,false,0,true);
          }finally{
            for(const [o,mask] of shell)o.layers.mask=mask;
            surface.visible=true;shadow.autoUpdate=auto;shadow.needsUpdate=update;
          }
        }:null;
        if(peek.model.preview){
          const graded=peek.model.preview(renderer,eye,backdrop,night);
          surface.material.uniforms.entering.value=graded?2:1;
        }else renderer.render(dest,eye);
      }
    }finally{
      renderer.setRenderTarget(previous);shadow.autoUpdate=auto;shadow.needsUpdate=update;
    }
  }
  return {paint,hide,get graded(){
    return surface.parent===outside&&surface.visible&&surface.material.uniforms.entering.value===2;
  }};
}
