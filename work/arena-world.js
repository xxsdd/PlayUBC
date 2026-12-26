import * as T from 'three';
import {CENTER,WATCH,ECHO_TIME,edgePoint,WALLS,floorAt,echoOrigins} from './arena-rules.js';
import {arenaEffects} from './arena-effects.js';

const tau=2*Math.PI,[cx,cz]=CENTER;
const point=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
let bristles;
function paper(){
  if(!bristles){
    let seed=67;
    const fibres=Uint8Array.from({length:128*128},()=>((seed=Math.imul(16807,seed))>>>20)&255);
    bristles=new T.DataTexture(fibres,128,128,T.RedFormat);
    bristles.wrapS=bristles.wrapT=T.RepeatWrapping;
    bristles.generateMipmaps=true;bristles.minFilter=T.LinearMipmapLinearFilter;bristles.magFilter=T.LinearFilter;bristles.needsUpdate=true;
  }
  return bristles;
}
const surf=`
  varying vec2 st;
  varying vec3 world,normalW,wash;
  void main(){
    st=uv;
    vec4 p=vec4(position,1.);
    vec3 n=normal;
    #ifdef USE_INSTANCING_COLOR
      p=instanceMatrix*p;
      mat3 m=mat3(instanceMatrix);
      n=m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
      wash=vec3(p.y-instanceColor.x,p.x+.77*p.z-instanceColor.y,instanceColor.z);
    #endif
    normalW=mat3(modelMatrix)*n;
    world=(modelMatrix*p).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;
const preamble=`
  varying vec2 st;
  varying vec3 world,normalW;
  uniform float clock;
  float sq(float f){return f*f;}
  float stripe(float x,float w){float a=fwidth(x)*.75;return 1.-smoothstep(w-a,w+a+.0001,abs(x));}
  uniform sampler2D fibres;
  float grain(vec2 p){return texture2D(fibres,p).r-.5;}
  const vec3 ink=vec3(.009,.017,.018),gold=vec3(1.26,.76,.254),silk=vec3(1.11,1.02,.80),jade=vec3(.16,.61,.49);
  // Sweep with an uneven pressure profile, split bristles and a fine gilt edge.
  vec4 stroke(float u,float v,float weight){
    float y=v+.075*grain(vec2(u*.23,v*.034))+.09*sin(13.*u)+.045*sin(24.*u);
    float dry=grain(vec2(u*.12,y*.49))+.6*grain(vec2(u*.39,y*1.64));
    float w=.21+.12*sin(8.*u)+weight;
    float edge=y-w-.09*dry;
    float hit=1.-smoothstep(w-.065,w+.07,abs(y)-.115*dry);
    float tip=stripe(edge-.076,.021)+.74*stripe(y+w+.081+.1*dry,.012);
    vec3 col=mix(ink,silk,smoothstep(.02,.25,y-dry*.47+.13*sin(u*4.)));
    return vec4(mix(col,gold,min(1.,tip)),min(1.,hit+tip));
  }
  // Blend over the angular wrap so no radial joint sweeps across the ink.
  vec4 circleBrush(float a,float v,float pressure){
    float u=mod(a,6.2831853)-3.14159265;
    vec4 s=stroke(u,v,pressure);
    if(u<2.56)return s;
    return mix(s,stroke(u-6.2831853,v,pressure),smoothstep(2.56,3.14159265,u));
  }
  // Damped travelling pulse and fine interference fringe on struck surfaces.
  uniform vec4 strike;
  float shock(){
    float age=clock-strike.w;
    float d=length(world-strike.xyz);
    return (exp(-2.2*d)+1.8*exp(-52.*sq(d-5.8*age)))*exp(-4.8*max(0.,age));
  }`;
function screen(clock,shader,extra={},two=true){
  const mat=new T.ShaderMaterial({
    vertexShader:surf,fragmentShader:preamble+shader+'\n#include <colorspace_fragment>\n}',
    uniforms:{clock,fibres:{value:paper()},strike:{value:new T.Vector4(0,0,0,-1e7)},...extra},
    transparent:true,depthWrite:false,side:two?T.DoubleSide:T.FrontSide
  });
  mat.forceSinglePass=true;
  return mat;
}
function place(parent,geometry,material,order){
  const mesh=new T.Mesh(geometry,material);
  mesh.renderOrder=order;mesh.userData.noAutoCast=true;parent.add(mesh);
  return mesh;
}

// Continuous UV ribbons sampled at the same ground height as the walkers.
// Signed V packs the painted track and the rising field into one draw call.
function perimeter(parent,clock){
  const pos=[],uv=[],ix=[],n=540;
  for(const [r0,r1,h,v] of [[-.9,.55,0,-1],[0,0,2.8,1]]){
    for(let i=0;i<=n;i++){
      const a=i/n*tau,base=pos.length/3;
      for(let j=0;j<2;j++){
        const [x,z]=edgePoint(a,j?r1:r0);
        pos.push(x,floorAt(x,z)+.052+j*h,z);uv.push(i/n,j*v);
      }
      if(i<n)ix.push(base,base+1,base+2,base+1,base+3,base+2);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
  const material=screen(clock,`
    void main(){
      float u=st.x*31.41593-clock*.048;
      float swell=.5+.5*sin(u*3.-clock*.63);
      if(st.y<0.){
        float x=(-st.y-.59)*1.92;
        vec4 paint=circleBrush(u*2.,x,.13*swell);
        float sliver=stripe(x+.73+.18*cos(u*2.),.022)*swell;
        gl_FragColor=vec4(paint.rgb+sliver*gold,min(1.,paint.a+sliver));
      }else{
        float v=st.y;
        float wave=.3+.15*sin(5.*u)+.13*sin(8.*u-clock*.54);
        float q=(v-wave)*2.4;
        vec4 arc=circleBrush(u,q,-.036);
        float mist=exp(-6.6*v)*(.86+.68*grain(vec2(u*.98,v*.31-clock*.11)));
        float leaf=smoothstep(.39,.49,grain(vec2(u*1.7,v*.44-clock*.064)));
        float a=arc.a*swell*.59;
        gl_FragColor=vec4(mix(gold,arc.rgb,a),min(.94,mist+a+leaf*.86)*(1.-smoothstep(.2,.96,v)));
      }
    `);
  place(parent,geo,material,5);
}

// Paint three companion screens once, from distant dilute washes to dry
// near-black crags. Leave a valley of unpainted silk around the solar disk.
function scroll(index){
  const canvas=document.createElement('canvas');
  canvas.width=globalThis.__ubcMobile?512:1024;canvas.height=canvas.width/2;
  const g=canvas.getContext('2d');
  g.scale(canvas.width/1000,canvas.height/500);
  let seed=index+38;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sun=[665,325,580][index],sky=[138,124,174][index];
  g.fillStyle='#f6eed8';g.fillRect(0,0,1000,500);
  function stroke(path,colour,width){
    g.strokeStyle=colour;g.lineWidth=width;g.stroke(path);
  }
  const disk=new Path2D();disk.arc(sun,sky,51,0,tau);
  const gilding=g.createLinearGradient(0,sky-51,0,sky+51);
  gilding.addColorStop(0,'#c48d32');gilding.addColorStop(1,'#ffde83');
  g.fillStyle=gilding;g.fill(disk);
  const arc=new Path2D();arc.arc(sun,sky,64,-2.87,.52);
  stroke(arc,'#c9a668',1.6);
  for(let j=0;j<5;j++){
    const phase=random()*6,near=j>2;
    const path=new Path2D(),heights=[];
    for(let i=0;i<=500;i++){
      const x=i*2,u=sun>500?x:1000-x;
      const ridge=Math.sin(.014*x+phase)*18+Math.sin(.039*x-phase)*11+Math.sin(.078*x+phase)*6
        +Math.sin(.162*x+phase)*3+Math.sin(.33*x)*2;
      const peak=(centre,width)=>Math.exp(-(((u-centre)/width)**2));
      const y=204+j*53+ridge+random()*7
        -peak(163+41*j-index*39,131-index*20)*(j===2?225-index*15:82)
        -peak(322+phase*29,68)*(j===1?133:54)
        -peak(980-42*j,85)*(j===3?158+index*26:96)
        +peak(sun>500?sun:1000-sun,170)*52;
      heights.push(y);path.lineTo(x,y);
    }
    const colour=['#a8d1ba','#69b7a7','#298c86','#136269','#0b384a'][j];
    const wash=g.createLinearGradient(0,101+72*j,0,316+54*j);
    wash.addColorStop(0,colour);wash.addColorStop(1,j===4?'#092132':'#e1f0dc');
    g.fillStyle=wash;path.lineTo(1000,500);path.lineTo(0,500);g.fill(path);
    g.save();g.clip(path);
    // Receding rock folds, interrupted by the ridgeline. Ochre seams on lit faces.
    for(let k=0;k<2;k++){
      const marks=new Path2D();
      for(let i=3;i<498;i++){
        const x=2*i,y=heights[i],d=heights[i-3]-heights[i+3];
        if(k===0&&d<0||k&&d>0)continue;
        const len=random()*(k?37:111),r=4*Math.sin(x*.09+phase),w=(1+random()*3)*(k?.68:1);
        marks.moveTo(x,y);
        for(let u=1;u<9;u++){
          const t=u/8;
          marks.lineTo(x+r*Math.sin(t*4)+len*t*(k?.15:-.33)+random()*3,y+len*t);
        }
        marks.quadraticCurveTo(x+len*(k?.08:-.31),y+len*.7,x+w,y);marks.closePath();
      }
      g.fillStyle=k?'#fff3cf3d':'#0a24233b';g.fill(marks);
    }
    g.restore();
    if(j===2||j===4)stroke(path,'#e8c275',2);
    if(near){
      const pines=new Path2D();
      for(let i=10;i<490;i+=2+Math.floor(random()*9)){
        const x=i*2,y=heights[i]+4;
        const h=10+random()**3*(j===4?73:31);
        pines.moveTo(x,y-h);pines.lineTo(x,y);
        for(let a=1;a<13;a++){
          const u=x+(a%2?1:-1)*h*(.04+random()*.13)*a/12,v=y-h+a*h/18;
          pines.moveTo(x,v);pines.lineTo(u,v+h*.067);pines.lineTo(u+h*.035,v+h*.043);
        }
      }
      stroke(pines,j===4?'#172a2b':'#344e49',j===4?2:1.5);
    }
    // Feathered banks of low-lying mist. Stop before the near tree line.
    if(j<4)for(let i=0;i<12;i++){
      const x=random()*1000,y=176+j*59+random()*82;
      g.save();g.translate(x,y);g.scale(1,.06+random()*.17);
      const r=60+random()*184;
      const mist=g.createRadialGradient(0,0,0,0,0,r);
      mist.addColorStop(0,'#fff8e3b9');mist.addColorStop(1,'#fff8e300');
      g.fillStyle=mist;g.fillRect(-r,-r,2*r,2*r);g.restore();
    }
  }
  for(let i=0;i<7;i++){
    const x=sun+(sun>500?-1:1)*(58+i*26),y=sky-14-i*7+random()*24,w=4+random()*10;
    const wing=new Path2D();
    wing.moveTo(x-w,y-w*.6);wing.quadraticCurveTo(x-w*.25,y-w*.64,x,y);
    wing.quadraticCurveTo(x+w*.41,y-w*.42,x+w,y-w*.34);
    wing.lineTo(x,y+2);g.fillStyle='#222b2a';g.fill(wing);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}

function bunkers(parent,clock){
  const box=new T.BoxGeometry(),parts=[];
  for(let i=0;i<16;i++)box.attributes.uv.setX(i,0);
  const art=[0,1,2].map(scroll);
  const walls=WALLS.map((b,index)=>{
    const w=Math.max(b.w,b.d),thickness=Math.min(b.w,b.d),h=b.h+.18;
    const mat=screen(clock,`
      uniform vec2 metres;
      uniform sampler2D scenes;
      uniform float mirror;
      void main(){
        vec2 m=st*metres;
        float end=min(m.x,metres.x-m.x),cap=min(m.y,metres.y-m.y);
        float edge=min(end,cap);
        vec2 v=vec2(mix(st.x,1.-st.x,mirror),st.y);
        float rough=grain(v*vec2(17.,6.));
        vec3 art=texture2D(scenes,v+rough*.0021).rgb;
        art*=.93+rough*.21+.09*grain(m*vec2(.36,.08));
        float frame=min(end-.21,cap-.085);
        vec3 col=mix(ink,art,smoothstep(0.,.004,frame));
        float seam=stripe(frame-.018,.011)+stripe(frame-.049,.003);
        col=mix(col,gold,clamp(seam*.78,0.,1.))+shock()*gold;
        gl_FragColor=vec4(col,1.);
      `,{metres:{value:new T.Vector2(w,h)},scenes:{value:art[index%3]},mirror:{value:index>=3?1:0}},false);
    mat.transparent=false;mat.depthWrite=true;
    const panel=place(parent,box,mat,7);
    panel.position.set(b.x,floorAt(b.x,b.z)+b.h-h*.5,b.z);
    panel.rotation.y=b.d>b.w?Math.PI/2:0;
    panel.scale.set(w,h,thickness);panel.updateMatrix();
    function part(x,y,z,a,d,r,color){
      const p=point(x,y,z).applyQuaternion(panel.quaternion).add(panel.position);
      parts.push([new T.Matrix4().compose(p,panel.quaternion,point(a,d,r)),new T.Color(color)]);
    }
    // Lacquer posts and gilt ferrules remain readable from the narrow side.
    for(const k of [-1,1]){
      const x=k*(w/2-.108);
      part(x,0,0,.216,h,thickness+.018,0x202423);
      part(x,-h/2+.28,0,.32,.56,thickness+.1,0x262822);
      part(x,h/2-.23,0,.244,.46,thickness+.045,0x282622);
      part(x,h/2-.045,0,.25,.073,thickness+.055,0xe9bd75);
      part(x,-h/2+.56,0,.334,.035,thickness+.108,0xbd9151);
      for(const side of [-1,1]){
        const z=side*(thickness/2+.015);
        part(x,0,z,.021,h-.22,.012,0xb59960);
        part(x,h/2-.31,z*1.06,.15,.145,.016,0x26af9c);
      }
    }
    return mat.uniforms.strike.value;
  });
  const trim=new T.InstancedMesh(box,new T.MeshBasicMaterial(),parts.length);
  parts.forEach(([m,col],i)=>{trim.setMatrixAt(i,m);trim.setColorAt(i,col)});
  parent.add(trim);
  return (p,time)=>{
    for(let i=0;i<WALLS.length;i++){
      const {x,z,w,d,h}=WALLS[i];
      if(Math.abs(p[0]-x)<w*.5+.12&&Math.abs(p[2]-z)<d*.5+.12&&p[1]<floorAt(x,z)+h+.18)
        walls[i].set(...p,time);
    }
  };
}

function guards(parent,clock){
  const geo=new T.SphereGeometry(1,32,21,Math.PI/12,Math.PI*5/6,.22,Math.PI-.44);
  const meshes=[];
  return (fighters,id,third,events,roots)=>{
    let n=0;
    for(const key in fighters){
      const f=fighters[key],armed=f.shield;
      if(!f.hp||!armed&&f.protect<=clock.value)continue;
      if(n>=32)break;
      if(!meshes[n]){
        const mat=screen(clock,`
          uniform float view,ward;
          void main(){
            float fres=1.-abs(dot(normalize(cameraPosition-world),normalize(normalW)));
            vec2 s=st-.5;
            float a=atan(s.y,s.x)-clock*.58;
            float r=length(s);
            float edge=max(abs(s.x),abs(s.y));
            float pressure=.5+.5*sin(2.*a+.8);
            vec4 band=circleBrush(a,(r-.35)*5.8,.065+.15*pressure);
            float arc=stripe(r-.286-.07*cos(a*3.+.56),.006)*pressure;
            float wave=shock();
            float rim=max(smoothstep(.45,.498,edge),pow(fres,3.));
            vec3 col=mix(jade,mix(jade*.49,band.rgb,.54),band.a);
            col=mix(col,mix(gold,silk,ward),max(rim,arc))+gold*wave;
            float alpha=.075+.9*band.a*(.37+.63*pressure)+rim+.67*arc+.36*wave;
            gl_FragColor=vec4(col,min(.96,alpha)*view);
          `,{view:{value:1},ward:{value:0}});
        meshes.push(place(parent,geo,mat,13));
      }
      const mesh=meshes[n++],u=mesh.material.uniforms;
      mesh.visible=true;
      const root=roots?.get(key),fromEyes=key===id&&(!third||!root?.visible);
      u.ward.value=armed?0:1;u.view.value=(fromEyes?.32:1)*(armed?1:.49);
      const p=root?.visible?root.position:f;
      mesh.position.set(p.x,p.y+1.02,p.z);mesh.rotation.y=f.yaw;mesh.scale.set(1.13,1.34,1.13);
      const hit=u.strike.value;hit.w=-1e7;
      for(const e of events)if(e.kind==='block'&&e.target===key){
        hit.set(f.x+Math.sin(f.yaw)*1.13,f.y+1.1,f.z+Math.cos(f.yaw)*1.13,e.time);
      }
    }
    for(;n<meshes.length;n++)meshes[n].visible=false;
  };
}

// Reuse the campus student's actual articulated mesh parts and instance each
// across active decoys. No copied textures, skeletons, nametags or shadows.
function doubles(parent,clock){
  const parts=new Map(),pose=new T.Object3D(),inverse=new T.Matrix4(),matrix=new T.Matrix4();
  const anchor=new T.Color();
  const frustum=new T.Frustum(),bounds=new T.Sphere(point(),1.45);
  const mat=screen(clock,`
    varying vec3 wash;
    void main(){
      vec3 n=normalize(normalW);
      float rim=1.-abs(dot(normalize(cameraPosition-world),n));
      float h=wash.x,u=wash.y,t=wash.z;
      float w=h-.14*sin(4.*u+clock*1.4)-clock*.34;
      float tide=grain(vec2(.026*u,w*.037))+.32*grain(vec2(.067*u,w*.09));
      float wet=h+.39*tide;
      float bloom=min((${ECHO_TIME.toFixed(2)}-t)*10.-wet,wet+t*5.-2.);
      float cover=smoothstep(-.18,.19,bloom);
      if(cover<.01)discard;
      float light=.5+.36*n.y-.12*n.x+.24*tide;
      vec3 col=mix(vec3(.022,.165,.192),vec3(.29,.86,.61),smoothstep(.13,.94,light));
      float gloss=smoothstep(.21,.84,rim+.13*light);
      col=mix(col,vec3(.67,1.04,.79),gloss);
      col=mix(col,gold,max(smoothstep(.72,.97,rim+.23*n.y),1.-cover));
      gl_FragColor=vec4(col,cover*(.27+.36*smoothstep(.03,.84,wet)+.27*gloss));
    `,{},false);
  const limit=globalThis.__ubcMobile?4:10;
  return (roots,fighters,id,camera)=>{
    for(const mesh of parts.values())mesh.count=0;
    let used=0,ready=false;
    // Keep the local pair visible when several players summon at once.
    for(const key of [id,...Object.keys(fighters).filter(key=>key!==id)]){
      if(!fighters[key])continue;
      const f=fighters[key],left=f.cloneUntil-clock.value;
      if(!f.hp||!(left>0)||used>=limit)continue;
      const root=roots?.get(key);if(!root)continue;
      // Cull each remote body before packing parts into shared batches.
      if(key!==id&&!ready){
        camera.updateWorldMatrix(true,false);
        frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
        ready=true;
      }
      let posed=false;
      for(const {x,y,z} of echoOrigins(f,clock.value)){
        bounds.center.set(x,y+.94,z);
        if(key!==id&&!frustum.intersectsSphere(bounds))continue;
        if(!posed){
          root.updateWorldMatrix(true,true);inverse.copy(root.matrixWorld).invert();
          posed=true;
        }
        pose.position.set(x,y,z);
        pose.rotation.y=f.yaw;pose.updateMatrix();
        // Pack height, lateral brush coordinate and lifetime in the instance attribute.
        anchor.setRGB(y,x+.77*z,left);
        root.traverse(child=>{
          if(!child.isMesh||!child.name||child.isInstancedMesh)return;
          const geo=child.geometry;
          let mesh=parts.get(geo);
          if(!mesh){
            if(parts.size>=22)return;
            mesh=new T.InstancedMesh(geo,mat,limit*2);mesh.frustumCulled=false;
            mesh.renderOrder=12;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
            mesh.userData.noAutoCast=true;parent.add(mesh);parts.set(geo,mesh);
          }
          if(mesh.count<mesh.instanceMatrix.count){
            matrix.multiplyMatrices(inverse,child.matrixWorld).premultiply(pose.matrix);
            mesh.setColorAt(mesh.count,anchor);
            mesh.setMatrixAt(mesh.count++,matrix);
          }
        });
        used++;
      }
    }
    for(const mesh of parts.values()){
      mesh.visible=mesh.count>0;
      if(mesh.visible){
        mesh.instanceColor.needsUpdate=true;
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
  };
}

// Summon splash only. Character meshes use the room's cloneUntil deadline.
const life={bolt:.46,flame:1.06,dodge:.43,block:.54,hit:.42,burst:1.65,clone:.7};
export function arenaWorld(scene){
  const clock={value:0},events=[];
  let parent,wallImpact,shields,decoys,fx;
  function build(){
    parent=new T.Group();parent.name='Stadium arena';scene.add(parent);
    perimeter(parent,clock);wallImpact=bunkers(parent,clock);shields=guards(parent,clock);
    decoys=doubles(parent,clock);fx=arenaEffects(parent);
  }
  function clear(){
    events.length=0;
    if(parent)parent.visible=false;
  }
  function effect(e){
    if(!Object.hasOwn(life,e.kind)||!Number.isFinite(e.time)||!e.to||!e.from)return;
    if(events.length===64)events.shift();
    events.push({...e,fresh:true});
  }
  function draw({time,camera,fighters={},id,third,map,roots}){
    const {x,z}=camera.position;
    if(map||Math.hypot(x-cx,z-cz)>WATCH+10){clear();return}
    if(!parent)build();
    parent.visible=true;clock.value=time;
    for(let i=0;i<events.length;i++){
      const e=events[i];
      // The room settles hits immediately. Preserve a visible travelling head
      // for a late first packet, without ever changing its hit or destination.
      if(e.fresh&&e.kind==='bolt'&&time-e.time<.36)e.time=Math.max(e.time,time-.025);
      e.fresh=false;
      const age=time-e.time;
      if(age>life[e.kind]||age<-.6){events.splice(i--,1);continue}
      if(e.kind==='bolt'||e.kind==='flame')wallImpact(e.to,e.time);
    }
    // Smooth the echo body and foot trails together. Impacts keep room coordinates.
    let poses;
    for(const [key,root] of roots||[]){
      const f=fighters[key],p=root.position;
      if(f?.cloneUntil>time&&Math.hypot(p.x-f.x,p.z-f.z)<2){
        poses??={...fighters};
        poses[key]={...f,x:p.x,y:p.y,z:p.z,yaw:root.rotation.y};
      }
    }
    if(poses)fighters=poses;
    shields(fighters,id,third,events,roots);decoys(roots,fighters,id,camera);
    fx(events,time,id,third,fighters);
  }
  return {draw,effect,clear};
}
