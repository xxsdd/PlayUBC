import * as T from 'three';
import {campusReflection} from './glass-reflections.js';
import {nightUniform} from './sun.js';

const ink=0x0a101a, alloy=0xe3e7eb, brass=0xffb439, blue=0x064ddb, pearl=0xdceeff;
const axle=[0,Math.PI/2,0];
// Premultiplied blending combines occlusion and tail-light spill over
// roads, station tiles and independently modelled walkways in one draw.
export function groundPool(car){
  const material=new T.ShaderMaterial({
    transparent:true,premultipliedAlpha:true,depthWrite:false,
    uniforms:{extent:{value:new T.Vector2(car?1.01:.34,car?2.18:1.02)},night:nightUniform,stop:{value:0}},
    vertexShader:`varying vec2 road;
      void main(){road=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 road;uniform vec2 extent;uniform float night,stop;
      void main(){
        vec2 q=abs(road)-extent;
        float boundary=length(max(q,0.))+min(max(q.x,q.y),0.);
        float footprint=1.-smoothstep(-.29,.63,boundary);
        vec2 d=vec2(abs(road.x)-extent.x*.63,road.y+extent.y+.36);
        float tail=night*(.29+.71*stop)*exp(-dot(d*d,vec2(5.,1.88)));
        gl_FragColor=vec4(vec3(.36,.008,.004)*tail,.80*footprint);
      }`
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(car?4:3,car?9:7).rotateX(-Math.PI/2),material);
  mesh.position.y=.073;
  return mesh;
}
export function premiumMaterial(id){
  const common={side:T.DoubleSide,vertexColors:true};
  if(id==='lamp'||id==='brake'){
    const m=new T.MeshBasicMaterial(common);
    m.onBeforeCompile=shader=>{
      shader.uniforms.mNight=nightUniform;
      shader.fragmentShader='uniform float mNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
        'outgoingLight*=mix(1.36,3.8,mNight);\n#include <opaque_fragment>');
    };
    return m;
  }
  if(id==='solid')return new T.MeshStandardMaterial({...common,roughness:.61,metalness:.12});
  const metal=id==='alloy',glass=id==='glass';
  const m=new T.MeshPhysicalMaterial({...common,roughness:metal?.245:glass?.105:.25,
    metalness:metal?.86:glass?.24:.32,clearcoat:metal?.26:1,clearcoatRoughness:glass?.065:.096});
  m.customProgramCacheKey=()=> 'motorsport-'+id;
  m.onBeforeCompile=shader=>{
    if(metal){
      shader.uniforms.mNight=nightUniform;
      shader.fragmentShader='uniform float mNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 Rm=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float strip=exp(-abs(Rm.y-.22)*9.)+.52*exp(-abs(Rm.y+.54)*18.);
        outgoingLight+=diffuseColor.rgb*(.12+strip*.97)*mix(1.,.45,mNight);
        #include <opaque_fragment>`);
      return;
    }
    campusReflection(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 I=-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 R=reflect(normalize(I),N);
      vec3 light;
      vec3 sky=paneSky(N,R,length(I),light);
      vec3 reflected=paneLocal(cameraPosition+I,N,R,sky,light,length(I));
      float edge=pow(1.-clamp(dot(R,N),0.,1.),3.);
      float rim=exp(-abs(R.y-.16)*16.)+.48*exp(-abs(R.y+.42)*24.);
      vec3 cool=vec3(.52,.72,1.)*mix(1.,.68,pane_dark);
      // Let a body panel pick up the cool sky, warm pavement and passing canopy.
      // A wide grazing reflection sits under the narrow clear coat highlight.
      float upper=smoothstep(-.13,.28,R.y);
      vec3 floorLight=mix(vec3(.094,.083,.067),vec3(.037,.022,.013),pane_dark);
      reflected=mix(floorLight,reflected,.36+.64*upper);
      reflected+=cool*(rim*.49+.11*max(R.y,0.));
      float horizon=exp(-abs(R.y-.038)*21.);
      reflected+=mix(vec3(.39,.43,.48),vec3(.26,.165,.086),pane_dark)*horizon;
      float coat=pow(max(0.,dot(R,pane_sunDir)),165.)*pane_sunOn*(1.-pane_cloudCover);
      reflected+=vec3(2.1,1.72,1.23)*coat;
      // Broaden the glints from real, view-space overhead fixtures. The
      // projector attached to the vehicle itself is below the light cutoff.
      #if NUM_SPOT_LIGHTS > 0
      if(pane_dark>.01){
        vec3 rv=reflect(-normalize(vViewPosition),normal);
        for(int k=0;k<NUM_SPOT_LIGHTS;k++){
          vec3 delta=spotLights[k].position+vViewPosition;
          float d2=dot(delta,delta);
          float over=dot(delta,spotLights[k].direction);
          float strength=smoothstep(1.5,3.2,over)/(8.+d2);
          float glint=pow(max(0.,dot(normalize(delta),rv)),44.);
          reflected+=spotLights[k].color*strength*(glint*.57+.008);
        }
        #if NUM_SPOT_LIGHTS == 1 && NUM_SPOT_LIGHT_SHADOWS == 1
        for(int k=1;k<int(campusLamps[0].x);k+=3){
          vec4 rgb=campusLamps[k+1];
          if(rgb.a< -1.)continue;
          vec3 delta=(viewMatrix*vec4(campusLamps[k].xyz,1.)).xyz+vViewPosition;
          float over=dot(delta,mat3(viewMatrix)*campusLamps[k+2].xyz);
          float strength=smoothstep(1.5,3.2,over)/(8.+dot(delta,delta));
          float glint=pow(max(0.,dot(normalize(delta),rv)),44.);
          reflected+=rgb.rgb*strength*(glint*.57+.008);
        }
        #endif
      }
      #endif
      outgoingLight=outgoingLight*${glass?'.37':'.94'}+diffuseColor.rgb*${glass?'.025':'.164'}*mix(1.,.55,pane_dark)
        +reflected*(${glass?'.28':'.112'}+.54*edge);
      #include <opaque_fragment>`);
  };
  return m;
}

// Round the shoulder and the lower return, keep panel seams and shut lines crisp.
// Interpolate in the longitudinal direction, with a split normal on both caps.
export function coachShell(rows){
  const rails=rows.map(([z,w,y,b,h,t=.76])=>{
    const d=Math.min(.074,(b-y)*.32),a=Math.min(.014,(h-b)*.41);
    const side=[[.88*w,y],[.943*w,y+d*.35],[.962*w,y+d],[.988*w,b-d],
      [w,b-d*.32],[.998*w,b],[.979*w,b+a],[t*w,h-a],[.65*t*w,h],[0,h+.004]];
    return [...side,...side.slice(0,-1).reverse().map(([x,l])=>[-x,l])].map(([x,l])=>new T.Vector3(x,l,z));
  });
  const n=rails[0].length,steps=(rows.length-1)*4;
  const curves=rails[0].map((_,i)=>new T.CatmullRomCurve3(rails.map(r=>r[i])).getPoints(steps));
  const vertices=[],index=[];
  for(let k=0;k<=steps;k++)for(let j=0;j<n;j++){
    vertices.push(curves[j][k]);
    const a=k*n+j,b=k*n+(j+1)%n;
    if(k<steps)index.push(a,b,b+n,a,b+n,a+n);
  }
  for(const k of [0,steps]){
    const base=vertices.length;
    for(const rail of curves)vertices.push(rail[k]);
    for(let j=1;j<n-1;j++)index.push(base,base+j+(k?0:1),base+j+(k?1:0));
  }
  const g=new T.BufferGeometry().setFromPoints(vertices).setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function forgedWheel(batch,car){
  const {add,disc,bar,finish}=batch,r=car?.343:.322,w=car?.142:.087;
  const ring=(x,radius,width,c,f='alloy')=>add(new T.TorusGeometry(radius,width,8,56),c,f,[x,0,0],axle);
  // Lathed tyre with a flat rolling surface on the car and two tread grooves.
  const profile=[[r-.104,.64],[r-.076,.95],[r-.047,1],[r-.021,.96],[r-.004,.79],
    [r,.58],[r-.006,.55],[r,.52],[r,.22],[r-.006,.19],[r,.16]];
  const contour=[...profile,[r,0],...profile.slice().reverse().map(([h,u])=>[h,-u])];
  add(new T.LatheGeometry(contour.map(([h,u])=>new T.Vector2(h-(car?0:.028*u*u),u*w)),56),
    0x171923,'solid',[0,0,0],[0,0,Math.PI/2]);
  disc(ink,.088,w*1.96,[0,0,0],'solid',true);
  if(car)disc(0x202734,.242,.11,[0,0,0],'solid',true);
  for(const s of [-1,1]){
    const x=s*w*.94;
    ring(x,r-.086,.014,car?alloy:brass);
    ring(x,r-.071,.004,car?0x92999e:pearl);
    ring(x*.71,r-.095,.013,ink,'solid');
    disc(0x9199a0,.187,.01,[x*.65,0,0],'alloy',true);
    ring(x*.7,.13,.007,0x444954);
    disc(0x222831,.111,.019,[x*.71,0,0],'solid',true);
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12;
      disc(ink,.008,.006,[x*.72,.16*Math.cos(a),.16*Math.sin(a)],'solid',true);
    }
    for(let j=0;j<5;j++){
      const a=j*Math.PI*.4;
      const point=(d,l=0,p=1)=>[x*p,d*Math.cos(a+l),d*Math.sin(a+l)];
      for(const k of [-1,1])bar(car?alloy:0xb6c1ca,car?.014:.011,point(.058,.045*k,.92),point(r-.088,k*.19+.08),'alloy');
      disc(alloy,.009,.015,point(.049,0,1.05),'alloy',true);
    }
    disc(0x353e4b,.058,.027,[x,0,0],'alloy',true);
    disc(car?brass:alloy,.034,.038,[x,0,0],'alloy',true);
  }
  return finish();
}

export function fullFace(batch){
  const {add,disc,bar,finish}=batch;
  const dome=(tint,d,p,f)=>add(new T.SphereGeometry(1,36,22).scale(...d),tint,f,p);
  dome(blue,[.162,.183,.187],[0,.013,-.008],'paint');
  dome(ink,[.164,.098,.135],[0,.012,.078],'solid');
  dome(0x112630,[.165,.084,.14],[0,.014,.079],'glass');
  dome(blue,[.14,.064,.124],[0,-.094,.069],'paint');
  for(const s of [-1,1]){
    disc(0x383e45,.039,.017,[s*.158,.015,.05],'alloy',true);
    disc(alloy,.018,.02,[s*.158,.015,.05],'alloy',true);
    const path=new T.CatmullRomCurve3([[.067,.122,.12],[.073,.175,.035],[.083,.147,-.091],[.066,.061,-.173],[.04,-.046,-.18]].map(([x,y,z])=>new T.Vector3(s*x,y,z)));
    add(new T.TubeGeometry(path,20,.009,6),pearl,'paint');
    bar(ink,.009,[s*.033,-.082,.19],[s*.084,-.054,.15]);
  }
  return finish();
}
