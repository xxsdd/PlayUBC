import {plants as flora,markPlant,plantAt,shrubAt,named} from './plants29.js'
import {bindInstances} from './beds28.js'
// Street-level details use the same 28 degree frame as the district geometry.
import leavesURI from './campus-leafy-twig.png';
import {portals,planters,porch} from './court-layout.js';
import * as T from 'three';
import {xy,uv,line,yaw} from './boulevard-plan.js';
import {facade} from './boulevard-buildings.js';
const pearl='#e1e1da',silver='#aebdbe',ink='#293d44',oak='#cc8948';
export const southIds=new Set(['VBL10072','VBL10001','VBL10181','VBL10060','VBL10044','VBL10377']);
function doors(f,x,h,name,d=.34){
 const B=f.block;
 B(x,h+1.49,d,4.62,3.13,.19,ink);
 for(let i=0;i<4;i++){
  const p=x+(i-1.5)*1.1;
  B(p,h+1.21,d+.12,1.028,2.39,.061,'#678a8f',i===0?'warmglass':'glass');
  B(p,h+2.69,d+.12,1.03,.46,.075,'#96aeae','glass');
  B(p-.534,h+1.47,d+.17,.055,2.96,.095,silver);
  B(p,h+.135,d+.18,1.05,.21,.056,silver);
  if(i===1||i===2)B(x+(i===1?-.14:.14),h+1.15,d+.24,.043,.66,.088,pearl);
 }
 B(x,h+3.16,d+1,5.82,.16,2.5,ink);
 B(x,h+3.065,d+1.6,3.9,.036,.08,'#ffdf9a','light');
 f.sign(name,x,h+3.27,d+2.28,5.24,.44,'#172f43');
}
function bridge(g){
 const edge=facade(g,line([-382,-290.59],[-330.9,-290.59]),0);
 const box=(x,z,w,d,lo,hi,c,k='concrete')=>edge.block(x+382,(lo+hi)/2,z+290.59,w,hi-lo,d,c,k);
 box(-356.45,-301.02,51.1,20.86,90.76,98.5,'#deddd5','brick');
 box(-356.45,-301.02,51.44,21.1,98.5,98.68,'#666c6d','metal');
 box(-356.45,-301.02,51.35,21.17,90.72,91.02,pearl);
 box(-356.45,-301.02,51.16,20.91,90.69,90.74,'#dfdfd7','metal');
 for(const [x,w] of [[-377,10],[-344,8]]){
  box(x,-301.02,w,20.86,85.7,90.75,'#c9c8bd','brick');
  for(const z of [-311.51,-290.53])for(let j=0;j<5;j++){
   const u=x-w/2+w*(j+.5)/5;
   box(u,z,w/5-.12,.11,88.29,90.53,'#46565b','glass');
   box(u,z,w/5,.16,88.73,88.8,silver,'metal');
  }
 }
 // Two classrooms above the gallery, with paired sash windows and deep spandrels.
 for(const face of [edge,facade(g,line([-330.9,-311.45],[-382,-311.45]),0)]){
  const B=face.block,w=51.1/14;
  for(let j=0;j<=14;j++){
   B(j*w,94.73,.135,.208,7.6,.31,pearl,'concrete');
   if(j===14)break;
   const x=(j+.5)*w;
   for(let k=0;k<2;k++){
    const h=91.02+k*3.74;
    B(x,h+.69,.068,w-.16,1.38,.15,'#796e79');
    for(let m=0;m<2;m++){
     const t=x+w*(m-.5)/2;
     B(t,h+2.51,.077,w/2-.058,2.18,.11,'#4c6266',(j*7+m+k*5)%11?'glass':'warmglass');
     const drop=.21+1.29*(.5+.5*Math.sin(j*37+m*13+k*7));
     if((j+m+3*k)%4)B(t,h+3.59-drop/2,.149,w/2-.11,drop,.024,'#9da59c');
    }
    B(x,h+2.49,.179,.064,2.26,.095,silver);
    for(const y of [1.38,1.86,3.61])B(x,h+y,.177,w,.075,.118,silver);
   }
  }
  B(25.55,98.43,.147,51.4,.22,.33,pearl);
 }
 edge.sign('BUCHANAN B',48.7,90.915,.327,4.67,.449,'#dadad2','#363739');
 for(const [x,z] of portals)box(x,z,.43,.47,g.ground(...xy(x,z))-.29,90.8,pearl);
 for(const x of [-368,-360,-352,-337.5,-333.3])for(let j=0;j<4;j++)
  box(x,-293.7-j*4.86,1.05,.28,90.655,90.71,'#ffe4ab','light');
 for(const [a,b] of [[-372,-348],[-340,-330.9]]){
  const at=(x,z)=>{const [u,v]=xy(x,z);return [u,g.ground(u,v)+.115,v]};
  for(let i=0;i<8;i++)for(let j=0;j<17;j++){
   const x=a+(b-a)*i/8,t=a+(b-a)*(i+1)/8,z=-313+j*2;
   g.quad([at(x,z),at(x,z+2),at(t,z+2),at(t,z)],'#b8b5ad','pavers');
  }
 }
 for(const [x,z] of planters){
  const y=g.ground(...xy(x,z));
  box(x,z,6.5,4.15,y-.4,y+.36,'#c9c6bc','brick');
  box(x,z,6.56,4.2,y+.36,y+.46,pearl);
  box(x,z,6.16,3.84,y+.46,y+.49,'#524937','wood');
 }
}
export function courtShrubs(scene,ground){
 garden(scene,ground);
 const geo=new T.IcosahedronGeometry(1,1),mat=new T.MeshLambertMaterial({flatShading:true});
 const mesh=new T.InstancedMesh(geo,mat,3*64),o=new T.Object3D();
 let seed=1924,n=0;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const paint=(x,y,z,a,b,c,col)=>{
  const [u,v]=xy(x,z);
  o.position.set(u,y,v);o.scale.set(a,b,c);o.rotation.set(rand()*.3,yaw+rand(),rand()*.3);
  o.updateMatrix();mesh.setMatrixAt(n,o.matrix);mesh.setColorAt(n++,new T.Color(col));
 };
 for(const [x,z] of planters){
  const y=ground(...xy(x,z));
  for(let j=0;j<24;j++)paint(x+j%6-2.5,y+.69+rand()*.18,z+Math.floor(j/6)-1.5,.84,.46,.73,
   ['#426535','#557436','#364f2c'][j%3]);
  for(let j=0;j<40;j++)paint(x+rand()*5.55-2.78,y+.95+rand()*.29,z+rand()*3.1-1.55,
    .39,.22,.42,['#587832','#719243','#617c37','#4e7336'][j%4]);
 }
 mesh.castShadow=mesh.receiveShadow=true;mesh.name='Memorial Road / three planting beds';scene.add(mesh);
 bindInstances(mesh,(i,x,z)=>[[flora.box,flora.privet,flora.rhodo][Math.floor(i/64)],x,z])
}
export function courtDoors(g){
 bridge(g);
 for(const [a,b,label] of [
  [[-372,-296],[-372,-305],'BUCHANAN B'],
  [[-346.08,-348.5],[-346.08,-339.5],'BUCHANAN C'],
  [[-334.36,-338],[-334.36,-347],'BUCHANAN C'],
  [[-286.54,-354],[-286.54,-345],'BUCHANAN E']]){
  const edge=line(a,b);
  if(label!=='BUCHANAN B'){
    const at=(x,d)=>{const [u,v]=edge.at(x,d);return [u,g.ground(u,v)+.085,v]};
    for(let j=0;j<12;j++)g.quad([at(2.85,j),at(2.85,j+1),at(6.15,j+1),at(6.15,j)],'#bfbdaf','pavers');
  }
  doors(facade(g,edge,0),4.5,g.ground(...edge.at(4.5,.6))+.04,label,.52);
 }
 const east=facade(g,line([-340,-294],[-340,-303]),87.95);
 for(let i=0;i<4;i++){
  const t=2.85+1.1*i;
  east.block(t,1.34,.066,1.09,2.67,.15,ink);
  east.block(t,1.36,.16,1,2.44,.077,'#5e7677','glass');
  east.block(t,1.13,.225,.94,.057,.076,silver);
 }
}
export function cafeGlass(scene){
 const glass=new T.Mesh(new T.PlaneGeometry(38.08,2.98),new T.MeshStandardMaterial({
  color:'#86a9af',transparent:true,opacity:.27,side:T.DoubleSide,roughness:.18,depthWrite:false
 }));
 const [x,z]=xy(-379.62,-348.95);
 glass.position.set(x,88.66,z);glass.rotation.y=yaw+Math.PI/2;glass.name='Buchanan A / café curtain wall';scene.add(glass);
}
// Timber perimeter walk, joined across all six sides of the surveyed L.
function timberWalk(g,{r,bounds,posts},f){
 const ceiling=100.08;
 const [l,h]=bounds(4.81),B=f.block;
 const corners=y=>[f.P(0,y,0),f.P(r.L,y,0),f.P(h,y,4.81),f.P(l,y,4.81)];
 g.quad(corners(ceiling),oak,'wood');
 g.quad(corners(ceiling+.24).reverse(),'#919798','metal');
 B((l+h)/2,ceiling+.12,4.81,h-l+.06,.28,.16,silver);
 B((l+h)/2,ceiling-.072,3.91,h-l,.18,.31,oak,'wood');
 for(const t of posts){
  const floor=g.ground(...r.at(t,3.91));
  B(t,(floor+ceiling)/2,3.91,.49,ceiling-floor+.21,.49,oak,'wood');
  B(t,floor+.06,3.91,.48,.44,.48,ink);
  if(t>0&&t<r.L)B(t,ceiling-.12,2.27,.32,.25,4.54,oak,'wood');
 }
}
export function southWalls(g,b,top){
 if(b[6]==='VBL10377')return annex(g,b);
 if(['VBL10060','VBL10044'].includes(b[6]))return brickLabs(g,b,top);
 const es=b[6]==='VBL10072',barn=b[6]==='VBL10181',ring=b[3][0].map(uv);
 const perimeter=es&&porch(b[3][0]);
 for(let i=0;i<ring.length;i++){
  const a=ring[i],e=ring[(i+1)%ring.length],r=line(a,e),L=r.L;
  const f=facade(g,r,0),B=f.block,m=L/2;
  const base=g.ground(...r.at(m,.6)),south=!es&&!barn&&(a[1]+e[1])/2>352;
  const ground=es?95.11:barn?96.68:94.42;
  const cap=barn?ground+6.1:top,skin=barn?'#844b36':es?'#e1e2de':south?'#c6c7c0':'#b4b6b2';
  B(m,(cap+ground-3)*.5,-.067,L,cap-ground+3,.15,skin,barn?'wood':es?'brick':'concrete');
  B(m,cap-.16,.11,L+.15,.3,.43,barn?'#414447':silver);
  if(L<1.35)continue;
  const count=Math.max(1,Math.round(L/(es?1.81:barn?3.05:3.44))),w=L/count;
  const floors=es?3:barn?2:south?4:5,lo=es?ground+5.13:ground,step=(cap-lo-.31)/floors;
  if(barn)for(let x=.1;x<L;x+=.22)B(x,ground+3,.035,.046,5.93,.074,'#ad704c','wood');
  for(let j=0;j<count;j++){
   const x=(j+.5)*w;
   if(es){
    const frosted=i===2?x>m+11:i!==1;
    const bottom=g.ground(...r.at(x,.15))-.28;
    B(x,(100.08+bottom)/2,.082,w-.035,100.08-bottom,.125,
     frosted?['#bad6ce','#d4e4e0','#cce0d9','#92bcb0'][Math.floor(j/2)%4]:'#456561',frosted?'matte':'glass');
    B(x,ground+2.76,.169,w,.054,.085,silver);
    B(x-w/2,(100.08+bottom)/2,.182,.053,100.08-bottom,.084,ink);
   }
   for(let k=0;k<floors;k++){
    const floor=lo+k*step;
    const glazed=es&&i===2&&Math.abs(x-m)<5.2;
    // Edge 1 faces the south lawn. Edge 2 continues north along Main Mall.
    if(es&&i===1){
      f.panel(x-w/2,x+w/2,floor+.1,floor+step-.1,.05,'#839494');
      f.panel(x-w/2+.04,x+w/2-.04,floor+1.57,floor+step-1.66,.09,'#4a7379','glass');
      B(x-w/2,floor+step/2,.39,.08,step,.77,'#bbc7c7');
      for(let h=0;h<9;h++)B(x,floor+.26+h*.39+(h>4?2.18:0),.54,w,.102,.76,'#d5dcdc');
     continue;
    }
    if(glazed){
     f.panel(x-w/2,x+w/2,floor,floor+step,.11,'#426164','glass');
     B(x-w/2,floor+step/2,.19,.095,step,.2,ink);
     for(let h=0;h<3;h++)B(x,floor+h*step/3,.21,w,.065,.16,silver);
     continue;
    }
    const u=x/L;
    const blank=es&&!(i===2?(u>.045&&u<.955):
      i===5?u>.36&&u<.72:u>.16&&u<.83&&Math.abs(u-.5)>.085);
    if(blank||!es&&!barn&&L<6)continue;
    const H=step*(barn?.5:es?.425:south?.51:.56);
    const W=w*(barn?.64:es?.936:south?.71:.94);
    const mid=floor+step*.55;
    if(!barn&&!es)B(x,mid,.036,w,H+.38,.14,south?'#949890':'#45565f');
    B(x,mid,.133,W,H,.09,barn?'#dadac9':ink);
    B(x,mid,.19,W-.12,H-.13,.057,es?(j%3?'#759998':'#aec6c1'):barn?'#46606a':'#68808a',(j+3*k)%13?'glass':'warmglass');
    B(x,mid,.254,.067,H,.089,barn?pearl:silver);
    B(x,mid+H*.22,.24,W,.056,.081,barn?pearl:silver);
    B(x,mid-H*.5,.263,W+.045,.09,.24,barn?pearl:silver);
    if(!es&&!barn)B(x,floor+.2,.111,w,.105,.2,pearl);
    if(es&&i===2){
     const l=x-w*.48;
     f.panel(l,l+(j%4===0?.61:.19),mid-H/2,mid+H/2,.32,'#dce6e4','matte');
     B(l,mid,.28,.061,H,.42,'#c4d5d3');
    }
   }
  }
  if(es){
   timberWalk(g,perimeter[i],f);
   if(i===1){
    doors(f,L*.69,g.ground(...r.at(L*.69,.5)),'EARTH SCIENCES');
    for(const t of [7,12,16]){
     const y=g.ground(...r.at(t,2.3));
     B(t,y+.74,2.3,.81,.055,.75,'#b74737');
     B(t,y+.36,2.3,.07,.72,.07,ink);
     B(t,y+.055,2.3,.45,.06,.45,ink);
     for(const s of [-1,1]){
      const a=t+s*.72;
      B(a,y+.45,2.3,.45,.054,.46,'#c14338');
      for(const d of [-.19,.19]){
       B(a-s*.18,y+.22,2.3+d,.033,.45,.034,'#a1342d');
       B(a+s*.18,y+.43,2.3+d,.033,.85,.034,'#a1342d');
      }
      for(let k=0;k<3;k++)B(a+s*.18,y+.67+.083*k,2.3,.037,.057,.42,'#c14338');
     }
    }
   }
   if(i===2){
    doors(f,m,base,'EARTH SCIENCES BUILDING');
    for(let j=0;j<count;j++)B(j*w,(lo+cap)/2,.016,.028,cap-lo,.025,'#b9bfbe');
    B(m,cap-.81,.08,L,.94,.17,'#dfe5e1','matte');
   }
  }
  if(!es&&!barn&&((!south&&i===30)||(south&&i===22))){
   doors(f,m,base,south?'EOS SOUTH':'PACIFIC MUSEUM OF EARTH');
  }
  if(barn&&i===0)doors(f,m,base,'THE BARN');
 }
 if(barn){
  const [u,U,v,V]=[-497.65,-483.52,417.42,439.58],mid=(u+U)/2;
  const at=(x,y,z)=>{const [a,b]=xy(x,z);return [a,y,b]};
  for(const x of [u,U]){
   g.quad([at(x,102.82,v),at(mid,107.03,v),at(mid,107.03,V),at(x,102.82,V)],'#444849','metal');
   for(let z=v;z<V;z+=.66)g.beam(at(x,102.88,z),at(mid,107.09,z),.064,.072,'#72716a','metal');
  }
  for(const z of [418,439])g.tri([at(u+.49,102.68,z),at(mid,107,z),at(U-.49,102.68,z)],'#92543d','wood');
 }
}
// The east return and south corner of the tall Scarfe wing.
export function scarfeVines(scene){
 let seed=617;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const geo=new T.IcosahedronGeometry(1,0);
 const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true}),8560);
 const o=new T.Object3D(),palette=['#597126','#71872c','#486125','#91a635','#738b29','#395a23'];
 for(let i=0;i<mesh.count;i++){
  const t=rand(),h=95.15+21.18*t;
  const d=rand()*15.8-.9,spread=.22*Math.cos(h*1.27)+rand()*.38;
  const [x,z]=xy(-473.32+.34-Math.max(0,d-13.08)+spread*.26,Math.min(215.89,202.86+d)+Math.max(0,d-13.08)*.16+spread*.22);
  if(i>=7200){
   const [u,v]=xy(-481.2-rand()*1.05-(t>.93?rand()*6:0),569.45+spread);
   o.position.set(u,96.61+20.42*t,v);
  }else o.position.set(x,h,z);o.rotation.set(rand(),yaw+rand()*.85,rand()*2);
  o.scale.set(.18+rand()*.19,.22+rand()*.19,.23+rand()*.21);o.updateMatrix();
  mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(palette[Math.floor(rand()*palette.length)]));
 }
 mesh.name='Scarfe and MacMillan / ivy';mesh.receiveShadow=true;scene.add(mesh);
 bindInstances(mesh,(i,x,z)=>[i<7200?flora.boston:flora.ivy,x,z,'leaf',i%45===0])
 const stems=[]
 for(let j=0;j<28;j++){
  let previous
  for(let k=0;k<=19;k++){
   const h=95.15+1.08*k,[x,z]=xy(-472.91+.033*Math.cos(j+k),203.1+j*.46+.24*Math.sin(j+k*.63))
   if(previous)stems.push(...previous,x,h,z)
   previous=[x,h,z]
  }
 }
 const runners=new T.BufferGeometry()
 runners.setAttribute('position',new T.Float32BufferAttribute(stems,3))
 scene.add(new T.LineSegments(runners,new T.LineBasicMaterial({color:0x614a37})))
}

