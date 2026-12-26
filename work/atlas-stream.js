import * as T from 'three';
import baked from './daylight-cells.json';
import outdoor from './ambient24-cells.json';
const state={probeTiles:0,probeReady:false,detailTiles:0,detailMeshes:0,evictions:0};
export const streamStats=()=>({...state});
const size=64,dim=3*size;
/*! playubc-probe-urls-v1 */
async function unpack(payload,layers=1){
  // The self-contained build and older Studio catalogs carry base64 tiles.
  // Online catalogs can point to the very same deflate bytes on the CDN.
  let source;
  if(/^\/game\/[0-9a-f]{24}\.bin$/.test(payload)){
    const response=await fetch(payload,{priority:'high',signal:AbortSignal.timeout?.(8000)});
    if(!response.ok||!response.body)throw Error('Invalid sky probe response');
    source=response.body;
  }else{
    source=new Blob([Uint8Array.from(atob(payload),x=>x.charCodeAt(0))]).stream();
  }
  const stream=source.pipeThrough(new DecompressionStream('deflate'));
  const result=new Uint8Array(await new Response(stream).arrayBuffer());
  if(result.length!==size*size*4*layers)throw Error('Invalid sky probe dimensions');
  return result;
}
// A tile is shared by both eyes and all materials. Swap the complete 384 m
// working set as one unit, even on a teleport across the entire campus.
export function probeGrid(){
  const bytes=new Uint8Array(dim*dim*4);
  const texture=new T.DataTexture(bytes,dim,dim);
  texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
  // The two daylight planes and the near-field coefficients move together.
  // Filtering uses a half-texel inset at the seam of the stacked layers.
  const extra=new Uint8Array(dim*dim*8),field=new T.DataTexture(extra,dim,dim*2);
  field.magFilter=field.minFilter=T.LinearFilter;field.needsUpdate=true;
  const neutral=new Uint8Array(size*size*8);
  for(let i=0;i<size*size*4;i+=4){neutral[i]=neutral[i+1]=128;}
  const origin=new T.Vector3(0,0,0);
  let last='',ticket=0,cache=new Map(),retryAt=Infinity;
  const empty=new Uint8Array(size*size*4);
  for(let i=0;i<empty.length;i+=4){empty[i]=empty[i+1]=255;empty[i+3]=160;}
  function update(p){
    const x=Math.floor(p.x/128)-1,z=Math.floor(p.z/128)-1,id=x+','+z;
    if(id===last&&performance.now()<retryAt)return;
    retryAt=Infinity;
    const version=++ticket;last=id;
    const next=new Map(),grid=[];
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      const key=(x+i)+','+(z+j);
      if(!baked[key]&&!outdoor[key]){grid.push([empty,neutral]);continue}
      const packet=cache.get(key)||Promise.all([
        baked[key]?unpack(baked[key]):empty,outdoor[key]?unpack(outdoor[key],2):neutral
      ]);
      next.set(key,packet);
      grid.push(packet.catch(error=>{
        if(cache.get(key)===packet){
          cache.delete(key);
          retryAt=performance.now()+15000;
          console.warn('Outdoor probe unavailable',key,error);
        }
        return [empty,neutral];
      }));
    }
    cache=next;state.probeReady=false;
    if(Math.abs(x*128-origin.x)>128||Math.abs(z*128-origin.y)>128)origin.z=0;
    return Promise.all(grid).then(parts=>{
      if(ticket!==version)return;
      parts.forEach(([tile,ambient],n)=>{
        for(let j=0;j<size;j++){
          const off=4*((Math.floor(n/3)*size+j)*dim+n%3*size);
          bytes.set(tile.subarray(j*size*4,(j+1)*size*4),off);
          for(let layer=0;layer<2;layer++){
            const start=(layer*size+j)*size*4;
            extra.set(ambient.subarray(start,start+size*4),off+layer*dim*dim*4);
          }
        }
      });
      texture.needsUpdate=field.needsUpdate=true;origin.set(x*128,z*128,1);
      state.probeTiles=cache.size;state.probeReady=true;
    }).catch(e=>{if(version===ticket){state.probeReady=true;origin.z=0;console.warn('Outdoor probes disabled',e)}});
  }
  return {texture,field,origin,update};
}
// Park immutable survey buffers in CPU memory. Only nearby trims, railings,
// lintels etc. are resident on GPU. A wider exit radius prevents edge churn.
const tiles=new Map();
let trimX=Infinity,trimZ=Infinity,trimMap;
export function stageTrim(mesh){
  trimX=Infinity;
  const geo=mesh.geometry;geo.computeBoundingBox();
  const b=geo.boundingBox;
  const id=Math.floor((b.min.x+b.max.x)/256)+','+Math.floor((b.min.z+b.max.z)/256);
  if(!tiles.has(id))tiles.set(id,[]);
  const record={mesh,b,geo,active:false};
  tiles.get(id).push(record);
  mesh.visible=false;
  return record;
}
export function streamTrim(eye,map){
  // The shortest hysteresis band is 24 m. A metre of movement cannot
  // expose a new foreground detail, and turning in place needs no scan.
  if(map===trimMap&&(eye.x-trimX)**2+(eye.z-trimZ)**2<1)return;
  trimX=eye.x;trimZ=eye.z;trimMap=map;
  let loaded=0,count=0;
  for(const cells of tiles.values()){
    let any=false;
    for(const rec of cells){
      const {mesh,b,geo}=rec;
      const dx=Math.max(b.min.x-eye.x,0,eye.x-b.max.x),dz=Math.max(b.min.z-eye.z,0,eye.z-b.max.z);
      const range=globalThis.__ubcMobile?(rec.active?86:62):(rec.active?148:116);
      const active=dx*dx+dz*dz<range*range;
      if(!active&&rec.active){geo.dispose();state.evictions++;}
      rec.active=active;mesh.visible=active&&!map;
      if(active){any=true;count++}
    }
    if(any)loaded++;
  }
  state.detailTiles=loaded;state.detailMeshes=count;
}

