import * as T from 'three';

// Three strokes in one instanced draw. Spend vertices close to the wrist,
// where a metre of flame fills the most pixels in the shoulder view.
export function fireJets(parent,noiseTex,lite){
  const grid=new T.PlaneGeometry(2,2,lite?22:38,1),g=new T.InstancedBufferGeometry();
  g.setIndex(grid.index);g.setAttribute('position',grid.attributes.position);
  const limit=3*64;
  const attrs=['origin','motion','phase'].map(name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(4*limit),4).setUsage(T.DynamicDrawUsage);
    g.setAttribute(name,a);return a;
  });
  const mat=new T.ShaderMaterial({
    uniforms:{noiseTex},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 origin,motion,phase;
      varying vec4 stroke;
      varying vec3 style;
      void main(){
        float l=origin.w,t=motion.w,k=phase.w;
        float s=.5+.5*position.x,u=s/(4.-3.*s);
        vec3 p=origin.xyz+motion.xyz*(l*u);
        // Bend only the midsection. A turn cannot pull the muzzle off
        // the hand, shift the impact or send the flame through the target.
        float arch=4.*u*(1.-u);
        p.xz+=phase.xy*arch;
        vec4 a=viewMatrix*vec4(p,1.);
        vec3 v=mat3(viewMatrix)*motion.xyz;
        vec2 d=a.xy*v.z-v.xy*a.z;
        vec2 across=vec2(-d.y,d.x)/max(length(d),.0001);
        float w=(.041+min(1.,l*.14)*(.17*s+.37*u))*min(l*2.,1.);
        float wave=sin(s*8.-t*9.)+.19*sin(s*19.-t*15.);
        float bend=wave*.71+k*(.95+.65*sin(s*10.+k*3.-t*9.));
        float width=k==0.?1.73:.74;
        a.xy+=across*w*(position.y*width+bend*sin(s*3.14159));
        a.y+=arch*.09*min(1.,l*.1);
        stroke=vec4(s,position.y,u,t);
        gl_Position=projectionMatrix*a;
        style=vec3(k,phase.z*smoothstep(.24,.86,-a.z),length(gl_Position.xy)/max(.1,-a.z));
      }`,
    fragmentShader:`
      uniform sampler2D noiseTex;
      varying vec4 stroke;
      varying vec3 style;
      void main(){
        float s=stroke.x,u=stroke.z,t=stroke.w,k=style.x;
        float age=t-u*.19;
        float fade=smoothstep(0.,.035,age)*(1.-smoothstep(.64,.7,age));
        vec2 uv=vec2(s*.19-t*.32,stroke.y*.041+k*.27);
        float roll=texture2D(noiseTex,uv).r-.5;
        float y=stroke.y+.37*roll;
        float grain=texture2D(noiseTex,vec2(uv.x*.74,y*.47)).r;
        float hot=texture2D(noiseTex,vec2(uv.x*1.7,y*.09)).r;
        float r=abs(y)+.31*grain+.3*hot+.14*roll;
        float rim=1.04-.32*s+.14*sin(22.*s-18.*t+k);
        vec3 ink=vec3(.009,.002,.006),red=vec3(.93,.009,.001);
        vec3 color=mix(red,vec3(1.,.34,.015),1.-smoothstep(.16,.65,r+.14*s));
        color=mix(color,vec3(1.,.96,.71),1.-smoothstep(.18,.41,r+.092*s-.145*(1.-s)));
        float alpha=1.-smoothstep(rim-.15,rim,r);
        if(k!=0.){
          alpha*=smoothstep(.03,.4,s)*(1.-smoothstep(.68,.98,s))*.91;
          color=mix(ink,red,smoothstep(.32,.59,hot+.24*k-.24*grain));
          alpha*=1.-.94*smoothstep(.47,.95,grain);
        }else{
          color=mix(color,ink,smoothstep(.7,.9,r/rim)*smoothstep(.04,.31,s)*.9);
        }
        alpha*=1.-smoothstep(.82,1.,abs(stroke.y));
        if(style.y>0.)alpha*=.22+.78*smoothstep(.0,.08,style.z);
        gl_FragColor=vec4(color,alpha*abs(style.y)*fade);
        #include <colorspace_fragment>
      }`
  });
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(g,mat);mesh.userData.noAutoCast=true;
  mesh.renderOrder=13;mesh.frustumCulled=false;parent.add(mesh);
  const [origin,motion,phase]=attrs;
  let n=0;
  function jet([x,y,z],e,t,side,own){
    const [X,Y,Z]=e.to,dx=X-x,dy=Y-y,dz=Z-z,len=Math.hypot(dx,dy,dz);
    if(t<0||t>=.89||len<.03||n+3>limit)return;
    const h=1-Math.exp(-Math.max(0,t-(e.prev??t)) * 16);
    e.prev=t;
    e.tx=(e.tx??X)*(1-h)+X*h;e.tz=(e.tz??Z)*(1-h)+Z*h;
    const a=e.tx-X,b=e.tz-Z;
    const scale=Math.min(.23,len*.06/Math.max(.01,Math.hypot(a,b)));
    for(let k=-1;k<=1;k++){
      origin.setXYZW(n,x,y,z,len);
      motion.setXYZW(n,dx/len,dy/len,dz/len,t);
      phase.setXYZW(n++,a*scale,b*scale,own?1:side?-.8:-1,k);
    }
  }
  return {jet,begin(){n=0},end(){
    mesh.visible=n>0;g.instanceCount=n;
    if(n)for(const a of attrs){
      a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;
    }
  }};
}