// MacMillan's long classroom fronts alternate with solid stair ends.
// Forward has lower, wider openings above the sloping basement.
function brickLabs(g,b,top){
 const mac=b[6]==='VBL10060',p=b[3][0].map(uv);
 const brick=mac?'#98664b':'#ae7e5e',trim='#b6a695',frame='#413a37';
 for(const [i,a] of p.entries()){
  const r=line(a,p[(i+1)%p.length]),L=r.L;
  const f=facade(g,r,0),{block:B,panel:Q}=f;
  Q(0,L,89,top,0,brick,'brick');
  B(L/2,top-.08,.04,L+.06,.19,.28,frame);
  if(L<1.3)continue;
  const narrow=mac&&[17,29,39,8,51].includes(i);
  const mall=mac&&(i===0||i===18);
  const n=mall?3:mac?(narrow?5:4):3,base=mac?97.09:94.28,step=(top-base-1.41)/n;
  if(!mall)for(let k=0;k<=n;k++){
   const h=base+k*step;
   B(L/2,h,.03,L,k===0?.37:.147,.116,trim,'concrete');
  }
  if(mac&&i===0)for(const t of [18,21.2,24.4,27.6]){
   const y=g.ground(...r.at(t,8));
   for(const a of [-1.16,1.16]){
    B(t+a,y+.24,8,.11,.55,.45,trim);
    B(t+a,y+.63,7.8,.078,.54,.08,trim);
   }
   for(let k=0;k<4;k++)B(t,y+.52,7.85+k*.113,3.16,.065,.09,'#ad9274','wood');
   B(t,y+.82,7.8,3.16,.16,.078,'#ad9274','wood');
  }
  if(L<4||mac&&[25,32,9,42].includes(i))continue;
  const count=Math.max(1,Math.round((L)/(mall?2.93:narrow?2.02:mac?4.25:3.88)));
  const w=(L)/count;
  for(let j=0;j<=count;j++){
   const x=j*w,depth=narrow?.71:mac?.43:.48;
   const h=mall?top+(j%4===0?.56:.37):top-(narrow?.94:mac?1.35:j%4===2?-.46:.11);
   B(x,(h+91)/2,depth/2,narrow?.37:.34,h-91,depth,mac?'#a56b4f':'#bb8e6c','brick');
   if(!mac){
    Q(x-.27,x+.27,91,h-.31,.02,'#84583f','brick');
    // Pair the slender pilasters on either side of a narrow light.
    if(j%3===1)B(x+.12,(h+91)/2,.31,.105,h-91,.66,'#bd9979','brick');
   }
   B(x,h,depth/2,.4,.13,depth+.07,trim,'concrete');
   if(mac&&!mall)for(let k=0;k<n;k++)B(x,base+k*step,depth/2,.39,.14,depth+.04,trim,'concrete');
   if(j===count)continue;
   const center=x+w/2,rad=(w-(mall&&j%3===1?1.19:narrow?.78:.65))/2;
   for(let k=-1;k<n;k++){
    const H=k<0?.83:mall?1.92:narrow?2.12:mac?1.43:1.33;
    const y=base+(k+1)*step-(k<0?.41:.28);
    if((mall||!mac)&&k>=0)B(center,y+.043,.1,rad*2+.23,.154,.25,'#c1af99','concrete');
    Q(center-rad,center+rad,y-H,y,.028,frame);
    Q(center-rad+.086,center+rad-.086,y-H+.07,y-.07,.054,
      (j+k)%3?'#56616a':'#6f7c7c',(j*3+k)%11?'glass':'warmglass');
    if(!narrow&&(!mall||j%3!==1))B(center,y-H/2,.105,.062,H,.11,frame);
    Q(center-rad,center+rad,y-.46,y-.398,.1,frame);
    B(center,y-H,.15,rad*2+.14,.108,.31,trim,'concrete');
   }
  }
  if(!mac&&i===0)doors(f,L*.5,g.ground(...r.at(L*.5,.6)),'FRANK FORWARD');
 }
 if(!mac)return;
 const r=line([-474,554.4],[-474,536.6]),{block:B,sign}=facade(g,r,0);
 for(const x of [.6,5.44,12.36,17.2]){
  const grade=g.ground(...r.at(x));
  B(x,(101.4+grade)/2,0,.49,101.4-grade,.57,'#76503c','brick');
  B(x,101.4,0,.61,.2,.72,frame);
 }
 for(const d of [-1.18,1.12])B(8.9,100.16,d,18,.59,.26,'#645543','wood');
 for(let j=0;j<34;j++)B(.16+j*.53,100.58,0,.17,.34,3.37,'#584736','wood');
 sign('2357   Main Mall',8.9,100.15,1.277,3.37,.383,'#312f2b');
 const back=line([-528,547.4],[-528,527.8]),h=g.ground(...back.at(9,.42));
 doors(facade(g,back,0),9,h+1.05,'H. R. MacMILLAN BUILDING');
}

