import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';

const root=fileURLToPath(new URL('.',import.meta.url));
const bundle=buildSync({stdin:{resolveDir:root,contents:
  "export {world,ground,canWalk} from './simulation.js';export {foundation} from './building-foundations.js';export {spot} from './commons-ground.js';export {thresholds} from './room-sites.js';"+
  "export {mappedBuildings} from './campus-navigation.js';export {elevation} from './survey-faces.js';export * from './survey-shells.js';export {wallKind} from './survey-gage.js';export * from './building-survey.js'"},
  platform:'node',format:'cjs',bundle:true,write:false,loader:{'.bin':'binary','.jpg':'binary','.png':'binary'}});
const env={exports:{}};
new Function('module',bundle.outputFiles[0].text)(env);
const {world,ground,foundation,canWalk,survey,hipRoof,surveyedShell,apertures,wallKind,spot,thresholds}=env.exports;
const buildings=world.buildings;
const withId=id=>buildings.find(b=>b[6]===id);
test('building study links start on walkable ground in both lighting conditions',()=>{
  const views=JSON.parse(readFileSync(root+'survey-views.json','utf8'));
  for(const [name,view] of Object.entries(views)){
    const {x,z,bearing,pitch,hfov,opticalHeight,date}=view;
    assert.ok(canWalk([x,z]),name);
    assert.ok([x,z,bearing,pitch,hfov,opticalHeight,Date.parse(date)].every(Number.isFinite),name);
    if(name.endsWith('-night'))continue;
    const night=views[name+'-night'];
    assert.notEqual(night.date,date);
    assert.deepEqual({...night,date},view);
  }
});
const area2=r=>Math.abs(r.reduce((s,[x,z],i)=>s+x*r[(i+1)%r.length][1]-z*r[(i+1)%r.length][0],0));

test('all survey keys attach once, and a moved vertex invalidates a bake',()=>{
  const data=JSON.parse(readFileSync(root+'survey-data.json','utf8'));
  const rows=buildings.map(survey).filter(Boolean);
  assert.equal(rows.length,Object.keys(data).length);
  assert.equal(new Set(rows).size,rows.length);
  const b=structuredClone(withId('VBL10212'));
  b[3][0][2][0]+=.1;
  assert.equal(survey(b),null);assert.equal(surveyedShell(b),null);
  for(const [,l,t,w,h] of Object.values(apertures))assert.ok(l>0&&t>0&&l+w<256&&t+h<256);
  for(const {facade:f,roof,ridge,equipment} of rows){
    if(roof)assert.match(roof,/^#[\da-f]{6}$/i);
    if(equipment)assert.ok(!ridge&&equipment.every(([x,z,w,d,r])=>[x,z,w,d,r].every(Number.isFinite)&&w>0&&d>0));
    if(!f)continue;
    if(f.windows)assert.ok(Object.hasOwn(apertures,f.windows),f.windows);
    if(f.material)assert.ok(['brick','glass','concrete','stucco','wood','metal'].includes(f.material),f.material);
    for(const color of [f.wall,f.trim])if(color)assert.match(color,/^#[\da-f]{6}$/i);
    if(f.secondary)assert.ok(!('material' in f||'floors' in f||'balcony' in f));
  }
});

test('baked hips cover the exact footprint with positive, watertight faces',()=>{
  let n=0;
  for(const b of buildings){
    const row=survey(b);
    if(!row?.ridge)continue;
    n++;
    const ring=b[3][0],edges=new Map();
    let sum=0;
    const add=(a,b)=>{const k=[a.toString(),b.toString()].sort().join('|');edges.set(k,(edges.get(k)||0)+1)};
    hipRoof(ring,0,row,face=>{
      const [a,c,d]=face;
      for(const p of face)assert.ok(p.every(Number.isFinite)&&p[1]>=0&&p[1]<=3.201);
      const area=(c[2]-a[2])*(d[0]-a[0])-(d[2]-a[2])*(c[0]-a[0]);
      assert.ok(area>0);sum+=area;
      add(a,c);add(c,d);add(d,a);
    });
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
      add([x,0,z],[u,0,v]);
    }
    assert.ok(Math.abs(sum-area2(ring))<.002,b[6]);
    assert.ok([...edges.values()].every(n=>n===2),b[6]);
    assert.ok(!row.flat&&!row.equipment);
  }
  assert.equal(n,137);
});

test('custom geometry has positive dimensions and finite vertices on the real terrain',()=>{
  const seen=[];
  for(const b of buildings){
    const shell=surveyedShell(b);
    if(!shell)continue;
    seen.push(b[6]);
    const ok=p=>assert.ok(p.length===3&&p.every(Number.isFinite),b[6]+' '+p);
    const face=pts=>pts.forEach(ok);
    let triangles=0;
    const g={base:foundation(b).base,ground,
      box:(p,size)=>{ok(p);ok(size);assert.ok(size.every(x=>x>0),b[6]+' '+size);triangles+=12},
      beam:(a,c)=>{ok(a);ok(c);triangles+=12},sign:(s,p)=>ok(p),
      quad:pts=>{face(pts);triangles+=2},tri:pts=>{face(pts);triangles++}};
    shell.draw(g,b);
    if(shell.vacant){assert.equal(b[6],'VBL10449');assert.equal(triangles,0);continue;}
    assert.ok(triangles>80&&triangles<18000,b[6]+' '+triangles);
  }
  assert.equal(new Set(seen).size,100);
  assert.equal(seen.length,118);
});

test('site corrections leave the lawn and deck lanes open but keep the projecting shop solid',()=>{
  const route=points=>{
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],[a,b]=points[j];
      for(let i=0;i<=128;i++)assert.ok(canWalk([x+(a-x)*i/128,z+(b-z)*i/128]),j+' '+i);
    }
  };
  route([[-310,771],[-287.7,794.4]]);
  route([[476.151,225.753],[465.156,231.486],[485.409,270.323],[469.342,278.701],[477.572,294.484]]);
  for(const p of [[463.243,247.822],[462.19,239.337]])assert.ok(!canWalk(p));
  const [, [x,z],[u,v]]=withId('way/1130828876')[3][0],L=Math.hypot(u-x,v-z);
  const pt=(s,d)=>[x+(u-x)*s-(v-z)*d/L,z+(v-z)*s+(u-x)*d/L];
  for(const s of [.65,.78,.91]){
    assert.ok(!canWalk(pt(s,2.3)));
    assert.ok(canWalk(pt(s,3.7)));
  }
  assert.ok(canWalk(pt(.54,2.3)));
  assert.ok(surveyedShell(buildings[600]));
  assert.ok(surveyedShell(buildings[601]));
});

