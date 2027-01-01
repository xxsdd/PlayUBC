// Metres along and across outbound. Each carriageway has its own limits
// measured inside the site-surfaces polygon over the *whole* stripe length.
// Use the two surveyed median breaks and join the other three pairs.
import {outbound} from './boulevard-plan.js'
export const crossings=[
  [50.2, -19.30,-12.32, -4.10,3.65],
  [89.6, -17.14,-12.00, -3.81,3.89],
  [154.35,-16.58,-11.45, -3.38,4.31],
  [202.05,-16.55,-11.19,-3.04,4.32],
  [226.25,-18.37,-11.06,-2.86,4.29]
]
export const islandGuards=[[-.9,-11],[-.23,-8.87],[1,-7.45]]
// Island hub, then outer tie points around the bend, south to north.
export const masts=[[1,-9.85],[-4.4,3.35],[-12.7,-8],[-8.7,-23],[0,-27]]
export const crossingPosts=crossings.flatMap(([t,,a,b])=>
  [-2.14,2.14].flatMap(dx=>[[t+dx,a+.75],[t+dx,b-.75]]))
export function paintLandings(ctx){
  ctx.fillStyle='#ff0000'
  for(const [t] of crossings){
    ctx.beginPath()
    ctx.moveTo(...outbound.at(t-1.62,-22.9))
    for(const [x,d] of [[t+1.62,-22.9],[t+1.62,5],[t-1.62,5]])
      ctx.lineTo(...outbound.at(x,d))
    ctx.fill()
  }
}
const [x0,z0]=outbound.at(0),[x1,z1]=outbound.at(1)
const c=x1-x0,s=z1-z0
// Split even long straight kerb runs at ramp shoulders. This affects only
// the kerb mesh, never the grade or the route followed by a vehicle.
export function rampCuts(a,b,cuts){
  const x=a.x-x0,z=a.z-z0,dt=(b.x-a.x)*c+(b.z-a.z)*s
  const d=z*c-x*s,D=(b.z-z0)*c-(b.x-x0)*s
  if(Math.min(d,D)>6||Math.max(d,D)<-23||Math.abs(dt)<.001)return
  const t=x*c+z*s
  for(const [k] of crossings)for(const offset of [-2.05,-1.58,1.58,2.05]){
    const f=(k+offset-t)/dt
    if(f>0&&f<1)cuts.push(f)
  }
}
export function rampDrop(x,z){
  x-=x0;z-=z0
  const d=z*c-x*s
  if(d< -23||d>6)return 0
  const t=x*c+z*s
  for(const [k] of crossings){
    const dist=Math.abs(t-k)
    if(dist<2.05)return .124*Math.min(1,(2.05-dist)/.47)
  }
  return 0
}

// Break existing yellow centre dashes and white edge lines at a crossing.
// This texture pass precedes the actual zebra quads and never paints the
// connecting pedestrian path or changes the surveyed asphalt boundaries.
export function breakLaneMarkings(ctx){
  for(const [t,a,b,c,d] of crossings)for(const [lo,hi] of [[a,b],[c,d]]){
    const path=[[t-1.84,lo],[t+1.84,lo],[t+1.84,hi],[t-1.84,hi]]
    ctx.beginPath()
    ctx.moveTo(...outbound.at(...path[0]))
    for(let i=1;i<path.length;i++)ctx.lineTo(...outbound.at(...path[i]))
    ctx.fillStyle='rgb(240,16,0)'
    ctx.fill()
  }
}
