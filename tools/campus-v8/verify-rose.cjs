const assert=require('node:assert/strict');
const root=require('node:path').resolve(process.argv[2]||'.','work');
const es=require(root+'/node_modules/esbuild');
const build=es.buildSync({stdin:{contents:`export * from './simulation.js';export {chan} from './commons-chan.js';export {forestTrees} from './rose-woodland.js';export {koerner,koernerObstacles} from './commons-koerner.js';export {searchCatalog} from './campus-navigation.js';export * from './rose-levels.js';export {rose,roseObstacles} from './commons-rose.js';export {commonsPlaces} from './commons-ground.js'`,resolveDir:root},bundle:true,platform:'node',write:false});
const sim={};new Function('module','require',build.outputFiles[0].text)(sim,require);
const {at,canWalk,footHeight,ground,rose,roseObstacles,commonsPlaces}=sim.exports;
// Check the actual upper faces independently of footHeight. A collision
// ramp alone cannot bridge a missing tread or a hole at the last riser.
const tiles=new Map(),{local}=sim.exports;
function face(points,colour,kind){
  if(!['courtTile','gardenTile','stone','concrete','pavers','matte','turf'].includes(kind))return;
  const ps=points.map(([x,y,z])=>[...local(x,z),y]);
  const xs=ps.map(p=>p[0]),zs=ps.map(p=>p[1]);
  for(let x=Math.floor(Math.min(...xs));x<=Math.max(...xs);x++)
    for(let z=Math.floor(Math.min(...zs));z<=Math.max(...zs);z++){
      const key=x*200+z;
      if(!tiles.has(key))tiles.set(key,[]);
      tiles.get(key).push(ps);
    }
}
rose({ground,box([x,y,z],[w,h,d],c,k,a){
  const C=Math.cos(a),S=Math.sin(a);
  face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+C*w*u/2+S*d*v/2,y+h/2,z-S*w*u/2+C*d*v/2]),c,k);
},quad:face,tri:face,beam(){},sign(){}});
sim.exports.chan({ground,box(){},beam(){},quad:face,tri:face},sim.exports.world.buildings.find(b=>b[6]==='VBL10282'));
function surface(x,z,y){
  let best=Infinity;
  for(const p of tiles.get(Math.floor(x)*200+Math.floor(z))||[]){
    for(let j=1;j<p.length-1;j++){
      const [[a,b,c],[d,e,f],[g,h,i]]=[p[0],p[j],p[j+1]];
      const den=(e-h)*(a-g)+(g-d)*(b-h);
      if(Math.abs(den)<1e-8)continue;
      const u=((e-h)*(x-g)+(g-d)*(z-h))/den,v=((h-b)*(x-g)+(a-g)*(z-h))/den;
      if(Math.min(u,v,1-u-v)<-1e-6)continue;
      best=Math.min(best,Math.abs(u*c+v*f+(1-u-v)*i-y));
    }
  }
  return best;
}

