import {elevation,lobbyDoors,ribbon} from './survey-faces.js';

// Saltwater residences at Student Union Boulevard and Wesbrook Mall.
// Built exterior and porch details:
// https://www.bushbohlman.com/projects/ubc-pacific-residence/
// https://planning.ubc.ca/pacific-residences
// Footprints and roof heights are surveyed. Unseen room divisions, reveal
// dimensions and the precise pattern of the shelter glass are estimates.
const charcoal='#292d34',timber='#ba8757',alloy='#bcc5c5',frame='#20292c';
// The white glazed masonry reads as an almost continuous surface. Use the
// pale mineral finish here rather than tinting the high-contrast red brick.
const herring={wall:'#e7e7e3',finish:'stone',panel:'#edeff1',edge:'#c2c5c4',shade:'#a1a09c'};
const sturgeon={wall:'#484c56',finish:'brick',panel:'#333945',edge:'#323741',shade:'#292d37'};

function bay(g,f,x,y,width,rise,index,skin,cap){
  const l=x-width/2,r=x+width/2,b=y+.61,t=y+rise-.55;
  const split=l+width*.305;
  const seed=Math.imul(index,0x9e3779b1);
  const room=Math.imul(seed^(seed>>>16),0x45d9f3b)>>>24;
  f.panel(l,r,b,t,.022,frame);
  f.panel(l+.067,r-.067,b+.065,t-.065,.042,room%2?'#88a2a8':'#8fa9a2',
    room<84?'warmglass':room>163?'darkglass':'glass');
  f.panel(split-.03,split+.03,b,t,.065,frame);
  if(index%7===1||y<9)f.panel(l,split,b+.54,b+.595,.064,frame);
  // Alternating folded returns on one side of an opening. A long blade
  // extends above the top row to meet the parapet at an angle.
  const side=index%3===1?1:-1,a=side===1?r:l;
  const w=index%5!==0||cap?side*(index%4?.43:.62):0;
  if(w){
    g.quad([f.at(a,b,.03),f.at(a+w,b,.23),f.at(a+w,t,.23),f.at(a,t,.03)],skin.panel,'metal');
    f.jamb(a+w,b,t,.008,.23,skin.shade);
    g.tri([f.at(a,b,.03),f.at(a+w,b,.23),f.at(a+w,b,.011)],skin.shade,'metal');
  }
  const start=Math.min(l,a+w),end=Math.max(r,a+w);
  g.quad([f.at(start,t,.23),f.at(end,t,.23),f.at(r,t,.018),f.at(l,t,.018)],skin.shade,'metal');
  if(cap){
    g.quad([f.at(start,t,.23),f.at(end,t,.23),f.at(r+.36,cap,.09),f.at(l-.36,cap,.09)],skin.panel,'metal');
  }
}

// Blank corner bays as seen from the junction and the covered plaza,
// reading from the lowest residential row upwards.
const herringEnds=['10010','10100'];
const sturgeonEnds=['010011000','001001000'];

function stack(g,f,k,base,top,white){
  const skin=white?herring:sturgeon,floors=white?5:9;
  const long=f.L>30,n=long?15:5,pitch=f.L/n,rise=(top-base-.46)/floors;
  const court=k===(white?0:3);
  f.panel(0,f.L,base,top,0,skin.wall,skin.finish);
  for(let i=0;i<n;i++){
    const u=(i+.5)*pitch;
    if(court&&(i===3||i===11)){
      // Floor-to-floor stair glazing cuts a continuous slot on the garden side.
      const l=u-.94,r=u+.94;
      f.panel(l,r,base,top,.024,charcoal);
      for(let j=0;j<floors;j++){
        const y=base+rise*j;
        f.panel(l+.066,r-.066,y+.045,y+rise-.032,.053,'#41657a','glass');
      }
      continue;
    }
    if(!white&&(i%5===1||i%5===2||(long&&i%5===4)))
      f.panel(u-pitch*.391,u+pitch*.391,top-2*rise-.45,top,.014,skin.panel);
    for(let j=0;j<floors;j++){
      if(!long&&(i===0||i===4)&&(white?herringEnds:sturgeonEnds)[i/4][j]==='0')continue;
      const index=131*(k+1)+53*i+37*j;
      const width=long?(index%5===2?1.68:2.12):1.55;
      bay(g,f,u,base+j*rise,width,rise,index,skin,j===floors-1?top:0);
    }
  }
  f.box(f.L/2,top+.054,-.052,f.L+.12,.126,.31,skin.edge);
  f.box(f.L/2,base+.025,-.018,f.L+.05,.085,.15,skin.shade);
}

