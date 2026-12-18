import {registerStreetLight} from './local-street-light.js';
import * as T from 'three';
import stationImage from './exchange-ground.jpg';
import edges from './exchange-edges.json';
import {world,ground,canWalk} from './simulation.js';
import {box,canvasTexture,material,rng} from './landscape.js';
import {combine,gleam,renderedHeight,streetLamp,signMaterial} from './junction.js';
import {inJunction} from './junction-art.js';
import {turfMaterial} from './turf.js';
import {route,ridePath,routePoint,directionAt,atRoute} from './exchange-navigation.js';

function roadside(d,side){
  const [x,z]=routePoint(d),[fx,fz]=directionAt(d);
  return [x-fz*side,z+fx*side];
}
function board(small,large,cue){
  const c=document.createElement('canvas');c.width=864;c.height=290;
  const ctx=c.getContext('2d');ctx.fillStyle='#153a42';ctx.fillRect(0,0,864,290);
  ctx.fillStyle='#aacbb8';ctx.fillRect(0,0,11,290);
  ctx.fillStyle='#c1d9d4';ctx.font='600 36px Arial';ctx.fillText(small,39,66,740);
  ctx.strokeStyle='#648786';ctx.beginPath();ctx.moveTo(39,86);ctx.lineTo(823,86);ctx.stroke();
  ctx.fillStyle='#fff4d7';ctx.font='bold 78px Arial';ctx.fillText(large,36,200,cue?620:785);
  ctx.fillStyle='#b0dfcf';ctx.font='bold 105px Arial';ctx.fillText(cue,705,210,124);
  return new T.MeshBasicMaterial({map:canvasTexture(c)});
}
function roadsideBoard(group,d,small,large,cue,side=3.4){
  let p=roadside(d,side);
  if(!canWalk(p))p=roadside(d,-side);
  const [x,z]=p,[dx,dz]=directionAt(d),face=Math.atan2(-dx,-dz),y=ground(x,z);
  const steel=material('#727e7c'),frame=material('#395152');
  const w=cue?2.8:3.7,h=w*290/864;
  for(const off of [-w*.38,w*.38]){
    const post=box(group,[.075,2.8,.075],[x+dz*off,y+1.4,z-dx*off],steel);
    post.rotation.y=face;
  }
  const back=box(group,[w+.045,h+.04,.11],[x,y+2.47,z],frame);back.rotation.y=face;
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),board(small,large,cue));
  sign.position.set(x-dx*.065,y+2.47,z-dz*.065);sign.rotation.y=face;group.add(sign);
  const backFace=new T.Mesh(new T.PlaneGeometry(w,h),board('UBC',large,''));
  backFace.position.set(x+dx*.065,y+2.47,z+dz*.065);backFace.rotation.y=face+Math.PI;group.add(backFace);
}
function asphalt(){
  const seed=rng(6241),c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),p=ctx.createImageData(128,128);
  for(let i=0;i<p.data.length;i+=4){
    const k=83+seed()*23;p.data[i]=k-2;p.data[i+1]=k;p.data[i+2]=k+1;p.data[i+3]=255;
  }
  ctx.putImageData(p,0,0);const tex=canvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
}
function pavement(){
  const group=new T.Group(),buckets={asphalt:[],walk:[],paint:[]};
  function span(bucket,a,b,width,y,offset=0){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.01)return;
    const nx=-dz/len,nz=dx/len;
    const verts=[a,b].flatMap(([x,z])=>[-1,1].map(s=>{
      const px=x+nx*(offset+s*width/2),pz=z+nz*(offset+s*width/2);
      return [px,renderedHeight(px,pz)+y,pz];
    }));
    for(const j of [0,2,1,1,2,3])buckets[bucket].push(...verts[j]);
  }
  for(let d=4;d<ridePath.length;d+=1.8){
    const a=routePoint(d),b=routePoint(d+1.8);
    const sec=route.sections.findLast(q=>q.at<=d);
    const crossing=route.crossings.some(path=>path.some(p=>Math.hypot(a[0]-p[0],a[1]-p[1])<4));
    if(crossing||inJunction(...a,104)||d>ridePath.length-74)continue;
    if(sec.kind==='cycleway'){
      span('asphalt',a,b,2.15,.064);
      if(Math.floor(d/4)%2===0)span('paint',a,b,.10,.085,-1.06);
    }else if(sec.kind==='footway'||sec.kind==='pedestrian'){
      span('walk',a,b,sec.kind==='pedestrian'?4.1:3.0,.074);
    }
  }
  for(const path of route.crossings){
    if(inJunction(...path[0],102))continue;
    for(let k=1;k<path.length;k++){
      for(const off of [-1.10,1.10])span('paint',path[k-1],path[k],.17,.09,off);
    }
  }
  const tile=route.stationTile,spanSize=tile.cells*tile.step;
  const slab=new T.PlaneGeometry(spanSize,spanSize,tile.cells,tile.cells);slab.rotateX(-Math.PI/2);
  const pos=slab.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=tile.x+spanSize/2+pos.getX(i),z=tile.z+spanSize/2+pos.getZ(i);
    pos.setXYZ(i,x,renderedHeight(x,z)+.046,z);
  }
  slab.computeVertexNormals();const tileTexture=new T.TextureLoader().load(stationImage);
  tileTexture.colorSpace=T.SRGBColorSpace;tileTexture.anisotropy=8;
  const stationGround=new T.Mesh(slab,turfMaterial(new T.MeshLambertMaterial({map:tileTexture,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})));
  stationGround.receiveShadow=true;group.add(stationGround);
  group.add(stationKerbs());
  const mats={asphalt:new T.MeshLambertMaterial({map:asphalt()}),walk:new T.MeshLambertMaterial({color:'#a8a79e'}),paint:new T.MeshLambertMaterial({color:'#e7e3d5'})};
  for(const [k,vertices] of Object.entries(buckets)){
    const geo=new T.BufferGeometry(),uv=[];
    for(let i=0;i<vertices.length;i+=3)uv.push(vertices[i]*1.6,vertices[i+2]*1.6);
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
    mats[k].side=T.DoubleSide;const mesh=new T.Mesh(geo,mats[k]);mesh.receiveShadow=true;group.add(mesh);
  }
  return group;
}
function stationKerbs(){
  const vertices=[],colors=[];
  const facet=(a,b,c,tone)=>{vertices.push(...a,...b,...c);for(let i=0;i<3;i++)colors.push(...tone);};
  function trace(line,warning){
    let distance=0;
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[ex,ez]=line[i],dx=ex-x,dz=ez-z,length=Math.hypot(dx,dz);
      if(length<.03)continue;
      const nx=-dz/length,nz=dx/length,at=(along,off,height)=>{
        const px=x+dx*along/length+nx*off,pz=z+dz*along/length+nz*off;return [px,ground(px,pz)+height,pz];
      };
      for(let s=0;s<length-.005;){
        const end=Math.min(length,s+(1.30-(distance+s)%1.30||1.30));
        if(end-s<.002){s+=.002;continue;}
        const gap=Math.min(.012,(end-s)*.12),t=end-gap;
        const half=warning?.061:.135,low=.045,high=warning?.220:.203;
        const a=at(s,-half,high),b=at(t,-half,high),c=at(t,half,high),d=at(s,half,high);
        const intensity=.80+.06*Math.sin(Math.floor((distance+s+.01)/1.30)*2.37);
        const tint=warning?[.67,.46,.11]:[.47*intensity,.46*intensity,.42*intensity];
        facet(a,b,c,tint);facet(a,c,d,tint);
        if(!warning)for(const side of [-1,1]){
          const aa=at(s,half*side,low),bb=at(t,half*side,low),cc=at(t,half*side,high),dd=at(s,half*side,high);
          facet(aa,bb,cc,[.23,.225,.21]);facet(aa,cc,dd,[.23,.225,.21]);
        }
        s=end;
      }
      distance+=length;
    }
  }
  edges.kerbs.forEach(line=>trace(line,false));edges.platform.forEach(line=>trace(line,true));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));mesh.receiveShadow=true;return mesh;
}
function lightPools(heads,texture){
  const verts=[],uv=[];
  for(const [x,,z] of heads){
    for(let i=0;i<10;i++)for(let j=0;j<10;j++){
      for(const [col,row] of [[i,j],[i,j+1],[i+1,j],[i+1,j],[i,j+1],[i+1,j+1]]){
        const u=col/10,v=row/10,px=x+(u-.5)*17,pz=z+(v-.5)*19;
        verts.push(px,renderedHeight(px,pz)+.103,pz);uv.push(u,v);
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return new T.Mesh(geo,new T.MeshBasicMaterial({map:texture,color:'#ffcf91',transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
}
export function addExchangeRoute(scene){
  const hardware=new T.Group(),glows=[],heads=[],halo=gleam(),group=new T.Group();
  for(let d=112;d<ridePath.length-79;d+=d<740?30:23){
    const verge=roadside(d,3.25),other=roadside(d,-3.4);
    const foot=canWalk(verge)?verge:other,head=routePoint(d);
    heads.push(streetLamp(hardware,foot,head,glows,halo,d<740?7.0:4.8));
  }
  const arrows={straight:'↑',right:'→',left:'←'};
  for(const m of route.marks){
    if(m.turn==='finish')continue;
    const d=m.at===0?13:Math.max(1,m.at-15);
    const title=m.turn==='straight'&&m.at>0&&m.at<700?m.name:'UBC Exchange';
    roadsideBoard(hardware,d,'UBC  /  '+Math.round((ridePath.length-d)/10)*10+' m',title,arrows[m.turn]);
  }
  // Under the continuous shelters the luminaires are attached to the
  // glulam crossbeams. Drive them from the same two shadow-budgeted slots.
  for(const [u,v] of [[-34,-2],[-19,-2],[-4,-2],[11,-2],[25,-2],[32,-13],[32,-29],[32,-44],[32,-59],[32,-74],[32,-89],...[64,46,28,10,-8,-26].map(x=>[x,32])]){
    const x=.882948*u+.469472*v,z=-.469472*u+.882948*v;
    heads.push([x,ground(x,z)+3.6,z]);
  }
  combine(hardware);
  const pools=lightPools(heads,halo);
  group.add(hardware,pools);scene.add(group);
  const surface=pavement();scene.add(surface);
  const lights=Array.from({length:2},()=>{const l=new T.SpotLight(0xffdcad,0,29,.99,.78,2);scene.add(l,l.target);return l;});
  for(const light of lights)registerStreetLight(scene,light);
  const cycleLight=new T.SpotLight(0xffead0,0,20,.46,.76,2);scene.add(cycleLight,cycleLight.target);
  const sceneLights=[...lights,cycleLight];
  let lastEye=null;
  return (map,eye,night,player)=>{
    const close=atRoute(eye.x,eye.z,260);
    group.visible=!map&&close;surface.visible=map||close;
    // Keep the desktop shader light count stable across district boundaries.
    // Distant lights contribute zero intensity in the early return below.
    for(const light of sceneLights)light.visible=!map&&night>.012&&(group.visible||!globalThis.__ubcMobile);
    if(!group.visible){for(const l of lights)l.intensity=0;cycleLight.intensity=0;lastEye=null;return;}
    if(!lastEye||Math.hypot(eye.x-lastEye.x,eye.z-lastEye.z)>2.8){
      lastEye=eye.clone();
      const nearest=heads.map(p=>({p,d:Math.hypot(eye.x-p[0],eye.z-p[2])})).sort((a,b)=>a.d-b.d);
      lights.forEach((l,i)=>{const [x,y,z]=nearest[i].p;l.position.set(x,y,z);l.target.position.set(x,y-6,z);});
    }
    lights.forEach(l=>l.intensity=night*195);glows.forEach(s=>s.material.opacity=night*.56);pools.material.opacity=.29*night;
    const [x,z]=player.p,fx=Math.sin(player.yaw),fz=Math.cos(player.yaw);
    cycleLight.intensity=!player.ride&&player.mode!=='walk'?night*25:0;
    const car=player.mode==='ferrari',nose=car?2.23:player.mode==='moto'?1.04:.55;
    cycleLight.position.set(x+fx*nose,ground(x,z)+(car?.58:.98),z+fz*nose);
    cycleLight.target.position.set(x+fx*10,ground(x+fx*10,z+fz*10),z+fz*10);
  };
}
