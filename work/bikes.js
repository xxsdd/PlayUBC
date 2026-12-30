import {handlebarHands} from './handlebar-hands.js';
import {furniture} from './street-furniture.js';
import {student,crankRadius} from './campus-avatar.js';
import {updateCycleLamp} from './cycle-light.js';
import * as T from 'three';
import {support} from './finish-contact.js';
import {horseMotion} from './horse-motion.mjs';
import {horseRig} from './horse-rig.js';
import {rideRoom} from './simulation.js';
import {walks} from './boulevard-buildings.js';
import {clearTrunks} from './plants29.js';
import {advanceBicycle} from './bicycle-motion.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {world,footHeight as ground} from './simulation.js';
import {material,box} from './landscape.js';
const orange=material(0xba6946),rubber=material(0x263232),silver=material(0xb1b8b6),dark=material(0x47514d);
function tube(g,start,end,r,m){
  const a=new T.Vector3(...start),b=new T.Vector3(...end),delta=b.clone().sub(a);
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,delta.length(),7),m);
  mesh.position.copy(a).lerp(b,.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());g.add(mesh);
}
function spokes(){
  const parts=new T.Group();
  for(let i=0;i<8;i++){
    const a=Math.PI*i/8,y=Math.sin(a)*.3,z=Math.cos(a)*.3;
    tube(parts,[0,y,z],[0,-y,-z],.0038,silver);
  }
  tube(parts,[-.052,0,0],[.052,0,0],.031,silver);
  box(parts,[.017,.018,.077],[0,.227,0],silver);
  return new T.Mesh(mergeGeometries(parts.children.map(m=>{
    m.updateMatrix();return m.geometry.applyMatrix4(m.matrix);
  })),silver);
}
function model(){
  const g=new T.Group(),frame=orange;
  for(const z of [-.64,.68]){
    const rim=new T.Mesh(new T.TorusGeometry(.328,.033,6,26),rubber);rim.rotation.y=Math.PI/2;rim.position.set(0,.36,z);g.add(rim);
    const metal=new T.Mesh(new T.TorusGeometry(.30,.011,4,24),silver);metal.rotation.y=Math.PI/2;metal.position.copy(rim.position);g.add(metal);
  }
  for(const [a,b,r,m] of [
    [[0,.37,-.64],[0,.31,-.03],.035,frame],[[0,.37,-.64],[0,.84,-.22],.035,frame],
    [[0,.31,-.03],[0,.88,-.22],.037,frame],[[0,.34,-.01],[0,.88,.47],.042,frame],
    [[0,.79,-.18],[0,.92,.47],.031,frame],[[0,.36,.68],[0,.92,.47],.036,silver],
    [[0,.89,.46],[0,1.12,.35],.028,silver],[[-.32,1.12,.29],[.32,1.12,.29],.025,silver],
    [[-.37,1.12,.26],[-.23,1.12,.29],.036,rubber],[[.23,1.12,.29],[.37,1.12,.26],.036,rubber]]){
    tube(g,a,b,r,m);
  }
  const saddle=new T.Mesh(new T.SphereGeometry(1,20,10),rubber);
  saddle.scale.set(.112,.039,.163);saddle.position.set(0,.957,-.23);g.add(saddle);
  tube(g,[0,1.005,.407],[0,1.005,.495],.022,dark);
  for(const s of [-1,1]){
    tube(g,[s*.22,1.122,.29],[s*.22,1.101,.333],.016,dark);
    tube(g,[s*.22,1.101,.333],[s*.33,1.092,.32],.008,dark);
    const cable=new T.CatmullRomCurve3([
      new T.Vector3(s*.22,1.102,.327),new T.Vector3(s*.166,1.062,.47),
      new T.Vector3(s*.090,.942,.519),new T.Vector3(s*.029,.869,.465)]);
    g.add(new T.Mesh(new T.TubeGeometry(cable,12,.0042,5,false),rubber));
  }

  const hub=new T.Mesh(new T.CylinderGeometry(.085,.085,.185,20),dark);
  hub.position.set(0,.31,-.03);hub.rotation.z=Math.PI/2;g.add(hub);
  tube(g,[0,.86,-.21],[0,.965,-.239],.027,silver);
  tube(g,[0,1.12,.35],[0,1.12,.29],.024,silver);
  for(const side of [-1,1])tube(g,[.068,.36+side*.038,-.64],[.068,.31+side*.079,-.03],.008,dark);
  const groups=new Map();for(const m of g.children){m.updateMatrix();const geom=m.geometry.clone().applyMatrix4(m.matrix);const parts=groups.get(m.material)||[];parts.push(geom.index?geom.toNonIndexed():geom);groups.set(m.material,parts);}
  const out=new T.Group();for(const [mat,parts] of groups)out.add(new T.Mesh(mergeGeometries(parts),mat));return out;
}
export function bikeSystem(scene){
  const regular=model();scene.add(regular);regular.visible=false;
  const cyclist=student(true),rider=cyclist.group;scene.add(rider);let pedal=0;
  const lens=new T.MeshStandardMaterial({color:0xb42217,emissive:0xff3923,emissiveIntensity:0});
  const white=new T.MeshStandardMaterial({color:0xc7d1c8,emissive:0xf1f8ff,emissiveIntensity:0});
  {const frame=regular;
    for(const [r,d,z,material] of [[.052,.092,.532,rubber],[.049,.013,.58,silver],[.039,.008,.588,white]]){
      const housing=new T.Mesh(new T.CylinderGeometry(r,r,d,24),material);
      housing.position.set(0,1.003,z);housing.rotation.x=Math.PI/2+.105;frame.add(housing);
    }
    box(frame,[.094,.062,.061],[0,.893,-.287],rubber);
    box(frame,[.073,.036,.014],[0,.895,-.324],lens);
  }
  const wheels=[spokes()];wheels.push(wheels[0].clone());
  wheels[0].position.set(0,.36,-.64);wheels[1].position.set(0,.36,.68);
  const crank=new T.Group(),platforms=[];crank.position.set(0,.31,-.03);
  for(const s of [-1,1]){
    tube(crank,[s*.095,0,0],[s*.102,0,-s*crankRadius],.015,silver);
    platforms.push(box(crank,[.105,.022,.095],[s*.139,0,-s*crankRadius],dark));
  }
  const parking=furniture(scene,regular,crank,wheels,orange);
  const docks=world.docks.map((dock,i)=>{
    const group=new T.Group();group.position.set(dock.p[0],ground(...dock.p),dock.p[1]);group.rotation.y=.43+(i%3)*.83;
    for(let j=0;j<4;j++){const b=regular.clone();b.add(crank.clone(),...wheels.map(w=>w.clone()));b.visible=true;b.position.x=(j-1.5)*.82;group.add(b);box(group,[.12,.64,.16],[(j-1.5)*.82,.32,.73],silver);}
    scene.add(group);return group;
  });
  for(const moving of [regular,rider,crank,...wheels]){
    moving.traverse(mesh=>{if(mesh.isMesh){mesh.castShadow=true;mesh.receiveShadow=true;}});
  }
  const hands=handlebarHands();regular.add(hands);
  let lean=0,effort=0,drive=null,lastMode=null,transfer=null;
  const duration=.48,axisYaw=new T.Quaternion(),vertical=new T.Vector3(0,1,0);
  const horse=horseMotion(rideRoom,support,clearTrunks,(a,b)=>walks.canStep(a,b,ground));let mount;
  return {horse,peerBike(){
    // Share geometry and materials, never the local rider's hands or lights' controls.
    const bike=regular.clone(false);
      // The peer root already supplies the world transform, even after a local ride.
      bike.position.set(0,0,0);
      bike.quaternion.identity();
    for(const part of regular.children)if(part!==hands&&part!==crank&&!wheels.includes(part))bike.add(part.clone());
    const pedals=crank.clone(),rims=wheels.map(w=>w.clone());
    bike.add(pedals,...rims);
    return {bike,spin(angle){
      pedals.rotation.x=-angle;
      for(const wheel of rims)wheel.rotation.x=-angle*2.4;
    }};
  },update(player,dt,throttle,turn,sprint){
    const riding=advanceBicycle(player,dt,throttle,turn,sprint,horse);
    if(player.mode==='horse'){drive=null;effort=lean=0;return true;}
    // These values animate the rig only. Steering, acceleration and collision
    // continue to be integrated exclusively by advanceBicycle.
    if(riding){
      drive=throttle>0;
      effort=T.MathUtils.damp(effort,drive?(sprint?1:.45):0,7,dt);
      lean=T.MathUtils.damp(lean,-turn*Math.min(.17,player.speed*.025),8,dt);
    }else{drive=null;effort=0;lean=0;}
    return riding;
  },draw(player,map,thirdPerson,dt,night=0,walker=null){
    lens.emissiveIntensity=night*1.45;
    white.emissiveIntensity=night*1.40;
    updateCycleLamp(player,map,night);
    parking(player.p,map);
    const x=player.p[0],z=player.p[1];for(const dock of docks)dock.visible=!map&&Math.hypot(x-dock.position.x,z-dock.position.z)<160;
    if(mount)mount.root.visible=false;
    if(player.mode==='horse'&&!player.ride){
      if(!mount){mount=horseRig(support);scene.add(mount.root);}
      regular.visible=hands.visible=false;transfer=lastMode=null;
      rider.visible=thirdPerson&&!map;mount.root.visible=!map;
      if(rider.parent!==mount.seat){
        mount.seat.add(rider);rider.position.set(0,0,0);rider.quaternion.identity();mount.reset();
      }
      if(!map)mount.draw(player,horse,cyclist);
      return;
    }
    if(mount&&rider.parent===mount.seat){scene.add(rider);rider.visible=false;}
    if(player.mode!=='walk'&&player.mode!=='bike'){
      regular.visible=rider.visible=false;lastMode=transfer=null;return;
    }
    const walk=player.mode==='walk';
    const canBlend=walker&&thirdPerson&&!map&&!player.ride&&(!walk||walker.group.visible);
    if(!canBlend)transfer=null;
    else if(lastMode&&lastMode!==player.mode){
      if(walk||lastMode==='walk'){
        const start=transfer?transfer.seat:(walk?1:0);
        transfer={x,z,yaw:player.yaw,bike:walk?lastMode:player.mode,start,seat:start,elapsed:0};
      }else transfer=null;
    }
    lastMode=map||player.ride?null:player.mode;
    if(transfer){
      transfer.elapsed+=dt;
      if(transfer.elapsed>=duration||Math.hypot(x-transfer.x,z-transfer.z)>2.8)transfer=null;
      else transfer.seat=T.MathUtils.lerp(transfer.start,walk?0:1,T.MathUtils.smoothstep(transfer.elapsed,0,duration));
    }
    hands.visible=!thirdPerson&&!walk&&!map&&!player.ride;
    {const name='bike',obj=regular;
      const leaving=walk&&transfer?.bike===name;
      obj.visible=!map&&!player.ride&&(player.mode===name||leaving);
      if(obj.visible){
        if(crank.parent!==obj)obj.add(crank,...wheels);
        const speed=leaving?0:player.speed;
        for(const wheel of wheels)wheel.rotation.x=(wheel.rotation.x+speed*dt/.36)%(Math.PI*2);
        // The freewheel keeps rolling even after the rider stops pedalling.
        if(drive!==false)pedal=(pedal-speed*dt*1.15)%(Math.PI*2);
        crank.rotation.x=-pedal;
        for(const platform of platforms)platform.rotation.x=pedal;
        const yaw=leaving?transfer.yaw:player.yaw;
        const sin=Math.sin(yaw),cos=Math.cos(yaw);
        const slack=transfer?1-transfer.seat:0;
        const bx=leaving?transfer.x:x,bz=leaving?transfer.z:z;
        const back=support(bx-.64*sin,bz-.64*cos),front=support(bx+.68*sin,bz+.68*cos);
        obj.position.set(bx,back+(front-back)*.64/1.32+(leaving?0:player.jumpHeight||0),bz);
        obj.rotation.set(Math.atan2(back-front,1.32),yaw,lean-slack*.27,'YXZ');
      }
    }
    rider.visible=thirdPerson&&!map&&!player.ride&&!walk;
    if(rider.visible){
      rider.position.copy(crank.parent.position);rider.quaternion.copy(crank.parent.quaternion);
      if(transfer)rider.quaternion.slerp(axisYaw.setFromAxisAngle(vertical,player.yaw),1-transfer.seat);
      cyclist.transfer(pedal,transfer?transfer.seat:1,effort,-lean);
    }else if(transfer)walker.transfer(pedal,transfer.seat,0,0);
  }};
}
