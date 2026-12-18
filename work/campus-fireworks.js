import * as T from 'three';
import {canWalk,footHeight} from './simulation.js';

// A purely decorative comet. No scene raycasts, player hits, forces or world edits.
const palettes=[
  [0xffaf38,0xff5522,0xffed9d],
  [0x35f7f4,0x268cff,0xc5fff8],
  [0xff518b,0x9854ff,0xffce8d]
].map(row=>row.map(hex=>new T.Color(hex)));
const white=new T.Color(0xfff5d5);
const MAX=16, PER=640;
// Bright, striped festival decoration. All copies reuse the same meshes.
function festivalRocket(){
  const group=new T.Group();
  const red=new T.MeshBasicMaterial({color:0xff344f});
  const cream=new T.MeshBasicMaterial({color:0xfff1c3});
  const gold=new T.MeshBasicMaterial({color:0xffb224});
  function part(geometry,material,y){
    const mesh=new T.Mesh(geometry,material);mesh.position.y=y;group.add(mesh);return mesh;
  }
  part(new T.CylinderGeometry(.137,.137,.54,16),cream,0);
  part(new T.ConeGeometry(.21,.34,16),red,.44);
  for(const y of [-.22,0,.22])part(new T.CylinderGeometry(.14,.14,.083,16),red,y);
  const bell=new T.TorusGeometry(.182,.026,8,20);
  part(bell,gold,.27).rotation.x=Math.PI/2;
  const ribbon=new T.SphereGeometry(1,8,6);
  for(const side of [-1,1]){
    const curl=part(ribbon,gold,-.23);
    curl.scale.set(.08,.22,.054);curl.position.x=.18*side;curl.rotation.z=side*.62;
  }
  return group;
}
const up=new T.Vector3(0,1,0);
export function campusFireworks(scene,sound){
  const active=[],pool=[];
  let template;
  function recycle(f){
    if(!f.rocket)return;
    scene.remove(f.rocket);pool.push(f.rocket);f.rocket=null;
  }
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(MAX*PER*3),3).setUsage(T.DynamicDrawUsage);
  const tint=new T.BufferAttribute(new Float32Array(MAX*PER*3),3).setUsage(T.DynamicDrawUsage);
  const size=new T.BufferAttribute(new Float32Array(MAX*PER),1).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);geo.setAttribute('tint',tint);geo.setAttribute('radius',size);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{height:{value:800}},
    vertexShader:`
      attribute vec3 tint;attribute float radius; uniform float height;
      varying vec3 light;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(height*radius/max(.25,-p.z),1.5,180.);
        light=tint;
      }`,
    fragmentShader:`
      varying vec3 light;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        if(r>1.)discard;
        float falloff=(exp(-12.*r)+.16*exp(-3.*r))*(1.-r);
        gl_FragColor=vec4(light,falloff);
        #include <colorspace_fragment>
      }`
  });
  const sparks=new T.Points(geo,material);
  sparks.frustumCulled=false;sparks.visible=false;sparks.renderOrder=20;
  scene.add(sparks);
  function spawn({x,y,z,yaw,pitch,seq},start){
    const origin=new T.Vector3(x,y+1.34,z);
    const angle=Math.max(-.8,Math.min(.98,pitch+.085));
    const dir=new T.Vector3(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle));
    const end=origin.clone();
    // End the ribbon a little before a paving surface or building footprint.
    let length=0;
    for(let i=1;i<=48;i++){
      const step=i*.5,px=x+dir.x*step,pz=z+dir.z*step;
      if(!canWalk([px,pz],true)||origin.y+dir.y*step<footHeight(px,pz)+.15)break;
      length=step;
    }
    end.addScaledVector(dir,length);
    const scale=Math.min(1,Math.max(.21,length/12));
    if(active.length===MAX)recycle(active.shift());
    active.push({origin,end,dir,start,scale,flight:.12+.02*length,colors:palettes[(seq-1)%3],seed:seq*2.41});
  }
  let n=0;
  function dot(x,y,z,color,diameter,intensity){
    pos.setXYZ(n,x,y,z);tint.setXYZ(n,color.r*intensity,color.g*intensity,color.b*intensity);
    size.setX(n++,diameter);
  }
  function draw(now,camera,height){
    n=0;
    material.uniforms.height.value=height*.5*camera.projectionMatrix.elements[5];
    for(let k=active.length-1;k>=0;k--){
      const {origin:o,end:e,start,flight,colors:c,scale:s,seed}=active[k];
      const age=now-start,t=age-flight;
      const f=active[k];
      if(t>=0)recycle(f);
      if(t>=1.55){active.splice(k,1);continue;}
      if(age<0||camera.position.distanceToSquared(e)>220*220){recycle(f);continue;}
      if(!f.sounded){
        f.sounded=true;
        sound?.firework(o,e,flight,age,camera);
      }
      if(t<0){
        if(!f.rocket){
          template??=festivalRocket();
          f.rocket=pool.pop()||template.clone();
          scene.add(f.rocket);
        }
        f.rocket.position.lerpVectors(o,e,age/flight);
        f.rocket.quaternion.setFromUnitVectors(up,f.dir);
        f.rocket.rotateY(age*14);
        f.rocket.scale.setScalar(s*Math.min(1,age*15));
      }
      // Double spiral, white-hot core and a fading trail.
      for(let i=0;i<52;i++){
        const u=(age-i*.006)/flight-.014;
        if(u<0||u>1)continue;
        const a=i/52,w=1-a,theta=i*.44+age*12;
        const x=o.x+(e.x-o.x)*u,y=o.y+(e.y-o.y)*u,z=o.z+(e.z-o.z)*u;
        dot(x,y,z,i<6?white:c[0],(.22+.38*w)*s,w*2.1);
        for(const sign of [-1,1])dot(x+sign*Math.cos(theta)*.16*s,y+sign*Math.sin(theta)*.16*s,z,c[1],.21*s,w*2);
        if(i===0)dot(x,y,z,c[0],1.7*s,1.8);
      }
      if(t<0)continue;
      const fade=Math.max(0,1-t/1.55),flash=Math.exp(-t*6.5);
      dot(e.x,e.y,e.z,c[0],(10+t*7)*s,flash*5);
      dot(e.x,e.y,e.z,white,3.8*s,flash*7);
      // Soft overlapping lobes around the flash, then a hollow centre.
      for(let j=0;j<14;j++){
        const a=j*2.4+seed,r=s*(.32+3.2*t)*(1+.32*Math.sin(a*4.));
        dot(e.x+r*Math.cos(a),e.y+r*Math.sin(a)+t*s,e.z+r*Math.sin(a*2.),
            c[j%2],(2.2+3*t)*s,flash*1.8);
      }
      // A rising ring of embers, then long curved spark trails.
      if(t<.64)for(let j=0;j<88;j++){
        const a=j*Math.PI/44,r=s*(.4+4.1*(1-Math.exp(-t*4)));
        dot(e.x+r*Math.cos(a),e.y+s*t*.55,e.z+r*Math.sin(a),c[2],.34*s,(1-t/.64)*2);
      }
      for(let j=0;j<76;j++){
        const a=j*2.39996+seed,dy=(j+.5)/38-1,r=Math.sqrt(1-dy*dy);
        const speed=3.8+1.85*Math.sin(a*7.7);
        const shine=fade*(1.15+.45*Math.sin(37*t+a));
        for(let h=0;h<6;h++){
          const dt=t-h*.023;if(dt<0)continue;
          const d=s*speed*(1-Math.exp(-dt*2.5));
          dot(e.x+r*Math.cos(a)*d,e.y+d*dy+s*dt*(1.65-2.25*dt),e.z+r*Math.sin(a)*d,
            h?c[1]:c[j%3],s*(h?.36:.52)*(.4+.6*fade),shine*(h?1.6-h*.21:4.1));
        }
      }
    }
    sparks.visible=n>0;
    if(n){
      geo.setDrawRange(0,n);
      for(const attr of [pos,tint,size]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize);attr.needsUpdate=true;
      }
    }
  }
  return {spawn,draw,get count(){return active.length;}};
}
