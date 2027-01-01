import * as T from 'three';
import {addEsbDetails} from './esb-displays.js';
import {addAtriumDetails} from './atrium-details.js';
import {addSportsDetails} from './sports-details.js';
import {addStudyDetails} from './study-details.js';
import {addGalleryDetails} from './gallery-details.js';

const pi=Math.PI,ink=0x273038,silver=0xb6c2c7,paper=0xf8f3df,ochre=0xc8813f;
const covers=[0x325759,0x994939,0xd49641,0x334963,0x697858,0x525469];

// Metres in the surveyed GLBs. Keep the useful part of each chair free and
// place each arrangement within an existing desk's collision footprint.
function layout(id,place){
  const study=(x,z,angle=0,kind='notes',height=.795)=>place(kind,x,height,z,angle);
  const pc=(x,z,n)=>{
    for(let i=0;i<n;i++)for(const side of [-1,1]){
      place('keys',x+1.38*(i-(n-1)/2),.795,z,side>0?0:pi);
    }
  };
  const bag=(x,z,angle)=>place('pack',x,0,z,angle);
  const library=(x,z,angle,kind)=>study(x,z,angle,kind,.7715);
  const cafe=(x,z,angle,kind)=>study(x,z,angle,kind,.809);
  switch(id){
    case 'ikb-chapman':
      for(const z of [-16,-11.35,-6.7,-2.05,2.6,7.25,11.9])pc(-4.57,z,4);
      study(-2.96,12.28,-.16,'folio');study(-2.02,12.13,.3,'flask');
      study(-5.73,12.21,.19,'stack');study(-4.32,11.49,3.12,'coffee');
      bag(-2.03,12.83,-.45);bag(-5.8,11.02,2.74);
      study(-2.08,7.61,-.04,'stack');study(-4.33,7.5,.15,'coffee');
      study(-6.23,2.32,3,'flask');study(-3.4,-2.36,-.6,'coffee');
      study(-2.91,-6.31,.07,'folio');study(-2.03,-11.72,3,'flask');
      study(2.51,2.96,-.09,'laptop');study(2.19,2.93,.19,'coffee');
      study(3.91,2.97,.16);bag(2.04,3.63,.68);
      study(5.35,2.26,3.24,'flask');study(2.5,-2.42,3.04,'laptop');
      study(3.48,-1.67,.22,'stack');study(2.48,-6.37,-.2);
      study(5.25,-10.99,.15,'laptop');study(4.19,-15.59,.6,'flask');
      study(2.83,15.61,-.18,'stack',.5825);study(3.11,15.53,.1,'coffee',.5825);
      study(5.81,15.63,.19,'notes',.5825);study(4.46,12.28,-.1,'folio',.5825);
      study(6.1,8.94,3,'flask',.5825);
      break;
    case 'fsc-atrium':
      study(2.84,10.52,-.12,'laptop');study(2.5,10.4,.21,'flask');
      study(3.24,10.5,.15,'folio');study(4.11,10.51,.24);
      bag(2.25,11.08,.35);study(-2.38,10.51,-.12,'stack');
      study(-3.16,10.57,.4,'coffee');study(-4.55,9.83,2.87,'field');
      study(-2.4,6.27,.12,'field');study(-4.63,5.49,3.12,'flask');
      study(4.18,5.54,3.04,'laptop');study(3.8,5.57,3.1,'stack');
      study(-2.76,1.72,-.04,'laptop');study(-3.13,1.72,-.18,'coffee');
      study(-4.22,1.01,2.93,'notes');bag(-2.27,2.26,-.36);
      study(4.18,1.65,.18,'field');study(-4.2,-3.93,.11,'field');
      study(-2.77,-10.34,3.31,'laptop');study(-4.6,-9.67,0,'flask');
      break;
    case 'esc-commons':
      study(-3.2,4.14,-.13,'folio');study(-4.05,4.22,.31,'coffee');
      bag(-3.12,4.81,-.35);study(-5.37,3.46,2.98,'stack');
      study(-3.58,-.07,-.09,'laptop');study(-3.94,-.05,0,'flask');
      study(-4.97,-4.24,.14);study(3.78,-.08,.12,'stack');break;
    case 'macleod-hall':
      for(const z of [-6,-1.27,3.46,8.19])pc(-8.28,z,2);
      for(const x of [2.85,7.16])pc(x,-8.21,2);
      study(-7.18,8.54,.1,'flask');study(-8.01,7.82,3.09,'folio');
      study(-9.4,3.89,.35,'coffee');study(-8.07,-.94,.09,'stack');
      bag(-7.1,9.14,-.34);study(1.74,-7.84,.15,'stack');break;
    case 'cirs-lobby':
      study(-4.04,3.52,-.16,'laptop');study(-4.4,3.52,.1,'coffee');
      study(-5.39,3.5,.1,'field');bag(-3.54,4.12,-.6);
      study(-4.01,-1.66,-.08);study(-5.39,-7.92,3,'stack');break;
    case 'lsc-concourse':
      study(-6.64,-5.64,.13,'laptop');study(-7.02,-5.72,.26,'flask');
      study(6.65,-5.66,-.15);study(8,-6.34,2.94,'field');
      cafe(7.84,7.61,.12,'stack');cafe(-8.24,7.44,.3,'coffee');break;
    case 'brock-south':
      pc(9.63,-.3,4);
      study(7.62,4.17,-.11,'laptop');study(8.96,4.16,.1);study(7.24,4.14,0,'coffee');
      study(10.28,-4.76,3.21,'stack');cafe(-7.82,5.82,.14,'folio');break;
    case 'brock-north':
      cafe(4.86,5.71,-.09,'laptop');cafe(4.52,5.67,.24,'coffee');
      cafe(4.9,1.28,3,'notes');break;
    case 'arts-gallery':
      cafe(-4.27,6.68,-.13,'field');cafe(-3.94,6.5,.05,'coffee');
      cafe(4.31,6.68,.04,'laptop');cafe(5.54,2.37,2.91,'folio');break;
    case 'alumni-welcome':
      cafe(-4.02,4.4,.16,'folio');cafe(-4.36,4.33,.28,'coffee');
      cafe(-6.88,3.74,3.1,'stack');break;
    case 'asian-library':
      library(2.97,1.61,-.1,'laptop');library(3.29,1.62,.23,'flask');
      library(5.55,.94,2.96,'notes');library(4.23,-3.04,3.24,'notes');
      library(4.61,-3.04,3.08,'stack');library(5.53,-6.4,.1,'field');
      library(2.98,-6.4,.1,'folio');break;
    case 'woodward-library':
      library(3.42,2.26,-.08,'notes');library(4.61,1.56,3.09,'field');
      library(5,1.56,2.91,'stack');
      library(3.32,-3.11,.08,'field');library(5.8,-3.83,3.27,'notes');
      study(-1.61,1.22,-.13,'stack',.4615);study(-4.42,-3.28,.16,'folio',.4615);break;
    case 'allard-law':
      library(5.38,16.92,-.09,'laptop');library(5.69,16.91,.1,'stack');
      library(6.56,13.48,.13,'notes');library(7.69,9.84,-.21,'folio');
      library(-5.66,-7.41,3,'notes');library(-5.27,-7.41,3.22,'stack');
      library(-5.14,-10.49,.17,'laptop');break;
    case 'david-lam':
      library(2.96,4.42,-.09,'laptop');library(3.28,4.41,.29,'coffee');
      library(4.19,1.27,3.11,'notes');library(8.54,4.41,.1,'notes');
      library(8.9,4.41,-.1,'stack');break;
    case 'koerner-library':
      for(const [x,z,angle,kind] of [[-4.44,2.69,.17,'flask'],[-7.07,2.69,-.12,'stack'],
        [-5.74,-.33,.24,'coffee'],[-8.38,-3.42,.01,'folio'],[-12.81,2.68,0,'coffee']]){
        study(x,z,angle,kind,.77);
      }
      study(-5.85,6.71,-.21,'stack',1.085);study(-6.28,6.87,.12,'notes',1.085);
      study(-9.62,6.63,.32,'stack',1.085);study(-10.07,6.6,-.09,'folio',1.085);
      break;
  }
}

