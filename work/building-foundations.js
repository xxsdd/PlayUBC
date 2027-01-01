import bank from './library-terrain.json';
import east from './east-terrain.json';
import forecourt from './fnh-terrain.js';
import {world,ground} from './simulation.js';

// Terrain is piecewise planar. The grade changes only at grid lines and at
// the x+z diagonal within each cell; the ends alone can miss an entire crest.
const terrain=world.terrain,profiles=new WeakMap();
export function groundSection(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],ts=[0,1];
  function cross(start,delta){
    if(Math.abs(delta)<1e-8)return;
    const end=start+delta,lo=Math.min(start,end),hi=Math.max(start,end);
    for(let grid=Math.floor(lo)+1;grid<hi;grid++)ts.push((grid-start)/delta);
  }
  function splitAtGrid(grid){
    const x=(a[0]-grid.x)/grid.step,z=(a[1]-grid.z)/grid.step;
    cross(x,dx/grid.step);cross(z,dz/grid.step);cross(x+z,(dx+dz)/grid.step);
  }
  splitAtGrid(terrain);
  for(const patch of [bank,east,forecourt]){
    if(Math.min(a[0],b[0])<=patch.x+(patch.nx-1)*patch.step&&Math.max(a[0],b[0])>=patch.x&&
      Math.min(a[1],b[1])<=patch.z+(patch.nz-1)*patch.step&&Math.max(a[1],b[1])>=patch.z)splitAtGrid(patch);
  }

  ts.sort((a,b)=>a-b);
  return ts.filter((t,i)=>!i||t-ts[i-1]>1e-8).map(t=>{
    const px=a[0]+dx*t,pz=a[1]+dz*t;return [px,ground(px,pz),pz];
  });
}
export function foundation(building){
  if(profiles.has(building))return profiles.get(building);
  const walls=building[3].map(ring=>ring.map((a,i)=>groundSection(a,ring[(i+1)%ring.length])));
  let highest=-Infinity;
  for(const ring of walls)for(const side of ring)for(const p of side)highest=Math.max(highest,p[1]);
  const result={walls,base:highest+.18};
  profiles.set(building,result);return result;
}

// Sample the whole door sill, including its forward offset from the wall.
export function doorGrade(x,z,nx,nz,halfWidth=1.25){
  let y=-Infinity;
  for(const offset of [0,.45]){
    const cx=x+nx*offset,cz=z+nz*offset;
    for(const p of groundSection([cx-nz*halfWidth,cz+nx*halfWidth],[cx+nz*halfWidth,cz-nx*halfWidth]))y=Math.max(y,p[1]);
  }
  return y+.12;
}
