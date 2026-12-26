// Forest Sciences Centre, 2424 Main Mall, VBL10119. UBC ground survey
// plus the exterior references indexed in commons-study/forest/sources.json.
// In this frame +u follows Agronomy Road inland and +v follows Main Mall
// south. The oblique entrance, the lab bar and CAWP share one footprint.
const yaw=.488867,cos=Math.cos(yaw),sin=Math.sin(yaw);
// OSM way 793325891, centre and orientation of the roof over Sopron Lane.
const gate=[-6.134821,77.047035],gu=.73056979,gv=.68283803;
const piers=[-3.16,-2.03,1.61];
const gateXY=(s,d=0)=>[gate[0]+gu*(s+.775)*1.18-gv*d,gate[1]+gv*(s+.775)*1.18+gu*d];
function site(b){
  const [ox,oz]=b[3][0][21];
  return ([u,v])=>[ox+cos*u+sin*v,oz-sin*u+cos*v];
}
export function forestObstacles(b){
  // The clear span follows the existing diagonal path through the lawn.
  const xy=site(b);
  return piers.map(s=>[[-.219,-.24],[.219,-.24],[.219,.24],[-.219,.24]].map(([u,v])=>xy(gateXY(s+u,v))));
}
export function forest(g,b){
  const xy=site(b),ring=b[3][0],[ox,oz]=ring[21];
  const r=ring.map(([x,z])=>[(x-ox)*cos-(z-oz)*sin,(x-ox)*sin+(z-oz)*cos]);
  const datum=g.ground(ox,oz)+.054;
  const grade=pt=>g.ground(...xy(pt))-datum;
  function P([u,h,v]){
    const [x,z]=xy([u,v]);return [x,datum+h,z];
  }
  const B=(p,d,col,mat='metal',angle=0)=>g.box(P(p),d,col,mat,yaw+angle);
  const Q=(a,b,c,d,col,mat='metal')=>g.quad([a,b,c,d].map(P),col,mat);
  const T=(a,b,c,col,mat='metal')=>g.tri([a,b,c].map(P),col,mat);
  const S=(a,b,w,col,mat='steel',depth=w)=>g.beam(P(a),P(b),w,depth,col,mat);
  const flat=q=>[q[0],q[2]];
  const brick=0xc4b5a0,con=0xb4b0a8,pale=0xdad7ce,dark=0x30353a,stone=0xc8a892;
  const al=0x9da5a5,rim=0xc5cbcb,clad=0x628292,cool=0x8ca6b7,dusk=0x5b8093;
  const wood=0xbe7544,honey=0xd69252,light=0xffe2ac;
  const finish=0x746c66,roof=0x62676a;
  function side(a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx);
    const p=(s,h,d=0)=>[a[0]+(s*dx-d*dz)/L,h,a[1]+(s*dz+d*dx)/L];
    const pt=(s,d=0)=>flat(p(s,0,d));
    const y=(s,d=0)=>grade(pt(s,d));
    const box=(x,h,d,w,H,z,c,m)=>B(p(x,h,d),[w,H,z],c,m,angle);
    const panel=(x,X,h,H,d,c,m)=>Q(p(x,h,d),p(X,h,d),p(X,H,d),p(x,H,d),c,m);
    const soffit=(x,X,h,d,D,c,m)=>Q(p(x,h,d),p(X,h,d),p(X,h,D),p(x,h,D),c,m);
    const label=(str,s,h,d,w,H,fg,bg)=>g.sign(str,P(p(s,h,d)),w,H,yaw+angle,fg,bg);
    return {L,p,pt,y,box,panel,soffit,label};
  }
  // A scan across sorted corners covers all of the re-entrant loading
  // courts without fanning triangles through the two outdoor notches.
  function cap(loop,h,col){
    const xs=Array.from(new Set(loop.map(p=>p[0]))).sort((a,b)=>a-b);
    for(let i=1;i<xs.length;i++){
      const l=xs[i-1],r=xs[i],m=(l+r)/2;
      const edges=[];
      loop.forEach((a,k)=>{
        const b=loop[(k+1)%loop.length];if((a[0]<m)===(b[0]<m))return;
        const z=x=>a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0]);
        edges.push({z,mid:z(m)});
      });
      edges.sort((a,b)=>a.mid-b.mid);
      for(let j=0;j<edges.length;j+=2){
        const a=edges[j].z,b=edges[j+1].z;
        const v=[l,h,a(l)],w=[l,h,b(l)],x=[r,h,b(r)],y=[r,h,a(r)];
        if((b(l)-a(l))*(r-l)>.000003)T(v,w,x,col);
        if((b(r)-a(r))*(r-l)>.000003)T(v,x,y,col);
      }
    }
  }
  function post(edge,x,d,w,h){
    const low=edge.y(x,d)-.29;
    edge.box(x,(low+h)/2,d,w,h-low,w,con,'concrete');
    for(const base of [1.045,3.087]){
      for(let j=0;j<4;j++){
        const col=[0xc9ac96,0xc8ac9a,0xc0a18d,0xc9ac9a][j];
        edge.box(x,base+j*.249+.121,d,w+.016,.242,w+.016,col,'stone');
      }
    }
    for(const hh of [1.02,2.06,3.06,4.10,5.01])edge.box(x,hh,d,w+.024,.021,w+.024,finish,'matte');
  }
  function bay(e,l,r,y,H,d,index,detail=false){
    const width=r-l,k=width>3.3?4:width>1.9?3:2;
    // Recessed aluminium windows, divided transoms and operable vents.
    const a=e.p(l,y,d),b=e.p(r,y,d);
    e.panel(l-.055,r+.055,y-.058,H+.034,d,dark,'matte');
    Q(a,b,e.p(r,y,d+.147),e.p(l,y,d+.147),rim);
    for(const x of [l,r])Q(e.p(x,y,d),e.p(x,y,d+.146),e.p(x,H,d+.146),e.p(x,H,d),finish,'concrete');
    Q(e.p(l,H,d),e.p(l,H,d+.147),e.p(r,H,d+.147),e.p(r,H,d),finish);
    for(let j=0;j<k;j++){
      const u=l+width*j/k,v=u+width/k,night=(index*11+j*7)%13<4;
      e.panel(u+.023,v-.023,y+.034,H-.036,d+.011,night?cool:dusk,night?'warmglass':'glass');
      if(j)e.panel(u-.037,u+.037,y,H,d+.038,al,'metal');
    }
    e.panel(l,r,H-.488,H-.429,d+.04,al,'metal');
    e.box((l+r)/2,y,d+.08,width+.122,.081,.239,rim);
    if(detail){
      for(const x of [l,r])e.box(x,(H+y)/2,d+.048,.083,H-y,.122,al);
      const v=index%2?l+width/k*.5:r-width/k*.5;
      const w=Math.min(.39,width/k*.75);
      for(const x of [v-w*.5,v+w*.5])e.panel(x-.024,x+.024,y+.33,H-.46,d+.051,rim);
      e.panel(v-w*.5,v+w*.5,y+.33,y+.388,d+.051,rim);
      e.panel(l,r,y+.27,y+.32,d+.041,finish);
    }
  }
  function door(e,l,r,h,H,d,count=2){
    e.panel(l,r,h,H,d-1.32,0x7f8b9a,'warmglass');
    e.soffit(l,r,h,d-1.35,d+.1,finish,'stone');
    // Close the sill down to the local grade, including the downhill
    // corner of the inset service doors. No glass extends into this plinth.
    e.panel(l,r,Math.min(e.y(l,d),e.y(r,d))-.115,h,d+.068,con,'concrete');
    e.soffit(l,r,H,d-1.35,d+.12,wood,'wood');
    for(const x of [l,r])Q(e.p(x,h,d),e.p(x,H,d),e.p(x,H,d-1.35),e.p(x,h,d-1.35),wood,'wood');
    const n=count+2,w=(r-l)/n;
    for(let j=0;j<=n;j++){
      const s=l+j*w;
      e.box(s,(H+h)/2,d,.083,H-h,.14,al);
      if(j===n)break;
      e.panel(s+.035,s+w-.035,h+.044,H-.033,d,0x89aabd,'poolglass');
      if(j>0&&j<n-1){
        for(const x of [s+.069,s+w-.069])e.box(x,h+1.10,d+.04,.072,2.20,.088,rim);
        for(const y of [.098,.89,2.128])e.box(s+w*.5,h+y,d+.044,w-.086,y<.2 ? .173 : .085,.11,al);
        const latch=s+(j%2?w-.167:.167);
        e.box(latch,h+1.079,d+.159,.031,.51,.045,dark,'steel');
        for(const y of [.859,1.3])e.box(latch,h+y,d+.109,.027,.03,.122,al);
      }
    }
    for(const y of [h+.044,h+2.24,h+2.76,H-.058])e.box((l+r)/2,y,d,r-l,.086,.131,rim);
    e.box((l+r)/2,H-.081,d-.77,r-l-.42,.047,.142,light,'light');
  }

  // The monumental diagonal porch is open to the two arcade returns.
  // The building line itself is set behind the free-standing concrete frame.
  const front=side(r[21],r[22]),m=front.L/2;
  const arch=9.418,upper=15.71,lab=22.49,shop=11.73;
  const fL=1.515,fR=front.L-fL,back=-3.165;
  const nw=front.pt(fL,back),sw=front.pt(fR,back);
  const north=[r[20][0],nw[1]],west=[sw[0],17.1],w2=[r[22][0],17.1];
  const edge0=side(north,nw),edge1=side(sw,west);
  for(const x of [.52,front.L-.52])post(front,x,-.53,1.015,arch);
  front.box(m,arch-.5,-.495,front.L,1,.99,con,'concrete');
  front.box(m,arch+.037,-.495,front.L+.095,.097,1.11,rim);
  front.label('Forest Sciences Centre',m,arch-.505,.015,6.30,.709,'#49283e','#b4b0a8');
  const returns=[side([4.51,r[21][1]],r[21]),side(r[22],[r[22][0],r[22][1]+4.51])];
  returns.forEach((e,i)=>{
    post(e,i?e.L-.53:.53,-.54,1.013,arch);
    e.box(e.L/2,arch-.50,-.497,e.L,1,.985,con,'concrete');
    e.box(e.L/2,arch+.037,-.497,e.L+.055,.097,1.108,rim);
    e.box(e.L/2,4.2,-1.58,e.L,.51,3.21,con,'concrete');
    e.box(i?e.L-.62:.62,6.47,-1.89,.72,4.11,2.24,brick,'brick');
  });
  // Tubular cross member and eight individually bolted glulam joists.
  const hbar=4.636;
  for(let i=0;i<16;i++){
    const skin=q=>[hbar+.144*Math.cos(q),-.432+.144*Math.sin(q)];
    const a=skin(i*Math.PI/8),b=skin((i+1)*Math.PI/8);
    Q(front.p(.99,...a),front.p(front.L-.99,...a),front.p(front.L-.99,...b),front.p(.99,...b),rim);
  }
  for(let j=0;j<8;j++){
    const s=m+(j-3.5)*.619;
    const joist=(h,d)=>front.p(s,h,d);
    S(joist(4.496,-3.19),joist(5.335,1.935),.136,j%2?wood:honey,'wood',.337);
    S(joist(4.692,-3.19),joist(5.529,1.986),.163,rim,'metal',.039);
    for(const v of [-.60,-.26]){
      front.box(s,4.829,v,.174,.132,.101,finish,'steel');
      front.box(s,4.808,v,.203,.046,.04,rim);
    }
    if(!j)continue;
    Q(joist(4.726,-3.15),front.p(s-.619,4.726,-3.15),
      front.p(s-.619,5.568,2.008),joist(5.568,2.008),0xc2d7d7,'skyglass');
  }
  front.box(m,5.537,1.993,4.612,.065,.083,rim);
  front.box(m,4.293,back+.048,fR-fL,.516,.401,con,'concrete');
  front.label('2424  MAIN  MALL',m,4.275,back+.256,3.05,.395,'#e6e3dd','#928f86');
  for(const x of [fL+.293,fR-.293])post(front,x,back,.576,4.278);
  front.label('2424',fR-.294,1.825,back+.306,.51,.207,'#faf8ea','#2f3130');
  front.label('Main Mall',fR-.294,1.602,back+.306,.51,.155,'#faf8ea','#2f3130');
  door(front,fL+.57,fR-.57,.041,4.041,back-.054,4);
  for(let k=0;k<6;k++){
    const a=fL+k*(fR-fL)/6,c=a+(fR-fL)/6;
    const low=(x,d)=>front.p(x,front.y(x,d)+.043,d);
    Q(low(a,.15),low(c,.15),front.p(c,.042,back),front.p(a,.042,back),0xb7b3a7,'concrete');
  }
  for(const s of [fL,fR]){
    const end=front.y(s,.15);
    Q(front.p(s,end+.043,.15),front.p(s,.042,back),
      front.p(s,front.y(s,back)-.18,back),front.p(s,end-.12,.15),con,'concrete');
  }
  function office(e,n,d=0,from=0,to=e.L){
    const w=(to-from)/n;
    for(let i=0;i<n;i++){
      const x=from+i*w,X=x+w;
      e.panel(x,X,4.099,upper,d-.202,finish,'matte');
      for(let j=0;j<3;j++){
        const h=4.099+j*3.871;
        const l=x+.36,r=X-.36;
        const lo=h+1.037,hi=h+3.334;
        e.panel(x,X,h,lo,d,brick,'brick');
        e.panel(x,X,hi,h+3.871,d,brick,'brick');
        e.panel(x,l,lo,hi,d,brick,'brick');e.panel(r,X,lo,hi,d,brick,'brick');
        bay(e,l,r,lo,hi,d-.142,i+3*j,true);
      }
      e.box((x+X)/2,upper+.036,d-.16,w,.103,.425,rim);
    }
  }
  office(edge0,2);office(front,1,back,fL,fR);office(edge1,2);
  // Frosted glass balcony on the uppermost corner office.
  const A=[[fL,back],[fL+.828,back+1.13],[fR-.828,back+1.13],[fR,back]];
  front.soffit(fL+.03,fR-.03,12.667,back-.08,back+.079,con,'concrete');
  Q(...A.map(([x,d])=>front.p(x,12.56,d)),con,'concrete');
  Q(...A.map(([x,d])=>front.p(x,12.78,d)),con,'concrete');
  A.slice(1).forEach(([x,d],i)=>{
    const [u,v]=A[i],e=side(front.pt(u,v),front.pt(x,d)),n=Math.ceil(e.L/1.67);
    e.panel(0,e.L,12.56,12.78,0,al,'metal');
    for(let j=0;j<n;j++){
      const s=e.L*j/n;
      e.panel(s+.05,s+e.L/n-.05,12.865,13.486,0,0xb1c9d0,'metal');
      e.box(s,13.28,0,.058,1.144,.064,dark);
    }
    for(const h of [12.82,13.52,13.645,13.775,13.896])e.box(e.L/2,h,0,e.L,.046,.044,dark);
  });
  // Open arcade returns. The first floor of the office block travels
  // downhill along Main Mall, keeping the window sills above local grade.
  function arcade(e,n){
    const w=e.L/n;
    e.soffit(0,e.L,4.092,-.2,3.268,0x978270,'wood');
    for(let i=0;i<n;i++){
      const x=i*w,X=x+w,H=Math.max(e.y(x),e.y(X))+.178;
      e.panel(x,X,-3.2,4.108,-.159,con,'concrete');
      if(i===n-1&&e===edge1)door(e,x+.43,X-.43,H,3.917,0);
      else{
        e.panel(x,X,-3.11,H+.69,.002,con,'concrete');
        bay(e,x+.265,X-.265,H+.699,3.866,.024,i,true);
      }
      e.box(x+w*.5,4.08,1.25,1.72,.051,.112,light,'light');
      for(const d of [.68,2.17])e.box(x+.172,4.023,d,.24,.12,1.592,con,'concrete');
      e.box(x+.038,2.66,.168,.244,.313,.21,dark);
      e.box(x+.038,2.676,.285,.205,.22,.062,light,'light');
    }
  }
  arcade(edge0,3);arcade(edge1,3);
  for(const [x,z] of [[9.64,.64],[-5.72,15.99]])post(side([x,z],[x+1,z]),0,0,.87,4.20);
  // Bicycle racks in the sheltered north colonnade.
  for(let i=0;i<5;i++){
    const s=1.38+i*.74,h=edge0.y(s,1.06)+.024;
    for(const d of [.658,1.354])edge0.box(s,h+.374,d,.054,.83,.054,al);
    edge0.box(s,h+.798,1.006,.056,.053,.729,al);
  }
  // The four-storey pale-brick office mass behind the porch.
  const join=[r[27][0],36.036],corner=[r[32][0],36.036];
  const offices=[north,nw,sw,west,w2,...r.slice(23,28),join,corner,...r.slice(7,20)];
  cap(offices,upper,roof);
  const main=side(w2,r[23]);
  office(main,7);
  const along=side(r[19],north);
  function wall(e,high,levels,n,detailed=false){
    const w=e.L/n;
    e.panel(0,e.L,-3.24,high,-.152,con,'concrete');
    for(let j=0;j<n;j++){
      const x=j*w,X=x+w,s=(x+X)/2;
      const low=Math.max(e.y(x),e.y(s),e.y(X))+.101;
      const Y=Math.max(.76,low+.57);
      if(e===main&&low<-1.22){
        // A lower walk-out course under the office ribbons.
        e.panel(x,X,-3.23,low+.24,0,con,'concrete');
        e.panel(x,x+.51,low+.24,1.86,0,stone,'stone');
        e.panel(X-.51,X,low+.24,1.86,0,stone,'stone');
        if(j===5)door(e,x+.512,X-.512,low,2.84,.02);
        else bay(e,x+.51,X-.51,low+.247,1.84,-.14,j,true);
        const y=j===5?2.84:1.84;
        e.panel(x,X,y,high,0,con,'concrete');
        e.box(s,y+.071,.084,w,.112,.29,rim);
      }else{
        const walkIn=e===main&&j===1;
        e.panel(x,X,-3.24,walkIn?low:Y,0,con,'concrete');
        for(let i=0;i<levels;i++){
          const yy=i===0?(walkIn?low:Y):4.97+(i-1)*4.03;
          const HH=i===0?3.52:yy+2.49;
          const h=i===levels-1?high:4.97+i*4.03;
          const border=.365;
          e.panel(x,x+border,yy,HH,0,brick,'brick');
          e.panel(X-border,X,yy,HH,0,brick,'brick');
          e.panel(x,X,HH,h,0,i||levels>1?brick:con,i||levels>1?'brick':'concrete');
          if(walkIn&&i===0)door(e,x+border,X-border,low,HH,.051);
          else bay(e,x+border,X-border,yy,HH,-.134,i*5+j,detailed);
        }
      }
      e.box(s,high-.062,-.054,w,.173,.357,con,'concrete');
    }
  }
  wall(main,4.104,1,7,true);
  // Recessed brick reveals on Agronomy Road, with vertical strips at the
  // uneven service bays. Solid pieces return onto the campus survey line.
  function solid(e,h,c=brick,start=-3.235){
    e.panel(0,e.L,start,h,0,c,c===brick?'brick':'concrete');
    e.box(e.L/2,h+.047,-.09,e.L,.094,.23,al);
  }
  solid(side(west,w2),upper);
  solid(along,upper);
  // Include the full east return along the service lane from Agronomy.
  for(let i=7;i<=18;i++){
    const e=side(r[i],r[i+1]);
    if(e.L<3.4)solid(e,upper);
    else wall(e,upper,4,Math.max(1,Math.round(e.L/5.38)),true);
  }
  for(const i of [23,24,26])solid(side(r[i],r[i+1]),upper);
  // A second, narrower diagonal entrance faces the Székely Gate, down
  // the hill from Agronomy. Set it independently on this lower terrace.
  const south=side(r[25],r[26]),mid=south.L*.5;
  const base=Math.max(south.y(0),south.y(south.L),south.y(.8,-2.88),south.y(south.L-.8,-2.88))+.083;
  const lintel=base+8.966;
  for(const x of [.411,south.L-.411]){
    south.box(x,base+4.221,-.39,.818,9.473,.812,con,'concrete');
    for(const h of [1.18,3.04])south.box(x,base+h,-.39,.832,.903,.832,stone,'stone');
  }
  south.box(mid,lintel,-.39,south.L,.886,.798,con,'concrete');
  south.box(mid,lintel+.46,-.39,south.L+.064,.066,.896,rim);
  south.label('Forest Sciences Centre',mid,lintel,.03,4.623,.596,'#57303e','#b4b0a8');
  door(south,.80,south.L-.80,base,base+4.06,-1.56,2);
  south.box(mid,base+4.213,-1.44,south.L,.46,.436,con,'concrete');
  south.label('2424  MAIN  MALL',mid,base+4.226,-1.208,2.82,.38,'#e6e3dd','#928f86');
  const eave=base+4.616;
  south.box(mid,eave,-.235,south.L-.92,.246,.247,rim);
  for(const x of [.782,south.L-.782]){
    Q(south.p(x,base,0),south.p(x,base,-1.64),south.p(x,upper,-1.64),south.p(x,upper,0),brick,'brick');
  }
  for(let j=0;j<8;j++){
    const x=mid+(j-3.5)*.534;
    S(south.p(x,eave-.132,-1.656),south.p(x,eave+.678,1.797),.132,wood,'wood',.225);
    S(south.p(x,eave+.017,-1.656),south.p(x,eave+.827,1.797),.142,rim,'metal',.047);
    if(j===0)continue;
    Q(south.p(x,eave+.052,-1.656),south.p(x-.534,eave+.052,-1.656),
      south.p(x-.534,eave+.862,1.797),south.p(x,eave+.862,1.797),cool,'skyglass');
  }
  south.panel(0,south.L,base+4.135,upper,-1.644,brick,'brick');
  for(const h of [base+5.03,base+9.54,base+13.15]){
    bay(south,.612,south.L-.612,h,h+2.139,-1.615,5,true);
  }
  for(const x of [0,south.L]){
    Q(south.p(x,base,0),south.p(x,upper,0),south.p(x,upper,-1.64),south.p(x,base,-1.64),brick,'brick');
  }
  south.box(mid,upper-.083,-.812,south.L,.167,1.773,con,'concrete');
  // Southern laboratory wing: five floors, recessed spandrel windows,
  // high parapets and rooftop mechanical rooms within the surveyed envelope.
  const labs=[join,...r.slice(27,33),corner];
  cap(labs,lab,roof);
  solid(side(join,r[27]),lab,brick,upper-.03);
  for(let i=27;i<32;i++){
    const e=side(r[i],r[i+1]);
    if(e.L<4.5)solid(e,lab);
    else wall(e,lab,5,Math.max(1,Math.round(e.L/5.45)));
  }
  solid(side(r[32],corner),lab,con,shop-.02);
  solid(side(corner,join),lab,brick,upper-.01);
  solid(side(corner,r[7]),upper,con,shop-.06);
  for(let j=0;j<3;j++){
    const x=15+17.1*j;
    B([x,lab+.586,47.04],[13.31,1.168,6.388],0x899293);
    B([x,lab+1.195,47.04],[13.575,.119,6.672],rim);
    for(const z of [43.823,50.249]){
      for(let k=0;k<6;k++)B([x,lab+.209+.153*k,z],[12.04,.056,.085],finish);
    }
    for(const dx of [2.31,3.79]){
      B([x+dx,lab+1.892,47.8],[.807,1.489,.807],al);
      B([x+dx,lab+2.611,47.8],[.938,.12,.938],rim);
    }
  }
  // Exposed timber trusses support a roof light above the block junction.
  // The glass runs continuously over the ridge, with a visible clerestory.
  for(const end of [10.3,65.6]){
    T([end,upper+.11,12.1],[end,upper+3.79,20],[end,upper+.11,27.9],dusk,'glass');
  }
  for(let i=0;i<=14;i++){
    const x=10.30+3.95*i;
    for(const z of [12.1,27.9]){
      S([x,upper+.018,z],[x,upper+3.73,20],.197,honey,'wood',.302);
      if(i===14)continue;
      Q([x,upper+.193,z],[x+3.95,upper+.193,z],[x+3.95,upper+3.90,20],[x,upper+3.90,20],0x7499a9,'skyglass');
      S([x,upper+.207,z],[x,upper+3.91,20],.077,rim,'metal');
    }
    S([x,upper+.14,12.1],[x,upper+.14,27.9],.18,honey,'wood');
  }
  B([37.95,upper+3.94,20],[55.56,.118,.225],al);

  // Centre for Advanced Wood Processing. Silver curved stair drum,
  // blue high bays, exposed angled struts and clerestory windows.
  const shopLoop=[r[7],corner,...r.slice(32),...r.slice(0,7)];
  cap(shopLoop,shop,roof);
  function shed(e,loading=false){
    const n=Math.max(1,Math.round(e.L/5.625)),w=e.L/n;
    e.panel(0,e.L,-2.9,5.096,0,con,'concrete');
    e.panel(0,e.L,5.096,shop,0,clad,'metal');
    e.box(e.L*.5,shop+.078,.389,e.L,.193,1.133,honey,'wood');
    e.box(e.L*.5,shop+.085,.992,e.L,.244,.093,rim);
    for(let j=0;j<n;j++){
      const s=(j+.5)*w,lo=Math.max(e.y(j*w),e.y(s),e.y((j+1)*w))+.116;
      if(loading&&j%3===0){
        const h=4.916-lo;
        e.box(s,lo+h*.5,.043,w-.732,h,.109,0x5b686d);
        for(let i=1;i<11;i++)e.panel(s-w*.5+.39,s+w*.5-.39,lo+h*i/11,lo+h*i/11+.025,.118,al);
        e.box(s,5.029,.12,1.04,.103,.24,light,'light');
      }else bay(e,s-w*.322,s+w*.322,lo+.76,4.553,.015,j);
      bay(e,s-.81,s+.81,7.376,8.715,.018,j+1);
      for(const q of [-.25,.25]){
        const x=s+q*w;
        e.box(x,shop-.918,.063,.227,.354,.115,dark);
        S(e.p(x,shop-.984,.116),e.p(x,shop-.015,.926),.121,wood,'wood',.156);
      }
    }
    const k=Math.ceil(e.L/.609);
    for(let i=0;i<k;i++)e.panel(i*e.L/k,i*e.L/k+.027,5.21,shop-.012,.024,0x8faab5);
    Q(e.p(0,5.269,.001),e.p(e.L,5.269,.001),e.p(e.L,4.886,.823),e.p(0,4.886,.823),rim);
  }
  const drum=[...r.slice(33,42),[84.41,45.12],[72.27,45.12]];
  cap(drum,14.88,al);
  for(let i=0;i<drum.length;i++){
    const e=side(drum[i],drum[(i+1)%drum.length]);
    const base=i<8?-1:shop-.125;
    e.panel(0,e.L,base,14.88,0,0xa8b1b6);
    if(i>=8)continue;
    const n=Math.ceil(e.L/1.24);
    for(let j=0;j<n;j++)e.panel(j*e.L/n,j*e.L/n+.043,base,14.86,.016,0x737f86);
    if(i===6||i===7){
      e.panel(0,e.L,4.175,9.179,.038,dusk,'glass');
      for(let j=0;j<=n;j++)e.box(j*e.L/n,6.687,.098,.076,5.006,.158,rim);
      for(let j=0;j<4;j++)e.box(e.L*.5,4.17+j*1.671,.079,e.L,.087,.144,rim);
      if(i===7){
        door(e,.861,e.L-.861,.56,3.808,.148);
        e.box(e.L*.5,3.87,.882,e.L,.098,1.765,0x9cbbc7,'skyglass');
        for(let j=0;j<4;j++)e.box(e.L*j/3,3.795,.883,.057,.079,1.738,rim);
      }
    }
  }
  solid(side(r[32],r[33]),shop,con);
  for(let i=41;i<69;i++){
    const a=i%62,c=(i+1)%62,e=side(r[a],r[c]);
    if(i===44){
      solid(e,shop,con);
      e.panel(.533,e.L-.533,.693,11.144,.033,dusk,'warmglass');
      for(let j=0;j<9;j++)e.box(e.L*.5,.65+j*1.311,.049,e.L-1,.054,.122,rim);
      for(const x of [.499,e.L*.5,e.L-.499])e.box(x,5.965,.046,.081,10.617,.137,rim);
    }else if(i===43||i===45||e.L<4.916)solid(e,shop,con);
    else shed(e,[49,52,57,63,68].includes(i));
  }
  // Sopron / Székely Gate. The axis crosses the diagonal pavement
  // between UBC planting beds 1347 and 1350. Ornament is an original
  // geometric interpretation, with arched openings on the pedestrian line.
  const gateAxis=side(gateXY(0),gateXY(1)),gh=grade(gate)+.028;
  const ghY=h=>gh+(h-gh)*1.135;
  const gateFace={
    box:(s,h,d,w,H,z,c,k)=>gateAxis.box(s*1.18,ghY(h),d*1.135,w*1.18,H*1.135,z*1.135,c,k),
    panel:(s,t,h,H,d,c,k)=>gateAxis.panel(s*1.18,t*1.18,ghY(h),ghY(H),d*1.135,c,k),
    label:(str,s,h,d,w,H,c,k)=>gateAxis.label(str,s*1.18,ghY(h),d*1.135,w*1.18,H*1.135,c,k),
  };
  const gp=(s,h,d)=>gateAxis.p(s*1.18,gh+h*1.135,d*1.135);
  const chestnut=0x77422c,carving=0xd4bd8b,tile=[0x766556,0x8e7862,0x807060,0x655a4d];
  for(const x of piers){
    const h=grade(gateXY(x))-.126;
    gateFace.box(x,(h+gh+.222)/2,0,.437,gh+.222-h,.421,0x878971,'stone');
    gateFace.box(x,gh+.299,0,.367,.159,.339,0x70715d);
    gateFace.box(x,gh+1.711,0,.344,2.735,.284,carving,'wood');
    for(const face of [-1,1]){
      const panel=(s,h)=>gp(s,h,face*.161);
      gateFace.panel(x-.145,x+.145,gh+.435,gh+2.94,face*.154,chestnut,'wood');
      for(let k=0;k<12;k++){
        const a=.65+Math.PI*k/6,b=a+.256;
        T(panel(x,.664),panel(x+.121*Math.cos(a),.664+.121*Math.sin(a)),
          panel(x+.121*Math.cos(b),.664+.121*Math.sin(b)),carving,'wood');
      }
      for(let j=0;j<15;j++){
        const h=.812+.13*j,sgn=j%2?1:-1;
        Q(panel(x-.016*sgn,h),panel(x+.053*sgn,h+.046),
          panel(x+.133*sgn,h+.228),panel(x-.008*sgn,h+.117),carving,'wood');
      }
      gateFace.panel(x-.011,x+.011,gh+.795,gh+2.80,face*.164,carving,'wood');
    }
  }
  for(const [left,right,h,rise] of [[piers[0]+.17,piers[1]-.17,2.308,.333],
                                     [piers[1]+.17,piers[2]-.17,2.966,.863]]){
    const s=(left+right)*.5,R=(right-left)*.5;
    const curve=a=>[s-R*Math.cos(a),h-.029-rise*(1-Math.sin(a))];
    for(let i=0;i<14;i++){
      const a=curve(i*Math.PI/14),b=curve((i+1)*Math.PI/14);
      for(const d of [-.135,.135]){
        Q(gp(...a,d),gp(...b,d),gp(b[0],h,d),gp(a[0],h,d),chestnut,'wood');
        S(gp(...a,d),gp(...b,d),.041,carving,'wood');
      }
      Q(gp(...a,-.135),gp(...a,.135),gp(...b,.135),gp(...b,-.135),honey,'wood');
    }
  }
  gateFace.box(-2.595,gh+2.64,0,.80,.679,.205,honey,'wood');
  for(let j=0;j<7;j++)gateFace.panel(-2.922,-2.256-j*.032,gh+2.88-j*.069,gh+2.892-j*.069,.116,chestnut,'wood');
  gateFace.box(-.775,gh+3.123,0,5.315,.322,.364,carving,'wood');
  gateFace.box(-.775,gh+3.366,0,5.503,.172,.389,wood,'wood');
  gateFace.label('OUR FUTURE IS ROOTED IN OUR TRADITIONS',-.775,gh+3.12,.188,4.217,.224,'#5d3927','#cfb687');
  for(let i=0;i<16;i++)gateFace.box(-3.272+i*.333,gh+3.376,0,.056,.061,.412,chestnut,'wood');
  for(const f of [-1,1]){
    const tilePoint=(u,t,offset=0)=>gp(u,3.944-.518*t,.485*f*t+offset*f);
    Q(tilePoint(-3.485,0),tilePoint(1.94,0),tilePoint(1.94,1),tilePoint(-3.485,1),finish,'wood');
    for(let row=0;row<4;row++){
      for(let j=0;j<36;j++){
        const u=-3.45+.148*j-.066*(row%2),h=row*.25,H=h+.259;
        Q(tilePoint(u,h,.019),tilePoint(u+.143,h,.019),tilePoint(u+.14,H,.024),tilePoint(u+.003,H,.024),tile[(j*11+row)%4],'wood');
      }
    }
  }
}
