// Metres along the footprint, above its foundation, and out toward the street.
// Ensure U increases to camera right on every exterior, even if GIS winding changes.
export function elevation(g,ring,j){
  let a=ring[j],b=ring[(j+1)%ring.length];
  const area=ring.reduce((s,[x,z],i)=>{const p=ring[(i+1)%ring.length];return s+x*p[1]-z*p[0]},0);
  if(area>0)[a,b]=[b,a];
  const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),c=dx/L,s=dz/L,yaw=-Math.atan2(dz,dx);
  const at=(u,y,d=0)=>[a[0]+c*u-s*d,g.base+y,a[1]+s*u+c*d];
  const grade=(u,d=0)=>{const [x,,z]=at(u,0,d);return g.ground(x,z)-g.base};
  const panel=(l,r,y,t,d,col,mat='metal')=>{
    if(r>l&&t>y)g.quad([at(l,y,d),at(r,y,d),at(r,t,d),at(l,t,d)],col,mat);
  };
  const box=(u,y,d,w,h,depth,col,mat='metal')=>g.box(at(u,y,d),[w,h,depth],col,mat,yaw);
  const shelf=(l,r,y,d,e,col,mat='metal')=>g.quad([at(l,y,d),at(l,y,e),at(r,y,e),at(r,y,d)],col,mat);
  const jamb=(u,y,t,d,e,col,mat='metal')=>g.quad([at(u,y,d),at(u,t,d),at(u,t,e),at(u,y,e)],col,mat);
  return {L,at,grade,panel,box,shelf,jamb,yaw};
}

// Mullions are planes sharing the building batch. Only entrance hardware,
// returns, coping and structural projections require solid geometry.
export function ribbon(f,l,r,y,t,d,pitch,seed=0,trim='#303943',bright=false){
  const n=Math.max(1,Math.round((r-l)/pitch)),w=(r-l)/n;
  f.panel(l,r,y,t,d-.022,trim);
  for(let i=0;i<n;i++){
    const x=l+i*w,k=(i*31+seed*23)%17;
    f.panel(x+.031,x+w-.031,y+.059,t-.055,d,k<8?'#7396a6':'#8da9b2',
      bright||k<6?'warmglass':k<14?'glass':'darkglass');
  }
}

export function lobbyDoors(g,f,m,y,d,trim='#b7b8ae'){
  for(const side of [-1,1]){
    const x=m+.51*side;
    f.panel(x-.49,x+.49,y,y+2.31,d,trim);
    f.panel(x-.431,x+.431,y+.19,y+2.23,d+.022,'#638493','warmglass');
    f.box(x,y+.94,d+.056,.92,.045,.05,trim);
    f.box(m+.129*side,y+1.05,d+.135,.029,.65,.033,trim,'steel');
    for(const h of [.81,1.29])f.box(m+.129*side,y+h,d+.083,.03,.03,.119,trim,'steel');
  }
  f.box(m,y+2.355,d+.02,2.13,.097,.16,trim);
  f.box(m,y+.01,d+.06,2.14,.04,.19,trim);
}

// Keep the sidewalk under the canopy open. Register only the physical
// objects that reach the pavement, in the same local frame as the facade.
export function streetFixtures(f,items){
  return items.map(([u,d,w,t])=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{
    const [x,,z]=f.at(u+i*w/2,0,d+j*t/2);
    return [x,z];
  }));
}
