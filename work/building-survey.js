import surveys from './survey-data.json';
import {ringId} from './survey-footprint.js';

// Several UBC IDs denote a whole complex. Match the exact decimetre ring,
// independently of position in world.buildings. An edited ring falls back
// to normal construction until it has been re-surveyed.
const cache=new WeakMap();
export function survey(b){
  if(!cache.has(b)){
    cache.set(b,surveys[b[6]+'/'+ringId(b[3][0])]??null);
  }
  return cache.get(b);
}

const material={brick:1,glass:2,concrete:3,stucco:3,wood:4,metal:5};
export function surveyStyle(s){
  if(s?.windows==='curtain'&&!s.secondary)return 2;
  return material[s?.material];
}

// Opening bounds in the same 256-unit bay as campus-buildings.js. The
// shader moves only the two reveals, leaving the intervening wall intact.
// Use these exact same bounds for near-field sills, railings and frames.
export const apertures={
  bands:[2.98,10,61,236,124],
  vertical:[2.83,54,28,148,188],
  grid:[3.56,31,38,194,156],
  punched:[3.91,48,46,160,149],
  curtain:[2.66,5,7,246,227]
};
export function bayLayout(s,style){
  if(!s||style===0)return;
  return apertures[s.windows]??(style===2?apertures.curtain:apertures.grid);
}
export const bayCount=(l,layout)=>Math.max(1,Math.round(l/(layout?.[0]??3.85)));

// The roof bake stores only ridge vertices relative to the first footprint
// point. Eaves always share the authoritative XZs, with no image parallax.
export function hipRoof(ring,y,record,emit){
  const [vertices,indices]=record.ridge;
  const p=ring.map(([x,z])=>[x,y,z]);
  for(let k=0;k<vertices.length;k+=3)p.push([
    ring[0][0]+vertices[k]*.001,y+vertices[k+2]*.001,ring[0][1]+vertices[k+1]*.001]);
  for(let i=0;i<indices.length;i+=3)emit([p[indices[i]],p[indices[i+1]],p[indices[i+2]]]);
}

export function roofFixtures(row,top,emit){
  for(const [x,z,w,d,angle,kind,tone] of row.equipment){
    const panel=kind==='panel',h=panel?.14:kind==='vent'?.8:kind==='duct'?.34:.55;
    emit(x,top+h*.5,z,-angle,w,h,d,1);
    emit(x,top+h+.048,z,-angle,w+.085,.096,d+.085,panel?2:tone==='light'?5:1);
    if(!panel){
      const s=Math.min(w*.25,d*.59,.78);
      emit(x,top+h+.123,z,-angle,s,.055,s,1);
    }
  }
}
