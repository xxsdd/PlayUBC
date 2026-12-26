import {elevation,ribbon,lobbyDoors} from './survey-faces.js';

const ink='#252c34',alum='#bfc5c5',blue='#1160ac',both=[-1,1];

// Stadium Road. The old wood construction profile shows the field doors,
// Athletics' 2024 dedication photo supersedes the original blue sign.
function football(g,r){
  const f=elevation(g,r,0),W=f.L,D=elevation(g,r,1).L;
  for(let j=0;j<4;j++){
    const a=elevation(g,r,j),w=a.L;
    a.panel(0,w,-5.2,-1.36,0,'#96938c','concrete');
    a.panel(0,w,-1.36,2.94,0,'#778189');
    a.box(w/2,-1.34,.019,w,.074,.085,'#434950');
    for(let x=.07;x<w-.03;x+=.124)a.panel(x,x+.024,-1.32,2.93,.014,'#58616b');
    for(let x=.1;x<w;x+=2.28)a.panel(x,x+.022,-4.75,-1.4,.01,'#65635e');
    a.box(.041,-.76,.035,.088,7.63,.092,ink);
    a.box(w/2,2.9,.205,w+.89,.123,.47,'#c29465','wood');
    a.box(w/2,2.93,.45,w+.94,.13,.08,ink);
    const left=j===0?10.2:0,right=j===2?9.65:j===0?w:0;
    if(right){
      a.panel(left,right,-.92,2.89,.044,'#815b3d','wood');
      for(let k=0;k<24;k++)a.panel(left,right,k*.158-.91,k*.158-.763,.057,
        ['#daaa70','#ca8e55','#cb995f','#d29d61','#d2a363'][k%5],'wood');
    }
    if(j===2){
      // Four retractable overhead doors. Step down to meet the sloping bank.
      for(let k=0;k<4;k++){
        const x=.52+k*4.8,y=-2.42;
        a.box(x+2.08,.08,.089,4.29,5.04,.165,ink);
        for(let n=0;n<5;n++)ribbon(a,x,x+4.16,y+.55+n*.885,y+1.43+n*.885,.22,1.05,k+n,ink);
        a.box(x+2.08,y,.22,4.29,.13,.31,'#959894');
        a.box(x+2.08,y-.12,.82,4.8,.16,1.69,'#aaa9a0','concrete');
        a.panel(x-.32,x+4.48,-5,y-.2,1.65,'#888780','concrete');
        for(const u of [x-.32,x+4.48])a.jamb(u,-5,y-.2,0,1.65,'#919088','concrete');
      }
    }
  }
  f.box(W/2,3.1,-D/2,W+.85,.27,D+.85,'#393f45');
  f.box(8,3.58,-3.4,2.86,.76,1.54,'#495061');
  f.box(8,3.99,-3.4,2.92,.087,1.61,'#b1b1ac');
  for(let k=0;k<3;k++){
    f.box(2.1,3.42,-2-k*.7,.22,.48,.22,alum);
    f.box(2.1,3.66,-2-k*.7,.35,.048,.35,ink);
  }
  f.box(3.53,1.78,.24,4.36,5.5,1.35,blue);
  f.box(3.53,4.56,.24,4.49,.105,1.44,'#2778b8');
  for(let h=-.64;h<4.5;h+=.32)f.panel(1.35,5.71,h,h+.014,.923,'#0f4f95');
  for(const [label,h,w,t] of [['FRANK SMITH',3.65,3.3,.48],['UBC FOOTBALL',3.24,2.05,.28],
    ['ACADEMIC CENTRE',2.95,2.48,.29],['UBC',2.27,1.09,.51],['THUNDERBIRDS',1.91,1.17,.18]])
    g.sign(label,f.at(3.53,h,.948),w,t,f.yaw,'#f2f2ed','#104b88');
  g.sign('6298 Stadium Road',f.at(4.87,1.58,.946),1.37,.2,f.yaw,'#e6eadd','#104b88');
  for(let k=0;k<7;k++)f.box(3.78+k*.224,.35,.972,.019,1.31,.019,ink);
  for(let k=0;k<6;k++)f.box(4.45,-.06+.208*k,.976,1.36,.022,.022,ink);
  f.box(3.53,-.57,1.24,4.35,1.01,.61,'#c8c6bc','concrete');
  f.box(3.53,-.06,1.24,4.16,.05,.5,'#524332','matte');
  for(let j=0;j<18;j++){
    const x=1.61+j*.23,h=.18+.05*Math.sin(j*11);
    for(let k=0;k<7;k++){
      const a=k*2.399,jy=h+(j>10?.04*(k%4):0);
      const p=(d,y,s)=>f.at(x+d,y,1.24+s);
      const dx=.17*Math.cos(a),dz=.17*Math.sin(a);
      g.tri([p(-dz*.5,-.04,dx*.5),p(dz*.5,-.04,-dx*.5),p(dx,jy,dz)],['#434f31','#62733d','#354b33'][k%3],'matte');
    }
  }
  for(const x of [13.2,18.45]){
    f.box(x,.82,.082,2.18,1.22,.17,ink);
    ribbon(f,x-1.03,x+1.03,.27,1.37,.215,1,4,ink);
  }
  lobbyDoors(g,f,7.49,-.58,.092,ink);
  f.box(7.49,-.868,.58,2.92,.56,1.24,'#aea9a1','concrete');
  for(const x of [9.18,17.21]){
    f.box(x,1.17,.13,.17,.24,.18,ink);
    f.box(x,1.044,.13,.12,.035,.12,'#ffe4a1','light');
  }
}

