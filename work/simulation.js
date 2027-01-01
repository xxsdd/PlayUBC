import {insetWing} from './irving19.js'
import {xy as sitePoint,uv as siteUV} from './boulevard-plan.js'
import {walks} from './boulevard-buildings.js';
import {westSchedule} from './campus-timetable.js';
import {streetObstacles,landingRise} from './boulevard-plan.js';
import {recreationObstacles} from './survey-recreation.js';
import {pharmacyObstacles} from './survey-pharmacy.js';
import {alpineObstacles} from './survey-sports.js';
import {precinctObstacles} from './survey-precinct.js';
import {deckObstacles} from './survey-deck.js';
import {villageObstacles} from './survey-village.js';
import {cedarObstacles} from './survey-cedar.js';
import {schoolObstacles} from './survey-school.js';
import {annexesObstacles} from './survey-annexes.js';
import {nurseryObstacles} from './survey-nursery.js';
import {serviceObstacles} from './survey-service.js';
import {yardObstacles} from './survey-yard.js';
import {tingObstacles} from './survey-ting.js';
import {fnhObstacles} from './survey-fnh.js';
import {surveyedFootprint} from './survey-footprint.js';
import {roseHeight} from './rose-levels.js';
import {marineHeight} from './commons-marine.js';
import {parkingFootprints} from './street-sites25.js';
import {nitobeRise} from './rings-nitobe.js';
import {poleRing} from './rings-pole.js';
import {engineeringObstacles} from './commons-engineering.js';
import {knollRise,spot,commonsStepHeight} from './commons-ground.js';
import {exchangeBuilding,exchangeSites} from './exchange-site.js';
export {exchangeBuilding};
import world from './world.json';
import mainMall from './mainmall-site.json';
import library from './library-site.json';
import gardenBank from './library-terrain.json';
import arts from './buchanan-site.json';
import {xy as walkXY,uv as walkUV} from './boulevard-plan.js';
import {portals,planters,footprint,porch} from './court-layout.js';
// Align both sides of the Memorial Road passage and the recessed B lobby.
function courtBoundary(ring){
 return ring.map(p=>{
   const [x,z]=walkUV(p);
   if(z>=-410&&z< -387.9&&Math.abs(x+350.75)<.3)return walkXY(-338.817,z);
   if(z>=-312&&z<=-290){
     if(Math.abs(x+364.3)<.7)return walkXY(-372,z);
     if(Math.abs(x+355.6)<.7)return walkXY(-348,z);
     if(Math.abs(x+331)<.25)return walkXY(-340,z);
   }
   return p;
 });
}
import tower from './tower-site.json';
import east from './east-site.json';
import eastBank from './east-terrain.json';
import forecourt from './fnh-terrain.js';
// Reconstruct the former 2038 West Mall site for the street-view period.
const historicHall=world.buildings.find(b=>b[6]==='VBL10139');
if(historicHall){
 historicHall[0]='Old Fire Hall';
 historicHall[3]=[[[-616,-46],[-616,-35],[-603,-35],[-603,-37],[-596,-37],[-596,-44],[-603,-44],[-603,-46]].map(([u,v])=>[.882947593*u+.469471563*v,-.469471563*u+.882947593*v])];
}
export const buchananBuilding=b=>b[6]==='VBL10323'||b[6]==='VBL10324';
const libraryIds=new Set(library.buildings.map(b=>b.id));
export const libraryBuilding=b=>libraryIds.has(b[6]);
export const mainMallBuilding=b=>b[6]==='VBL10409'||b[6]==='VBL10095';
// The original centreline cuts through the new south wing of Beaty.
// Keep both endpoints and the original road index used by the map.
const lane=world.roads.find(([name,,p])=>name==='Applied Sciences Lane'&&p[0][0]===-198.1&&p[0][1]===486.6);
if(lane&&lane[2].length===2)lane[2].splice(1,0,spot(-402.4,355.5),spot(-398,359.3),spot(-386,359.3));
export {world};
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function ground(x,z){
  let t=world.terrain;
  for(const patch of banks){
    if(x>=patch.x&&z>=patch.z&&x<patch.x+(patch.nx-1)*patch.step&&z<patch.z+(patch.nz-1)*patch.step){t=patch;break;}
  }
  const gx=clamp((x-t.x)/t.step,0,t.nx-1.0001),gz=clamp((z-t.z)/t.step,0,t.nz-1.0001);
  const i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,q=j*t.nx+i,h=t.h;
  // Sample the same two triangles drawn by PlaneGeometry at this DEM cell.
  return knollRise(x,z)+(fx+fz<=1?h[q]*(1-fx-fz)+h[q+1]*fx+h[q+t.nx]*fz:
    h[q+t.nx+1]*(fx+fz-1)+h[q+1]*(1-fz)+h[q+t.nx]*(1-fx));
}
const banks=[gardenBank,eastBank,forecourt];
// Buildings and reflecting ponds stay at bare-earth elevation. Bridge decks
// raise only the local player, their camera, wheels and contact shadows.
import {barberSteps,inBarberRail} from './barber-steps.js';
export function footHeight(x,z){
  const terrain=walks.deckAt(x,z,ground(x,z)+landingRise(x,z));
  return roseHeight(x,z,marineHeight(x,z,barberSteps(x,z,terrain+nitobeRise(x,z)+commonsStepHeight(x,z,terrain))),ground);
}
export function inside(p,r){
  let yes=false;
  for(let i=0,j=r.length-1;i<r.length;j=i++){
    const a=r[i],b=r[j];
    if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }
  return yes;
}
const cellSize=60, grid=new Map();
const key=(x,z)=>Math.floor(x/cellSize)+','+Math.floor(z/cellSize);
import {moaWater} from './commons-moa.js';
const water=[...world.buildings.filter(b=>b[6]==='VBL10235').flatMap(b=>moaWater(b).map(r=>[r])),...world.surfaces.filter(s=>s[0]===9).map(s=>s[1]),[mainMall.basinWorld],...library.water.map(r=>[r])];
export function bounds(r){
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
  for(const [x,z] of r){x0=Math.min(x,x0);x1=Math.max(x,x1);z0=Math.min(z0,z);z1=Math.max(z1,z);}
  return [x0,z0,x1,z1];
}
export const openCanopy=b=>b[0]==='UBC Exchange';
function indexBuilding(rings){
  const [x0,z0,x1,z1]=bounds(rings[0]);
  for(let x=Math.floor(x0/cellSize);x<=Math.floor(x1/cellSize);x++)
    for(let z=Math.floor(z0/cellSize);z<=Math.floor(z1/cellSize);z++){
      const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(rings);
    }
}
const surveyObstacles={
  VBL10053:annexesObstacles,VBL10023:annexesObstacles,'way/98678000':annexesObstacles,'way/571468962':annexesObstacles,'way/571468963':annexesObstacles,
  'way/98828747':nurseryObstacles,
  VBL10449:precinctObstacles,
  VBL10203:serviceObstacles,VBL10123:serviceObstacles,VBL10179:serviceObstacles,
  VBL10413:yardObstacles,VBL10408:yardObstacles,'way/98675533':yardObstacles,
  'way/1130828891':villageObstacles,'way/1011390976':cedarObstacles,'way/671020877':schoolObstacles,
  VBL10458:precinctObstacles,'way/671959052':deckObstacles,'way/1130828876':villageObstacles,
  VBL10431:alpineObstacles,VBL10441:recreationObstacles,VBL10110:pharmacyObstacles,VBL10007:tingObstacles,VBL10082:fnhObstacles};
