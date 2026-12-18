import * as T from 'three';
import {ground} from './simulation.js';
import junction from './junction.json';
import aggregateURI from './thunderbird-aggregate.jpg';

let grain;
export function aggregateTexture(){
  if(!grain){grain=new T.TextureLoader().load(aggregateURI);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=8;}
  return grain;
}
export function concreteKerb(){
  const mat=new T.MeshLambertMaterial({color:'#9d9b8b',side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.uniforms.kerbGrain={value:aggregateTexture()};
    s.vertexShader='varying vec3 kerbP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nkerbP=position;');
    s.fragmentShader='varying vec3 kerbP;uniform sampler2D kerbGrain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 surface=kerbP.xz+kerbP.y*vec2(.28,.36);
      float rock=texture2D(kerbGrain,surface/0.54).r;
      float joint=abs(fract(dot(kerbP.xz,vec2(.493,.867))/1.83)-.5);
      float cut=1.-smoothstep(.002,.008+fwidth(joint),joint);
      diffuseColor.rgb*=.78+.45*rock-.20*cut;
      vec2 m=kerbP.xz-vec2(467.468,646.863);
      float u=dot(m,vec2(.874,-.486)),v=dot(m,vec2(.486,.874));
      float median=smoothstep(12.,20.,v)*(1.-smoothstep(99.,112.,v))*(1.-smoothstep(3.,6.,abs(u)));
      vec3 face=cross(dFdx(kerbP),dFdy(kerbP));
      float vertical=1.-abs(face.y)/max(.000001,length(face));
      diffuseColor.rgb*=1.-median*(.23+.13*sin(v*.64)*sin(v*.23)+.24*vertical);`);
  };return mat;
}
export function cycleMarkings(){
  const gx=junction.center[0],gz=junction.center[1];
  const canvas=document.createElement('canvas');canvas.width=600;canvas.height=300;
  const d=canvas.getContext('2d');d.strokeStyle='#f4f2df';d.lineWidth=14;d.lineJoin='round';d.lineCap='round';
  function line(points){d.beginPath();for(const [i,p] of points.entries())i?d.lineTo(...p):d.moveTo(...p);d.stroke();}
  for(const x of [119,471]){d.beginPath();d.ellipse(x,184,86,83,0,0,2*Math.PI);d.stroke();}
  line([[119,184],[216,69],[298,184],[119,184]]);
  line([[216,69],[390,80],[298,184]]);line([[471,184],[390,80],[374,40],[431,35]]);
  line([[216,69],[201,35]]);line([[168,35],[237,35]]);
  let seed=41;const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  d.globalCompositeOperation='destination-out';d.fillStyle='rgba(0,0,0,.58)';
  for(let i=0;i<6900;i++)d.fillRect(random()*600,random()*300,random()*3+.6,random()*2+.6);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const group=new T.Group();
  function point(u,v){const x=gx+.874*u+.486*v,z=gz-.486*u+.874*v;return [x,ground(x,z)+.072,z];}
  function roadPatch(u,v,w,len,m){
    const a=point(u-w/2,v-len/2),b=point(u-w/2,v+len/2),c=point(u+w/2,v+len/2),e=point(u+w/2,v-len/2);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...e],3));
    g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));g.computeVertexNormals();group.add(new T.Mesh(g,m));
  }
  const icon=new T.MeshLambertMaterial({map:tex,alphaTest:.26,side:T.DoubleSide,color:'#dfddcb'});
  const paint=new T.MeshLambertMaterial({color:'#c4c3b3',side:T.DoubleSide});
  for(const v of [30,60,100])roadPatch(-7.65,v,.91,2.62,icon);
  for(let v=22;v<110;v+=7.3)roadPatch(-5.75,v,.10,2.65,paint);
  return group;
}
