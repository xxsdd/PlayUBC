import {dropShader} from './campus-weather.js';
import * as T from 'three';

// Water jets use the same phase and aperture centres as their wavefronts.
// Positions are local to the surveyed plaza. The reflected camera and
// handheld camera see the same time and geometry.
export const ripples=dropShader+`
      varying vec2 p;
      varying vec3 plazaPoint;
      uniform float phase,dark;
      uniform mat4 plazaMatrix;
      uniform sampler2D plazaImage;
      uniform float plazaFade;
      float hash(vec2 v){
        vec3 p3=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float wave(vec2 v){
        vec2 a=floor(v),t=fract(v);
        t=t*t*(3.-2.*t);
        return mix(mix(hash(a),hash(a+vec2(1,0)),t.x),mix(hash(a+vec2(0,1)),hash(a+1.),t.x),t.y)-.5;
      }
      void main(){
        vec2 drift=vec2(phase*.74,-phase*.42);
        float a=wave(p*vec2(3.1,5.)+drift);
        float b=wave(p*vec2(6.7,10.)-drift*1.4+.82*a);
        float small=wave((p+vec2(.2*b,.08*a))*vec2(24.,36.)+drift*3.1);
        vec2 tilt=vec2(.40*a+.44*b,.72*b+.29*a)+small*.32;
        float light=0.,foam=0.,wavelet=0.;
        for(int i=0;i<31;i++){
          float f=float(i)/30.,angle=1.25+7.9*f;
          vec2 source=vec2(-.65,-.10)+(6.75-5.6*f)*vec2(cos(angle),-sin(angle));
          vec2 delta=p-source;
          float r=length(delta);
          if(r>2.9)continue;
          float damp=exp(-1.34*r)*(1.-smoothstep(2.,2.9,r));
          float front=sin(r*31.-phase*6.+float(i)*2.19+1.4*a)*damp;
          tilt+=delta/max(r,.01)*.64*front;
          wavelet+=front;
          light+=exp(-2.5*r)*(.83+.31*front+.28*b);
          foam+=(1.-smoothstep(.02,.35,r))*(.69+.46*small+.3*b+.17*front);
        }
        float incidence=abs(normalize(cameraPosition-plazaPoint).y);
        vec3 bed=mix(vec3(.038,.064,.055),vec3(.095,.142,.128),.51+.37*a+.49*b+.28*small);
        vec3 col=mix(bed,vec3(.008,.017,.024),dark);
        if(plazaFade>.001){
          vec4 clip=plazaMatrix*vec4(plazaPoint,1.);
          vec2 uv=clip.xy/clip.w*.5+.5;
          uv+=(vec2(.034,.078)*tilt+vec2(.003,.005)*wavelet)*(.84+.42*incidence);
          vec2 edge=min(uv,1.-uv);
          float weight=smoothstep(.001,.027,min(edge.x,edge.y));
          vec3 env=texture2D(plazaImage,uv,clamp(-.72+light*.39,-1.,1.)).rgb;
          float fresnel=.11+.83*pow(1.-clamp(incidence+.15*tilt.y,.025,.96),3.);
          col=mix(col,env*vec3(.83,.921,.98),fresnel*plazaFade*weight*(1.-.36*min(1.,light)));
        }
        float glint=smoothstep(.32,.63,tilt.y+.37*tilt.x);
        col+=vec3(.28,.35,.38)*glint*(1.-dark*.68);
        col+=max(0.,wavelet)*vec3(.039,.052,.063);
        col+=light*mix(vec3(.018,.027,.032),vec3(.78,.52,.249),dark);
        col=mix(col,mix(vec3(.81,.91,.95),vec3(1.61,1.13,.63),dark),min(foam,.88));
        float recess=length(p-vec2(3.66,-1.32));
        if(recess<1.45)col=vec3(.021,.030,.031)*(.75-.43*dark+a*.16);
        if(rainRate>.01)col+=vec3(.22,.26,.31)*dropRings(p,phase)*(1.-dark*.7);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`;

