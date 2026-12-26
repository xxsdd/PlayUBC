import {ShapeUtils,Vector2} from 'three';
import {elevation,ribbon,lobbyDoors,streetFixtures} from './survey-faces.js';

export function cedarObstacles(b){
  const f=elevation({base:0},b[3][0],2);
  return [...b[3],...streetFixtures(f,[[13.18,3.2,.62,.72],[5.35,4.24,4.49,.39],[4.79,4.86,4.94,.88]])];
}

const white='#e4e1d8',steel='#282f35',tan='#c8b194',glass='#a3bfc6',pitch=2.88;

// A projecting deck, dark cap rail and clear guard with returns at both ends.
function balcony(f,a,b,y,d){
  const x=d-.085,n=Math.ceil((b-a)/1.42);
  f.shelf(a,b,y,-.04,d,white,'concrete');
  f.shelf(a,b,y-.16,-.04,d,'#c8c6be','concrete');
  f.panel(a,b,y-.16,y,d,white);
  f.panel(a,b,y,y+1.03,x,glass,'poolglass');
  f.panel(a,b,y+1.03,y+1.09,x,steel);
  for(let i=0;i<=n;i++){
    const u=a+(b-a)*i/n;
    f.panel(u-.018,u+.018,y,y+1.05,x+.025,steel);
  }
  for(const u of [a,b]){
    f.jamb(u,y-.16,y,0,d,white);
    f.jamb(u,y,y+1.03,.1,x,glass,'poolglass');
    f.jamb(u,y+1.03,y+1.09,.1,x,steel);
  }
}

// Entrance on the recessed south-west face. Laminated beams carry the
// curved glass awning, spanning the drive-side walk to the courtyard.
function entry(g,f,y){
  const m=9.17,h=u=>y+3.63+.52*Math.cos((u-8.62)*.626)+.1*(u-m);
  ribbon(f,7.3,11.18,y,5.2,.092,.89,3,steel,true);
  lobbyDoors(g,f,m,y,.17,steel);
  for(let i=0;i<19;i++){
    const a=5.71+i*.54,b=a+.54;
    for(const d of [.82,2.42,4.02])
      g.beam(f.at(a,h(a),d),f.at(b,h(b),d),.226,.49,'#ae5c25','wood');
    f.box(a,h(a)+.29,2.19,.072,.11,4.39,steel);
    g.quad([f.at(a,h(a)+.353,.08),f.at(b,h(b)+.353,.08),
      f.at(b,h(b)+.353,4.32),f.at(a,h(a)+.353,4.32)],glass,'poolglass');
  }
  f.box(13.18,2.02,3.2,.62,6.31,.72,white,'concrete');
  f.box(10.76,4.88,3.21,10.51,.68,.7,white);
  f.box(10.76,5.15,1.71,10.53,.22,3.45,white);
  for(const x of [6.25,14.89]){
    f.box(x,h(x)-.17,2.13,.122,.19,4.23,steel);
    g.beam(f.at(x,h(x)-.17,4.21),f.at(x,4.86,3.21),.042,.043,steel);
  }
  f.box(m,y+2.62,.17,1.88,.35,.06,steel);
  g.sign('5410',f.at(m,y+2.62,.21),.87,.27,f.yaw,'#ede3ca',steel);
  f.box(5.35,y+.57,4.24,4.49,1.19,.39,'#9e9d98','concrete');
  g.sign('C E D A R   W A L K',f.at(5.52,y+.72,4.45),3.85,.86,f.yaw,'#f3e8da','#27282c');
  for(let k=0;k<9;k++){
    const x=2.67+k*.53;
    f.box(x,f.grade(x,4.8)+.22,4.86,.71,.57+.09*Math.sin(k),.88,'#4a642d','boxwood');
  }
  for(const q of [7,9.24,11.5])f.box(q,4.49,3.24,.19,.055,.18,'#ffe1a0','light');
}

