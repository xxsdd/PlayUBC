import {elevation,lobbyDoors,ribbon} from './survey-faces.js';

// The Balmoral, 5615 Hampton Place (VBL10175).
// West entrance, east garden elevation and the two rooflines:
// https://theuniversityhomes.ca/the-balmoral.html
// The local x axis follows the 10 m brick bay at the north-west corner.
// Dimensions are in metres. Window subdivisions and colours are estimates.
const brick='#a76f58',edge='#e9e8df',steel='#bdc5c3',stone='#bcb5a7';
const reveal='#413933',sky='#89aaba',rail='#9fc4cf';

function windowBay(f,x,w,y,t,d,k,wide=false){
  const l=x-w/2,r=x+w/2;
  // Reserve the separate reveal and sill geometry for the street storeys.
  if(y<9){
    f.panel(l-.084,r+.084,y-.086,t+.083,d,reveal);
    f.shelf(l-.072,r+.072,y-.066,d+.014,d+.171,stone);
  }
  f.panel(l-.063,r+.063,y-.067,t+.063,d+.023,edge);
  // Stable room lighting without diagonal bands of lit units.
  const room=Math.imul(k*853+Math.round(x*53+y*23),0x9e3779b1)>>>24;
  f.panel(l,r,y,t,d+.044,k%3===0?sky:'#9bbbc6',
    room<102?'warmglass':room>211?'darkglass':'glass');
  const split=x+(wide?w*.18:0);
  f.panel(split-.031,split+.031,y,t,d+.068,edge);
  if(wide)f.panel(x-w*.26,x-w*.26+.048,y,t,d+.068,edge);
  if(y<12)f.panel(l,wide?x-w*.26:split,y+.58,y+.628,d+.067,steel);
}

function guard(f,l,r,y,z){
  const high=y+1.04;
  f.panel(l,r,y+.042,high,z,rail,'poolglass');
  f.panel(l,r,high,high+.062,z,edge);
  const n=Math.ceil((r-l)/(y>25?1.97:1.56));
  for(let j=0;j<=n;j++){
    const u=l+.029+(r-l-.058)*j/n;
    f.panel(u-.029,u+.029,y,high,z+.012,edge);
  }
}

// Thin projecting slabs and clear returns. All of the guards share one
// transparent batch. Opaque horizontal cap rails read at street distance.
function balcony(f,l,r,y,d,out,wrap=false){
  const z=d+out,high=y+1.04;
  f.shelf(l,r,y-.13,d,z,'#897f75','concrete');
  f.shelf(l,r,y,d,z,stone,'concrete');
  f.panel(l,r,y-.13,y,z,edge);
  guard(f,l,r,y,z);
  if(wrap)for(const u of [l,r]){
    f.jamb(u,y-.13,y,d,z,edge);
    f.jamb(u,y+.042,high,d,z,rail,'poolglass');
    f.jamb(u,high,high+.06,d,z,edge);
  }
}

function longFace(f,base,top,count,level,seed){
  const mid=f.L/2,rise=(top-base)/count;
  const half=level===0?3.08:level===1?3.8:2.87;
  // Full-height white-framed glazing in front of the lower suites.
  // It gives way to recessed terraces at the first setback.
  if(level===0){
    f.box(mid,(top+base)/2,.81,half*2,top-base,1.68,'#c3cfd0');
  }else f.panel(mid-half,mid+half,base,top,.035,reveal);
  for(const sign of [-1,1]){
    const first=mid+sign*(half+.52);
    f.box(first,(top+base)/2,.16,.89,top-base,.36,brick,'brick');
    const bay=mid+sign*(mid-(level?4.3:1.99));
    if(level)f.box(bay,(top+base)/2,.31,2.73,top-base,.66,edge);
    for(let i=0;i<count;i++){
      const y=base+i*rise,k=seed+19*i+(sign+1)*3;
      if(!level){
        for(let j=0;j<3;j++){
          const x=mid+sign*(5.27+2.92*j);
          windowBay(f,x,2.34,y+.55,y+rise-.49,.063,k+7*j+i+j,true);
        }
        windowBay(f,bay,2.73,y+.14,y+rise-.17,.067,k+4,true);
        balcony(f,bay-1.59,bay+1.59,y+.025,.01,1.29,true);
      }else{
        if(level===2&&i===count-1)continue;
        windowBay(f,bay,2.49,y+.09,y+rise-.28,.657,k+2,true);
        windowBay(f,mid+sign*5.88,1.95,y+.53,y+rise-.45,.06,k+3);
        windowBay(f,mid+sign*(mid-1.4),1.94,y+.28,y+rise-.22,.058,k+6);
      }
    }
  }
  for(let i=0;i<count;i++){
    const y=base+rise*i,k=seed+23*i;
    if(!level){
      ribbon(f,mid-half+.037,mid+half-.037,y+.09,y+rise-.26,1.69,1.27,k,edge);
      f.panel(mid-half,mid+half,y+.65,y+.70,1.713,edge);
    }else if(level===2&&i===count-1){
      f.box(mid,y+rise*.5,.343,mid*2,rise,.695,edge);
      ribbon(f,.22,f.L-.22,y+.13,y+rise-.24,.72,1.32,k,edge);
      balcony(f,.06,f.L-.06,y+.03,.69,1.22,true);
    }else{
      ribbon(f,mid-half+.11,mid+half-.11,y+.02,y+rise-.15,.092,1.65,k,reveal);
      if(i>0)balcony(f,mid-half+.04,mid+half-.04,y+.01,.07,1.24,true);
    }
  }
}