let count=0,step=0,checked=0,worst=0;
function route(path){
 let prev;
 for(let j=1;j<path.length;j++){
   const [x,z]=path[j-1],[u,v]=path[j],n=Math.ceil(Math.hypot(x-u,z-v)/.075);
   for(let i=0;i<=n;i++){
     const X=x+(u-x)*i/n,Z=z+(v-z)*i/n,p=at(X,Z),y=footHeight(...p);
     assert(canWalk(p),'Blocked at '+[X,Z]);
     if(prev){step=Math.max(step,Math.abs(y-prev));assert(Math.abs(y-prev)<.215,'Jump '+[X,Z,prev,y])}
     if(Math.abs(X)>20.7&&Math.abs(X)<23.1&&Z<=16&&Z>=-46.99||
        X< -22&&Z<=-35.61&&Z>=-37.54||X>23&&Z>=-16&&Z<36||
        Math.abs(X)<=2&&Z< -27||Math.abs(X)<=7&&Z>=6&&Z<16){
       const diff=surface(X,Z,y);
       assert(diff<.085,'Missing surface at '+[X,Z,y,diff]);
       checked++;worst=Math.max(worst,diff);
     }
     prev=y;count++;
   }
 }
}
for(const s of [-1,1]){
 route([[0,6.35],[6.3*s,7],[6.3*s,17],[21.905*s,17],[21.905*s,-47]]);
 route([[21.9*s,-14.51],[3.68*s,-14.51],[2.56*s,-17.24],[0,-18],[0,-34.5]]);
 route([[3.68*s,-14.51],[2.66*s,-11.95],[0,-10.81],[0,-4.56]]);
}
const {axis,westGap,pathZ,forestEdge,parkingEdge,woodlandAxis}=sim.exports;
for(const s of [-1,1])for(let t=-.8;t<.81;t+=.4){
  route([[s*axis+t,16],[s*axis+t,-47]]);
  route([[s*axis+t,-47],[s*axis+t,16]]);
}
for(const z of [westGap+.4,westGap+1,westGap+1.55])route([[-axis,z],[-34,z]]);
// Check the full straight route from the foyer, including diagonal
// component collision checks as used by the game, with no steering.
for(const dz of [-.57,0,.57]){
  const door=[[57.2,16.1+dz],[axis,-1.05+dz]];
  const court=[[46,21.45+dz],[axis,-1.43+dz]];
  const forest=[[18,woodlandAxis+dz],[44,woodlandAxis+dz]];
  for(const pair of [door,court,forest]){
    for(const way of [pair,pair.slice().reverse()]){
      route(way);
      const [[a,b],[c,d]]=way;
      let p=at(a,b);
      for(let i=1;i<=490;i++){
        const x=a+(c-a)*i/490,z=b+(d-b)*i/490,q=at(x,z);
        assert(canWalk([q[0],p[1]])&&canWalk(q),'Straight walk '+[x,z]);
        if(x>23.21&&x<55&&z<12.36&&pair!==forest)
          assert(z>=forestEdge(x)-.01&&z<=parkingEdge(x)+.01,'Paving edge '+[x,z]);
        p=q;
      }
    }
  }
}
for(const [x,z,h,k,w] of sim.exports.forestTrees){
  assert(z+w*.5<pathZ(x)-.9,'Crown approaching sightline '+[x,z]);
  assert(x>=44||Math.abs(z-woodlandAxis)>1.4,'Trunk on forest walk');
}
console.log('Straight lines to the foyer and forecourt, forest access and tree spacing OK');
route([[-2,61],[-2,18],[6.3,18]]);
for(let x=-10;x<=10;x+=.12)assert(!canWalk(at(x,sim.exports.lip(x))));
for(const p of commonsPlaces.filter(p=>/Rose Garden|Flag Pole/.test(p.name)))assert(canWalk(p.pos),p.name);
for(const [x,z] of JSON.parse(require('fs').readFileSync(__dirname+'/boulevard.cjs','utf8').match(/const stops=(.*?);/)[1]).slice(1,55))assert(canWalk(at(x,z)),'Camera blocked '+[x,z]);
const finite=p=>assert(p.every(Number.isFinite));let elements=0;
rose({ground,box(p,w){finite(p);finite(w);elements++},beam(a,b){finite(a);finite(b);elements++},quad(ps){ps.forEach(finite);elements++},tri(ps){ps.forEach(finite);elements++},sign(t,p){finite(p)}});
const places=new Map(commonsPlaces.map(row=>[row.name,row]));
for(const [term,name] of [['玫瑰园','UBC Rose Garden'],['Flagpole','UBC Flag Pole'],['玫瑰园停车场','Rose Garden Parkade'],['旗杆','UBC Flag Pole']])
  assert.equal(sim.exports.searchCatalog(places,term,1)[0].name,name);
for(let i=-147;i<=262;i++)for(let j=-173;j<=151;j++){
  const x=i*.25,z=j*.25,p=at(x,z);
  if(!canWalk(p))continue;
  const y=footHeight(...p);
  for(const q of [at(x+.25,z),at(x,z+.25)]){
    if(canWalk(q))assert(Math.abs(y-footHeight(...q))<.46,'Unprotected drop at '+[x,z]);
  }
}
console.log({count,checked,worst,step,elements,obstacles:roseObstacles().length});
// Check attachment and deformation without depending on the browser clock.
const THREE=require(root+'/node_modules/three');
const flag=es.buildSync({stdin:{contents:"export {installFlag} from './rose-flag.js'",resolveDir:root},bundle:true,platform:'node',write:false});
const f={};
const ctx={fillRect(){},beginPath(){},lineTo(){},closePath(){},fill(){}};
new Function('module','require','document',flag.outputFiles[0].text)(f,require,{createElement:()=>({getContext:()=>ctx})});
const scene=new THREE.Scene(),updateFlag=f.exports.installFlag(scene,ground);
const mesh=scene.children[0],p=mesh.geometry.attributes.position;
const camera=mesh.position.clone();
updateFlag(camera,0);
const before=p.array.slice();
updateFlag(camera,1);
assert(p.array.every(Number.isFinite));
for(let j=0;j<=12;j++){
  const start=j*33*3;
  assert.deepEqual(before.slice(start,start+3),p.array.slice(start,start+3));
}
assert(Math.abs(p.getZ(32)-before[32*3+2])>.02);
assert.equal(mesh.material.map.image.width/mesh.material.map.image.height,2);
updateFlag({x:2000,z:2000},4);assert(!mesh.visible);
console.log('Flag hoist, animated fly, texture aspect and distance culling OK');
// Traversal follows stepWalk's two separate horizontal collision queries.
for(const s of [-1,1])for(const [start,end] of [[15,-46],[-46,15]]){
  let p=at(s*axis,start);
  for(let i=1;i<=610;i++){
    const q=at(s*axis,start+(end-start)*i/610);
    assert(canWalk([q[0],p[1]])&&canWalk(q),'Walk collision '+[s,i]);
    p=q;
  }
}
for(const row of sim.exports.stairs.filter(st=>st[6]===null)){
  const [a,b]=sim.exports.flights(row,ground);
  assert.equal(row[4].length,2);
  assert(a.landing>0&&b.landing===0);
  assert(Math.abs(b.z+b.n*b.run-sim.exports.roof)<1e-8);
}
for(const s of [-1,1])for(let i=-10;i<=10;i++)for(let j=0;j<=110;j++){
  const x=s*axis+i*.1,z=10.35+j*.025,p=at(x,z);
  assert(canWalk(p)&&surface(x,z,footHeight(...p))<.025,'Threshold '+[x,z]);
}
route([[axis,-1.05],[46,21.45],[46,27],[57,27]]);
console.log('Both stair axes, west turnout, plaza thresholds and east connector OK');

