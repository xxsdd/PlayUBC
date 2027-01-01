import {snowLevel,wetLevel} from './campus-weather.js';
import * as T from 'three';
import {local} from './rose-levels.js';

// Continuous square courses across independently built garden slabs.
const tileMaps=[];
function tileMap(staggered){
  const c=document.createElement('canvas');
  c.width=c.height=512;
  const ctx=c.getContext('2d');
  let seed=671;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const grey=v=>'rgb('+[v,v,v].join(',')+')';
  ctx.fillStyle='#505050';ctx.fillRect(0,0,512,512);
  for(let i=staggered?-1:0;i<16;i++)for(let j=0;j<16;j++){
    const x=i*32+(staggered&&j%2?16:0),y=j*32,v=169+noise()*54;
    for(const [delta,d] of [[-44,.36],[19,.86],[0,1.53]]){
      ctx.fillStyle=grey(v+delta);ctx.fillRect(x+d,y+d,32-2*d,32-2*d);
    }
  }
  const im=ctx.getImageData(0,0,512,512);
  for(let i=0;i<im.data.length;i+=4){
    const d=(noise()-.5)*37;
    for(let j=0;j<3;j++)im.data[i+j]+=d;
  }
  ctx.putImageData(im,0,0);
  const map=new T.CanvasTexture(c);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  return map;
}
export function gardenTile(staggered=false){
  // Seed and layout are fixed. Only the material state belongs to the slab.
  const map=tileMaps[+!!staggered]??=tileMap(staggered);
  const mat=new T.MeshStandardMaterial({map,side:T.DoubleSide,vertexColors:true,roughness:.86});
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{snowLevel,wetLevel});
    shader.fragmentShader='uniform float wetLevel,snowLevel;\n'+shader.fragmentShader.replace('#include <lights_physical_fragment>',`
      float exposed=smoothstep(.83,.98,inverseTransformDirection(normal,viewMatrix).y);
      diffuseColor.rgb*=1.-.31*wetLevel*exposed;
      roughnessFactor=mix(.86,.24,wetLevel*exposed);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.83,.87),snowLevel*exposed*.55);
      #include <lights_physical_fragment>`);
  };
  return mat;
}
export const tileUV=(points,staggered=false)=>points.flatMap(([x,y,z])=>local(x,z).map((d,i)=>d/(staggered?(i?3.2:6.4):4)));
