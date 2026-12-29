// Recreation Centre North, DP21004 sheets A2.01, A3.00 and A3.01.
// The campus polygon is the edge of the cantilever, not the ground floor.
// Keep the north-south breezeway between the fitness wing and the courts.
import {elevation,lobbyDoors} from './survey-faces.js';
import {triangulate} from './exchange-field.js';

function frame(b){
  const [,a,c]=b[3][0],yaw=Math.atan2(a[1]-c[1],c[0]-a[0]);
  const C=Math.cos(yaw),S=Math.sin(yaw);
  const xy=(x,z)=>[a[0]+C*x+S*z,a[1]-S*x+C*z];
  const u=([x,z])=>(x-a[0])*C-(z-a[1])*S;
  return {xy,u,yaw};
}

export function recreationObstacles(b){
  const {xy}=frame(b),[nw,sw]=b[3][0];
  const foot=[nw[0]+(sw[0]-nw[0])*.815,nw[1]+(sw[1]-nw[1])*.815];
  return [
    [nw,foot,xy(17.65,-6.3),xy(17.65,-1.6),xy(23.64,-1.6),xy(26.91,-10),
      xy(26.91,-34.6),xy(22,-34.6),xy(18.35,-42.93)],
    [xy(31.73,-43),xy(31.73,-4.57),xy(71.9,-4.57),xy(71.9,-15.7),
      xy(85.5,-15.7),xy(95.6,-20.1),xy(99.9,-24.5),xy(99.9,-43),
      xy(90.2,-43),xy(85.4,-45.1),xy(67.44,-45.1),xy(64.9,-43)]
  ];
}

const charcoal='#41454a',ink='#1a2023',trim='#242a2e',grey='#575d60';
const silver='#a9aeac',gold='#ebb937',lamp='#fff4d9',soffit='#34383a';
const deck=4.34,head=9.49;
const height=x=>x<27?13.51+x*.136:17.182-(x-27)*.057;

// Raised ribs give changing highlights at grazing angles. Split the
// pitched fascia at its high point instead of stretching a gable texture.
function fold(g,f,l,r,y,h,H=h,pitch=.55){
  const n=Math.round((r-l)/pitch),step=(r-l)/n;
  const roof=x=>h+(H-h)*(x-l)/(r-l);
  g.quad([f.at(l,y),f.at(r,y),f.at(r,H),f.at(l,h)],charcoal,'metal');
  for(let i=0;i<n;i++){
    const a=l+i*step,b=a+.07,t=roof(a),u=roof(b);
    const col=i%5===2?'#626769':'#53585a';
    g.quad([f.at(a,y),f.at(b,y,.092),f.at(b,u,.092),f.at(a,t)],col,'metal');
    f.jamb(b,y,u,0,.092,ink);
  }
  g.quad([f.at(l,h-.096,.098),f.at(r,H-.096,.098),
    f.at(r,H,.098),f.at(l,h,.098)],trim,'steel');
  g.quad([f.at(l,h,-.16),f.at(r,H,-.16),f.at(r,H,.098),f.at(l,h,.098)],grey,'steel');
  f.panel(l,r,y,y+.063,.1,ink,'steel');
}
function curtain(f,l,r,y,t,n,kind='skyglass',hue='#7393a1'){
  const w=(r-l)/n;
  for(let k=0;k<n;k++){
    const x=l+w*k;
    f.panel(x+.036,x+w-.036,y+.057,t-.057,-.041,hue,kind);
    f.panel(x-.036,x+.036,y,t,.083,trim);
    f.jamb(x+.036,y,t,-.045,.083,grey);
    f.jamb(x-.036,y,t,-.045,.083,ink);
  }
  f.panel(r-.036,r+.036,y,t,.083,trim);
  f.jamb(r-.036,y,t,-.045,.083,grey);
  for(const a of [y,t-.066])f.panel(l,r,a,a+.066,.058,ink);
}

