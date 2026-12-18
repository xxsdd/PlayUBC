import {pedestrian as figure} from './campus-avatar.js';
export {figure};
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {world,ground,makePath,pointOn,canWalk,busAt,fleet} from './simulation.js';
import {box,lettering,material,rng} from './landscape.js';
const palette={shell:0xe4e5df,blue:0x254453,teal:0x39a39d,ink:0x243237,tire:0x272b2b,metal:0xaab0a8,yellow:0xe0ad4d,seat:0x335d68,skin:0xb78261};
const mat=Object.fromEntries(Object.entries(palette).map(([k,v])=>[k,material(v)]));
const glass=new T.MeshStandardMaterial({color:0x87b5bc,transparent:true,opacity:.24,roughness:.18,metalness:.10,side:T.DoubleSide,depthWrite:false});
function cub(p,d,x,y,z,m){return box(p,d,[x,y,z],m);}
function wheel(p,x,y,z,r){
  const g=new T.Mesh(new T.CylinderGeometry(r,r,.26,16),mat.tire);g.rotation.z=Math.PI/2;g.position.set(x,y,z);p.add(g);
  const cap=new T.Mesh(new T.CylinderGeometry(r*.52,r*.52,.275,12),mat.metal);cap.rotation.z=Math.PI/2;cap.position.copy(g.position);p.add(cap);
}
function combine(group){
  group.updateMatrixWorld(true);const groups=new Map();
  for(const obj of [...group.children]){
    if(!obj.isMesh)continue;obj.updateMatrix();const g=obj.geometry.clone().applyMatrix4(obj.matrix);
    const list=groups.get(obj.material)||[];list.push(g.index?g.toNonIndexed():g);groups.set(obj.material,list);
    group.remove(obj);
  }
  for(const [m,geos] of groups){group.add(new T.Mesh(mergeGeometries(geos),m));for(const g of geos)g.dispose();}
}
function chair(g,x,y,z){
  cub(g,[.43,.12,.42],x,y+.44,z,mat.seat);cub(g,[.43,.5,.10],x,y+.66,z-.19,mat.seat);
  cub(g,[.07,.43,.07],x,y+.22,z,mat.metal);
}
// Soft contact at pavement level. The moving grid follows the same
// elevation samples as the wheels, including where the apron changes grade.
function vehicleContact(parent){
  const g=new T.PlaneGeometry(4.5,13.8,4,10).rotateX(-Math.PI/2);
  const m=new T.MeshBasicMaterial({color:0x111318,transparent:true,depthWrite:false});
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 planeUv;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n planeUv=uv;');
    s.fragmentShader='varying vec2 planeUv;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 d=abs(planeUv-.5)*vec2(4.5,13.8);
      vec2 edges=smoothstep(vec2(.76,4.73),vec2(2.2,6.87),d);
      float wheel=1.-smoothstep(.10,.81,length(d-vec2(1.14,3.22)));
      diffuseColor.a=(1.-edges.x)*(1.-edges.y)*.54+wheel*.42;
      #include <opaque_fragment>
    `);
  };
  const shadow=new T.Mesh(g,m);
  shadow.userData.noAutoCast=true;parent.add(shadow);
  const pos=g.attributes.position;
  let px=Infinity,pz=Infinity,lastYaw=0;
  return ({p:[x,z],yaw})=>{
    const within=x>-85&&x<112&&z>-200&&z<81;
    shadow.visible=within;
    if(!within||Math.hypot(px-x,pz-z)<.09&&Math.abs(yaw-lastYaw)<.01)return;
    px=x;pz=z;lastYaw=yaw;
    const c=Math.cos(yaw),s=Math.sin(yaw),y0=ground(x,z);
    for(let i=0;i<pos.count;i++){
      const a=pos.getX(i),b=pos.getZ(i);
      pos.setY(i,ground(x+c*a+s*b,z-s*a+c*b)-y0+.158);
    }
    pos.needsUpdate=true;
  };
}
export function vehicleModel(spec){
  const root=new T.Group(),body=new T.Group();root.add(body);const upper=spec.double,h=upper?4.24:3.12;
  const cobalt=material(0x174a9c),rubber=material(0x121a24),silver=material(0x9ea8ad),gold=material(0xf0b637);
  const lamps=new T.MeshBasicMaterial({color:0xffedcc}),red=material(0xa62922);
  const part=(x,y,z,w,d,l,m)=>cub(body,[w,d,l],x,y,z,m);
  const bar=(a,b,w,m)=>{
    const v=new T.Vector3(...b).sub(new T.Vector3(...a));
    const p=cub(body,[w,v.length(),w],...a.map((n,i)=>(n+b[i])*.5),m);
    p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  };
  // Low floor with rooftop equipment, ribbed air intake and a dark window belt.
  part(0,h+.16,-1.84,1.91,.2,4.94,silver);
  part(0,h+.282,-1.86,1.8,.065,4.73,mat.shell);
  for(let i=0;i<13;i++)part(0,h+.32,-3.89+i*.13,1.58,.025,.06,mat.ink);
  cub(body,[2.48,.35,11.2],0,.63,0,mat.blue);cub(body,[2.50,.18,11.1],0,.85,0,mat.shell);
  cub(body,[2.52,.14,11.32],0,h,0,mat.shell);
  for(const x of [-1.23,1.23]){
    const s=Math.sign(x);
    if(!upper)part(x,2.891,0,.09,.271,11.12,rubber);
    part(x,h-.12,0,.091,.18,11.12,mat.ink);
    part(x,.927,0,.10,.077,11.24,cobalt);
    for(const [z,len] of (x<0?[[-.97,8.96],[5.38,.46]]:[[0,11.22]])){
      part(x,1.157,z,.09,.38,len,silver);
      part(x,1.412,z,.10,.13,len,rubber);
      part(s*1.284,1.30,z,.022,.069,len,gold);
      part(s*1.253,.663,z,.053,.414,len,cobalt);
      part(s*1.28,.496,z,.018,.055,len,mat.ink);
    }
    for(const z of [-5.25,-3.96,-2.48,-1.22,.04,1.3,2.55]){
      part(s*1.284,.88,z,.017,.745,.025,mat.ink);
      part(s*1.293,.598,z+.12,.023,.068,.139,gold);
    }
    for(let i=0;i<9;i++)part(s*1.292,1.71+i*.088,-4.96,.04,.051,.82,rubber);
    part(s*1.263,2.38,x<0?-1:0,.035,.052,x<0?8.9:10.94,mat.ink);
    cub(body,[.07,.15,11.2],x,2.68,0,mat.ink);
    if(upper)cub(body,[.10,.26,11.24],x,2.87,0,mat.shell);
    for(let z=-5.3;z<5.56;z+=1.32){
      if(x<0&&z>3.25&&z<5.15)continue;
      cub(body,[.09,1.16,.068],x,2.04,z,mat.ink);
    }
    cub(body,[.04,1.08,x<0?8.9:10.94],x,2.05,x<0?-1:0,glass);
    if(upper){
      cub(body,[.045,.97,10.98],x,3.55,0,glass);
      for(let z=-5.4;z<5.6;z+=1.28)cub(body,[.10,1.04,.07],x,3.55,z,mat.ink);
    }
    for(const z of [3.3,-3.2,...(upper?[-4.45]:[])]){
      wheel(body,x,.57,z,.53);
      const hub=(d,y,offset,r,m)=>{
        const disc=new T.Mesh(new T.CylinderGeometry(r,r,.025,r>.1?20:6),m);
        disc.rotation.z=Math.PI/2;disc.position.set(s*d,.57+y,z+offset);body.add(disc);
      };
      hub(1.382,0,0,.324,silver);hub(1.396,0,0,.237,rubber);hub(1.41,0,0,.147,mat.metal);
      for(let i=0;i<8;i++)hub(1.412,.189*Math.sin(i*Math.PI/4),.189*Math.cos(i*Math.PI/4),.027,mat.metal);
    }
    for(const z of [-5.47,5.47])cub(body,[.10,h-1,.11],x,(h+1)/2,z,mat.ink);
  }
  part(0,1.265,5.58,2.52,.56,.14,rubber);
  part(0,.868,5.58,2.5,.396,.17,cobalt);
  part(0,.586,5.67,2.53,.205,.227,rubber);
  part(0,.535,5.795,2.44,.045,.038,mat.ink);
  part(.78,.586,5.798,.308,.13,.034,mat.shell);
  part(0,1.56,5.557,2.48,.072,.119,mat.ink);
  cub(body,[2.34,1.18,.04],0,2.13,5.52,glass);cub(body,[.046,1.22,.05],0,2.1,5.55,mat.ink);
  cub(body,[2.48,.36,.13],0,2.79,5.54,mat.ink);
  part(0,3.01,5.54,2.48,.08,.132,rubber);
  part(0,2.645,-5.57,2.45,.705,.132,rubber);
  for(let k=0;k<5;k++)part(0,2.398+k*.117,-5.648,1.86,.043,.045,silver);
  if(upper){
    part(0,3.54,-5.533,2.35,1.086,.041,glass);
    part(0,3.55,-5.568,.056,1.112,.062,rubber);
    part(0,4.12,-5.56,2.48,.106,.113,mat.ink);
    part(0,4.144,5.56,2.48,.081,.113,mat.ink);
  }
  if(upper){cub(body,[2.28,1.07,.045],0,3.58,5.52,glass);cub(body,[.055,1.11,.06],0,3.56,5.56,mat.ink);}
  cub(body,[2.44,1.5,.14],0,1.55,-5.56,mat.shell);cub(body,[2.16,.88,.035],0,2.12,-5.65,glass);
  for(const s of [-1,1]){
    const x=s*.98;
    part(x,1.1,-5.68,.13,.24,.06,red);
    part(x,.925,5.69,.484,.155,.052,mat.ink);
    for(const off of [-.14,0,.14])part(x+s*off,.927,5.733,.089,.083,.043,off>.1?gold:lamps);
    bar([0,1.053,5.69],[s*1.24,1.18,5.69],.065,gold);
    // Swept wiper arms sit outside the glass, below the driver's eye line.
    bar([s*.611,1.484,5.692],[s*.106,1.895,5.671],.027,rubber);
    bar([s*.106,1.64,5.668],[s*.142,2.394,5.668],.034,rubber);
    bar([s*1.16,2.777,5.489],[s*1.48,2.64,5.752],.055,rubber);
    bar([s*1.48,2.64,5.752],[s*1.48,2.325,5.752],.048,rubber);
    part(s*1.48,2.316,5.777,.204,.35,.123,rubber);
    part(s*1.48,2.316,5.706,.17,.294,.033,silver);
    for(const j of [.23,1.056])part(s*j,h-.015,5.668,.117,.059,.043,gold);
    // Folded bicycle carrier. The hoses and rails stay off the front panels.
    bar([s*.302,.57,5.853],[s*.42,1.127,5.853],.043,mat.ink);
    bar([s*.41,1.126,5.854],[s*.996,1.31,5.805],.036,silver);
    part(s*.282,.587,5.804,.093,.121,.199,rubber);
  }
  for(const y of [.649,.803,1.13])part(0,y,5.866,.829,.036,.055,silver);
  part(0,1.084,5.899,.043,.431,.044,rubber);
  part(0,1.31,5.899,.205,.043,.046,gold);
  for(const floor of upper?[.92,2.87]:[.92]){
    if(floor>2)cub(body,[2.40,.10,10.95],0,floor,0,mat.blue);
    for(let z=-4.75;z<=4.5;z+=.93)for(const x of [-.89,-.44,.45,.90]){
      if(z>2.4&&floor<2||upper&&x<0&&z<-2.7)continue;
      chair(body,x,floor,z);
    }
  }
  cub(body,[.7,.38,.52],.73,1.32,4.98,mat.ink);chair(body,.73,.92,4.25);
  if(upper)for(let i=0;i<9;i++)cub(body,[.61,.13,.23],-.78,1.01+i*.213,-4.8+i*.22,mat.yellow);
  cub(body,[.055,1.5,.055],-.67,1.63,3.56,mat.yellow);
  cub(body,[.22,.31,.20],-.67,1.65,3.55,mat.ink);
  const reader=cub(root,[.13,.10,.03],-.67,1.70,3.67,material(0x73b9a0));
  // Bake the solid colours into one draw per shell. Glass, LEDs and the
  // moving door leaves retain separate material and transform state.
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.15});
  for(const m of body.children){
    if(m.material===glass||m.material===lamps)continue;
    const a=new Float32Array(m.geometry.attributes.position.count*3);
    for(let j=0;j<a.length;j+=3)m.material.color.toArray(a,j);
    m.geometry.setAttribute('color',new T.BufferAttribute(a,3));m.material=paint;
  }
  combine(body);
  const contact=vehicleContact(root);
  const doors=[];
  for(const z of [3.91,4.55]){
    const panel=new T.Group();cub(panel,[.065,1.76,.55],0,1.72,0,glass);cub(panel,[.07,.83,.045],0,1.32,.24,mat.yellow);cub(panel,[.07,1.78,.045],0,1.72,-.26,mat.ink);
    panel.position.set(-1.255,0,z);root.add(panel);doors.push(panel);
  }
  const signs=world.routes.map(r=>lettering(upper?'CAMPUS TOUR':r.name.toUpperCase(),{worldWidth:2.26,worldHeight:.31,font:'bold 67px monospace',fg:'#ffb568',bg:'#15181c'}));
  for(const s of signs){s.position.set(0,2.8,5.62);root.add(s);}
  const side=lettering(upper?'UBC CAMPUS TOUR':'68   UBC  /  WESBROOK',{worldWidth:2.92,worldHeight:.31,font:'bold 47px monospace'});side.rotation.y=-Math.PI/2;side.position.set(-1.295,2.79,2.63);root.add(side);
  return {root,reader,update(b){
    root.position.set(b.p[0],ground(...b.p),b.p[1]);root.rotation.y=b.yaw;contact(b);
    doors.forEach((p,i)=>{p.position.z=(i?4.55:3.91)+(b.stop?(i?.47:-.47):0);});
    signs.forEach((s,i)=>s.visible=b.leg.name===world.routes[i].name);
  }};
}
export function stopsModel(scene){
  const fixed=new T.Group(),labels=[];
  for(const route of world.routes)for(const s of route.stops){
    const [x,z]=s.p;const y=ground(x,z);cub(fixed,[.09,3.21,.09],x,y+1.61,z,mat.metal);
    const sign=lettering('68   '+s.id,{worldWidth:.77,worldHeight:.47,width:256,height:128,font:'bold 46px Arial',bg:'#e8e6d6',fg:'#174654'});
    sign.position.set(x,y+2.98,z);scene.add(sign);labels.push(sign);
  }
  combine(fixed);scene.add(fixed);
  return labels;
}
export function pedestrians(scene){
  const random=rng(67);
  const options=world.roads.filter(r=>r[1]<=4.4&&r[2].length>=2).map(r=>makePath(r[2])).filter(p=>p.length>=14&&canWalk(pointOn(p,p.length/2)));
  const near=options.filter(p=>Math.hypot(...p.points[0])<110);
  const people=Array.from({length:65},(_,i)=>{
    const list=i<12?near:options,route=list[Math.floor(random()*list.length)],person=figure([0x9c7654,0x435d70,0xb2714d,0x60795f,0xe1ac68][i%5]);
    scene.add(person.group);return {route,person,offset:random()*route.length,speed:1+random()*.65};
  });
  return (t,eye)=>{for(const {route,person,offset,speed} of people){
    const d=(t*speed+offset)%(route.length*2),forward=d<route.length,along=forward?d:2*route.length-d,p=pointOn(route,along);
    const g=person.group;g.visible=Math.hypot(p[0]-eye.x,p[1]-eye.z)<135;if(!g.visible)continue;
    const q=pointOn(route,along+(forward?.25:-.25));g.position.set(p[0],ground(...p),p[1]);g.rotation.y=Math.atan2(q[0]-p[0],q[1]-p[1]);person.step(t*speed*4+offset);
  }};
}