for(const b of world.buildings){
  if(exchangeBuilding(b)){
    const [,obstacles,solid]=exchangeSites[b[6]];
    if(solid)indexBuilding(b[3]);
    for(const ring of obstacles(b))indexBuilding([ring]);
    continue;
  }
  if(b[6]==='VBL10186'||b[6]==='VBL10080'||b[6]==='VBL10409')for(const ring of walks.obstacles(b))indexBuilding([ring]);
  if(b[6]==='VBL10080'){
    indexBuilding(b[3].map(r=>r.map(p=>sitePoint(...insetWing(...siteUV(p))))));continue
  }
  if(openCanopy(b)||buchananBuilding(b))continue;
  const obstacles=surveyObstacles[b[6]];
  if(obstacles&&surveyedFootprint(b)){
    for(const ring of obstacles(b))indexBuilding([ring]);
    continue;
  }
  if(b[6]==='VBL10409')for(const ring of mainMall.bioCollision)indexBuilding([ring]);
  else indexBuilding(b[3]);
}
// Remove the four piers belonging to the former narrow underpass.
const retainedArts=arts.obstacles.filter(r=>{
 const [x,z]=walkUV(r[0]);
 return !(x>-365&&x< -355&&z> -312&&z< -290);
});
for(const ring of [...streetObstacles(),...parkingFootprints(),poleRing,...engineeringObstacles(),...arts.colliders.map(courtBoundary).filter(r=>!inside(tower.center,r)),tower.solid,...retainedArts.map(courtBoundary),...east.obstacles,...tower.obstacles])indexBuilding([ring]);
// Glazed south return of C behind the southeast arcade.
indexBuilding([footprint(-333.93,-315.43,6.03,7.82)]);
for(const [x,z] of portals)indexBuilding([footprint(x,z,.43,.47)]);
for(const [x,z] of planters)indexBuilding([footprint(x,z,6.5,4.15)]);
const esb=world.buildings.find(b=>b[6]==='VBL10072');
for(const {r,posts} of porch(esb[3][0]))for(const t of posts)
 indexBuilding([footprint(...walkUV(r.at(t,3.91)),.48,.48)]);
