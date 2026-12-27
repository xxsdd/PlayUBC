import * as T from 'three';

// All emitters share one batch.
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
        p.xy+=origin.w*right*local.x+axis*local.y*(origin.w*1.15+motion.w*min(1.,speed));
        state=phase;
        state.x*=smoothstep(.66,2.,-p.z);
        gl_Position=state.x==0.?vec4(2.,2.,2.,1.):projectionMatrix*p;
        screenPos=gl_Position.xy/max(.1,gl_Position.w);
      }`,
    fragmentShader:`
      uniform sampler2D noiseTex;
      varying vec2 local,screenPos;
      varying vec4 state;
      float soot(vec2 p){return texture2D(noiseTex,p).r-.5;}
      void main(){
        vec2 p=local;
        vec2 uv=p*vec2(.081,.023)+state.z-vec2(0.,state.y*.15);
        float curl=soot(uv*.46);
        uv.x+=curl*.023;
        float grain=soot(uv);
        p.x+=(curl+.3*grain)*(.54+.48*p.y);
        float heat=1.-p.y*p.y-abs(p.x)*(1.25+.95*p.y)+(.42+.29*p.y)*grain+.18*soot(uv*2.6);
        float edge=smoothstep(-.12,.28,heat)*(1.-smoothstep(.69,1.,max(abs(local.x),abs(local.y))));
        float f=heat-.46*state.w;
        vec3 col=mix(vec3(.34,.004,.012),vec3(1.,.094,.002),smoothstep(-.22,.28,f));
        col=mix(col,vec3(1.,.57,.043),smoothstep(.22,.72,f));
        col=mix(col,vec3(1.,.99,.76),smoothstep(.66,1.,f));
        float sight=state.x<0.?1.:.02+.98*smoothstep(.0,.17,length(screenPos));
        gl_FragColor=vec4(col,edge*abs(state.x)*sight);
        #include <colorspace_fragment>
      }`
  });
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(g,mat);mesh.userData.noAutoCast=true;
  mesh.renderOrder=13;mesh.frustumCulled=false;parent.add(mesh);
  const [origin,motion,phase]=attrs;
  let n=0;
  function jet([x,y,z],[X,Y,Z],t,side,own){
    const dx=X-x,dy=Y-y,dz=Z-z;
    const reach=Math.max(.001,Math.hypot(dx,dy,dz)),span=Math.max(.001,Math.hypot(dx,dz));
    const width=Math.min(1,reach/11)*(side?.92:1);
    const num=side?(lite?16:28):(lite?24:40),tick=num/.28;
    // Stable birth order makes the curl flow out of the hand.
    for(let i=Math.max(0,Math.floor(t*tick)-num+1);i<=Math.min(t,.64)*tick&&n<limit;i++){
      const birth=i/tick,v=(t-birth)/.28,k=i%2;
      const a=i*1.0472+v*7-13*t+side;
      const radial=width*v*(k?1.65+.36*Math.sin(birth*27):.22);
      const lateral=radial*Math.sin(a),lift=radial*.74*Math.cos(a)+width*v*v*.9;
      const alpha=Math.min(1,v*26,(1-v)*6,(.64-birth)*10)*(k?.73:.92);
      const size=Math.min(.12,reach*.12)+width*(.13+v*(k?.92:1.12));
      origin.setXYZW(n,x+v*dx-dz/span*lateral,y+v*dy+lift,z+v*dz+dx/span*lateral,size);
      motion.setXYZW(n,dx/reach-dz/span*lateral*.16,dy/reach+lift*.2,dz/reach+dx/span*lateral*.16,reach*1.65/num);
      phase.setXYZW(n++,own?alpha:-alpha,t,i*.618,v*v+(k?.43:-.31));
    }
  }
  return {jet,begin(){n=0},end(){
    mesh.visible=n>0;g.instanceCount=n;
    if(n)for(const attr of attrs){
      attr.clearUpdateRanges();attr.addUpdateRange(0,n*4);attr.needsUpdate=true;
    }
  }};
}
