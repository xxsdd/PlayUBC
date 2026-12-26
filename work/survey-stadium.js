// Thunderbird Stadium, VBL10214. UBC Athletics' stadium gallery and the
// AFTN ground tour inform the section. The 12 suspension bays follow the
// 2025 Metro Vancouver orthophoto and the two arcs of the campus footprint.
export function stadium(g,b){
  const [x,z]=b[3][0][0], ox=x-101.05, oz=z+94.1;
  const bays=12, angle=t=>(-49.49+42.61*t/bays)*Math.PI/180;
  // The plaza and pitch are at very different grades. Work in metres
  // above the field-side walkway, measuring depth out toward Stadium Rd.
  const base=g.base-7.12;
  function p(t,d,h){
    const a=angle(t),r=103.49+d;
    return [ox+r*Math.cos(a),base+h,oz+r*Math.sin(a)];
  }
  function strip(i,j,d,y,D,Y,col,finish='concrete'){
    g.quad([p(i,d,y),p(j,d,y),p(j,D,Y),p(i,D,Y)],col,finish);
  }
  function side(t,d,y,D,Y,lo,hi,col,finish='concrete'){
    g.quad([p(t,d,y),p(t,D,Y),p(t,D,hi),p(t,d,lo)],col,finish);
  }
  const plate=(i,j,d,y,Y,col,kind)=>strip(i,j,d,y,d,Y,col,kind);
  const yaw=t=>Math.PI/2-angle(t);
  const blue='#15457f',navy='#162f4c',gold='#ecb938',ash='#bcb8ad';
  const dark='#263339',metal='#9faaa9',cream='#ede5cf',rubber='#515353';
  const front=2.25, rows=24, rise=.302, step=.82, deck=3.45;
  const back=front+rows*step,top=deck+rows*rise;
  const crown=14.85;
  function roof(d){return d<=19.5?crown-.055*d:13.7775-.104*(d-19.5)}

  // Blue aluminium bench planks stand clear of the precast steps. Keep
  // each run continuous, with a recessed concrete aisle every two bays.
  for(let i=0;i<bays;i++){
    const j=i+1,mid=i+.5;
    const a=i+(i%2===0?.115:0),c=j-(j%2===0?.115:0);
    for(let k=0;k<rows;k++){
      const d=front+step*k,y=deck+rise*k;
      strip(i,j,d,y,d+step,y,k%3===0?'#989894':'#a3a39c');
      plate(i,j,d+step,y,y+rise,'#737877');
      const seat=k<5?'#3375bc':k<14?'#256bb0':'#2665a3';
      strip(a,c,d+.29,y+.355,d+.68,y+.355,seat,'metal');
      plate(a,c,d+.29,y+.205,y+.355,'#266cb3','matte');
      plate(a,c,d+.54,y,y+.205,'#465973','steel');
    }
    strip(i,j,back,top,23.8,top,ash);
    strip(i,j,.18,deck,front,deck,ash);
    plate(i,j,.18,-1.75,deck-.19,gold,'matte');
    plate(i,j,.16,deck-.19,deck,'#cdd0c8');
    for(let k=1;k<6;k++)plate(i+k/6,i+k/6+.005,.118,-1.6,3.24,'#c69328','matte');
    // Front rail and equipment bays underneath the seating.
    for(const h of [.41,.98])plate(i,j,.22,deck+h,deck+h+.055,metal,'steel');
    for(let u=0;u<4;u++)plate(i+u/4,i+u/4+.01,.22,deck,deck+1.03,dark,'steel');
    if(i===1||i===10||i===5||i===6){
      const w=i===1||i===10?.355:.21;
      plate(mid-w,mid+w,.09,-1.6,2.96,navy,'steel');
      plate(mid-w+.028,mid+w-.028,.07,-1.6,2.78,'#536675','metal');
      for(let h=.27;h<2.76;h+=.31)plate(mid-w+.03,mid+w-.03,.05,h,h+.025,dark,'steel');
    }else{
      plate(mid-.105,mid+.105,.1,-1.4,2.42,navy,'steel');
      plate(mid-.077,mid+.077,.07,1.61,2.29,'#46617a','darkglass');
      plate(mid+.061,mid+.084,.04,.93,1.01,metal,'steel');
    }
    plate(mid-.068,mid+.068,.03,3.01,3.12,cream,'light');

    // Media room and glazed upper concourse.
    plate(i,j,23.8,top,13.62,i>=4&&i<8?blue:'#7d7a70');
    plate(i+.055,j-.055,23.69,11.34,13.05,'#465868','darkglass');
    for(let u=1;u<5;u++)plate(i+u/5-.006,i+u/5+.006,23.65,11.34,13.05,ash,'steel');
    strip(i,j,23.35,11.34,23.8,11.34,ash);
    if(i===5||i===6){
      for(let k=rows-3;k<rows;k++){
        const d=front+step*k,y=deck+rise*k;
        for(let n=0;n<15;n++){
          const t=i+.125+n*.05;
          strip(t,t+.045,d+.67,y+.35,d+.77,y+.8,'#337ec0','matte');
        }
      }
    }
  }
  for(let i=2;i<bays;i+=2){
    for(let k=0;k<rows;k++){
      const d=front+step*k,y=deck+rise*k+.151;
      strip(i-.11,i+.11,d+.41,y,d+step,y,ash);
      plate(i-.11,i+.11,d+.41,y-.151,y,'#878b85');
    }
    for(let k=0;k<rows;k+=6){
      const d=front+step*k,y=deck+rise*k;
      side(i,d,y+.96,d+4.5,y+2.62,y+1.02,y+2.68,metal,'steel');
      strip(i-.006,i+.006,d,y+1.02,d+4.5,y+2.68,ash,'steel');
      side(i,d,y,d+.055,y,y+1,y+1,metal,'steel');
      side(i,d+4.45,y+1.52,d+4.5,y+1.52,y+2.64,y+2.64,metal,'steel');
      plate(i-.006,i+.006,d,y,y+1,metal,'steel');
      plate(i-.006,i+.006,d+4.45,y+1.52,y+2.64,metal,'steel');
      plate(i-.031,i+.031,d-.015,y+.19,y+.245,'#fcebc1','light');
    }
  }
  for(const i of [0,bays]){
    side(i,.18,-1.75,front,-1.75,deck,deck,ash);
    side(i,front,-1.75,back,-1.75,deck,top,ash);
    side(i,back,-1.75,23.8,-1.75,top,top,ash);
    side(i,23.8,-1.75,33.7,-1.75,13.37,12.04,'#a29d90');
    side(i,front,deck,back,top,deck+.38,top+.38,cream);
    side(i,front,deck+.97,back,top+.97,deck+1.04,top+1.04,metal,'steel');
    for(let k=0;k<rows;k+=2){
      const d=front+step*k,y=deck+rise*k;
      side(i,d,y,d+.07,y,y+1.02,y+1.02,metal,'steel');
    }
  }

  // Two thin crossing strips give the cable stays a profile in both the
  // low sideline view and the overhead view without cylinders or alpha.
  function stay(t,u,d){
    const h=23.1,H=roof(d)+.24;
    g.quad([p(t,22.85,h),p(u,d,H),p(u,d,H+.065),p(t,22.85,h+.065)],cream,'steel');
    g.quad([p(t-.004,22.85,h),p(u-.005,d,H),p(u+.005,d,H),p(t+.004,22.85,h)],metal,'steel');
  }
  for(let i=0;i<bays;i++){
    const j=i+1,m=i+.5;
    for(const [d,D] of [[0,19.5],[19.5,34.5]]){
      const y=roof(d),Y=roof(D);
      strip(i,j,d,y,D,Y,rubber,'matte');
      strip(i,j,d,y-.3,D,Y-.3,i%3===1?'#a68c72':'#b0967a','wood');
      for(const t of [i,m]){
        side(t,d,y-.62,D,Y-.62,y-.29,Y-.29,'#828079');
        strip(t,t+.038,d,y-.62,D,Y-.62,'#b8b3a8');
      }
      for(let k=1;k<=4;k++){
        const f=d+(D-d)*k/5,h=roof(f);
        strip(i,j,f,h-.345,f+.12,h-.345,'#70665c','wood');
      }
      for(const t of [0,bays])if(i===t||j===t)
        side(t,d,y-.55,D,Y-.55,y+.09,Y+.09,ash);
    }
    plate(i,j,0,crown-.54,crown+.09,'#c4c0b5','metal');
    plate(i,j,0,crown-.66,crown-.54,navy,'steel');
    plate(i,j,34.5,roof(34.5)-.48,roof(34.5)+.09,ash);
    for(const d of [4.6,14.7,21.7]){
      const h=roof(d)-.37;
      strip(i+.23,i+.39,d,h,d+.23,h,cream,'light');
      strip(i+.61,i+.77,d,h,d+.23,h,cream,'light');
    }
    // Tapered pylon, its small winged silhouette and the paired front
    // and rear stays. The tops are an abstract silhouette only.
    const foot=10.65,head=23.7;
    for(const s of [-1,1]){
      const a=m+s*.082,b=m+s*.035;
      g.quad([p(a,22.3,foot),p(a,23.4,foot),p(b,23.1,head),p(b,22.6,head)],'#938e81');
      const d=22.85+s*.55,D=22.85+s*.25;
      g.quad([p(m-.082,d,foot),p(m+.082,d,foot),p(m+.035,D,head),p(m-.035,D,head)],ash);
      g.quad([p(m,22.72,23.32),p(m+s*.13,22.85,24.07),
        p(m+s*.15,22.9,24.66),p(m,22.72,24.05)],'#697477','metal');
      g.tri([p(m,22.72,24.05),p(m+s*.15,22.9,24.66),p(m,23.12,24.18)],metal,'metal');
      stay(m,m+s*.455,1.24);
      stay(m,m+s*.455,32.4);
    }
    side(m,22.07,23.94,22.9,23.64,24.03,24.53,'#707c7b','metal');
    for(const d of [1.24,32.4]){
      plate(i+.014,i+.077,d,roof(d),roof(d)+.29,metal,'steel');
      plate(j-.077,j-.014,d,roof(d),roof(d)+.29,metal,'steel');
    }
  }
  // Pitch floodlights carried on two frames near the leading edge.
  for(const t of [5,7]){
    for(const a of [t-.26,t+.26]){
      g.beam(p(a,.58,crown-.4),p(a,.58,crown+2.92),.14,.14,dark);
      g.beam(p(a,2.55,crown-.22),p(a,.58,crown+2.6),.09,.09,metal);
    }
    g.box(p(t,.53,crown+2.43),[4.04,.86,.41],dark,'steel',yaw(t));
    for(let n=-2;n<=2;n++){
      const u=t+n*.124;
      strip(u-.049,u+.049,.30,crown+2.15,.1,crown+2.7,'#f9f4df','light');
      strip(u-.049,u+.049,.1,crown+2.7,.50,crown+2.84,metal,'steel');
    }
  }

  // Upper entrance. A recessed bank of gates behind the central canopy,
  // with stone returns and glazed ticket windows facing the parking lot.
  for(let i=0;i<bays;i++){
    const j=i+1,m=i+.5,gate=i>=5&&i<7;
    const [X,,Z]=p(m,33.85,0),sill=g.ground(X,Z)-base+.08;
    const y=gate?6.15:sill;
    if(!gate){
      plate(i,j,33.7,3.6,11.85,i%2===0?'#a19d93':'#999489','stone');
      plate(i,j,33.74,3.5,y+.43,'#736e66','concrete');
      plate(i,j,33.76,10.99,11.74,'#81817b');
      for(let k=0;k<6;k++){
        const a=i+k/6;
        plate(a,a+.008,33.77,y+.45,11,'#777570');
      }
      const ticket=i===4||i===7;
      if(ticket||i%3===0){
        const w=ticket?.31:.15;
        plate(m-w,m+w,33.81,y-.21,10.64,navy,'steel');
        if(ticket){
          for(const k of [-1,1]){
            const u=m+.15*k;
            plate(u-.134,u+.134,33.86,y+1.02,9.89,'#42607a','glass');
          }
          strip(m-w,m+w,33.75,y+1.01,34.35,y+1.01,ash);
          plate(m-w,m+w,34.35,y+.93,y+1.01,'#c2bcae','stone');
          g.sign('TICKETS',p(m,33.96,10.21),3.92,.59,yaw(m));
        }else{
          plate(m-.139,m+.139,33.86,y-.15,y+2.38,'#526273','metal');
          plate(m-.11,m+.11,33.9,y+1.15,y+2.23,'#587181','darkglass');
          plate(m-.007,m+.007,33.93,y-.06,y+2.4,navy,'metal');
        }
      }
    }else{
      plate(i,j,29.83,3.6,11.85,dark);
      strip(i,j,29.83,10.56,34.41,10.56,'#827566','wood');
      strip(i,j,29.83,y,34.22,y,ash);
      plate(i,j,34.22,3.6,y,'#918d84');
      for(let n=0;n<4;n++){
        const a=i+n*.25;
        plate(a+.012,a+.238,30.1,y,10.18,'#46596e','glass');
        plate(a+.012,a+.238,30.15,y,6.74,navy,'steel');
        plate(a+.012,a+.238,30.16,7.29,7.34,metal,'steel');
        plate(a+.012,a+.238,30.16,9.13,9.22,navy,'steel');
        plate(a+.037,a+.047,30.21,6.97,7.66,metal,'steel');
        plate(a,a+.012,30.16,y,10.55,metal,'steel');
        strip(a+.075,a+.175,31.38,10.53,31.68,10.53,cream,'light');
        // Grille uprights, stopping short of the central gap.
        if(n===0||n===3){
          for(let k=0;k<10;k++)plate(a+k*.025,a+k*.025+.005,33.32,y,9.34,'#65778b','steel');
          for(const h of [6.38,9.28])plate(a,a+.25,33.33,h,h+.055,'#798592','steel');
        }
      }
      plate(i,j,33.75,10.56,11.77,navy,'steel');
      plate(i,j,34.38,10.49,10.6,gold,'metal');
      for(const h of [11.06,11.21])plate(m-.41,m+.41,33.84,h,h+.067,cream,'metal');
    }
    g.box(p(i+.025,33.57,8.3),[.37,6.56,.79],ash,'concrete',yaw(i+.025));
    plate(m-.045,m+.045,33.96,11.63,11.79,'#fff2cc','light');
  }
  g.sign('THUNDERBIRDS',p(6,34.02,11.13),8.5,1.16,yaw(6));
  for(const t of [5,7])side(t,29.83,3.6,33.71,3.6,11.81,11.81,ash);
  for(let i=4;i<8;i++){
    const j=i+1;
    plate(i,j,33.4,12.35,12.51,dark,'steel');
    plate(i,j,33.4,13.96,14.02,metal,'steel');
    for(let k=0;k<5;k++){
      const t=i+.1+.2*k;
      g.beam(p(t,33.36,12.2),p(t,33.36,14.11),.075,.075,metal);
    }
    for(let k=0;k<2;k++){
      const t=i+.17+.5*k;
      g.beam(p(t,32.9,12.18),p(t,32.9,18.82),.087,.087,metal);
    }
  }

  // Separate metal letters on open rails preserve the gaps against the
  // sky, including at long distances when sign atlases are streamed out.
  const paths={
    T:['0040','2026'],H:['0006','4046','0343'],U:['000516364540'],
    N:['06004640'],D:['06003041453606'],E:['40000646','0333'],
    R:['06003041423303','2346'],B:['06003041423303','3344453606'],
    I:['2026'],S:['403010010243453606'],A:['062046','1333'],
    M:['0600234046']
  };
  const lettering='THUNDERBIRD STADIUM';
  for(let k=0;k<lettering.length;k++){
    const t=6+(9-k)*.204, a=angle(t), [x,y,z]=p(t,33.51,13.32);
    const pt=(u,v)=>[x+u*Math.sin(a),y+v,z-u*Math.cos(a)];
    for(const path of paths[lettering[k]]||[]){
      const line=path.split('').map(Number);
      for(let j=2;j<line.length;j+=2){
        const u=(line[j-2]-2)*.285,v=(3-line[j-1])*.24;
        const U=(line[j]-2)*.285,V=(3-line[j+1])*.24;
        const r=.112/Math.hypot(U-u,V-v),dx=(U-u)*r,dy=(V-v)*r;
        g.quad([pt(u-dx+dy,v-dy-dx),pt(U+dx+dy,V+dy-dx),
          pt(U+dx-dy,V+dy+dx),pt(u-dx-dy,v-dy+dx)],'#eeece3','metal');
      }
    }
  }
}