function drum(g,f,u,d,base,top){
  const segment=i=>[u+.48*Math.cos(i*Math.PI/6),d+.48*Math.sin(i*Math.PI/6)];
  for(let i=0;i<12;i++){
    const [a,b]=segment(i),[c,e]=segment(i+1);
    g.quad([f.at(a,base,b),f.at(c,base,e),f.at(c,top,e),f.at(a,top,b)],'#bdb6a7','concrete');
  }
}

function portal(g,f,x,d,w,name){
  const y=f.grade(x,d)+.038;
  f.box(x,y-.23,d+.41,w,.45,.95,'#b5b1a9','concrete');
  lobbyDoors(g,f,x,y,d+.058,frame);
  f.box(x,y+2.63,d+.056,2.25,.38,.093,charcoal);
  g.sign(name,f.at(x,y+2.63,d+.108),2.15,.325,f.yaw);
}

function woodCeiling(f,l,r,y,d,e){
  f.shelf(l,r,y,d,e,timber,'wood');
  for(let i=l+.45;i<r;i+=.66)f.shelf(i,i+.024,y-.018,d,e,'#72533a','wood');
  for(let i=l+1.4;i<r-1;i+=3.31){
    f.shelf(i,i+.127,y-.03,d+.72,d+1.69,'#ffdea2','light');
    f.shelf(i,i+.127,y-.03,e-2.91,e-1.94,'#ffdea2','light');
  }
}

function corner(g,faces,low,deck){
  // Herring opens onto the junction, with concrete drums supporting a
  // deep timber soffit. The south lobby wall turns back along Wesbrook.
  const [west,south,east,north]=faces;
  const depth=10.25,returnAt=4.83;
  const L=south.L;
  woodCeiling(south,0,L,deck-.019,-depth,0);
  south.panel(-.025,L+.025,low,deck,-depth,herring.wall,herring.finish);
  south.box(6.87,(deck+low)*.5,-7.55,2.71,deck-low,5.59,herring.edge,'concrete');
  const h=south.grade(6.87,-4.71);
  south.panel(6.05,7.68,h+.84,h+1.65,-4.69,charcoal);
  for(let i=0;i<8;i++)south.panel(6.11,7.62,h+.87+i*.094,h+.915+i*.094,-4.66,'#49535a');
  south.panel(7.97,L,low,deck,-returnAt,frame);
  ribbon(south,8.13,L-.1,low+.25,deck-.78,-returnAt+.064,1.35,6,frame,true);
  ribbon(south,8.13,L-.1,deck-.74,deck-.09,-returnAt+.063,1.35,6,frame);
  portal(g,south,10.54,-returnAt+.094,3.2,'HERRING HOUSE');
  for(const u of [4.57,11.98])drum(g,south,u,-1.49,low,deck);
  south.box(L-1.21,deck+.53,.12,2.01,.36,.13,charcoal);
  g.sign('Wesbrook Mall',south.at(L-1.21,deck+.53,.196),1.96,.34,south.yaw);
  east.panel(returnAt,18.78,low,deck,0,frame);
  ribbon(east,returnAt+.05,18.73,low+.29,deck-.78,.062,1.42,10,frame);
  ribbon(east,returnAt+.05,18.73,deck-.74,deck-.094,.062,1.42,10,frame);
  east.box(18.89,(deck+low)/2,-.92,.31,deck-low,1.91,herring.shade,'concrete');
  // Beneath the five typical floors the sloping site exposes extra rooms.
  for(const [f,l,r] of [[west,0,west.L-depth],[east,18.93,east.L],[north,0,north.L]]){
    const n=Math.round((r-l)/3.7),w=(r-l)/n;
    f.panel(l,r,low,deck,0,herring.wall,herring.finish);
    for(let i=0;i<n;i++){
      const x=l+(i+.5)*w;
      if(f===north&&i===1)continue;
      for(let j=0;j<2;j++){
        const y=deck-(2-j)*2.5,d=Math.max(y+.14,f.grade(x)+.29),t=y+2.02;
        f.panel(x-.77,x+.77,d,t,.044,charcoal);
        f.panel(x-.69,x+.69,d+.078,t-.074,.066,'#6b8a92',(i+j)%3?'glass':'warmglass');
        f.panel(x-.21,x-.155,d,t,.092,frame);
      }
    }
  }
  west.box(west.L-depth,(low+deck)/2,-.22,.28,deck-low,.46,herring.edge,'concrete');
}

