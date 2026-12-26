import * as T from 'three';
import {floorAt} from './arena-rules.js';

// Two whorls of cupped petals per cast. Bend the grid in the vertex stage
// so silhouettes hold up from the flanks as well as the chase camera.
export function lotus(parent,noiseTex,lite){
  const plane=new T.PlaneGeometry(2,1,lite?8:12,lite?12:20);
  const geo=new T.InstancedBufferGeometry(),max=14*(lite?6:12);
  geo.setAttribute('position',plane.attributes.position);geo.setIndex(plane.index);
  const [base,blade]=['origin','blade'].map(name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name,a);return a;
  });
  const mat=new T.ShaderMaterial({
    uniforms:{noiseTex},transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`
      attribute vec4 origin,blade;
      varying vec4 leaf;
      varying vec2 life;
      void main(){
        float u=position.y+.5,v=position.x,t=origin.w,inner=step(blade.z,0.);
        float curve=sin(3.14159*u),rib=pow(max(.0,curve),.83);
        float rise=smoothstep(.0,.26,t),spread=smoothstep(.02,.65,t);
        float height=(1.53+.21*inner-spread*(.97-.58*inner))*rise;
        float width=abs(blade.z)*(.39+.11*inner)*rib;
        float lateral=width*(v+.15*u);
        float reach=abs(blade.z)*(.74*u+.26*u*u*u);
        vec2 offset=mat2(blade.x,blade.y,-blade.y,blade.x)*vec2(reach,lateral);
        float fold=height*(u*u+.23*curve*v*v+.065*sin(6.*u+v)*curve);
        vec3 p=origin.xyz+vec3(offset.x,fold+.14*inner*rise+reach*blade.w,offset.y);
        vec4 eye=viewMatrix*vec4(p,1.);
        leaf=vec4(v,u,inner,blade.x);
        life=vec2(t,smoothstep(1.22,3.1,-eye.z)*rise);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform sampler2D noiseTex;
      varying vec4 leaf;
      varying vec2 life;
      void main(){
        float u=leaf.y,v=abs(leaf.x),t=life.x;
        vec2 uv=vec2(leaf.x+.16*sin(3.*u),u);
        float wash=texture2D(noiseTex,uv*vec2(.19,.075)+leaf.w).r;
        float fibres=texture2D(noiseTex,uv*vec2(1.2,.13)).r;
        float ink=.69*wash+.31*fibres;
        // Jade gathers at the roots and between petals. Leave a band of
        // warm paper in each fold so overlapping petals retain a silhouette.
        float root=1.-smoothstep(.14,.64,u);
        float tone=.47*u+.52*v*v+.39*(ink-.5)+.56*root-.11*leaf.z;
        vec3 col=mix(vec3(.97,.885,.655),vec3(.004,.164,.176),smoothstep(.21,.88,tone));
        float vein=pow(.5+.5*cos(32.*leaf.x+2.6*sin(u*6.)+4.*fibres),5.);
        col=mix(col,vec3(.94,.995,.87),(.29+.28*vein)*(1.-v)*smoothstep(.3,.83,u));
        float w=clamp(fwidth(v),.003,.076);
        float edge=smoothstep(.96-w,1.-w,v);
        float gleam=pow(max(.0,cos(u*8.-t*10.+leaf.w*9.)),8.);
        vec3 foil=mix(vec3(.91,.35,.041),vec3(1.,.976,.66),.27*ink+.72*gleam);
        col=mix(col,foil,max(edge,.44*vein*smoothstep(.56,.89,ink)));
        float veil=1.-smoothstep(.91,1.62,t+.22*(.5-ink)+.14*(1.-u));
        gl_FragColor=vec4(col,life.y*veil*(.72+.19*edge+.08*leaf.z)*smoothstep(.03,.36,u));
        #include <colorspace_fragment>
      }`
  });
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;mesh.userData.noAutoCast=true;mesh.renderOrder=13;
  parent.add(mesh);
  let n=0;
  return {
    begin(){n=0},
    open(x,z,t){
      if(n+14>max)return;
      const y=floorAt(x,z);
      for(let i=0;i<14;i++){
        const inner=+(i>=8),age=t-.047*inner;
        const a=i*Math.PI/(4-inner)+.18*age+.49*inner;
        const r=(3.58-1.63*inner+.16*Math.cos(i*9))*(1-(1-Math.min(1,Math.max(0,age)*1.58))**3);
        // Sign selects a whorl. A single radial height probe keeps each
        // petal above the sloping western field without a texture lookup.
        const dx=Math.cos(a),dz=Math.sin(a),grade=(floorAt(x+3*dx,z+3*dz)-y)/3;
        base.setXYZW(n,x,y+.225,z,age);
        blade.setXYZW(n++,dx,dz,inner?-r:r,grade);
      }
    },
    end(){
      geo.instanceCount=n;mesh.visible=n>0;
      if(n)for(const a of [base,blade]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true}
    }
  };
}
