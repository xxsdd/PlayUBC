import * as T from 'three';
import {footHeight as ground} from './simulation.js';

// Reuse a single alpha falloff under the rider. Contact occlusion remains in
// diffuse light, where a directional shadow is naturally absent.
export function playerContact(scene,walker){
  const pixels=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
    const x=((i%64)-31.5)/32,y=(Math.floor(i/64)-31.5)/32;
    pixels.set([255,255,255,Math.round(255*Math.max(0,1-x*x-y*y)**3)],4*i);
  }
  const tex=new T.DataTexture(pixels,64,64);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  const surface=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const marks=[.20,.52,.52].map(opacity=>{
    const mark=new T.Mesh(surface,new T.MeshBasicMaterial({map:tex,color:0x080e15,transparent:true,
      opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    mark.visible=false;scene.add(mark);return mark;
  });
  const feet=walker.group.children.filter(m=>m.name==='trainer');
  function place(mark,x,z,yaw,width,length,opacity){
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    const slope=(a,b)=>ground(x+a*.5,z+b*.5)-ground(x-a*.5,z-b*.5);
    // Contact should sit on the new paving instead of beneath the stone surface.
    const u=.882948*x-.469472*z,v=.469472*x+.882948*z;
    const south=u> -532&&u< -339&&((v>221&&v<552)||(v> -31&&v<80));
    const y=south?(u> -421&&v>244&&v<357?.139:.051):.019;
    mark.position.set(x,ground(x,z)+y,z);
    mark.rotation.set(-Math.atan(slope(sin,cos)),yaw,Math.atan(slope(cos,-sin)),'YXZ');
    mark.scale.set(width,1,length);mark.material.opacity=opacity;
  }
  return (player,visible)=>{
    for(const m of marks)m.visible=visible;
    if(!visible)return;
    const {p:[x,z],yaw}=player,walk=player.mode==='walk',sin=Math.sin(yaw),cos=Math.cos(yaw);
    if(player.mode==='horse'){
      const h=player.jumpHeight||0;
      place(marks[0],x,z,yaw,1.72+h*.28,3.48+h*.24,.39/(1+h));
      marks[1].visible=marks[2].visible=false;return;
    }
    if(player.mode==='ferrari'){
      place(marks[0],x,z,yaw,3.15,6.42,.66);
      for(const sign of [-1,1])place(marks[sign<0?1:2],x+1.24*sign*sin,z+1.24*sign*cos,yaw,2.76,1.25,.44);
      return;
    }
    place(marks[0],x,z,yaw,walk?1.17:1.36,walk?1.43:2.65,.205);
    for(let i=0;i<2;i++){
      const shoe=feet[i].position,d=walk?shoe.z+.05:(i?.68:-.64),u=walk?shoe.x:0;
      const height=(walk?Math.max(0,shoe.y-.094):0)+(player.jumpHeight||0);
      place(marks[i+1],x+d*sin+u*cos,z+d*cos-u*sin,yaw,
        (walk?.37:.31)+height,walk?.63:.69,.53/(1+height*13));
    }
  };
}