// A single printed sheet shared by all stations in this room. Generated on
// the desktop only. Each of the six swatches occupies 256 x 128 pixels.
function printSheet(){
  if(typeof document==='undefined')return null;
  const sheet=document.createElement('canvas');sheet.width=512;sheet.height=384;
  const ctx=sheet.getContext('2d');
  if(!ctx)return null;
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  function tile(i,background){
    ctx.setTransform(1,0,0,1,(i%2)*256,Math.floor(i/2)*128);
    rect(0,0,256,128,background);
  }
  for(const i of [0,1]){
    tile(i,i?'#24272b':'#8c9494');
    for(let row=0;row<6;row++){
      let u=2;
      for(let k=0;k<16;k++){
        let w=row===5&&k===3?94:k===0?16+row*2:16;
        if(u+w+12>256)w=254-u;
        rect(u,2+row*21,w-2,19,i?'#55595c':'#d3d3cf');
        rect(u,2+row*21,w-2,16,i?'#33363a':'#f4f5ee');
        rect(u+4,6+row*21,3,2,i?'#b9c2ce':'#73797b');
        u+=w;if(u>=254)break;
      }
    }
  }
  for(const i of [2,3]){
    tile(i,'#f8f4de');
    rect(0,0,256,5,'#cdbea3');rect(123,0,10,128,'#e3dbc5');rect(127,0,2,128,'#c4b7a0');
    for(const x of [12,141]){
      const accent=i===3?'#527059':'#b67036';
      rect(x,14,52,4,accent);rect(x,21,94,1,accent);
      if(i===3&&x>100){
        ctx.strokeStyle='#7b694b';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(24+x,115);ctx.quadraticCurveTo(42+x,56,83+x,30);ctx.stroke();
        for(let j=0;j<12;j++)for(const d of [-1,1]){
          ctx.beginPath();ctx.ellipse(x+32+4*j+9*d,104-j*6.1+d*4.6,16-j*.65,3.2,d>0?-.25:1.5,0,pi*2);
          ctx.fillStyle=d<0?'#3c6554':'#759160';ctx.fill();
        }
      }else{
        rect(x,51,62,6,'#f8d792');rect(x+33,85,54,6,'#a8ccb9');
        for(let j=0;j<16;j++)for(let k=0;k<8;k++){
          const u=x+k*12;
          if(j%5!==4||k<5)rect(u,29+5.8*j,6+4*Math.cos(k*j+x),1.7,'#756e5d');
        }
      }
    }
  }
  tile(4,'#1c323c');rect(0,0,256,7,'#627381');rect(0,7,46,121,'#17252a');
  for(let k=0;k<18;k++){
    rect(6,11+k*6,22+8*Math.sin(k),2,'#95adac');
    const x=56+(k%5)*6;
    rect(x,13+k*6,16+k%3*8,2,['#d19079','#fcd48a','#7abebf'][k%3]);
    rect(x+37,13+k*6,30+Math.sin(k)*16,2,'#d7dbd6');
  }
  rect(183,7,73,121,'#eceee9');rect(191,17,34,4,'#256b6c');
  for(let j=0;j<9;j++){
    const h=13+4*j+9*Math.sin(j);
    rect(191+j*6,79-h,4,h,j===5?'#cd8742':'#387e7b');
    rect(191,89+4*j,39+13*Math.cos(j),2,'#9aabaa');
  }
  tile(5,'#c2dbdf');ctx.fillStyle='#fff2ca';ctx.beginPath();ctx.arc(173,29,15,0,pi*2);ctx.fill();
  for(let j=0;j<4;j++)for(let x=0;x<256;x++){
    const y=36+j*18+16*Math.sin(x/47+j*2)+6*Math.sin(x/13+j)+2*Math.cos(x*4);
    rect(x,y,1,128-y,['#7aa1aa','#457b86','#255660','#143d42'][j]);
  }
  const texture=new T.CanvasTexture(sheet);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

// Build indexed rings and strips directly into shared buffers. This avoids
// creating hundreds of short-lived Mesh/Geometry pairs when crossing a door.
function batch(){
  return {positions:[],colors:[],indices:[],uv:[]};
}
function mesh(batch,material,name){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(batch.positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(batch.colors,material.transparent?4:3));
  if(batch.uv.length)geometry.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));
  geometry.setIndex(batch.indices);
  geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const part=new T.Mesh(geometry,material);part.name=name;return part;
}

