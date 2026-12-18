import * as T from 'three';
import {world,ground,bounds,busAt,fleet,clamp} from './simulation.js';
import {box,lettering,canvasTexture,material} from './landscape.js';
import {figure} from './transit.js';

export function details(scene){
  const sky=new T.Mesh(new T.SphereGeometry(6800,36,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
    vertexShader:'varying vec3 dir;void main(){ dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec3 dir;void main(){vec3 n=normalize(dir);float t=pow(max(0.,n.y),.48);vec3 color=mix(vec3(.73,.83,.84),vec3(.26,.53,.70),t);float glow=pow(max(0.,dot(n,normalize(vec3(-.48,.71,.37)))),28.);gl_FragColor=vec4(color+vec3(.15,.12,.07)*glow,1.);}' }));sky.renderOrder=-4;scene.add(sky);
  const targets=new Set(['Irving K. Barber Learning Centre','Walter C. Koerner Library','Wesbrook Community Centre','UBC Farm - Farm Centre']);
  for(const b of world.buildings){
    const [name,h,,rs]=b,r=rs[0],[xmin,zmin,xmax,zmax]=bounds(r),base=ground((xmin+xmax)/2,(zmin+zmax)/2);
    if(!targets.has(name))continue;
    const edges=r.map((a,j)=>[a,r[(j+1)%r.length]]).sort((a,b)=>Math.hypot(b[0][0]-b[1][0],b[0][1]-b[1][1])-Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]));
    const [a,e]=edges[0],dx=e[0]-a[0],dz=e[1]-a[1],len=Math.hypot(dx,dz);if(len<8)continue;
    const signs=[1,-1];
    for(const side of signs){
      const x=(a[0]+e[0])/2-dz/len*.15*side,z=(a[1]+e[1])/2+dx/len*.15*side;
      const sign=lettering(name,{worldWidth:Math.min(11,len*.75),worldHeight:.8,font:'bold 54px Arial',bg:'#334c4c',fg:'#f4efdd'});
      sign.position.set(x,ground(x,z)+3.55,z);sign.rotation.y=Math.atan2(-dz*side,dx*side);scene.add(sign);
    }
  }
  return sky;
}
export function waitingPassengers(scene){
  const group=new T.Group();const riders=Array.from({length:5},(_,i)=>figure([0xad724e,0x52697d,0xb3945b,0x734e53,0x607f68][i]));
  // Offsets are measured along and across the waiting area, away from the bus lane.
  const line=[[2.36,2.92,1.04,.21],[3.37,3.21,.96,-.13],[4.62,3.04,1.09,.44],
              [5.73,3.59,.93,-.35],[6.56,2.91,1.01,.12]];
  riders.forEach((r,i)=>{r.group.scale.setScalar(line[i][2]);group.add(r.group)});scene.add(group);
  const stand=busAt(fleet[0],0),forward=stand.forward,right=stand.right;
  return function update(time,buses,eye){
    group.visible=Math.hypot(eye.x-stand.door[0],eye.z-stand.door[1])<150;if(!group.visible)return;
    const service=buses.find(b=>b.stop?.id===stand.stop.id);
    riders.forEach((f,i)=>{
      const [along,across,,turn]=line[i];
      const queue=[stand.door[0]+right[0]*across-forward[0]*along,stand.door[1]+right[1]*across-forward[1]*along];
      const walk=service?clamp((32-service.remain-4-i*2.35)/2.3,0,1):0;
      f.group.visible=walk<1;const x=queue[0]+((service?.door[0]??0)-queue[0])*walk,z=queue[1]+((service?.door[1]??0)-queue[1])*walk;
      const waiting=1-clamp(walk*6,0,1);
      const sway=Math.sin(time*1.23+i*2.19);
      const heading=Math.atan2(-right[0],-right[1]);
      const faceDoor=Math.atan2((service?.door[0]??0)-queue[0],(service?.door[1]??0)-queue[1])-heading;
      f.group.position.set(x,ground(x,z),z);
      f.group.rotation.y=heading+waiting*(turn+.047*sway)+(1-waiting)*Math.atan2(Math.sin(faceDoor),Math.cos(faceDoor));
      f.step(walk>0?time*4+i:.15*sway);
    });
  };
}

