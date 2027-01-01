import {plantingSite} from './street-planting.js'
import {cycle} from './phenology28.js'
import {petalDrift} from './petals28.js'
import inventory from './inventory27.json';
import {setBotany,applySurvey} from './botany.js';
import {weather} from './campus-weather.js';
import {planters} from './court-layout.js';
import {xy,reservedStreet} from './boulevard-plan.js';
import {trees19} from './trees19.js'
import {forestTrees} from './rose-woodland.js';
import {gardenSite,at,verge} from './rose-levels.js';
import {lightingBudget} from './lighting-budget.js';
import {survey,attach,named,stand,excluded,localFall} from './plants29.js'
import {cycleKey} from './phenology28.js'
import {medianTrees} from './thunderbird-verges.js'
import {eastDimensions} from './east-canopy.js'
import * as T from 'three';
import {guestHousePlantHeight} from './street-views.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {world,ground} from './simulation.js';
import {rng} from './landscape.js';
import boughURI from './fir-bough.png';
import silhouetteURI from './fir-silhouette.png';
import barkURI from './bark-albedo.jpg';
import {surveyMaps} from './surface23.js';
import {vergeLitter} from './litter25.js';
import mainMallSite from './mainmall-site.json';
import profiles from './tree-profiles.json';
import junction from './junction.json';
import {localTree} from './parkade-grove.js';
import spraysURI from './campus-leafy-twig.png';
import {nitobeTrees} from './rings-nitobe.js';
import coastGrove from './rings-grove.json';
import woodland from './campus-woodland.json';
import crownBases from './campus-crown-bases.json';
import {broadleafCrown,crownMaterial,foliageClock} from './campus-canopy.js';
import {libraryOaks,libraryOakCrown} from './library-oaks.js';
import {westGrove} from './west-trees.js';
import {residenceTreeY} from './exchange-residence.js';
import surveys from './campus-tree-survey.json';

