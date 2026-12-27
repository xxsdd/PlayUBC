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
const tiles=new Map(),queue=[];
let trimX=Infinity,trimZ=Infinity,trimMap,trimTime=0;
export function stageTrim(mesh){
  trimX=Infinity;
  const geo=mesh.geometry;if(!geo.boundingBox)geo.computeBoundingBox();
  const b=geo.boundingBox;
  const id=Math.floor((b.min.x+b.max.x)/256)+','+Math.floor((b.min.z+b.max.z)/256);
  if(!tiles.has(id))tiles.set(id,{items:[],loaded:0});
  const tile=tiles.get(id);
  let bytes=geo.index?.array.byteLength||0;
  for(const a of Object.values(geo.attributes))bytes+=a.array.byteLength;
  const record={mesh,b,geo,active:false,bytes,tile,priority:0};
  tile.items.push(record);
  mesh.visible=false;
  return record;
}
function distance(b,x,z){
  return Math.max(b.min.x-x,0,x-b.max.x)**2+Math.max(b.min.z-z,0,z-b.max.z)**2;
}
export function streamTrim(eye,map,seconds){
  // The shortest hysteresis band is 24 m. A metre of movement cannot
  // expose a new foreground detail, and turning in place needs no scan.
  const mobile=globalThis.__ubcMobile,dx=eye.x-trimX,dz=eye.z-trimZ,step=dx*dx+dz*dz;
  if(map!==trimMap||step>=1){
    const dt=seconds-trimTime;
    const lead=step>=1&&step<24**2&&dt>0&&dt<.6?Math.min(.65/dt,(mobile?18:28)/Math.sqrt(step)):0;
    const x=lead?eye.x+dx*lead:eye.x,z=lead?eye.z+dz*lead:eye.z;
    trimX=eye.x;trimZ=eye.z;trimMap=map;trimTime=seconds;
    queue.length=0;
    for(const tile of tiles.values())for(const rec of tile.items){
      const d=distance(rec.b,trimX,trimZ);
      if(rec.active){
        if(d>(mobile?86:148)**2){
          rec.geo.dispose();rec.active=false;state.evictions++;
          state.detailMeshes--;
          if(!--tile.loaded)state.detailTiles--;
        }
        rec.mesh.visible=rec.active&&!map;
      }else if(!map){
        rec.priority=lead?Math.min(d,distance(rec.b,x,z)+22**2):d;
        if(rec.priority<(mobile?62:116)**2)queue.push(rec);
      }
    }
    queue.sort((a,b)=>b.priority-a.priority);
  }
  // Never defer the foreground. Let one oversized buffer through on an
  // empty frame and keep draining the queue even if the player stands still.
  let bytes=0,n=0;
  while(queue.length){
    const rec=queue[queue.length-1];
    if(n&&rec.priority>14**2&&(n>=(mobile?4:7)||bytes+rec.bytes>(mobile?180000:400000)))break;
    queue.pop();bytes+=rec.bytes;n++;
    rec.active=rec.mesh.visible=true;
    state.detailMeshes++;
    if(!rec.tile.loaded++)state.detailTiles++;
  }
}

