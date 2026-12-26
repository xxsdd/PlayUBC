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
  uniform sampler2D fibres;
  float grain(vec2 p){return texture2D(fibres,p).r-.5;}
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

// Interlocking slate spines, held to the room's rectangular cover envelope.
// Each cut is shared by its two neighbours so there are no shoot-through slits.
function ridge(w,d,h,seed){
  const pos=[],uv=[],ix=[];
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const cuts=[-w/2];
  while(w/2-cuts.at(-1)>1.53)cuts.push(cuts.at(-1)+.32+1.04*rnd());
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
  // Gnarled plum sprigs grow out of a seam. Branches, snow and flowers
  // are facets in the same mesh, so the silhouette survives a side view.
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
    shoot(start,dir===1?.37:Math.PI-.37,.047,.22,sign,8,2);
  }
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
    const rock=place(parent,ridge(w,d,b.h,38+index*129),mat,7);
    rock.name='Stadium cover '+index;
    rock.position.set(b.x,floorAt(b.x,b.z),b.z);
    rock.rotation.y=b.d>b.w?Math.PI/2:0;
    return mat.uniforms.strike.value;
  });
  return (p,time)=>{
    for(let i=0;i<WALLS.length;i++){
      const {x,z,w,d,h}=WALLS[i];
      if(Math.abs(p[0]-x)<w*.5+.12&&Math.abs(p[2]-z)<d*.5+.12&&p[1]<floorAt(x,z)+h+.18)
        walls[i].set(...p,time);
    }
  };
}

// Dry brush bundles taper independently around a hand-drawn wave. Paint
// them once for the room. The shader handles motion and local ink strikes.
function breaker(){
  const c=document.createElement('canvas');
  c.width=globalThis.__ubcMobile?512:1024;c.height=c.width;
  const g=c.getContext('2d');
  g.scale(c.width/1000,c.height/800);
  let seed=137;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const black='#091118',white='#f9f6ee',red='#df2c21';
  function wave(steps){
    const path=new T.CatmullRomCurve3(steps.map(a=>point(...a)),false,'catmullrom');
    const pts=path.getPoints(96);
    const row=pts.map(({x,y,z},i)=>{
      const a=pts[Math.max(0,i-1)],b=pts[Math.min(96,i+1)];
      const k=z/Math.hypot(b.x-a.x,b.y-a.y);
      return [x,y,k*(a.y-b.y),k*(b.x-a.x)];
    });
    function drag(col,o,w,alpha,start=0,end=96){
      g.beginPath();g.fillStyle=col;g.globalAlpha=alpha;
      const t=rand()*6.28;
      for(const s of [-1,1]){
        for(let i=s<0?start:end;s<0?i<=end:i>=start;i-=s){
          const [x,y,n,m]=row[i];
          const pressure=Math.sin(Math.PI*(i-start)/(end-start));
          const v=o+.05*Math.sin(i*.29+t)+s*w*(.94+.13*rand())*Math.sqrt(pressure)+rand()*.045;
          g.lineTo(x+n*v,y+m*v);
        }
      }
      g.fill();
    }
    drag(white,0,1.53,.36);drag('#37424b',0,1.34,.53);
    drag(black,-.14,1.1,.95);drag(black,.04,.88,.95);
    for(let i=0;i<96;i++){
      const a=Math.floor(rand()*76),b=Math.min(96,a+8+Math.floor(rand()*58));
      const o=(rand()-.5)*2.65;
      const light=o>.69||o<-.93||i%4===1;
      drag(light?white:black,o,(.01+.079*rand()**3)*(light?1:2),.42+.58*rand(),a,b);
    }
    drag(red,-1.05,.041,.89,29,72);drag(red,-.94,.016,.94,43,83);
    for(let i=0;i<157;i++){
      const [x,y,n,m]=row[Math.floor(rand()*95)];
      const v=(rand()<.5?-1:1)*(1+rand()**2*1.87);
      const r=.85+rand()**5*6;
      g.globalAlpha=.43+.56*rand();
      g.fillStyle=i%14===1?red:i%3?black:white;
      g.beginPath();g.ellipse(x+n*v,y+m*v,r*1.6,r,Math.atan2(n,-m)+.51*rand(),0,tau);g.fill();
    }
  }
  wave([[780,567,1],[627,674,25],[399,694,49],[190,615,55],[105,426,61],
    [159,230,78],[310,134,61],[453,145,40],[517,208,27],[494,256,15],[448,248,8],[454,222,1]]);
  wave([[142,406,1],[199,208,36],[317,95,30],[480,68,14],[596,84,7],[677,59,1]]);
  wave([[201,588,1],[167,432,37],[237,312,30],[319,288,18],[351,321,9],[326,337,1]]);
  wave([[358,751,1],[629,698,29],[814,592,53],[884,435,47],[844,322,20],[796,312,11],[793,347,1]]);
  wave([[102,442,1],[177,303,12],[252,222,18],[353,186,13],[415,203,9],[438,242,1]]);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  return map;
}

