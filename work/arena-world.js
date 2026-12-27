import * as T from 'three';
import {CENTER,WATCH,ECHO_TIME,edgePoint,WALLS,floorAt,echoOrigins,trace,RANGE} from './arena-rules.js';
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
  uniform sampler2D fibres;
  float grain(vec2 p){return texture2D(fibres,p).r-.5;}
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

// Signed V separates track and perimeter in one mesh.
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
      vec2 p=world.xz;
      float pool=grain(p*.013)+.45*grain(p*.048);
      float frost=grain(p*.21);
      vec3 warm=vec3(1.,.63,.19);
      if(st.y<0.){
        float edge=abs(-st.y-.58+.16*pool)+.08*frost;
        float a=1.-smoothstep(.04,.22,edge);
        vec3 paint=mix(vec3(.013,.018,.022),warm,smoothstep(-.31,.14,pool+.31*frost));
        gl_FragColor=vec4(paint,a);
      }else{
        float v=st.y;
        vec2 drift=vec2(st.x*5.,v*.062-clock*.017);
        float ash=grain(drift)+.43*grain(drift*3.1);
        float mist=exp(-9.*v)*(.84+.61*pool+.61*ash);
        float fleck=smoothstep(.423,.499,grain(drift*5.))*smoothstep(.12,.47,ash);
        gl_FragColor=vec4(warm,min(.91,mist+fleck)*(1.-smoothstep(.24,.84,v)));
      }
    `);
  place(parent,geo,material,5);
}

// The room tests rectangular slabs. Round the outer edges only and shear the
// whole cross-section (including the relief) to the same surveyed slope.
function parapet(w,d,h,slope,maple){
  const pos=[],uv=[],ix=[];
  function vertex(x,y,z,u=x,v=y){
    uv.push(u,v);
    return pos.push(x,y+x*slope,z)/3-1;
  }
  const a=w*.5,b=d*.5;
  // Concrete plinth, shallow reveal under the coping, rolled concrete edge.
  for(const [y,inset] of [[-.22,0],[h-.16,0],[h-.14,.022],[h-.12,0],[h-.049,0],[h-.012,.018],[h,.051]]){
    const start=pos.length/3,A=a-inset,B=b-inset,r=.078-inset*.51;
    for(const [x,z] of [[r-A,-B],[A-r,-B],[A,r-B],[A,B-r],[A-r,B],[r-A,B],[-A,B-r],[-A,r-B]]){
      const i=vertex(x,y,z),j=i===start+7?start:i+1;
      if(start)ix.push(i-8,i,j,j,j-8,i-8);
      if(y===h&&i>=start+2)ix.push(start,i,i-1);
    }
  }
  // Raised copper maple inlay in the same indexed mesh as its cast stone.
  // UV.x outside the wall's width tags copper and leaf facets.
  if(maple)for(const s of [-1,1]){
    const v=(x,y,z,pigment)=>vertex(x*w*s,y*h,s*(b+z),20,pigment);
    const branch=[[.46,.16],[.3,.4],[.18,.47],[.056,.619],[-.116,.66],[-.26,.61]];
    let last;
    for(const [i,[x,y]] of branch.entries()){
      const t=.024-i*.0044;
      const n=v(x,y-t,.008,-1);
      v(x,y+t,.008,-.48);
      if(i)ix.push(last,last+1,n,n,last+1,n+1);
      last=n;
    }
    for(const [x,y,r,rot] of [[.3,.434,.31,.92],[.18,.443,.27,2.6],[.075,.626,.43,.35],
      [.012,.606,.24,-2.36],[-.136,.67,.32,-.41],[-.276,.59,.21,-1.6],[-.38,.44,.14,2]]){
      const c=r*Math.cos(rot),k=r*Math.sin(rot),pivot=v(x,y,.026,.98);
      for(const sign of [1,-1]){
        let prev;
        for(const [u,t] of [[0,1],[.21,.43],[.43,.55],[.32,.15],[.89,.31],[.8,.06],[1,-.03],[.56,-.36],[.6,-.56],[0,-.43]]){
          const n=v(x+(c*u*sign+k*t)/w,y+(c*t-k*u*sign)/h,.013,.43+.25*sign+.12*t);
          if(prev)ix.push(pivot,prev,n);
          prev=n;
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(ix);geo.computeVertexNormals();return geo;
}
function bunkers(parent,clock){
  const walls=WALLS.map((b,index)=>{
    const w=Math.max(b.w,b.d),d=Math.min(b.w,b.d);
    const maple=index<2||index>=14;
    const mat=screen(clock,`
      uniform vec3 sky,slab;
      void main(){
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        vec2 p=n.y>.8?world.xz:vec2(world.x+world.z,world.y);
        float grit=grain(p*.32)+.7*grain(p*1.12);
        float rain=grain(p*vec2(.089,.006));
        float g=grain(p*.011)+.51*grain(p*.049)+.34*grit+.28*rain;
        float y=st.y,h=slab.y,cap=h-y;
        float px=max(.003,fwidth(st.x)+fwidth(y));
        vec3 col;
        if(st.x>16.){
          col=st.y<0.?vec3(.31,.13,.045)*(1.2+st.y):mix(vec3(.17,.004,.002),vec3(.96,.067,.009),st.y);
        }else{
          float pitch=slab.x/floor(slab.x/2.38+.5);
          float a=abs(fract((st.x+.5*slab.x)/pitch)-.5)*pitch;
          float edge=.5*pitch-a;
          float joint=(1.-smoothstep(.003,.016+.28*px,edge))/(1.+19.*px);
          float socket=length(vec2(edge-.18,abs(fract(y*.89)-.5)-.29));
          float tie=(1.-smoothstep(.013,.026+.29*px,socket))/(1.+17.*px);
          float seam=1.-smoothstep(.006,.023+.3*px,abs(cap-.14));
          float stain=smoothstep(.29,.45,rain+grit*.16)*exp(-cap*1.7);
          col=mix(vec3(.49,.44,.368),vec3(.064,.072,.086),slab.z);
          float band=abs(y-min(h*.57,h-.34));
          float scale=h<1.2?.61:1.;
          float paint=1.-smoothstep(.117*scale,.124*scale+.27*px,band);
          paint+=1.-smoothstep(.008,.015+.19*px,abs(band-.181*scale));
          if(slab.z<.5)col=mix(col,vec3(.012,.036,.079),min(1.,paint)*.94);
          col*=1.-.61*joint-.68*tie;
          col*=1.-.6*seam-.21*stain;
          col*=.31+.69*smoothstep(-.06,.46,y+.13*rain+.06*g);
        }
        col*=(.81+.32*dot(n,vec3(-.49,.78,.37))+.2*n.y)*(1.+.33*g);
        col*=mix(vec3(.19,.26,.39),vec3(1.),smoothstep(.15,.75,sky.b));
        col+=shock()*vec3(1.,.26,.046)*(.81+.46*g);
        gl_FragColor=vec4(col,1.);
      `,{sky:{value:parent.parent.fog?.color||new T.Color(0xffffff)},slab:{value:point(w,b.h,+maple)}});
    mat.transparent=false;mat.depthWrite=true;
    const wall=place(parent,parapet(w,d,b.h,b.d>b.w?-b.slope:b.slope,maple),mat,7);
    wall.name='Stadium cover '+index;
    wall.position.set(b.x,b.y,b.z);
    wall.rotation.y=b.d>b.w?Math.PI/2:0;
    return mat.uniforms.strike.value;
  });
  return (p,time)=>{
    for(let i=0;i<WALLS.length;i++){
      const {x,y,z,w,d,h,slope}=WALLS[i];
      if(Math.abs(p[0]-x)<w*.5+.12&&Math.abs(p[2]-z)<d*.5+.12&&p[1]<y+h+slope*(w>d?p[0]-x:p[2]-z)+.18)
        walls[i].set(...p,time);
    }
  };
}

function guards(parent,clock){
  const geo=new T.PlaneGeometry(1,1,36,8),pos=geo.attributes.position;
  const span=Math.PI*5/6,radius=1.37,height=2.9,lift=1.21;
  for(let i=0;i<pos.count;i++){
    const a=-pos.getX(i)*span,h=pos.getY(i)*height;
    pos.setXYZ(i,radius*Math.sin(a),h,radius*Math.cos(a)-.062*h*h);
  }
  const meshes=[],blocks=new Map();
  // Prewarm hidden guards. Only room state shows them.
  function reserve(){
    const mat=screen(clock,`
          uniform float view,born;
          void main(){
            vec2 p=st*2.-1.;
            float x=p.x*p.x,y=p.y+.26*x;
            float d=.5*(1.-length(vec2(p.x,y)));
            if(d<=0.)discard;
            float t=clock-born,w=p.x+.48*p.y;
            float wash=grain(vec2(w*.031-clock*.009,d*.063));
            float k=d+.085*wash+.044*sin(5.*w-2.*clock);
            float silk=grain(vec2(.041*w+.023*clock,k*.59));
            float stroke=k+.078*silk;
            float rim=1.-smoothstep(.013,.14,stroke);
            float gold=1.-smoothstep(.008,.034,d);
            gold+=exp(-2200.*sq(stroke-.135))*(.41+wash);
            float glint=exp(-18.*sq(w-.83*sin(clock*1.6)));
            float age=clock-strike.w,r=length((st-strike.xy)*vec2(3.59,2.9));
            float pulse=(2.*exp(-4.*r)+1.6*exp(-72.*sq(r-age*6.+.08*wash)))*exp(-4.*max(0.,age));
            pulse+=.71*exp(-125.*sq(.5-d-3.*t));
            vec3 tint=mix(vec3(.013,.009,.016),vec3(.88,.021,.002),rim*smoothstep(.03,.084,stroke));
            tint+=vec3(.26,.091,.016)*(.2+glint+.38*wash);
            float a=(view<.5?.49:view<1.5?.22:.1)+.55*rim+.1*glint+.12*wash;
            if(view<.5){
              float u=abs(p.x)*4.6,v=(p.y+.04)*3.7;
              if(v>max(1.03*u-1.03,-.42-.19*u)&&
                (v<max(1.-3.*u,.2+.8*u)&&u<.27+.28*v||
                 v<min(.89*u-.12,.08+.4*u)&&u<.82-.3*v||v<.37*u-.19&&u<1.+v*.8)
                 ||u<.034&&v<0.&&v>-.84){
                tint=vec3(.69,.018,.003)*(.68+wash+.54*step(0.,p.x));
                gold+=.14+.37*silk+exp(-33.*min(u,abs(v-.72*u+.2)));
                a=.83;
              }
            }
            tint+=vec3(1.,.45,.074)*gold*(1.+1.7*glint)+vec3(1.,.74,.32)*pulse;
            gl_FragColor=vec4(tint,min(.96,a+.42*gold+.57*pulse)*smoothstep(-.08,.11,t)*smoothstep(0.,.009,d));
          `,{view:{value:1},born:{value:0}});
    const mesh=place(parent,geo,mat,13);mesh.visible=false;meshes.push(mesh);
  }
  reserve();
  return (fighters,id,third,events,roots)=>{
    let n=0;
    blocks.clear();
    for(const e of events)if(e.kind==='block'&&clock.value>=e.time&&clock.value-e.time<.49){
      const last=blocks.get(e.target);
      if(!last||e.time>last.time||e.time===last.time&&!e.echo)blocks.set(e.target,e);
    }
    for(const key in fighters){
      const f=fighters[key],e=blocks.get(key);
      if(!f.hp||!f.shield)continue;
      if(n>=32)break;
      if(!meshes[n])reserve();
      const mesh=meshes[n++],u=mesh.material.uniforms;
      if(!mesh.visible||mesh.userData.owner!==key)u.born.value=clock.value;
      mesh.userData.owner=key;mesh.visible=true;
      const root=roots?.get(key);
      u.view.value=key!==id?0:third&&root?.visible?1:2;
      const p=root?.visible?root.position:f,yaw=root?.visible?root.rotation.y:f.yaw;
      mesh.position.set(p.x,p.y+lift,p.z);mesh.rotation.y=yaw;
      const hit=u.strike.value;
      if(!e)hit.w=-1e7;
      else if(mesh.userData.contact!==e){
        // Project the attack back from capsule contact onto the curved guard.
        const [x,y,z]=e.to,dx=e.from[0]-x,dz=e.from[2]-z;
        const k=(radius-Math.hypot(x-f.x,z-f.z))/Math.max(.1,Math.hypot(dx,dz));
        const a=Math.atan2(x-f.x+dx*k,z-f.z+dz*k)-yaw;
        const clamp=v=>Math.max(.07,Math.min(.93,v));
        hit.set(clamp(.5-Math.atan2(Math.sin(a),Math.cos(a))/span),
          clamp(.5+(y-f.y-lift+(e.from[1]-y)*k)/height),0,e.time);
      }
      mesh.userData.contact=e;
    }
    for(;n<meshes.length;n++)meshes[n].visible=false;
  };
}

// Instance the student rig across all echoes.
function doubles(parent,clock,student){
  const parts=new Map(),pose=new T.Object3D(),matrix=new T.Matrix4();
  const anchor=new T.Color();
  const frustum=new T.Frustum(),bounds=new T.Sphere(point(),1.45);
  const mat=screen(clock,`
    varying vec3 wash;
    void main(){
      vec3 n=normalize(normalW);
      float rim=1.-abs(dot(normalize(cameraPosition-world),n));
      float h=wash.x,u=wash.y,t=wash.z;
      float w=h+.47*u+.063*sin(6.*u+3.*h+t*2.);
      float tide=grain(vec2(.043*u,.066*w+t*.021));
      float ink=grain(vec2(.053*u+t*.041,.52*w))+.45*tide;
      float wet=h+.43*tide+.15*ink;
      float bloom=min((${ECHO_TIME.toFixed(2)}-t)*7.-wet,wet+t*4.-2.);
      if(bloom<0.)discard;
      float sun=smoothstep(-.54,.91,n.y-.48*n.x+.27*ink);
      float heat=sq(rim)*sun;
      vec3 col=mix(vec3(.003,.002,.006),vec3(.06,.074,.089),sun*(.48+st.g));
      float cut=w-1.14+.11*tide+.04*ink;
      float red=1.-smoothstep(.039,.178,abs(cut)+.13*ink);
      col=mix(col,vec3(.96,.025,.004),max(red,.41*st.r)*(.31+.69*sun));
      float gold=max(1.-smoothstep(.013,.052,abs(cut+.098)),1.-smoothstep(.0,.22,bloom));
      float fire=gold+.9*heat+.19*ink+.27*st.g;
      col=mix(col,vec3(1.,.305,.019),smoothstep(.28,.94,fire));
      col=mix(col,vec3(1.,.93,.7),smoothstep(.91,1.22,fire));
      gl_FragColor=vec4(col,smoothstep(.0,.07,bloom)*(.78+.19*sun));
    `,{},false);
  // Garments already carry their dye per vertex. Reuse the UV varying.
  mat.vertexShader=surf.replace('st=uv;','st=color.rg;');
  mat.vertexColors=true;
  mat.depthWrite=true;
  const limit=globalThis.__ubcMobile?4:10,order=[];
  const body=student?.(),links=[],hand=body?.group.getObjectByName('hand'),tip=point();
  body?.group.traverse(child=>{
    if(!child.isMesh||!child.name||child.isInstancedMesh)return;
    const geo=child.geometry;
    let mesh=parts.get(geo);
    if(!mesh){
      if(parts.size>=22)return;
      mesh=new T.InstancedMesh(geo,mat,limit*2);
      mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=12;mesh.count=0;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.setColorAt(0,anchor);mesh.instanceColor.setUsage(T.DynamicDrawUsage);
      mesh.userData.noAutoCast=true;parent.add(mesh);parts.set(geo,mesh);
    }
    links.push({child,mesh});
  });
  let active=false;
  return (fighters,id,camera,events)=>{
    // Reserve the first slot for our echo.
    order.length=0;
    if(fighters[id]?.echo)order.push(id);
    for(const key in fighters)if(key!==id&&fighters[key].echo)order.push(key);
    if(!active&&!order.length)return;
    for(const mesh of parts.values())mesh.count=0;
    let used=0,ready=false;
    for(const key of order){
      const f=fighters[key],left=f.cloneUntil-clock.value;
      if(used>=limit)break;
      if(!f.hp||!(left>0)||!body)continue;
      if(key!==id&&!ready){
        camera.updateWorldMatrix(true,false);
        frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
        ready=true;
      }
      for(const {x,y,z,yaw,moving} of echoOrigins(f,clock.value)){
        bounds.center.set(x,y+.94,z);
        if(key!==id&&!frustum.intersectsSphere(bounds))continue;
        // Drive gait from echo time, independent of the owner.
        const root=body.group;
        let facing=yaw,combat=null,cast;
        for(let i=events.length-1;i>=0;i--){
          const e=events[i];
          if(!e.echo||e.owner!==key||e.time<f.echo[3])continue;
          const age=clock.value-e.time;
          const end=e.kind==='flame'?.93:e.kind==='burst'?1.15:e.kind==='bolt'?.28:0;
          if(age<0||age>=end)continue;
          const dx=e.to[0]-e.from[0],dz=e.to[2]-e.from[2];
          const weight=Math.min(1,age/(end*.14),(end-age)/(end*.34));
          if(dx||dz){
            const delta=Math.atan2(dx,dz)-yaw;
            facing+=Math.atan2(Math.sin(delta),Math.cos(delta))*weight;
          }
          combat={age,pitch:Math.atan2(e.to[1]-e.from[1],Math.hypot(dx,dz)),
            cast:e.kind==='bolt'?weight:0,guard:0,flame:e.kind==='flame'?weight:0,burst:e.kind==='burst'?weight:0};
          cast=e;
          break;
        }
        body.step((clock.value-f.echo[3])*10.9,moving?1:0,true,0,combat);
        root.updateWorldMatrix(false,true);
        pose.position.set(x,y,z);
        pose.rotation.y=facing;pose.updateMatrix();
        if(hand&&cast&&(cast.follow||cast.fresh))cast.palm=tip.setFromMatrixPosition(hand.matrixWorld).applyMatrix4(pose.matrix).toArray();
        // Pack height, brush offset and lifetime.
        anchor.setRGB(y,x+.77*z,left);
        for(const {child,mesh} of links){
          if(mesh.count>=mesh.instanceMatrix.count)continue;
          matrix.multiplyMatrices(pose.matrix,child.matrixWorld);
          mesh.setColorAt(mesh.count,anchor);
          mesh.setMatrixAt(mesh.count++,matrix);
        }
        used++;
      }
    }
    active=used>0;
    for(const mesh of parts.values()){
      mesh.visible=mesh.count>0;
      if(mesh.visible){
        mesh.instanceColor.needsUpdate=true;
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
  };
}

const life={bolt:.46,flame:1.68,dodge:.54,swap:.68,block:.54,hit:.42,burst:1.65,clone:.7};
export function arenaWorld(scene,student){
  const clock={value:0},events=[];
  const tip=point();
  let parent,wallImpact,shields,decoys,fx;
  function build(){
    parent=new T.Group();parent.name='Stadium arena';scene.add(parent);
    perimeter(parent,clock);wallImpact=bunkers(parent,clock);shields=guards(parent,clock);
    decoys=doubles(parent,clock,student);fx=arenaEffects(parent);
  }
  function clear(){
    events.length=0;
    if(parent)parent.visible=false;
  }
  function effect(e){
    if(!Object.hasOwn(life,e.kind)||!Number.isFinite(e.time)||!e.to||!e.from)return;
    if(e.kind==='bolt'||e.kind==='hit'||e.kind==='block'){
      const shot=events.find(s=>s.kind==='bolt'&&s.owner===e.owner&&s.seq===e.seq&&s.echo===e.echo);
      if(e.kind==='bolt'){
        if(shot?.predicted){shot.predicted=false;shot.to=e.to;return}
        e={...e,flight:.092+Math.min(.12,.0037*tip.fromArray(e.to).distanceTo(point(...e.from)))};
      }else if(shot){
        shot.contact=true;
        if(e.kind==='block'){
          const d=tip.fromArray(e.from).distanceTo(point(...e.to));
          if(d>1)shot.to=e.to.map((x,i)=>x+(e.from[i]-x)*.94/d);
        }
        e={...e,impact:shot};
      }
    }
    if(events.length===64)events.shift();
    events.push({...e,fresh:true});
  }
  function draw({time,camera,fighters={},id,third,map,roots,aim}){
    const {x,z}=camera.position;
    if(map||Math.hypot(x-cx,z-cz)>WATCH+10){clear();return}
    if(!parent)build();
    parent.visible=true;clock.value=time;
    let kept=0;
    for(let i=0;i<events.length;i++){
      const e=events[i];
      // Retain flight on late arrival without shifting impact coordinates.
      if(e.fresh&&e.kind==='bolt'&&time-e.time<.36)e.time=Math.max(e.time,time-.025);
      if(e.fresh&&e.impact)e.time=Math.max(e.time,e.impact.time+e.impact.flight);
      const age=time-e.time;
      if(age>(e.predicted?1:life[e.kind])||age<-.6)continue;
      events[kept++]=e;
      if(e.kind!=='bolt'&&e.kind!=='flame')continue;
      const f=fighters[e.owner],root=roots?.get(e.owner);
      if(e.kind==='flame'){
        const jet=f?.jet,was=e.follow;
        e.follow=age<.64&&jet&&jet[0]===e.seq&&(!e.echo||f.echo&&f.echo[3]<=e.time);
        if(e.follow){
          const p=e.echo?echoOrigins(f,time)[0]:root?.position||f;
          if(p){
            const dir=e.owner===id&&aim||jet.slice(1);
            e.from=[p.x,p.y+1.35,p.z];
            const d=trace(e.from,dir,RANGE.flame);
            e.to=e.from.map((x,i)=>x+d*dir[i]);
            e.palm=null;
          }
        }else if(was&&age<.64)e.cut=age;
      }
      if(!e.echo&&(e.fresh||e.follow))e.palm=root?.getObjectByName('hand')?.getWorldPosition(tip).toArray();
      if(e.kind==='bolt'){
        if(!e.predicted&&!e.landed&&age>=e.flight){wallImpact(e.to,time);e.landed=true}
      }else if(e.fresh||e.follow)wallImpact(e.to,time);
    }
    events.length=kept;
    shields(fighters,id,third,events,roots);decoys(fighters,id,camera,events);
    fx(events,time,id,third,fighters);
    for(const e of events)e.fresh=false;
  }
  return {draw,effect,clear};
}
