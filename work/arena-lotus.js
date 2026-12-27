import * as T from 'three';

// One fan per cast, two staggered whorls per fan. Fold the blade along
// its midrib in world space so the silhouette changes from every angle.
export function lotus(parent,noiseTex,lite){
  const grid=new T.PlaneGeometry(2,2,lite?9:15,lite?4:6),g=new T.InstancedBufferGeometry();
  g.setIndex(grid.index);g.setAttribute('position',grid.attributes.position);
  const fan=new T.InstancedBufferAttribute(new Float32Array(64*4),4,false,16).setUsage(T.DynamicDrawUsage);
  g.setAttribute('fan',fan);
  const m=new T.ShaderMaterial({
    uniforms:{noiseTex},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 fan;
      varying vec4 blade;
      varying float visibility;
      void main(){
        float j=mod(float(gl_InstanceID),16.),k=mod(j,2.);
        float u=position.x*.5+.5,v=position.y,t=fan.w-.055*k;
        float b=smoothstep(.0,.55,t),a=.392699*j+.56*b+.42*u+fan.x*.7;
        float sway=sin(7.3*j+fan.z);
        float r=.4+u*(.58+(4.67-k*1.72+sway*.36)*b)+.69*b*b;
        float w=pow(max(.0,sin(3.14159*u)),.72)*(.36+b)*(1.12-.29*k);
        float y=.07+u*(1.+.83*k+.23*sway+1.13*sin(3.14*b))*(1.-.8*b*b);
        y+=w*(.52*v*v-.36*sin(3.14*u))+.25*u*sin(7.*u+t*5.+j);
        vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(r,v*w);
        vec4 eye=viewMatrix*vec4(fan.x+p.x,fan.y+y,fan.z+p.y,1.);
        gl_Position=projectionMatrix*eye;
        blade=vec4(u,v,t,j);
        visibility=smoothstep(1.3,3.1,-eye.z)*smoothstep(-.02,.09,t);
      }`,
    fragmentShader:`
      varying vec4 blade;
      varying float visibility;
      uniform sampler2D noiseTex;
      void main(){
        float u=blade.x,v=blade.y,t=blade.z;
        vec2 st=vec2(u-.38*t,v+.32*u*u+blade.w);
        float silk=texture2D(noiseTex,st*vec2(.09,.48)).r;
        float dust=texture2D(noiseTex,st*.32).r;
        float l=abs(v+.16*(silk-.5));
        float hot=smoothstep(.06,.52,u)*(.12+.48*silk+.26*dust);
        float seam=exp(-47.*abs(l-.045))+.96*smoothstep(.73,.96,l);
        vec3 col=mix(vec3(.008,.002,.005),vec3(.92,.024,.002),smoothstep(.34,.72,hot+.22*v));
        col+=vec3(1.,.45,.063)*(seam+hot*hot*.13)*(.46+1.46*u)+vec3(1.,.79,.42)*pow(u,10.);
        float burn=1.-smoothstep(.36,.68,t+.23*(dust-.5)+.19*silk-.21*u);
        gl_FragColor=vec4(col,visibility*burn*(.66+.26*hot+.15*seam)*(1.-smoothstep(.79,1.12,l+.11*dust)));
        #include <colorspace_fragment>
      }`
  });
  m.forceSinglePass=true;
  const mesh=new T.Mesh(g,m);
  mesh.userData.noAutoCast=true;mesh.frustumCulled=false;mesh.renderOrder=9;
  mesh.visible=false;parent.add(mesh);
  let n;
  return {
    begin(){n=0},
    add(x,y,z,t){if(t<.95&&n<fan.count)fan.setXYZW(n++,x,y,z,t)},
    end(){
      g.instanceCount=n*16;mesh.visible=n>0;
      if(n){fan.clearUpdateRanges();fan.addUpdateRange(0,n*4);fan.needsUpdate=true}
    }
  };
}

export const inkFloor=`
  uniform sampler2D noiseTex;
  float n(vec2 p){return texture2D(noiseTex,p).r-.5;}
  float wash(vec2 p){
    return n(p)*.56+n(p*2.37+.6)*.29+n(p*6.1)*.15;
  }
  const vec3 coal=vec3(.007,.002,.006),sun=vec3(1.,.51,.088),red=vec3(.91,.024,.002);

  vec4 trail(vec2 p,float t){
    float u=.5+.5*p.x,w=wash(p*vec2(.37,.14));
    float age=t-.28*u;
    float edge=abs(p.y+.16*w)/(.17+.63*u)+.71*w;
    float a=smoothstep(.08,.45,u)*(1.-smoothstep(.77,1.,u));
    a*=smoothstep(.0,.12,age)*(1.-smoothstep(.67,1.28,age+.31*w));
    float heat=(.84+smoothstep(.16,.41,w))*(1.-smoothstep(.46,.92,age));
    return vec4(coal+vec3(1.,.28,.018)*heat,.36*a*(1.-smoothstep(.0,1.,edge)));
  }

  vec4 bloom(vec2 p,float t){
    float d=length(p),r=1.-pow(1.-smoothstep(.0,.59,t),2.);
    if(d>r+.05)discard;
    vec2 axis=p/max(.001,d);
    float wet=wash(p*.25),grain=n(p*1.83),ink=wash(axis*.26+p*.07);
    float edge=d-.957*r+.062*wet+.048*ink;
    float wave=exp(-43.*abs(edge));
    float a=atan(p.y,p.x)+.48*d;
    float fold=abs(cos(a*4.));
    float rib=smoothstep(.91,1.,fold+.061*ink);
    float lobe=d-r*(.92-.56*sqrt(1.-fold))+.067*wet+.022*grain;
    float line=exp(-36.*abs(lobe))+.59*rib*(1.-smoothstep(.39,.94,d));
    float glow=1.-smoothstep(.3,1.28,t+.12*grain);
    vec3 hue=mix(coal,red,smoothstep(-.24,.17,lobe+.51*ink+.43*wet)*glow);
    hue+=sun*(wave*1.63+line+.41*wet)*(.25+1.48*glow);
    float fade=1.-smoothstep(.63,1.47,t+.46*wet+.23*grain+.17*ink);
    float alpha=(1.-smoothstep(-.22,.03,edge))*(.46+.27*wet+.16*grain)+.7*line+wave;
    return vec4(hue,min(1.,alpha)*fade*(1.-smoothstep(.96,1.,d)));
  }
`;
