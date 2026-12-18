// Local offsets are estimated, in metres, in the survey's Main Mall frame.
// Each digit is a filled stall. Zero denotes an open hoop, not a hard barrier.
import site from './library-site.json';
const [ox,oz]=site.origin,[c,s]=site.axis;
export function campusPoint(u,v){return [ox+c*u+s*v,oz-s*u+c*v];}
const rows=[
 // u, v, bearing, top of paving, rack occupancy (null = paired sorting bins)
 [-10.1,-246.25,0,0,'240135'],
 [-11.1,-280.4,Math.PI,0,'50232'],
 [-27.7,-256.7,0,0,'34105'],
 [-16.85,-.92,Math.PI/2,.065,'2031'],
 [16.15,-3.0,-Math.PI/2,.065,'41205'],
 [-14.92,-10.5,Math.PI/2,.065,null],
 [15,12.55,-Math.PI/2,.065,null],
 [-5.87,-245.95,0,0,null],
 [10.35,-246.55,0,0,null],
 [-12,-274.8,Math.PI/2,0,null],
];
export const fixtures=rows.map(([u,v,yaw,lift,stalls])=>{
 const cs=Math.cos(yaw),sn=Math.sin(yaw);
 const point=(x,z)=>campusPoint(u+x*cs+z*sn,v-x*sn+z*cs);
 const slots=stalls?[...stalls].map((n,i)=>({x:(i-(stalls.length-1)*.5)*1.12,style:+n})):null;
 return {center:point(0,0),yaw:yaw+Math.atan2(s,c),lift,point,slots};
});
export function parkingFootprints(){
 const rings=[];
 for(const {point,slots} of fixtures){
   const rect=(x,w,d)=>rings.push([point(x-w,-d),point(x+w,-d),point(x+w,d),point(x-w,d)]);
   if(!slots)rect(0,.78,.49);
   else for(const {x,style} of slots)rect(x,style?.50:.19,style?1.11:.57);
 }
 return rings;
}
