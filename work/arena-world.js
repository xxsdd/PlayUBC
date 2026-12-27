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

// Shared cuts prevent gaps in the cover mesh.
function ridge(w,d,h,seed,slope){
  const pos=[],uv=[],ix=[];
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const cuts=[-w/2];
  while(w/2-cuts.at(-1)>w*.21)cuts.push(cuts.at(-1)+w*(.045+.147*rnd()));
  cuts.push(w/2);
  const rake=(rnd()>.5?-1:1)*(.36+.42*rnd());
  const lean=cuts.map((x,i)=>{
    const margin=w/2-Math.abs(x);
    const base=Math.min(.9,margin*.78)*rake;
    return i&&i<cuts.length-1?base+.29*(rnd()-.5):0;
  });
  function seam(i,v){
    if(!i||i===cuts.length-1)return cuts[i];
    return cuts[i]+lean[i]*(v-.31)+.086*Math.sin(i*7+v*8)+.037*Math.sin(v*25+i);
  }
  for(let i=0;i<cuts.length-1;i++){
    const plane=.19+.59*rnd();
    const profile=[[0,-.38],[.12,-.79],[plane,-1],[.89,-.83],[1,-.4],
      [1,.41],[.88,.93],[1-plane,1],[.1,.78],[0,.35]];
    const top=.202*(rnd()-.5),slope=.27*(rnd()-.5),depth=.82+.26*rnd();
    const m=profile.length;
    for(const v of [0,.155,.41,.55,.78,.94,1]){
      const a=seam(i,v),b=seam(i+1,v);
      for(let j=0;j<m;j++){
        const [u,s]=profile[j],end=v===1;
        const x=a+(b-a)*u+(u&&u<1?.099*(rnd()-.5):0);
        const offset=end?top+slope*(u-.5)+.111*(rnd()-.5):.163*(rnd()-.5);
        const y=v*(h+.22)-.22+(end||u>0&&u<1?offset:0);
        const z=s*d*.5*depth*(1.25-.31*v+.39*(rnd()-.5));
        const n=pos.length/3,k=j===m-1?n-m+1:n+1;
        pos.push(x,y,z);uv.push(2*Math.min(u,1-u),y/h);
        if(v)ix.push(n-m,n,k,k,k-m,n-m);
        if(end&&j>0&&j<m-1)ix.push(n-j,k,n);
      }
    }
  }
  function facet(a,b,c,paint){
    const j=pos.length/3;
    for(const p of [a,b,c]){pos.push(...p);uv.push(-paint,rnd())}
    ix.push(j,j+1,j+2);
  }
  function shoot([x,y,z],angle,r,len,sign,steps,depth){
    for(let i=0;i<steps;i++){
      const dx=Math.cos(angle),dy=Math.sin(angle);
      const x1=x+len*dx,y1=y+len*dy;
      const z1=sign*Math.max(.64*d,Math.abs(z)+.017*rnd()-.006);
      const tip=Math.max(.005,r*(1-.82/(steps-i)));
      const a=[x-r*dy,y+r*dx,z],b=[x+r*dy,y-r*dx,z];
      const c=[x1-tip*dy,y1+tip*dx,z1],e=[x1+tip*dy,y1-tip*dx,z1];
      const mid=[x,y,z+sign*r],end=[x1,y1,z1+sign*tip];
      for(const [low,high,paint] of [[a,c,dx>.44&&i%3?2:1],[b,e,dx<-.44&&i%3?2:1]]){
        facet(low,mid,high,paint);facet(mid,high,end,paint);
      }
      if(depth&&i>0&&i%2)
        shoot([x1,y1,z1],angle+(rnd()<.47?-1:1)*(.58+.77*rnd()),Math.max(.011,tip*.75),len*.58,sign,4,depth-1);
      if(!depth&&rnd()>.36){
        const size=.018+.053*rnd();
        const bud=[x1,y1,z1+sign*.021];
        const lobe=(t,r)=>[x1+r*Math.sin(t),y1+r*Math.cos(t),z1+sign*.015];
        for(let p=0;p<5;p++){
          const t=p*tau/5+angle;
          const a=lobe(t-.31,size*.97),b=lobe(t+.33,size*(.86+.15*Math.cos(p*3+angle)));
          facet(bud,lobe(t-.61,size*.57),a,3);
          facet(bud,a,b,3);
          facet(bud,b,lobe(t+.61,size*.57),3);
        }
        facet([x1,y1+size*.25,bud[2]],[x1-.21*size,y1-size*.13,bud[2]],
          [x1+.2*size,y1-size*.12,bud[2]],4);
      }
      x=x1;y=y1;z=z1;r=tip;angle+=.84*(rnd()-.5);
    }
  }
  for(const sign of [-1,1]){
    const dir=rnd()<.5?1:-1;
    const start=[-dir*w*(.19+.22*rnd()),h*(.36+.17*rnd()),sign*d*.24];
    shoot(start,dir===1?.37:Math.PI-.37,.047,h<1.2?.09:.22,sign,8,2);
  }
  for(let i=0;i<pos.length;i+=3)pos[i+1]+=pos[i]*slope;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(ix);geo.computeVertexNormals();return geo;
}
function bunkers(parent,clock){
  const walls=WALLS.map((b,index)=>{
    const w=Math.max(b.w,b.d),d=Math.min(b.w,b.d);
    const mat=screen(clock,`
      uniform vec3 sky;
      void main(){
        vec3 N=normalize(cross(dFdx(world),dFdy(world)));
        vec2 p=vec2(world.x+world.z+.21*world.y,world.y);
        p.y+=.34*p.x+.13*grain(p*.009)+.05*grain(p*.036)+.11*st.x;
        float fold=grain(p*vec2(.007,.041))+.21*grain(p*vec2(.011,.26));
        float g=grain(p*vec2(.027,.012)),f=grain(p*.194),dust=grain(p*.57);
        float r=g*.75+.72*fold+.44*grain(p*vec2(.085,.03)+.016*g)+.23*f+.16*dust;
        float cut=smoothstep(-.13,.49,st.x+.19*r);
        float key=dot(N,vec3(-.49,.78,.37));
        float ao=smoothstep(-.08,.48,st.y)*(.42+.58*cut);
        vec3 slate=mix(vec3(.005,.011,.018),vec3(.113,.153,.18),
          clamp(.19+.49*key+.52*r+.33*N.y+.15*cut,0.,1.));
        float fissure=grain(p*vec2(.013,.007)+.003*r)+.24*r;
        float vein=1.-smoothstep(.003,.022+fwidth(fissure)*.25,abs(fissure+.125));
        float cold=smoothstep(.19,.53,g+f*.38);
        vec3 col=slate*(.28+1.14*ao)+vec3(.29,.64,.73)*vein*cold*.69;
        float lip=smoothstep(.16,.45,fold+.36*r+.31*N.y);
        col+=lip*vec3(.17,.25,.29)*smoothstep(.12,.65,st.y);
        float ice=st.y+.16*r+.03*f+.045*dust+.054*N.y;
        float drift=max(smoothstep(.896,.952,ice),smoothstep(.3,.58,N.y+.51*r));
        col=mix(col,vec3(.69,.82,.91)*(.79+.17*key+.42*r),drift);
        col+=vec3(.099,.24,.3)*smoothstep(.67,.96,ice)*cut;
        col*=.41+.59*smoothstep(-.09,.23,st.y);
        if(st.x<0.){
          vec3 plum=mix(vec3(.36,.001,.014),vec3(1.,.109,.113),st.y);
          col=st.x< -3.5?vec3(1.,.69,.27):st.x< -2.5?plum:st.x< -1.5?vec3(.61,.65,.68)*(.53+.61*st.y):vec3(.006,.004,.007);
        }
        col*=mix(vec3(.32,.43,.6),vec3(1.),smoothstep(.15,.75,sky.b));
        col+=shock()*mix(vec3(.43,.8,1.),vec3(1.,.1,.03),vein)*(.7+1.4*r);
        gl_FragColor=vec4(col,1.);
      `,{sky:{value:parent.parent.fog?.color||new T.Color(0xffffff)}});
    mat.transparent=false;mat.depthWrite=true;
    const rock=place(parent,ridge(w,d,b.h,38+index*129,b.d>b.w?-b.slope:b.slope),mat,7);
    rock.name='Stadium cover '+index;
    rock.position.set(b.x,b.y,b.z);
    rock.rotation.y=b.d>b.w?Math.PI/2:0;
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
            float x=abs(p.x);
            float crown=p.y+.18*x+.39*max(0.,x-.69);
            float keel=-p.y+.52*x+.25*x*x;
            float d=1.-max(max(crown,keel),x-.08*min(p.y,0.));
            if(d<=0.)discard;
            float open=smoothstep(0.,.17,clock-born);
            float v=p.y-.46*x-.24*x*x;
            float haze=grain(vec2(p.x*.042,v*.027-.024*clock));
            float silk=grain(vec2(p.x*.05,v*.29-.043*clock));
            float veil=smoothstep(-.8,-.07,-v-.86+.24*haze+.09*silk);
            float ice=1.-smoothstep(.04,.31,d+.12*haze+.054*silk);
            float glint=exp(-49.*sq(v+.87-.14*sin(clock*2.)+.11*haze));
            float lip=1.-smoothstep(.007,.027,d);
            float age=clock-strike.w,r=length((st-strike.xy)*vec2(3.59,2.9));
            float pulse=(exp(-2.4*r)+1.6*exp(-38.*sq(r-age*5.8)))*exp(-5.*max(0.,age));
            float sheen=exp(-23.*sq(p.x+.28*p.y-.62*sin(clock*1.42)));
            vec3 tint=mix(vec3(.006,.087,.145),vec3(.028,.54,.59),.31+.42*veil+.22*sheen+.4*haze);
            tint+=vec3(.39,.85,.89)*(ice*(.76+.57*silk)+.34*glint);
            tint=mix(tint,vec3(1.,.83,.48),lip);
            tint+=vec3(.86,1.,1.)*pulse;
            float opacity=(view<.5?.49:view<1.5?.29:.16)+.18*veil+.34*ice+.12*sheen+.09*haze;
            float a=mix(opacity,.94,lip)+pulse*.77;
            gl_FragColor=vec4(tint,min(.96,a)*(.38+.62*open)*smoothstep(0.,.009,d));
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
      float w=h+.37*u+.056*sin(5.*u+h*2.8-clock*1.6);
      float tide=grain(vec2(.027*u,w*.049-.017*clock));
      float bristle=grain(vec2(u*.026,w*.48))+.43*grain(vec2(u*.045,w*1.01));
      float wet=h+.39*tide;
      float bloom=min((${ECHO_TIME.toFixed(2)}-t)*10.-wet,wet+t*5.-2.);
      float cover=smoothstep(-.12,.2,bloom+.09*bristle);
      if(cover<.07)discard;
      float mass=.56*n.y-.32*n.x+.46*tide+.13*rim;
      vec3 col=mix(vec3(.001,.003,.005),vec3(.022,.029,.037),smoothstep(-.1,.35,mass));
      float sweep=abs(w-1.04-.07*tide);
      float streak=(1.-smoothstep(.009,.129,sweep))*smoothstep(-.12,.29,bristle+.16*tide);
      float tip=smoothstep(.42,.65,mass+.13*bristle+.055*sin(w*25.));
      float paper=max(tip,max(streak,.88-cover));
      col=mix(col,vec3(.83,.86,.82),clamp(paper,0.,1.));
      float collar=abs(h-1.451-.14*u+.017*tide+.019*bristle);
      float mark=(1.-smoothstep(.006,.021,collar))*(1.-smoothstep(.093,.23,abs(u+.03)));
      col=mix(col,vec3(.78,.022,.013),mark);
      gl_FragColor=vec4(col,cover*(.58+.39*smoothstep(.06,.76,wet)));
    `,{},false);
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
  return (fighters,id,camera,events)=>{
    for(const mesh of parts.values())mesh.count=0;
    let used=0,ready=false;
    // Reserve the first slot for our echo.
    order.length=0;order.push(id);
    for(const key in fighters)if(key!==id&&fighters[key].echo)order.push(key);
    for(const key of order){
      if(!fighters[key])continue;
      const f=fighters[key],left=f.cloneUntil-clock.value;
      if(used>=limit)break;
      if(!f.hp||!(left>0))continue;
      if(!f.echo||!student)continue;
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
            cast:weight,guard:0,flame:e.kind==='flame'?weight:0,burst:e.kind==='burst'?weight:0};
          cast=e;
          break;
        }
        body.step((clock.value-f.echo[3])*10.9,moving?1:0,true,0,combat);
        root.updateWorldMatrix(true,true);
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
