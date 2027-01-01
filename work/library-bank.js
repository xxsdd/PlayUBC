import * as T from 'three';
import patch from './library-terrain.json';
import east from './east-terrain.json';
import forecourt from './fnh-terrain.js';
export const terrainPatches=[patch,east,forecourt];
// Replace exactly the coarse grid cells covered by the surveyed garden bank refinement.
// The fine-grid perimeter retains the parent DEM's heights and UV coordinates.
export function gardenBank(coarse,t){
  const indices=coarse.getIndex().array,kept=[];
  for(let z=0;z<t.nz-1;z++)for(let x=0;x<t.nx-1;x++){
    if(terrainPatches.some(({cell:[x0,z0,x1,z1]})=>x>=x0&&x<x1&&z>=z0&&z<z1))continue;
    const i=6*(z*(t.nx-1)+x);for(let j=0;j<6;j++)kept.push(indices[i+j]);
  }
  coarse.setIndex(kept);
  return terrainPatches.map(p=>fineGeometry(p,t));
}
function fineGeometry(patch,t){
  const geo=new T.PlaneGeometry(1,1,patch.nx-1,patch.nz-1),pos=geo.attributes.position,uv=geo.attributes.uv;
  for(let z=0;z<patch.nz;z++)for(let x=0;x<patch.nx;x++){
    const i=x+z*patch.nx,px=patch.x+x*patch.step,pz=patch.z+z*patch.step;
    pos.setXYZ(i,px,patch.h[i],pz);uv.setXY(i,(px-t.x)/((t.nx-1)*t.step),1-(pz-t.z)/((t.nz-1)*t.step));
  }
  geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
}
