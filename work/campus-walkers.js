import * as T from 'three';
import {world,ground,footHeight,makePath,pointOn,canWalk} from './simulation.js';
import {line,rows,uv,tables} from './boulevard-plan.js';
import {visitor} from './campus-visitors.js';
import {lightingBudget} from './lighting-budget.js';

const {smoothstep}=T.MathUtils;

// Test the actual footprints along the path. Several map centre lines run
// through the reconstructed facades or an outdoor table at one end.
function lane(path,d){
  const [x,z]=pointOn(path,d),a=pointOn(path,d-.32),b=pointOn(path,d+.32);
  return [x,z,Math.atan2(b[0]-a[0],b[1]-a[1])];
}
function clear(path,width){
  for(let d=.7;d<path.length-.35;d+=.83){
    const [x,z,yaw]=lane(path,d);
    const dx=width*Math.cos(yaw),dz=-width*Math.sin(yaw);
    if(!canWalk([x+dx,z+dz])||!canWalk([x-dx,z-dz]))return false;
  }
  return true;
}
function groups(){
  let seed=157;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const list=[],routes=[];
  for(const [street,width,points] of world.roads){
    if(width>3.2||points.length<2)continue;
    const path=makePath(points);
    if(path.length<16||path.length>136)continue;
    const [x,z]=pointOn(path,path.length/2),[u,v]=uv([x,z]);
    const west=street==='West Mall'&&u< -605&&v> -414&&v<340;
    const near=x*x+z*z<98**2;
    const mall=street==='Main Mall'||street==='University Boulevard';
    routes.push({path,x,z,west,near,mall,sort:random()});
  }
  routes.sort((a,b)=>a.sort-b.sort);
  let nearCount=0,mallCount=0,outerCount=0;
  for(const route of routes){
    const {west,near,mall,path}=route;
    if(!west&&(near?nearCount>=9:mall?mallCount>=18:outerCount>=88))continue;
    if(!clear(path,.16))continue;
    if(!west){if(near)nearCount++;else if(mall)mallCount++;else outerCount++;}
    const count=random()<(west||mall?.51:.22)&&clear(path,.61)?2:1;
    const speed=1.12+random()*.35;
    list.push({...route,count,speed,phase:random()*path.length*2,late:random()<.37});
  }
  // The furnishings are measured in the same frontage frames as shopRow.
  // Seat positions stay aligned when a shop changes width or direction.
  for(const row of rows)for(const unit of row.units){
    if(!['coffee','pizza','pub','ice'].includes(unit.kind))continue;
    const table=tables(unit)[0];
    if(table===undefined)continue;
    const [x,z]=row.at(table,2.74),y=ground(x,z)+.07+.494-.45;
    const late=unit.kind==='pub'||unit.kind==='pizza';
    for(const s of [-1,1]){
      const [x,z]=row.at(table+s*.77,2.74);
      list.push({x,y,z,yaw:row.angle-s*Math.PI/2,mode:'table',late,count:1});
    }
    if(unit.kind==='coffee'||unit.name==='Mercante'){
      for(let j=0;j<3;j++){
        const [x,z]=row.at(unit.mid-.49+j*.10,.96+.92*j);
        if(canWalk([x,z]))list.push({x,y:footHeight(x,z),z,yaw:row.angle+Math.PI-.17+j*.11,mode:'queue',count:1});
      }
    }
  }
  // wmSeat's timber sits 54.6 cm above its foundation. The reference
  // height of a seated visitor is 45 cm above the rig origin.
  function reader(frame,t,d,late=false){
    const [x,z]=frame.at(t,d);
    list.push({x,y:ground(x,z)+.096,z,yaw:frame.angle,mode:'read',late,count:1});
  }
  const edge=(id,i)=>{
    const ring=world.buildings.find(b=>b[6]===id)[3][0];
    return line(uv(ring[i]),uv(ring[i+1]));
  };
  const kenny=edge('VBL10131',10);
  reader(kenny,11,11.2);reader(kenny,39,11.2);
  reader(line([-642,-98],[-642,-109]),.72,.38,true);
  reader(edge('VBL10177',0),3.79,6.6);
  list.forEach((entry,i)=>{entry.id=i;entry.r=entry.path?entry.path.length/2+1:0;});
  return list;
}

