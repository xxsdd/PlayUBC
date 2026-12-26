// Shared by the campus renderer, the camera and the authoritative room.
export const CENTER=[165,1445],WATCH=205,AMMO=8,RELOAD=1.6,RESPAWN=3;
export const RANGE={bolt:76,flame:15,burst:12};
export const COST={bolt:0,flame:25,clone:25,burst:60,dodge:25};
export const GUARD_DRAIN=9;
export const ECHO_TIME=5,ECHO_COST={bolt:3,flame:7,burst:10};
export const COOLDOWN={bolt:.25,flame:1.3,clone:7,burst:6,dodge:.5};
// Paired flanks leave the centre lane open. Gaps in each L let players
// change direction without being trapped against the wall.
export const WALLS=[
  [10,10,7,.46,2.55],[16,3,.46,7,2.8],[-9,22,.48,7,2.4],[-16,28,7,.46,2.65],
  [32,-9,8,.46,2.7],[38,-2,.46,7,2.4],[15,46,9,.46,2.65],[23,39,.48,7,2.7]
].flatMap(([u,v,w,d,h])=>[1,-1].map(sign=>({x:CENTER[0]+sign*u,z:CENTER[1]+sign*v,w,d,h})));
// The stadium patch of world.terrain. The room never loads the full campus.
export const DEM={x:60,z:1340,nx:12,nz:12,step:20,h:[
  81.1,81.7,82.4,82.9,83.6,84.1,84.1,84.8,89.4,89.6,89.8,90.9,
  80.3,81.7,83,83,82.4,82.7,82.5,83.2,87.8,89.3,90.1,90.9,
  79.9,83.4,84.6,81.6,80.9,80.9,80.8,81.3,82.3,86.8,88.9,90.9,
  80,84.2,83.1,80.7,80.5,80.6,80.5,80.5,80.9,85.3,87.5,90.4,
  79.8,84.8,82.4,80.3,80.2,80.2,80.1,80.4,80.4,82.4,84.7,89,
  78.2,84.3,83.2,81,81,81,81,80.5,80.1,81.1,84.7,89.1,
  77.4,83,84.4,82,81.1,81.3,81,80.5,80.1,80.9,84.7,89.2,
  77.4,79.1,83.6,84.6,81,81,80.2,80.2,80,80.9,84.4,87,
  77.7,77.8,81.2,85,82.2,81.3,79.9,79.9,79.9,82.2,84.9,85.7,
  76.9,77.1,78.8,81.9,84.8,83.3,80.9,80.8,81.4,86,86.3,85.4,
  75.6,75.9,75.4,76.6,80.7,81.7,84.2,84.7,84.5,84.7,84,82.2,
  74.7,74.9,74.3,75.4,79,80.4,83.8,84.5,84.1,82.3,81.3,79.7
]};
export function floorAt(x,z){
  const {h,nx,nz,step}=DEM;
  const a=Math.max(0,Math.min(nx-1,(x-DEM.x)/step)),b=Math.max(0,Math.min(nz-1,(z-DEM.z)/step));
  const i=Math.min(Math.floor(a),nx-2),j=Math.min(Math.floor(b),nz-2),f=a-i,g=b-j,n=i+nx*j;
  return f+g<=1?h[n]*(1-f-g)+h[n+1]*f+h[n+nx]*g:
    h[n+nx+1]*(f+g-1)+h[n+1]*(1-g)+h[n+nx]*(1-f);
}
export const radial=(x,z)=>Math.hypot(x-CENTER[0],z-CENTER[1]);
// Transform displacements to the ellipse's unit disk for the same boundary
// across collision, map markers, projectile clipping and line rendering.
const c=Math.cos(.39),s=Math.sin(.39);
export const disk=(x,z)=>[(x*c-z*s)/62,(x*s+z*c)/88];
export function edgePoint(angle,offset=0){
  const x=Math.sin(angle),z=Math.cos(angle),r=1/Math.hypot(...disk(x,z))+offset;
  return [CENTER[0]+x*r,CENTER[1]+z*r];
}
export function edgeDistance(x,z){
  const r=radial(x,z);
  return r?r-r/Math.hypot(...disk(x-CENTER[0],z-CENTER[1])):-62;
}
export function walkArena(x,z,pad=.42){
  return edgeDistance(x,z)<=-pad&&!WALLS.some(b=>Math.abs(x-b.x)<b.w*.5+pad&&Math.abs(z-b.z)<b.d*.5+pad);
}
export function outsidePoint(x,z){
  return edgePoint(Math.atan2(x-CENTER[0],z-CENTER[1]),2);
}

// Same formation on the server and in the renderer. Compress a blocked
// flank, then tuck it forward/back. Never materialise through a barrier.
const formation=[[1.5,.45],[1.15,.2],[.9,0],[.62,1.25],[.62,-1.25]];
export function echoOrigins(f,now){
  if(!f||f.hp===0||!(f.cloneUntil>now))return [];
  const echoes=[],s=Math.sin(f.yaw),c=Math.cos(f.yaw);
  const lift=Math.max(0,f.y-floorAt(f.x,f.z)),from=[f.x,f.y+1,f.z];
  for(const side of [-1,1]){
    for(const [span,forward] of formation){
      const x=f.x+side*span*c+forward*s,z=f.z-side*span*s+forward*c;
      if(!walkArena(x,z))continue;
      const y=floorAt(x,z)+lift;
      if(wallRange(from,[x-f.x,y-f.y,z-f.z],1)<1)continue;
      echoes.push({x,y,z,side});
      break;
    }
  }
  return echoes;
}
// Slab intersection, including parallel rays, for both eye and muzzle traces.
export function wallRange(from,aim,limit){
  for(const b of WALLS){
    const y=floorAt(b.x,b.z),low=[b.x-b.w/2,y-.18,b.z-b.d/2],hi=[b.x+b.w/2,y+b.h,b.z+b.d/2];
    let enter=0,exit=limit;
    for(let i=0;i<3;i++){
      const d=aim[i],p=from[i];
      if(Math.abs(d)<1e-8){if(p<low[i]||p>hi[i])exit=-1}
      else{
        const a=(low[i]-p)/d,c=(hi[i]-p)/d;
        enter=Math.max(enter,Math.min(a,c));exit=Math.min(exit,Math.max(a,c));
      }
      if(exit<enter)break;
    }
    if(enter<=exit)limit=enter;
  }
  return limit;
}
