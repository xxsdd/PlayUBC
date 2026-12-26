// Shared by the campus renderer, the camera and the authoritative room.
export const CENTER=[172,1444],RADIUS=28;
export const RANGE={bolt:58,flame:15,burst:12};
export const COST={bolt:0,flame:25,clone:25,burst:60,dodge:25};
export const ECHO_TIME=5,ECHO_COST={bolt:3,flame:7,burst:10};
export const COOLDOWN={bolt:.25,flame:1.3,clone:7,burst:6,dodge:.5};
// Opposite spawns have identical cover. Keep both main axes open for long shots.
export const WALLS=[
  [7,8,5.6,.46,2.55],[14,-5,.46,6,2.8],[-7,16,.48,4.8,2.4]
].flatMap(([u,v,w,d,h])=>[1,-1].map(sign=>({x:CENTER[0]+sign*u,z:CENTER[1]+sign*v,w,d,h})));
// A 5x5 extract from world.terrain, so the room never needs the full campus.
const heights=[80.5,80.6,80.5,80.5,80.9,80.2,80.2,80.1,80.4,80.4,81,81,81,80.5,80.1,81.1,81.3,81,80.5,80.1,81,81,80.2,80.2,80];
export function floorAt(x,z){
  const a=Math.max(0,Math.min(3.999999,(x-140)/20)),b=Math.max(0,Math.min(3.999999,(z-1400)/20));
  const i=Math.floor(a),j=Math.floor(b),f=a-i,g=b-j,n=i+5*j;
  return f+g<=1?heights[n]*(1-f-g)+heights[n+1]*f+heights[n+5]*g:
    heights[n+6]*(f+g-1)+heights[n+1]*(1-g)+heights[n+5]*(1-f);
}
export const radial=(x,z)=>Math.hypot(x-CENTER[0],z-CENTER[1]);
export function walkArena(x,z,pad=.42){
  return radial(x,z)<=RADIUS-pad&&!WALLS.some(b=>Math.abs(x-b.x)<b.w*.5+pad&&Math.abs(z-b.z)<b.d*.5+pad);
}
export function outsidePoint(x,z){
  const a=Math.atan2(x-CENTER[0],z-CENTER[1]);
  return [CENTER[0]+Math.sin(a)*(RADIUS+2),CENTER[1]+Math.cos(a)*(RADIUS+2)];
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
