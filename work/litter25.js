import * as T from 'three';
import {ground,world} from './simulation.js';
import site from './library-site.json';
import runs from './quad-edging.json';
import {plantingMask} from './campus-grounds.js';
import {northFlags,MULCH,PAVED,LEAF_GRASS} from './north-mask.js';
import {groveUniforms} from './parkade-grove.js';
import {libraryOaks} from './library-oaks.js';
import {lightingBudget} from './lighting-budget.js';
import {surveyMaps} from './surface23.js';

const [ox,oz]=site.origin,[c,s]=site.axis;
const up=new T.Vector3(0,1,0);

// One lobed blade with a raised rib, a forked broken twig and a paired
// winged seed. Coordinates in metres. Keep the petioles just above grade.
function model(kind){
  const pos=[],col=[],ix=[];
  function point(x,y,z,tone){
    pos.push(x,y,z);col.push(tone,tone,tone*.96);return pos.length/3-1;
  }
  function stick(x,z,X,Z,r){
    const k=pos.length/3,a=Math.atan2(Z-z,X-x);
    for(let i=0;i<2;i++)for(let j=0;j<4;j++){
      const t=(j+.5)*Math.PI/2,h=r*Math.cos(t)*(1-i*.34);
      point((i?X:x)-h*Math.sin(a),r*(1+Math.sin(t)),(i?Z:z)+h*Math.cos(a),.65+.49*Math.sin(t));
      if(!i){const p=k+j,q=k+(j+1)%4;ix.push(p,q,p+4,p+4,q,q+4);}
    }
  }
  if(kind===0){
    // The middle vein stays near the surface while the lobes curl up.
    const rows=[[-.069,.003,.002],[-.048,.032,.009],[-.033,.023,.006],[-.017,.044,.012],
      [.001,.024,.006],[.019,.045,.016],[.032,.022,.009],[.054,.029,.015],[.078,.003,.010]];
    for(const [z,w,h] of rows){
      const k=point(-w,.001+h*.53,z-.005,.76);
      point(.002,.003+h*.27,z,1.24);
      point(w*.89,h,z+.002,.96);
      if(k)ix.push(k-3,k,k+1,k-3,k+1,k-2,k-2,k+1,k+2,k-2,k+2,k-1);
    }
    stick(-.004,-.103,0,-.065,.0021);
  }else if(kind===1){
    stick(.012,-.102,0,.014,.007);stick(0,.011,-.033,.114,.0058);
    stick(.005,-.016,.062,.048,.0038);
  }else{
    for(const hand of [-1,1]){
      const p=point(0,.003,-.036,.62);
      point(hand*.047,.003,.013,.79);point(hand*.023,.012,.017,1.19);
      point(hand*.044,.007,.042,.95);point(hand*.03,.004,.036,.77);
      ix.push(p,p+1,p+2,p+2,p+1,p+3,p+2,p+3,p+4);
      stick(0,-.036,hand*.012,-.016,.006);
    }
  }
  const g=new T.BufferGeometry();g.setIndex(ix);
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.computeVertexNormals();return g;
}

