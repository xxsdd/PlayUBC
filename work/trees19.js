import {xy} from './boulevard-plan.js'
// Additional conifers, broadleaf understory and ferns. Use the campus instancing
// system for the large crowns. Keep the east approach, stone court and path open.
export const trees19=[]
let seed=22111996
const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
for(let j=0;j<17;j++)for(let i=0;i<7;i++){
 const x=-693.93+i*5.67+2.87*(rnd()-.5),z=-281.76-5.97*j+(rnd()-.5)*3.29
 if((Math.abs(x+670.06)<2.8&&z> -284)||Math.abs(x+677)<2.75||Math.abs(z+304)<3||Math.abs(z+346.08)<2.34||
    (z< -343&&Math.abs(x+685)<3.2)||(x>-660&&z< -316&&z> -325)||
    (x< -681&&Math.abs(z+315)<3.56))continue
 const broad=rnd()<.29,h=broad?6+rnd()*6:17.5+13*rnd()
 trees19.push([...xy(x,z),h,broad?3:[6,2,2,7,2][Math.floor(rnd()*5)],broad?6.3+rnd()*3.2:6.7+rnd()*4.68])
}
for(const [x,z,h,k,w] of [[-675.17,-278.77,26,6,7.6],[-665.61,-276.41,26,2,8],[-668.72,-282.06,20.5,6,7.4],[-674.62,-284.11,12,3,7],[-680.18,-273.51,11,3,6],[-687,-277.8,17,6,9],[-695,-274.44,8.1,3,7],
 [-753,-275,8,3,8],[-753.32,-285,9,3,6],[-752.1,-291,12,6,6],[-774.94,-269.5,12,3,7],[-773.65,-284.7,9,3,6],[-775.65,-295.52,9,3,6]])trees19.push([...xy(x,z),h,k,w])
export function undergrowth(g,shrub,grasses,orchard){
 let n=0
 for(let z=-282.2;z> -349;z-=3.06){
  if(Math.abs(z+304)<3.6||Math.abs(z+345)<2.22)continue
  for(let x=-690;x<=-659;x+=3.25){
   const u=x+Math.sin(n*23.6),v=z+Math.cos(n*5.763)*.91
   n++
   if(Math.abs(u+677.13)<2.48||Math.abs(u+669.93)<1.65||Math.abs(v+320)<2.6)continue
   if(n%13===2)orchard(g,u,v,103+n)
   else if(n%3!==0)shrub(g,u,v,.96+.412*Math.sin(n),1.13+.76*Math.cos(n*7),n)
   if(n%6===1)grasses(g,u+.9,v+.51,24+n)
  }
 }
}