export function installJets(root,uniforms,y){
  const point=[],state=[],body=[],flow=[],indices=[];
  let seed=2407;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const level=y+.25;
  for(let j=0;j<31;j++){
    const fraction=j/30,radius=6.75-5.6*fraction,angle=1.25+7.9*fraction;
    const h=.43+.46*(.5+.5*Math.cos(angle*2.05+.8))+.13*rand();
    const x=-.65+radius*Math.cos(angle),z=.10+radius*Math.sin(angle);
    for(let row=0;row<=20;row++){
      const t=row/20;
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,idx=body.length/3;
        body.push(x,level+t*h,z);flow.push(t,a,j+rand()*.09);
        if(row<20){
          const next=i===11?idx-11:idx+1;
          indices.push(idx,idx+12,next, next,idx+12,next+12);
        }
      }
    }
    for(let k=0;k<320;k++){
      point.push(x,level,z);
      const splash=k<75;
      const height=splash?.025+.115*rand():h*(.61+.46*rand());
      state.push(height,rand()*6.283185,rand(),splash?.18+.23*rand():.042+.172*rand());
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(body,3));
  geo.setAttribute('flow',new T.Float32BufferAttribute(flow,3));geo.setIndex(indices);
  const jetMat=new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,side:T.DoubleSide,
    vertexShader:`attribute vec3 flow;uniform float phase;
      varying vec3 stream;
      void main(){
        float t=flow.x;
        float a=flow.y,idx=flow.z;
        vec3 p=position;
        float w=sin(t*17.-phase*9.+idx+cos(3.*a));
        float f=.055+.014*w+.010*sin(4.*a+t*12.-phase*13.)+.035*t;
        f*=1.-.62*smoothstep(.87,1.,t);
        p.xz+=vec2(cos(a),sin(a))*f+vec2(.017*sin(t*7.+phase*2.+idx),.016*t*t);
        p.y+=t*t*.031*w;
        stream=flow;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 stream;uniform float phase,dark;
      void main(){
        float a=stream.y,t=stream.x;
        float stripe=.5+.5*sin(a*7.+stream.z+sin(t*10.-phase*8.+a));
        float froth=.5+.5*sin(t*72.-phase*31.+a*2.);
        vec3 colour=mix(vec3(.65,.81,.89),vec3(1.32,.92,.48),dark);
        float alpha=(.43+.24*stripe+.18*froth)*(1.-smoothstep(.64,1.,t));
        gl_FragColor=vec4(colour*(.73+.31*stripe+.16*froth),alpha);
        #include <colorspace_fragment>
      }`});
  const core=new T.Mesh(geo,jetMat);core.userData.noAutoCast=true;root.add(core);
  const mist=new T.BufferGeometry();
  mist.setAttribute('position',new T.Float32BufferAttribute(point,3));
  mist.setAttribute('drop',new T.Float32BufferAttribute(state,4));
  mist.computeBoundingSphere();mist.boundingSphere.radius+=1.5;
  const mistMat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 drop;uniform float phase;
      varying float scatter;
      void main(){
        // Ballistic flight under g=9.81 m/s², ending at the pool surface.
        float t=fract(phase/sqrt(8.*drop.x/9.81)+drop.z);
        vec3 p=position;
        p.y+=4.*drop.x*t*(1.-t);
        p.xz+=vec2(cos(drop.y),sin(drop.y))*drop.w*(.18+t);
        p.x+=.04*t*t;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((10.+14.*drop.z)/max(.5,-v.z),.8,3.4);
        scatter=.34+.51*drop.z;
      }`,
    fragmentShader:`varying float scatter;uniform float dark;
      void main(){
        vec2 st=(gl_PointCoord-.5)*vec2(2.45,2.);
        float a=1.-dot(st,st);if(a<=0.)discard;
        gl_FragColor=vec4(mix(vec3(.93,1.1,1.17),vec3(1.51,1.19,.64),dark),a*scatter);
        #include <colorspace_fragment>
      }`});
  const spray=new T.Points(mist,mistMat);spray.renderOrder=2;root.add(spray);
}
