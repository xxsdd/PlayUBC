// Surveyed in metres from the open threshold, +x to the left on approach.
// [campus shell, -x width, +x width, head height, pane spacing, sill,
//  transom over centre]. Keep the historic masonry and existing signage.
// The windows on the far side of the Aquatic and Earth Sciences piers
// share exactly the same projection as the central pair of doors.
const bays={
  'allard-law':    ['VBL10104',5.17,3.10,3.42,1.18,.29],
  'asian-library': ['VBL10227',1.96,1.71,2.91,.91,.25],
  'beaty-museum':  ['VBL10086',1.53,1.53,5.94,1.00,.12,3.41],
  'chan-shun':     ['VBL10282',2.78,2.78,3.10,.88,.17],
  'esb-atrium':    ['VBL10072',7.91,7.91,3.33,1.44,.22],
  'fsc-atrium':    ['VBL10119',3.28,3.28,3.96,.91,.20,3.39],
  'ikb-chapman':   ['VBL10080',1.54,1.54,3.23,1,.21],
  'koerner-library':['VBL10154',2.95,2.95,5.04,1.29,.21,3.45],
  'life-commons':  ['VBL10248',2.94,1.53,3.22,1.16,.18],
  'lsc-concourse': ['VBL10111',3.97,3.97,3.04,1.15,.13],
  'moa-hall':      ['VBL10235',2.24,2.24,3.63,.91,.15,3.40],
  'old-aud':       ['VBL10335',3.48,3.48,3.17,.98,.24],
  'pharm-atrium':  ['VBL10110',4.46,4.46,5.46,1.15,.17,3.56],
  'rec-north':     ['VBL10441',2.47,2.55,5.18,1.09,.16,3.55],
  'sauder-atrium': ['VBL10067',4.81,5.62,3.21,1.16,.21],
  'ubc-aquatic':   ['VBL10071',1.88,10.49,3.17,1.42,.17]
};
export const campusShell=id=>bays[id]?.[0];

// These windows are on a different wall plane from the threshold, behind
// columns or above a canopy. Each row stores the actual setback from it.
// Keep the glazed sides of the recessed door separate from the storefront.
const wings={
  'asian-library':[[-6.39,-2.39,.26,3.06,3,-1.05],[-10.72,-6.71,.26,3.06,3,-1.05]],
  'fsc-atrium':[[-7.86,-4.41,.19,3.57,3,6.29],[4.41,7.86,.19,3.57,3,6.45],
    [-3.63,3.63,5.06,7.91,6,3.32]],
  'life-commons':[[-11.78,-4.91,.41,3.46,4,3.46]],
  'ubc-aquatic':[[1.59,10.49,3.24,5.08,6,.43]],
  'koerner-library':[[-4.35,4.35,6.13,8.98,7,.03]],
  'esb-atrium':[[-7.91,-3.64,3.42,5.18,3,.47],[3.64,7.91,3.42,5.18,3,.47]],
};

// Measured from the same origin in BOTH coordinate systems. The return
// camera faces the other way, so left/right coordinates must be mirrored.
export function facadeLights(id,reverse=false){
  const bay=bays[id],windows=[];
  if(!bay)return windows;
  const [,right,left,head,step,sill,transom]=bay;
  const pane=(l,r,b,t)=>{
    if(r-l>.14&&t-b>.12)windows.push([reverse?-r:l,reverse?-l:r,b,t,Math.max(1,Math.round((r-l)/step))]);
  };
  pane(-right,-1.497,sill,head);
  pane(1.497,left,sill,head);
  if(transom)pane(-1.496,1.496,transom,head);
  if(!reverse&&wings[id])windows.push(...wings[id]);
  return windows;
}

// Test a swept approach, not just the end point of a fast frame. The
// flight centre can cross the threshold only between the open leaves.
export function crossesGlazing(panels,x,z,dx,dz,y){
  if(!dz)return false;
  for(const [l,r,b,t,,plane=0] of panels){
    if(y>t+.1||b>1&&y<b-.1)continue;
    const u=(plane-z)/dz;
    if(u<0||u>1)continue;
    const at=x+dx*u;
    if(at>=l-.2&&at<=r+.2)return true;
  }
  return false;
}

export function frameLights(id,reverse,metal,glass,frame,edge,depth){
  for(const [l,r,b,t,n,offset] of facadeLights(id,reverse)){
    const mid=(l+r)/2,w=r-l,h=t-b;
    const z=offset??(reverse?0:.009);
    // One continuous pane per opening. The inside glass is also used by
    // the flight sweep, separate from the open part of the entrance.
    glass(mid,(t+b)/2,z+.022,w,h,.017,0xa4bdc4);
    for(let j=0;j<=n;j++){
      const x=l+w*j/n,width=j===0||j===n?.084:.051;
      metal(x,(b+t)/2,z,width,h+.064,.117,frame);
      metal(x-width*.36,(b+t)/2,z-.061,.009,h,.007,edge);
    }
    for(const y of [b,t,...(h>3.7?[3.18]:[])]){
      metal(mid,y,z,w,.082,.139,frame);
      metal(mid,y+.034,z-.078,w,.012,.023,edge);
    }
    if(b>1||offset!==undefined)continue;
    metal(mid,(b-.26)/2,z,w,b+.26,.173,frame);
    metal(mid,b-.024,z-.022,w,.023,.212,edge);
    if(reverse)continue;
    // Return to the facade under the projecting canopy. Fill the gap
    // between paving and floor even at slightly sloping thresholds.
    const x=mid>0?r:l;
    metal(mid,-.145,depth*.5,w,.27,depth+.08,frame);
    metal(mid,t+.06,depth*.5,w,.10,depth+.08,frame);
    if(depth>1.6){
      const count=Math.ceil(depth/1.3);
      for(let j=1;j<=count;j++)metal(x,t/2,depth*j/count,.102,t,.082,frame);
      glass(x,t/2,depth/2,.022,t,depth,0xb0c5ca);
      for(const y of [b,1.067,t-.05])metal(x,y,depth/2,.089,.064,depth,frame);
    }else metal(x,t/2,depth/2,.096,t,depth,frame);
  }
}
