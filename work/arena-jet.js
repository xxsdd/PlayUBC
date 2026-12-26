import * as T from 'three';

// A brush of five curved tongues per cast, tapering from the palm to gold tips.
// Their centre lines live in world space. Project each tangent to keep the
// silhouette readable from the side and from the shoulder in a single draw.
export function fireJets(parent,noiseTex,lite){
  const grid=new T.PlaneGeometry(1,1,lite?32:54,2);
  const g=new T.InstancedBufferGeometry();
  g.setIndex(grid.index);g.setAttribute('position',grid.attributes.position);
  const attrs=['source','target'].map(name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(4*128),4).setUsage(T.DynamicDrawUsage);
    g.setAttribute(name,a);return a;
  });
  const mat=new T.ShaderMaterial({
    uniforms:{noiseTex},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 source,target;
      varying vec4 flow;
      varying vec3 eye;
      vec3 plume(vec3 delta,vec3 right,vec3 up,float u){
        float j=target.w,s=sign(j),t=source.w,echo=step(2.5,abs(j));
        float outside=step(1.5,abs(j))-echo,center=1.-abs(s);
        float k=u*min(1.,t*5.)*(1.-outside*.23-center*.05);
        float base=min(1.,length(delta)/10.)*(1.-echo*.56);
        float spread=sin(k*1.64)*base,phase=13.*k-t*11.+j*2.;
        float lateral=s*(1.78+outside*1.25+.31*sin(phase*.7))+.34*sin(phase);
        float lift=mix(.39+.49*sin(phase*.62)-.75*outside,1.43+.38*sin(phase*.5),center);
        float tip=(2.2+.6*s-.64*outside+.42*cos(phase*.9))*base*k*k*k;
        return source.xyz+k*delta+right*(spread*lateral+.38*tip)+up*(spread*lift+tip);
      }
      void main(){
        float u=position.x+.5,t=source.w,j=target.w;
        vec3 delta=target.xyz-source.xyz,axis=normalize(delta);
        vec3 right=normalize(cross(abs(axis.y)>.995?vec3(1,0,0):vec3(0,1,0),axis));
        vec3 up=cross(axis,right);
        vec3 p=plume(delta,right,up,u);
        eye=(viewMatrix*vec4(p,1.)).xyz;
        vec3 tanEye=mat3(viewMatrix)*(plume(delta,right,up,u+.003)-p);
        vec2 tangent=tanEye.xy*(-eye.z)+eye.xy*tanEye.z;
        vec2 normal=normalize(vec2(-tangent.y,tangent.x)+vec2(1.e-6));
        float width=(.08+.68*min(1.,length(delta)/10.))*mix(1.,.47,step(1.5,abs(j)));
        width*=pow(max(.0,sin(3.14159*u)),.79)*(.81+.27*sin(17.*u-t*12.+j))+.018;
        eye.xy+=normal*width*position.y*2.;
        flow=vec4(u,position.y*2.,t,j);
        gl_Position=projectionMatrix*vec4(eye,1.);
      }`,
    fragmentShader:`
      uniform sampler2D noiseTex;
      varying vec4 flow;
      varying vec3 eye;
      void main(){
        float u=flow.x,v=flow.y,t=flow.z,j=flow.w;
        float curl=v+.144*sin(13.*u-13.*t+j)+.07*sin(24.*u+3.*v-t*17.);
        vec2 uv=vec2(u*.115-t*.18,j*.219+curl*.102);
        float wash=texture2D(noiseTex,uv).r;
        float wisps=texture2D(noiseTex,uv*vec2(1.6,4.5)+t*.037).r;
        float n=.62*wash+.38*wisps;
        float heat=1.-abs(curl)+1.08*(n-.51)-.21*u+.095*sin(curl*22.+u*9.-t*5.);
        float fringe=1.-smoothstep(.015,.085,abs(heat-.28));
        float spark=smoothstep(.54,.98,u+.28*(wash-.4));
        vec3 col=mix(vec3(.002,.026,.069),vec3(.009,.39,.39),smoothstep(.07,.53,heat));
        col=mix(col,vec3(.14,.95,.76),smoothstep(.47,.94,heat));
        col=mix(col,vec3(1.,.57,.083),max(fringe*(.38+.58*wisps),max(spark,smoothstep(.84,1.04,heat))));
        col=mix(col,vec3(1.,.983,.73),smoothstep(.8,1.18,heat+.29*spark));
        float alpha=smoothstep(.08,.26,heat)*(1.-smoothstep(.77,1.,abs(v)));
        alpha*=smoothstep(0.,.06,u)*(1.-smoothstep(.59,1.02,t+.15*(1.-u)+.24*(.5-n)));
        alpha*=smoothstep(.45,1.52,-eye.z)*(.12+.88*smoothstep(.014,.051,length(eye.xy)/max(.1,-eye.z)));
        gl_FragColor=vec4(col,alpha*.96);
        #include <colorspace_fragment>
      }`
  });
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(g,mat);
  mesh.frustumCulled=false;mesh.renderOrder=14;mesh.userData.noAutoCast=true;parent.add(mesh);
  let n=0;
  return {
    begin(){n=0},
    jet(start,end,t,side){
      if(t<=0||t>=1.04)return;
      for(const j of side?[3*side,-3*side]:[-2,2,-1,1,0]){
        if(n>=128)break;
        attrs[0].setXYZW(n,...start,t);attrs[1].setXYZW(n++,...end,j);
      }
    },
    end(){
      mesh.visible=n>0;g.instanceCount=n;
      if(n)for(const a of attrs){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true}
    }
  };
}
