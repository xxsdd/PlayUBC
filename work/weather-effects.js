import {leafFall} from './plants29.js'
import * as T from 'three'
import {weather as w,blendWeather} from './campus-weather.js'

// One camera-centred, world-locked particle volume per active precipitation type.
export function weatherEffects(scene){
 const scale=globalThis.__ubcMobile?.38:1
 function layer(type,count){
  const rain=type===0,leaf=type===2
  const n=Math.ceil(count*scale),geo=new T.BufferGeometry(),pos=new Float32Array(3*n*(rain?2:1))
  for(let i=0;i<pos.length;){
   const x=Math.random()*36,y=Math.random()*18,z=Math.random()*36
   pos.set([x,y,z],i);i+=3
   if(rain){pos.set([x,y,z],i);i+=3}
  }
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  const uniforms={travel:{value:new T.Vector3()},tail:{value:new T.Vector3()},weight:{value:0},sunlight:{value:1},phase:{value:0},sizePx:{value:1}}
  const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
   vertexShader:`uniform vec3 travel,tail; uniform float phase,sizePx;varying float fade,seed;
   void main(){
    seed=fract(position.x*12.29+position.y*9.61);
    vec3 p=mod(position+travel-cameraPosition+vec3(18.,5.,18.),vec3(36.,18.,36.))-vec3(18.,5.,18.);
    ${rain?'p+=tail*float(gl_VertexID%2);':'p.xz+=vec2(sin(phase+seed*61.),cos(phase*.7+seed*17.))*.54;'}
    float d=length(p);
    fade=smoothstep(.75,2.4,d)*(1.-smoothstep(11.,17.,d));
    gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
    gl_PointSize=clamp(sizePx*(.68+seed*.6)/max(1.,gl_Position.w),1.,${leaf?'14.':'7.'});
   }`,
   fragmentShader:`varying float fade,seed;uniform float sunlight,phase,weight;
   void main(){
    float a=fade*weight;
    ${rain?'vec3 tint=vec3(.55,.73,.88);':leaf?`
     vec2 q=gl_PointCoord-.5;float t=phase*2.+seed*39.;q=mat2(cos(t),sin(t),-sin(t),cos(t))*q;
     a*=1.-smoothstep(.32,.5,length(q*vec2(1.,1.5+abs(sin(t)))));
     vec3 tint=mix(vec3(.61,.08,.012),vec3(.96,.56,.04),seed);`:`
     a*=1.-smoothstep(.2,.5,length(gl_PointCoord-.5));vec3 tint=vec3(.92,.96,1.);`}
    gl_FragColor=vec4(tint*sunlight,a);
    #include <colorspace_fragment>
   }`})
  const obj=rain?new T.LineSegments(geo,mat):new T.Points(geo,mat)
  obj.visible=false;obj.frustumCulled=false;obj.renderOrder=900;scene.add(obj)
  return (amount,dt,night)=>{
   obj.visible=amount>.008
   if(!obj.visible)return
   geo.setDrawRange(0,Math.ceil(n*Math.sqrt(amount))*(rain?2:1))
   uniforms.weight.value=(rain?.47:.96)*Math.sqrt(amount)
   uniforms.sunlight.value=1-night*(leaf?.9:.65)
   uniforms.phase.value+=Math.min(.12,dt)
   uniforms.sizePx.value=(leaf?.093:.029)*Math.min(1200,innerHeight)
   const v=uniforms.tail.value.set(w.wx*(rain?.62:.85),rain?-12-w.rain*6:leaf?-.92:-1.75,w.wz*(rain?.62:.85))
   const p=uniforms.travel.value.addScaledVector(v,Math.min(.12,dt))
   p.x%=36;p.y%=18;p.z%=36
   v.multiplyScalar(-.018)
  }
 }
 const rain=layer(0,10500),snow=layer(1,8500),leaves=layer(2,145)
 let last
 return (date,now,hidden,night)=>{
  const dt=Math.max(0,(now-(last??now))*.001);last=now
  blendWeather(dt)
  const fall=leafFall.amount
  rain(hidden?0:w.rain,dt,night);snow(hidden?0:w.snow,dt,night);leaves(hidden?0:fall*(1-w.pack),dt,night)
 }
}
