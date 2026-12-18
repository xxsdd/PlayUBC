import * as T from 'three';
import {carillonModule} from './finish-carillon.js';
import {foundation} from './building-foundations.js';
import {world} from './simulation.js';
import {box} from './landscape.js';
import aggregate from './thunderbird-aggregate.jpg';
import {applySurvey} from './surface23.js';

function shaftConcrete(level,night,centre,angle){
  const grain=new T.TextureLoader().load(aggregate);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=4;
  const surface=new T.MeshStandardMaterial({color:'#c3c1b4',roughness:.94});
  surface.onBeforeCompile=shader=>{
    shader.uniforms.rockGrain={value:grain};
    shader.uniforms.dialNight=night;
    shader.vertexShader='varying vec3 shaftPos;\n'+shader.vertexShader.replace('#include <project_vertex>',
      'shaftPos=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
    shader.fragmentShader='uniform sampler2D rockGrain; uniform float dialNight; varying vec3 shaftPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // Shaft-relative coordinates keep the formwork continuous as the
      // repeating panels meet at the four chamfered corners.
      vec2 local=shaftPos.xz-vec2(${centre.x},${centre.z});
      vec2 along=vec2(${Math.cos(angle)},${-Math.sin(angle)});
      vec2 axes=vec2(dot(local,along),dot(local,vec2(-along.y,along.x)));
      // Preserve the sign on opposite sides of the central rib so concrete
      // streaks and formwork weathering do not mirror across the facade.
      vec2 faceUV=vec2(abs(axes.x)<abs(axes.y)?axes.x:axes.y,shaftPos.y-${level.toFixed(4)});
      float grit=texture2D(rockGrain,faceUV*.95).r-.495;
      float streak=texture2D(rockGrain,faceUV*vec2(.31,.018)).g-.495;
      float patina=texture2D(rockGrain,faceUV*.096).r-.495;
      vec2 pour=faceUV/vec2(.901,1.67);
      vec2 pixel=fwidth(pour);
      vec2 edge=1.-smoothstep(vec2(.003)-pixel*.46,vec2(.006)+pixel*.46,abs(fract(pour+.5)-.5));
      vec2 tie=abs(fract(pour)-.5)-vec2(.28,.322);
      float socket=1.-smoothstep(.012,.028+pixel.x*.5,length(tie*vec2(.901,1.67)));
      float groove=max(edge.x,edge.y)*.24+.55*socket;
      float foot=1.-smoothstep(.15,1.3+.49*patina,faceUV.y);
      float runoff=1.-smoothstep(.1,.89,abs(faceUV.y-29.1));
      diffuseColor.rgb*=clamp(.96+grit*.65+streak*.42+patina*.53,.63,1.25);
      diffuseColor.rgb*=1.-groove*(1.-smoothstep(.028,.15,pixel.x))-.28*foot-.17*runoff;
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float halo=max(0.,length(faceUV-vec2(0.,34.18))-1.06);
      float slot=exp(-4.18*max(0.,1.99-abs(faceUV.x)))*(1.-smoothstep(27.,28.,faceUV.y))*smoothstep(.06,.67,faceUV.y);
      float bar=sin((faceUV.y-.452)*9.696)*(1.-smoothstep(.09,.4,fwidth(faceUV.y)));
      vec3 returning=mix(vec3(.139,.087,.029),vec3(.034,.077,.107),.5+.5*bar);
      totalEmissiveRadiance+=dialNight*(vec3(.105,.088,.052)*exp(-4.9*halo)+
        returning*diffuseColor.rgb*slot+vec3(.012,.008,.004)*runoff);
    `);
  };
  // The scan supplies the timber grain left by the formwork. The earlier
  // procedural layer keeps the shaft's original lift joints and tie holes.
  return applySurvey(surface,'tower',{scale:2.84,mix:.85,normal:.85,rough:.64});
}
export function ladnerClock(scene){
  const b=world.buildings.find(o=>o[0]==='Ladner Clock Tower'),r=b[3][0];
  const cx=r.reduce((s,p)=>s+p[0],0)/r.length,cz=r.reduce((s,p)=>s+p[1],0)/r.length;
  const root=new T.Group();root.position.set(cx,foundation(b).base,cz);
  root.rotation.y=-Math.atan2(r[1][1]-r[0][1],r[1][0]-r[0][0]);scene.add(root);
  const dark={value:0};
  const concrete=shaftConcrete(root.position.y,dark,root.position,root.rotation.y),seam=new T.MeshLambertMaterial({color:'#8c8b7d'});
  const inner=new T.MeshLambertMaterial({color:'#594e42'}),hands=new T.MeshBasicMaterial({color:'#2c332f'});
  const panel=new T.MeshStandardMaterial({color:'#64766f',roughness:.46,emissive:'#473f23',emissiveIntensity:.19});
  applySurvey(panel,'metal',{scale:1.45,mix:.22,normal:.25,rough:.44});
  // The campus inventory gives the shaft footprint. The archive describes the tower as 121 ft overall.
  const height=36.88,width=4.07;box(root,[width-.35,height,width-.35],[0,height/2,0],inner);
  for(const x of [-1,1])for(const z of [-1,1])box(root,[.78,height,.78],[x*(width/2-.39),height/2,z*(width/2-.39)],concrete);
  const face=new T.MeshLambertMaterial({color:'#f1ebd8',emissive:'#fff3cc',emissiveIntensity:.2});
  const rim=new T.MeshStandardMaterial({color:'#48544d',metalness:.25,roughness:.54});
  applySurvey(rim,'metal',{scale:1.16,mix:.24,normal:.21,rough:.34});
  const dials=[],faceHeight=height-2.7;
  for(let k=0;k<4;k++){
    const side=new T.Group();side.rotation.y=k*Math.PI/2;root.add(side);
    for(const s of [-1,1])box(side,[1.81,height-.15,.17],[s*1.085,height/2,width/2-.045],concrete);
    box(side,[.29,height-5,.18],[0,(height-5)/2,width/2-.12],panel);
    for(let j=1;j<=9;j++)for(const s of [-1,1])box(side,[1.77,.024,.018],[s*1.082,j*3.34,width/2+.046],seam);
    box(side,[width,4.0,.20],[0,height-2.1,width/2-.015],concrete);
    // Narrow vertical carillon openings sit immediately below each clock.
    box(side,[2.92,3.0,.07],[0,faceHeight-3.52,width/2+.085],inner);
    for(let j=0;j<8;j++)box(side,[.14,2.78,.14],[-1.32+j*.375,faceHeight-3.52,width/2+.16],concrete);
    box(side,[width+.12,.23,width*.07],[0,height+.02,width/2-.03],seam);
    const dial=new T.Group();dial.position.set(0,faceHeight,width/2+.115);side.add(dial);
    const surround=new T.Mesh(new T.CircleGeometry(1.13,64),rim);dial.add(surround);
    const disk=new T.Mesh(new T.CircleGeometry(1.065,64),face);disk.position.z=.012;dial.add(disk);
    const edge=new T.Mesh(new T.TorusGeometry(1.071,.041,8,72),rim);edge.position.z=.029;dial.add(edge);
    const axle=new T.Mesh(new T.CircleGeometry(.066,16),hands);axle.position.z=.102;dial.add(axle);
    for(let i=0;i<12;i++){const angle=i*Math.PI/6;const mark=box(dial,[.05,i%3===0?.18:.11,.015],[Math.sin(angle)*.90,Math.cos(angle)*.90,.026],hands);mark.rotation.z=-angle;}
    function hand(length,w,z){const g=new T.Group();g.position.z=z;dial.add(g);box(g,[w,length,.02],[0,length/2-.08,0],hands);return g;}
    dials.push([hand(.63,.081,.048),hand(.90,.052,.073)]);
  }
  carillonModule(root);
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  let last='';return (clock,night)=>{
    dark.value=night;face.emissiveIntensity=.045+1.32*night;if(!clock||last===clock)return;last=clock;
    const [h,m]=clock.split(':').map(Number);
    for(const [hour,minute] of dials){hour.rotation.z=-(h%12+m/60)*Math.PI/6;minute.rotation.z=-m*Math.PI/30;}
  };
}
