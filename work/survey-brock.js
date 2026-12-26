import {elevation,ribbon,lobbyDoors} from './survey-faces.js';

// Brock South, viewed from Walter Gage Road. Folded screen and atrium:
// https://hcma.ca/project/ubc-brock-commons-phase-2/
// The wall relief and the roof plant are approximations in metres.
const dark='#2b2b32',white='#ece9e1',wood='#af8156';

function screen(g,f){
  const m=69,y=f.grade(m,-1.04)+.045,d=-1.27;
  const at=(i,j,z)=>f.at(m+1.3*i,y+(5.56-y)*j/6,z);
  f.panel(m-9.11,m+9.11,y-.55,5.76,d-.035,dark);
  for(let i=-7;i<7;i++)for(let j=0;j<6;j++){
    if(i>=-1&&i<1&&j<2)continue;
    const p=[at(i,j,d),at(i+1,j,d),at(i+1,j+1,d),at(i,j+1,d)];
    const c=at(i+(j%2?.35:.65),j+(i%2?.28:.72),d+.26);
    for(let k=0;k<4;k++)g.tri([p[k],p[(k+1)%4],c],
      ['#973944','#b44a4d','#c75e49','#a83847'][k],'metal');
  }
  f.box(m,y-.32,d+.6,3.9,.63,1.78,'#b3aca4','concrete');
  lobbyDoors(g,f,m,y,d+.04,dark);
  g.sign('BROCK COMMONS SOUTH',f.at(m+4.43,y+1.8,d+.31),3.84,.4,f.yaw);
}

export function brock(g,b){
  const front=elevation(g,b[3][0],2);
  const point=(x,d)=>{const [X,,Z]=front.at(x,0,-d);return [X,Z]};
  function shell(l,r,a,z,bottom,top,col){
    const ring=[point(l,a),point(r,a),point(r,z),point(l,z)];
    front.box((l+r)/2,(bottom+top)/2,-(a+z)/2,r-l,top-bottom,z-a,col);
    return ring.map((_,k)=>elevation(g,ring,k));
  }
  const deck=1.43,terrace=14.5,ledge=18.6;
  const ground=shell(1.15,79.08,1.72,20.61,-4.46,deck,dark);
  for(const f of ground)ribbon(f,.04,f.L-.04,-4.31,deck-.05,.06,1.41,5);
  const entry=ground[0],mid=35.3,y=entry.grade(mid)+.04;
  lobbyDoors(g,entry,mid,y,.12,dark);
  entry.box(mid,y-.25,.74,5.2,.49,1.55,white,'concrete');
  screen(g,front);

  // White folded fins shift half a module between levels. The central
  // opening widens as it rises, exposing the glazed atrium below.
  const cut=deck+(terrace-deck)/3;
  const pod=shell(0,80.1,0,22.08,cut,terrace,dark);
  front.box(29,(deck+cut)/2,-11.04,58,cut-deck,22.08,dark);
  front.box(69.05,(deck+cut)/2,-12.94,22.1,cut-deck,18.28,dark);
  front.shelf(0,58,deck-.025,-22.08,0,wood,'wood');
  front.shelf(58,80.1,deck-.025,-22.08,-3.8,wood,'wood');
  front.shelf(58,80.1,cut-.025,-3.8,0,wood,'wood');
  ribbon(front,58,80,deck-.1,cut,-3.71,1.54);
  ribbon(pod[1],0,3.8,deck-.1,cut,-1.05,1.2);
  front.shelf(64,74,cut-.062,-.67,-.51,'#ffd3a2','light');
  for(const [k,f] of pod.entries()){
    const n=k%2?7:26,p=f.L/n;
    for(let j=0;j<4;j++){
      const h=deck+j*(terrace-deck)/3,t=j===3?ledge:h+(terrace-deck)/3;
      const l=!j&&k===1?3.8:j===3&&(k===1||k===2)?38:0;
      const r=!j&&!k?58:j===3&&!k?42:f.L;
      if(l>=r)continue;
      ribbon(f,l,r,h+.038,t,.051,1.45,13*j+k,dark);
      for(let i=0;i<n;i++){
        const x=(i+((j===1||j===3&&i%4)?.72:.34))*p;
        if(x<l||x>r||!k&&Math.abs(x-36.45)<[3,5,7,3][j])continue;
        const a=Math.max(l,x-.84),b=Math.min(r,x+.84);
        f.panel(a,b,h,t,.58,white);
        for(const u of [a,b])f.jamb(u,h,t,.017,.58,'#c4c2bb');
        f.shelf(a,b,h,0,.58,wood,'wood');
        for(let u=a+.25;u<b;u+=.375)f.panel(u,u+.058,h,t,.61,'#c5c3bb');
      }
    }
    if(k!==3){
      const l=k===0?42:0,r=k===2?38:f.L;
      f.panel(l,r,terrace,terrace+1.25,.25,'#92a0ad','poolglass');
      f.panel(l,r,terrace+1.25,terrace+1.33,.25,dark);
      for(let x=l;x<r;x+=1.8)f.panel(x,x+.04,terrace,terrace+1.26,.28,dark);
    }
  }
  front.box(21,16.55,-11,42,4.1,21.91,dark);
  front.box(55.5,16.52,-11.4,27,4.13,16.9,dark);
  ribbon(front,42.05,69,14.59,18.53,-2.84,1.35);
  ribbon(pod[1],3,19.5,14.59,18.53,-11,1.4,5);
  ribbon(pod[2],11.1,38,14.59,18.53,-2.14,1.41);
  for(let i=0;i<3;i++)front.box(74,14.73,-3.5-i*7.5,7,.46,2,'#9b9180','stone');
  for(let j=0;j<4;j++)front.box(35.7,deck+4.23*j,-.37,12,.16,2.11,wood,'wood');

  const roof=b[1]-1.79;
  const tower=shell(.72,69.37,2.55,19.73,ledge-.05,roof,'#48454b');
  for(const [k,f] of tower.entries()){
    const n=Math.round(f.L/2.94),p=f.L/n;
    for(let i=0;i<n;i++){
      const x=(i+.5)*p;
      f.panel(x-.76,x+.76,ledge,roof-.15,.033,dark);
      for(let j=0;j<8;j++){
        const h=ledge+j*(roof-ledge)/8;
        const seed=Math.imul(31*i+j*17+7*k,0x9e3779b1);
        const key=Math.imul(seed^(seed>>>16),0x45d9f3b)>>>24;
        const w=i%5?.548:.663;
        f.panel(x-w,x+w,h+.48,h+2.29,.065,'#7392a2',
          key<77?'warmglass':key>158?'darkglass':'glass');
        f.panel(x-.24,x-.18,h+.47,h+2.3,.096,dark);
        if(i<n-1&&key%3)f.panel(x+.77,x+p-.77,h,h+2.66,.031,key%2?'#534e53':'#413f47');
      }
    }
    f.box(f.L*.5,roof,.02,f.L+.17,.16,.3,dark);
  }
  front.box(15,roof+.895,-10.55,9,1.79,12.8,'#b9babe');
  front.box(34,roof+.045,-11.4,65,.12,15,'#a4a6a4');
  for(let i=0;i<9;i++){
    const x=23+i*4.3;
    front.box(x,roof+.54,-9.1,3.63,1.08,6.7,'#8a8985');
    front.box(x,roof+.62,-15.46,3.88,1.27,3.64,'#626565');
  }
}