function guards(parent,clock){
  // The room protects 75 degrees either side of forward, never the back.
  const geo=new T.PlaneGeometry(1,1,36,8),pos=geo.attributes.position;
  const span=Math.PI*5/6,radius=1.37,height=2.9,lift=1.21;
  for(let i=0;i<pos.count;i++){
    const a=-pos.getX(i)*span,h=pos.getY(i)*height;
    pos.setXYZ(i,radius*Math.sin(a),h,radius*Math.cos(a)-.062*h*h);
  }
  const meshes=[],blocks=new Map();
  let painting;
  return (fighters,id,third,events,roots)=>{
    let n=0;
    blocks.clear();
    for(const e of events)if(e.kind==='block'&&clock.value-e.time<.49){
      const last=blocks.get(e.target);
      if(!last||e.time>last.time||e.time===last.time&&!e.echo)blocks.set(e.target,e);
    }
    for(const key in fighters){
      const f=fighters[key],e=blocks.get(key),ward=f.shield?1:f.protect>clock.value?.42:0;
      if(!f.hp||!ward&&!e)continue;
      if(n>=32)break;
      if(!meshes[n]){
        const mat=screen(clock,`
          uniform sampler2D painting;
          uniform float view,ward,born;
          void main(){
            vec2 q=st-.5;
            float age=max(0.,clock-born),t=max(0.,clock-strike.w);
            float fall=1.-smoothstep(.03,.49,t);
            vec2 d=st-strike.xy;
            float r=length(d);
            float run=grain(st*vec2(.045,.068)-clock*.056);
            float surge=0.,spray=0.,drops=0.;
            vec2 uv=st;
            if(fall>0.){
              vec2 ray=d/(r+.001);
              float streak=grain(ray*.096)+.5*grain(ray*.21);
              float front=r-(.035+.69*t)*(.77+streak*.73);
              float dust=grain(d*.36-ray*t*.33);
              surge=fall*exp(-abs(front+.033*dust)*45.);
              spray=fall*smoothstep(.14,.4,streak)*(1.-smoothstep(-.038,.01,front));
              drops=fall*smoothstep(.21,.39,dust)*(1.-smoothstep(.009,.14,abs(front)));
              uv-=ray*surge*.056;
            }
            // Ink rises from below the hands. Flow along the stroke, then
            // feather its outside edge into a wash without filling the gap.
            vec2 flow=vec2(-q.y,q.x);
            uv+=flow*(.086*sin(clock*2.8-q.y*5.)+run*.059-.22*exp(-12.*age));
            uv+=.013*vec2(run,grain(st*.081+vec2(0.,clock*.066)));
            float speck=grain(uv*.47+vec2(.0,-clock*.018));
            vec4 paint=texture2D(painting,uv+.005*speck);
            float plume=texture2D(painting,uv+flow*.09+run*.054,2.).a;
            float foam=smoothstep(.33,.45,speck)*smoothstep(.09,.52,plume);
            vec3 colour=mix(vec3(.28,.31,.32),paint.rgb,paint.a);
            colour=mix(colour,vec3(.003,.006,.009),drops);
            colour=mix(colour,vec3(.94,.94,.88),max(foam,surge));
            colour=mix(colour,vec3(1.04,.038,.014),spray);
            float opening=smoothstep(-.36,.05,age*4.2-st.y+.13*run);
            float a=(paint.a+plume*.21+foam)*opening*ward+spray+.79*surge+drops;
            if(view>0.){
              vec3 eye=(viewMatrix*vec4(world,1.)).xyz;
              a*=smoothstep(.047,.13,length(eye.xy)/max(-eye.z,.001));
            }
            a*=1.-smoothstep(.425,.5,max(abs(q.x),abs(q.y)));
            gl_FragColor=vec4(colour,min(.97,a)*(view>1.?.39:1.));
          `,{view:{value:1},ward:{value:1},born:{value:0},painting:{value:painting??=breaker()}});
        meshes.push(place(parent,geo,mat,13));
      }
      const mesh=meshes[n++],u=mesh.material.uniforms;
      if(!mesh.visible||mesh.userData.owner!==key||ward!==u.ward.value)u.born.value=clock.value;
      mesh.userData.owner=key;mesh.visible=true;
      const root=roots?.get(key);
      u.view.value=key!==id?0:third&&root?.visible?1:2;
      u.ward.value=ward;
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
      // Long dry striations follow the calligraphic sweep across the coat.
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
      // A short vermilion slash breaks the wash just below the collar.
      float collar=abs(h-1.451-.14*u+.017*tide+.019*bristle);
      float mark=(1.-smoothstep(.006,.021,collar))*(1.-smoothstep(.093,.23,abs(u+.03)));
      col=mix(col,vec3(.78,.022,.013),mark);
      gl_FragColor=vec4(col,cover*(.58+.39*smoothstep(.06,.76,wet)));
    `,{},false);
  mat.depthWrite=true;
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
const life={bolt:.46,flame:1.68,dodge:.43,block:.54,hit:.42,burst:1.65,clone:.7};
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
