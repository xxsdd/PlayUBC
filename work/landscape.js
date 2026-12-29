import {southIds,southWalls,courtDoors,courtShrubs,cafeGlass,scarfeVines} from './court-review.js';
import {mallFronts} from './mall-fronts.js';
import {streetFurniture,installBoulevard} from './boulevard-landmarks.js';
import {rows,xy} from './boulevard-plan.js';
import {shopRow,avenueSites,walks} from './boulevard-buildings.js';
import {installFlag} from './rose-flag.js';
import * as T from 'three';
import {pole,polePlace} from './rings-pole.js';
import {libraryDetails} from './rings-library.js';
import {shore} from './rings-shore.js';
import {southGround} from './south-ground.js';
import {engineering} from './commons-engineering.js';
import {exchangeBuilder,exchangeNight} from './exchange-mesh.js';
import {surveyedShell} from './survey-shells.js';
import {survey,bayLayout,bayCount,hipRoof,roofFixtures} from './building-survey.js';
import {exchangeSites,exchangeBuilding} from './exchange-site.js';
import {world,ground,openCanopy} from './simulation.js';
import terrainImage from './ground.jpg';
import {fitPhoneTexture} from './phone-textures.js';
import {campusTrees} from './campus-trees.js';
import {plantView} from './plant-view.js';
import {photoBuilding,addPhotoBuildings} from './thunderbird-buildings.js';
import {turfMaterial,nearbyBlades} from './turf.js';
import {family,bayColor,bayMaterial,detailedFrontages,floorCount,hasPitch} from './campus-buildings.js';
import {updateRoadTile} from './campus-road-detail.js';
import {mallEntrance} from './campus-mall.js';
import {gardenBank,terrainPatches} from './library-bank.js';
import {libraryScene} from './library-scene.js';
import {mainMallScene} from './mainmall-scene.js';
import {buchananBuilding,libraryBuilding,mainMallBuilding} from './simulation.js';
import {buchananScene} from './buchanan-scene.js';
import {foundation} from './building-foundations.js';
import {updateGlass} from './glass-reflections.js';
import {hawthorn} from './hawthorn.js';
import {districtPlanting} from './district-planting.js';
import {campusCurbs} from './curb-lines.js';
import {retainingWall} from './foundation-finish.js';
export function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export const material=c=>new T.MeshStandardMaterial({color:c,roughness:.85});
export function box(parent,d,p,mat){
  const mesh=new T.Mesh(new T.BoxGeometry(...d),typeof mat==='number'?material(mat):mat);
  mesh.position.set(...p);parent.add(mesh);return mesh;
}
export function canvasTexture(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
export function lettering(words,{width=640,height=112,fg='#f6e5a6',bg='#1d282b',font='bold 51px Arial',worldWidth=2.35,worldHeight=.41}={}){
  const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');
  ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);ctx.fillStyle=fg;ctx.textBaseline='middle';ctx.textAlign='center';ctx.font=font;
  ctx.fillText(words,width/2,height/2,width-20);
  return new T.Mesh(new T.PlaneGeometry(worldWidth,worldHeight),new T.MeshBasicMaterial({map:canvasTexture(c),side:T.DoubleSide}));
}
function terrain(scene){
  const t=world.terrain,geo=new T.PlaneGeometry((t.nx-1)*t.step,(t.nz-1)*t.step,t.nx-1,t.nz-1);
  geo.rotateX(-Math.PI/2);const pos=geo.attributes.position;
  for(let z=0;z<t.nz;z++)for(let x=0;x<t.nx;x++){const i=x+z*t.nx;pos.setXYZ(i,t.x+x*t.step,t.h[i],t.z+z*t.step);}
  geo.computeVertexNormals();
  const map=new T.TextureLoader().load(terrainImage,t=>fitPhoneTexture(t,1024));
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  const grassMaterial=turfMaterial(new T.MeshLambertMaterial({map}));
  for(const geometry of gardenBank(geo,t)){
    const bank=new T.Mesh(geometry,grassMaterial);bank.receiveShadow=true;scene.add(bank);
  }
  const surface=new T.Mesh(geo,grassMaterial);
  surface.userData.campusGrid=true;
  // Discard the coarse grid wherever it has been replaced by detailed banks.
  // Keep the original heights intact for physics and navigation.
  const h=Float32Array.from(t.h);
  for(const {cell:[x0,z0,x1,z1]} of terrainPatches)
    for(let z=z0;z<=z1;z++)h.fill(-Infinity,z*t.nx+x0,z*t.nx+x1+1);
  surface.userData.terrainGrid={...t,h};
  surface.receiveShadow=true;scene.add(surface);
  // Sunlight supplies the ocean and the three distant ridge layers.
  return surface;
}
function bucket(){return {p:[],uv:[],color:[]};}
function tri(batch,points,uv,color){
  for(let j=0;j<3;j++){batch.p.push(...points[j]);batch.uv.push(...uv[j]);batch.color.push(color.r,color.g,color.b);}
}
const flatUV=[[0,0],[1,0],[1,1]];
function finish(scene,b,mat){
  if(!b.p.length)return;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(b.color,3));g.computeVertexNormals();mat.vertexColors=true;
  if(b.paint){
    g.setAttribute('paint',new T.Uint8BufferAttribute(b.paint,4,true));
    g.setAttribute('aperture',new T.Uint8BufferAttribute(b.aperture,4,true));
  }
  const mesh=new T.Mesh(g,mat);mesh.userData.campusGrid=true;mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
}
function architecture(scene){
  const batches=Array.from({length:6},bucket),roofs=bucket(),edge=bucket(),rand=rng(642);
  for(const batch of batches){batch.paint=[];batch.aperture=[]}
  const plinth=bucket();
  const finishes=['#928e86','#999589','#a1a19a','#999285','#948979','#948f85'].map(h=>new T.Color(h));
  for(const [index,b] of world.buildings.entries()){
    if(mainMallBuilding(b)||libraryBuilding(b)||buchananBuilding(b))continue;
    const [name,h,usage,rs]=b,ring=rs[0];
    const record=survey(b),look=record?.facade;
    const shell=surveyedShell(b);
    const {base,walls}=foundation(b),y=base+(b[6]==='VBL10044'?13.45:shell?.eaves??h),style=family(name,usage,index,b[6],look);
    if(!shell&&!openCanopy(b)&&!exchangeBuilding(b))for(const perimeter of walls)for(const side of perimeter)for(let j=1;j<side.length;j++){
      const [ax,ay,az]=side[j-1],[bx,by,bz]=side[j];
      const lowerA=[ax,ay-.24,az],lowerB=[bx,by-.24,bz],upperA=[ax,base,az],upperB=[bx,base,bz];
      const s0=Math.hypot(ax-side[0][0],az-side[0][2]),s1=Math.hypot(bx-side[0][0],bz-side[0][2]);
      const u0=[s0,base-ay+.24],u1=[s1,base-by+.24],stone=finishes[style];
      tri(plinth,[lowerA,upperB,lowerB],[u0,[s1,0],u1],stone);
      tri(plinth,[lowerA,upperA,upperB],[u0,[s0,0],[s1,0]],stone);
    }
    if(name==='Ladner Clock Tower')continue;
    const color=bayColor(b,rand());
    const roofColor=new T.Color(['#91958e','#9b9d94','#8e918a','#a09f91'][Math.floor(rand()*4)]);
    if(photoBuilding(b)||exchangeBuilding(b))continue;
    if(southIds.has(b[6])){
      const frame=exchangeBuilder(scene,b);
      southWalls(frame,b,y);frame.install();
      if(b[6]==='VBL10181'||b[6]==='VBL10377')continue;
    }
    if(record?.roof)roofColor.lerp(new T.Color(record.roof),record.weak?.29:.84);
    if(shell){
      const g=exchangeBuilder(scene,b);
      shell.draw(g,b);
      walks.frontage(g,b);
      if(shell.flatRoof&&record?.equipment){
        roofFixtures(record,y,(x,y,z,yaw,w,h,d,k)=>g.box([x,y,z],[w,h,d],k===5?'#bdbab4':'#686c69','metal',yaw));
      }
      g.install();
      if(!shell.flatRoof)continue;
    }
    const canopy=openCanopy(b); const roofRings=rs.map(r=>r.map(v=>new T.Vector2(...v)));
    const faces=T.ShapeUtils.triangulateShape(roofRings[0],roofRings.slice(1));const verts=roofRings.flat();
    if(record?.ridge){
      hipRoof(ring,y,record,pts=>tri(roofs,pts,flatUV,roofColor));
    }else if(!record?.flat&&hasPitch(b)&&ring.length===4&&rs.length===1){
      let corners=ring.slice(),length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
      if(length(corners[0],corners[1])<length(corners[1],corners[2]))corners.push(corners.shift());
      const [a,b1,c,d]=corners.map(p=>[p[0],y,p[1]]),rise=Math.min(2.7,length(corners[1],corners[2])*.28);
      const aTop=[(a[0]+d[0])/2,y+rise,(a[2]+d[2])/2],bTop=[(b1[0]+c[0])/2,y+rise,(b1[2]+c[2])/2];
      for(const pts of [[a,b1,bTop],[a,bTop,aTop],[d,aTop,bTop],[d,bTop,c],[a,aTop,d],[b1,c,bTop]])tri(roofs,pts,flatUV,roofColor);
    }else for(const face of faces){let [a,c,d]=face.map(i=>[verts[i].x,y,verts[i].y]);tri(roofs,[a,d,c],flatUV,roofColor);}
    if(shell||southIds.has(b[6]))continue;
    const layout=bayLayout(look,style),opening=layout?[layout[1],256-layout[2]-layout[4],layout[3],layout[4]]:[0,0,0,0];
    const value=parseInt(look?.wall?.slice(1)??'0',16);
    const paint=[value>>16,(value>>8)&255,value&255,look?.wall?(look.secondary?114:226):0];
    for(const r of rs)for(let j=0;j<r.length;j++){
      const a=r[j],d=r[(j+1)%r.length],len=Math.hypot(d[0]-a[0],d[1]-a[1]);
      const bottom=canopy?y-.5:base;
      const l=[a[0],bottom,a[1]],m=[d[0],bottom,d[1]],n=[d[0],y,d[1]],o=[a[0],y,a[1]];
      const u=bayCount(len,layout)/4,v=floorCount(b,style)/3,data=canopy?edge:batches[style];
      tri(data,[l,n,m],[[0,0],[u,v],[u,0]],color);tri(data,[l,o,n],[[0,0],[0,v],[u,v]],color);
      if(!canopy)for(let k=0;k<6;k++){data.paint.push(...paint);data.aperture.push(...opening)}
      const ledge=new T.Color('#9b9b8e');const op=[a[0],y-.36,a[1]],np=[d[0],y-.36,d[1]];
      tri(edge,[op,n,np],flatUV,ledge);tri(edge,[op,o,n],flatUV,ledge);
    }
  }
  batches.forEach((b,i)=>finish(scene,b,bayMaterial(i)));
  finish(scene,plinth,retainingWall());
  finish(scene,roofs,new T.MeshLambertMaterial({side:T.DoubleSide}));finish(scene,edge,new T.MeshLambertMaterial({side:T.DoubleSide}));
}
export function makeWorld(scene,camera,prepareGround){
  const plants=plantView(camera);
  const flag=installFlag(scene,ground);
  const groundMesh=terrain(scene);
  prepareGround?.(groundMesh);
  architecture(scene);const mainMall=mainMallScene(scene),libraries=libraryScene(scene);addPhotoBuildings(scene);mallEntrance(scene);
  const arts=buchananScene(scene),forest=campusTrees(scene,plants),facades=detailedFrontages(scene),grass=nearbyBlades(scene,plants);
  world.buildings.filter(exchangeBuilding).forEach(b=>{
    const g=exchangeBuilder(scene,b);
    exchangeSites[b[6]][0](g,b);
    g.install();
  });
  const southern=exchangeBuilder(scene,['South Promenade',.05,'Pedestrian',
    [[[-463,179],[-454,180],[-455,183],[-463,183]]],'survey','UBC','South Promenade']);
  southGround(southern);southern.install();
  const engineeringSite=exchangeBuilder(scene,['Engineering Cairn',2,'Monument',
    [[[-201,577],[-201,581],[-197,581],[-197,577]]],'survey','UBC','Engineering']);
  engineering(engineeringSite);engineeringSite.install();
  const walk=shore(scene);
  function addDetail(id,[x,z],draw){
    const g=exchangeBuilder(scene,[id,1,'Monument',[[[x-2,z-2],[x+2,z-2],[x+2,z+2],[x-2,z+2]]],'survey','UBC',id]);
    draw(g);g.install();
  }
  cafeGlass(scene);scarfeVines(scene);courtShrubs(scene,ground);
  addDetail('Buchanan / courtyard portals',xy(-347,-338),courtDoors);
  const streetLight=installBoulevard(scene,ground);
  addDetail('University Boulevard',xy(-320,90),g=>streetFurniture(g,addDetail));
  addDetail('Main Mall frontages',xy(-448,93),g=>mallFronts(g,world.buildings));
  for(const r of rows)if(!avenueSites[r.id]&&r.id!=="VBL10065")addDetail('Retail '+r.id,r.at(r.L/2),g=>shopRow(g,r));
  addDetail('Hawthorn Place',[-100,992],hawthorn);
  addDetail('UBC Science front',xy(-350,128),walks.biology);
  addDetail('Food Nutrition East Mall',xy(-265,271),walks.fnh);
  addDetail('Library masonry',[-462,31],libraryDetails);
  addDetail('Reconciliation Pole',polePlace.center,pole);
  const beds=districtPlanting(scene,plants),curbs=campusCurbs(scene);
  return (eye,map,night,seconds)=>{
    flag(eye,seconds);streetLight(eye,map,night,seconds);
    walk(eye,map);exchangeNight(night);
    if(!map)updateGlass(eye,night);
    arts(eye,map,night);libraries(eye,map,night,seconds);mainMall(eye,map,night,seconds);
    updateRoadTile(eye,map);curbs(eye,map);beds(eye,map);forest(eye,map,seconds);facades(eye,map);grass(eye,map,night);
    if(!map)plants.update();
  };
}