function inPolygon(p,rs){return inside(p,rs[0])&&!rs.slice(1).some(r=>inside(p,r));}
export function onLand(p){
  return p.every(Number.isFinite)&&inside(p,world.boundary)&&ground(...p)>=.32&&!water.some(rs=>inPolygon(p,rs));
}
// Koerner's two timber crescents use the same campus frame and chord
// endpoints as model-library.py. Include the backrest, armrests and player
// radius, but leave a small gap between the two benches for pedestrians.
const [koernerX,koernerZ]=library.origin,[koernerC,koernerS]=library.axis;
export function inCrescentSeat(x,z){
  const dx=x-koernerX,dz=z-koernerZ;
  const u=dx*koernerC-dz*koernerS;
  if(u<8.78||u>11.45)return false;
  const v=Math.abs(dx*koernerS+dz*koernerC+263.4);
  if(v<22.5*Math.sin(.045)-.33||v>22.5*Math.sin(.705)+.33)return false;
  const r=Math.min(Math.sin(.705),Math.max(Math.sin(.045),v/22.5));
  const mid=5.85+4.8*Math.sqrt(1-r*r);
  return u>=mid-.625&&u<=mid+.706;
}
export function canWalk(p,overSeat=false){
  if(inBarberRail(p[0],p[1],overSeat))return false;
  if(!overSeat&&inCrescentSeat(p[0],p[1]))return false;
  if(!onLand(p))return false;
  return !(grid.get(key(...p))||[]).some(rings=>inPolygon(p,rings));
}
export function safePoint(p){
  if(canWalk(p))return p;
  for(let radius=2;radius<=100;radius+=3)for(let i=0;i<24;i++){
    const a=i*Math.PI/12,q=[p[0]+Math.cos(a)*radius,p[1]+Math.sin(a)*radius];
    if(canWalk(q))return q;
  }
  return null;
}
export function makePath(points){
  const distances=[0];
  for(let i=1;i<points.length;i++)distances.push(distances[i-1]+dist(points[i-1],points[i]));
  return {points,distances,length:distances.at(-1)};
}
export function pointOn(path,d){
  d=clamp(d,0,path.length);
  let lo=0,hi=path.points.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(path.distances[mid]<=d)lo=mid;else hi=mid;}
  const p=path.points[lo],q=path.points[hi],len=path.distances[hi]-path.distances[lo],s=len?(d-path.distances[lo])/len:0;
  return [p[0]+(q[0]-p[0])*s,p[1]+(q[1]-p[1])*s];
}
// The surveyed dock pin falls inside the playing surface. Use the open
// promenade outside the east sideline for both the racks and the map pin.
const gymDock=world.docks.find(d=>d.id==='2143');
if(gymDock)gymDock.p=[-30.27,77.26];
world.routes=[westSchedule.lines["321485"],westSchedule.lines["321484"]];
const legs=world.routes.map(r=>({...r,path:makePath(r.shape)}));
// Join the published inbound and outbound shapes around the island with
// endpoint tangents. The old straight chord passed through the glass canopy.
export const transfer68=Array.from({length:25},(_,j)=>{
  const k=j/24,q=1-k,a=legs[1].shape.at(-1),b=legs[0].shape[0];
  const p=[a[0]+7.04,a[1]+13.25],r=[b[0]+20.31,b[1]-10.8];
  return a.map((v,i)=>q*q*q*v+3*q*q*k*p[i]+3*q*k*k*r[i]+k*k*k*b[i]);
});
const stages=[];let end=0;
function add(duration,data){stages.push({...data,start:end,end:end+duration});end+=duration;}
for(let i=0;i<legs.length;i++){
  const leg=legs[i],stops=leg.stops;
  for(let j=0;j<stops.length;j++){
    const s=stops[j],next=stops[j+1];
    add(!j?32:8,{leg,path:leg.path,a:s.d,b:s.d,stop:s,next:next||legs[1-i].stops[0]});
    if(next)add(Math.max(5,(next.d-s.d)/13+3),{leg,path:leg.path,a:s.d,b:next.d,next});
  }
  const conn=makePath(i===1?transfer68:[leg.shape.at(-1),legs[1-i].shape[0]]);
  if(conn.length>.4)add(Math.max(2,conn.length/6),{leg,path:conn,a:0,b:conn.length,next:legs[1-i].stops[0],transfer:true});
}
export const period=end;
export const fleet=[{id:'tour',double:true,label:'CAMPUS TOUR',offset:0},{id:'68',double:false,label:'68',offset:17},{id:'return',double:false,label:'68',offset:stages.find(s=>s.leg===legs[1]).start}];
function easeTravel(t){const r=.08;if(t<r)return t*t/(2*r*(1-r));if(t>1-r)return 1-(1-t)*(1-t)/(2*r*(1-r));return (t-r/2)/(1-r);}
export function busAt(vehicle,time){
  const local=((Math.max(0,time)+vehicle.offset)%period+period)%period,stage=stages.find(s=>local<s.end)||stages[0];
  const ratio=clamp((local-stage.start)/(stage.end-stage.start),0,1),d=stage.a+(stage.b-stage.a)*easeTravel(ratio);
  const p=pointOn(stage.path,d),a=pointOn(stage.path,d-2.3),b=pointOn(stage.path,d+2.3);
  const yaw=Math.atan2(b[0]-a[0],b[1]-a[1]), forward=[Math.sin(yaw),Math.cos(yaw)],right=[-Math.cos(yaw),Math.sin(yaw)];
  // Keep two different services physically apart at a terminus.
  if(vehicle.double){
    // The extra berth at the Exchange ends before the island turn. Keeping
    // its offset down the south loading lane runs through the column line.
    const range=dist(p,legs[0].shape[0]),away=clamp((range-7)/16,0,1);
    const separation=3.5*(range<180?1-away*away*(3-2*away):clamp((range-180)/35,0,1));
    p[0]+=right[0]*separation;p[1]+=right[1]*separation;
  }
  const door=[p[0]+forward[0]*4+right[0]*1.9,p[1]+forward[1]*4+right[1]*1.9];
  return {p,yaw,right,forward,door,stop:stage.stop||null,next:stage.next,leg:stage.leg,remain:stage.end-local,phase:stage.start,vehicle};
}
export function initPlayer(){
  const b=busAt(fleet[0],0);
  const q=safePoint([b.door[0]+b.right[0]*8+b.forward[0]*6,b.door[1]+b.right[1]*8+b.forward[1]*6])||safePoint(b.stop.p);
  return {p:q,yaw:Math.atan2(b.p[0]-q[0],b.p[1]-q[1]),pitch:.04,ride:null,deck:1,taps:0,validUntil:-1,request:false,mode:'walk',speed:0};
}
export function board(player,buses,time){
  if(player.ride)return null;
  const b=buses.filter(v=>v.stop&&dist(v.door,player.p)<13).sort((a,b)=>dist(a.door,player.p)-dist(b.door,player.p))[0];
  if(!b)return null;
  player.ride=b.vehicle.id;player.mode='walk';player.speed=0;player.deck=1;player.request=false;player.yaw=b.yaw;player.pitch=0;
  player.taps++;player.validUntil=Math.max(player.validUntil,time<player.validUntil?player.validUntil:time+5400);
  return b;
}
export function exitBus(player,b){
  if(!b.stop){player.request=true;return false;}
  const p=safePoint(b.stop.p)||safePoint([b.door[0]+b.right[0]*2,b.door[1]+b.right[1]*2]);
  if(!p)return false;
  player.p=p;player.ride=null;player.request=false;player.deck=1;return true;
}

