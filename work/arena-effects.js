import * as T from 'three';
import {inkFloor,lotus} from './arena-lotus.js';
import {fireJets} from './arena-jet.js';
import {lightingBudget} from './lighting-budget.js';
import {DEM,floorAt,RANGE,WALLS,echoOrigins,wallRange,ECHO_SPEED} from './arena-rules.js';

const tau=Math.PI*2,fade=x=>Math.max(0,Math.min(1,x));
const frost=[.62,.85,1],ink=[.003,.005,.012],white=[1,.995,.98];
const gold=[1,.51,.13];
const ember=[1,.24,.023],rose=[.96,.009,.037];
function grain(){
  let n=12345;
  const data=new Uint8Array(64*64);
  for(let i=0;i<data.length;i++){n=Math.imul(n,1664525)+1013904223|0;data[i]=n>>>24}
  const map=new T.DataTexture(data,64,64,T.RedFormat);
  map.minFilter=map.magFilter=T.LinearFilter;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
  return map;
}

// Batched spill uses the terrain height triangles.
function floorLight(parent,noiseTex){
  const plane=new T.PlaneGeometry(2,2,14,14);
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',plane.attributes.position);geo.setIndex(plane.index);
  const max=86;
  const stamp=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);
  const color=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('stamp',stamp);geo.setAttribute('shine',color);
  const heights=new Float32Array(DEM.h);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{noiseTex,heightField:{value:heights}},
    vertexShader:`
      uniform float heightField[${DEM.h.length}];
      attribute vec4 stamp,shine;
      varying vec4 tint;
      varying vec2 st;
      void main(){
        st=position.xy;tint=shine;
        vec2 span=stamp.zw*vec2(st.x,-st.y);
        if(shine.a< -3.)span=mat2(shine.g,shine.b,-shine.b,shine.g)*span;
        vec2 xz=stamp.xy+span;
        vec2 grid=clamp((xz-vec2(${DEM.x}.,${DEM.z}.))/${DEM.step}.,vec2(0.),vec2(${DEM.nx-1}.,${DEM.nz-1}.)-.001);
        int i=int(grid.x)+int(grid.y)*${DEM.nx};
        vec2 k=fract(grid);
        float h=k.x+k.y<=1.?heightField[i]*(1.-k.x-k.y)+heightField[i+1]*k.x+heightField[i+${DEM.nx}]*k.y:
          heightField[i+${DEM.nx+1}]*(k.x+k.y-1.)+heightField[i+1]*(1.-k.y)+heightField[i+${DEM.nx}]*(1.-k.x);
        gl_Position=projectionMatrix*viewMatrix*vec4(xz.x,h+.034,xz.y,1.);
      }`,
    fragmentShader:`
      varying vec4 tint;
      varying vec2 st;
      ${inkFloor}
      void main(){
        float r=dot(st,st);
        if(tint.a< -4.5)gl_FragColor=trail(st,tint.r);
        else if(tint.a< -3.){
          if(r>=1.)discard;
          gl_FragColor=bloom(st,tint.r);
        }
        else if(tint.a< -1.){
          gl_FragColor=vec4(tint.rgb,.78*exp(-4.2*r)*(1.-smoothstep(.52,1.,r)));
        }else if(tint.a<0.){
          vec2 p=abs(st);
          if(tint.r>.5)p=p.yx;
          float spread=(1.-smoothstep(.73,1.,p.x))*exp(-3.7*p.y*p.y);
          gl_FragColor=vec4(coal,.82*spread);
        }else gl_FragColor=vec4(tint.rgb,tint.a*max(0.,1.-r)*exp(-2.6*r));
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.userData.noAutoCast=true;
  // Warm the full shader after landing.
  mesh.userData.groundDetail=true;
  mesh.renderOrder=4;parent.add(mesh);
  let n=0;
  function add(x,z,w,d,col,alpha){
    if(n>=max)return;
    stamp.setXYZW(n,x,z,w,d);
    color.setXYZW(n++,col[0],col[1],col[2],alpha);
  }
  for(const b of WALLS)add(b.x,b.z,b.w/2+.84,b.d/2+.84,b.d>b.w?white:ink,-1);
  const base=n;
  return {
    begin(){n=base},
    shadow(x,z){add(x,z,.64,.58,ink,-2)},
    seal(x,z,t,seed){
      const axes=[t,Math.cos(seed),Math.sin(seed)];
      add(x,z,RANGE.burst,RANGE.burst,axes,-4);
    },
    trail(x,z,dx,dz,t){
      const len=Math.hypot(dx,dz);
      if(len>.6)add(x+dx/2,z+dz/2,len*.5,len*.147,[t,dx/len,dz/len],-5);
    },
    add(x,z,r,tint,amount){if(amount>0)add(x,z,r,r,tint,amount)},
    end(){
      geo.instanceCount=n;
      if(n===base)return;
      for(const a of [stamp,color]){
        a.clearUpdateRanges();a.addUpdateRange(base*4,(n-base)*4);a.needsUpdate=true;
      }
    }
  };
}

// Expand after projection to preserve stroke width.
function brushBatch(parent,noiseTex,lite){
  const count=lite?1400:3600;
  const geo=new T.BufferGeometry(),indices=[];
  for(let i=0;i<count-1;i++){
    const n=i*2;indices.push(n,n+1,n+2,n+1,n+3,n+2);
  }
  geo.setIndex(indices);
  const attrs=['position','dir','wash','pigment'].map((name,i)=>{
    const size=i===3?4:3;
    const a=new T.BufferAttribute(new Float32Array(count*2*size),size).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name,a);return a;
  });
  const [pos,dir,wash,pigment]=attrs;
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{noiseTex},
    vertexShader:`
      attribute vec3 dir,wash;
      attribute vec4 pigment;
      varying vec2 uvb;
      varying vec4 colorB;
      varying vec2 centre;
      void main(){
        vec4 p=viewMatrix*vec4(position,1.);
        vec3 t=mat3(viewMatrix)*dir;
        vec2 d=t.xy*p.z-p.xy*t.z;
        vec2 n=vec2(-d.y,d.x)/max(.00001,length(d));
        p.xy+=n*wash.z;
        uvb=wash.xy;
        colorB=pigment;
        colorB.a*=smoothstep(1.16,3.1,-p.z);
        gl_Position=projectionMatrix*p;
        centre=p.xy;
      }`,
    fragmentShader:`
      uniform sampler2D noiseTex;
      varying vec2 centre;
      varying vec2 uvb;
      varying vec4 colorB;
      void main(){
        vec2 p=uvb;
        float cloud=texture2D(noiseTex,p*vec2(.17,.06)).r-.5;
        float y=p.y+.24*cloud;
        float grain=texture2D(noiseTex,vec2(.033*p.x,.68*y)).r;
        float dry=texture2D(noiseTex,vec2(.42*p.x,.58*y)).r;
        float d=abs(y)+.21*dry+.42*grain-.14;
        float a=(1.-smoothstep(.77,.89,d))*(1.-smoothstep(.83,1.,abs(p.y)));
        vec3 ink=vec3(.003,.007,.009);
        vec3 col=mix(colorB.rgb,ink,.88*smoothstep(.52,.73,d));
        col=mix(col,vec3(.91,.09,.16),.88*smoothstep(.89,.99,grain));
        gl_FragColor=vec4(col,a*colorB.a*(1.-.77*smoothstep(.62,.85,grain))*(.19+.81*smoothstep(.31,1.08,length(centre))));
        #include <colorspace_fragment>
      }`
  });
  material.forceSinglePass=true;
  const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=12;
  mesh.userData.noAutoCast=true;parent.add(mesh);
  let n=0;
  function path(col,opacity,r,segments,fn){
    const m=lite?Math.ceil(segments*.6):segments;
    if(n+m+3>count||opacity<=.02||r<=.001)return;
    let p=fn(0),prev=p;
    // Collapsed transparent ends join separate paths with degenerate triangles.
    for(let i=0;i<=m;i++){
      const u=i/m,q=i<m?fn((i+1)/m):p;
      const w=r*Math.pow(Math.sin(Math.PI*u),.53)*(1.44-.93*u);
      const a=i===0||i===m?0:opacity;
      for(let k=0;k<2;k++){
        const j=2*n+k;
        pos.setXYZ(j,p[0],p[1],p[2]);dir.setXYZ(j,q[0]-prev[0],q[1]-prev[1],q[2]-prev[2]);
        wash.setXYZ(j,u*2.7,k*2-1,(k*2-1)*w);
        pigment.setXYZW(j,col[0],col[1],col[2],a);
      }
      prev=p;p=q;n++;
    }
  }
  return {path,begin(){n=0},end(){
    mesh.visible=n>0;geo.setDrawRange(0,Math.max(0,(n-1)*6));
    if(n)for(const a of attrs){a.clearUpdateRanges();a.addUpdateRange(0,n*2*a.itemSize);a.needsUpdate=true}
  }};
}

export function arenaEffects(parent){
  parent.userData.streamEffects=true;
  const noiseTex={value:grain()},floor=floorLight(parent,noiseTex);
  const lite=!!globalThis.__ubcMobile,max=lite?1100:3000;
  const geo=new T.InstancedBufferGeometry();
  geo.setIndex([0,1,2,0,2,3]);
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));
  const attrs=['aStart','aEnd','aColor'].map(name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name,a);return a;
  });
  const [start,end,color]=attrs;
  const material=new T.ShaderMaterial({
    uniforms:{noiseTex},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:`
      attribute vec4 aStart,aEnd,aColor;
      varying vec2 coord;
      varying vec4 tint;
      varying float kind,air;
      void main(){
        tint=aColor;kind=aEnd.w;coord=position.xy;
        vec4 a=viewMatrix*vec4(aStart.xyz,1.);
        vec4 b=viewMatrix*vec4(aEnd.xyz,1.);
        float r=aStart.w;
        vec4 p=a;
        air=aStart.y-aEnd.y+position.y*r*viewMatrix[1][1];
        if(kind==1.){
          vec2 d=b.xy*a.z-a.xy*b.z;
          vec2 n=length(d)>.00001?normalize(vec2(-d.y,d.x)):vec2(0.,1.);
          p=mix(a,b,position.x*.5+.5);
          p.xy+=n*position.y*r;
        }else p.xy+=position.xy*r;
        tint.a*=smoothstep(.55,1.8,-p.z);
        gl_Position=kind!=1.&&tint.a<=0.?vec4(2.,2.,2.,1.):projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D noiseTex;
      varying vec2 coord;
      varying vec4 tint;
      varying float kind,air;
      void main(){
        vec2 uv=coord;
        float d=dot(uv,uv),a=tint.a;
        float mode=floor(kind+.5);
        if(mode!=1.&&d>1.)discard;
        if(mode==1.){
          float y=abs(uv.y);
          a*=1.-smoothstep(.58,.98,y+abs(uv.x)*.6);
          gl_FragColor=vec4(tint.rgb,1.);
        }else if(mode==0.){
          a*=.26*(1.-d)*exp(-4.*d);
          gl_FragColor=vec4(tint.rgb,0.);
        }else if(mode==5.){
          vec2 v=abs(uv);
          float facet=v.x+.67*v.y;
          float core=1.-smoothstep(.18,.29,facet);
          float star=exp(-53.*min(v.x,v.y))*(1.-d);
          a*=max(core,star)+.38*exp(-5.*d);
          gl_FragColor=vec4(mix(tint.rgb,vec3(1.),core),.65*core);
        }else if(mode==7.){
          float w=fract(kind)*15.708;
          vec2 p=mat2(cos(w),sin(w),-sin(w),cos(w))*uv;
          p.x=abs(p.x)*(1.+.46*abs(sin(w*2.)));
          p.y+=.25;
          float u=atan(p.x,p.y);
          float lobe=abs(fract(u*1.41+.5)-.5);
          float r=length(p);
          float leaf=(1.15-.16*u)*(.99-1.05*lobe+.09*sin(36.*u))-.34*smoothstep(1.82,2.33,u);
          float stem=step(p.x,.027)*(1.-smoothstep(.5,.66,r));
          a*=max(stem,1.-smoothstep(leaf-.07,leaf,r));
          gl_FragColor=vec4(mix(tint.rgb,vec3(1.,.27,.008),.62*r+.26*stem),1.);
        }else{
          vec2 p=uv*.068+vec2(kind*.227,kind*.659);
          float n=texture2D(noiseTex,p).r*.56+texture2D(noiseTex,p*2.2).r*.28+texture2D(noiseTex,p*5.76).r*.16;
          float v=1.-d+(n-.5)*1.22;
          if(mode==3.){
            float lift=smoothstep(.04,.3,air+.19*(n-.5));
            a*=smoothstep(.12,.94,v)*(.55+.44*n)*lift;
          }
          else a*=smoothstep(.38,.55,v);
          gl_FragColor=vec4(tint.rgb,1.);
          a*=1.-smoothstep(.76,1.,d);
        }
        #include <colorspace_fragment>
        gl_FragColor*=a;
      }`
  });
  material.forceSinglePass=true;
  const batch=new T.Mesh(geo,material);
  batch.userData.noAutoCast=true;batch.visible=false;batch.frustumCulled=false;batch.renderOrder=16;
  parent.add(batch);
  let count=0,detail=1;
  const points=[[0,0,0],[0,0,0],[0,0,0]];
  function quad(x,y,z,X,Y,Z,size,col,a,kind){
    if(count>=max||!(a>.004)||size<=0)return;
    start.setXYZW(count,x,y,z,size);end.setXYZW(count,X,Y,Z,kind);
    color.setXYZW(count++,col[0],col[1],col[2],a);
  }
  function dot(x,y,z,r,col,a,kind=0){
    quad(x,y,z,x,kind>=3&&kind<3.5?floorAt(x,z):y,z,r,col,a,kind);
  }
  function line(x,y,z,X,Y,Z,r,col,a){quad(x,y,z,X,Y,Z,r,col,a,1)}
  const {sin,cos}=Math;
  const brush=brushBatch(parent,material.uniforms.noiseTex,lite),path=brush.path;
  const petals=lotus(parent,noiseTex,lite);
  const jets=fireJets(parent,material.uniforms.noiseTex,lite);
  function splatter(x,y,z,seed,t,n,speed,col){
    for(let i=0;i<(lite?n*.55:n)*detail;i++){
      const a=i*2.39996+seed,q=.5+.5*cos(a*11.3),v=speed*(.36+.71*q),f=fade(1-t/(.23+q*.4));
      if(f<=0)continue;
      const dx=v*cos(a),dy=v*(.51+sin(7*a)),dz=v*sin(a),s=t*(1-.54*t);
      const X=x+s*dx,Y=y+s*dy-4.9*t*t,Z=z+s*dz,k=Math.min(.06,t)*f;
      const j=i%5,color=j===1?col:j===3?rose:j===4?white:ink;
      line(X,Y,Z,X-k*dx,Y-k*(dy-9.8*t),Z-k*dz,.025+.031*q,color,f);
      dot(X,Y,Z,(.052+.057*sin(a)**2)*f,color,f,2);
    }
  }
  function maple(x,y,z,r,a,spin){
    dot(x,y,z,r,rose,a,7+.4*((spin/tau%1+1)%1));
  }
  function nova(x,y,z,t,side,seed){
    const ground=floorAt(x,z),age=t-.075;
    floor.seal(x,z,t,seed);
    petals.add(x,ground,z,t);
    const flash=fade(1-Math.abs(age)*4.2);
    floor.add(x,z,4.4,ember,flash*.62);
    dot(x,ground+.36,z,2.61,ember,flash*2);
    dot(x,ground+.21,z,1.23,gold,flash*2);
    if(age<=0)return;
    if(age<.93)for(let i=0;i<(lite?46:90)*(side?.65:1)*detail;i++){
      const a=seed+i*2.39996,h=.5+.5*sin(9.17*i),q=Math.abs(cos(4*(a-seed)));
      const v=fade((age-h*.052)/(.57+.28*h)),k=1-(1-v)**4;
      if(v<=0||v>=1)continue;
      const r=RANGE.burst*k*(.48+.43*q),X=x+r*cos(a),Z=z+r*sin(a);
      const f=sin(v*Math.PI),Y=floorAt(X,Z)+.06+f*(.06+.98*q**6);
      const col=q>.97?gold:q>.49?rose:ink;
      dot(X,Y,Z,.4+.62*h,col,.49*f,3+.33*q);
      maple(X,Y+f*h,Z,.074+.11*q,f,a+t*6);
    }
    for(let i=0;i<(side?(lite?64:126):lite?102:198)*detail;i++){
      const a=i*2.39996+seed,q=.5+.5*cos(i*19.27),h=.5+.5*sin(i*5.37+seed);
      const v=fade((age-h*.23)/(.43+.86*q));
      if(v<=0||v>=1)continue;
      const r=RANGE.burst*(.17+.83*h)*(1-(1-v)**4);
      const X=x+cos(a+.38*v*v)*r,Z=z+sin(a+.38*v*v)*r;
      const f=fade(7*v)*fade(3.4*(1-v)),Y=floorAt(X,Z)+.084+v*(1-v)*(.78+6.6*q*q);
      if(i%5===0){maple(X,Y,Z,.085+.129*h,f,a+v*7);continue}
      const col=i%6?i%4?gold:white:ink;
      dot(X,Y,Z,.011+.041*h,col,f,2);
      if(i%4===1)dot(X,Y,Z,.14+.36*q,ember,f*.76);
      if(v<.32)line(X,Y,Z,X-cos(a)*.41*h,Y-.06,Z-sin(a)*.41*h,.011,col,f*(1-3*v));
    }
  }
  function event(e,t,self,own){
    const [x,y,z]=e.from,[X,Y,Z]=e.to,side=e.echo||0,seed=(e.seq||0)*1.863+side;
    const dx=X-x,dy=Y-y,dz=Z-z;
    if(e.kind==='burst'){nova(x,y,z,t,side,seed);return}
    if(e.kind==='dodge'||e.kind==='swap'||e.kind==='clone'){
      const dash=e.kind==='dodge',swap=e.kind==='swap';
      const f=fade(1-t/(dash?.54:.67));
      for(let k=0;k<=(dash||swap?1:0);k++){
        const px=k?X:x,pz=k?Z:z,py=floorAt(px,pz);
        const hue=k?ember:swap?rose:ink;
        floor.add(px,pz,1.9,hue,.82*f);
        dot(px,py+.68,pz,1.56,k?gold:ember,f*f*1.64);
        for(let i=0;i<(lite?13:24)*detail;i++){
          const a=seed+2.4*i,q=.5+.5*sin(i*7),v=1-f;
          const r=.17+.25*q+(.57+.38*q)*(1-f**3);
          const h=(k?f:v)*(.63+1.71*q);
          const U=px+cos(a+v)*r,V=pz+sin(a+v)*r;
          const col=i%5===2?gold:i%2?hue:ink;
          dot(U,py+h,V,(.19+.38*q)*f,col,.66*f,3+q*.33);
          if(i%3)maple(U,py+.05+h,V,.059+.038*q,f,a+t*9);
          else line(U,py+h,V,U,py+h+.41*f,V,.035,col,f);
        }
      }
      if(!dash)for(let i=0;i<3;i++){
        const v=1-f,ground=floorAt(x,z);
        path(i?i===1?rose:gold:ink,f,.21-i*.058,20,u=>{
          const a=seed+u*4+5*v+i*.54,r=.41+.57*u+.38*v;
          return [x+cos(a)*r,ground+.06+(u+v)*1.28,z+sin(a)*r];
        });
      }
      if(dash){
        const w=Math.max(.1,Math.hypot(dx,dz)),a=fade(t*2.6);
        for(const k of [-1,1]){
          path(k<0?rose:gold,f,.28,18,u=>{
            const v=a+(1-a)*u,b=k*(.22+.31*sin(v*Math.PI));
            return [X-v*dx+dz*b/w,Y-dy*v+.96+k*(.74-v*1.46),Z-v*dz-dx*b/w];
          });
        }
      }
      return;
    }
    if(e.kind==='block'||e.kind==='hit'){
      const block=e.kind==='block',f=fade(1-t/.39);
      const s=Math.max(.1,Math.hypot(dx,dz)),c=dx/s,b=dz/s;
      if(block){
        // Catch the blow on the front of the barrier and shed light sideways.
        const px=X-1.07*c,pz=Z-1.07*b;
        dot(px,Y,pz,1.62,gold,f*f*2);
        for(let j=0;j<10*detail;j++){
          const a=j*2.4,u=(1-f*f)*1.25;
          const x=px+b*u*cos(a),y=Y+u*sin(a),z=pz-c*u*cos(a);
          line(x,y,z,x-.38*b*cos(a),y-.38*sin(a),z+.38*c*cos(a),.033,j%2?gold:white,f);
        }
      }else{
        dot(X,Y,Z,1.1,ember,f*f*2);
        splatter(X,Y,Z,seed,t,side?5:14,5,ember);
        for(let j=0;j<4*detail;j++){
          const a=j*2.4+seed,h=(1-f*f)*(.51+.18*j);
          maple(X+cos(a)*h,Y+h*sin(a)+2*t-4*t*t,Z+sin(a)*h,.13+.037*j,f,a+5*t);
        }
      }
      return;
    }
    const reach=Math.max(.01,Math.hypot(dx,dy,dz)),span=Math.max(.01,Math.hypot(dx,dz));
    const rx=-dz/span,rz=dx/span,off=self?.25:.12;
    const [ox,oy,oz]=e.palm&&reach>.7?e.palm:[x+off*rx,y-.045,z+off*rz];
    let slot=0;
    const arc=(u,r,a,high=0)=>{
      const p=points[slot++%3],d=r*cos(a);
      p[0]=ox+(X-ox)*u+rx*d;p[1]=oy+(Y-oy)*u+r*sin(a)+high;p[2]=oz+(Z-oz)*u+rz*d;
      return p;
    };
    if(e.kind==='bolt'){
      const b=fade(t/e.flight),a=fade((t-.071)/e.flight),head=arc(b,0,0);
      const color=side?gold:ember,dt=t-e.flight,glow=fade(1-dt*11);
      const size=1+Math.min(1.45,b*reach*.072);
      dot(...head,.47*size,color,glow*2.05);
      dot(...head,.091*size,white,glow,2);
      if(b>a){
        const len=Math.min(b-a,6.8/reach),w=.108*size*glow;
        line(...head,...arc(b-len*.73,0,0),.035*size,white,glow);
        path(ink,.9,w*1.3,15,u=>arc(b-len*u,.11*size*sin(u*3.14),seed+u*3));
        path(rose,.98,w,14,u=>arc(b-len*u,.103*size*u,seed+u*5-18*t));
        path(gold,.98,w*.53,12,u=>arc(b-len*u,.055*size*u,seed-u*3));
        for(let i=1,n=Math.ceil(8*detail);i<=n;i++){
          const u=i/(n+1),k=seed+i*2.4;
          const r=(.04+.13*sin(k)**2)*u;
          const p=arc(b-len*u,r,k);
          line(...p,...arc(b-len*(u-.08),r*.85,k),.012,i%3?frost:gold,(1-u)*glow);
        }
      }
      if(t<.116){
        const v=(1-t/.116)**2;
        dot(ox,oy,oz,.36,color,v*2.55);
        dot(ox,oy,oz,.105,white,v,2);
        path(rose,v,.077,10,u=>arc(Math.min(1,1.52/reach)*u,.09*sin(u*3.14),seed+u*4));
      }
      if(dt>=0&&!e.predicted&&!e.contact){
        if(Y-floorAt(X,Z)<2)floor.add(X,Z,1.25,color,fade(1-dt*5)*.4);
        dot(X,Y,Z,.54+dt*3,color,glow);
        splatter(X,Y,Z,seed,dt,side?6:11,4,color);
      }
      return;
    }
    if(e.kind!=='flame'||reach<.1)return;
    if(e.cut!=null)t+=.64-e.cut;
    if(Math.abs(dy)<span*.34)floor.trail(x,z,dx,dz,t);
    if(t>=1.03)return;
    const f=fade((.9-t)*5),tip=fade(t/.19),width=(side?.92:1)*fade(reach/5);
    jets.jet([ox,oy,oz],e,t,side,own);
    if(t<.68){
      dot(ox,oy,oz,.48,ember,2.45*f);
      dot(ox,oy,oz,.087,white,f,2);
    }
    for(let j=1;j<=4;j++){
      const u=tip*j/4,[px,py,pz]=arc(u,0,0),r=width*(.25+reach*u*.12);
      if(py<floorAt(px,pz)+3.2)floor.add(px,pz,1.61+r,ember,width*f*.2);
      dot(px,py,pz,.83*r,ember,f*.6);
    }
    const impact=reach<RANGE.flame-.03;
    if(impact&&tip===1)dot(...arc(fade(1-.16/reach),0,0),.62,gold,f*1.96);
    for(let i=0;i<(side?20:42)*detail;i++){
      const v=(t*2.65+i*.618)%1,hit=impact&&i%2;
      const u=tip*(hit?1-.16*v:v),a=seed+2.4*i+v;
      const r=(hit?1.42*v:.072+u*(.53+.53*sin(11*i)**2))*width;
      const p=arc(u,r,a,hit?v*(1.1-v):u*u*.56),col=i%3?gold:ember;
      if(hit&&i%4===1)maple(...p,.124+.21*v,f*(1-v*v),a+t*4);
      else{
        line(...p,...arc(hit?tip*(1-.1*v):u*.82,r*.74,a-.16),.012,col,f);
        dot(...p,.014+.016*u,col,f,2);
      }
    }
    // A broken fringe of hot embers follows the 23 degree half-angle.
    if(own&&Math.abs(dy)<span*.34)for(const sign of [-1,1]){
      const a=Math.atan2(dx,dz)+sign*23*Math.PI/180,c=sin(a),b=cos(a);
      const d=wallRange(e.from,[c,dy/span,b],13.8)*tip;
      for(let i=0;i<14;i++){
        const u=d*((i*.618+t*.73)%1),j=.18*sin(i*5),px=x+c*u+b*j,pz=z+b*u-c*j,h=floorAt(px,pz)+.04;
        line(px,h,pz,px+c*.12,h+.085+j*.38,pz+b*.12,.017,ember,f*.7*fade(u/3));
      }
    }
  }
  return (events,time,id,third,fighters)=>{
    count=0;floor.begin();brush.begin();jets.begin();petals.begin();
    // Reduce sparks before jets, strokes or ground cues.
    let load=0;
    for(const e of events)if(time>=e.time)load+=e.kind==='burst'?(e.echo?7:11):1;
    const scale=lightingBudget.reduced?.42:lightingBudget.economy?.72:1;
    const density=scale*Math.min(1,(lite?18:25)/Math.max(1,load));
    for(let i=events.length-1;i>=0;i--){
      const e=events[i];
      if(time<e.time)continue;
      detail=e.detail=Math.min(e.detail??1,density);
      const own=e.owner===id&&!e.echo;
      event(e,time-e.time,own&&!third,own);
    }
    detail=scale;
    for(const key in fighters){
      const f=fighters[key];
      if(f.hp)floor.shadow(f.x,f.z);
      if(f.shield)floor.add(f.x+sin(f.yaw)*.43,f.z+cos(f.yaw)*.43,1.65,ember,.39);
      if(f.cloneUntil>time)for(const {x,y,z,side,yaw,moving} of echoOrigins(f,time)){
        floor.shadow(x,z);
        const v=fade((f.cloneUntil-time)*4);
        floor.add(x,z,1.14,ember,v*.32);
        if(moving){
          const s=sin(yaw),c=cos(yaw),length=Math.min(1.85,(time-f.echo[3])*ECHO_SPEED);
          for(let k=0;k<(detail>.6?2:1);k++){
            path(k?gold:rose,v*.82,k?.052:.116,12,u=>{
              const r=.26*sin(time*8-6*u+k*.28),d=length*u;
              return [x-s*d+c*r,y+.91-.71*u+.14*cos(time*7+u*6),z-c*d-s*r];
            });
          }
        }
        for(let j=0;j<17*detail;j++){
          const u=(time*.59+j*.618)%1,b=side*(u*2.3+j*3);
          const X=x+(.55-.23*u)*cos(b),Y=y+2.03*u,Z=z+.46*sin(b);
          const k=v*sin(u*Math.PI);
          if(j%5===0)maple(X,Y,Z,.085,k,b+u*6);
          else dot(X,Y,Z,.016+.047*(1-u)*sin(j)**2,j%3?gold:ink,k,2+.28*u);
        }
      }
    }
    petals.end();jets.end();brush.end();floor.end();batch.visible=count>0;geo.instanceCount=count;
    if(count)for(const attr of attrs){
      attr.clearUpdateRanges();attr.addUpdateRange(0,count*4);attr.needsUpdate=true;
    }
  };
}
