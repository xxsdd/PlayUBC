import * as T from 'three';
import {ground,world} from './simulation.js';
import site from './library-site.json';
import profiles from './tree-profiles.json';

// Packed elevations parallel to Main Mall. Each layer is 352 m along the
// avenue and 48 m tall. Channels hold facade tone, foliage and window lighting.
// The library and tower silhouettes follow model-library.py and ladner-clock.js.
let panorama;
export function gardenElevations(){
  if(panorama)return panorama;
  const pixelsPerMetre=globalThis.__ubcMobile?2.5:5;
  const canvas=document.createElement('canvas');
  canvas.width=352*pixelsPerMetre;canvas.height=6*48*pixelsPerMetre;
  const ctx=canvas.getContext('2d');
  const [ox,oz]=site.origin,[c,s]=site.axis;
  let seed=437;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const place=(row,v,y)=>ctx.setTransform(pixelsPerMetre,0,0,-pixelsPerMetre,
    (v+358)*pixelsPerMetre,canvas.height-(48*row+y-83)*pixelsPerMetre);
  const block=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  const circle=(x,y,r,color)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  };
  function facade(a,b,h,levels,pitch=3.5){
    block(a,-3,b-a,h+3,'#a70000');
    const count=Math.round((b-a)/pitch),w=(b-a)/count;
    for(let i=0;i<count;i++)for(let f=0;f<levels;f++){
      const x=a+(i+.065)*w,y=(f+.16)*h/levels;
      block(x,y,.87*w,.74*h/levels,rand()<.23?'#3f00a9':'#400000');
      block(x+.41*w,y,.14,.74*h/levels,'#930000');
    }
    block(a,h-.35,b-a,.4,'#dc0000');
  }
  const base=id=>site.buildings.find(b=>b.id===id).base;
  // East and west ends of the view down Library Garden.
  place(0,0,base('VBL10080'));
  facade(-342,-280,19.4,4);facade(-247,-208,19.4,4);
  facade(-280,-247,15.6,3);
  for(const z of [-275,-251.7])facade(z-4.25,z+4.25,12.95,2,2);
  block(-271,0,15.35,18,'#780000');
  ctx.beginPath();ctx.moveTo(-271,18);ctx.lineTo(-263.4,21.56);ctx.lineTo(-255.65,18);ctx.fill();
  for(const z of [-268.3,-263.4,-258.5]){
    const w=z===-263.4?5.25:1.76;
    block(z-w/2,9.25,w,4.15,'#32006c');circle(z,13.4,w/2,'#32006c');
  }
  place(1,0,base('VBL10154'));
  facade(-294,-228,17.15,4,4);
  ctx.fillStyle='#680000';ctx.beginPath();ctx.ellipse(-263.1,17.15,7.1,3.65,0,0,Math.PI*2);ctx.fill();
  facade(-270,-256,17.2,8,1.9);
  // The clock is at a different depth from the old library behind it.
  const ring=world.buildings.find(b=>b[0]==='Ladner Clock Tower')[3][0];
  const cx=ring.reduce((a,p)=>a+p[0],0)/ring.length,cz=ring.reduce((a,p)=>a+p[1],0)/ring.length;
  place(2,(cx-ox)*s+(cz-oz)*c,Math.max(...ring.map(p=>ground(...p)))+.18);
  block(-2.035,0,4.07,36.88,'#c10000');block(-.17,0,.34,31.8,'#3a0000');
  for(let j=0;j<8;j++)block(-1.45+j*.375,29.25,.205,2.75,'#340000');
  circle(0,34.18,1.16,'#340000');circle(0,34.18,.96,'#ee00fa');
  place(3,0,base('VBL10109'));facade(-256,-241,5.75,2,1.75);

  // Narrow branches remain visible between the leaves, including in winter.
  ctx.lineCap='round';
  for(const [i,[x,z,height]] of world.trees.entries()){
    const u=(x-ox)*c-(z-oz)*s,v=(x-ox)*s+(z-oz)*c;
    if(v< -346||v> -12)continue;
    const garden=v< -205&&v> -319&&u>29&&u<102;
    if(!garden&&Math.abs(Math.abs(u)-15)>4)continue;
    const row=garden?(u>69?2:3):u>0?4:5;
    const h=Math.min(32,height||11),w=Math.min(h*1.22,profiles[i][1]||h*.67);
    place(row,v,ground(x,z));
    block(-.18,0,.36,h*.72,'#240000');
    ctx.strokeStyle='#280000';
    for(let j=0;j<26;j++){
      const t=j/26,side=j%2?1:-1;
      const a=side*(.16+rand()*.30)*w*(1.-t*.57),b=(.37+.53*t+rand()*.09)*h;
      ctx.lineWidth=.12+rand()*.13;
      ctx.beginPath();ctx.moveTo(0,b*.69);ctx.lineTo(a*.62,b*.84);ctx.lineTo(a,b);ctx.stroke();
      const color=['#005400','#007700','#009500','#004400'][j%4];
      for(let k=0;k<13;k++){
        circle(a+(rand()-.5)*w*.26,b+(rand()-.5)*h*.18,.10+w*rand()*.062,color);
      }
    }
  }
  panorama=new T.CanvasTexture(canvas);
  return panorama;
}

// Rear wall and desk silhouettes are independent planes. Their parallax is
// evaluated from the camera ray in the fragment shader, without another pass.
let interior;
export function readingRooms(){
  if(interior)return interior;
  const scale=globalThis.__ubcMobile?.5:1;
  const canvas=document.createElement('canvas');canvas.width=1024*scale;canvas.height=512*scale;
  const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
  const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  let seed=114;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<8;i++){
    const x=i*128;
    // Back wall, ceiling, light fixture and intermittent book stacks.
    box(x,0,128,256,'#aba38e');box(x,0,128,40,'#68675e');box(x,228,128,28,'#484441');
    box(x+6,40,7,191,'#51483d');
    if(i%3!==1){
      box(x+21,92,91,136,'#393432');
      for(let row=0;row<5;row++){
        const y=115+row*26;
        box(x+20,y,93,3,'#938067');
        for(let j=0;j<21;j++){
          const h=11+rand()*11;
          box(x+25+4*j,y-h,3,h,['#825c49','#73776d','#555e6a','#a88f69'][Math.floor(rand()*4)]);
        }
      }
    }else{
      box(x+30,69,77,62,'#7d786d');box(x+34,73,69,54,'#dad1bc');
    }
    box(x+25,23,1,26,'#43423d');box(x+99,23,1,26,'#43423d');
    box(x+19,45,87,5,'#534e47');box(x+19,50,87,5,'#ffffff');
    ctx.save();ctx.translate(0,256);
    box(x+7,175,116,6,'#6a4b36');
    for(const leg of [12,109])box(x+leg,181,4,75,'#393737');
    if(i%3!==0){
      box(x+43,143,44,26,'#29292c');box(x+63,167,4,9,'#393536');
      box(x+27,171,36,32,'#333538');box(x+43,201,4,37,'#2f2f32');
    }else{
      box(x+47,169,41,6,'#d3b894');box(x+29,143,2,32,'#242730');
      box(x+26,139,33,6,'#d9cc9d');
    }
    ctx.restore();
  }
  interior=new T.CanvasTexture(canvas);interior.wrapS=T.RepeatWrapping;
  return interior;
}