// Two long rock beds. Both gable ends remain open to the gravel path.
export function alpineObstacles(b){
  const r=b[3][0],f=elevation({base:0},r,0),m=elevation({base:0},r,1).L/2;
  const pt=(x,z)=>{const [a,,c]=f.at(x,0,z-m);return [a,c]};
  return both.map(s=>[pt(0,m*s),pt(f.L,m*s),pt(f.L,.78*s),pt(0,.78*s)]);
}

function greenhouse(g,r,alpine){
  const f=elevation(g,r,0),L=f.L,d=elevation(g,r,1).L/2;
  // The Farm service room and its glazed growing house share an ID.
  if(L<6){
    f.box(L/2,.87,-d,L,4.1,2*d,'#adaea6','concrete');
    f.box(L/2,2.98,-d,L+.13,.13,2*d+.15,'#63615c');
    for(let j=0;j<4;j++){
      const w=elevation(g,r,j);
      w.box(w.L/2,3.07,0,w.L+.1,.24,.14,alum);
    }
    f.box(.89,3.14,-4,.25,.26,.25,alum);
    return;
  }
  const n=alpine?22:20,H=alpine?2.17:2.34,ridge=alpine?2.94:3.99;
  const grade=(x,z)=>alpine?f.grade(x,z-d)+.08:-.13;
  const point=(x,z,h)=>{
    // Rigid rafters above the changing slope; only the sill follows the soil.
    const y=alpine&&h>=H?-1.13+.066*x:grade(x,z);
    return f.at(x,y+h,z-d);
  };
  const beam=(a,b,w=.049,c=alum)=>g.beam(a,b,w,w,c,'steel');
  const sheet=(a,b,c,e)=>g.quad([a,b,c,e],'#bdced1','skyglass');
  for(let i=0;i<=n;i++){
    const x=L*i/n,q=point,p=(z,h)=>q(x,z,h),j=i%4===0||i===n;
    for(const s of both){
      const z=s*d,x1=(i+1)*L/n;
      beam(p(0,ridge),p(z,H),j?.075:.041);
      beam(p(z,alpine?0:-.023),p(z,H),j?.071:.043);
      if(i===n)continue;
      sheet(p(0,ridge),p(z,H),q(x1,z,H),q(x1,0,ridge));
      const vent=alpine?z+.25*s:z;
      sheet(p(vent,alpine?.73:0),p(z,H),q(x1,z,H),q(x1,vent,alpine?.73:0));
      if(alpine){
        beam(p(vent,.73),p(z,H),.043);
        beam(p(vent,.73),q(x1,vent,.73),.043);
        beam(p(z,1.29),q(x1,z,1.29),.044);
      }
      for(const y of [alpine?.62:.05,H])beam(p(z,y),q(x1,z,y),.083);
      if(!alpine){
        beam(p(z,1.21),q(x1,z,1.21));
        beam(p(z*.5,3.165),q(x1,z*.5,3.165));
      }
    }
    if(i<n)beam(p(0,ridge),q((i+1)*L/n,0,ridge),.097);
    if(j){
      beam(p(-d,H),p(d,H),.077);
      if(!alpine)for(const s of both)beam(p(s*d*.5,H),p(0,ridge));
    }
  }
  if(alpine){
    for(let i=0;i<n;i++){
      const x=i*L/n,X=(i+1)*L/n;
      g.quad([point(x,-.8,0),point(x,.8,0),point(X,.8,0),point(X,-.8,0)],i%2?'#b8aea0':'#c1b7a8','stone');
    }
    for(const x of [0,L])for(const s of both){
      const v=s*.77,z=s*d,top=h=>ridge-(ridge-H)*Math.abs(h/d);
      beam(point(x,v,0),point(x,v,top(v)),.064);
      beam(point(x,z,.7),point(x,v,.7),.064);
      beam(point(x,s*1.11,.7),point(x,s*1.11,top(1.11)),.044);
      sheet(point(x,v,.7),point(x,z,.7),point(x,z,top(z)),point(x,v,top(v)));
    }
  }else{
    f.box(L/2,-.62,-d,L,1,2*d,'#9d9486','concrete');
    const a=elevation(g,r,3),v=a.L/2;
    for(const s of both){
      sheet(point(0,s*d,0),point(0,s*d,H),point(0,s*.55,H),point(0,s*.55,0));
      for(let t=1;t<5;t++){
        const z=t*s*d/5;
        beam(point(0,z,0),point(0,z,ridge-(ridge-H)*t/5),.058);
      }
    }
    g.tri([point(0,-d,H),point(0,d,H),point(0,0,ridge)],'#aec2c4','skyglass');
    a.box(v,1,.02,1.12,2.25,.081,'#7f6e57');
    a.panel(v-.48,v+.48,.49,1.99,.08,'#c8d0c7','warmglass');
    a.box(v,.81,.105,1.06,.12,.08,ink);
    a.box(v,.51,.133,.63,.32,.06,'#b2afa1');
    for(let j=0;j<5;j++)a.panel(v-.29,v+.29,j*.058+.39,j*.058+.42,.19,ink);
    a.box(v,.08,.1,1.04,.26,.042,'#c6beae','warmglass');
    a.box(v,-.244,.21,1.35,.21,.55,'#b0b1a6','concrete');
    a.box(v,-.54,.41,1.45,.47,.84,'#a8a79e','concrete');
    for(const s of both){
      a.box(v+s*1.84,.48,.39,2.27,.08,.71,alum);
      for(const t of both){
        const x=v+s*1.84+t;
        a.box(x,.5*a.grade(x,.66)+.16,.66,.053,.65-a.grade(x,.66),.053,alum);
      }
    }
    for(let i=0;i<3;i++)f.box(2+i*4,2.47,-d,1.11,.072,.18,'#ffe5a1','light');
  }
  for(const s of both)for(let i=0;i<n;i++){
    const x=(i+.5)*L/n,z=s*(alpine?1.115:1.84),y=grade(x,z);
    if(alpine){
      // Faceted, nested stones instead of block planters.
      for(let k=0;k<3;k++){
        const a=x+.113*Math.sin(7*i+11*k),b=z+.23*s*(k-1),c=.42+.18*Math.sin(17*i+k);
        const m=(j,h)=>{
          const u=j*Math.PI/3+i,r=h>0?.27:.38;
          return f.at(a+r*Math.cos(u),y+h-.04+.04*Math.cos(5*u),b-d+r*.81*Math.sin(u));
        };
        const col=['#665149','#9a8672','#8c7464','#635849'][(k+i)%4];
        for(let j=0;j<6;j++){
          g.quad([m(j,-.24),m(j+1,-.24),m(j+1,c),m(j,c)],col,'stone');
          g.tri([m(j,c),m(j+1,c),f.at(a,y+c+.08,b-d)],col,'stone');
        }
      }
    }else f.box(x,y+.2,z-d,L/n-.014,.51,1.83,'#574e3d','wood');
    for(let j=0;j<3;j++){
      const u=x+.17*(j-1),v=z+Math.cos(i*23+j*7)*(alpine?.15:.65);
      const h=.69+.15*(1+Math.sin(i*11+j*13+s)),hue=['#65873e','#40754d','#92a24b','#607750'][(i*3+j+s+1)%4];
      for(let k=0;k<5;k++){
        const a=k*2.4+i*13,p=(dx,dz,dy)=>f.at(u+dx,y+dy,v+dz-d);
        const dx=Math.cos(a),dz=Math.sin(a);
        g.tri([p(-.08*dz,.08*dx,.436),p(.08*dz,-.08*dx,.436),p(.18*dx,.18*dz,h)],hue,'matte');
      }
      if(alpine&&j===1){
        const bud=i%3===0?'#ffc554':i%3===1?'#c95588':'#f2e8b1';
        for(let t=0;t<4;t++){
          const a=t*Math.PI/2,p=(dx,dy,dz)=>f.at(u+dx,y+h+dy,v+dz-d);
          const dx=.06*Math.cos(a),dz=.06*Math.sin(a);
          g.tri([p(0,-.056,0),p(dx+dz,.015,dz-dx),p(dx-dz,.023,dz+dx)],bud,'matte');
        }
      }
    }
  }
}
export function sports(g,b){
  if(b[6]==='VBL10246')football(g,b[3][0]);
  else greenhouse(g,b[3][0],b[6]==='VBL10431');
}