function glassShelter(g,f){
  // Detached shelter on the west plaza. Leave the pedestrian path beside
  // the building clear and follow the local crossfall at each support.
  const start=-.27,end=f.L+.12,d=3.03,e=9.4,y=f.grade(f.L/2,5)+3.68;
  const mid=(start+end)/2,z=(d+e)/2;
  f.shelf(start,end,y,d,e,'#62b8c8','skyglass');
  for(const v of [d,e])f.box(mid,y+.08,v,end-start,.21,.115,alloy);
  for(let i=0;i<=6;i++){
    const u=start+i*(end-start)/6;
    f.box(u,y+.079,z,.104,.21,e-d,alloy);
    if(i<6){
      const half=(end-start)/12;
      g.beam(f.at(u,y+.081,d),f.at(u+2*half,y+.081,e),.096,.105,alloy);
      // Blue bands below the clear roof, following the steel cross braces.
      for(let j=0;j<5;j++){
        const point=(m,offset)=>f.at(u+half*(.47+.85*m+.38*Math.sin(m*Math.PI))+offset,
          y-.053,d+(e-d)*m);
        const a=j/5,b=(j+1)/5;
        g.quad([point(a,-.17),point(a,.17),point(b,.17),point(b,-.17)],'#47b7c8','metal');
      }
    }
    if(i%2===1){
      const h=f.grade(u,z);
      f.box(u,(y+h-.15)*.5,z,.24,y-h+.15,.44,alloy);
      f.box(u,h+.31,z,.38,.88,.61,'#adafae','concrete');
      f.box(u,h+2.04,z+.24,.096,2.41,.048,'#f6edcd','light');
    }
  }
  for(const i of [1,2]){
    const x=start+i*(end-start)/3,h=f.grade(x,z+.71);
    f.box(x,h+.15,z+.71,4.68,.54,.77,'#c6bfb2','concrete');
    for(let j=0;j<4;j++)f.box(x,h+.46,z+.41+j*.19,4.69,.093,.17,'#ac815a','wood');
  }
}

function boulevard(g,faces,low,deck){
  const [plaza,road]=faces;
  for(const [k,f] of faces.entries()){
    const n=k%2?9:3,w=f.L/n;
    f.panel(0,f.L,low,deck,0,charcoal);
    for(let i=0;i<n;i++){
      const l=w*i+.061,r=l+w-.122;
      if(k>=2&&i%3===1){
        f.panel(l,r,low,deck,.074,sturgeon.wall,sturgeon.finish);
        continue;
      }
      ribbon(f,l,r,low+.27,deck-.94,.075,1.44,13*i+k,frame);
      ribbon(f,l,r,deck-.91,deck-.11,.07,1.44,17*i+k,frame);
      if(k<2)f.box(l,(deck+low)/2,.132,.09,deck-low,.18,charcoal);
    }
    const v=k<2?.84:.3;
    f.box(f.L*.5,deck-.07,v*.5-.03,f.L+.13,.17,v+.06,'#ba8654','wood');
    f.box(f.L*.5,deck-.027,v,f.L+.14,.082,.078,sturgeon.wall);
  }
  const u=16.56;
  portal(g,road,u,.14,3.52,'STURGEON HOUSE');
  const y=road.grade(u,.3)+3.37;
  road.shelf(u-3.6,u+3.6,y,.13,2.19,'#94b1ba','skyglass');
  for(let j=-3;j<=3;j++)road.box(u+1.19*j,y,1.16,.085,.11,2.15,alloy);
  road.box(u,y,2.2,7.27,.17,.13,alloy);
  for(const offset of [-2.74,2.74])
    g.beam(road.at(u+offset,y,1.96),road.at(u+offset,y+.68,.16),.076,.072,alloy);
  road.shelf(u-1.3,u+1.3,y-.069,.61,.76,'#ffe0b1','light');
  glassShelter(g,plaza);
}

function plantRoom(f,top,roof,white){
  // The roof plant is off-centre in both orthophotos.
  const x=white?30.3:16.15,d=white?-7.63:-7.23;
  f.box(x,top+.19,d,white?23.91:17.5,.31,8.3,'#b8bdbe','concrete');
  const h=roof-top;
  f.box(x+1.55,top+h*.5,d-1,white?15.71:13.82,h,3.6,'#d2d1ca');
  f.box(x-4.67,top+h*.386,d+1.62,4.68,h*.772,3.09,'#848989');
  for(let j=0;j<4;j++)f.box(x-6+j*.87,top+h*.77,d+1.62,.58,.14,2.75,charcoal);
  if(white)f.box(x+11.47,top+h*.45,d+2,6.48,h*.9,6.67,'#deded9');
}

export function hall(g,b){
  const ring=b[3][0],white=b[6]==='VBL10383';
  const faces=ring.map((_,i)=>elevation(g,ring,i));
  const deck=white?4.35:3.03,top=b[1]-(white?3.09:1.92);
  const low=Math.min(...faces.map(f=>f.grade(0)))-1.01;
  for(const [k,f] of faces.entries())stack(g,f,k,deck,top,white);
  const lid=y=>ring.map(([x,z])=>[x,g.base+y,z]);
  g.quad(lid(top),'#c3c4bd','concrete');
  g.quad(lid(deck),'#b8a087','wood');
  if(white)corner(g,faces,low,deck);
  else boulevard(g,faces,low,deck);
  plantRoom(faces[white?0:1],top,b[1],white);
}