function shortFace(f,base,top,count,level,seed){
  const m=f.L/2,rise=(top-base)/count;
  // On the return faces brick piers run uninterrupted to each setback.
  const pier=level===0?1.23:.51;
  for(const s of [-1,1]){
    const x=m+s*(m+3.14)/2,w=m-3.14;
    f.box(x,(base+top)/2,pier/2-.016,w,top-base,pier+.032,brick,'brick');
    for(let i=0;i<count;i++){
      const y=base+rise*i,k=seed+23*i+(s+1)*2;
      if(!level){
        const a=m+s*4.58,b=m+s*8.49;
        windowBay(f,a,1.53,y+.59,y+rise-.52,pier+.034,k);
        windowBay(f,b,1.74,y+.59,y+rise-.52,pier+.034,k+3);
        windowBay(f,m+s*(m-1.02),1.47,y+.15,y+rise-.2,pier+.033,k+6);
      }else{
        windowBay(f,x-s*1.69,2.19,y+.34,y+rise-.34,pier+.04,k,true);
        windowBay(f,x+s*1.59,2.76,y+.16,y+rise-.14,pier+.04,k+3,true);
        if(i>0&&(s===1||level===2))
          balcony(f,x+s*1.59-1.53,x+s*1.59+1.53,y+.02,pier+.01,1.22,true);
      }
    }
    if(!level){
      const u=m+s*(m-2.64);
      f.box(u,(base+top)/2,pier+.091,.31,top-base,.22,'#995846','brick');
    }
  }
  // The entrance side has alternating white spandrels and open balconies.
  const width=level?3:2.62;
  f.panel(m-3.13,m+3.13,base,top,.024,reveal);
  f.box(m+width/2,(base+top)/2,pier*.36,width,top-base,pier*.81,edge);
  for(let i=0;i<count;i++){
    const y=base+rise*i;
    windowBay(f,m-1.49,2.43,y+.11,y+rise-.16,.048,seed+i*9,true);
    if(!level||i>0)balcony(f,m-3,m-.064,y+.027,.028,pier+.15);
    ribbon(f,m+.059,m+width-.055,y+.32,y+rise-.24,pier*.765+.046,1.24,seed+i*3,edge);
  }
}

function lobby(g,f,deck){
  const m=f.L/2,low=f.grade(m,.28)+.06;
  const head=deck-.14;
  f.panel(m-3.42,m+3.42,low-.42,head,.055,reveal);
  ribbon(f,m-3.29,m+3.29,low+.071,head-.05,.1,1.05,3,edge,true);
  lobbyDoors(g,f,m,low,.18,'#a09077');
  f.box(m,low-.21,.72,6.73,.41,1.5,stone,'stone');
  // A light glazed canopy spans the driveway. Keep the central lane open.
  const y=low+3.59,span=13.23;
  f.shelf(m-2.18,m+2.18,y,.21,span,rail,'skyglass');
  for(const side of [-1,1]){
    f.box(m+side*2.21,y,span*.5, .19,.28,span,edge);
    for(const depth of [1.02,span-.44]){
      const x=m+side*2.01,h=f.grade(x,depth)-.15;
      f.box(x,(y+h)/2,depth,.47,y-h,.45,brick,'brick');
      f.box(x,y-.21,depth,.59,.17,.57,stone,'concrete');
      f.box(x,h+.36,depth,.53,.72,.53,stone,'stone');
    }
  }
  for(let i=0;i<=9;i++)f.box(m,y+.023,.26+(span-.26)*i/9,4.38,.124,.068,steel);
  f.box(m,y,span+.045,4.65,.33,.152,edge);
  f.box(m,y-.098,1.03,2.63,.055,.21,'#ffdc9d','light');
  const x=m+6.19,d=4.1,h=f.grade(x,d);
  f.box(x,h+.46,d,5.01,1.54,.39,'#adaba2','stone');
  f.box(x,h+1.245,d,5.17,.12,.56,stone,'concrete');
  f.box(x,h+.72,d+.214,3.73,.79,.097,'#42362a','metal');
  g.sign('B A L M O R A L',f.at(x,h+.725,d+.268),3.4,.655,f.yaw,'#ecd09c','#47392f');
}

