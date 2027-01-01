import * as T from 'three';

// One fetch covers a fine scale relief normal, a roughness multiplier and
// pore colour. Keep immutable pixels between visits, not renderer objects.
const side=256,tiles=new Map();
function relief(kind){
  if(tiles.has(kind))return tiles.get(kind);
  let seed=184793;
  const heights=new Float32Array(side*side);
  const grain=kind==='oak'||kind==='metal';
  for(let power=5;power>=0;power--){
    const stride=1<<power,n=side>>power,grid=new Float32Array(n*n);
    for(let i=0;i<grid.length;i++)grid[i]=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
    const amp=grain?(stride<8?.56:.18):.4;
    if(!power){
      for(let i=0;i<grid.length;i++)heights[i]+=amp*grid[i];
      continue;
    }
    for(let y=0;y<side;y++){
      const row=(y>>power)*n,next=(row+n)&(n*n-1),v=(y&(stride-1))/stride;
      for(let x=0;x<side;x++){
        const u=(x&(stride-1))/stride,i=x>>power,j=(i+1)&(n-1);
        heights[y*side+x]+=amp*((1-v)*((1-u)*grid[row+i]+u*grid[row+j])+v*((1-u)*grid[next+i]+u*grid[next+j]));
      }
    }
  }
  if(kind==='oak'){
    // A continuous cut through growth rings with irregular spacing.
    // All frequencies wrap at the tile boundary. Bake once on CPU to
    // retain a single filtered lookup for pigment, pores and roughness.
    const phase=2*Math.PI/side;
    const bands=new Float32Array(side),curvature=new Float32Array(side);
    for(let x=0;x<side;x++){
      bands[x]=phase*x*23+1.24*Math.sin(phase*x*3)+.57*Math.sin(phase*x*7);
      curvature[x]=Math.sin(phase*x*2);
    }
    for(let y=0;y<side;y++){
      const drift=1.16*Math.sin(phase*y)+.27*Math.sin(phase*y*3);
      const arch=.9*Math.cos(phase*y);
      for(let x=0;x<side;x++){
        const i=y*side+x,ring=bands[x]+drift+heights[i]*.67;
        const grain=Math.sin(ring+arch*curvature[x]);
        heights[i]=.72*heights[i]+.31*grain-.16*(grain*grain-.5)+.12*Math.cos(phase*x*3+drift*.4);
      }
    }
  }else if(kind==='cloth'){
    for(let y=0;y<side;y++){
      const row=Math.sin(Math.PI*y/3.2);
      for(let x=0;x<side;x++){
        const i=y*side+x;
        heights[i]+=.26*Math.cos(Math.PI*(x+y)/2)*row;
      }
    }
  }
  const bytes=new Uint8ClampedArray(4*heights.length);
  for(let i=0;i<heights.length;i++){
    const row=i&~255;
    const dx=heights[row+((i-1)&255)]-heights[row+((i+1)&255)];
    const dy=heights[(i-256)&65535]-heights[(i+256)&65535];
    bytes[4*i]=128+148*dx;
    bytes[4*i+1]=128+148*dy;
    bytes[4*i+2]=153-118*heights[i];
    bytes[4*i+3]=128+116*heights[i];
  }
  const data=new Uint8Array(bytes.buffer);
  tiles.set(kind,data);
  return data;
}

// Dimensions are metres. Exclude glass, signage, emissive fixtures and any
// original normal or height mapping supplied with a contributed scene.
function profile(material){
  if(!material?.isMeshStandardMaterial||material.transparent||material.normalMap||material.bumpMap||
     material.emissiveMap||material.emissive?.getHex())return;
  const name=material.name.toLowerCase();
  if(/wood|oak|birch|maple|timber|walnut|cedar/.test(name))return ['oak',2.38,.37,.086,.58];
  if(/steel|metal|alumini?um|bronze/.test(name))return ['metal',6,.63,.046,.115];
  if(/rug|cloth|leather|upholstery|fabric|carpet|textile/.test(name))return ['cloth',2.2,2.2,.16,.37];
  if(/marble|polish|porcelain|tiled deck/.test(name))return ['stone',1.05,1.05,.025,.066];
  if(/stone|floor|concrete|lime|cement|plaster|wall|granite|ceiling|masonry|brick/.test(name)||
      (!name&&!material.metalness&&material.roughness>.5))return ['stone',1.1,1.1,.09,.168];
}

