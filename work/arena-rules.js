// Shared by the campus renderer, the camera and the authoritative room.
export const CENTER=[165,1445],WATCH=205,AMMO=8,RELOAD=1.6,RESPAWN=3;
export const RANGE={bolt:76,flame:15,burst:12};
export const COST={bolt:0,flame:25,clone:25,swap:0,burst:60,dodge:25};
export const GUARD_DRAIN=9;
export const ECHO_TIME=15,ECHO_SPEED=4.2,ROUND_TIME=600;
export const COOLDOWN={bolt:.25,flame:1.3,clone:ECHO_TIME,swap:1,burst:6,dodge:.5};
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
// Mirrored routes pass a tall screen, an open crossing and a low firing shelf.
// Shear each slab to its surveyed endpoints for both collision and rendering.
export const WALLS=[
  [10,10,7,.65,2.55],[16,3,1.2,9,3.4],[-10,22,1.25,8,.94],[-18,29,9,1.45,3.55],
  [34,-17,12,1.4,3.25],[37,-33,11,.95,.96],[20,43,11,1.24,1.04],[45,15,1.55,13,3.5]
].flatMap(([u,v,w,d,h])=>[1,-1].map(sign=>{
  const x=CENTER[0]+sign*u,z=CENTER[1]+sign*v,a=w>d?w/2:0,b=d>w?d/2:0;
  const slope=(floorAt(x+a,z+b)-floorAt(x-a,z-b))/Math.max(w,d);
  return {x,y:floorAt(x,z),z,w,d,h,slope};
}));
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

// The room clips a straight path once per summon. Both the room
// and renderer can then sample it without stepping or reading the owner pose.
export function echoOrigins(f,now){
  if(!f?.echo||f.hp===0||!(f.cloneUntil>now))return [];
  const [ox,oz,yaw,start,stop]=f.echo;
  const d=ECHO_SPEED*Math.max(0,Math.min(now,stop)-start);
  const x=ox+d*Math.sin(yaw),z=oz+d*Math.cos(yaw);
  return [{x,y:floorAt(x,z),z,side:1,yaw,moving:now<stop}];
}
// Ground travel uses padded footprints. Sight and muzzle rays use the
// unpadded 3D slabs. Test height last, only on horizontal overlap.
export function wallRange(from,aim,limit,pad=0){
  for(const b of WALLS){
    let enter=0,exit=limit;
    for(let i=0;i<3;i++){
      let p,d,lo,hi;
      if(i<2){
        p=from[i*2]-(i?b.z:b.x);d=aim[i*2];
        hi=(i?b.d:b.w)/2+pad;lo=-hi;
      }else{
        if(pad)break;
        const j=b.w>b.d?0:2;
        p=from[1]-b.y-b.slope*(from[j]-(j?b.z:b.x));
        d=aim[1]-b.slope*aim[j];lo=-.22;hi=b.h;
      }
      if(Math.abs(d)<1e-8){if(p<lo||p>hi)exit=-1}
      else{
        const a=(lo-p)/d,c=(hi-p)/d;
        enter=Math.max(enter,Math.min(a,c));exit=Math.min(exit,Math.max(a,c));
      }
      if(exit<enter)break;
    }
    if(enter<=exit)limit=enter;
  }
  return limit;
}

// First intersection of a manual ray and the upright target capsule. No snapping.
export function contact(origin,d,f){
  const x=origin[0]-f.x,y=origin[1]-f.y,z=origin[2]-f.z;
  const radius=.44,lo=.38,hi=1.47;
  const a=d[0]**2+d[2]**2,b=x*d[0]+z*d[2],c=x*x+z*z-radius**2;
  let distance=Infinity;
  if(a>1e-8&&b*b>=a*c){
    const t=Math.max(0,(-b-Math.sqrt(b*b-a*c))/a);
    if((c<=0||b<=0)&&y+t*d[1]>=lo&&y+t*d[1]<=hi)distance=t;
  }
  for(const end of [lo,hi]){
    const h=y-end,u=b+h*d[1],v=c+h*h;
    if(v<=0)return 0;
    if(u<0&&u*u>=v)distance=Math.min(distance,-u-Math.sqrt(u*u-v));
  }
  return distance;
}

// Clip the shot or moving flame to the same boundary, cover and turf on both peers.
export function trace(origin,d,limit){
  const [x,z]=disk(origin[0]-CENTER[0],origin[2]-CENTER[1]),[u,v]=disk(d[0],d[2]);
  const a=u*u+v*v,b=x*u+z*v;
  if(a>1e-12)limit=Math.min(limit,(Math.sqrt(b*b+a*(1-x*x-z*z))-b)/a);
  limit=wallRange(origin,d,limit);
  if(d[1]<.3){
    for(let n=.5;n<limit;n+=.5){
      if(origin[1]+n*d[1]<=floorAt(origin[0]+d[0]*n,origin[2]+d[2]*n))return n;
    }
  }
  return limit;
}
