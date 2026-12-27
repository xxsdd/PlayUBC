import * as T from 'three';
import {winterInk} from './arena-lotus.js';
import {plumMap} from './arena-plum.js';
import {fireJets} from './arena-jet.js';
import {lightingBudget} from './lighting-budget.js';
import {DEM,floorAt,RANGE,WALLS,echoOrigins,ECHO_SPEED} from './arena-rules.js';

// All impacts, sparks and tracers share one depth-tested billboard batch.
const tau=Math.PI*2,fade=x=>Math.max(0,Math.min(1,x));
const frost=[.62,.85,1],ink=[.003,.005,.012],white=[1,.995,.98];
const jade=[.026,.69,.81],gold=[1,.51,.13];
const ember=[1,.24,.023],rose=[.96,.009,.037];
function grain(){
  // Fixed turbulence tile. The seed is visual only and shared across clients.
  let n=12345;
  const data=new Uint8Array(64*64);
  for(let i=0;i<data.length;i++){n=Math.imul(n,1664525)+1013904223|0;data[i]=n>>>24}
  const map=new T.DataTexture(data,64,64,T.RedFormat);
  map.minFilter=map.magFilter=T.LinearFilter;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
  return map;
}

// Local light spill follows the same height triangles as the playing surface.
// A single batch costs nothing off-field and adds no lights to campus shaders.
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
    transparent:true,depthWrite:false,uniforms:{noiseTex,branches:{value:plumMap()},heightField:{value:heights}},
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
      ${winterInk}
      void main(){
        float r=dot(st,st);
        if(tint.a< -5.5)gl_FragColor=flower(st,tint.r);
        else if(tint.a< -4.5)gl_FragColor=trail(st,tint.r);
        else if(tint.a< -3.){
          if(r>=1.)discard;
          gl_FragColor=blizzard(st,tint.r);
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
  // Initially just contact decals. Stream the large lotus/trail program
  // off the landing frame without delaying any cover or playable geometry.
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
      if(t>.16)add(x,z,RANGE.burst,RANGE.burst,axes,-4);
      if(t<.49){
        const r=2.14+1.46*(1-fade(t*6))**2;
        add(x,z,r,r,axes,-6);
      }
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

// World-space brush paths. Project the tangent before expanding the two
// bristle edges so glancing strokes still have width from a chase camera.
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
        // Height over the local turf at this corner of a rising cloud.
        air=aStart.y-aEnd.y+position.y*r*viewMatrix[1][1];
        if(kind==1.||kind==6.){
          vec2 d=b.xy*a.z-a.xy*b.z;
          vec2 n=length(d)>.00001?normalize(vec2(-d.y,d.x)):vec2(0.,1.);
          p=mix(a,b,position.x*.5+.5);
          p.xy+=n*position.y*r;
          // Ghost the near petals in the chase view, retaining the far crown.
          if(kind==6.)tint.a*=mix(.07,1.,max(smoothstep(-.61,.27,a.z-b.z),smoothstep(5.,9.,-a.z)));
        }else p.xy+=position.xy*r;
        tint.a*=smoothstep(.55,1.8,-p.z);
        gl_Position=kind!=1.&&kind!=6.&&tint.a<=0.?vec4(2.,2.,2.,1.):projectionMatrix*p;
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
        if(mode==6.){
          float u=uv.x,v=abs(uv.y+.13*(1.-u*u));
          float lip=u*u+v*(.91+.37*u)+.11*texture2D(noiseTex,uv*vec2(.06,.18)).r;
          a*=(1.-smoothstep(.87,1.,lip))*(.42+.54*smoothstep(.59,.9,lip));
          gl_FragColor=vec4(mix(tint.rgb,vec3(.79,.91,1.),smoothstep(.49,.89,lip)+.28*exp(-28.*v)),1.);
        }else if(mode==1.){
          float y=abs(uv.y);
          a*=1.-smoothstep(.58,.98,y+abs(uv.x)*.6);
          gl_FragColor=vec4(tint.rgb,1.);
        }else if(mode==0.){
          a*=.26*(1.-d)*exp(-4.*d);
          gl_FragColor=vec4(tint.rgb,0.);
        }else if(mode==5.){
          // Bright faceted seed and four small rays at a bolt's point.
          vec2 v=abs(uv);
          float facet=v.x+.67*v.y;
          float core=1.-smoothstep(.18,.29,facet);
          float star=exp(-53.*min(v.x,v.y))*(1.-d);
          a*=max(core,star)+.38*exp(-5.*d);
          gl_FragColor=vec4(mix(tint.rgb,vec3(1.),core),.65*core);
        }else if(mode==4.){
          float angle=fract(kind)*15.708;
          vec2 v=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*uv;
          v.x*=1.38+1.51*abs(sin(2.4*angle));
          v.y+=.19*abs(v.x)-.1;
          a*=1.-smoothstep(.43,.89,dot(v,v)+.22*v.y-.3*abs(v.x));
          gl_FragColor=vec4(tint.rgb*(.65+.49*v.y)+vec3(.17,.046,.033)*smoothstep(.0,.5,v.x),1.);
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
  // Brush tangents need only the previous, current and next points.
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
  function petal(x,y,z,r,a,spin){
    dot(x,y,z,r,rose,a,4+.4*((spin/tau%1+1)%1));
  }
  function nova(x,y,z,t,side,seed){
    const ground=floorAt(x,z),age=t-.165;
    floor.seal(x,z,t,seed);
    const flash=fade(1-Math.abs(age)*5.4);
    floor.add(x,z,3.2,rose,flash*.33);
    dot(x,ground+.26,z,2.48,rose,flash*.89);
    dot(x,ground+.14,z,1.06,white,flash);
    // Two staggered crowns open from the ground into the shock front.
    if(age<.46)for(let i=0;i<16;i++){
      const k=i%2,u=fade((age+.03-.052*k)*2.7),b=1-(1-u)**2;
      const a=seed+i*tau/16+.48*b,c=cos(a),s=sin(a);
      const r=1.57+1.18*Math.max(0,-age)*5+b*(3.45-1.25*k);
      const h=ground+.24+(1-b)*(1.39+.8*k)+sin(Math.PI*u)*.89;
      const f=fade(t*11)*fade(1.35-u*1.38)*(.47+.15*k);
      quad(x+c*b,ground+.08,z+s*b,x+c*r,h,z+s*r,(.59-.14*k)*(1+b),k?rose:ink,f,6);
      dot(x+c*r,h,z+s*r,.18,white,f,5);
    }
    if(age<=0)return;
    // Snow rolls over the tips of eight unfurling petals.
    if(age<.93)for(let i=0;i<(lite?46:90)*(side?.65:1)*detail;i++){
      const a=seed+i*2.39996,h=.5+.5*sin(9.17*i),q=Math.abs(cos(4*(a-seed)));
      const v=fade((age-h*.052)/(.57+.28*h)),k=1-(1-v)**4;
      if(v<=0||v>=1)continue;
      const r=RANGE.burst*k*(.48+.43*q),X=x+r*cos(a),Z=z+r*sin(a);
      const f=sin(v*Math.PI),Y=floorAt(X,Z)+.06+f*(.06+.98*q**6);
      const col=q>.97?rose:q>.49?white:ink;
      dot(X,Y,Z,.4+.71*h,col,.59*f,3+.33*q);
      petal(X,Y+f*h,Z,.074+.11*q,f,a+t*6);
    }
    for(let i=0;i<(side?(lite?86:188):lite?149:324)*detail;i++){
      const a=i*2.39996+seed,q=.5+.5*cos(i*19.27),h=.5+.5*sin(i*5.37+seed);
      const v=fade((age-h*.23)/(.43+.86*q));
      if(v<=0||v>=1)continue;
      const r=RANGE.burst*(.17+.83*h)*(1-(1-v)**4);
      const X=x+cos(a+.38*v*v)*r,Z=z+sin(a+.38*v*v)*r;
      const f=fade(7*v)*fade(3.4*(1-v)),Y=floorAt(X,Z)+.084+v*(1-v)*(.78+6.6*q*q);
      if(i%5===0){petal(X,Y,Z,.056+.089*h,f,a+v*7);continue}
      const col=i%6?white:ink;
      dot(X,Y,Z,.011+.041*h,col,f,2);
      if(i%4===1)dot(X,Y,Z,.135+.26*q,white,f*.76);
      if(v<.32)line(X,Y,Z,X-cos(a)*.41*h,Y-.06,Z-sin(a)*.41*h,.011,col,f*(1-3*v));
    }
  }
  function event(e,t,self,owner){
    const [x,y,z]=e.from,[X,Y,Z]=e.to,side=e.echo||0,seed=(e.seq||0)*1.863+side;
    const dx=X-x,dy=Y-y,dz=Z-z;
    if(e.kind==='burst'){nova(x,y,z,t,side,seed);return}
    if(e.kind==='dodge'||e.kind==='swap'||e.kind==='clone'){
      const dash=e.kind==='dodge',swap=e.kind==='swap';
      const f=fade(1-t/(dash?.54:.67));
      // Two separate splashes for an exchange. Never draw a cut through cover.
      for(let k=0;k<=(dash||swap?1:0);k++){
        const px=k?X:x,pz=k?Z:z,py=floorAt(px,pz);
        const hue=k?jade:swap?rose:ink;
        floor.add(px,pz,1.9,hue,.82*f);
        dot(px,py+.68,pz,1.33,k?frost:rose,f*f);
        for(let i=0;i<(lite?13:24)*detail;i++){
          const a=seed+2.4*i,q=.5+.5*sin(i*7),v=1-f;
          const r=.17+.25*q+(.57+.38*q)*(1-f**3);
          const h=(k?f:v)*(.63+1.71*q);
          const U=px+cos(a+v)*r,V=pz+sin(a+v)*r;
          const col=i%5===2?white:i%2?hue:ink;
          dot(U,py+h,V,(.19+.38*q)*f,col,.66*f,3+q*.33);
          if(i%3)petal(U,py+.05+h,V,.059+.038*q,f,a+t*9);
          else line(U,py+h,V,U,py+h+.41*f,V,.035,col,f);
        }
      }
      if(dash){
        const w=Math.max(.1,Math.hypot(dx,dz)),a=fade(t*2.6);
        for(const k of [-1,1]){
          path(k<0?jade:white,f,.28,18,u=>{
            const v=a+(1-a)*u,b=k*(.22+.31*sin(v*Math.PI));
            return [X-v*dx+dz*b/w,Y-dy*v+.96+k*(.74-v*1.46),Z-v*dz-dx*b/w];
          });
        }
      }
      return;
    }
    if(e.kind==='block'||e.kind==='hit'){
      const col=e.kind==='block'?frost:rose,f=fade(1-t/.42);
      floor.add(X,Z,2,col,f*.61);
      dot(X,Y,Z,1.36,col,f);
      splatter(X,Y,Z,seed,t,side?10:30,7,col);
      return;
    }
    const reach=Math.max(.01,Math.hypot(dx,dy,dz)),span=Math.max(.01,Math.hypot(dx,dz));
    const rx=-dz/span,rz=dx/span,off=self?.29:e.kind==='flame'?.1:.24;
    const ox=x+off*rx,oy=y-.045,oz=z+off*rz;
    let slot=0;
    const arc=(u,r,a,high=0)=>{
      const p=points[slot++%3],d=r*cos(a);
      p[0]=ox+(X-ox)*u+rx*d;p[1]=oy+(Y-oy)*u+r*sin(a)+high;p[2]=oz+(Z-oz)*u+rz*d;
      return p;
    };
    if(e.kind==='bolt'){
      const flight=.092+Math.min(.12,reach*.0037);
      const b=fade(t/flight),a=fade((t-.134)/flight),head=arc(b,0,0);
      const color=side?gold:jade,glow=fade(1-(t-flight)*6.8);
      dot(...head,1.14,color,glow);
      dot(...head,.56,white,glow,5);
      if(b>a){
        // A narrow white-hot shaft wrapped in a single tapering brush stroke.
        const len=Math.min(b-a,10/reach),w=.19*fade((b-a)*5);
        line(...head,...arc(b-len*.78,0,0),.077,white,glow);
        path(color,.94,w,16,u=>arc(b-len*u,.08*sin(u*3.14),seed+u*2.1));
        for(let i=1,n=Math.ceil(13*detail);i<=n;i++){
          const u=i/(n+1),k=seed+i*2.4;
          const r=(.05+.22*sin(k)**2)*u;
          const p=arc(b-len*u,r,k);
          line(...p,...arc(b-len*(u-.05),r*.85,k),.023,i%3?frost:gold,1-u);
          dot(...p,.078,color,(1-u)*.9,5);
        }
      }
      if(t>=flight){
        const dt=t-flight;
        floor.add(X,Z,1.8,color,fade(1-dt*4)*.46);
        dot(X,Y,Z,.28+dt*2,color,glow,5);
        splatter(X,Y,Z,seed,dt,side?11:19,5.1,color);
      }
      return;
    }
    if(e.kind!=='flame'||reach<.1)return;
    if(Math.abs(dy)<span*.34)floor.trail(x,z,dx,dz,t);
    if(t>=1.03)return;
    const f=fade((.96-t)*3),tip=fade(t/.28),width=side?.92:1;
    // Move only newly emitted fire with the echo's hands. The impact point
    // and the trail stay where the room resolved this cast. A later swap
    // must never stretch the cone from one end of the field to the other.
    if(side&&owner?.echo&&owner.echo[3]<=e.time&&!e.drift){
      const yaw=owner.echo[2],duration=Math.min(.64,owner.echo[4]-e.time);
      if(duration>0){
        const vx=sin(yaw)*ECHO_SPEED,vz=cos(yaw)*ECHO_SPEED;
        e.drift={vx,vz,vy:(floorAt(x+vx*duration,z+vz*duration)-floorAt(x,z))/duration,span:duration};
      }
    }
    jets.jet([ox,oy,oz],e.to,t,side,e.drift);
    for(let j=1;j<=4;j++){
      const u=tip*j/4,[px,py,pz]=arc(u,0,0),r=width*(.25+reach*u*.12);
      if(py<floorAt(px,pz)+3.2)floor.add(px,pz,1.66+r,ember,width*f*.46);
      dot(px,py+.27*r,pz,1.94*r,ember,f*.38);
    }
    for(let i=0;i<(side?23:37)*detail;i++){
      const v=(t*3+i*.618)%1,hit=i%2;
      const u=tip*(hit?1-.09*v:v),a=seed+2.4*i+v;
      const r=(.09+Math.min(2.35,u*reach*.176))*(hit?v:1)*width;
      const p=arc(u,r,a,u*u*.9),col=i%3?gold:ember;
      line(...p,...arc(hit?tip:u*.85,r*.63,a-.16,u*u*.71),.019,col,f);
      dot(...p,.07+.04*u,col,f,5);
    }
  }
  return (events,time,id,third,fighters)=>{
    count=0;floor.begin();brush.begin();jets.begin();
    // Thin secondary particles first. Even a full particle buffer must
    // leave other casts' jets, brush strokes and ground cues intact.
    let load=0;
    for(const e of events)if(time>=e.time)load+=e.kind==='burst'?(e.echo?7:11):1;
    const scale=lightingBudget.reduced?.42:lightingBudget.economy?.72:1;
    const density=scale*Math.min(1,(lite?18:25)/Math.max(1,load));
    for(let i=events.length-1;i>=0;i--){
      const e=events[i];
      if(time<e.time)continue;
      detail=e.detail=Math.min(e.detail??1,density);
      event(e,time-e.time,e.owner===id&&!third&&!e.echo,fighters[e.owner]);
    }
    detail=scale;
    for(const key in fighters){
      const f=fighters[key];
      if(f.hp)floor.shadow(f.x,f.z);
      if(f.shield)floor.add(f.x+sin(f.yaw)*.43,f.z+cos(f.yaw)*.43,1.6,frost,.32);
      if(f.cloneUntil>time)for(const {x,y,z,side} of echoOrigins(f,time)){
        floor.shadow(x,z);
        const v=fade((f.cloneUntil-time)*4);
        floor.add(x,z,1.03,ink,v*.72);
        for(let j=0;j<17*detail;j++){
          const u=(time*.59+j*.618)%1,b=side*(u*2.3+j*3);
          const X=x+(.55-.23*u)*cos(b),Y=y+2.03*u,Z=z+.46*sin(b);
          const k=v*sin(u*Math.PI);
          if(j%5===0)petal(X,Y,Z,.085,k,b+u*6);
          else dot(X,Y,Z,.016+.047*(1-u)*sin(j)**2,j%3?ink:white,k,2+.28*u);
        }
      }
    }
    jets.end();brush.end();floor.end();batch.visible=count>0;geo.instanceCount=count;
    if(count)for(const attr of attrs){
      attr.clearUpdateRanges();attr.addUpdateRange(0,count*4);attr.needsUpdate=true;
    }
  };
}
