import * as T from 'three';
import {tideTime} from './shore-tide.js';

// Small independent orbits over open water. Wing folding, banking and all
// per-bird motion run on the GPU in one batch, never in the collision mesh.
export function gullFlight(scene,sky){
  const xyz=[],tints=[],flight=[],offset=[];
  const white=[.83,.855,.865],gray=[.47,.54,.61],black=[.033,.04,.06],ochre=[.74,.45,.09];
  function add(x,z,rx,rz,h,rate,phase,size){
    const tri=(a,b,c,col)=>{
      for(const p of [a,b,c]){
        xyz.push(...p);tints.push(...col);
        flight.push(rx,rz,rate,phase);offset.push(x,h,z,size);
      }
    };
    const strip=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col);};
    const front=[0,.021,.207],belly=[0,-.067,.028],back=[0,.06,.022],tail=[0,.005,-.201];
    for(const s of [-1,1]){
      const side=[s*.071,0,.012];
      tri(front,belly,side,white);tri(front,side,back,white);
      tri(side,belly,tail,white);tri(side,tail,back,gray);
      tri([0,.078,.198],front,[s*.04,.04,.124],white);
      tri([s*.04,.04,.124],back,front,white);
      tri(front,[0,.03,.259],[0,.046,.187],ochre);
      tri([0,.002,-.295],[s*.113,.008,-.268],[0,.009,-.119],white);
      const a=[s*.038,.02,.109],b=[s*.331,.085,.115],c=[s*.397,.079,-.063],d=[s*.041,.008,-.114];
      const e=[s*.543,.037,.039],f=[s*.599,.033,-.09];
      strip(a,b,c,d,gray);strip(b,e,f,c,white);
      tri(e,[s*.726,-.005,-.086],f,black);
      tri(e,[s*.691,-.012,-.125],f,black);
    }
  }
  add(-961,-505,41,18,10,.171,-.82,1.13);
  add(-960,-515,49,23,12,.143,-.62,1);
  add(-947,-517,43,19,9,.153,-.25,1.05);
  add(-970,-521,37,18,15,.19,.41,.97);
  add(-846,-613,46,22,17,.184,1.87,1.1);
  add(-828,-635,54,23,11,.169,2.21,1.04);
  add(-1267,74,19,47,14,.193,.83,1.05);
  add(-1276,67,27,49,11,.152,.95,.99);
  const geometry=new T.BufferGeometry();
  for(const [attr,data,n] of [['position',xyz,3],['tint',tints,3],['flight',flight,4],['offset',offset,4]]){
    geometry.setAttribute(attr,new T.Float32BufferAttribute(data,n));
  }
  geometry.boundingSphere=new T.Sphere(new T.Vector3(-1050,16,-282),490);
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{seconds:tideTime,day:sky.sunOn,horizon:sky.horizon},
    vertexShader:`
      uniform float seconds,day;
      uniform vec3 horizon;
      attribute vec3 tint;attribute vec4 flight,offset;varying vec3 col;
      void main(){
        float phase=flight.w+seconds*flight.z;
        vec3 pos=offset.xyz;
        pos.xz+=flight.xy*vec2(sin(phase),cos(phase));
        pos.y+=2.05*sin(phase*1.87)+.5*sin(phase*4.1);
        vec2 forward=normalize(flight.xy*vec2(cos(phase),-sin(phase)));
        float bank=-.048-.25*pow(abs(sin(phase)),4.);
        float beat=seconds*19.8+7.*flight.w;
        float flap=smoothstep(.1,.68,sin(phase*4.4+flight.w));
        float hinge=.056+.49*flap*sin(beat);
        vec3 p=position*offset.w;
        float span=max(0.,abs(position.x)-.066);
        p.y+=span*sin(hinge)*offset.w+.082*flap*max(span-.23,0.)*sin(beat-1.2);
        p.x*=cos(hinge);
        p.xy=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p.xy;
        pos.xz+=forward*p.z+vec2(-forward.y,forward.x)*p.x;
        pos.y+=p.y;
        float mist=smoothstep(100.,340.,length(pos-cameraPosition));
        col=mix(tint*(.12+.685*day),horizon,mist);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`varying vec3 col;
      void main(){
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  const flock=new T.Mesh(geometry,material);
  flock.userData.noAutoCast=true;flock.name='Coastal gulls';
  scene.add(flock);
  return map=>{flock.visible=!map&&sky.sunOn.value>.24;};
}
