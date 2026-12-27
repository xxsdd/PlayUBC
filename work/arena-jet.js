import * as T from 'three';

// Billows move along a cone. Stretch each one along its projected velocity,
// then advect finer tongues through it at two different speeds. All emitters
// share one batch, including moving echo casts.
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
        p.xy+=origin.w*(right*local.x+axis*local.y*(1.21+1.24*min(1.,speed)));
        state=phase;
        state.x*=smoothstep(.66,2.,-p.z);
        // Each billboard has a single eye depth. Cull fully faded quads
        // before rasterization, especially when the camera is in the jet.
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
        vec2 uv=p*vec2(.061,.048)+state.z+vec2(0.,-state.y*.17);
        float curl=soot(uv);
        uv+=vec2(curl*.018,.008*curl);
        float grain=soot(uv*2.41-vec2(0.,state.y*.13));
        float ash=soot(uv*6.1)+.44*soot(uv*13.9);
        p.x+=.32*curl+.14*grain;
        float shape=p.x*p.x*(1.+.48*p.y)+p.y*p.y;
        float heat=1.-shape+.74*curl+.56*grain+.19*ash;
        float edge=smoothstep(.12,.35,heat)*(1.-smoothstep(.74,1.,max(abs(local.x),abs(local.y))));
        float f=heat+.12*ash-.24*state.w;
        vec3 col=mix(vec3(.018,.003,.008),vec3(.81,.009,.001),smoothstep(.11,.41,f));
        col=mix(col,vec3(1.27,.245,.008),smoothstep(.36,.77,f));
        col=mix(col,vec3(1.55,.945,.29),smoothstep(.66,1.07,f));
        col+=vec3(.21,.19,.61)*smoothstep(.98,1.2,f);
        float sight=smoothstep(.009,.222,length(screenPos*vec2(1.29,.87)));
        gl_FragColor=vec4(col,edge*state.x*(.031+.969*sight));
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
    const reach=Math.hypot(dx,dy,dz),span=Math.max(.001,Math.hypot(dx,dz));
    const width=Math.min(1,reach/11)*(side?.92:1);
    const num=side?(lite?17:29):(lite?25:44);
    for(let i=0;i<num&&n<limit;i++){
      const b=i*2.39996+side*1.1,q=.5+.5*Math.cos(5.463*i);
      const duration=.242+q*.14,age=(t/duration+.618*i)%1;
      const birth=t-duration*age;
      if(birth<0||birth>.64)continue;
      const u=age*(1.22-.24*q),v=Math.min(1,u);
      const a=b+v*2.3+.41*Math.sin(t*12+q*5);
      const radial=width*v*(i%3?.42+1.96*q:.33);
      const lateral=radial*Math.sin(a),lift=radial*.54*Math.cos(a)+width*v*v*(.25+1.24*q);
      const alpha=Math.min(1,age*12,(1-age)*5,(.64-birth)*9)*(side?.87:.91);
      const size=(.139+width*(.43+v*1.18))*(.86+.23*q)*Math.min(1,.34+age*4.8);
      const slide=drift?(1-v)*Math.min(birth,drift.span):0;
      origin.setXYZW(n,x+v*dx-dz/span*lateral+(slide?slide*drift.vx:0),
        y+v*dy+lift+(slide?slide*drift.vy:0),z+v*dz+dx/span*lateral+(slide?slide*drift.vz:0),size);
      motion.setXYZW(n,dx/reach-dz/span*lateral*.24,dy/reach+v*(.23+q*.39),dz/reach+dx/span*lateral*.24,0);
      phase.setXYZW(n++,alpha,t,b,age+q*.23);
    }
  }
  return {jet,begin(){n=0},end(){
    mesh.visible=n>0;g.instanceCount=n;
    if(n)for(const attr of attrs){
      attr.clearUpdateRanges();attr.addUpdateRange(0,n*4);attr.needsUpdate=true;
    }
  }};
}