export function cedar(g,b){
  const r=b[3][0],deck=5.28,roof=deck+15*pitch;
  const pane=(f,a,z,h,k)=>ribbon(f,a,z,h+.12,h+pitch-.06,.072,1.36,k,steel);
  for(let j=0;j<r.length;j++){
    const f=elevation(g,r,j),l=f.L;
    f.panel(0,l,-2.1,deck+3*pitch,0,tan,'brick');
    f.panel(0,l,deck+3*pitch,roof,0,white,'concrete');
    f.box(l/2,roof,.36,l+.38,.24,1.94,white);
    if(l<3)continue;
    for(let i=0;i<15;i++){
      const y=deck+i*pitch,k=i*61+j;
      const bay=(a,b)=>{
        ribbon(f,a,b,y+.59,y+pitch-.32,.052,.89,k,steel);
        f.panel(a,b,y+.55,y+.62,.11,steel);
        f.panel(a,a+.83,y+1.22,y+1.28,.09,steel);
        f.shelf(a,b,y+.55,0,.13,'#aaa89f');
      };
      if(j===0||j===2){
        if(j===0){
          bay(3.77,5.63);bay(7.25,8.85);
          pane(f,0,3.23,y,k);
          balcony(f,-1.31,3.12,y,1.72);
        }else{
          bay(3.11,5.08);
          pane(f,6.44,l,y,k);
          balcony(f,11.11,l+1.52,y,1.76);
          if(i%2===0||i<3)f.shelf(3.51,11.11,y-.08,0,1.72,white);
          f.panel(6.48,11.1,y+.14,y+.71,.09,'#667982');
        }
      }else if(j===7){
        pane(f,0,6.29,y,k);pane(f,l-6.29,l,y,k+9);
        for(let z=7.25;z<24;z+=3.62)bay(z,z+1.91);
        balcony(f,0,6.19,y,1.59);balcony(f,l-6.19,l,y,1.49);
        if(i%2===0)f.panel(6.2,l-6.2,y,y+.076,.05,'#a29f98');
      }else if(j===6){
        const x=l*.5;
        pane(f,.05,l-.04,y,k);
        for(const u of [x-2.45,x+1.36])f.panel(u,u+1.05,y,y+pitch,.127,i<3?tan:white,i<3?'brick':'concrete');
        balcony(f,0,x-3.45,y,1.36);
        balcony(f,x+3.45,l,y,1.39);
      }else{
        pane(f,.05,l-.04,y,k);
        f.panel(4.1,6.36,y,y+pitch,.13,i<3?tan:white,i<3?'brick':'concrete');
        balcony(f,l-5.21,l,y,1.59);
      }
    }
    const y=f.grade(l*.51);
    if(j===2)entry(g,f,y);
    const end=j===2?6.1:l-.42;
    for(let u=.52;u<end-1.42;u+=2.84){
      ribbon(f,u,u+1.48,y+.24,deck-.57,.065,.78,j,steel);
      for(const t of [2.13,2.73,4.13])f.panel(u,u+1.49,t,t+.07,.093,steel);
      f.box(u+.74,y+.21,.09,1.65,.095,.25,'#ada59a','concrete');
    }
    if(j===0){
      f.panel(l,l+2.66,deck,roof,-1.31,'#51555c');
      f.jamb(l+2.66,deck,roof,-2.88,-1.31,white);
      f.shelf(l,l+2.66,deck-.15,-2.88,0,tan);
      f.shelf(l,l+2.66,roof,-2.88,.92,white);
      for(let i=0;i<15;i++){
        const h=deck+i*pitch;
        ribbon(f,l+.03,l+2.61,h+.12,h+pitch-.08,-1.21,1.28,i,steel);
        f.shelf(l,l+2.66,h,-1.27,0,white);
        balcony(f,l-.1,l+2.64,h,1.36);
      }
    }
  }
  for(const t of ShapeUtils.triangulateShape(r.map(v=>new Vector2(...v)),[]))
    g.tri(t.map(i=>[r[i][0],g.base+roof,r[i][1]]),'#8c8880','metal');
  const f=elevation(g,r,7),x=f.L*.5;
  f.box(x,roof+1.35,-13.2,21,2.68,14.2,'#7897a2','glass');
  f.box(x,roof+2.75,-13.2,23,.24,16.4,white);
  f.box(x,roof+4.18,-13.2,15.3,2.68,6.67,'#565654');
  for(let i=0;i<18;i++)f.box(x-7.61+i*.894,roof+4.21,-13.2,.102,2.75,7.03,steel);
}