route([[46,17],[54.8,16]]);
for(let x=54.8;x<57.4;x+=.07)assert(canWalk(at(x,16)),'Entrance '+x);
for(const o of [-1,-.5,0,.5,1]){
 const p=[[24,27+o],[43+o,27+o],[43+o,17.2],[48.5,17.2]];
 route(p);route(p.reverse());
 const branch=[[48+o,17.8],[48+o,27+o],[57.2+o,27+o],[57.2+o,35]];
 route(branch);route(branch.reverse());
}
for(const sign of [-1,1])route([[0,-28.91],[2.94*sign,-28.91],[5.4*sign,-27.5],[19*sign,-27.5]]);
for(const f of sim.exports.courtRuns){
 for(let j=0;j<f.n;j++)for(let i=-4;i<=4;i++)for(const frac of [.02,.3,.72,.98]){
  const d=(j+frac)*f.run,t=i*f.w*.11;
  const x=f.x+f.dx*d-f.dz*t,z=f.z+f.dz*d+f.dx*t,h=footHeight(...at(x,z));
  assert(canWalk(at(x,z))&&Math.abs(h-(f.lo+(f.hi-f.lo)*(j+1)/f.n))<.001&&surface(x,z,h)<.008,'Chan stair '+[x,z,h]);
 }
}
console.log('North paving, landing, both branches and tread samples verified', {count,step,worst,checked});
const covered=[];
rose({ground,box([x,y,z],[w,h,d],c,k,a){
 if(k!=='gardenTile')return;
 const [u,v]=local(x,z);covered.push({u,v,w,d,top:y+h*.5,colour:c});
},quad(){},tri(){},beam(){},sign(){}});
let cnt=0;
for(const side of [-1,1])for(let i=0;i<40;i++)for(let j=0;j<48;j++){
  const X=side*(2.16+i*.038),Z=-30.24+.046*j;
  assert(canWalk(at(X,Z)),'Closed recess '+[X,Z]);
  const y=footHeight(...at(X,Z));
  assert(covered.some(t=>Math.abs(X-t.u)<=t.w/2+.00001 && Math.abs(Z-t.v)<=t.d/2+.00001 && Math.abs(y-t.top)<.0001 && t.colour==='#aaa69f'),'Pavers '+[X,Z]);
  cnt++;
}
console.log('Paved recess samples passed',cnt);

assert.deepEqual(sim.exports.courtRuns.filter(f=>f.dz===0).map(f=>f.dx),[-1,1]);
const centre=sim.exports.world.buildings.find(b=>b[6]==='VBL10093');
assert.equal(sim.exports.searchCatalog(new Map([[centre[0],{}]]),'UCLL',1)[0].id,centre[0]);
sim.exports.koerner({ground,box(p,w){finite(p);finite(w)},beam(a,b){finite(a);finite(b)},quad:face,tri:face,sign(t,p){finite(p)}},centre);
for(const path of [[[32,27],[58,27],[58,34]],[[-15,32.2],[-38,32.2],[-65.5,32.2],[-65.5,31.15]]]){
  route(path);route(path.reverse());
}
for(let x=-65.3;x<-30.03;x+=.061)assert(surface(x,32.2,footHeight(...at(x,32.2)))<.035,'UCLL walk '+x);
console.log('Both upper stairs, shared landing and UCLL entry approach OK');
