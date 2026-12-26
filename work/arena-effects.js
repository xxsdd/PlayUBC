import * as T from 'three';
import {floorAt,RANGE,WALLS,echoOrigins} from './arena-rules.js';

// All impacts, flame sprites and tracers share one depth-tested billboard batch.
const tau=Math.PI*2,fade=x=>Math.max(0,Math.min(1,x));
const aqua=[.06,.8,.68],ink=[.003,.007,.01],white=[1,.94,.8];
const sun=[1,.27,.016],gold=[1,.64,.18],rose=[.85,.034,.011];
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
function floorLight(parent){
  const plane=new T.PlaneGeometry(2,2,8,8);
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',plane.attributes.position);geo.setIndex(plane.index);
  const max=48;
  const stamp=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);
  const color=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('stamp',stamp);geo.setAttribute('shine',color);
  const heights=Float32Array.from({length:25},(_,i)=>floorAt(140+i%5*20,1400+Math.floor(i/5)*20));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{heightField:{value:heights}},
    vertexShader:`
      uniform float heightField[25];
      attribute vec4 stamp,shine;
      varying vec4 tint;
      varying vec2 st;
      void main(){
        st=position.xy;tint=shine;
        vec2 xz=stamp.xy+stamp.zw*vec2(st.x,-st.y);
        vec2 grid=clamp((xz-vec2(140.,1400.))*.05,vec2(0.),vec2(3.999));
        int i=int(grid.x)+int(grid.y)*5;
        vec2 k=fract(grid);
        float h=k.x+k.y<=1.?heightField[i]*(1.-k.x-k.y)+heightField[i+1]*k.x+heightField[i+5]*k.y:
          heightField[i+6]*(k.x+k.y-1.)+heightField[i+1]*(1.-k.y)+heightField[i+5]*(1.-k.x);
        gl_Position=projectionMatrix*viewMatrix*vec4(xz.x,h+.034,xz.y,1.);
      }`,
    fragmentShader:`
      varying vec4 tint;
      varying vec2 st;
      void main(){
        float r=dot(st,st);
        if(tint.a< -1.){
          gl_FragColor=vec4(tint.rgb,.78*exp(-4.2*r)*(1.-smoothstep(.52,1.,r)));
        }else if(tint.a<0.){
          float k=max(abs(st.x),abs(st.y));
          float d=min(abs(st.x),abs(st.y));
          float spread=(1.-smoothstep(.56,1.,k))*exp(-3.8*d);
          gl_FragColor=vec4(mix(vec3(.003,.022,.052),tint.rgb,.71*smoothstep(.09,.4,d)),.92*spread);
        }else gl_FragColor=vec4(tint.rgb,tint.a*max(0.,1.-r)*exp(-2.6*r));
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.userData.noAutoCast=true;
  mesh.renderOrder=4;parent.add(mesh);
  let n=0;
  function add(x,z,w,d,col,alpha){
    if(n>=max)return;
    stamp.setXYZW(n,x,z,w,d);
    color.setXYZW(n++,col[0],col[1],col[2],alpha);
  }
  for(const b of WALLS)add(b.x,b.z,b.w/2+.84,b.d/2+.84,gold,-1);
  const base=n;
  return {
    begin(){n=base},
    shadow(x,z){add(x,z,.64,.58,ink,-2)},
    add(x,z,r,tint,amount){if(amount>0)add(x,z,r,r,tint,amount)},
    end(){
      geo.instanceCount=n;
      for(const a of [stamp,color]){
        a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;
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
        colorB.a*=smoothstep(.8,2.5,-p.z);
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
        col=mix(col,vec3(.99,.70,.31),.88*smoothstep(.89,.99,grain));
        gl_FragColor=vec4(col,a*colorB.a*(1.-.77*smoothstep(.62,.85,grain))*(.19+.81*smoothstep(.31,1.08,length(centre))));
        #include <colorspace_fragment>
      }`
  });
  material.forceSinglePass=true;
  const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=15;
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
        pos.setXYZ(j,...p);dir.setXYZ(j,q[0]-prev[0],q[1]-prev[1],q[2]-prev[2]);
        wash.setXYZ(j,u*2.7,k*2-1,(k*2-1)*w);
        pigment.setXYZW(j,...col,a);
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
  const floor=floorLight(parent);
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
    uniforms:{noiseTex:{value:grain()},tick:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:`
      attribute vec4 aStart,aEnd,aColor;
      varying vec2 coord;
      varying vec4 tint;
      varying float kind;
      void main(){
        tint=aColor;kind=aEnd.w;coord=position.xy;
        vec4 a=viewMatrix*vec4(aStart.xyz,1.);
        vec4 b=viewMatrix*vec4(aEnd.xyz,1.);
        float r=aStart.w;
        vec4 p=a;
        if(kind==1.){
          // A camera-facing ribbon, including rays that graze the view plane.
          vec2 d=b.xy-a.xy;
          vec2 n=length(d)>.00001?normalize(vec2(-d.y,d.x)):vec2(0.,1.);
          p=mix(a,b,position.x*.5+.5);
          p.xy+=n*position.y*r;
        }else p.xy+=position.xy*r;
        tint.a*=smoothstep(.55,1.8,-p.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D noiseTex;
      uniform float tick;
      varying vec2 coord;
      varying vec4 tint;
      varying float kind;
      void main(){
        vec2 uv=coord;
        float d=dot(uv,uv),a=tint.a;
        float mode=floor(kind+.5);
        if(mode!=1.&&d>1.)discard;
        vec3 ink=vec3(.003,.006,.009),ivory=vec3(1.,.88,.58);
        if(mode==1.){
          float y=abs(uv.y);
          a*=1.-smoothstep(.58,.98,y+abs(uv.x)*.6);
          gl_FragColor=vec4(tint.rgb,1.);
        }else if(mode==0.){
          a*=.26*(1.-d)*exp(-4.*d);
          gl_FragColor=vec4(tint.rgb,0.);
        }else{
          vec2 p=uv*.068+vec2(kind*.227,kind*.659);
          if(kind>2.)p.y-=tick*.23;
          float n=texture2D(noiseTex,p).r*.56+texture2D(noiseTex,p*2.2).r*.28+texture2D(noiseTex,p*5.76).r*.16;
          float v=1.-d+(n-.5)*1.22;
          if(mode==2.){
            // Wet droplets with a granular split rim.
            a*=smoothstep(.38,.55,v);
            gl_FragColor=vec4(tint.rgb,1.);
          }else{
            vec3 col=mix(vec3(.61,.014,.007),tint.rgb,smoothstep(.19,.72,v));
            a*=.72*smoothstep(.21,.81,v);
            col=mix(col,ivory,smoothstep(.85,1.18,v));
            gl_FragColor=vec4(col,1.);
            a*=smoothstep(.2,.32,v);
          }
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
  let count=0;
  function quad(x,y,z,X,Y,Z,size,col,a,kind){
    if(count>=max||!(a>.004)||size<=0)return;
    start.setXYZW(count,x,y,z,size);end.setXYZW(count,X,Y,Z,kind);
    color.setXYZW(count++,col[0],col[1],col[2],a);
  }
  function dot(x,y,z,r,col,a,kind=0){quad(x,y,z,x,y,z,r,col,a,kind)}
  function line(x,y,z,X,Y,Z,r,col,a){quad(x,y,z,X,Y,Z,r,col,a,1)}
  const {sin,cos}=Math;
  const brush=brushBatch(parent,material.uniforms.noiseTex,lite),path=brush.path;
  function splatter(x,y,z,seed,t,n,speed,col){
    for(let i=0;i<(lite?n*.55:n);i++){
      const a=i*2.39996+seed,q=.5+.5*cos(a*11.3),v=speed*(.36+.71*q),f=fade(1-t/(.23+q*.4));
      if(f<=0)continue;
      const dx=v*cos(a),dy=v*(.51+sin(7*a)),dz=v*sin(a),s=t*(1-.54*t);
      const X=x+s*dx,Y=y+s*dy-4.9*t*t,Z=z+s*dz,k=Math.min(.06,t)*f;
      const color=[ink,col,ink,gold,white][i%5];
      line(X,Y,Z,X-k*dx,Y-k*(dy-9.8*t),Z-k*dz,.025+.031*q,color,f);
      dot(X,Y,Z,(.052+.057*sin(a)**2)*f,color,f,2);
    }
  }
  function whirl(x,y,z,r,angle,rise,w,col,f,sweep=4.9){
    path(col,f,w,30,u=>{
      const a=angle+sweep*u,l=r*(1-.17*u+.035*sin(a*4));
      return [x+cos(a)*l,y+rise*u+.06*sin(a*2),z+sin(a)*l];
    });
  }
  function nova(x,y,z,t,side){
    const f=fade(1-t/1.28),front=RANGE.burst*(1-Math.pow(1-fade(t/.86),2.4));
    const a=t*5+side*2;
    floor.add(x,z,4+front*.64,side?gold:rose,(side?.13:.39)*f);
    whirl(x,y+.26,z,front,a,1.5*f,.45,side?ink:rose,side?f*.56:f,5.9);
    whirl(x,y+.38,z,front*.98,a-.29,1.5*f,.17,gold,f,5.9);
    // One sweeping advancing crest and two smaller flanking waves.
    const n=side?4:11;
    for(let i=0;i<n;i++){
      const angle=i*tau/n+side*.51+t*.55;
      const h=(1.6+1.05*cos(i*1.6))*(side?1.25:2.06)*f;
      const radius=front*(.88+.12*sin(i*3.8));
      for(let j=0;j<(side?2:3);j++){
        path([ink,side?white:rose,gold][j],f,[.87,.32,.095][j]*f*(side?.63:1),18,u=>{
          const b=angle+u*(.79-.52*u*u)+j*.021;
          const r=radius*(.87+.14*sin(u*3))-.13*j;
          const X=x+cos(b)*r,Z=z+sin(b)*r;
          return [X,floorAt(X,Z)+.09+h*u*u+j*.081,Z];
        });
      }
      if(t>.18)splatter(x+cos(angle)*radius,y+.5+h*.6,z+sin(angle)*radius,i,t-.18,side?4:9,5,gold);
    }
  }
  function event(e,t,self){
    const [x,y,z]=e.from,[X,Y,Z]=e.to,side=e.echo||0,seed=(e.seq||0)*1.863+side;
    const dx=X-x,dy=Y-y,dz=Z-z;
    if(e.kind==='burst'){nova(x,y,z,t,side);return}
    if(e.kind==='dodge'){
      const f=fade(1-t/.43);
      for(let i=0;i<9;i++){
        const a=seed+i*1.4;
        path([ink,ink,white,gold][i%4],f,i%4<2?.27:.078,14,u=>{
          const v=t+(1-t)*u,k=a+u*3;
          return [x+dx*v+.38*cos(k),y+.28+i*.15+.22*sin(k)+.24*sin(u*4),z+dz*v+.38*sin(k)];
        });
      }
      splatter(x,y+.72,z,seed,t,20,4,ink);
      return;
    }
    if(e.kind==='clone'){
      if(t<.7){
        const f=fade(1-t/.7);
        for(let j=0;j<4;j++)whirl(x,y,z,.45+t*3,j*2+t*7,1.65,j%2?.13:.45,j%2?gold:ink,f);
        splatter(x,y+.5,z,seed,t,27,5,gold);
      }
      return;
    }
    if(e.kind==='block'||e.kind==='hit'){
      const col=e.kind==='block'?aqua:rose,f=fade(1-t/.42);
      floor.add(X,Z,2,col,f*.61);
      dot(X,Y,Z,1.36,col,f);
      splatter(X,Y,Z,seed,t,side?10:30,7,col);
      return;
    }
    const reach=Math.max(.01,Math.hypot(dx,dy,dz)),span=Math.max(.01,Math.hypot(dx,dz));
    const rx=-dz/span,rz=dx/span,off=self?.29:.24;
    const ox=x+off*rx,oy=y-.085,oz=z+off*rz;
    const arc=(u,r,a,high=0)=>[ox+(X-ox)*u+rx*r*cos(a),oy+(Y-oy)*u+r*sin(a)+high,oz+(Z-oz)*u+rz*r*cos(a)];
    if(e.kind==='bolt'){
      const flight=.083+Math.min(.105,reach*.0035);
      const b=fade(t/flight),a=fade((t-.108)/flight),f=fade(1-t/.36),head=arc(b,0,0);
      const color=side?gold:aqua;
      dot(...head,.97,color,f);
      if(b>a){
        for(let i=0;i<5;i++){
          const k=i*1.7+seed+t*19;
          path([ink,white,ink,color,gold][i],f,[.16,.044,.21,.086,.038][i],22,u=>
            arc(b-(b-a)*u,.23*sin(u*2.8)+.02,k+u*5.3));
        }
        dot(...head,.26,ink,f,2);dot(...head,.17,color,f,2);dot(...head,.095,white,f,2);
      }
      if(t>=flight){
        floor.add(X,Z,1.8,color,fade(1-(t-flight)*4)*.46);
        splatter(X,Y,Z,seed,t-flight,side?7:14,4.4,color);
      }
      return;
    }
    if(e.kind!=='flame')return;
    const f=fade((.91-t)*2.15),tip=fade(t/.235),width=side?.79:1;
    // Distinct streams of cinnabar and soot peel away from the palm. The
    // camera sees the opponent between the outer curling tongues.
    for(let i=0;i<(side?5:8);i++){
      const angle=seed+i*2.4-t*7;
      const col=[ink,rose,gold,ink,sun,ink,rose,white][i];
      path(col,f*(self?.65:1),[.28,.21,.067,.22,.16,.24,.19,.061][i]*width,28,v=>{
        const u=tip*v,d=u*reach;
        const a=angle+4.9*v+.42*sin(10*v-t*4),r=width*(.065+Math.min(1.26,d*.158))*(.82+.36*sin(v*4.));
        const p=arc(u,r,a,r*(.13+.93*v)+t*t*v*.52);
        const curl=side*Math.sin(v*3.14)*.66;
        p[0]+=rx*curl;p[2]+=rz*curl;return p;
      });
    }
    const n=lite?12:24;
    for(let i=1;i<=n;i++){
      const u=i/n*tip,d=u*reach,a=t*7-d*.75+seed,r=width*(.065+d*.042);
      const [px,py,pz]=arc(u,r*1.05,a,r*(.13+u)+t*t*u*.65);
      const alpha=f*fade((d-.16)*1.6)*(self?.35:.54)*(1-.65*u);
      if(i%4===0)floor.add(px,pz,1.5+2*r,sun,(side?.15:.32)*f);
      dot(px,py,pz,r*1.84,sun,alpha,3+i%6);
      if(i%3===0)dot(px,py,pz,2.3*r,sun,.62*alpha);
      const v=(t*1.9+i*.618)%1,b=i*9.42+v*3;
      const spark=arc(v*tip,(.3+v*1.2)*width,b,.45*v+.13);
      dot(...spark,.02+v*.028,i%2?ink:gold,f,2);
    }
    if(t>.18)splatter(X,Y,Z,seed,t-.18,24,6,gold);
  }
  return (events,time,id,third,fighters)=>{
    count=0;floor.begin();brush.begin();
    material.uniforms.tick.value=time%512;
    for(let i=events.length-1;i>=0&&count<max;i--){
      const e=events[i];
      if(time>=e.time)event(e,time-e.time,e.owner===id&&!third&&!e.echo);
    }
    for(const key in fighters){
      const f=fighters[key];
      if(f.hp)floor.shadow(f.x,f.z);
      if(f.shield)floor.add(f.x+sin(f.yaw)*.43,f.z+cos(f.yaw)*.43,1.6,aqua,.32);
      if(f.cloneUntil>time)for(const {x,y,z,side} of echoOrigins(f,time)){
        floor.shadow(x,z);
        const v=fade((f.cloneUntil-time)*4);
        const a=(time%100)*3*side;
        whirl(x,y+.09,z,.43,a,1.15,.088,ink,v*.86);
        whirl(x,y+.1,z,.42,a+.04,1.15,.018,gold,v*.89);
        for(let j=0;j<12;j++){
          const u=(time*.48+j*.618)%1,b=u*6+j*3;
          dot(x+.44*cos(b),y+1.9*u,z+.45*sin(b),.024+.018*cos(b),j%3?ink:gold,v*sin(u*Math.PI),2);
        }
      }
    }
    brush.end();floor.end();batch.visible=count>0;geo.instanceCount=count;
    if(count)for(const attr of attrs){
      attr.clearUpdateRanges();attr.addUpdateRange(0,count*4);attr.needsUpdate=true;
    }
  };
}