// Test each edge of the existing polygons against an oriented box. This
// catches even a thin post between corners during a yaw or a flying stride.
export function rideRoom([x,z],s,c){
  if(!canWalk([x,z]))return false;
  function cuts(r){
    if(!r.length)return false;
    let [ax,az]=r[r.length-1];
    for(const [bx,bz] of r){
      if(Math.min(ax,bx)<=x+2.4&&Math.max(ax,bx)>=x-2.4&&
          Math.min(az,bz)<=z+2.4&&Math.max(az,bz)>=z-2.4){
        const u=(ax-x)*s+(az-z)*c-.484,v=(ax-x)*c-(az-z)*s;
        const a=(bx-ax)*s+(bz-az)*c,b=(bx-ax)*c-(bz-az)*s;
        if(Math.abs(u+.5*a)<=1.664+.5*Math.abs(a)&&Math.abs(v+.5*b)<=.455+.5*Math.abs(b)
          &&Math.abs(u*b-v*a)<=1.664*Math.abs(b)+.455*Math.abs(a))return true;
      }
      ax=bx;az=bz;
    }
    return false;
  }
  if(cuts(world.boundary))return false;
  for(const polygon of water)if(polygon.some(cuts))return false;
  for(let i=Math.floor((x-2.4)/cellSize);i<=Math.floor((x+2.4)/cellSize);i++)
    for(let j=Math.floor((z-2.4)/cellSize);j<=Math.floor((z+2.4)/cellSize);j++){
      const near=grid.get(i+','+j);
      if(near)for(const poly of near)if(poly.some(cuts))return false;
    }
  for(let i=-5;i<=9;i++)for(const l of [-.435,0,.435]){
    const a=x+i*.232*s+l*c,b=z+i*.232*c-l*s;
    if(inBarberRail(a,b,false)||inCrescentSeat(a,b)||ground(a,b)<.32)return false;
  }
  return true;
}