// The indoor running track is visible behind a continuous high strip of
// windows. Three-dimensional reveals leave room for its handrail and lights.
function track(f,l,r){
  const n=Math.round((r-l)/1.14);
  curtain(f,l,r,deck,head,n);
  f.panel(l,r,deck,deck+.65,.003,'#57666e');
  f.panel(l,r,deck+.65,deck+.72,.027,ink);
  f.jamb(l,deck,head,-3.35,0,trim);
  f.jamb(r,deck,head,-3.35,0,trim);
  f.panel(l,r,deck,head,-3.35,'#777c7e','matte');
  f.panel(l,r,deck+.52,deck+1.58,-3.32,'#d69e24','light');
  f.shelf(l,r,deck+.3,-3.35,0,'#59686a','matte');
  f.shelf(l,r,head-.17,-3.35,0,soffit);
  f.panel(l,r,deck+1.41,deck+1.47,-.33,silver,'steel');
  for(let i=0;i<n;i+=4){
    const x=l+(r-l)*i/n;
    f.panel(x,x+.11,deck,head,-1.97,grey,'steel');
    f.shelf(x+.28,Math.min(x+3.6,r),head-.27,-1.76,-1.52,lamp,'light');
  }
}
function entry(g,f,m,title='REC NORTH'){
  const y=Math.max(f.grade(m-1.2),f.grade(m),f.grade(m+1.2))+.18;
  lobbyDoors(g,f,m,y,.151,silver);
  f.box(m,y+2.71,.19,3.34,.54,.28,trim);
  g.sign(title,f.at(m,y+2.71,.35),3.24,.49,f.yaw,'#f5f4ea','#23292d');
  f.shelf(m-1.56,m+1.56,y,-.16,.56,silver,'concrete');
  f.panel(m-1.56,m+1.56,y-.46,y,.56,'#72787a','concrete');
}
function panelled(f,light=false){
  const col=light?'#74797b':'#474d50';
  f.panel(0,f.L,-3.85,deck,0,col);
  const n=Math.ceil(f.L/1.22);
  for(let i=0;i<n;i++){
    const x=i*f.L/n;
    f.panel(x,x+.023,-3.6,deck,.018,trim);
  }
  f.panel(0,f.L,deck-.16,deck,.05,ink);
}
function exit(f,x){
  const y=f.grade(x)+.13;
  f.panel(x-.59,x+.59,y-.25,y+2.32,.053,ink);
  f.panel(x-.54,x+.54,y,y+2.24,.071,grey);
  f.panel(x+.34,x+.49,y+.91,y+.96,.091,silver,'steel');
  f.panel(x-.31,x+.31,y+2.54,y+2.65,.109,lamp,'light');
}

