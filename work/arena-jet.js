import * as T from 'three';

// A pair of open, counter-rotating fire skins per cast, all in one draw.
// Use a continuous angular noise domain so there's no seam facing the shooter.
export function fireJets(parent,noiseTex,lite){
  const grid=new T.PlaneGeometry(1,1,lite?20:38,lite?14:26);
  const g=new T.InstancedBufferGeometry();
  g.setIndex(grid.index);g.setAttribute('position',grid.attributes.position);
  const attrs=['source','target'].map(name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(4*48),4).setUsage(T.DynamicDrawUsage);
    g.setAttribute(name,a);return a;
  });
  const mat=new T.ShaderMaterial({
    uniforms:{noiseTex},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 source,target;
      varying vec4 flow;
      varying vec3 eye;
      void main(){
        float u=position.x+.5,t=source.w,layer=step(0.,target.w);
        float a=6.2831853*position.y;
        vec3 delta=target.xyz-source.xyz;
        vec3 axis=normalize(delta);
        vec3 right=normalize(cross(abs(axis.y)>.995?vec3(1,0,0):vec3(0,1,0),axis));
        vec3 up=cross(axis,right);
        float k=u*min(1.,t*5.6);
        float d=k*length(delta),ph=9.*k-15.*t;
        float r=(.074+min(1.9,d*.152))*abs(target.w);
        float b=a+(1.-2.*layer)*(4.6*k-t*4.)+.29*sin(ph);
        float flare=.76+.19*cos(5.*a+ph*.71)+.12*sin(3.*a-.6*ph)+.07*sin(8.*a+ph);
        vec3 p=mix(source.xyz,target.xyz,k);
        p+=r*(right*(cos(b)*flare+.16*sin(ph))+up*(sin(b)*flare+.11*cos(ph)));
        p.y+=r*k*(.66+.5*t);
        flow=vec4(u,a,t,layer);
        eye=(viewMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*vec4(eye,1.);
      }`,
    fragmentShader:`
      uniform sampler2D noiseTex;
      varying vec4 flow;
      varying vec3 eye;
      void main(){
        float u=flow.x,a=flow.y,t=flow.z,outer=flow.w;
        vec2 p=.059*vec2(cos(a),sin(a))+vec2(.14*u-t*.24,.044*u+.2*outer);
        float n=.53*texture2D(noiseTex,p).r+.31*texture2D(noiseTex,2.46*p+vec2(t*.13,0.)).r+.16*texture2D(noiseTex,5.8*p).r;
        float v=n+.105*cos(a*7.+u*5.-t*8.)+.21-.21*outer-.42*u*u-.8*max(0.,t-.47);
        float alpha=smoothstep(.14,.32,v)*smoothstep(0.,.08,u)*(1.-smoothstep(.72,1.,u));
        alpha*=smoothstep(.55,1.65,-eye.z)*(.037+.963*smoothstep(.017,.064,length(eye.xy)/max(.1,-eye.z)));
        vec3 col=mix(vec3(.037,.004,.003),vec3(.93,.029,.002),smoothstep(.16,.33,v));
        col=mix(col,vec3(1.,.49,.022),smoothstep(.32,.57,v));
        col=mix(col,vec3(1.,.95,.69),smoothstep(.47,.81,v));
        gl_FragColor=vec4(col,alpha*(1.-smoothstep(.55,1.02,t))*.86);
        #include <colorspace_fragment>
      }`
  });
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(g,mat);
  mesh.frustumCulled=false;mesh.renderOrder=14;mesh.userData.noAutoCast=true;parent.add(mesh);
  let n=0;
  return {
    begin(){n=0},
    jet(start,end,t,w){
      if(n>=48||t<=0)return;
      for(const r of [-.62,1.1]){
        attrs[0].setXYZW(n,...start,t);attrs[1].setXYZW(n++,...end,r*w);
      }
    },
    end(){
      mesh.visible=n>0;g.instanceCount=n;
      if(n)for(const a of attrs){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true}
    }
  };
}
