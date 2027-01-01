import {paintTreeWells} from './street-planting.js'
import {paintLandings} from './boulevard-clearance.js';
import * as T from 'three';
import packed from './site-surfaces.bin';
import {world} from './simulation.js';

// A single local tile, keyed to the existing street-detail tile. Polygon data
// stays in 8 cm fixed point. Only nearby shapes become canvas paths.
const texels=globalThis.__ubcMobile?3:6,span=192,res=texels*span,cell=96;
let data;
const grid=new Map(),canvas=document.createElement('canvas');
canvas.width=canvas.height=res;
const ctx=canvas.getContext('2d',{willReadFrequently:true});
const tex=new T.CanvasTexture(canvas);tex.anisotropy=8;
export const siteTile={value:tex};
let cache,left=Infinity,top=Infinity,inset=res/8;
// Share the same readback with the paving generator. Its query window is
// smaller than the planted area, with an identical texel origin and scale.
export function pavingWindow(){
  const x0=left,z0=top,m=inset;
  return {data:cache,radius:m===res/16?56:41,offset:(x,z)=>4*((Math.floor((z-z0)*texels)-m)*(res-2*m)+Math.floor((x-x0)*texels)-m)};
}
const key=(x,z)=>x*512+z;
const coord=(v,o)=>o+.08*v,ox=world.terrain.x,oz=world.terrain.z;
const types=['','#00ff00','#00ff00','#000000','#ff0000','#ff0000','#0000ff','#0000ff','#0000ff'];
let cursor=0;
const word=()=>{const w=data.getUint16(cursor,true);cursor+=2;return w;};
function indexPolygons(){
  data=new DataView(packed.buffer,packed.byteOffset,packed.byteLength);
  while(cursor<data.byteLength){
  const type=word(),rings=word(),offset=cursor;
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
  for(let i=0;i<rings;i++){
    const count=word();
    if(i>0){cursor+=count*4;continue;}
    for(let n=0;n<count;n++){
      const x=coord(word(),ox),z=coord(word(),oz);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
    }
  }
  const polygon={type,rings,offset,minX,maxX,minZ,maxZ,path:null};
  for(let x=Math.floor(minX/cell);x<=Math.floor(maxX/cell);x++)for(let z=Math.floor(minZ/cell);z<=Math.floor(maxZ/cell);z++){
    const k=key(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(polygon);
  }
  }
}
function rasterPath(poly){
  if(poly.path)return poly.path;
  const path=new Path2D();cursor=poly.offset;
  for(let r=0;r<poly.rings;r++){
    const count=word();
    path.moveTo(coord(word(),ox),coord(word(),oz));
    for(let j=1;j<count;j++)path.lineTo(coord(word(),ox),coord(word(),oz));
    path.closePath();
  }
  return poly.path=path;
}
export function updateSurfaceTile(x,z,pitch=false){
  if(x===left&&z===top)return;
  if(!data)indexPolygons();
  left=x;top=z;
  const shapes=new Set();
  for(let a=Math.floor(x/cell);a<=Math.floor((x+span)/cell);a++)
    for(let b=Math.floor(z/cell);b<=Math.floor((z+span)/cell);b++)
      for(const p of grid.get(key(a,b))??[]){
        if(p.minX<x+span&&p.maxX>x&&p.minZ<z+span&&p.maxZ>z)shapes.add(p);
      }
  ctx.setTransform(texels,0,0,texels,-x*texels,-z*texels);
  ctx.clearRect(x,z,span,span);
  // Walk connections lie below the asphalt layer, like the survey walks.
  let landing=false;
  function underlay(){
    paintTreeWells(ctx,x,z,span);
    if(x<160&&x+span> -135&&z<241&&z+span>96)paintLandings(ctx);
    landing=true;
  }
  for(const p of [...shapes].sort((a,b)=>a.offset-b.offset)){
    if(!landing&&p.type>=6)underlay();
    ctx.fillStyle=types[p.type];ctx.fill(rasterPath(p),'evenodd');
  }
  if(!landing)underlay();
  // Read only the centre of the tile for the grass and shrub instances.
  inset=pitch?res/16:res/8;
  cache=ctx.getImageData(inset,inset,res-2*inset,res-2*inset).data;
  tex.needsUpdate=true;
}

// 0 missing, 1 grass, 2 hard, 3 planting. Keep the CPU placement test in
// the same coordinate system as the surface under the wheels.
export function siteClass(x,z){
  const i=Math.floor((x-left)*texels)-inset,j=Math.floor((z-top)*texels)-inset,side=res-2*inset;
  if(!cache||i<0||j<0||i>=side||j>=side)return 0;
  const n=4*(j*side+i);
  return cache[n+3]<168?0:cache[n]+cache[n+2]>35?2:cache[n+1]>162?1:3;
}