// Recessed fitness room behind the west window. Reuse one bank of
// equipment per level rather than the residential window atlas.
function fitness(f,l,r,y,t,n){
  curtain(f,l,r,y,t,n);
  f.shelf(l,r,y+.12,-6.2,.03,'#888279','matte');
  f.shelf(l,r,t-.15,-6.2,.03,soffit);
  f.panel(l,r,y,t,-6.2,'#7f8889');
  f.panel(l,r,y+1.28,y+2.04,-6.14,'#daab3a','light');
  for(const x of [l,r])f.jamb(x,y,t,-6.2,0,trim);
  f.panel(l,r,y+1.24,y+1.31,-.32,silver,'steel');
  f.panel(l,r,y+2.95,y+3.04,.014,trim,'metal');
  for(let k=0;k<n;k++){
    const m=l+(r-l)*(k+.5)/n;
    f.shelf(m-.072,m+.072,t-.19,-5.9,-.37,'#f7f4df','light');
    if(k>0&&k<n-1){
      f.shelf(m-.42,m+.42,y+.35,-2.89,-1.24,trim);
      f.panel(m-.42,m+.42,y+.14,y+.35,-1.24,ink);
      f.panel(m-.061,m+.061,y+.3,y+1.39,-1.53,grey,'steel');
      f.panel(m-.31,m+.31,y+1.25,y+1.58,-1.48,ink);
      f.panel(m-.45,m+.45,y+1.13,y+1.19,-1.57,ink);
    }
  }
}
function passage(g,f){
  const n=Math.round(f.L/1.37);
  curtain(f,0,f.L,-3.4,deck,n,'skyglass','#93adbc');
  f.panel(0,f.L,-3.5,deck,-5.76,'#394147');
  f.shelf(0,f.L,deck-.09,-5.76,0,ink);
  f.shelf(0,f.L,-2.44,-5.76,0,grey);
  for(const a of [0,f.L])f.jamb(a,-3.5,deck,-5.76,0,trim);
  for(let k=1;k<n;k+=2){
    const m=k*f.L/n;
    f.shelf(m-.06,m+.06,deck-.18,-5.4,-.39,lamp,'light');
  }
  // Yellow stair in the central atrium.
  f.shelf(12,13.9,.76,-5.16,-1.42,gold);
  for(let k=0;k<2;k++){
    const x=k?12:3.2,dx=k?-8.8:8.8,y=-2.25+k*3.01,d=k?-3.35:-1.44;
    g.quad([f.at(x,y,d),f.at(x+dx,y+3.01,d),f.at(x+dx,y+4.1,d),f.at(x,y+1.09,d)],gold,'light');
    for(let j=0;j<15;j++){
      const l=x+dx*j/15,r=x+dx*(j+1)/15,h=y+j*3.01/15;
      f.shelf(Math.min(l,r),Math.max(l,r),h,d-1.81,d,gold);
      f.jamb(r,h,h+3.01/15,d-1.81,d,'#bc8b28');
    }
    f.panel(12,13.9,.76,1.86,d,gold,'light');
  }
  f.panel(0,f.L,-3.5,-1.5,.013,trim);
  entry(g,f,f.L-3.35,'FITNESS');
}

function court(g,f,l,r,openLeft,openRight){
  const n=Math.max(1,Math.round((r-l)/1.49));
  curtain(f,l,r,-3.23,deck,n);
  f.panel(l,r,-3.32,-.37,.013,'#6c7479');
  const start=openLeft?l+5.08:l,end=openRight?r-5.08:r;
  f.panel(start,end,-3.5,deck,-5.1,'#b2a088','wood');
  f.panel(start,end,.57,1.38,-5.05,'#383f48','matte');
  f.panel(start,end,2.83,3.97,-5.065,'#797065','light');
  const through=openLeft&&openRight;
  f.shelf(through?l:start,through?r:end,-.36,-5.1,-.032,'#bf9864','wood');
  f.shelf(start,end,-.35,-3.8,-3.706,lamp,'matte');
  if(!openLeft)f.jamb(l,-3.51,deck,-5.1,0,trim);
  if(!openRight)f.jamb(r,-3.51,deck,-5.1,0,trim);
  for(let k=0;k<n;k+=2){
    const a=l+(r-l)*k/n;
    if(a>=start&&a+.31<end)f.shelf(a+.31,Math.min(a+2.78,end),deck-.18,-2.51,-2.25,lamp,'light');
  }
  for(let k=3;k<n-1;k+=10){
    const a=l+(r-l)*k/n;
    if(a<start+1||a>end-1)continue;
    f.panel(a-.052,a+.052,3.16,deck,-3.33,trim,'steel');
    f.panel(a-.95,a+.95,2.51,3.69,-3.28,ink);
    f.panel(a-.88,a+.88,2.57,3.62,-3.26,'#bdc8c8');
    f.panel(a-.35,a+.35,2.66,3.17,-3.21,'#e0dfd7');
    f.panel(a-.31,a+.31,2.71,3.12,-3.19,'#8d9aa2');
    const hoop=(i,y)=>{
      const t=i*Math.PI/5,r=y<2.5?.14:.233;
      return f.at(a+r*Math.cos(t),y,-2.96+r*Math.sin(t));
    };
    for(let i=0;i<10;i++){
      g.quad([hoop(i,2.7),hoop(i+1,2.7),hoop(i+1,2.65),hoop(i,2.65)],'#dc613b','metal');
      g.tri([hoop(i,2.66),hoop(i+.34,2.66),hoop(i+1,2.24)],'#ddd9d0','matte');
    }
  }
}
function pods(g,b){
  const [west,east]=recreationObstacles(b);
  for(let i=0;i<west.length;i++){
    const f=elevation(g,west,i),L=f.L;
    if(i===0){
      fitness(f,0,22.52,-2.76,deck,14);
      fold(g,f,22.52,L,-3.4,deck);
      f.panel(0,22.52,-3.85,-2.5,0,grey,'concrete');
    }else if(i===3||i===4||i===6){
      curtain(f,0,L,-3.54,deck,Math.ceil(L/1.14),'warmglass');
      // Side 6 now has the open court entrance and its own lintel.
      if(i===3)entry(g,f,L/2);
    }else if(i===5){
      passage(g,f);
    }else{
      if(i===8)fold(g,f,0,L,-3.55,deck);
      else panelled(f,true);
      if(i===1)entry(g,f,L-2.6);
      if(i===8)for(const x of [5.2,15.9])exit(f,x);
    }
  }
  for(let i=0;i<east.length;i++){
    const f=elevation(g,east,i),L=f.L;
    if(i===0||i===1||i===11){
      const end=i===1?13.04:L;
      court(g,f,0,end,i!==11,i!==1);
      if(end<L){
        f.panel(end,L,-3.8,deck,0,'#676f71');
        for(let x=end;x<L;x+=1.22)f.panel(x,x+.029,-3.4,deck,.02,trim);
        exit(f,L-3.1);
      }
    }else{
      panelled(f);
      if(i===2||i===6||i===7)exit(f,Math.min(L-1.25,2.4));
      if(i===3){
        f.panel(1.03,L-1,-3.52,deck-.7,.038,ink);
        for(let k=0;k<20;k++){
          const h=deck-.96-.272*k;
          f.panel(1.15,L-1.11,h-.24,h,.073,'#51595b');
        }
      }
    }
  }
}


