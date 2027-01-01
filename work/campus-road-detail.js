import {breakLaneMarkings} from './boulevard-clearance.js';
import * as T from 'three';
import {world} from './simulation.js';
import {CENTER} from './arena-rules.js';
import exchange from './exchange-edges.json';
import {movePaving} from './course-relief.js';
import {updateSurfaceTile,pavingWindow} from './site-surfaces.js';

// A metre-aligned near-field tile retains sub-metre joints without a giant
// campus texture. Red encodes surface, green edge/joint, blue wear or paint.
const span=192,pixels=globalThis.__ubcMobile?672:1344,cell=96,grid=new Map();
const blank=document.createElement('canvas');blank.width=blank.height=pixels;
const tex=new T.CanvasTexture(blank);tex.colorSpace=T.NoColorSpace;tex.anisotropy=8;
export const roadTile={value:tex},tileFrame={value:new T.Vector3(0,0,span)};
const ctx=blank.getContext('2d',{willReadFrequently:true});
const cacheKey=(x,z)=>x+','+z;
const classify=(name,w)=>w>=6?240:w===4.3||w===3.8?195:w<=1.8?144:/Main Mall|University Blvd|University Boulevard/i.test(name)?100:64;
const roads=world.roads.concat(exchange.roads.map(points=>['UBC Exchange',6.1,points]));
for(const [id,[name,width,points]] of roads.entries()){
  if(points.length<2)continue;
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  const limits=[Math.min(...xs)-width,Math.min(...zs)-width,Math.max(...xs)+width,Math.max(...zs)+width];
  const r={id,name,width,points,kind:classify(name,width),limits};
  for(let x=Math.floor(limits[0]/cell);x<=Math.floor(limits[2]/cell);x++)for(let z=Math.floor(limits[1]/cell);z<=Math.floor(limits[3]/cell);z++){
    const key=cacheKey(x,z);if(!grid.has(key))grid.set(key,[]);grid.get(key).push(r);
  }
}
const rgb=(kind,edge,wear)=>'rgb('+kind+','+edge+','+wear+')';
export function entranceAccess(x,z,nx,nz){
  // Prefer a door facing a nearby sidewalk or pedestrian path. Use road
  // centre lines as a fallback where the sidewalk inventory has a gap.
  let score=50;
  const cx=Math.floor(x/cell),cz=Math.floor(z/cell);
  const checked=new Set();
  for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++)for(const r of grid.get(cacheKey(i,j))??[]){
    if(checked.has(r))continue;checked.add(r);
    if(x<r.limits[0]-38||x>r.limits[2]+38||z<r.limits[1]-38||z>r.limits[3]+38)continue;
    for(let k=1;k<r.points.length;k++){
      const a=r.points[k-1],b=r.points[k],dx=b[0]-a[0],dz=b[1]-a[1];
      const t=T.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/Math.max(.001,dx*dx+dz*dz),0,1);
      const ox=a[0]+dx*t-x,oz=a[1]+dz*t-z,d=Math.hypot(ox,oz),out=ox*nx+oz*nz;
      if(out<.4||d>38)continue;
      score=Math.min(score,d+8*(1.-out/d)+(r.kind>=190?13:0));
    }
  }
  return score;
}
function drawPath(points,width,ink){
  ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...points[0]);
  for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.stroke();
}
function detail(r,cx,cz){
  const {points,width,kind,id}=r,vehicle=kind>=190;
  // Keep route distance even when a whole segment is outside the tile.
  // Leave room for antialiasing, round caps and offset tyre marks.
  const extent=span/2+width+.5;
  let travel=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<.05)continue;
    if(a[0]<cx-extent&&b[0]<cx-extent||a[0]>cx+extent&&b[0]>cx+extent||
       a[1]<cz-extent&&b[1]<cz-extent||a[1]>cz+extent&&b[1]>cz+extent){travel+=length;continue;}
    const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
    const at=(s,off)=>[a[0]+s*dx-off*dz,a[1]+s*dz+off*dx];
    if(vehicle){
      if(length>2){
        const centers=width>=6?[-width*.24,width*.24]:[0];
        // Paint the broad wheel wash first, then the polished tyre strip.
        // Both follow route chainage, so a moving tile cannot reset the bend.
        const phase=id*1.893;
        const drift=s=>.13*Math.sin((travel+s)*.12+phase)+.043*Math.sin((travel+s)*.47);
        const n=Math.max(2,Math.ceil(length/6));
        // Parallel wheel tracks within this segment never intersect.
        ctx.beginPath();
        for(const c of centers)for(const side of [-.78,.78]){
          ctx.moveTo(...at(0,c+side+drift(0)));
          for(let j=1;j<=n;j++){
            const s=j*length/n;
            ctx.lineTo(...at(s,c+side+drift(s)));
          }
        }
        ctx.lineWidth=.68;ctx.strokeStyle=rgb(kind,19,50);ctx.stroke();
        ctx.lineWidth=.245;ctx.strokeStyle=rgb(kind,17,104);ctx.stroke();
        // Short rectangular resurfacing cuts, unaligned with map tile
        // boundaries. Limit the fill to the lane and leave paint on top.
        if(length>8&&width>=4.2&&(id*13+i*29)%9===1){
          const s=length*(.23+.5*((id*41+i)%17)/17);
          const c=(id%2?1:-1)*width*.184;
          const reach=.97+.091*(id%7);
          const corners=[at(s-.7,c-.57),at(s+reach,c-.57),at(s+reach,c+.56),at(s-.7,c+.56)];
          ctx.beginPath();ctx.moveTo(...corners[0]);
          for(const pt of corners.slice(1))ctx.lineTo(...pt);
          ctx.closePath();ctx.fillStyle=rgb(kind,119,0);ctx.fill();
          ctx.lineWidth=.108;ctx.strokeStyle=rgb(kind,204,0);ctx.stroke();
        }
        if(length>12&&id%5===0){
          const off=width*.19;
          drawPath([at(length*.24,off),at(length*.33,off+.26),at(length*.47,off+.18),at(length*.56,off+.41)],.13,rgb(kind,185,12));
        }
      }
      const avenue=width>=9.5||width>=7&&/Wesbrook Mall|University (Boulevard|Blvd)|Thunderbird (Boulevard|Blvd)|Marine (Dr|Drive)|16(th)? Ave|Stadium (Rd|Road)|Chancellor Blvd/i.test(r.name);
      if(avenue&&length>12){
        ctx.beginPath();
        for(let s=(10-travel%10)%10;s+2.6<length;s+=10)
          if(s>2&&length-s>3.7){ctx.moveTo(...at(s,0));ctx.lineTo(...at(s+2.6,0));}
        ctx.lineWidth=.18;ctx.strokeStyle=rgb(kind,0,247);ctx.stroke();
        if(length>18)for(const side of [-1,1]){
          const off=side*(width*.5-.47);
          drawPath([at(3.2,off),at(length-3.2,off)],.145,rgb(kind,191,248));
        }
      }
    }else if(kind!==144){
      // A segment's joints don't touch. Stroke them as separate subpaths
      // in one pass without changing layer order at crossings.
      const pitch=kind===100?1.52:2.28;
      ctx.beginPath();
      for(let s=(pitch-travel%pitch)%pitch;s<length;s+=pitch){
        const x=a[0]+s*dx,z=a[1]+s*dz;
        if(Math.abs(x-cx)>extent||Math.abs(z-cz)>extent)continue;
        ctx.moveTo(x+width*.46*dz,z-width*.46*dx);
        ctx.lineTo(x-width*.46*dz,z+width*.46*dx);
      }
      ctx.lineWidth=kind===100?.065:.085;ctx.strokeStyle=rgb(kind,135,6);ctx.stroke();
      if(width>=3.3)drawPath([at(0,0),at(length,0)],.072,rgb(kind,113,6));
    }
    travel+=length;
  }
}
let lastX=Infinity,lastZ=Infinity;
export function updateRoadTile(eye,map){
  if(map)return movePaving(eye,true);
  // Leave a dead band around a tile boundary so changing cameras or
  // walking back and forth doesn't rasterize and upload both tiles again.
  // Both spawns and the central swap lanes fit in one stadium tile.
  const anchored=lastX===CENTER[0]&&lastZ===CENTER[1];
  const pitch=Math.max(Math.abs(eye.x-CENTER[0]),Math.abs(eye.z-CENTER[1]))<(anchored?36:34);
  if(pitch?anchored:!anchored&&Math.max(Math.abs(eye.x-lastX),Math.abs(eye.z-lastZ))<21)
    return movePaving(eye,false,tileFrame.value,pavingWindow,blank);
  const cx=pitch?CENTER[0]:Math.round(eye.x/32)*32,cz=pitch?CENTER[1]:Math.round(eye.z/32)*32;
  lastX=cx;lastZ=cz;
  const left=cx-span/2,top=cz-span/2,roads=new Set();
  for(let x=Math.floor(left/cell);x<=Math.floor((left+span)/cell);x++)for(let z=Math.floor(top/cell);z<=Math.floor((top+span)/cell);z++)
    for(const r of grid.get(cacheKey(x,z))??[])if(r.limits[0]<left+span&&r.limits[2]>left&&r.limits[1]<top+span&&r.limits[3]>top)roads.add(r);
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,pixels,pixels);
  const scale=pixels/span;ctx.setTransform(scale,0,0,scale,-left*scale,-top*scale);
  ctx.lineJoin='round';ctx.lineCap='round';
  for(const k of [144,64,100,195,240]){
    const group=[...roads].filter(r=>r.kind===k);
    for(const r of group)drawPath(r.points,r.width+.24,rgb(k,219,0));
    for(const r of group)drawPath(r.points,Math.max(.5,r.width-.20),rgb(k,16,0));
    for(const r of group)detail(r,cx,cz);
  }
  // In the south-facing Main Mall photo the foreground plaza traverses the
  // promenade up to the bollards; the centreline alone omits that apron.
  if(Math.abs(cx+459)<115&&Math.abs(cz-92)<115){
    const at=(u,v)=>[-459+.879*u+.477*v,92.19-.477*u+.879*v];
    ctx.beginPath();
    const quad=[at(-14,-8),at(14,-8),at(14,6.15),at(-14,6.15)];
    quad.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=rgb(100,4,0);ctx.fill();
  }
  if(cx>-230&&cx<255&&cz>0&&cz<340)breakLaneMarkings(ctx);
  updateSurfaceTile(left,top,pitch);
  tileFrame.value.set(left,top,span);tex.needsUpdate=true;
  movePaving(eye,false,tileFrame.value,pavingWindow,blank);
}