// One continuous standing-seam barrel terminated by two glazed arches.
function crown(g,at,bottom,roof){
  const width=11.13,depth=10.57,steps=20,skyline='#35788e';
  const rise=roof-bottom,radius=(width*width+rise*rise)/(2*rise);
  const profile=x=>roof-radius+Math.sqrt(radius*radius-x*x);
  for(let j=0;j<steps;j++){
    const l=width*(2*j/steps-1),r=width*(2*(j+1)/steps-1);
    const y=profile(l),t=profile(r);
    g.quad([at(l,y,depth),at(r,t,depth),at(r,t,-depth),at(l,y,-depth)],skyline,'metal');
    for(const s of [-1,1]){
      const z=depth*s;
      g.quad([at(l,y-.22,z),at(r,t-.22,z),at(r,t,z),at(l,y,z)],edge,'metal');
      const a=at(l,bottom,z-.034*s),b=at(r,bottom,z-.034*s);
      const c=at(r,t,z-.034*s),d=at(l,y,z-.034*s);
      const mat=(j*13+s*3)%23<6?'warmglass':'glass';
      if(j===0)g.tri([a,b,c],sky,mat);
      else if(j===steps-1)g.tri([a,b,d],sky,mat);
      else g.quad([a,b,c,d],sky,mat);
      if(j>0)g.quad([at(l-.037,bottom,z),at(l+.037,bottom,z),
        at(l+.037,y-.218,z),at(l-.037,y-.218,z)],edge,'metal');
    }
  }
  for(const s of [-1,1])for(const dy of [1.22,2.85]){
    const w=Math.sqrt(radius**2-(radius-rise+dy)**2)-.22;
    g.beam(at(-w,bottom+dy,s*depth),at(w,bottom+dy,s*depth),.085,.073,edge);
  }
}

export function residence(g,b){
  const [x,z]=b[3][0][0],a=Math.atan2(2,10),cs=Math.cos(a),sn=Math.sin(a);
  const at=(u,y,v)=>[x+3.2+u*cs-v*sn,g.base+y,z+14+u*sn+v*cs];
  const ringPoint=(u,v)=>{const [X,,Z]=at(u,0,v);return [X,Z]};
  const block=(w,d,y,t,col,kind='concrete')=>g.box(at(0,(t+y)/2,0),[2*w,t-y,2*d],col,kind,-a);
  const crownBase=b[1]-4.49;
  const stages=[[16.54,12.58,3.3,25.77,8],[15.09,11.74,25.77,37.12,4],[13.36,10.28,37.12,crownBase,3]];
  for(const [level,[w,d,start,top,count]] of stages.entries()){
    const ring=[ringPoint(-w,-d),ringPoint(-w,d),ringPoint(w,d),ringPoint(w,-d)];
    if(level===0)block(w+.048,d+.048,-3.01,-.12,stone,'stone');
    block(w,d,level?start:-.12,top-.025,brick,'brick');
    const lip=level===0?1.59:level===1?1.04:.74;
    for(let k=0;k<4;k++){
      const f=elevation(g,ring,k);
      if(k%2)longFace(f,start,top,count,level,k+level*5);
      else shortFace(f,start,top,count,level,k+level*5);
      if(level<2)guard(f,.05-lip,f.L+lip-.05,top+.059,lip-.05);
      if(!level){
        for(let j=0;j<6;j++){
          if(k===0&&(j===2||j===3))continue;
          const x=(j+.5)*f.L/6;
          windowBay(f,x,f.L/6-.62,.12,start-.41,.061,j+5*k,true);
        }
        if(k%2===0){
          for(const s of [-1,1]){
            for(const dx of [4.01,8.38,12.2]){
              const u=f.L/2+s*dx,foot=Math.min(-.34,f.grade(u,1.21)-.27);
              f.box(u,start/2+.054,.55,.54,start-.108,1.24,brick,'brick');
              f.box(u,(foot+.15)*.5,.56,.67,.15-foot,1.31,stone,'stone');
            }
            f.box(f.L/2+s*(f.L/4+1.55),start-.09,.64,f.L/2-2.94,.24,1.42,edge);
          }
        }
        if(!k)lobby(g,f,start);
      }
    }
    block(w+lip,d+lip,top-.074,top+.059,edge);
  }
  crown(g,at,crownBase+.063,b[1]);
}