// Planar roof flanks meet above the passage. The pentagonal dark
// equipment well and twin rooftop units are visible in the 2025 ortho.
function lid(g,ring,site){
  const {xy,u,yaw}=site;
  const P=([x,z],h)=>[x,g.base+h,z];
  const pt=(x,z,h=height(x)+.043)=>P(xy(x,z),h);
  const apex=xy(27,0);
  const roof=point=>P(point,height(u(point))-.051);
  const [a,b,c,d,e,f]=ring;
  g.quad([a,b,apex,f].map(roof),'#c4c6c3','matte');
  g.quad([apex,c,d,f].map(roof),'#c7c7c4','matte');
  g.tri([f,d,e].map(roof),'#c7c7c4','matte');
  for(let j=1;j<5;j++){
    g.tri([a,ring[j],ring[j+1]].map(v=>P(v,deck)),soffit,'metal');
  }
  for(const x of [26.53,40.49,65.46]){
    g.quad([pt(x,-45),pt(x,-2.18),pt(x+.88,-2.18),pt(x+.88,-45)],'#b3b5b2','matte');
  }
  const well=[[67.4,-16],[67.4,-6.75],[74.32,-6.75],[88.27,-13.6],[88.27,-16]];
  for(let i=0;i<well.length;i++){
    const [x,z]=well[i],[X,Z]=well[(i+1)%well.length];
    const w=(a,b,h)=>pt(a,b,height(a)+h);
    if(i>0&&i<well.length-1)g.tri([pt(67.4,-16),pt(x,z),pt(X,Z)],'#30363a','matte');
    g.quad([w(x,z,0),w(x,z,.31),w(X,Z,.31),w(X,Z,0)],grey);
  }
  for(let j=0;j<2;j++){
    const z=-12.84+j*3.04,x=71.9,h=height(x)+.83;
    const box=(y,w,t,d,col)=>g.box(pt(x,z,y),[w,t,d],col,'steel',yaw);
    box(h-.095,6.91,1.72,2.92,silver);
    box(h+.78,6.64,.06,2.61,trim);
    for(let k=0;k<5;k++)for(const v of [-.62,.62]){
      const cx=x+(k-2)*1.26;
      const rim=t=>pt(cx+.54*Math.cos(t),z+v+.54*Math.sin(t),h+.82);
      for(let i=0;i<8;i++){
        const a=i*Math.PI*.25;
        g.tri([pt(cx,z+v,h+.83),rim(a),rim(a+.25*Math.PI)],i%2?grey:'#7e8786','metal');
      }
    }
    const off=.28*j;
    const pipe=(x,z)=>pt(x,z,height(x)+.36);
    g.beam(pipe(75.31,z),pipe(78.42-off,z),.126,.126,silver);
    g.beam(pipe(78.42-off,z),pipe(78.42-off,-13.69-off),.126,.126,silver);
    g.beam(pipe(78.42-off,-13.69-off),pipe(86.9,-13.69-off),.126,.126,silver);
  }
  for(const [x,z,w,d] of [[16.8,-11.7,3.2,3.05],[40.2,-32.42,1,3],[40.9,-18.4,1.1,1.6],[40.85,-13.36,2.07,1.7]]){
    g.box(pt(x,z,height(x)+.31),[w,.77,d],grey,'metal',yaw);
    g.box(pt(x,z,height(x)+.73),[w+.17,.096,d+.16],silver,'metal',yaw);
  }
}