// Landscape Architecture Annex. A hipped slate roof with clipped ridge ends.
function annex(g,b){
 const p=b[3][0].map(uv),y=96.45,ivory='#efede1',slate='#424858';
 const P=([x,z],h)=>{const [u,v]=xy(x,z);return [u,y+h,v]};
 const ridge=[[-490,596.6],[-490,583],[-490,583],[-490,596.6]];
 for(let i=0;i<4;i++){
  const j=(i+1)%4,r=line(p[i],p[j]),L=r.L,m=L/2;
  const {block:B,panel:Q,sign}=facade(g,r,y);
  B(m,2.81,-.09,L,8.3,.2,'#c7c5b5','concrete');
  B(m,.03,.045,L,.52,.17,'#87867c','stone');
  B(m,6.94,.16,L+.75,.24,.47,ivory);
  B(m,6.77,.13,L+.41,.073,.28,'#a09b89');
  function sash(x,h,w,H,d){
   B(x,h,d,w+.19,H+.15,.139,ivory);
   Q(x-w/2,x+w/2,h-H/2,h+H/2,d+.081,'#354553','darkglass');
   for(const a of [-1,0,1])B(x+a*w/4,h,d+.107,a?.046:.098,H,.067,ivory);
   for(const a of [-1,1])B(x,h+a*H/6,d+.109,w,.044,.063,ivory);
   B(x,h-H/2-.123,d,w+.36,.13,.32,'#a79982','stone');
  }
  const bays=i%2?3:7;
  for(let k=0;k<bays;k++){
   const t=L*(k+.5)/bays;
   if(!i&&k===3){
    B(t,1.5,.093,2.1,3,.24,ivory);
    B(t,1.35,.246,1.79,2.67,.12,'#4b534b');
    sash(t,1.9,1.37,1.14,.325);
    B(t,3.2,.56,3.3,.2,1.56,slate);
    sign('LANDSCAPE ARCHITECTURE',t,2.86,.27,2.54,.29,'#183456');
   }else sash(t,1.47,1.56,1.36,.096);
   sash(t,5.1,1.81,1.72,.096);
  }
  const roof=(t,h,d)=>{const [u,v]=r.at(t,d);return [u,y+h,v]};
  const A=roof(-.39,7.06,.39),D=roof(L+.39,7.06,.39),C=P(ridge[j],12.33),E=P(ridge[i],12.33);
  g.quad([A,D,C,E],slate,'metal');
  g.beam(A,E,.116,.133,'#72767f','metal');
  const lerp=(a,c,k)=>a.map((v,l)=>v+(c[l]-v)*k);
  for(let k=1;k<23;k++)g.beam(lerp(A,E,k/23),lerp(D,C,k/23),.027,.052,'#565e6b','metal');
  for(const t of i%2?[m]:[m-6,m,m+6]){
   B(t,8.99,-2.55,2.49,1.85,2.34,'#d4d2c6','concrete');
   sash(t,9.04,1.67,1.2,-1.306);
   B(t,9.94,-2.39,2.93,.21,2.81,ivory);
   B(t,10.08,-2.39,3.06,.135,2.86,slate);
  }
 }
 g.beam(P(ridge[0],12.33),P(ridge[1],12.33),.17,.18,slate,'metal');
 const point=(r,t,d,h)=>{const [u,v]=r.at(t,d);return [u,g.ground(u,v)+h,v]};
 for(const [a,b,w] of [[[-490,603],[-490,621],1.9],[[-490,606],[-452,616],1.74],[[-484,590],[-452,590],1.84],[[-490,608],[-468,590],1.38]]){
  const r=line(a,b),N=Math.ceil(r.L/1.3);
  for(let j=0;j<N;j++){
   const p=(k,d)=>point(r,r.L*k/N,d*w*.5,.058);
   g.quad([p(j,-1),p(j,1),p(j+1,1),p(j+1,-1)],'#cdc9b9','pavers');
   for(const s of [-1,1]){
    const low=k=>point(r,r.L*k/N,s*w*.5,-.135);
    g.quad([p(j,s),p(j+1,s),low(j+1),low(j)],'#a39d90','concrete');
   }
  }
 }
 const r=line([-493,603],[-493,617]),wire='#374242';
 for(let j=0;j<=7;j++){
  g.beam(point(r,2*j,0,0),point(r,2*j,0,1.53),.082,.082,wire,'steel');
  if(j===7)break;
  for(let k=0;k<9;k++)g.beam(point(r,2*j,0,.19+k*.156),point(r,2*j+2,0,.19+k*.156),k===8?.052:.016,.023,wire,'steel');
  for(let k=1;k<12;k++)g.beam(point(r,2*j+k/6,0,.19),point(r,2*j+k/6,0,1.45),.013,.015,wire,'steel');
 }
 for(const [x,z] of saplings){
  const [u,v]=xy(x,z),y=g.ground(u,v);
  g.box([u,y+1.68,v],[.104,3.36,.104],'#775f46','wood',yaw);
  for(const s of [-1,1]){
   const [i,k]=xy(x+s*.56,z);
   g.beam([i,y,k],[u+s*.18,y+2.35,v],.065,.066,'#ab895e','wood');
  }
 }
}
const saplings=[[-483,606],[-476,605],[-468,608],[-481,581],[-474,586],[-476,596]];
function garden(scene,ground){
 let seed=391;
 const rand=()=>(seed=Math.imul(seed,16807)>>>0)/4294967296;
 const plants=[],o=new T.Object3D();
 const grow=(x,z,h,w,H,d,c,a=0)=>plants.push([x,z,h,w,H,d,c,a]);
 for(const [x,z] of saplings){
  for(let j=0;j<19;j++)grow(x+rand()*2-1,z+rand()*2-1,3+rand()*1.85,.54+rand()*.52,.93,.75,['#739542','#557735','#91ac53'][j%3]);
 }
 for(let i=0;i<55;i++){
  const z=603.1+rand()*13.74;
  for(let k=0;k<8;k++)grow(-492.5+rand()*.48,z+rand()*.22,.25,.063,.22+rand()*.33,.077,k%2?'#c5ab47':'#9a9b32',rand()*1.6-.8);
  grow(-491.87,z,.065,.23,.17,.19,'#99958c');
 }
 for(let i=0;i<95;i++){
  const x=-488+rand()*23,z=603+rand()*8;
  if(Math.abs(z-606-(x+490)*.265)<2||Math.abs(z-608+(x+490)*.82)<1.6||z>608+(x+490)*.265&&x< -483)continue;
  for(let j=0;j<22;j++){
   const a=x+rand()*1.9-.95,b=z+rand()*1.3-.65,H=.16+rand()*.28;
   grow(a,b,H*.45,.066,H*.62,.07,'#7e9136');
   grow(a,b,H,.103,.069,.105,j%5?'#f5ce38':'#ffefaf');
  }
 }
 for(let i=0;i<9;i++)grow(-416,510+i*1.14,1.1,.58,1.12,.53,i%2?'#465b29':'#526c34');
 for(let j=0;j<74;j++)grow(-469+rand()*2,489+rand()*46,.7+rand()*.48,1.02,.72+rand()*.66,1.41,['#495e33','#607639','#324e34'][j%3]);
 const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial({flatShading:true}),plants.length);
 // A single alpha-tested batch wraps the crowns and the understory.
 const leaves=new T.TextureLoader().load(leavesURI);leaves.colorSpace=T.SRGBColorSpace;
 const sprays=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({
   map:leaves,alphaTest:.36,side:T.DoubleSide
 }),plants.filter(a=>a[3]>.47).length*11);
 let q=0;const groups=[],outer=[];
 plants.forEach(([x,z,h,w,H,d,c,a],i)=>{
  const [u,v]=xy(x,z);
  let m=shrubAt(u,v)
  if(i<saplings.length*19)m=named.get('Acer palmatum')
  else if(c==='#99958c')m=null
  else if(w<.08&&h>.2)m=flora.grass
  else if(w<.16)m=flora.yellow
  const parent=i<saplings.length*19?xy(...saplings[Math.floor(i/19)]):[u,v]
  groups[i]=m?[m,...parent,c==='#ffefaf'||c==='#f5ce38'?'flower':'leaf',i<114||i%7===0]:null
  o.position.set(u,ground(u,v)+h,v);o.scale.set(w,H,d);o.rotation.set(.12*rand(),yaw+rand()*4,a);
  o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(c));
  if(w>.47)for(let j=0;j<11;j++){
   const angle=j*2.4,r=.8+rand()*.24;
   o.position.set(u+w*r*Math.sin(angle),ground(u,v)+h+H*(rand()*1.5-.64),v+d*r*Math.cos(angle));
   o.rotation.set(-rand()*.92,angle,rand()*.95-.47);o.scale.set(w*1.72,H*1.23,1);
   outer[q]=m?[m,...parent,'leaf',false]:null
   o.updateMatrix();sprays.setMatrixAt(q,o.matrix);sprays.setColorAt(q++,new T.Color(j%2?'#c0cf8b':'#91b26e'));
  }
 });
 bindInstances(mesh,i=>groups[i]);bindInstances(sprays,i=>outer[i])
 sprays.receiveShadow=true;scene.add(sprays);
 mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
}