test('the small Farm Centre outline has a separate low roof and an open gap to the main wing',()=>{
  const b=buildings[600],base=foundation(b).base;
  const f=env.exports.elevation({base,ground},b[3][0],0);
  const at=(x,d)=>{const [u,,v]=f.at(x,0,d);return [u,v]};
  const top=[];
  surveyedShell(b).draw({base,ground,box:(p,s)=>top.push(p[1]+s[1]/2),
    quad:pts=>top.push(...pts.map(p=>p[1]))},b);
  const centre=at(f.L/2,-1.63);
  assert.ok(Math.abs(Math.max(...top)-ground(...centre)-2.21)<.05);
  assert.ok(!canWalk(centre));
  for(let i=0;i<=40;i++)assert.ok(canWalk(at(i*f.L/40,-4.25)));
});

test('surveyed pads and revised walls keep walkable gaps between real solids',()=>{
  const at=(id,u,d,j=0)=>{
    const f=env.exports.elevation({base:0},buildings[id][3][0],j);
    const [x,,z]=f.at(u,0,d);
    return [x,z];
  };
  for(const id of [18,269,272,887,890]){
    const r=buildings[id][3][0];
    assert.ok(canWalk(r.reduce(([x,z],[a,b])=>[x+a/r.length,z+b/r.length],[0,0])),String(id));
  }
  for(const q of [[17,2.7,-4.4],[17,2.5,-8],[69,9.1,-10.3],[69,3,-10.86],[270,2,-10.25],[271,2.89,-3.76]])
    assert.ok(!canWalk(at(...q)),q.join());
  for(const [id,d] of [[270,-8.1],[270,-3.25],[271,-7.1]])
    for(let j=0;j<70;j++)assert.ok(canWalk(at(id,j/10,d)),id+' aisle '+j);
  for(const u of [2,5.7,9,13,16.5,22]){
    assert.ok(canWalk(at(881,u,-9,2)),u+' approach');
    assert.ok(!canWalk(at(881,u,-3,2)),u+' material');
  }
  for(const u of [.15,4.1,8,11.8,15.7,19.2,27.5])assert.ok(!canWalk(at(881,u,-8,2)));
  for(let j=0;j<=60;j++)assert.ok(canWalk([1329.2+2.6*j/60,2300.2+15.4*j/60]),'aisle '+j);
  for(const p of [[1419,2282],[1363.2,2349],[1293,2289.8],[1380,2296.3]])assert.ok(canWalk(p));
});