const vertex=`
  varying vec3 roomPoint,roomAxis;
`;
const fragment=`
  uniform sampler2D roomGrain;
  uniform vec4 roomFinishParams;
  varying vec3 roomPoint,roomAxis;
`;
const tint=`
  vec3 aRoom=abs(roomAxis);
  vec2 metre=aRoom.y>max(aRoom.x,aRoom.z)?roomPoint.xz:
      (aRoom.x>aRoom.z?roomPoint.zy:roomPoint.xy);
  // Keep the long axis of the grain vertical on a standing timber.
  // A small offset between parallel planes avoids identical joints.
  vec2 sampleAt=metre*roomFinishParams.xy;
  if(roomFinishParams.x>2.3&&roomFinishParams.y<.5){
    float layer=dot(roomPoint,aRoom);
    sampleAt+=vec2(.17,.39)*floor(layer*4.+.5);
    // Offset neighbouring cuts gently without creating a hard seam.
    sampleAt.x+=.047*metre.y+.028*metre.x;
  }
  vec4 grainSample=texture2D(roomGrain,sampleAt);
  diffuseColor.rgb*=1.+(grainSample.a-.5)*roomFinishParams.w;
`;
const reliefNormal=`
  vec3 rx=-dFdx(vViewPosition),ry=-dFdy(vViewPosition);
  vec3 r1=cross(ry,normal),r2=cross(normal,rx);
  vec2 slope=(grainSample.xy*2.-1.)*roomFinishParams.z;
  vec2 gradient=vec2(dot(slope,dFdx(metre)),dot(slope,dFdy(metre)));
  float orientation=dot(rx,r1);
  normal=normalize(normal-sign(orientation)*(r1*gradient.x+r2*gradient.y)/max(abs(orientation),1.e-10));
`;

// Give input and paint a chance between cold bakes. Skip unused finishes,
// and never hold up a return visit or depend on a visible animation frame.
export async function prepareRoomSurfaces(model,signal){
  if(tiles.size===4||typeof window==='undefined')return;
  const needed=new Set();
  model.traverse(o=>{
    if(!o.isMesh||!o.geometry.attributes.normal)return;
    for(const m of [o.material].flat()){
      const kind=profile(m)?.[0];
      if(kind&&!tiles.has(kind))needed.add(kind);
    }
  });
  for(const kind of needed){
    if(signal?.aborted)return;
    if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
    else await new Promise(resolve=>setTimeout(resolve,0));
    if(!signal?.aborted)relief(kind);
  }
}

export function addRoomSurfaces(model,textures){
  const maps=new Map(),seen=new Set();
  model.traverse(o=>{
    if(!o.isMesh||!o.geometry.attributes.normal)return;
    for(const m of [o.material].flat()){
      if(seen.has(m))continue;
      seen.add(m);
      const p=profile(m);
      if(!p)continue;
      const [kind,s,t,strength,tintAmount]=p;
      if(!maps.has(kind)){
        const tex=new T.DataTexture(relief(kind),side,side);
        tex.wrapS=tex.wrapT=T.RepeatWrapping;
        tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;
        tex.generateMipmaps=true;tex.needsUpdate=true;
        maps.set(kind,tex);textures.add(tex);
      }
      const texture=maps.get(kind);
      m.customProgramCacheKey=()=>'playubc-room-grain-v1';
      m.onBeforeCompile=shader=>{
        shader.uniforms.roomGrain={value:texture};
        shader.uniforms.roomFinishParams={value:new T.Vector4(s,t,strength,tintAmount)};
        shader.vertexShader=vertex+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nroomPoint=position;roomAxis=normal;');
        shader.fragmentShader=fragment+shader.fragmentShader
          .replace('#include <color_fragment>','#include <color_fragment>'+tint)
          .replace('#include <roughnessmap_fragment>',
            '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(grainSample.b-.6)*.29,.08,1.);')
          .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>'+reliefNormal);
      };
    }
  });
}
