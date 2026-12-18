import ui from './en-CA.cjs';
import route from './exchange-route.json';
import {makePath,pointOn,clamp} from './simulation.js';

export {route};
export const ridePath=makePath(route.points);
export function routePoint(metres){return pointOn(ridePath,metres);}
export function directionAt(d,reach=1.3){
  d=clamp(d,0,ridePath.length);
  const a=routePoint(d-reach),b=routePoint(d+reach),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  return [(b[0]-a[0])/len,(b[1]-a[1])/len];
}
export function projectRoute(x,z){
  let at=0,nearest=Infinity;
  for(let i=1;i<route.points.length;i++){
    const a=route.points[i-1],b=route.points[i],dx=b[0]-a[0],dz=b[1]-a[1],squared=dx*dx+dz*dz;
    if(!squared)continue;
    const along=clamp(((x-a[0])*dx+(z-a[1])*dz)/squared,0,1);
    const delta=(x-a[0]-dx*along)**2+(z-a[1]-dz*along)**2;
    if(delta<nearest){nearest=delta;at=ridePath.distances[i-1]+along*Math.sqrt(squared);}
  }
  return {at,offset:Math.sqrt(nearest)};
}
export function routeStatus(p){
  const {at,offset}=projectRoute(...p),remaining=Math.max(0,ridePath.length-at);
  if(offset>24)return 'UBC Exchange · '+ui.offRoute;
  if(Math.hypot(p[0]-route.points.at(-1)[0],p[1]-route.points.at(-1)[1])<5)return 'UBC Exchange · '+ui.arrived;
  const next=route.marks.find(m=>m.at>at+3)||route.marks.at(-1);
  return 'UBC Exchange · '+Math.ceil(remaining)+' m left · '+(next.turn==='finish'?ui.ahead:next.at-at<52?next.hint:ui.next+next.name);
}
export function atRoute(x,z,radius){return projectRoute(x,z).offset<radius;}
