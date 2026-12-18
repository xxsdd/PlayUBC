// Beach material follows both triangles of every low coastal DEM cell.
// Crossing points are interpolated on their original edges (including the
// diagonal), so the waterline cannot step or float over the existing terrain.
import * as T from 'three';
import {world,ground} from './simulation.js';
import {surfaceNoise} from './campus-rooms.js';
import {tideTime,waveGLSL} from './shore-tide.js';

export function beachShelf(t){
  const clip=(pts,y,s)=>{
    const out=[];
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length],keep=(a[1]-y)*s>=0;
      if(keep)out.push(a);
      if(keep!==((b[1]-y)*s>=0)){
        const f=(y-a[1])/(b[1]-a[1]);
        out.push([a[0]+f*(b[0]-a[0]),y,a[2]+f*(b[2]-a[2])]);
      }
    }
    return out;
  };
  const out=[],v=(i,j)=>[t.x+i*t.step,t.h[i+j*t.nx],t.z+j*t.step];
  function emit(pts){
    const p=clip(clip(pts,.10,1),3.05,-1);
    for(let i=2;i<p.length;i++){
      const a=p[0],b=p[i-1],d=p[i];
      if(Math.abs((b[0]-a[0])*(d[2]-a[2])-(b[2]-a[2])*(d[0]-a[0]))<1e-6)continue;
      out.push(...a,...b,...d);
    }
  }
  for(let j=0;j<t.nz-1;j++)for(let i=0;i<t.nx-1;i++){
    const a=v(i,j),b=v(i,j+1),d=v(i+1,j+1),e=v(i+1,j);
    if(Math.min(a[1],b[1],d[1],e[1])>3.05||Math.max(a[1],b[1],d[1],e[1])<=.10)continue;
    emit([a,b,e]);emit([b,d,e]);
  }
  return out;
}
export function shore(scene){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(beachShelf(world.terrain),3));
  geo.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({roughness:.93,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  mat.userData.finishWater=true;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.gritMap={value:surfaceNoise()};
    shader.uniforms.tideClock=tideTime;
    shader.vertexShader='varying vec3 beachP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbeachP=position;');
    shader.fragmentShader='varying vec3 beachP;uniform sampler2D gritMap;uniform float tideClock;\n'+waveGLSL+'\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 stone=mat2(.886,.464,-.464,.886)*beachP.xz*vec2(10.5,14.);
      vec3 mixSand=texture2D(gritMap,beachP.xz*.121).rgb;
      float grit=texture2D(gritMap,beachP.xz*1.25).r;
      float tide=swellLevel(beachP.xz,tideClock);
      float wet=1.-smoothstep(.29,.73,beachP.y-tide*.37+.073*(mixSand.g-.5)+.033*(grit-.5));
      float wash=1.-smoothstep(.21,.34,beachP.y-tide+.03*(grit-.5));
      float drift=.44+.35*mixSand.r+.36*grit;
      vec3 gravel=mix(vec3(.168,.157,.137),vec3(.49,.425,.338),mixSand.b);
      float near=1.-smoothstep(.14,1.1,length(fwidth(stone)));
      if(near>.002){
        vec2 cell=floor(stone),f=fract(stone),q=vec2(0.);
        float closest=6.,next=6.,seed=0.;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec2 ij=vec2(float(i),float(j));
          vec3 h=fract((cell+ij).xyx*vec3(.1031,.11369,.13787));
          h+=dot(h,h.yzx+19.19);
          vec3 bits=fract((h.xxy+h.yzz)*h.zyx);
          vec2 d=ij+.07+.86*bits.xy-f;
          float r=dot(d,d);
          if(r<closest){next=closest;closest=r;q=d;seed=bits.z;}
          else next=min(next,r);
        }
        float edge=smoothstep(.0,.21,sqrt(next)-sqrt(closest));
        float rock=(.44+seed*1.11)*(.71+.39*edge+.54*q.y);
        gravel=mix(gravel,mix(vec3(.116,.093,.07),vec3(.416,.386,.354)*rock,edge*.95),near);
      }
      diffuseColor.rgb=gravel*drift*(1.-.61*wet);
      diffuseColor.rgb+=wash*vec3(.08,.122,.124)*smoothstep(.32,.93,mixSand.r*.65+grit*.53);
    `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor-=.45*wet+.21*wash;')
    .replace('#include <dithering_fragment>',`
      #include <dithering_fragment>
      #ifdef FINISH_REFLECTIONS
        if(wet>.05)gl_FragColor.a=-.12*wet;
      #endif`);
  };
  const beach=new T.Mesh(geo,mat);beach.receiveShadow=true;beach.userData.noAutoCast=true;scene.add(beach);
  let seed=2372;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pack=(g,list,material)=>{
    const mesh=new T.InstancedMesh(g,material,list.length);
    list.forEach(([p,d,rx,ry,rz,colour],i)=>{
      const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
      matrix.scale(new T.Vector3(...d));matrix.setPosition(...p);
      mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(colour));
    });
    mesh.receiveShadow=true;mesh.castShadow=true;mesh.computeBoundingSphere();scene.add(mesh);return mesh;
  };
  const stone=[],logs=[];
  for(let i=0;i<19600;i++){
    const x=i<9400?-1098+rand()*308:-997+rand()*62;
    const z=-435-(x+980)*.52+(rand()-.5)*(i<9400?76:30),y=ground(x,z);
    if(y>2.79||y<.03)continue;
    const r=.039+.127*rand()**2+(y<.39?.42:.082)*rand()**10;
    stone.push([[x,y-.04*r,z],[r*1.21,r*.68,r*.88],rand()*.5,rand()*6,rand()*.5,
      ['#928779','#655c50','#574f47','#aca199','#766a5e','#494947'][i%6]]);
  }
  function log(x,z,r,length,angle){
    const u=Math.cos(angle),v=-Math.sin(angle);
    const a=ground(x-u*length/2,z-v*length/2),b=ground(x+u*length/2,z+v*length/2);
    const h=(a+b)*.5+r*.62;
    if(h-r<.3||h>2.6||Math.abs(h-ground(x,z))>r*1.14)return;
    const roll=Math.atan2(b-a,length)-Math.PI/2;
    logs.push([[x,h,z],[r,length,r],0,angle,roll,'#887460']);
    for(let j=0;j<6;j++){
      const t=2*Math.PI*j/6;
      logs.push([[x-v*Math.cos(t)*r*.977,h+r*Math.sin(t),z+u*Math.cos(t)*r*.977],
        [r*.052,length*(.48+rand()*.51),r*.04],0,angle,roll,j%2?'#b4a48e':'#504435']);
    }
    for(let k=0;k<2;k++){
      const f=(rand()-.5)*length*.68;
      logs.push([[x+f*u,h+(b-a)*f/length+r*.93,z+f*v],[r*.258,r*1.52,r*.258],.48,angle,.65-k,'#78614d']);
    }
  }
  for(let j=0;j<118;j++){
    const x=-1050+rand()*200,z=-436-(x+980)*.52+rand()*29-9;
    if(Math.hypot(x+969,z+437)>8)log(x,z,.08+rand()*.15,1.9+rand()*4.8,.46+(rand()-.5)*.67);
  }
  log(-969.5,-441.2,.238,5.62,.36);log(-967.3,-440.7,.149,3.84,.72);log(-970.3,-441.5,.18,4.65,.16);
  // Windrows of short sun-bleached sticks sit above the dark, wet gravel.
  for(let i=0;i<760;i++){
    const x=-1080+rand()*277,z=-437-(x+980)*.52+(rand()-.5)*42,y=ground(x,z);
    if(y<.38||y>1.27||rand()>.58+.29*Math.sin(x*.81+z*.21))continue;
    const angle=.44+(rand()-.5)*1.27,len=.17+rand()**2*.76,r=.007+rand()*.022;
    const dx=Math.cos(angle)*len*.5,dz=-Math.sin(angle)*len*.5;
    const incline=Math.atan2(ground(x+dx,z+dz)-ground(x-dx,z-dz),len);
    logs.push([[x,y+r*.63,z],[r,len,r],0,angle,incline-Math.PI/2,
      ['#927655','#988367','#6a4b37','#b0a590'][i%4]]);
  }
  const grain=new T.MeshLambertMaterial();
  grain.onBeforeCompile=shader=>{
    shader.uniforms.woodGrain={value:surfaceNoise()};
    shader.vertexShader='varying vec3 localLog;varying float endGrain;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nlocalLog=position;endGrain=abs(normal.y);');
    shader.fragmentShader='varying vec3 localLog;varying float endGrain;uniform sampler2D woodGrain;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 axial=vec2(atan(localLog.z,localLog.x+.0001)*.47746,localLog.y);
        vec3 grain=texture2D(woodGrain,axial*vec2(.34,.045)).rgb;
        float bark=.85+.4*(grain.g-.5)+.43*grain.r;
        float ring=length(localLog.xz+vec2(.07,.045));
        float rings=.82+.23*sin(72.*ring+grain.b*1.7)+.34*grain.r;
        diffuseColor.rgb*=mix(bark,rings,min(endGrain,1.));
      `);
  };
  const pebble=new T.MeshLambertMaterial();
  pebble.onBeforeCompile=shader=>{
    shader.uniforms.chips={value:surfaceNoise()};
    shader.vertexShader='varying vec3 pebbleP;varying float baseLift;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\npebbleP=(instanceMatrix*vec4(position,1.)).xyz;baseLift=position.y;');
    shader.fragmentShader='varying vec3 pebbleP;varying float baseLift;uniform sampler2D chips;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 quartz=texture2D(chips,(pebbleP.xz+pebbleP.y*vec2(.6,-.88))*.31).rgb;
        float fleck=smoothstep(.72,.97,quartz.r)*.14;
        diffuseColor.rgb*=mix(.51,1.13,smoothstep(.2,.61,pebbleP.y))*(.72+.43*quartz.b+.19*baseLift);
        diffuseColor.rgb+=fleck*min(1.,.65+baseLift*.34);
      `);
  };
  const logMesh=new T.CylinderGeometry(.85,1,1,12,4),vtx=logMesh.attributes.position;
  for(let i=0;i<vtx.count;i++){
    const x=vtx.getX(i),y=vtx.getY(i),z=vtx.getZ(i);
    const taper=1+.065*Math.sin(4*x+3*y+2*z)+.042*Math.cos(7*z-2*y);
    vtx.setXYZ(i,x*taper+.03*Math.sin(8*y),y+.008*Math.sin(x*4+z*2),z*taper);
  }
  logMesh.computeVertexNormals();
  const rocks=pack(new T.IcosahedronGeometry(1,0),stone,pebble),wood=pack(logMesh,logs,grain);
  return (eye,map)=>{
    beach.visible=!map;
    rocks.visible=wood.visible=!map&&Math.hypot(eye.x+965,eye.z+435)<340;
  };
}