test('Lot 40 leaves Carey Hall intact without the overlapping proposal',()=>{
  const planned=withId('VBL10449'),hall=withId('VBL10208');
  assert.ok(surveyedShell(planned).vacant);
  assert.ok(!env.exports.mappedBuildings.includes(planned));
  assert.ok(env.exports.mappedBuildings.includes(hall));
  assert.ok(!canWalk([-39,-476]));
  for(let j=0;j<=100;j++)assert.ok(canWalk([-49+j*.065,-475+j*.143]),'walkway '+j);
  const revision=structuredClone(planned);
  revision[3][0][0][1]+=.2;
  assert.equal(surveyedShell(revision),null);
});


test('the Alpine Garden path crosses the glasshouse between its two raised beds',()=>{
  for(let j=0;j<=120;j++){
    const t=j/120;
    assert.ok(canWalk([155.99-t*14.68,1534.68-t*6.86]));
  }
  for(const side of [-1,1])assert.ok(!canWalk([148.65-.47*side,1531.25+1.0*side]));
});

test('ground-level obstacles do not close the passage to an entrance',()=>{
  const xy=(id,side)=>{
    const f=env.exports.elevation({base:0},withId(id)[3][0],side);
    return (u,d)=>{const [x,,z]=f.at(u,0,d);return [x,z]};
  };
  const door=xy('way/1011390976',2);
  for(let j=1;j<=58;j++)assert.ok(canWalk(door(9.17,j/10)));
  for(const [u,d] of [[5.35,4.24],[13.18,3.2],[4.79,4.86]])assert.ok(!canWalk(door(u,d)));
  const shop=xy('way/1130828876',1);
  for(const [u,d] of [[18.5,8.1],[57.8,13.7],[.16,.71]])assert.ok(!canWalk(shop(u,d)));
  for(let j=1;j<=52;j++)assert.ok(canWalk(shop(20.91,j/10)));
  const hall=xy('way/671020877',9);
  for(const u of [-14,26])assert.ok(!canWalk(hall(u,3)));
  for(let j=1;j<=60;j++)assert.ok(canWalk(hall(10.12,j/10)));
});

test('Recreation Centre breezeway and Pharmacy porch are open, pier and interior remain solid',()=>{
  const ends=[[-210.07,-81.37],[-184.41,-31.59]];
  const [[x,z],[u,v]]=ends,len=Math.hypot(u-x,v-z);
  const path=(t,d)=>[x+(u-x)*t+(v-z)*d/len,z+(v-z)*t-(u-x)*d/len];
  for(let j=0;j<=224;j++)for(const side of [-1.55,0,1.55])assert.ok(canWalk(path(j/224,side)));
  for(const d of [-3.3,3.3])assert.ok(!canWalk(path(.5,d)));
  const [px,pz]=withId('VBL10110')[3][0][2],r=Math.hypot(93,49.4);
  const xy=(x,z)=>[px+(93*x+49.4*z)/r,pz+(93*z-49.4*x)/r];
  for(let n=-20;n<=127;n++)assert.ok(canWalk(xy(n/10,14.3)));
  for(const p of [[15,14.3],[8.2,2.45],[8.2,6.3]])assert.ok(!canWalk(xy(...p)));
});

