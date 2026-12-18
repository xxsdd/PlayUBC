import * as T from 'three';
import {student} from './campus-avatar.js';
import {validate} from './pack-schema.mjs';
import {position} from './pack-position.js';

const palette={ginger:0xe47b30,ocean:0x277099,sage:0x348675,plum:0x794669,gold:0xffbd37,charcoal:0x252630,ivory:0xffefcc,brick:0xac4338};
const geometries={},materials={};
function shape(parent,type,color,x,y,z,w,h,d){
  const geom=geometries[type]??=(type==='ball'?new T.SphereGeometry(.5,18,12):
    type==='column'?new T.CylinderGeometry(.5,.5,1,18):type==='cone'?new T.ConeGeometry(.5,1,12):new T.BoxGeometry());
  const material=materials[color]??=new T.MeshStandardMaterial({color:palette[color]??color,roughness:.68});
  const mesh=new T.Mesh(geom,material);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);
  mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function cat(root,c){
  const head=new T.Group(),tail=new T.Group();root.add(head,tail);
  head.position.set(0,.56,.084);tail.position.set(.09,.09,-.14);
  const ball=(g,color,...args)=>shape(g,'ball',color,...args);
  const cream=0xffedce,ink=0x281e22;
  ball(root,c,0,.27,-.035,.41,.52,.43);
  ball(root,cream,0,.25,.112,.246,.397,.16);
  for(let i=0;i<8;i++){
    const a=i*.24;
    ball(tail,i===7?cream:i%3===1?0x963e24:c,.29*Math.sin(a),.015+.11*Math.pow(i/7,4),.25*(1-Math.cos(a)),.102,.106,.11);
  }
  shape(root,'column','sage',0,.435,.045,.332,.069,.31);
  ball(root,'gold',0,.397,.204,.066,.077,.034);
  ball(head,c,0,0,0,.5,.406,.416);
  for(const s of [-1,1]){
    ball(root,c,s*.096,.182,.12,.126,.31,.129);
    ball(root,cream,s*.1,.052,.173,.14,.102,.17);
    shape(head,'cone',c,s*.161,.162,0,.18,.22,.168).rotation.z=-s*.25;
    shape(head,'cone',0xeb9380,s*.165,.168,.042,.117,.159,.105).rotation.z=-s*.25;
    ball(head,cream,s*.048,-.057,.174,.151,.119,.093);
    ball(head,ink,s*.102,.018,.185,.066,.081,.042);
    ball(head,0xffffff,s*.102-.008,.035,.204,.018,.02,.012);
    for(let i=0;i<2;i++)ball(head,cream,s*.165,-.05-i*.03,.193,.16,.006,.005).rotation.z=s*(.09-i*.2);
  }
  for(let i=-1;i<2;i++)ball(head,0x9a4928,i*.049,.147,.13,.026,.118,.03).rotation.x=-.86;
  ball(head,0xb75a50,0,-.032,.218,.051,.034,.025);
  const heart=new T.Group();root.add(heart);
  for(const s of [-1,1])ball(heart,0xed495a,s*.035,0,0,.098,.158,.052).rotation.z=-s*.69;
  return (t,near,age)=>{
    tail.rotation.y=.34*Math.sin(t*2);
    head.rotation.z=.04*Math.sin(t*1.6)+(near?.19:0)+Math.max(0,1-age)*Math.sin(age*15)*.16;
    head.rotation.x=near?-.28:-.12;
    heart.visible=age<1.8;heart.position.y=.94+age*.17;heart.scale.setScalar(Math.max(0,Math.sin(Math.min(age,1.8)*Math.PI/1.8))*1.3);
  };
}
function fixture(root,p){
  const c=p.color;
  const part=(s,k,...a)=>shape(root,s,k,...a);
  for(const [s,xyz,size,color] of p.parts)part(s,color,...xyz,...size);
  if(p.kind==='cat')return cat(root,c);
  if(p.kind==='student'){
    const npc=student();root.add(npc.group);
    part('ball',c,0,1.91,0,.105,.105,.105);
    return (t,near)=>{npc.step(t,0);npc.group.rotation.y=near?.16*Math.sin(t*3):0};
  }
  if(p.kind==='cedar'){
    part('column',0x654634,0,.48,0,.21,.96,.21);
    for(let i=0;i<4;i++)part('cone',c,0,1.12+i*.405,0,1.35-i*.19,1.24,1.35-i*.19);
  }
  if(['cafe','pavilion'].includes(p.kind)){
    for(const x of [-1.42,1.42])for(const z of [-1,1])part('box',0x835636,x,1.27,z,.13,2.54,.13);
    part('box',c,0,2.6,0,3.4,.24,2.55);
    for(let i=-5;i<=5;i++)part('box',i%2?c:'ivory',i*.3,2.37,1.215,.3,.27,.08);
    if(p.kind==='cafe'){
      part('box',c,0,.49,.86,2.75,.98,.42);
      part('box',0xba8050,0,1,.86,2.96,.09,.6);
      for(let i=0;i<4;i++)part('column','ivory',i*.19-.39,1.14,.88,.12,.19,.12);
    }
  }
  return ()=>{};
}
export function installCommunity(scene,player){
  const records=[];
  let data;
  try{data=validate(globalThis.__playUBCCommunity??[])}catch{return {list:()=>[],step(){}}}
  const selected=new URLSearchParams(location.search).get('creation');
  for(const p of data){
    let a;try{a=position(p)}catch{continue}
    const root=new T.Group();root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw+Math.PI;
    root.name='creation-'+p.id;scene.add(root);
    records.push({p,a,root,near:false,last:-10});
    if(selected===p.id)Object.assign(player,{p:a.from.slice(),yaw:a.yaw,pitch:a.pitch,mode:'walk'});
  }
  return {
    list:()=>records.map(({p,a,near,last})=>({...p,parts:structuredClone(p.parts),offset:p.offset.slice(),...a,from:a.from.slice(),near,last})),
    step(t,playing,map,message){
      for(const r of records){
        const {a,p,root}=r,d=Math.hypot(player.p[0]-a.x,player.p[1]-a.z);
        root.visible=!map&&d<62;
        if(!root.visible){r.near=false;continue}
        r.tick??=fixture(root,p);
        const near=playing&&d<(r.near?3.2:2.65);
        if(near&&!r.near){r.last=t;message(p.id+' · @'+p.author)}
        if(near&&(p.kind==='cat'||p.kind==='student'))root.rotation.y=Math.atan2(player.p[0]-a.x,player.p[1]-a.z);
        r.near=near;r.tick(t,near,t-r.last);
      }
    }
  };
}
