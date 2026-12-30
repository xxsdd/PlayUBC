import {plants as flora,markPlant,plantAt,shrubAt,named} from './plants29.js'
import {bindInstances} from './beds28.js'
import * as T from 'three';
import site from './east-site.json';
import {ground,inside} from './simulation.js';
import aggregate from './thunderbird-aggregate.jpg';

// Rush clumps have bent leaves, round vertical stems and tapering brown seed heads.
function rushGeometry(random){
  const xyz=[],rgb=[];
  function tri(a,b,c,color){
    xyz.push(...a,...b,...c);for(let j=0;j<3;j++)rgb.push(color.r,color.g,color.b);
  }
  function ribbon(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col);}
  for(let blade=0;blade<22;blade++){
    const theta=random()*Math.PI*2,dx=Math.cos(theta),dz=Math.sin(theta);
    const r=.23*Math.sqrt(random()),x=r*dx,z=r*dz,h=.46+random()*.91;
    const bend=.05+random()*.41,wide=.008+random()*.012,lx=-dz,lz=dx;
    const col=new T.Color().setHSL(.176+random()*.066,.27+random()*.18,.19+random()*.15,T.SRGBColorSpace);
    function pair(t){
      const f=bend*t*t,w=wide*(1-.80*t);
      return [[x+dx*f+lx*w,h*t,z+dz*f+lz*w],[x+dx*f-lx*w,h*t,z+dz*f-lz*w]];
    }
    const [a,b]=pair(0),[c,d]=pair(.55),[e,f]=pair(.86);
    ribbon(a,b,d,c,col);ribbon(c,d,f,e,col);tri(e,f,[x+dx*bend,h,z+dz*bend],col);
    if(blade%5===0){
      const stalk=new T.Color(0x98a45d),tip=new T.Color(0x8d714a),y=h*1.10;
      for(const [sx,sz] of [[.012,0],[0,.012]]){
        ribbon([x-sx,0,z-sz],[x+sx,0,z+sz],[x+sx,y,z+sz],[x-sx,y,z-sz],stalk);
        ribbon([x-1.6*sx,y-.12,z-1.6*sz],[x+1.6*sx,y-.12,z+1.6*sz],[x+sx,y+.04,z+sz],[x-sx,y+.04,z-sz],tip);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals();
  return geo;
}

export function eastPlanting(root){
  let seed=604129;
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  const [ox,oz]=site.origin,[c,s]=site.axis;
  const height=(u,v)=>ground(ox+c*u+s*v,oz-s*u+c*v);
  const transform=new T.Object3D();
  function batch(geo,mat,objects,shade){
    const mesh=new T.InstancedMesh(geo,mat,objects.length);
    objects.forEach(([u,v,h,x,y,z,angle,col],i)=>{
      transform.position.set(u,height(u,v)+h,v);transform.scale.set(x,y,z);transform.rotation.y=angle;transform.updateMatrix();
      mesh.setMatrixAt(i,transform.matrix);if(col)mesh.setColorAt(i,col);
    });
    mesh.castShadow=shade;mesh.receiveShadow=true;root.add(mesh);
    if(objects!==stones)bindInstances(mesh,(i,u,v)=>[objects===rushes?flora.rush:flora.grass,ox+c*u+s*v,oz-s*u+c*v,'leaf',i%9===0])
  }
  const stones=[],rushes=[];
  for(let i=0;i<1600;i++){
    const v=-470+random()*32,u=122.9+1.7*Math.sin((v+474)*.098)+.052*(v+474);
    const side=(random()*2-1)*.91;
    const radius=(.055+random()**3*.18)*(Math.abs(side)>.65?1.55:.8);
    const col=new T.Color().setHSL(.05+random()*.10,.018+random()*.095,.42+random()*.34,T.SRGBColorSpace);
    stones.push([u+side,v,.033+radius*.30,radius*(.8+random()*.65),radius*(.53+random()*.40),radius,random()*6.28,col]);
  }
  for(let i=0;i<130;i++){
    const r=.06+random()*.12;
    stones.push([121.75+random()*3.05,-471.9+random()*2.2,.075,r*1.4,r*.68,r,random()*6.28,new T.Color(rngStone())]);
  }
  function rngStone(){return [0x8d8981,0x696e6c,0x868b88,0x93938a][Math.floor(random()*4)];}
  for(let i=0;i<1830;i++){
    const u=120+random()*12,v=-470+random()*32;
    if(!inside([u,v],site.reeds)||inside([u,v],site.stream))continue;
    if(site.seats.some(([x,z,w,d])=>u>x-w*.5-.25&&Math.abs(z-v)<d*.5+.4))continue;
    // Keep the cantilevered fingers clear. Rushes grow in drifts between slabs.
    const row=Math.round((v+468.45)/1.6),slabX=126.85+.75*Math.cos(row*.47);
    if(row>=0&&row<16&&Math.abs(v-(-468.45+row*1.6))<.47&&Math.abs(u-slabX)<2.0)continue;
    const size=.53+.36*random()+.19*Math.sin(v*.48+u*.61);
    rushes.push([u,v,0,size,size*(.94+random()*.35),size,random()*6.28]);
  }
  const rock=new T.IcosahedronGeometry(1,2),pos=rock.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),w=.93+.12*Math.sin(6*x+2*z)*Math.cos(3*y-2*x);
    pos.setXYZ(i,x*w,Math.sign(y)*Math.pow(Math.abs(y),.84)*w,z*w);
  }
  rock.computeVertexNormals();
  const grit=new T.TextureLoader().load(aggregate);grit.wrapS=grit.wrapT=T.RepeatWrapping;grit.repeat.set(2,2);
  const cobble=new T.MeshStandardMaterial({roughness:.92,map:grit});
  cobble.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      'diffuseColor.rgb *= .65+.67*texture2D(map,vMapUv).rrr;');
  };
  batch(rock,cobble,stones,false);
  batch(rushGeometry(random),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),rushes,true);
  // Low-cut grass on the sun lawn. Keep the long inset stepping slabs clear.
  const grass=[],blades=[];
  for(let k=0;k<11;k++){
    const a=random()*Math.PI*2,x=.075*Math.cos(a),z=.075*Math.sin(a),h=.038+.047*random();
    const dx=.006*Math.sin(a),dz=.006*Math.cos(a);
    blades.push(x-dx,0,z+dz,x+dx,0,z-dz,x*1.3,h,z*1.3);
  }
  for(let k=0;k<7500;k++){
    const u=132+random()*30,v=-472+random()*42;
    if(!inside([u,v],site.knoll))continue;
    const row=Math.round((u-135)/2.13),nearStep=row>=0&&row<7&&Math.abs(v+439.7-row*.5)<1.10;
    if(nearStep)continue;
    const size=.58+random()*.65,angle=random()*6.28;
    grass.push([u,v,0,size,size,size,angle,new T.Color().setHSL(.214+random()*.025,.29,.27+random()*.13,T.SRGBColorSpace)]);
  }
  const turf=new T.BufferGeometry();turf.setAttribute('position',new T.Float32BufferAttribute(blades,3));turf.computeVertexNormals();
  batch(turf,new T.MeshLambertMaterial({side:T.DoubleSide}),grass,false);
}