// Ease through a half turn at each endpoint. Both students in a pair hold
// their own side of the path, but their footsteps and glances are independent.
function sample(route,t){
  const {path,speed}=route,L=path.length-1.6,span=L/speed,leg=span+1.5;
  const cycle=(t+route.phase)%(2*leg),back=cycle>=leg,m=cycle%leg;
  const d=Math.min(m,span)*speed;
  const [x,z,a]=lane(path,.8+(back?L-d:d));
  const turning=smoothstep(m,span+.15,leg-.18);
  const yaw=a+Math.PI*((back?1:0)+turning);
  const walk=smoothstep(m,0,.29)*(1-smoothstep(m,span-.29,span))+.24*Math.sin(Math.PI*turning);
  const pose=route.pose??={};
  pose.x=x;pose.z=z;pose.a=a;pose.yaw=yaw;pose.walk=walk;
  pose.phase=d*Math.PI/.608+turning*Math.PI*2;
  return pose;
}

export function pedestrians(scene){
  const routes=groups(),nearby=[];
  let active=[],previous=[];
  const pool=Object.create(null),dummy=new T.Object3D();
  // Keep one soft contact under each walker even in deep shade. Daylight
  // shadows still use the actual posed skinned mesh.
  const plane=new T.PlaneGeometry(.94,.68,6,6).rotateX(-Math.PI/2);
  const p=plane.attributes.position,shade=[];
  for(let i=0;i<p.count;i++){
    const r2=(p.getX(i)/.47)**2+(p.getZ(i)/.34)**2;
    shade.push(.035,.028,.022,.42*Math.max(0,1-r2)**2);
  }
  plane.setAttribute('color',new T.Float32BufferAttribute(shade,4));
  const contacts=new T.InstancedMesh(plane,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
  }),24);
  contacts.name='Student ground contacts';contacts.frustumCulled=false;contacts.count=0;scene.add(contacts);
  contacts.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return (t,eye,night=0)=>{
    const eco=lightingBudget.economy,range=eco?57:99,limit=eco?12:24;
    const spare=previous;previous=active;active=spare;
    for(const person of previous)person.group.visible=false;
    active.length=0;nearby.length=0;
    for(const r of routes){
      if(night>.5&&!r.late)continue;
      if(Math.abs(r.x-eye.x)>range+r.r||Math.abs(r.z-eye.z)>range+r.r)continue;
      const v=r.path?sample(r,t):r;
      r.dist=Math.hypot(v.x-eye.x,v.z-eye.z);
      if(r.dist>range)continue;
      nearby.push(r);
    }
    nearby.sort((a,b)=>a.dist-b.dist);
    let count=0,local=0;
    for(const r of nearby){
      if(active.length+r.count>limit)break;
      if(r.dist<21)local+=r.count;
      const v=r.pose??r,seated=r.mode==='table'||r.mode==='read',pair=r.count===2;
      for(let j=0;j<r.count;j++){
        const s=j*2-1,id=r.id+j*3;
        const mode=r.dist>(eco?19:31)?(seated?'seat':'far'):(r.mode??'walk');
        const outfits=pool[mode]??=[],slot=outfits[id%16]??=[];
        let person;
        for(const item of slot)if(!item.group.visible){person=item;break;}
        if(!person){
          person=visitor(id,mode);slot.push(person);
          person.group.name='Campus student · '+mode;
        }
        active.push(person);
        const g=person.group;
        if(!g.parent)scene.add(g);
        const offset=pair?s*.438:0;
        const x=v.x+(pair?offset*Math.cos(v.a):0),z=v.z-(pair?offset*Math.sin(v.a):0);
        const y=r.y??footHeight(x,z);
        const turn=Math.sin(t*1.28+id*2.143);
        const glance=pair?-.53*s*Math.cos(v.yaw-v.a)*smoothstep(turn,-.28,.46):.16*turn;
        g.visible=true;g.position.set(x,y,z);g.rotation.y=v.yaw;
        g.scale.set(1+.041*Math.cos(id),seated?1:1.014+.056*Math.sin(id*1.3),1);
        g.castShadow=r.dist<(eco?16:46);
        person.step(t,v.walk??0,seated?1:0,glance,(v.phase??0)+id);
        if(!seated&&r.dist<33){
          dummy.position.set(x,y+.034,z);dummy.rotation.y=v.yaw;dummy.updateMatrix();
          contacts.setMatrixAt(count++,dummy.matrix);
        }
      }
    }
    // Invisible children still receive a recursive matrix update in Three.
    // Park idle skeletons outside the scene until a matching visitor returns.
    for(const {group} of previous)if(!group.visible)scene.remove(group);
    contacts.count=count;
    if(count)contacts.instanceMatrix.needsUpdate=true;
    return local;
  };
}