export function addRoomDetails(info,model){
  if(info.id==='esb-atrium')return addEsbDetails(info,model,batch,mesh);
  addAtriumDetails(info,model,batch,mesh);
  addStudyDetails(info,model,batch,mesh);
  addSportsDetails(info,model,batch,mesh);
  addGalleryDetails(info,model,batch,mesh);
  const body=batch(),print=batch(),metal=batch(),shade=batch();
  const tint=new T.Color();
  let x,y,z,c,s,serial=0;
  function vertex(b,u,h,v,color){
    const i=b.positions.length/3;
    b.positions.push(x+c*u+s*v,y+h,z+c*v-s*u);
    tint.setHex(color);b.colors.push(tint.r,tint.g,tint.b);
    return i;
  }
  function link(b,bottom,top,n){
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      b.indices.push(bottom+i,top+i,top+j,bottom+i,top+j,bottom+j);
    }
  }
  // Horizontal contours, from bottom to top. Front is local +Z.
  function shell(b,n,rows,shape){
    let previous;
    for(const [h,w,d,color,dz=0] of rows){
      const base=b.positions.length/3;
      for(let i=0;i<n;i++){
        const [u,v]=shape(i,n);
        vertex(b,u*w,h,v*d+dz,color);
      }
      if(previous!==undefined)link(b,previous,base,n);
      previous=base;
    }
    for(let i=1;i<n-1;i++)b.indices.push(previous,previous+i+1,previous+i);
  }
  const circle=(i,n)=>[Math.cos(i*2*pi/n),Math.sin(i*2*pi/n)];
  function turn(b,rows){
    shell(b,20,rows.map(([h,r,color])=>[h,r,r,color]),circle);
  }
  function box(u,h,v,w,d,t,col,b=body){
    const dx=w/2,dz=d/2;
    const rim=[[u-dx,v-dz],[u+dx,v-dz],[u+dx,v+dz],[u-dx,v+dz]];
    for(let i=0;i<4;i++){
      const [p,q]=rim[i],[r,k]=rim[(i+1)%4],j=vertex(b,p,h,q,col);
      vertex(b,p,h+t,q,col);vertex(b,r,h+t,k,col);vertex(b,r,h,k,col);
      b.indices.push(j,j+1,j+2,j,j+2,j+3);
    }
    const j=b.positions.length/3;
    for(const [a,bz] of rim)vertex(b,a,h+t,bz,col);
    b.indices.push(j,j+2,j+1,j,j+3,j+2);
  }
  // A slightly curved spread uses separate strips for the centre fold.
  function face(tile,width,v0,h0,v1,h1,u0=-.5,u1=.5,lift=0,rise=0){
    const start=print.positions.length/3;
    for(const [u,t,offset] of [[u0,0,lift],[u0,1,lift],[u1,1,rise],[u1,0,rise]]){
      vertex(print,u*width,(t?h1:h0)+offset,t?v1:v0,0xffffff);
      print.uv.push(((tile%2)*256+1+(u+.5)*254)/512,1-(Math.floor(tile/2)*128+1+126*t)/384);
    }
    print.indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  function cord(points,r,color,b=body){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const tube=new T.TubeGeometry(curve,points.length+1,r,5);
    const base=b.positions.length/3,positions=tube.attributes.position;
    for(let j=0;j<positions.count;j++)vertex(b,positions.getX(j),positions.getY(j),positions.getZ(j),color);
    for(const i of tube.index.array)b.indices.push(base+i);
    tube.dispose();
  }
  function bottle(col){
    turn(body,[[0,.034,ink],[.008,.041,ink],[.016,.041,col],[.183,.041,col],[.194,.039,col],[.208,.028,col]]);
    turn(metal,[[.208,.028,silver],[.217,.027,silver],[.217,.031,ink],[.239,.031,ink],[.242,.028,ink]]);
    cord([[-.026,.231,0],[-.024,.259,0],[0,.264,0],[.024,.257,0],[.026,.231,0]],.0045,ink);
  }
  function coffee(){
    turn(body,[[0,.029,0xddd3bd],[.004,.032,paper],[.125,.046,paper]]);
    turn(body,[[.027,.036,0x915b39],[.035,.037,0xbf8a59],[.083,.042,0xb77d49],[.086,.042,0x8a583c]]);
    turn(body,[[.124,.048,ink],[.13,.049,ink],[.132,.044,0x434446],[.14,.042,ink],[.144,.04,ink],[.144,.035,ink],[.14,.033,0x111718]]);
    box(0,.14,.033,.018,.007,.005,0x101215);
  }
  function keyboard(){
    face(0,.373,.371,.0229,.493,.0229);
    if(serial%13===1||serial%17===6){
      face(serial%3===0?5:4,.536,.195,.509,.195,.201);
    }
    cord([[.128,.014,.37],[.158,.004,.32],[.151,.004,.244],[.112,.016,.189],[.051,.08,.135]],.0025,0x555c5e);
    cord([[.273,.018,.405],[.305,.004,.354],[.314,.004,.234],[.221,.004,.121],[.037,.046,.116]],.0022,0x52595c);
    box(.270,.031,.421,.006,.025,.002,0x9da5a4);
  }
  function laptop(){
    box(0,0,0,.34,.223,.004,ink);
    box(0,.004,0,.342,.226,.011,silver,metal);
    box(0,.015,.065,.132,.078,.0008,0x939fa5,metal);
    box(0,.0158,.065,.129,.075,.0007,0xbdc7c8,metal);
    face(1,.309,-.095,.016,.017,.016);
    cord([[-.157,.018,-.107],[.157,.018,-.107]],.007,ink);
    const front=[[-.17,.014,-.101],[.17,.014,-.101],[.17,.232,-.15],[-.17,.232,-.15]];
    const back=front.map(([xx,h,v])=>[xx,h,v-.008]);
    function panel(points,color,b){
      const i=b.positions.length/3;
      for(const p of points)vertex(b,...p,color);
      b.indices.push(i,i+1,i+2,i,i+2,i+3);
    }
    panel(front,ink,body);panel([...back].reverse(),silver,metal);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      panel([front[i],back[i],back[j],front[j]],silver,metal);
    }
    face(info.id==='fsc-atrium'||serial%3===1?5:4,.323,-.146,.222,-.103,.031);
    box(-.001,.226,-.148,.005,.001,.002,0x6a7c80,metal);
  }
  function book(offset,h,v,w,d,t,col){
    box(offset,h,v,w,d,.0028,col);
    box(offset,h+.0028,v,w-.01,d-.008,t-.0056,0xeadfc7);
    box(offset,h+t-.0028,v,w,d,.0028,col);
    box(offset-w/2+.003,h,v,.006,d,t,col);
    for(const p of [-.102,-.094,.096]){
      box(offset-w/2-.0004,h+t*.18,v+p,.001,t*.19,t*.64,0xdfb56b,metal);
    }
  }
  function books(col){
    book(0,0,0,.192,.244,.038,col);
    book(.006,.038,-.006,.176,.233,.028,ink);
    book(-.009,.066,.007,.147,.215,.02,paper);
    box(-.009,.086,.005,.147,.007,.0007,col);
    box(-.009,.086,-.038,.084,.025,.0007,col);
    box(.04,.086,0,.006,.216,.001,col);
  }
  function spread(field,col){
    box(0,0,0,.317,.219,.004,col);
    box(0,.004,0,.309,.213,.012,paper);
    const fold=[[-.5,.0003],[-.19,.008],[-.044,.007],[0,.0003],[.052,.007],[.15,.009],[.5,.0003]];
    for(let i=1;i<fold.length;i++){
      const [l,h]=fold[i-1],[r,k]=fold[i];
      face(field?3:2,.31,-.107,.016,.107,.016,l,r,h,k);
    }
    box(.017,.016,.117,.008,.024,.001,0x954333);
    pen(-.187,0);
  }
  function pen(u,h){
    cord([[u-.018,h+.005,-.068],[u+.018,h+.005,.064]],.005,ink);
    cord([[u-.018,h+.005,-.068],[u-.009,h+.005,-.035]],.0065,silver,metal);
    cord([[u-.018,h+.01,-.068],[u-.009,h+.012,-.03]],.0018,ink);
    cord([[u+.018,h+.005,.064],[u+.02,h+.005,.073]],.0029,silver,metal);
  }
  function folio(col){
    book(0,0,0,.17,.231,.019,col);pen(.036,.019);
    box(-.049,.019,0,.006,.231,.001,ink);
    for(let i=0;i<3;i++)box(.088,.011-i*.002,.075-i*.031,.023,.02,.0006,[0xf3df75,0x75c1be,0xce8558][i]);
  }
  function pack(col){
    const round=(i,n)=>{
      const [u,v]=circle(i,n);
      return [Math.sign(u)*Math.abs(u)**.62,Math.sign(v)*Math.abs(v)**.62];
    };
    shell(body,20,[[0,.122,.069,ink],[.021,.147,.087,ink],[.068,.152,.096,col],
      [.26,.15,.091,col],[.327,.133,.081,col],[.384,.095,.068,col],[.41,.041,.042,col]],round);
    shell(body,20,[[.039,.104,.028,ink,.095],[.055,.128,.038,col,.095],
      [.152,.124,.042,col,.095],[.177,.113,.029,ink,.091],[.19,.104,.025,col,.087]],round);
    cord([[-.044,.392,0],[-.035,.441,0],[.026,.448,0],[.053,.387,0]],.009,ink);
    for(const side of [-1,1]){
      cord([[side*.08,.344,-.071],[side*.101,.273,-.127],[side*.102,.163,-.139],[side*.139,.06,-.05]],.018,ink);
      cord([[side*.151,.151,.027],[side*.14,.314,.023],[side*.087,.395,.023],[0,.414,.022]],.0047,ink);
      cord([[side*.12,.163,.108],[side*.089,.169,.125],[0,.17,.134]],.003,ink);
    }
    box(0,.098,.135,.058,.006,.038,0xa36e47);
    box(0,.106,.142,.039,.001,.002,paper);
    box(-.068,.136,.133,.008,.004,.037,silver,metal);
    cord([[.117,.358,.03],[.125,.345,.046],[.123,.318,.05]],.004,silver,metal);
  }
  // The hall's large shadow map cannot resolve millimetre-sized gaps. Give
  // the base of each object a soft contact penumbra on its actual support.
  function contact(w,d,round=false,center=0){
    const n=16;
    for(const [radius,alpha] of [[.73,.36],[1,.22],[1.24,0]]){
      const base=shade.positions.length/3;
      for(let i=0;i<n;i++){
        let [u,v]=circle(i,n);
        if(!round){u=Math.sign(u)*Math.abs(u)**.39;v=Math.sign(v)*Math.abs(v)**.39}
        vertex(shade,u*w*radius,.0013,center+v*d*radius,0x241a11);
        shade.colors.push(alpha);
      }
      if(radius===.73){
        for(let i=1;i<n-1;i++)shade.indices.push(base,base+i+1,base+i);
      }else{
        for(let i=0;i<n;i++){
          const j=(i+1)%n;
          shade.indices.push(base+i,base-n+i,base-n+j,base+i,base-n+j,base+j);
        }
      }
    }
  }
  layout(info.id,(kind,u,h,v,angle)=>{
    if(!info.solids?.some(([l,b,r,t])=>u>=l&&u<=r&&v>=b&&v<=t))return;
    x=u;y=h;z=v;c=Math.cos(angle);s=Math.sin(angle);
    const col=covers[serial++%covers.length];
    switch(kind){
      case 'keys':keyboard();contact(.194,.071,false,.432);break;
      case 'coffee':coffee();contact(.036,.036,true);break;
      case 'stack':books(col);contact(.102,.124);break;
      case 'pack':pack([0x2b4347,0x334262,0x643d37][serial%3]);contact(.157,.121,true);break;
      case 'flask':bottle(col);contact(.043,.043,true);break;
      case 'field':case 'notes':spread(kind==='field',col);contact(.16,.11);break;
      case 'laptop':laptop();contact(.172,.114);break;
      case 'folio':folio(col);contact(.09,.119);break;
    }
  });
  if(body.indices.length)model.add(mesh(body,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.74}),'Study objects'));
  if(metal.indices.length)model.add(mesh(metal,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.32,metalness:.47}),'Brushed metal'));
  if(print.indices.length)model.add(mesh(print,new T.MeshStandardMaterial({
    vertexColors:true,map:printSheet(),roughness:.54}),'Study prints'));
  if(shade.indices.length)model.add(mesh(shade,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false}),'Desk contact'));
}