export function recreation(g,b){
  const ring=b[3][0],site=frame(b),{xy,u}=site;
  lid(g,ring,site);
  for(let i=0;i<ring.length;i++){
    const f=elevation(g,ring,i),L=f.L;
    const left=height(u(ring[i])),right=height(u(ring[(i+1)%ring.length]));
    if(i===1){
      fold(g,f,0,27,head,left,height(27));
      fold(g,f,27,L,head,height(27),right);
      for(const x of [41.85,60.64]){
        f.panel(x-1.66,x+1.66,10.5,11.83,.121,ink);
        for(let j=0;j<8;j++){
          const h=10.61+j*.151;
          f.panel(x-1.54,x+1.54,h,h+.071,.15,grey,'steel');
        }
      }
    }else fold(g,f,0,L,head,left,right);

    if(i===0){
      fitness(f,0,22.52,deck,head,14);
      fold(g,f,22.52,L,deck,head);
    }else if(i===4){
      track(f,0,L);
    }else{
      const bands=[[],[[0,6.2],[18.45,31.66],[63.39,67.6]],[[26.86,L]],[[10.81,15.24]],[],[]][i];
      let last=0;
      for(const [l,r] of bands){
        if(l>last)fold(g,f,last,l,deck,head);
        track(f,l,r);
        last=r;
      }
      if(last<L)fold(g,f,last,L,deck,head);
    }
    f.panel(0,L,deck,deck+.17,.126,ink);
    f.panel(0,L,head-.08,head,.123,ink);
    f.shelf(0,L,deck,-.42,.126,trim);
  }
  pods(g,b);

  // Paving follows the same DEM triangles as the character. No slab
  // across the opening, no changes to player or vehicle elevation.
  const pad=(l,r,z,Z,col)=>triangulate(g,[xy(l,z),xy(l,Z),xy(r,Z),xy(r,z)],col,'concrete',.118);
  pad(26.9,31.74,-47.12,2.4,'#aaa79e');
  pad(17.67,26.9,-3.42,2.4,'#aaa79e');
  pad(23.66,26.9,-34.61,-3.42,'#a8a69f');
  pad(31.74,68.6,-4.59,1.05,'#a6a49f');
  pad(31.74,68.6,-47.14,-43.03,'#a6a49f');
  function strip(x,z,w,d,col,kind){
    const pt=(u,v)=>{
      const [X,Z]=xy(x+u*w,z+v*d);
      return [X,g.base+deck-.12,Z];
    };
    g.quad([pt(-.5,-.5),pt(.5,-.5),pt(.5,.5),pt(-.5,.5)],col,kind);
  }
  for(let j=0;j<10;j++){
    const z=-44.87+j*4.4;
    strip(29.33,z,4.66,.18,grey,'steel');
    strip(29.3,z+.2,3.31,.104,lamp,'light');
  }
  for(let j=0;j<7;j++)for(const z of [-45.36,-2.15]){
    strip(34.42+j*4.94,z,2.35,.16,lamp,'light');
  }
}