const up=new T.Vector3(0,1,0);
// Only the live prefix of a batch is populated. A hidden batch may have
// skipped its last upload, so replace (rather than append) the dirty range.
function publishTrees(attribute,count){
  if(!attribute)return;
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0,count*attribute.itemSize);
  attribute.needsUpdate=true;
}
// 1 deciduous, 2 fir, 3 evergreen broadleaf, 4 spreading broadleaf,
// 5 library oak, 6 hanging conifer, 7 open pine, 8 small spreading, 9 upright.
const typicalCrownBase=[0,.40,.23,.40,.32,.32,.19,.39,.34,.44];
const detailedKinds=[1,2,3,4,5,6,7,8,9];
const farKinds=detailedKinds.filter(kind=>kind!==5);
const conifer=kind=>kind===2||kind===6||kind===7;
const fullCrown=typeof location!=='undefined'&&new URLSearchParams(location.search).get('quality')==='ultra';
const formKind=[0,6,7,8,9,4];
function twigImage(){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=300;
  const d=canvas.getContext('2d'),rand=rng(310);
  function fork(x,y,a,len,w,depth){
    const endX=x+Math.sin(a)*len,endY=y-Math.cos(a)*len;
    d.lineCap='round';d.strokeStyle=depth<2?'#837463':'#705c4b';d.lineWidth=w;
    d.beginPath();d.moveTo(x,y);d.quadraticCurveTo(x+(endX-x)*.38+rand()*4,y+(endY-y)*.48,endX,endY);d.stroke();
    if(!depth)return;
    // Let one leader continue through each fork. Offset the shorter spur
    // and taper it earlier, avoiding a symmetric fan of detached dots.
    const side=rand()<.5?1:-1;
    fork(endX,endY,a+side*(.08+rand()*.28),len*.78,w*.77,depth-1);
    fork(endX,endY,a-side*(.38+rand()*.54),len*(.52+rand()*.18),w*.63,depth-1);
  }
  fork(128,300,-.06,76,5.8,6);const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
}
// Solve diffuse sky visibility once per template, rather than mistaking
// the underside of every outer branch for an open part of the crown. We
// integrate leaf area from the top down, spreading the light into the four
// neighbouring columns as an approximation of an extended sky source.
function crownSky(geometry,sprays,areaFactor){
  const side=19,layer=side*side,grid=new Float32Array(layer*side);
  const sky=new Float32Array(grid.length).fill(1);
  const cell=n=>Math.max(1.01,Math.min(side-2.01,n*15+9));
  function visit(x,y,z,weight,data=sky){
    const px=cell(x),py=cell(y-.5),pz=cell(z);
    const i=Math.floor(px),j=Math.floor(py),k=Math.floor(pz);
    const u=px-i,v=py-j,w=pz-k;
    let result=0;
    for(let h=0;h<2;h++)for(let b=0;b<2;b++)for(let a=0;a<2;a++){
      const idx=(j+h)*layer+(k+b)*side+(i+a);
      const m=(h?v:1-v)*(b?w:1-w)*(a?u:1-u);
      if(weight)grid[idx]+=weight*m;else result+=data[idx]*m;
    }
    return result;
  }
  for(const [a,b,width,bow,area] of sprays){
    const density=width*a.distanceTo(b)*area*15*15*.50*areaFactor;
    for(const t of [.34,.74]){
      visit(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t+bow*.8,a.z+(b.z-a.z)*t,density);
    }
  }
  for(let y=side-2;y>=1;y--)for(let z=1;z<side-1;z++)for(let x=1;x<side-1;x++){
    const k=y*layer+z*side+x,h=k+layer;
    const open=sky[h]*.48+.13*(sky[h+1]+sky[h-1]+sky[h+side]+sky[h-side]);
    sky[k]=open*Math.exp(-.34*(grid[k]+grid[h]));
  }
  // Trace the four side horizons and the underside through each prototype.
  // Combining the six opposing transmittances gives a local bent normal:
  // a sunlit side branch can remain open below a very dense upper canopy.
  // This is only evaluated once for the instanced geometry, never per frame.
  function horizon(stride,u,v){
    const field=new Float32Array(grid.length).fill(1);
    for(let n=1;n<side-1;n++){
      const d=stride>0?side-1-n:n;
      for(let j=1;j<side-1;j++)for(let i=1;i<side-1;i++){
        const k=d*Math.abs(stride)+i*u+j*v,h=k+stride;
        const open=field[h]*.68+.08*(field[h+u]+field[h-u]+field[h+v]+field[h-v]);
        field[k]=open*Math.exp(-.29*(grid[k]+grid[h]));
      }
    }
    return field;
  }
  const east=horizon(1,side,layer),west=horizon(-1,side,layer);
  const south=horizon(side,1,layer),north=horizon(-side,1,layer),below=horizon(-layer,side,1);
  const pos=geometry.attributes.position,exposure=new Uint8Array(pos.count);
  const bent=new Int8Array(pos.count*4);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const px=visit(x,y,z,0,east),nx=visit(x,y,z,0,west);
    const pz=visit(x,y,z,0,south),nz=visit(x,y,z,0,north);
    const py=visit(x,y,z,0),ny=visit(x,y,z,0,below);
    exposure[i]=Math.round(255*Math.sqrt(py));
    bent[i*4]=Math.round((px-nx)*127);
    bent[i*4+1]=Math.round((py-ny)*127);
    bent[i*4+2]=Math.round((pz-nz)*127);
    bent[i*4+3]=Math.round((px+nx+pz+nz+2*py)*(127/6));
  }
  geometry.setAttribute('crownOpen',new T.BufferAttribute(bent,4,true));
  geometry.setAttribute('crownAccess',new T.BufferAttribute(exposure,1,true));
}
export function treeShape(fir,fine,seed,leafy,broad=false,avenueOak=false,kind=0){
  const rand=rng(seed),detail=rng(38851+seed),wood=[],v=[],uv=[],cc=[],indices=[];
  const leafArea=[],sprayCodes=[],sprayRandom=rng(7143+seed*101+kind);
  // A shaft continuing the previous stem shares its actual end section.
  // Two uncapped tubes meeting at different angles leave a bright wedge,
  // especially where the surveyed oak buttress turns into the curved bole.
  // Match by node identity and radius so a side shoot keeps its own collar.
  const ends=new WeakMap();
  function parentOf(node,radius){
    const end=ends.get(node);
    return end&&end.radius===radius?end:null;
  }
  function attach(g,parent,b,radius,sides,first,last){
    const at=g.attributes;
    if(parent){
      const prev=parent.at;
      const normal=new T.Vector3(),other=new T.Vector3();
      for(let i=0;i<=sides;i++){
        const from=parent.last+i,to=first+i;
        for(const name of ['position','stemRadial']){
          const a=prev[name];
          at[name].setXYZ(to,a.getX(from),a.getY(from),a.getZ(from));
        }
        normal.fromBufferAttribute(prev.normal,from).add(other.fromBufferAttribute(at.normal,to)).normalize();
        at.normal.setXYZ(to,normal.x,normal.y,normal.z);
        prev.normal.setXYZ(from,normal.x,normal.y,normal.z);
      }
      // Keep the same scan period and vertical distance through the bend.
      const path=prev.barkPath,k=parent.last;
      for(let i=0;i<at.barkPath.count;i++){
        const p=at.barkPath;
        p.setXYZW(i,p.getX(i)+path.getX(k),p.getY(i)+path.getY(k),p.getZ(i)+path.getZ(k),path.getW(k));
        at.uv.setY(i,at.uv.getY(i)+prev.uv.getY(k));
      }
    }
    ends.set(b,{at,last,sides,radius});
    wood.push(g);
  }
  function limb(a,b,r1,r2){
    const vec=b.clone().sub(a);
    const foot=fine&&a.y<=0&&a.x===0&&a.z===0;
    const ring=avenueOak?36:20;
    const parent=parentOf(a,r1);
    const sides=parent?.sides??(foot?ring:fine?6:4);
    const g=new T.CylinderGeometry(r2,r1,vec.length(),sides,foot?8:1,true);
    if(foot){
      // Distributed collar folds on the basal stem only. Keep the measured
      // diameter through breast height and the joint with the next bough.
      const {position,uv}=g.attributes;
      const axisLength=vec.length();
      for(let i=0;i<position.count;i++){
        const angle=uv.getX(i)*Math.PI*2;
        const t=uv.getY(i)**(avenueOak?1.36:2.6);
        const u=angle+seed*.19+.23*t;
        const toe=Math.max(0,1-(a.y+t*axisLength)/(avenueOak?.032:.026));
        // Buttress folds belong to the trunk and are scaled by the measured
        // diameter. The crest of each fold merges into the ground at its
        // own radius, with no separate struts standing outside the stem.
        const flute=.5+.29*Math.cos(5*u)+.14*Math.sin(3*u)+.07*Math.cos(7*u);
        const ridge=Math.pow(Math.max(0,Math.cos(5*u+.96*Math.cos(3*u))),4);
        const flare=avenueOak?.12*flute+.49*ridge*(.82+.36*Math.sin(2*u)):.88*flute;
        const radius=(r1*(1-t)+r2*t)*(1+toe*toe*flare);
        position.setXYZ(i,Math.sin(angle)*radius,axisLength*(t-.5),Math.cos(angle)*radius);
        uv.setY(i,t);
      }
      g.computeVertexNormals();
      // Average the duplicated UV seam at the rear of each bark strip.
      const n=g.attributes.normal,shared=new T.Vector3(),pair=new T.Vector3();
      for(let i=0;i<position.count;i+=ring+1){
        shared.fromBufferAttribute(n,i).add(pair.fromBufferAttribute(n,i+ring)).normalize();
        n.setXYZ(i,shared.x,shared.y,shared.z);n.setXYZ(i+ring,shared.x,shared.y,shared.z);
      }
    }
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,vec.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
    {
      const radii=[],path=[],point=new T.Vector3(),centroid=new T.Vector3();
      for(let i=0;i<g.attributes.position.count;i++){
        point.fromBufferAttribute(g.attributes.position,i).sub(a);
        centroid.copy(vec).multiplyScalar(point.dot(vec));
        path.push(centroid.x,centroid.y,centroid.z,(r1+r2)*Math.PI);
        radii.push(...point.sub(centroid).toArray());
      }
      g.setAttribute('stemRadial',new T.Float32BufferAttribute(radii,3));
      g.setAttribute('barkPath',new T.Float32BufferAttribute(path,4));
    }
    attach(g,parent,b,r2,sides,g.attributes.position.count-sides-1,0);
  }
  const shoots=[],shootSeed=rng(421+seed*3+kind*139);
  function bough(a,elbow,b,r1,r2){
    const parent=parentOf(a,r1);
    const positions=[],normals=[],coords=[],indices=[],radii=[],path=[],sides=parent?.sides??(fine?(avenueOak&&r1>.009?11:6):4),steps=4;
    const start=elbow.clone().sub(a),end=b.clone().sub(elbow);
    const last=a.clone(),arc=new T.Vector3(),delta=new T.Vector3();
    const lateral=start.clone().cross(end).normalize();
    // Rotate the original bend frame once, about the tangent. This avoids a
    // folded ring where two continuation segments have different bend planes.
    let seam=0;
    if(parent){
      const first=new T.Vector3().fromBufferAttribute(parent.at.stemRadial,parent.last);
      seam=Math.atan2(first.dot(start.clone().normalize().cross(lateral)),first.dot(lateral));
    }
    for(let j=0;j<=steps;j++){
      const t=j/steps,u=1-t;
      // Oak limbs thicken on the outside of the fork, then taper. Keep
      // the basal cylinder unaltered for the measured breast diameter.
      const buttress=!parent&&a.y>.14&&r1>.005?1+.29*u**5:1;
      const radius=(r1*(1-t)+r2*t)*buttress;
      const centre=a.clone().multiplyScalar(u*u).addScaledVector(elbow,2*u*t).addScaledVector(b,t*t);
      delta.copy(centre).sub(last);
      arc.x+=Math.abs(delta.x);arc.y+=Math.abs(delta.y);arc.z+=Math.abs(delta.z);last.copy(centre);
      // Keep occasional interior sprigs on the mature scaffold. Save them
      // until the survey outline has been established by the terminal sprays.
      if(fine&&leafy&&!fir&&j===2&&r1>=.005&&centre.y>.30&&centre.y<.70&&shootSeed()<.74)shoots.push(centre);
      const tangent=start.clone().lerp(end,t).normalize(),other=tangent.clone().cross(lateral);
      for(let i=0;i<=sides;i++){
        const a=i/sides*2*Math.PI+seam,normal=lateral.clone().multiplyScalar(Math.cos(a)).addScaledVector(other,Math.sin(a));
        const r=avenueOak&&fine?radius*(1+.034*Math.cos(5*a+1.4*t+seed)):radius;
        positions.push(...centre.clone().addScaledVector(normal,r).toArray());normals.push(...normal.toArray());coords.push(i/sides,t);
        radii.push(normal.x*r,normal.y*r,normal.z*r);
        path.push(arc.x,arc.y,arc.z,(r1+r2)*Math.PI);
        if(j<steps&&i<sides){
          const k=j*(sides+1)+i;
          indices.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1);
        }
      }
    }
    const g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
    g.setAttribute('stemRadial',new T.Float32BufferAttribute(radii,3));
    g.setAttribute('barkPath',new T.Float32BufferAttribute(path,4));
    attach(g,parent,b,r2,sides,0,steps*(sides+1));
  }
  const sprayBounds=new T.Box3();
  const fringeSeed=rng(25071+seed*19+kind*720),fringe=[];
  const secondary=rng(seed*173+kind*31+494);
  // Each broadleaf fan has a central spray, two forked side shoots and,
  // near the player, a fine open fringe. Unlike a single folded surface,
  // the interior of this volume stays leafy when seen edge-on.
  const branchSeed=rng(1934+seed*71+kind*909);
  function frond(a,b,width,bow,tone,atlasSlot){
    if(atlasSlot!==1||!leafy||(!fine&&!avenueOak)){
      panel(a,b,width,bow,tone,atlasSlot);return;
    }
    const dir=b.clone().sub(a).normalize();
    const side=dir.clone().cross(up).normalize();
    const lift=side.clone().cross(dir).normalize();
    const bend=(branchSeed()-.5)*width;
    const neck=a.clone().lerp(b,.31);neck.y+=bow*.57;
    panel(a,b,width*.69,bow,tone,1);
    for(const hand of [-1,1]){
      const tip=a.clone().lerp(b,.62+branchSeed()*.32)
        .addScaledVector(side,hand*(.66+.32*branchSeed())*width)
        .addScaledVector(lift,bend+hand*(.41+.33*branchSeed())*width);
      const gain=.82+.20*branchSeed()+(tip.y>b.y?.15:0);
      panel(neck,tip,width*(.40+.13*branchSeed()),bow*.64,tone*gain,1);
      if(fine&&fringeSeed()<(fullCrown?.66:.39)){
        // Smaller, open sprays branch out at the edges of the dense panels.
        // Let a few turn downwards, exposing the shaded leaf undersides.
        const foot=neck.clone().lerp(tip,.58+.22*fringeSeed());
        const end=tip.clone().addScaledVector(side,width*hand*(.1+.33*fringeSeed()))
          .addScaledVector(dir,width*(.24+.46*fringeSeed()));
        end.y+=width*(fringeSeed()-.66);
        fringe.push([foot,end,width*(.29+.19*fringeSeed()),width*.11,tone*(1.07+.22*fringeSeed()),0]);
      }
      // Pendant shoots split the straight edge of the lower leaf fans. Keep
      // them in the same indexed batch, on the same branch in each LOD.
      if(hand<0&&tip.y<.76&&secondary()<.56){
        const foot=neck.clone().lerp(tip,.49+secondary()*.29);
        const end=tip.clone().addScaledVector(side,-width*.33).addScaledVector(dir,width*.15);
        end.y-=width*(.38+.68*secondary());
        fringe.push([foot,end,width*(.29+.21*secondary()),width*.19,tone*.92,0]);
      }
      if(fine&&avenueOak&&fullCrown&&hand===1){
        const sprig=tip.clone().addScaledVector(dir,width*.41).addScaledVector(side,width*.21);
        sprig.y-=width*(.42+.38*branchSeed());
        panel(neck.clone().lerp(tip,.72),sprig,width*.33,.008,tone*1.15,0);
      }
    }
  }
  function panel(a,b,width,bow,tone,atlasSlot){
    // Low six bits belong to the entire spray, including its folded tips.
    // Keep this RNG separate from the survey dimensions and limb placement.
    const rank=Math.floor(sprayRandom()*64);
    const code=rank+64*(atlasSlot??3);
    if(fir||leafy)leafArea.push([a,b,width,bow,fir?.58:atlasSlot===1?1.13:.30]);
    const dir=b.clone().sub(a),right=new T.Vector3(-dir.z,.006,dir.x).normalize().multiplyScalar(width);
    if(fir){
      // A pendulous whorl is still visible from the pavement. In particular
      // the wide low conifers by Piper once formed horizontal hairlines.
      const roll=Math.sin(b.z*78+a.y*389+b.x*33);
      right.applyAxisAngle(dir.clone().normalize(),.79*roll+(roll<0?-.28:.28));
    }else if(atlasSlot!==undefined){
      const tilt=Math.sin(a.x*143+b.z*87+a.y*199);
      right.applyAxisAngle(dir.clone().normalize(),tilt*.91);
    }
    const rows=[0,.53,1].map((s,i)=>{
      const center=a.clone().lerp(b,s);center.y+=i===1?bow:0;
      return [-1,1].map(side=>center.clone().addScaledVector(right,side*(i===2?.53:i===0?.65:1)));
    });
    // Convex, twisted panels on the dense inner sprays. Preserve silhouette
    // extrema for surveyed scaling and keep smaller outer leaflets independent.
    const start=v.length/3;
    const gold=detail()-.5;
    const ribs=fine&&(atlasSlot===1||fir)?3:2;
    const lift=ribs===3?dir.clone().cross(right).normalize().multiplyScalar(width*(.28+.22*gold)):null;
    const twist=fir?.42:atlasSlot===1?.37:.115;
    const curl=.24*Math.sin(92*b.x+114*a.z-177*b.y);
    for(let row=0;row<3;row++)for(let col=0;col<ribs;col++){
      const side=col/(ribs-1);
      const vertex=rows[row][0].clone().lerp(rows[row][1],side);
      vertex.y+=twist*(side-.5)*(row-1)*width;
      // Stagger the edge lobes and dip the end of each leaf fan.
      if(!fir&&leafy){
        vertex.addScaledVector(dir,curl*(side-.5)*row*.51);
        vertex.y-=width*(.09-curl*.29)*row*(side-.5)**2*4;
      }
      if(side===.5)vertex.addScaledVector(lift,row===1?1:row===2?.45:.12);
      sprayBounds.expandByPoint(vertex);
      const sunward=.84+.17*row/2;
      v.push(...vertex.toArray());uv.push(atlasSlot===undefined?side:(atlasSlot+side)*.5,row/2);
      sprayCodes.push(code);
      const group=tone*(side===.5?1.15:1.+(side-.5)*.21*gold);
      cc.push(group*sunward*(1+gold*.32),group*(.91+.1*row/2+gold*.10),group*(1.04-.12*row/2-gold*.15));
      if(row<2&&col<ribs-1){
        const k=start+row*ribs+col;
        indices.push(k,k+1,k+ribs,k+ribs,k+1,k+ribs+1);
      }
    }
    if(!fine||atlasSlot!==0||!leafy)return;
    // Three folded leaflets growing out of the twig's final stem. Their
    // continuous leaf colour samples use a small opaque region of the atlas.
    // The diameter scaling below uses the original spray bounds.
    const axis=dir.clone().normalize(),side=right.clone().normalize();
    const bend=axis.clone().cross(side).normalize();
    for(let n=0;n<3;n++){
      const k=v.length/3,hand=n===1?-1:1,at=.75+.105*n;
      const root=a.clone().lerp(b,at);root.y+=2*(1-at)*bow;
      const span=.007+.005*detail();
      const lengthDir=axis.clone().multiplyScalar(n===2?1:.49).addScaledVector(side,hand*(n===2?.19:.85)).addScaledVector(bend,detail()-.5).normalize();
      const lateral=lengthDir.clone().cross(bend).normalize();
      const hue=tone*(1.04+.39*detail());
      // A raised midrib catches the sun independently of the two outer lobes.
      for(const [along,across,arch,lit] of [[0,0,0,.72],[.43,-.31,0,.91],[.50,0,.13,1.18],[.43,.31,0,.77],[1,0,-.075,1.04]]){
        const point=root.clone().addScaledVector(lengthDir,span*along).addScaledVector(lateral,span*across).addScaledVector(bend,span*arch);
        v.push(point.x,point.y,point.z);uv.push(.77+across*.022,.5+(.5-along)*.026);
        sprayCodes.push(128+rank);
        cc.push(hue*lit*1.09,hue*lit,hue*lit*.89);
      }
      indices.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3);
    }
  }
  const p=(x,y,z)=>new T.Vector3(x,y,z);
  if(fir){
    limb(p(0,0,0),p(.004,.31,0),.020,.012);
    limb(p(.004,.31,0),p(.009,1,0),.012,.0017);
    const pine=kind===7,pendant=kind===6;
    const levels=pine?(fine?10:7):(fine?15:9),spokes=pine?(fine?6:4):(fine?8:6);
    const lean=rand()*Math.PI*2,skirt=(pine?.38:pendant?.16:.20)+rand()*.05;
    for(let j=0;j<levels;j++){
      const f=j/(levels-1),base=skirt+f*(.97-skirt);
      const envelope=pine?.26*Math.sqrt(Math.max(.035,1-((f-.42)/.62)**2)):.26*Math.pow(1-.96*f,pendant?.68:.80);
      const rad=envelope*(.79+.29*rand())*Math.min(1,.68+f*4);
      for(let k=0;k<spokes;k++){
        const az=k*6.283/spokes+j*2.15+rand()*.49,dx=Math.sin(az),dz=Math.cos(az);
        const windward=Math.cos(az-lean);
        const r=rad*(.65+.51*rand())*(1+.18*windward);
        const a=p(.008,base+(rand()-.5)*.054+.042*windward*(1-f)**2,0),drop=(.10+rand()*.23)*(1-f);
        const elbow=p(dx*r*.64,a.y-r*drop,dz*r*.64);
        const tip=p(dx*r,elbow.y+r*((pendant?-.19:pine?.20:.06)+.12*rand())+.015*f,dz*r);
        const foliageStart=pine?a.clone().lerp(tip,.42):a;
        frond(foliageStart,tip,r*(.24+rand()*.17),elbow.y-(a.y+tip.y)*.50,.73+rand()*.31);
        // High whorls need upright leaders as well as radial sprays. With
        // only horizontal fans the middle LOD showed rings of bare trunk.
        // Offset the secondary growth by half a tier and alternate its pitch.
        if(!pine&&f>.24){
          const gap=(.97-skirt)/(levels-1),cap=Math.max(0,1.-base);
          const start=p(.004+.005*(base-.31)/.69,base-.025,0);
          const spread=Math.min(.156,envelope*.70+.024)*(.79+.32*secondary());
          const tip2=start.clone().add(p(dx*spread,Math.min(cap+.018,gap*(.80+.50*secondary())),dz*spread));
          const width=Math.min(.061,.47*spread+.010);
          fringe.push([start,tip2,width,.009,.82+.22*secondary()]);
          if(f>.54||k%2===0){
            const joint=a.clone().lerp(elbow,.42);
            const skirtTip=start.clone().add(p(dx*spread*.92+dz*width*.57,-gap*(.49+.63*secondary()),dz*spread*.92-dx*width*.57));
            fringe.push([joint,skirtTip,width*.92,.004,.74+.24*secondary()]);
          }
        }
        if(fine){limb(a,elbow,.0031,.0015);limb(elbow,tip,.0015,.00043);}
        for(const side of [-1,1]){
          if(j<levels*.55&&Math.cos(az+j*.33-lean)>.88&&side===1)continue;
          const at=.34+.24*rand(),joint=a.clone().lerp(elbow,at+.17);
          const reach=(.23+.16*rand())*r;
          const spray=tip.clone().add(p(side*dz*reach,-r*((pendant?.30:pine?.035:.12)+.17*rand()),-side*dx*reach));
          spray.lerp(joint,.13+rand()*.24);
          spray.y+=side*(.06+branchSeed()*.20)*r;
          frond(joint,spray,r*.22,.017,.72+rand()*.32);
          if(fine){
            const fan=joint.clone().lerp(spray,.51);
            const end=fan.clone().add(p(side*dz*r*.21+dx*r*.16,-r*(.16+branchSeed()*.26),-side*dx*r*.21+dz*r*.16));
            end.y=Math.max(.044,end.y);
            frond(fan,end,r*.149,.013,.74+branchSeed()*.43);
            if(r>.045&&fringeSeed()<(fullCrown?.83:.58)){
              const twig=spray.clone().lerp(fan,.24);
              const bud=spray.clone().add(p(dx*r*.14+side*dz*r*.091,-r*(pendant?.36:.16)*fringeSeed(),dz*r*.14-side*dx*r*.091));
              fringe.push([twig,bud,r*(.068+.037*fringeSeed()),r*.05,.92+.41*fringeSeed()]);
            }
          }
        }
      }
    }
    frond(p(.008,.895,0),p(.017,1.018,.012),.021,.003,.94);
  }else if(avenueOak)libraryOakCrown(fine,leafy,rand,limb,bough,frond);
  else broadleafCrown(fine,broad,leafy,rand,limb,bough,frond,kind);
  const surveySize=sprayBounds.getSize(new T.Vector3());
  for(const joint of shoots){
    const turn=shootSeed()*Math.PI*2;
    const dir=p(Math.sin(turn),0,Math.cos(turn)),side=p(dir.z,0,-dir.x);
    const tip=joint.clone().addScaledVector(dir,.031+shootSeed()*.034);
    tip.y+=.009+shootSeed()*.045;
    limb(joint,tip,.0021,.00075);
    for(const hand of [-1,1]){
      const end=tip.clone().addScaledVector(side,.042*hand).addScaledVector(dir,.038);
      end.y+=hand*.019+.017*shootSeed();
      frond(joint.clone().lerp(tip,.52),end,.031+shootSeed()*.015,.013,.72+shootSeed()*.21,hand<0?1:0);
    }
  }
  // Independent seed and deferred pass preserve every surveyed measurement
  // and keep the main scaffold stable between normal and high quality.
  for(const fan of fringe)panel(...fan);
  const crown=new T.BufferGeometry();crown.setIndex(indices);crown.setAttribute('position',new T.Float32BufferAttribute(v,3));crown.setAttribute('uv',new T.Float32BufferAttribute(uv,2));crown.setAttribute('color',new T.Float32BufferAttribute(cc,3));crown.computeVertexNormals();
  crown.setAttribute('sprayCode',new T.Uint8BufferAttribute(sprayCodes,1));
  // A reduced template represents the same leaf area with fewer sprays.
  if(leafArea.length)crownSky(crown,leafArea,fine?1:avenueOak?1.48:kind===7?1.38:fir?1.83:2.53);
  const trunk=mergeGeometries(wood);wood.forEach(g=>g.dispose());crown.userData.surveySize=surveySize;return [trunk,crown];
}
// The far canopy only occupies a few pixels. Draw its silhouette once per
// species group and reuse it on crossed planes, including in the winter scene.
function distantTree(kind,leafOn,variant,firSilhouette){
  const canvas=document.createElement('canvas');canvas.width=144;canvas.height=208;
  const d=canvas.getContext('2d'),rand=rng(123+variant*43),fir=conifer(kind),leaves=leafOn;
  const leafRandom=rng(8137+variant*11)
  const bark=leaves?'#635747':'#817364',lean=variant===0?-5:6;
  function branch(x,y,angle,len,width,depth){
    const ex=x+Math.sin(angle)*len,ey=y-Math.cos(angle)*len;
    d.lineWidth=width;d.strokeStyle=bark;d.beginPath();d.moveTo(x,y);d.quadraticCurveTo(x+(ex-x)*.55,y+(ey-y)*.34,ex,ey);d.stroke();
    if(depth===0){
      if(leaves)for(let j=0;j<3;j++){
        const light=23+(1-ey/165)*8+leafRandom()*11;
        d.fillStyle='hsl('+(78+leafRandom()*17)+' 32% '+light+'%)';d.beginPath();
        d.ellipse(ex+(leafRandom()-.5)*7,ey+(leafRandom()-.5)*6,2+leafRandom()*3,1.2+leafRandom()*2,angle+leafRandom(),0,circleAngle);d.fill();
      }
      return;
    }
    branch(ex,ey,angle-.25-rand()*.40,len*.70,width*.71,depth-1);
    branch(ex,ey,angle+.23+rand()*.44,len*.71,width*.70,depth-1);
  }
  const circleAngle=2*Math.PI;
  if(kind===6||kind===7){
    const pine=kind===7,levels=pine?14:29,base=pine?127:169;
    d.lineCap='round';d.strokeStyle='#756552';d.lineWidth=3;
    d.beginPath();d.moveTo(72,208);d.quadraticCurveTo(70+lean,99,72+lean,12);d.stroke();
    for(let j=0;j<levels;j++){
      const t=j/(levels-1),y=base-(base-15)*t,centre=72+lean*t;
      for(const side of [-1,1]){
        if(pine&&rand()<.10)continue;
        const radius=(pine?54*Math.sqrt(Math.max(.04,1-((t-.37)/.69)**2)):54*(1-t)**.63)*(rand()*.36+.70);
        const lift=pine?-(4+9*rand()):9+8*rand();
        const endX=centre+side*radius;d.beginPath();d.lineWidth=1.6;
        d.strokeStyle='#665d4b';d.moveTo(centre,y);d.quadraticCurveTo(centre+side*radius*.55,y+2,endX,y+lift);d.stroke();
        const sprays=pine?10:18;
        for(let k=0;k<sprays;k++){
          const pos=(pine?.46:0)+rand()*(pine?.54:1),x=centre+side*radius*pos;
          const sy=y+lift*pos*pos+(rand()-.5)*(pine?9:5);
          const green=22+t*6+rand()*9;
          d.strokeStyle='hsl('+(pine?100:123)+' 21% '+green+'%)';d.lineWidth=1.7+2.6*rand();d.beginPath();
          d.moveTo(x,sy);d.quadraticCurveTo(x+side*4,sy+(pine?-2:3),x+side*(3+rand()*5),sy+(pine?-2-rand()*5:5+rand()*8));d.stroke();
        }
      }
    }
  }else if(!fir){
    d.lineCap='round';d.fillStyle=bark;d.beginPath();d.moveTo(68,208);d.lineTo(71+lean*.3,140);
    d.lineTo(71+lean,56);d.lineTo(73+lean,56);d.lineTo(75+lean*.3,140);d.lineTo(76,208);d.fill();
    for(let j=0;j<12;j++){
      const t=j/12,y=(kind===8?149:137)-t*(kind===8?80:69)+(rand()-.5)*9,spread=kind===4||kind===8?.88:kind===9?.48:.65;
      branch(72+(208-y)*lean/152,y,(j%2?1:-1)*(spread+rand()*.43-t*.28),(34+rand()*7)*(1-t*.39),3.9-j*.19,5);
    }
    branch(72+lean,65,.09*lean,25,2.8,4);
  }
  const tex=kind===2?firSilhouette:new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshLambertMaterial({map:tex,alphaTest:.22,alphaToCoverage:true,side:T.DoubleSide});
  // Curve the crossed silhouettes towards the crown. A vertically flat
  // billboard would light a complete row of trees as a single grey sheet.
  const plane=new T.PlaneGeometry(fir?.54:.72,1,3,3);plane.translate(0,.5,0);
  const position=plane.attributes.position;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i);
    position.setZ(i,(.088-.85*x*x)*Math.sin(Math.PI*y)*Math.min(1,y*3));
  }
  plane.computeVertexNormals();
  if(kind===2){const uv=plane.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,(variant+uv.getX(i))*.5);}
  const other=plane.clone().rotateY(Math.PI/2),shape=mergeGeometries([plane,other]);plane.dispose();other.dispose();
  return new T.InstancedMesh(shape,material,1000);
}
export function campusTrees(scene,plants){
  const litter=vergeLitter(scene),petals=petalDrift(scene);
  const loader=new T.TextureLoader(),bark=loader.load(barkURI),bough=loader.load(boughURI);
  const firSilhouette=loader.load(silhouetteURI);
  bark.colorSpace=bough.colorSpace=T.SRGBColorSpace;bark.anisotropy=bough.anisotropy=4;
  bark.wrapT=bark.wrapS=T.RepeatWrapping;
  const trunkMat=crownMaterial(new T.MeshLambertMaterial({map:bark,bumpMap:bark,bumpScale:.023,color:'#c5bba3'}),false,true);
  const oakTrunkMat=crownMaterial(new T.MeshLambertMaterial({map:bark,bumpMap:bark,bumpScale:.045,color:'#c3b399'}),false,true);
  // The bark scans denote different surface characters, not a claim that
  // every broadleaf in the inventory has a known botanical identity.
  function scannedTrunk(id,shade,period,depth,base){
    const scan=surveyMaps(id);if(!scan)return base;
    const mat=new T.MeshStandardMaterial({map:scan.color,normalMap:scan.relief,
      normalScale:new T.Vector2(depth,depth),roughness:.92,color:shade});
    mat.name='Bark · '+id;
    mat.userData.surface23=id;
    mat.userData.barkPeriod=period;
    const material=crownMaterial(mat,false,true);
    scan.ready.then(ok=>{
      if(!ok)for(const child of scene.children)if(child.material===material)child.material=base;
    });
    return material;
  }
  const coarseBark=scannedTrunk('bark','#e2ded6',1.75,.78,oakTrunkMat);
  const paleBark=scannedTrunk('maple','#dcd2ba',1.12,.64,trunkMat);
  const redBark=scannedTrunk('cedar','#decfc3',1.57,.82,trunkMat);
  const foliage=(tex,translucent)=>crownMaterial(new T.MeshLambertMaterial({map:tex,alphaTest:.22,alphaToCoverage:true,side:T.DoubleSide,vertexColors:true}),translucent);
  const sprays=loader.load(spraysURI);sprays.colorSpace=T.SRGBColorSpace;sprays.anisotropy=6;
  const firMat=foliage(bough,true),twigMat=foliage(twigImage(),true),leafMat=foliage(sprays,true);
  const cells=new Map(),rand=rng(1845),sets=new Map(),matrix=new T.Matrix4();
  const batchId=(kind,lod,variant)=>kind*6+(lod==='far'?4:lod?0:2)+variant;
  // Resolve the final trunk before indexing the plant or batching any LOD.
  // Survey-specific overrides and exclusions above the placement layer
  // continue to use the original survey identity.
  function addTree(tree,id,profile,source){
    const site=plantingSite(tree.x,tree.z);
    if(site){
      [tree.x,tree.z]=site;
      tree.y=(residenceTreeY(...site)??ground(...site))-(id<0?.06:.08);
    }
    const cell=Math.floor(tree.x/100)*1024+Math.floor(tree.z/100);
    if(!cells.has(cell))cells.set(cell,[]);
    cells.get(cell).push(attach(tree,id,profile,source));
  }
  // Prior bespoke entrances and raised planters retain their overrides.
  const memorialBeds=new Map([5125,2194,2252].map((id,j)=>[id,xy(...planters[j])]));
  const shifted=new Map([
    // The ICICS steps now occupy the old conifer location.
    ['-98.6,714.1',xy(-421.72,590.4)],
    ['-220.8,236.3',[-223.522,239.422]],
    ['-695.2,-95.6',[-700.46,-93.74]],
    ['-736,-79.3',[-737.29,-78.54]],
    ['-729.8,-82.1',[-732.31,-81.11]],
    ['-622.9,-80.7',[-617.77,-82.93]],
    ['-593.7,38.5',[-595.85,39.11]],
    ['-445.7,-194.9',[-447.08,-194.63]],
    ['-629.5,-90.7',[-626.48,-95.68]],
    ['-657,-93.2',[-654.61,-95.62]],
    ['-626.5,-85.4',[-622.63,-88.7]],
    ['-632.7,-98.6',[-629.42,-104.6]],
    ['-621.5,-78',[-614.25,-79.3]],
    ['-725.4,-62',[-722.77,-62.69]],
    ['-572.8,-87.8',[-570.82,-84.09]],
    ['-531.3,-75.3',[-524.13,-69.56]],
    // Place the small tree in the bed beside the glazed stair, and keep
    // the public health bike rack approach clear of the planter edge.
    ['46,646.8',[43.42, 643.408]],
    ['-62.7,377.8',[-61.411, 380.295]],
    ['-566.5,9.3',[-569.18,10.39]]]);
  for(const [i,record] of world.trees.entries()){
    const [x,z]=memorialBeds.get(i)??shifted.get(record[0]+','+record[1])??record;
    const [,,measured,evergreen]=record,[category,spread]=profiles[i];
    const kind=category||(evergreen||rand()<.22?2:1),fallback=9+(i*31%57)*.10;
    const h=Math.max(2.4,Math.min(45,measured||guestHousePlantHeight(x,z)||fallback));
    const width=spread?Math.max(.26,Math.min(1.8,spread/((kind===2?.51:.70)*h))):.85+rand()*.32;
    const localDeciduous=category===1&&Math.hypot(x-junction.center[0],z-junction.center[1])<=107;
    const [ac,as]=mainMallSite.axis,mx=x-mainMallSite.origin[0],mz=z-mainMallSite.origin[1];
    const u=ac*mx-as*mz,v=as*mx+ac*mz;
    const northAvenue=kind===1&&Math.abs(u)<32&&v< -18&&v> -311;
    const plazaOak=northAvenue&&Math.abs(Math.abs(u)-14.7)<1.3&&[-226,-244,-284,-301].some(a=>Math.abs(v-a)<2);
    const broad=kind===1&&Math.abs(u)<42&&v> -40&&v<159||northAvenue;
    const tree={x,z,y:(residenceTreeY(x,z)??ground(x,z))-.08,h,kind:broad?4:kind,liveBase:crownBases[i],localDeciduous,grove:localDeciduous&&!!localTree(x,z),variant:rand()<.5?0:1,angle:rand()*6.28,width:width*(plazaOak?1.21:northAvenue?1.06:1)};
    // Narrow planting strips by Ladner. For the missing conifer dimensions
    // use the neighbouring survey median (height 6.25, span 2.55 metres).
    const ladnerStrip=kind===2&&!spread&&u>67&&u<83&&v> -304&&v< -269;
    if(ladnerStrip){
      if(!measured)tree.h=6.25;
      tree.width=2.55/(tree.h*.51);
    }else if(!broad&&!tree.grove&&!libraryOaks.has(i)){
      const [form,diameter,major,minor,height]=surveys[i];
      tree.budgetKind=tree.kind;
      if((conifer(tree.kind)&&form<=2)||(tree.kind===1&&form>=3))tree.kind=formKind[form]||tree.kind;
      if(height)tree.h=height;
      tree.major=major;tree.minor=minor||major;tree.dbh=diameter*.01;
    }
    if(memorialBeds.has(i)){
      // Keep the public walk clear under the lifted crowns.
      Object.assign(tree,{kind:3,h:12.8+i%3,major:9.1,minor:8.4,dbh:.48,liveBase:4.2});
    }
    // Retain the surveyed point, but limit the default crown height at
    // the low planting bed facing the V-shaped supports of The Nest.
    if(Math.hypot(x+87.4,z-151.1)<.12&&surveys[i].slice(1).every(value=>!value)){
      tree.h=1.04;tree.width=1.44;tree.kind=3;
    }
    const oak=libraryOaks.get(i);
    if(oak){
      tree.oak=oak;tree.kind=5;
      // The survey does not give a major-axis bearing. The longer span
      // follows the planting row with deterministic individual variation.
      tree.angle=Math.atan2(-ac,as)+(tree.angle/6.28-.5)*.94+(i%2)*Math.PI;
    }
    // Remove the two former tree positions enclosed by the south wall
    // of Allard Hall. Keep the RNG sequence for all other trees intact.
    // The east stair of MD6 occupies this corner of the survey footprint.
    if(x===-551.4&&z===676.5)continue;
    // Keep trunks clear of the paved entrances to Marine Drive 5 and 2.
    if((x===-525.9&&z===716.9)||(x===-644.2&&z===593)||(x===-643.7&&z===597.2))continue;
    if((x===-400.5&&z===-254.4)||(x===-396.5&&z===-256.4))continue;
    // The survey predates the south Beaty wing. Retain clearances at the east passage.
    const su=.882948*x-.469472*z,sv=.469472*x+.882948*z;
    if(su> -483&&su< -472&&sv> -12&&sv<65&&!measured)continue;
    if((su>=-399.96&&su<=-380.05&&sv>=327&&sv<=348.9)||
       (su>=-399.92&&su<=-387.13&&sv>348.9&&sv<=356.64))continue;
    if(gardenSite(x,z)||reservedStreet(x,z)&&survey(i)?.species!=='Ginkgo biloba')continue;
    const dims=eastDimensions.get(i)??(tree.grove?localTree(x,z):null)
    if(dims){tree.h=dims[2];tree.major=tree.minor=dims[3]*(tree.grove?2:1)}
    if(i===8830){[tree.x,tree.z]=xy(-637.86,.46947156*x+.88294759*z);tree.y=ground(tree.x,tree.z)-.08}
    if(inventory[i]===false||excluded(i))continue;
    if(inventory[i])applySurvey(tree,inventory[i]);
    if(!survey(i)&&!category&&!evergreen&&!oak)tree.kind=broad?4:1
    addTree(tree,i);
  }
  // Estimated backdrop of the Asian Centre from the garden side.
  const garden=[
    // Conifers between West Mall and the edge of the grove.
    [-643.72,163.22,19,2,9.9],
    [-647.15,167.42,25,2,13.0],
    [-653.86,167.58,17,2,8.8],
    [-639.81,171.44,16,2,8.3],
    [-647.4,175.48,26,2,13.5],
    [-653.05,181.88,21,2,10.9],
    [-635.28,175.26,13,2,6.8],
    [-641.02,180.01,22,2,11.4],
    [-647.93,183.0,20,2,10.4],
    [-655.65,185.52,23,2,12.0],
    [-630.82,181.95,14,2,7.3],
    [-639.44,186.19,26,2,13.5],
    [-633.33,187.02,21,2,10.9],
    [-629.49,192.34,18,2,9.4],
    [-623.69,196.85,21,2,10.9],
    [-623.97,189.07,11,2,5.7],
    [-639.19,199.43,15,2,7.8],
    [-629.95,198.7,14,2,7.3],
    [-631.46,201.2,24,2,12.5],
    [-658.99,177.11,23,2,12.0],
    [-669.64,180.51,19,2,9.9],
    [-653.71,177.02,16,2,8.3],
    [-651.65,95.06,19,2,9.9],
    [-646.59,95.2,16,2,8.3],
    [-637.04,124.66,16,2,8.3],
    [-625.09,119.44,25,2,13.0],
    [-607.33,257.23,15,2,7.8],
    [-609.99,267.14,17,2,8.8],
    [-586.23,295.85,19,2,9.9],
    [-653.33,170.7,17,2,8.8],
    [-820,65,24,6,7],[-805,46,27,2,8],[-795,27,22,7,7],
    [-783,26,26,6,7],[-766,26,23,2,7],
    // Estimated conifer fringe either side of the Rose Garden view and MOA pond.
    // Keep the centre low, with the open prospect to English Bay above it.
    [-655.79,-231.72,14.2,2,6],[-655.54,-239.78,17.3,6,9],[-660.93,-258.44,18,2,10],
    [-649.42,-245.30,19,2,7],[-641.66,-239.24,13.7,2,7],[-651.28,-265.84,15.3,6,12],
    [-641.62,-273.24,9,6,8],[-628.9,-283.4,18,2,8],[-609.88,-256.14,13.3,2,8],
    [-671.63,-274.16,11,4,9],
    [-663.62,-276.14,9.2,3,9],
    [-658.79,-279.84,8.3,4,6.5],
    [-646.07,-289.99,8.6,4,8],
    [-639.36,-290.16,10.7,3,8],
    [-631.36,-292.15,12,4,8],
    [-893.66,-197.81,14.3,6,7],[-886.37,-236.97,19.4,2,8.1]];
  // Estimated garden groups, deliberately clear of the central walkway.
  const courtTrees=[[-12,-21,10,3,6],[-6,-26,8,4,5],[9,-22,11,3,7],[21,-12,9,3,6],[16,-18,7,4,5],[-16,-37,12,2,4],[-46,-18,10,3,5]]
    .map(([u,v,...shape])=>[.882948*(u-550)+.469472*(v+850),-.469472*(u-550)+.882948*(v+850),...shape]);
  // Conifer fringe at the lower eastern stair. Leave both cross walks open.
  const cedars=[[25.4,-39,16,6,7],[28.6,-41,23,2,9],[26,-34,21,6,8],[29.7,-35,18,2,8],
    [25.1,-29,24,2,8],[30,-27,20,6,11],[32,-31,22,2,9],[34,-24,18,6,10],
    [34,-36,23,2,8],[35,-40,18,6,8],[-27,-32,15,6,7],[-31,-40,15,2,7],...forestTrees]
    .map(([u,v,...p])=>[...at(u,v),...p,verge(u,v,ground)]);
  const courtMaples=[[36.7,23.29,7.9,6.3,88.04],[42.28,30.71,8.4,7.8,89.08],
    [55.56,23.48,6.4,5.9,88.08],[48.77,31.56,7.4,6.7,89.22]]
    .map(([u,v,h,w,y])=>[...at(u,v),h,3,w,y]);
  for(const [u,v,h,w,kind] of [[-29,-14.6,13,7,3],[-36,-16.5,16,8,2],[-45,-15.8,20,9,6],[-38.76,9.2,8.5,4.8,3],[-39.56,27.2,7.6,4.4,3],[-41,38.7,10,6,3],[-35.9,16.9,9,4.8,3],[-33.12,-26.2,21,7,6],[-49.65,35.64,9.5,5.6,3],[-38,-9.69,11,5.7,3]]){
    const p=at(u,v);
    cedars.push([...p,h,kind,w,verge(u,v,ground)]);
  }
  const forestSet=new Set([...woodland,...coastGrove,...trees19,...cedars.slice(cedars.length-forestTrees.length-10,cedars.length-10)])
  const median=medianTrees()
  for(const row of woodland.concat(garden,nitobeTrees,coastGrove,courtTrees,cedars,courtMaples,trees19,median)){
    const [x,z,h,kind,spread,level]=row;
    // The woodland pack contains estimated positions. Blend silhouette shapes
    // in patches without assigning surveyed species or changing a tree point.
    const patch=Math.sin(x*.041+z*.018)+Math.sin(z*.058-x*.023);
    const shape=kind===2?(patch>.66?6:patch<-.88?7:2):(kind===1&&patch>.82?9:kind);
    const a=rand()*6.28,variant=rand()<.5?0:1;
    if(level===undefined&&gardenSite(x,z))continue;
    const wild=forestSet.has(row)
    const m=wild?stand(x,z,h):named.get(courtMaples.includes(row)?'Acer palmatum':
      median.includes(row)?'Acer rubrum':kind===3?'Arbutus menziesii':kind===6?'Thuja plicata':
      kind===7?'Pinus contorta':kind===2?'Pseudotsuga menziesii':h>12?'Acer macrophyllum':'Acer circinatum')
    const t={x,z,y:(level??ground(x,z))-.06,h,kind:shape,budgetKind:kind,width:spread/(h*(conifer(m.kind)?.51:.70)),angle:a,variant}
    addTree(t,-1,m,wild?'Coastal forest estimate':'Landscape estimate')
  }
  const seasonalLeaf=kind=>kind===3?leafMat:twigMat
  let lastSeason=-Infinity,day=cycle.day,lastKey=''
  for(const kind of detailedKinds)for(const fine of [false,true])for(const variant of [0,1]){
    if(globalThis.__ubcMobile&&fine)continue;
    const oak=kind===5;
    const parts=treeShape(conifer(kind),fine,420+variant*113+(kind===4?36:0),true,kind===4,oak,kind),limit=oak?libraryOaks.size:fine?160:830;
    const shift=new T.InstancedBufferAttribute(new Float32Array(limit*4),4).setUsage(T.DynamicDrawUsage);
    const stem=new T.InstancedBufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage);
    const bio=new T.InstancedBufferAttribute(new Float32Array(limit*4),4);
    parts[0].setAttribute('stemScale',stem);
    const size=parts[1].userData.surveySize;
    const stemMaterial=fine?(conifer(kind)?redBark:oak||kind===4||kind===3?coarseBark:paleBark):oak?oakTrunkMat:trunkMat;
    const meshes=parts.map((g,i)=>new T.InstancedMesh(g,i?(conifer(kind)?firMat:seasonalLeaf(kind,variant)):stemMaterial,limit));
    meshes.forEach(mesh=>{
      mesh.geometry.setAttribute('crownShift',shift);
      mesh.geometry.setAttribute('botany',bio);
      mesh.setColorAt(0,new T.Color());
      mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=fine||!!globalThis.__ubcMobile;mesh.receiveShadow=true;
      if(mesh.castShadow){
        // Match the PCF shadow pass from the very first compile, including
        // the bark map which Three copies even on solid trunk materials.
        const cutout=mesh.material.alphaTest?{map:mesh.material.map,alphaTest:.34,side:T.DoubleSide}:
          {map:mesh.material.map,side:T.BackSide};
        mesh.customDepthMaterial=crownMaterial(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,...cutout}),false,mesh===meshes[0]);
        if(!fine){
          // Mobile only builds coarse trees. Instances are sorted by range,
          // so the local depth pass can reuse the nearest prefix directly.
          let visibleCount=0;
          mesh.onBeforeShadow=()=>{
            visibleCount=mesh.count;
            mesh.count=Math.min(mesh.userData.nearCount,lightingBudget.reduced?4:16);
          };
          mesh.onAfterShadow=()=>{mesh.count=visibleCount};
        }
      }
      scene.add(mesh);
    });
    sets.set(batchId(kind,fine,variant),{meshes,shift,bio,stem,size,limit,count:0});
    plants?.add(meshes,[shift,stem,bio,...meshes.map(m=>m.instanceColor)],true);
  }
  for(const kind of farKinds)for(const variant of [0,1]){
    const mesh=distantTree(kind,true,variant,firSilhouette);
    const bio=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*4),4)
    mesh.geometry.setAttribute('botany',bio)
    if(!conifer(kind)){
      const woody=distantTree(kind,false,variant,firSilhouette)
      const bare=woody.material.map;woody.geometry.dispose();woody.material.dispose()
      mesh.material.customProgramCacheKey=()=> 'campus-silhouette-29'
      mesh.material.onBeforeCompile=shader=>{
        shader.uniforms.twigTexture={value:bare}
        shader.vertexShader='attribute vec4 botany; varying vec2 state29;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          state29=botany.yz;`)
        shader.fragmentShader='uniform sampler2D twigTexture; varying vec2 state29;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
          vec4 live29=texture2D(map,vMapUv);
          vec4 bare29=texture2D(twigTexture,vMapUv);
          float spot29=fract(dot(floor(vMapUv*vec2(91.,116.)),vec2(.414,.713)));
          if(spot29>=state29.x) live29=bare29;
          else if(spot29<.84*state29.y && live29.g>live29.r)live29.rgb=vec3(.95,.87,.9);
          diffuseColor*=live29;`)
      }
    }
    mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);
    sets.set(batchId(kind,'far',variant),{meshes:[mesh],bio,limit:mesh.instanceMatrix.count,count:0});
    mesh.setColorAt(0,new T.Color());plants?.add([mesh],[bio,mesh.instanceColor],true);
  }
  // Dappled contact shade remains beneath a trunk even under an overcast sky.
  const disk=document.createElement('canvas');disk.width=disk.height=96;const ctx=disk.getContext('2d');
  const grad=ctx.createRadialGradient(48,48,0,48,48,46);
  for(const [stop,alpha] of [[0,.74],[.16,.55],[.31,.28],[.55,.14],[.79,.048],[1,0]])grad.addColorStop(stop,'rgba(0,0,0,'+alpha+')');
  ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
  // Irregular contact shade beneath low branches, with a continuous falloff.
  const shade=rng(769);
  ctx.globalCompositeOperation='destination-out';
  for(let i=0;i<140;i++){
    const theta=shade()*Math.PI*2,r=12+shade()*33,spread=3+shade()*8;
    const x=48+Math.cos(theta)*r,y=48+Math.sin(theta)*r;
    const hole=ctx.createRadialGradient(x,y,0,x,y,spread);
    hole.addColorStop(0,'rgba(0,0,0,.35)');hole.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=hole;ctx.fillRect(x-spread,y-spread,spread*2,spread*2);
  }
  const limit=520,fan=12,positions=new Float32Array(limit*fan*9),uvs=new Float32Array(limit*fan*6),geo=new T.BufferGeometry();
  const circle=Array.from({length:fan+1},(_,i)=>[Math.cos(i*Math.PI*2/fan),Math.sin(i*Math.PI*2/fan)]);
  for(let i=0;i<limit;i++)for(let j=0;j<fan;j++){const [a,b]=circle[j],[c,d]=circle[j+1];uvs.set([.5,.5,.5+a*.5,.5+b*.5,.5+c*.5,.5+d*.5],(i*fan+j)*6);}
  geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('uv',new T.BufferAttribute(uvs,2));geo.setDrawRange(0,0);
  // Attenuate the receiving surface. Adding brown onto an already dark
  // night pavement used to leave a faint pale circle around the root.
  const foot=new T.Mesh(geo,new T.MeshBasicMaterial({map:new T.CanvasTexture(disk),transparent:true,depthWrite:false,
    side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,fog:false,
    blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}));
  foot.frustumCulled=false;foot.userData.noAutoCast=true;scene.add(foot);
  function treeFeet(near,eye){
    let index=0;
    const contact=(x,z,radius,bias,aspect=.91,rot=0)=>{
      // Reuse the same fan as surveyed trees, following the local bank.
      // Keep the ground in its own coordinates, even on a sloped verge.
      const y=ground(x,z)+bias;
      const u=radius*Math.cos(rot),v=radius*Math.sin(rot);
      let px=x+u,pz=z+v,py=ground(px,pz)+bias;
      for(let j=0;j<fan;j++){
        const [a,b]=circle[j+1],qx=x+a*u-b*v*aspect,qz=z+a*v+b*u*aspect,qy=ground(qx,qz)+bias;
        const o=9*(index*fan+j);
        positions[o]=x;positions[o+1]=y;positions[o+2]=z;
        positions[o+3]=px;positions[o+4]=py;positions[o+5]=pz;
        positions[o+6]=qx;positions[o+7]=qy;positions[o+8]=qz;
        px=qx;py=qy;pz=qz;
      }
      index++;
    };
    // The ground atlas covers the broad canopy shade. Resolve the small
    // trunk and hedge contacts separately, in the existing decal pass.
    for(const rows of [westGrove.roots,westGrove.hedges]){
      for(const [x,y,z,r] of rows.values()){
        if(index>=limit/2)break;
        const d2=(x-eye.x)**2+(z-eye.z)**2;
        if(d2>48**2||Math.abs(y-ground(x,z))>.14)continue;
        const radius=rows===westGrove.roots ? .98 : Math.min(1.68,1.41*r);
        contact(x,z,radius*(1.-T.MathUtils.smoothstep(d2,35**2,48**2)),.026);
      }
    }
    for(const t of near){
      if(t.ds>85**2||index===limit)break;
      const girth=t.oak?.dbh||t.dbh;
      const radius=girth?Math.max(.60,Math.min(3.54,.39+girth*2.82)):
        Math.max(.55,Math.min(3.45,t.width*t.h*(t.kind===2?.14:.11)));
      const bias=t.oak?.024:.058;
      // Turn the dappled patch with each specimen and follow its measured
      // crown. Fade the last few metres so an entire row doesn't pop on.
      const crown=t.oak??t;
      const aspect=crown.major&&crown.minor?Math.max(.72,Math.min(1,crown.minor/crown.major)):.91;
      contact(t.x,t.z,radius*(1.-T.MathUtils.smoothstep(t.ds,73**2,85**2)),bias,aspect,t.angle);
    }
    geo.setDrawRange(0,index*fan*3);
    geo.attributes.position.clearUpdateRanges();
    if(index){
      geo.attributes.position.addUpdateRange(0,index*fan*9);
      geo.attributes.position.needsUpdate=true;
    }
  }
  let lastX=Infinity,lastZ=Infinity,wasMap=null,lastTier=null;
  const near=[],empty=[],byDistance=(a,b)=>a.ds-b.ds;
  const budgetCounts=new Uint16Array((detailedKinds.length+1)*3*2);
  return (eye,map,seconds=0)=>{
    foliageClock.value=seconds;
    if(seconds-lastSeason>1){
      lastSeason=seconds
      const key=cycleKey()
      if(key!==lastKey){lastX=Infinity;day=cycle.day;lastKey=key}
      firMat.color.setRGB(1+weather.pack*.52,1+weather.pack*.29,1+weather.pack*.68)
    }
    litter(eye,map);petals(eye,map,seconds,near);
    if(map!==wasMap){for(const s of sets.values())s.meshes.forEach(m=>m.visible=!map&&s.count>0);foot.visible=!map;wasMap=map;}
    const {economy,pressure=0}=lightingBudget,tier=(economy?3:0)+pressure;
    if(map||(tier===lastTier&&(eye.x-lastX)**2+(eye.z-lastZ)**2<(economy?81:36)))return;
    lastTier=tier;lastX=eye.x;lastZ=eye.z;
    const cx=Math.floor(eye.x/100),cz=Math.floor(eye.z/100);
    const reach=globalThis.__ubcMobile?235:480,span=Math.ceil(reach/100);
    near.length=0;
    for(let x=cx-span;x<=cx+span;x++)for(let z=cz-span;z<=cz+span;z++)for(const t of cells.get(x*1024+z)??empty){
      const d=(eye.x-t.x)**2+(eye.z-t.z)**2;if(d<reach*reach){t.ds=d;near.push(t);}
    }
    near.sort(byDistance);localFall(near);treeFeet(near,eye);for(const s of sets.values())s.count=s.nearCount=0;
    budgetCounts.fill(0);
    // Preserve the skyline and thin the costly middle bands first.
    const scale=1-.1*pressure,fineRange=(economy?34:62)*scale,midRange=(globalThis.__ubcMobile?42:economy?98:155)*scale;
    for(const t of near){
      const ds=t.ds;
      // Keep larger, high-contrast street oaks detailed farther away. A
      // hysteresis band at each switch avoids flashing while circling a tree.
      const crownWidth=(t.oak??t).major||t.width*t.h*(conifer(t.kind)?.51:.70);
      const importance=Math.max(.64,Math.min(1.16,.53+.056*crownWidth));
      const fineAt=fineRange*importance+(t.lod===true?6:0);
      const farAt=midRange*importance+(t.lod!==undefined&&t.lod!=='far'?10:0);
      const lod=ds>farAt*farAt?'far':!globalThis.__ubcMobile&&ds<fineAt*fineAt;
      t.lod=lod;
      const kind=t.oak&&lod==='far'?4:t.kind;
      const s=sets.get(batchId(kind,lod,t.variant));if(s.count>=s.limit)continue;
      const budgetIndex=batchId(t.budgetKind??kind,lod,t.variant);
      const maximum=lod==='far'?1000:t.oak?libraryOaks.size:lod?160:830;
      if(budgetCounts[budgetIndex]>=maximum)continue;
      budgetCounts[budgetIndex]++;
      const typical=typicalCrownBase[t.kind];
      const target=t.liveBase==null?typical:Math.max(.07,Math.min(.80,t.liveBase/t.h));
      if(s.shift){
        s.shift.setXYZW(s.count,typical,target-typical,t.profile?+t.profile.shape:0,0);
      }
      let width=t.h*t.width,depth=width;
      const dims=t.oak??t;
      if(dims.major){
        const farWidth=conifer(kind)?.54:.72;
        width=dims.major/(s.size?.x??farWidth);
        depth=dims.minor/(s.size?.z??farWidth);
      }
      if(s.stem){
        if(dims.dbh){
          const rawY=1.3/t.h*typical/target;
          const pine=conifer(kind),fork=kind===8?.18:kind===4?.22:pine?.31:.32;
          const normalized=t.oak?.042:.040-(pine?.016:.008)*Math.min(1,rawY/fork);
          const diameter=dims.dbh/normalized;
          s.stem.setXYZ(s.count,diameter/width,diameter/t.h,diameter/depth);
        }else s.stem.setXYZ(s.count,1,1,1);
      }
      // Upright trees need only a yaw and two independent crown axes.
      const c=Math.cos(t.angle),sn=Math.sin(t.angle);
      matrix.set(c*width,0,sn*depth,t.x,0,t.h,0,t.y,-sn*width,0,c*depth,t.z,0,0,0,1);
      setBotany(t,s,day);
      if(ds<44*44)s.nearCount++;
      for(const m of s.meshes)m.setMatrixAt(s.count,matrix);s.count++;
    }
    for(const s of sets.values()){
      const n=s.count;
      if(n){
        publishTrees(s.shift,n);publishTrees(s.stem,n);publishTrees(s.bio,n);
      }
      for(const m of s.meshes){
        m.visible=n>0;m.count=n;m.userData.nearCount=s.nearCount;
        if(n){publishTrees(m.instanceColor,n);publishTrees(m.instanceMatrix,n)}
      }
    }
  };
}