// Retain real breaks in the granite runs. Build deterministic drifts once,
// then stream the surrounding cells through three shared instance buffers.
function scatter(mask,winter,soilDepth){
  let seed=281391;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const cells=new Map(),occupied=new Set(),segments=[],edges=new Map();
  for(const run of runs.cm)for(let i=1;i<run.length;i++){
    const [x,z]=run[i-1].map(k=>k*.01),[X,Z]=run[i].map(k=>k*.01);
    const len=Math.hypot(X-x,Z-z);
    if(len<=.01)continue;
    const segment=[x,z,(X-x)/len,(Z-z)/len,len];
    segments.push(segment);
    for(let i=Math.floor((Math.min(x,X)-.4)/4);i<=Math.floor((Math.max(x,X)+.4)/4);i++){
      for(let j=Math.floor((Math.min(z,Z)-.4)/4);j<=Math.floor((Math.max(z,Z)+.4)/4);j++){
        const key=i*1000+j;
        if(!edges.has(key))edges.set(key,[]);
        edges.get(key).push(segment);
      }
    }
  }
  const obj=new T.Object3D(),normal=new T.Vector3(),shade=new T.Color();
  function place(u,v,edge){
    if(u< -39||u>37||v> -17||v< -308)return;
    const flags=northFlags(mask,Math.floor((u+86)*5),Math.floor((v+525)*5));
    const bed=!!(flags&MULCH),paved=!!(flags&PAVED);
    if(!bed&&!paved&&!(flags&LEAF_GRASS))return;
    const key=Math.floor(u*7)*10000+Math.floor(v*7);
    if(occupied.has(key))return;
    const pick=random(),kind=pick<.83?0:pick<.89?1:2;
    const scale=.81+.47*random(),reach=(kind===0?.106:kind===1?.145:.064)*scale;
    // Header tops rise 20 mm, slot grates up to 15 mm. Leave enough
    // clearance for the complete curled leaf, not just its insertion point.
    for(const [x,z,dx,dz,len] of edges.get(Math.floor(u/4)*1000+Math.floor(v/4))??[]){
      const a=u-x,b=v-z,t=a*dx+b*dz;
      if(t<-.4||t>len+.4)continue;
      const m=Math.max(0,Math.min(t,len));
      if((a-m*dx)**2+(b-m*dz)**2<(.119+reach)**2)return;
    }
    for(const [x,z] of runs.slots)if((x-u)**2+(z-v)**2<.45**2)return;
    const x=ox+c*u+s*v,z=oz-s*u+c*v,h=ground(x,z);
    const l=ground(x-reach,z),r=ground(x+reach,z),a=ground(x,z-reach),b=ground(x,z+reach);
    if(Math.max(Math.abs(l+r-2*h),Math.abs(a+b-2*h))>.005)return;
    normal.set(l-r,2*reach,a-b).normalize();if(normal.y<.98)return;
    // North walks sit directly on the DEM. Only the optional raised chip
    // layer in the library tree wells is higher by nine millimetres.
    obj.position.set(x,h+.0035+(bed?soilDepth:0),z);
    obj.quaternion.setFromUnitVectors(up,normal);
    obj.rotateY(edge===null?random()*6.28:edge+(random()-.5)*2.75);
    obj.scale.set(scale*(.65+.42*random()),scale,scale);obj.updateMatrix();
    const gold=random();
    if(kind===1)shade.setRGB(.151,.083,.043);
    else if(kind===2)shade.setRGB(.27,.164,.073);
    else if(!winter&&gold<.44)shade.setRGB(.114,.143,.037);
    else if(gold<.82)shade.setRGB(.203,.097,.036);
    else shade.setRGB(.355,.190,.064);
    shade.multiplyScalar(.74+.54*random());
    const slot=Math.floor(x/12)*10000+Math.floor(z/12);
    if(!cells.has(slot))cells.set(slot,[]);
    cells.get(slot).push([kind,obj.matrix.clone(),shade.clone(),x,z]);occupied.add(key);
  }
  for(const [x,z,dx,dz,len] of segments){
    for(let t=random()*2;t<len;t+=1.2+random()*2.9){
      const count=1+Math.floor(random()**1.55*(winter?15:10));
      const sign=random()<.5?1:-1;
      for(let i=0;i<count;i++){
        const at=t+(random()-.5)*(i?1.6:.35);
        const dist=(random()<.82?sign:-sign)*(.23+random()**2*.70);
        place(x+dx*at-dz*dist,z+dz*at+dx*dist,Math.atan2(dx,dz)+Math.atan2(s,c));
      }
    }
  }
  for(const [id,tree] of libraryOaks){
    const [x,z]=world.trees[id],U=(x-ox)*c-(z-oz)*s,V=(x-ox)*s+(z-oz)*c;
    for(let i=0;i<(winter?36:22);i++){
      const a=random()*6.28,r=.74+tree.dbh+random()**1.3*tree.major*.48;
      place(U+r*Math.sin(a),V+r*Math.cos(a),null);
    }
  }
  // Sparse singles blown off the avenue; leave the through route clear.
  for(let i=0;i<(winter?485:314);i++)place(random()*22-11,-18-random()*287,null);
  // A few leaf-width drifts cross the plaza from the two tree rows.
  // The axis stays cleaner than the lee of each planting bed.
  for(let side of [-1,1])for(let v=-305;v< -211;v+=1.7+random()*3.8){
    const u=side*(2.4+random()*7.6),n=2+Math.floor(random()*(winter?9:5));
    for(let i=0;i<n;i++)place(u+(random()-.5)*1.6,v+(random()-.5)*2.5,.42);
  }
  return cells;
}
export function vergeLitter(scene){
  const chips=surveyMaps('mulch'),fallen=surveyMaps('litter');
  let soilDepth=0;
  if(chips&&fallen)Promise.all([chips.ready,fallen.ready]).then(ok=>{if(ok.every(Boolean))soilDepth=.009;});
  const reach={value:27};
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-.32});
  material.onBeforeCompile=sh=>{
    sh.uniforms.litterRadius=reach;
    sh.vertexShader='uniform float litterRadius;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float r=distance(cameraPosition.xz,instanceMatrix[3].xz);
      transformed*=1.-smoothstep(litterRadius*.74,litterRadius,r);`);
  };
  const parts=['Oak leaves','Fallen twigs','Paired seeds'].map((name,i)=>{
    const m=new T.InstancedMesh(model(i),material,i?360:1500);
    // Allocate the tint attribute before the first shader warm-up. The
    // mask arrives later and overwrites every live instance's colour.
    m.setColorAt(0,new T.Color());
    m.name=name;m.frustumCulled=false;m.receiveShadow=true;m.userData.noAutoCast=true;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;m.visible=false;scene.add(m);return m;
  });
  let cells,priorSeason,priorSoil,priorX,priorZ,priorReach;
  return (eye,map)=>{
    const mask=plantingMask(),winter=groveUniforms.groveSeason.value===0;
    if(map||!mask){for(const m of parts)m.visible=false;return;}
    if(!cells||winter!==priorSeason||soilDepth!==priorSoil){
      cells=scatter(mask,winter,soilDepth);priorSeason=winter;priorSoil=soilDepth;priorX=null;
    }
    reach.value=lightingBudget.economy?15:28;
    const x=4*Math.round(eye.x/4),z=4*Math.round(eye.z/4);
    if(priorX!==x||priorZ!==z||priorReach!==reach.value){
      priorX=x;priorZ=z;priorReach=reach.value;
      for(const m of parts)m.count=0;
      const r=reach.value+4;
      for(let i=Math.floor((x-r)/12);i<=Math.floor((x+r)/12);i++)for(let j=Math.floor((z-r)/12);j<=Math.floor((z+r)/12);j++){
        for(const [kind,mat,color,X,Z] of cells.get(i*10000+j)??[]){
          const m=parts[kind];
          if((X-x)**2+(Z-z)**2>r*r||m.count===m.instanceMatrix.count)continue;
          m.setMatrixAt(m.count,mat);m.setColorAt(m.count++,color);
        }
      }
      for(const m of parts)if(m.count){
        m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
      }
    }
    for(const m of parts)m.visible=m.count>0;
  };
}

