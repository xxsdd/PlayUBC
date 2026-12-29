import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';

const bundle=buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('.',import.meta.url)),contents:`
    export {world,canWalk,ground,footHeight,exchangeBuilding} from './simulation.js';
    export {walks} from './boulevard-buildings.js';
    export {xy,uv} from './boulevard-plan.js';
    export {surveyedShell} from './survey-shells.js';
  `},
  platform:'node',format:'cjs',bundle:true,write:false,loader:{'.bin':'binary','.jpg':'binary','.png':'binary'}
});
const mod={exports:{}};
new Function('module',bundle.outputFiles[0].text)(mod);
const {world,canWalk,ground,footHeight,exchangeBuilding,walks,xy,surveyedShell}=mod.exports;

test('the six shared sites keep the surveyed shell without a second building',()=>{
  for(const id of ['VBL10162','VBL10013','VBL10339','VBL10110','VBL10043','VBL10186']){
    const entries=world.buildings.filter(b=>b[6]===id&&surveyedShell(b));
    assert.ok(entries.length,id);
    for(const b of entries)assert.ok(!exchangeBuilding(b),id);
  }
});

test('the extended picker keeps its existing viewpoint numbers',()=>{
  const source=readFileSync(new URL('game.js',import.meta.url),'utf8');
  const labels=JSON.parse(source.match(/^\s*(\["[^\n]+\])\.forEach\(\(s,i\)=>picker\.add/m)[1]);
  assert.ok(labels.length>=269);
  for(const [i,name] of [[251,'Education Annex'],[253,'Old Auditorium'],[255,'Music Building'],
    [258,'Buchanan A'],[260,'Buchanan D'],[263,'Graduate Student Centre'],[265,'Sing Tao Building'],
    [267,'Frederic Wood Theatre'],[269,'International House']])assert.ok(labels[i-1].startsWith(name),name);
});

test('district geometry and planting use finite coordinates throughout',()=>{
  const drawn=new Set();
  for(const b of world.buildings){
    const id=b[6],render=walks.sites[id]?.[0];
    if(!render&&!surveyedShell(b))continue;
    const g={ground,base:Math.max(...b[3][0].map(p=>ground(...p)))+.18};
    for(const method of ['box','beam','tri','quad','sign'])g[method]=(...args)=>{
      for(const v of args.flat(5))if(typeof v==='number')assert.ok(Number.isFinite(v),id+' '+method);
    };
    if(render){render(g,b);drawn.add(id)}
    else walks.frontage(g,b);
  }
  for(const id of Object.keys(walks.sites))assert.ok(drawn.has(id),id);
});

// Sample the actual terrain and collider grid in the same X-then-Z order as
// player movement. Keep the landing state between segments and on the way down.
function path(name,...points){
  test('walking route · '+name,()=>{
    walks.resetDeck();
    let from=xy(...points[0]);
    assert.ok(canWalk(from));
    for(let j=1;j<points.length;j++){
      const [x,z]=points[j-1],[u,v]=points[j];
      const count=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/.118));
      for(let k=1;k<=count;k++){
        const to=xy(x+(u-x)*k/count,z+(v-z)*k/count),mid=[to[0],from[1]];
        const before=footHeight(...from);
        assert.ok(canWalk(mid)&&canWalk(to),'blocked at '+to);
        assert.ok(walks.canStep(from,mid,footHeight)&&walks.canStep(mid,to,footHeight),'impassable at '+to);
        assert.ok(Math.abs(footHeight(...to)-before)<=.285,'height jump at '+to);
        from=to;
      }
    }
  });
}

for (let [z,s] of [[-165.47,1],[-118.4,-1]]){
 let m=z+s*9.811
 path('portal '+s,[-627,m+.73],[-616.3,m+.73])
 let p=(a,d)=>[-615.33-d,z+s*a]
 path('both flights from street '+s,[-627,m+.73],[-620.67,m+.73],p(.86,5.34),p(.86,3.109),p(5.78,3.109),p(5.78,1.193),p(1.16,1.193))
 path('stairs '+s,p(.68,3.109),p(5.78,3.109),p(5.78,1.193),p(1.16,1.193),p(5.78,1.193),p(5.78,3.109),p(.68,3.109))
}
for(let sign of [-1,1]){path('plaza across '+sign,[-448.8+sign*11,-265.38],[-448.8+sign*1.28,-265.38]);path('plaza along '+sign,[-448.8,-265.38+sign*11],[-448.8,-265.38+sign*1.28])}
path('plaza circle',...Array.from({length:51},(_,j)=>[-448.8+2.32*Math.sin(Math.PI*j/25),-265.38+2.32*Math.cos(Math.PI*j/25)]))
path('Old Admin',[-502.86,-260],[-502.86,-245.5]);path('Maple court',[-635,133.55],[-655,133.55])
for(let u of [5.63,39.2,70.88]){
 let p=(a,d)=>[-643.418-.00239*(u+a)+d,-161.91-u-a]
 path('timber stairs '+u,p(7.91,3.1),p(-.62,3.1),p(-.62,1.32),p(4.9,1.32),p(-.62,1.32),p(-.62,3.1),p(7.91,3.1))
}
path('West Mall Annex ground walkway',[-642.47,-163.94],[-642.7,-239.8])
const aa=[[-611.25,-250.4],[-611.25,-242.18],[-601.96,-242.18],[-601.96,-244.04],[-609.52,-244.04],[-609.52,-242.34],[-585,-242.34]]
path('Memorial stairs & two storeys',...aa,...aa.slice().reverse())
path('Annex west',[-622.12,-235.07],[-612.94,-235.07])
path('Auditorium stairs',[-539.72,-254],[-539.72,-239.65])
path('Auditorium east',[-518.3,-230.18],[-525.5,-230.18])
path('Auditorium ground door',[-554.18,-255.12],[-554.18,-239.94])
path('Tuning fork left',[-567,-259.55],[-538,-259.55])
path('Tuning fork right',[-567,-255.2],[-538,-255.2])
path('Buchanan A central',[-435,-320],[-401.57,-320])
path('Buchanan A left',[-434,-325.31],[-401.54,-325.31])
path('Buchanan A ramp',[-431,-328.67],[-406.2,-328.67],[-406.2,-326.52],[-401.53,-326.52])
path('Buchanan A side exit',[-418.45,-359.18],[-410.84,-359.18])
path('Buchanan D secondary',[-309.03,-421],[-309.03,-409.62])
path('Buchanan D passage',[-353.6,-384.37],[-340.63,-384.37],[-340.63,-387.46])
path('Koerner side',[-606.08,-411.01],[-606.08,-419.36])
path('Koerner lobby',[-581.31,-408.52],[-581.31,-419.32])
path('GSC main stair',[-570.83,-409.76],[-570.83,-436.43],[-572.25,-436.43],[-572.25,-445.5])
path('Sing Tao',[-612.63,-401.4],[-612.63,-383.33])
path('Frederic Wood',[-513.31,-396.92],[-513.31,-385.01],[-514.76,-385.01],[-514.76,-372.58],[-515.43,-372.58])
path('Frederic lobby',[-501.14,-364.72],[-515.47,-364.72])
path('Frederic north',[-538,-395.26],[-538,-386.42])
path('International House',[-655.11,-415.4],[-671.4,-415.4])

for(const z of [-143.7,-136.45])for(const x of [-316.5,-310.2,-302.5])
 path('IKB terrace to reading hall '+z+' / '+x,[-327.3,-132.45],[-324.45,-132.45],
  [-324.45,z],[-315.87,z],[-315.87,-125.67],[x,-125.67],[x,-115.12])

test('IKB study groups, shelving and folded door leaves block walking, with both side aisles clear',()=>{
 for(const p of [[-318.12,-140.08],[-306.42,-122.04],[-314.43,-143.7],[-310.2,-127.56],[-321.85,-142.65],[-309.16,-117.1]])
  assert.ok(!canWalk(xy(...p)),p.join(','));
 for(const p of [[-320.1,-140.08],[-315.87,-140.08],[-306.42,-119.58],[-306.42,-125.67]])
  assert.ok(canWalk(xy(...p)),p.join(','));
});

test('IKB lower hall has clear panes on both fronts and open doorways without opaque window layers',()=>{
 const panes=[];
 const record=([x,y,z],finish)=>{
  const [u,v]=mod.exports.uv([x,z]);
  if(u< -322.5||u> -295.41||v< -152.31||v> -116.5||y<89.3||y>92.51)return;
  assert.ok(!['glass','warmglass','darkglass'].includes(finish),'virtual room at '+[u,v]);
  if(finish==='poolglass')panes.push([u,v]);
 };
 walks.irving({ground,beam(){},sign(){},tri(){},box(p,s,c,k){record(p,k)},
  quad(points,c,k){record(points[0],k)}});
 assert.equal(panes.filter(([u])=>Math.abs(u+321.361)<.001).length,8); // 3 bays, 2 transoms, 3 slits
 assert.equal(panes.filter(([,v])=>Math.abs(v+117.589)<.001).length,7); // 4 bays, 3 transoms
 assert.equal(panes.length,25); // plus 10 folded door leaves
});
