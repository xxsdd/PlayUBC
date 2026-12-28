// Street-frame footprints shared by rendering and pedestrian collision.
import {xy,uv,line} from './boulevard-plan.js';
export const portals=[-371.4,-364,-356,-348.6,-339.45,-335.3,-331.42]
 .flatMap(x=>[-310.8,-301.1,-291.27].map(z=>[x,z]))
 .filter(([x,z])=>z!==-301.1||x!==-371.4&&x!==-339.45);
export const planters=[-371,-360,-349].map(x=>[x,-285.48]);
export function footprint(x,z,w,d){
 return [[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>xy(x+a*w/2,z+b*d/2));
}
// Offset both edges at each corner, including the reentrant corner of the L.
// Neighbouring canopy panels meet on a mitre. Corner posts belong to one run.
export function porch(ring){
 const points=ring.map(uv),n=points.length;
 const sides=points.map((p,i)=>line(p,points[(i+1)%n]));
 return sides.map((r,i)=>{
  const turn=(a,b)=>Math.tan((b.angle-a.angle)/2);
  const start=-turn(sides[(i+n-1)%n],r),end=turn(r,sides[(i+1)%n]);
  const bounds=d=>[start*d,r.L+end*d];
  const [l,h]=bounds(3.91),bays=2*Math.round((h-l)/12)+1;
  const posts=Array.from({length:bays},(_,j)=>l+(h-l)*j/bays);
  return {r,bounds,posts};
 });
}
