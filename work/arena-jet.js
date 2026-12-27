import * as T from 'three';

// A hot core wrapped by three streams. All emitters share one batch.
export function fireJets(parent,noiseTex,lite){
  const grid=new T.PlaneGeometry(2,2),g=new T.InstancedBufferGeometry();
  g.setIndex(grid.index);g.setAttribute('position',grid.attributes.position);
  const limit=lite?208:512;
  const attrs=['origin','motion','phase'].map(name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(4*limit),4).setUsage(T.DynamicDrawUsage);
    g.setAttribute(name,a);return a;
  });
  const mat=new T.ShaderMaterial({
    uniforms:{noiseTex},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 origin,motion,phase;
      varying vec2 local,screenPos;
      varying vec4 state;
      void main(){
        vec4 p=viewMatrix*vec4(origin.xyz,1.);
        vec3 v=mat3(viewMatrix)*motion.xyz;
        vec2 dir=v.xy-p.xy*(v.z/min(-.1,p.z));
        float speed=length(dir);
        vec2 axis=speed>.001?dir/speed:vec2(0.,1.);
        vec2 right=vec2(axis.y,-axis.x);
        local=position.xy;
        p.xy+=origin.w*(right*local.x+axis*local.y*(1.31+1.88*min(1.,speed)));
        state=phase;
        state.x*=smoothstep(.66,2.,-p.z);
        gl_Position=state.x<=0.?vec4(2.,2.,2.,1.):projectionMatrix*p;
        screenPos=gl_Position.xy/max(.1,gl_Position.w);
      }`,
    fragmentShader:`
      uniform sampler2D noiseTex;
      varying vec2 local,screenPos;
      varying vec4 state;
      float soot(vec2 p){return texture2D(noiseTex,p).r-.5;}
      void main(){
        vec2 p=local;
        vec2 uv=p*vec2(.052,.024)+state.z+vec2(0.,-state.y*.14);
        float curl=soot(uv);
        uv+=vec2(curl*.018,.008*curl);
        float grain=soot(uv*2.41-vec2(0.,state.y*.13));
        p.x+=.76*curl+.19*grain;
        float heat=1.-p.x*p.x*(1.12+.79*p.y)-p.y*p.y+.57*curl+.34*grain+.1*soot(uv*6.1);
        float edge=smoothstep(.08,.36,heat)*(1.-smoothstep(.7,1.,max(abs(local.x),abs(local.y))));
        float f=heat-.29*state.w;
        vec3 col=mix(vec3(.23,.001,.017),vec3(1.,.053,.003),smoothstep(.06,.41,f));
        col=mix(col,vec3(1.,.48,.035),smoothstep(.38,.77,f));
        col=mix(col,vec3(1.,.98,.68),smoothstep(.71,1.06,f));
        float sight=smoothstep(.015,.187,length(screenPos));
        gl_FragColor=vec4(col,edge*state.x*(.016+.984*sight));
        #include <colorspace_fragment>
      }`
  });
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(g,mat);mesh.userData.noAutoCast=true;
  mesh.renderOrder=13;mesh.frustumCulled=false;parent.add(mesh);
  const [origin,motion,phase]=attrs;
  let n=0;
  function jet([x,y,z],[X,Y,Z],t,side,drift){
    const dx=X-x,dy=Y-y,dz=Z-z;
    const reach=Math.max(.001,Math.hypot(dx,dy,dz)),span=Math.max(.001,Math.hypot(dx,dz));
    const width=Math.min(1,reach/11)*(side?.92:1);
    const num=side?(lite?16:28):(lite?24:40),tick=num/.28;
    // Stable birth order makes the curl flow out of the hand.
    for(let i=Math.max(0,Math.floor(t*tick)-num+1);i<=Math.min(t,.64)*tick&&n<limit;i++){
      const birth=i/tick,v=(t-birth)/.28,k=i%4;
      const a=k*2.0944+v*8-15*t+side,wave=width*Math.sin(v*Math.PI);
      const radial=k?width*v*(1.72+.34*Math.sin(birth*27))+.37*wave:.23*wave;
      const lateral=radial*Math.sin(a),lift=radial*.71*Math.cos(a)+width*v*v*.84;
      const alpha=Math.min(1,v*17,(1-v)*6,(.64-birth)*10)*(k?.7:.85);
      const size=(.14+width*(.36+v*.86))*(k?.79:.87);
      const slide=drift?(1-v)*Math.min(birth,drift.span):0;
      origin.setXYZW(n,x+v*dx-dz/span*lateral+(slide?slide*drift.vx:0),
        y+v*dy+lift+(slide?slide*drift.vy:0),z+v*dz+dx/span*lateral+(slide?slide*drift.vz:0),size);
      motion.setXYZW(n,dx/reach-dz/span*lateral*.15,dy/reach+lift*.17,dz/reach+dx/span*lateral*.15,0);
      phase.setXYZW(n++,alpha,t,i*.618,v+(k?.59:-.25));
    }
  }
  return {jet,begin(){n=0},end(){
    mesh.visible=n>0;g.instanceCount=n;
    if(n)for(const attr of attrs){
      attr.clearUpdateRanges();attr.addUpdateRange(0,n*4);attr.needsUpdate=true;
    }
  }};
}
