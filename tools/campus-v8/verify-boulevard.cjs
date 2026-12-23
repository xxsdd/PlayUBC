const assert=require('node:assert/strict');
const root=require('node:path').resolve(process.argv[2]||'.','work');
const es=require(root+'/node_modules/esbuild');
const build=es.buildSync({stdin:{contents:`export * from "./mall-fronts.js";export {streetFurniture,installBoulevard} from "./boulevard-landmarks.js";export * from './simulation.js';export * from './boulevard-plan.js';export * from './boulevard-buildings.js';export {searchCatalog} from './campus-navigation.js';`,resolveDir:root},bundle:true,platform:'node',write:false});
const sim={};new Function('module','require',build.outputFiles[0].text)(sim,require);
const {canWalk,ground,installBoulevard}=sim.exports;
const {xy,rows,stops}=sim.exports;
const {world,streetFurniture,mallFronts,shopRow,avenueBuilding,avenueSites,inlet,beds,gateway,post,donorColumns,searchCatalog}=sim.exports;
const catalog=new Map(stops.map(s=>[s.name,s]));
for(const s of stops){
  assert(canWalk(s.pos),s.name);
  if(searchCatalog)assert.equal(searchCatalog(catalog,s.name,1)[0]?.name,s.name);
}
const cameras=require('./cams8.json');
for(const [i,[l,u,v]]of cameras.entries())assert(canWalk(xy(u,v)),[55+i,l,u,v].join(' '));
console.log(stops.length,'destinations and',cameras.length,'views');
const shops=rows.flatMap(r=>r.units.filter(u=>!['lobby','blank'].includes(u.kind)));
let blocked=[];
for(const row of rows)for(const b of row.units){
  for(let d=6.3;d>.60;d-=.1)if(!canWalk(row.at(b.mid,d))){blocked.push([b.name,d.toFixed(2)]);break}
}
console.log(shops.length,'shops. Blocked approaches',blocked);
assert.deepEqual(blocked,[]);
for(const [a,b]of beds)assert(!canWalk(xy((a+b)/2,inlet((a+b)/2))));
for(const x of [-394,-352,-323,-298])for(let v=84;v<=96;v+=.2)assert(canWalk(xy(x,v)));
for(const v of [80,100])for(let u=-424;u<-265;u+=.2)assert(canWalk(xy(u,v)));
for(let v=89.34;v<=100;v+=.1)assert(canWalk(xy(-407.23,v)),'C-Shore entry '+v)
for(const u of [-410,-402])assert(!canWalk(xy(u,90)))
for(const [t] of sim.exports.buses)assert(!canWalk(sim.exports.outbound.at(t,1.55)))
for(const p of [...donorColumns,post])assert(!canWalk(xy(...p)));
for(let j=0;j<3;j++)assert(!canWalk(gateway.at(2.07+j*2.53)));
assert(post[0]>beds[2][0] && post[0]<beds[2][1]);
assert(donorColumns.every(([x,z])=>x>=-225 && x<=-190 && z>98 && z<113));
for(const {wall,m,d,n,rise} of sim.exports.flights){
 for(let j=0;j<=n;j++){
  const p=wall.at(m,d+.42*j+.19)
  assert(canWalk(p),'blocked approach '+p);
  assert(Math.abs(sim.exports.landingRise(...p)-(n-j)*rise)<1e-6)
 }
}
console.log('Four entrance stairways checked, including the outer grade');
const names=new Set();
let n=0;
function pt(p){assert(p.length===3&&p.every(Number.isFinite));n++}
const g={ground,box(p,d){pt(p);pt(d);assert(Math.min(...d)>0)},beam(a,b){pt(a);pt(b)},tri(ps){ps.forEach(pt)},quad(ps){ps.forEach(pt)},sign(text,p){pt(p);names.add(text)}};
for(const b of world.buildings)if(avenueSites[b[6]]&&sim.exports.exchangeBuilding(b))avenueBuilding({...g,base:Math.max(...b[3][0].map(q=>ground(...q)))+.18},b);
for(const r of rows)if(!avenueSites[r.id])shopRow(g,r);
streetFurniture(g);mallFronts(g,world.buildings);
for(const b of shops)assert(names.has(b.kind==='pharmacy'?'SHOPPERS':b.label),b.label);
for(const label of ['GEOGRAPHY','MATHEMATICS ANNEX','CHEMISTRY','WESBROOK BUILDING','HENNINGS',"Triple O’s","Leonard S. Klinck Building","NEVILLE SCARFE   /   FACULTY OF EDUCATION","UBC    MACISAAC HEALTH BUILDING"])assert(names.has(label),label);
console.log('checked',names.size,'sign messages and',n,'vectors');
// Check the continuous sidewalk past each group of shops, clear of seating and racks.
for(const r of rows)for(let u=.1;u<r.L;u+=.1)assert(canWalk(r.at(u,5.85)),r.id);
// Search both pedestrian axes at 0.5 m spacing, including the bypasses at
// the fountain and library railings. Keep the search inside each street.
function route(start,end,left,right,point){
 const width=2*(right-left)+1,n=(2*(end-start)+1)*width;
 const visited=new Uint8Array(n),queue=new Int32Array(n);
 let count=0;
 function offer(i){
   if(i<0||i>=n||visited[i])return;
   visited[i]=1;
   if(canWalk(point(start+Math.floor(i/width)/2,left+(i%width)/2)))queue[count++]=i;
 }
 for(let j=0;j<width;j++)offer(j);
 for(let a=0;a<count;a++){
   const i=queue[a];
   if(i>=n-width)return true;
   if(i%width)offer(i-1);
   if(i%width!==width-1)offer(i+1);
   offer(i+width);offer(i-width);
 }
 return false;
}
assert(route(-392,777,-464,-432,(v,u)=>xy(u,v)));
assert(route(-757,91,-18,18,(u,d)=>xy(u,Math.max(90,165+u*.268)+d)));
console.log('Main Mall and University Boulevard connected at 0.5 m grid spacing');
// Use real Three.js meshes and a minimal substitute for the text canvas.
const assets=[];
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})};
const tick=installBoulevard({add:m=>assets.push(m)},ground);
delete globalThis.document;
const glyphs=assets.filter(m=>m.name.startsWith('Gateway '));
assert.deepEqual(glyphs.map(m=>m.name),['Gateway U','Gateway B','Gateway C']);
const [X,Z]=xy(94,191);
for(const m of glyphs){
 const {x,z}=m.position;
 assert((X-x)*Math.sin(m.rotation.y)+(Z-z)*Math.cos(m.rotation.y)>0);
}
const columns=assets.filter(m=>m.geometry.type==='CylinderGeometry');
assert.equal(columns.length,20);
const eye=columns[0].position.clone();eye.x+=.7;
tick(eye,false,0,2);
const day=columns[0].material.emissiveIntensity;
tick(eye,false,1,2.02);
const lamp=columns[0].material;
assert(lamp.emissiveIntensity>day&&lamp.emissive.r>lamp.emissive.b);
tick(eye,false,1,3.2);
assert(lamp.emissive.r<lamp.emissive.b);
const pools=assets.filter(m=>m.geometry.type==='PlaneGeometry');
assert.equal(pools.length,28);
const surf=pools[0].geometry.attributes.position;
tick(pools[0].position,false,0,6);
const before=surf.getY(0);
tick(pools[0].position,false,0,6.3);
assert(Math.abs(surf.getY(0)-before)>.000001);
console.log('Gateway orientation, 20 donor columns, colour response and 28 animated pools OK');