test('the East Mall porch is recessed and the garden pavilion is open only from the boardwalk',()=>{
  const ring=withId('VBL10082')[3][0],[[x,z],[u,v]]=ring.slice(24,26),len=Math.hypot(u-x,v-z);
  const point=(s,d)=>[x+((u-x)*s-(v-z)*d)/len,z+((v-z)*s+(u-x)*d)/len];
  for(const door of [16.92,25.78]){
    for(let i=-31;i<=19;i++)assert.ok(canWalk(point(door,i/10)),door+' '+i);
    assert.ok(!canWalk(point(door,-4)));
  }
  assert.ok(!canWalk(point(21.32,-2.29)));
  const pt=(s,d)=>[-274.5+.975*s-.224*d,1480.3+.224*s+.975*d];
  for(let i=-24;i<=109;i++)for(const d of [-.7,0,.7])assert.ok(canWalk(pt(i/10,d)));
  for(const p of [[-3.2,0],[0,2.85],[0,-2.85],[7,1.45],[7,-1.45]])assert.ok(!canWalk(pt(...p)));
});
test('the Iona Building walls are closed from the ground to the second floor',()=>{
  const b=withId('VBL10292'),{base}=foundation(b),faces=[];
  const keep=pts=>faces.push(pts);
  surveyedShell(b).draw({base,ground,box(){},beam(){},sign(){},quad:keep,tri:keep},b);
  const ring=b[3][0];
  ring.forEach((a,j)=>{
    const c=ring[(j+1)%ring.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]),x=(c[0]-a[0])/L,z=(c[1]-a[1])/L;
    if(L<1)return;
    // Flatten nearby faces onto this wall. Windows and doorways sit behind it.
    const flat=faces.map(f=>f.map(p=>[(p[0]-a[0])*x+(p[2]-a[1])*z,p[1],Math.abs((p[2]-a[1])*x-(p[0]-a[0])*z)]))
      .filter(f=>f.every(p=>p[2]<1.3));
    for(const part of [.14,.37,.63,.86])for(let h=.11;h<6;h+=.43){
      const u=L*part,y=ground(a[0]+x*u,a[1]+z*u)+h;
      const closed=flat.some(f=>{
        let hit=false;
        for(let i=0,k=f.length-1;i<f.length;k=i++)
          if(f[i][1]>y!==f[k][1]>y&&u<(f[k][0]-f[i][0])*(y-f[i][1])/(f[k][1]-f[i][1])+f[i][0])hit=!hit;
        return hit;
      });
      assert.ok(closed,`edge ${j} at ${u.toFixed(1)} m, ${h.toFixed(1)} m above ground`);
    }
  });
});
test('Gage towers keep their bay sequence when a surveyed corner is missing',()=>{
  for(const id of ['VBL10393','VBL10394','VBL10395']){
    const b=withId(id),ring=b[3][0],kinds=ring.map((_,j)=>wallKind(ring,j));
    const length=j=>Math.hypot(ring[(j+1)%ring.length][0]-ring[j][0],ring[(j+1)%ring.length][1]-ring[j][1]);
    // Four turns of: blank wall, wide bay, narrow bay, wide bay, balconies.
    assert.deepEqual(kinds.filter(k=>k%2===0),Array.from({length:20},(_,i)=>(i*2+kinds.find(k=>k%2===0))%10),id);
    kinds.forEach((k,j)=>{
      if(k===2||k===6||k===8)assert.ok(length(j)>5,`${id} bay ${j}`);
      if(k===4)assert.ok(length(j)>3.9&&length(j)<4.6,`${id} narrow bay ${j}`);
    });
  }
});
test('Woodward Library street sides are closed from the ground to the crown',()=>{
  const b=withId('VBL10262'),{base}=foundation(b),faces=[];
  const keep=pts=>faces.push(pts);
  surveyedShell(b).draw({base,ground,box(){},beam(){},sign(){},quad:keep,tri:keep},b);
  const ring=b[3][0];
  // Follow a level line inward from the mapped overhang. It must meet a wall,
  // window or balcony before reaching the middle of the reading floors.
  for(const j of [4,5,7,9,11,12]){
    const a=ring[j],c=ring[j+1],L=Math.hypot(c[0]-a[0],c[1]-a[1]),x=(c[0]-a[0])/L,z=(c[1]-a[1])/L;
    const flat=faces.map(f=>f.map(p=>[(p[0]-a[0])*x+(p[2]-a[1])*z,p[1],(p[0]-a[0])*-z+(p[2]-a[1])*x]))
      .filter(f=>f.every(p=>p[2]>-3&&p[2]<.5)||f.every(p=>p[2]<3&&p[2]>-.5));
    for(const part of [.11,.33,.52,.71,.9])for(let h=.13;h<17;h+=.57){
      const u=L*part,y=Math.max(ground(a[0]+x*u,a[1]+z*u),base-3.4)+h;
      if(y>base+14.8)continue;
      // The walls start 1.9 m in from the two free corners, under the overhang.
      if(y<base+13.9&&(j===5&&u<1.95||j===11&&L-u<1.95))continue;
      const closed=flat.some(f=>{
        let hit=false;
        for(let i=0,k=f.length-1;i<f.length;k=i++)
          if(f[i][1]>y!==f[k][1]>y&&u<(f[k][0]-f[i][0])*(y-f[i][1])/(f[k][1]-f[i][1])+f[i][0])hit=!hit;
        return hit;
      });
      assert.ok(closed,`edge ${j} at ${u.toFixed(1)} m, ${(y-base).toFixed(1)} m above base`);
    }
  }
});
test('Woodward Library shows a door where players step into its room',()=>{
  const b=withId('VBL10262'),[u,v]=thresholds['Woodward Library'],[x,z]=spot(u,v),y=ground(x,z)+1.3,doors=[];
  const keep=(pts,_,mat)=>{if(mat==='warmglass')doors.push(pts)};
  surveyedShell(b).draw({base:foundation(b).base,ground,box(){},beam(){},sign(){},quad:keep,tri(){}},b);
  const near=doors.filter(p=>{
    const c=[0,1,2].map(i=>p.reduce((a,q)=>a+q[i],0)/p.length);
    return Math.hypot(c[0]-x,c[2]-z)<2&&Math.abs(c[1]-y)<.5;
  });
  assert.equal(near.length,2);
});
