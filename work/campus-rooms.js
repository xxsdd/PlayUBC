import * as T from 'three';

// Six uses, eight variations, two depths. The upper six rows are rear walls
// and the lower six are transparent foreground furniture. No external assets.
let rooms,grain;
export function roomAtlas(){
  if(rooms)return rooms;
  const scale=globalThis.__ubcMobile?.5:1;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1536*scale;
  const d=canvas.getContext('2d');
  let seed=1065;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const box=(x,y,w,h,color)=>{d.fillStyle=color;d.fillRect(x,y,w,h);};
  const bookColors=['#623f32','#796957','#5c6c73','#7e8277','#997349','#b6976f'];
  function shelf(x,y,w,h,count){
    box(x,y,w,h,'#453e36');
    for(let i=1;i<=count;i++){
      const bottom=y+i*h/count-3;
      for(let u=x+4;u<x+w-7;u+=5){
        if(rand()<.14)continue;
        const size=(.45+rand()*.37)*h/count;
        box(u,bottom-size,4,size,bookColors[Math.floor(rand()*bookColors.length)]);
      }
      box(x,bottom,w,2,'#b18b64');
    }
  }
  function screen(x,y){
    box(x,y,38,21,'#242b30');box(x+16,y+20,5,5,'#414548');
  }
  for(let role=0;role<6;role++)for(let j=0;j<8;j++){
    d.setTransform(scale,0,0,scale,j*192*scale,role*128*scale);
    const warm=role===1||role===4;
    const left=j%2===0,off=left?18:103;
    box(0,0,192,128,warm?'#beaa8a':'#a2a7a7');
    box(0,0,192,16,warm?'#807262':'#797e80');box(0,110,192,18,'#5c534b');
    box(0,18,7,95,'#716558');
    if(role===0){
      box(0,0,192,128,'#363c40');box(0,0,192,12,'#626568');box(32,5,12,120,'#616364');
      box(0,96,192,32,'#4f4f4c');box(102,18,68,3,'#d5d6cc');
    }else if(role===1){
      box(off,34,57,39,'#605248');box(off+4,38,49,31,left?'#8b998e':'#b79978');
      box(off+12,47,32,15,left?'#757f75':'#d9bd98');
      if(j%3===0)shelf(120-off*.80,39,50,72,4);
      else{
        box(156-off,66,3,39,'#554535');box(142-off,54,31,17,'#fff2b1');
      }
    }else if(role===3){
      for(let i=1;i<5;i++){
        box(i*38,17,4,98,'#414953');
        box(i*38-32,73,29,35,'#606463');
      }
      box(18,20,156,4,'#f5f8ef');
    }else{
      if(role===4||j%3===1)shelf(10,38,169,73,4);
      else{
        box(off-8,30,80,53,'#575f61');box(off-5,33,74,47,'#d4d5ca');
        if(role===2)shelf(left?107:13,35,69,77,4);
        else box(left?133:53,26,32,85,'#78766c');
      }
      box(35,17,122,4,'#fafbef');box(36,21,120,2,'#cfcec2');
    }
    d.translate(0,768);
    if(role===0){
      box(0,84,192,5,'#8d8d86');box(0,100,192,4,'#65696a');
    }else if(role===1){
      box(off-8,84,81,31,'#414949');box(off-15,91,95,27,'#535c58');
      box(off-8,89,36,8,'#95846d');box(off+35,89,35,8,'#736757');
      box(134-off,96,41,5,'#654532');box(152-off,100,4,22,'#3c3129');
    }else if(role===3){
      box(23,71,54,47,'#525452');box(81,90,82,28,'#494743');
    }else if(role===4){
      box(6,88,180,39,'#745947');box(1,84,190,5,'#c29a75');screen(off,59);
      for(let k=0;k<3;k++){
        box(40+k*51,0,2,39,'#4a4136');box(31+k*51,35,21,6,'#f9d28c');
      }
    }else{
      box(9,85,174,6,'#716556');box(15,91,5,37,'#393939');box(171,91,5,37,'#393939');
      screen(off+12,60);if(j%3!==1)screen(left?112:38,60);
      box(off+37,80,29,21,'#36393a');box(off+50,100,4,26,'#434542');
    }
  }
  rooms=new T.CanvasTexture(canvas);rooms.wrapS=T.RepeatWrapping;
  return rooms;
}

// Shared, repeatable data channels for mineral grain, vertical runoff and
// irregular foliage edges. Mip filtering removes speckle as a facade recedes.
export function surfaceNoise(){
  if(grain)return grain;
  const data=new Uint8Array(256*256*4);
  let seed=309;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let x=0;x<256;x++){
    let stripe=rand();
    for(let y=0;y<256;y++){
      const i=(y*256+x)*4;
      stripe=.974*stripe+.026*rand();
      data[i]=rand()*255;data[i+1]=Math.max(0,Math.min(255,(stripe-.5)*630+128));
      data[i+2]=rand()*255;data[i+3]=255;
    }
  }
  grain=new T.DataTexture(data,256,256);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;
  grain.generateMipmaps=true;grain.needsUpdate=true;
  return grain;
}
