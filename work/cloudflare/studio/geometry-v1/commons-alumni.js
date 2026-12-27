// Robert H. Lee Alumni Centre · VBL10256. KPMB Architects and hcma.
// Exterior massing from UBC's surveyed ring. Recesses, entrance bays and
// the timber stair are fitted to the architects' plans and photo elevations.
// Reference index and camera estimates: commons-study/alumni/sources.json.
// The overhang and steps are all within the existing building polygon.
export function alumniObstacles(b){return [];}

export function alumni(g,b){
  // Survey vertices follow the outer lip of the celebration-floor slab.
  // The first and third levels pull back, especially along the west edge.
  const ring=b[3][0],[ox,oz]=ring[5];
  const yaw=Math.atan2(ring[2][1]-ring[1][1],ring[1][0]-ring[2][0]);
  const co=Math.cos(yaw),si=Math.sin(yaw);
  const xy=(x,z)=>[ox+co*x+si*z,oz-si*x+co*z];
  const ground=(x,z)=>g.ground(...xy(x,z));
  const deck=Math.max(...ring.map(([x,z])=>g.ground(x,z)))+.164;
  const P=([x,h,z])=>{const [u,v]=xy(x,z);return [u,deck+h,v];};
  const B=(p,d,c,k='metal',r=0)=>g.box(P(p),d,c,k,yaw+r);
  const S=(a,b,w,c,k='steel',h=w)=>g.beam(P(a),P(b),w,h,c,k);
  const Q=(a,b,c,d,col,k='metal')=>g.quad([a,b,c,d].map(P),col,k);
  const elev=([x,z],h)=>[x,h,z];
  const asphalt='#394851',ink='#212e35',dark='#31404a',slate='#56707c';
  const metal='#abbac0',edge='#d2dada',white='#f0ede3',silver='#c4d0d2';
  const walnut='#9c5937',oak='#c58c58',honey='#dba665',maple='#c98e58';
  const lit='#fff3cf',glow='#ffdfa6',glass='#71a8c2',cool='#7b9da9';
  const soffit=3.50, floor2=4.84, floor3=10.68,roof=16.30,shoulder=11.66;
  const local=ring.map(([x,z])=>[(x-ox)*co-(z-oz)*si,(x-ox)*si+(z-oz)*co]);
  const [E,NE,notch,N,NW,SW,bend,SE,corner]=local;
  // Edge coordinate system. The front is positive d. When viewed from
  // outside the building, left-to-right is always positive s.
  function side(a,b){
    const [x,z]=a,dx=b[0]-x,dz=b[1]-z,L=Math.hypot(dx,dz),r=-Math.atan2(dz,dx);
    const p=(s,h,d=0)=>[x+(s*dx-d*dz)/L,h,z+(s*dz+d*dx)/L];
    const box=(s,h,d,w,t,f,c,k)=>B(p(s,h,d),[w,t,f],c,k,r);
    const panel=(s,t,h,H,d,col,k)=>Q(p(s,h,d),p(t,h,d),p(t,H,d),p(s,H,d),col,k);
    const trim=(s,t,h,d,w,f,col,k)=>box((s+t)/2,h,d,t-s,w,f,col,k);
    return {L,r,p,box,panel,trim};
  }
  const along=(x,a=bend,c=SE)=>a[1]+(x-a[0])*(c[1]-a[1])/(c[0]-a[0]);
  function plate(a,b,c,d,y,colour,mat){
    Q(...[a,b,c,d].map(pt=>elev(pt,y)),colour,mat);
  }
  // Split the concave plan into convex pieces at both facade steps.
  function slab(y,color,kind){
    const split=[bend[0],NW[1]];
    plate(SW,bend,split,NW,y,color,kind);
    // A slot through the upper lobby opens onto the double-height stair.
    const x1=28.25,x2=44.90,p=[x1,along(x1)],q=[x2,along(x2)];
    plate(bend,p,[x1,notch[1]],[bend[0],notch[1]],y,color,kind);
    plate(q,SE,[SE[0],notch[1]],[x2,notch[1]],y,color,kind);
    plate(p,q,[x2,q[1]-3.16],[x1,p[1]-3.16],y,color,kind);
    plate([x1,p[1]-6.59],[x2,q[1]-6.59],[x2,notch[1]],[x1,notch[1]],y,color,kind);
    plate([bend[0],notch[1]],notch,N,split,y,color,kind);
    plate(corner,E,NE,[SE[0],notch[1]],y,color,kind);
  }
  function terrace(y,col,mat){
    plate(SW,bend,[bend[0],-19.38],[3.68,-19.38],y,col,mat);
    plate(bend,SE,[SE[0],-19.38],[bend[0],-19.38],y,col,mat);
    plate(corner,E,NE,[SE[0],-19.38],y,col,mat);
  }
  // Recessed ground floor, warm soffit and dark band directly above.
  const sw=[3.72,-1.77],elbow=[15.82,-1.77],se=[46.97,6.75],nw=[3.72,-18.92];
  const northEntry=[27.56,-18.92],backDoor=[27.56,-19.28];
  const eastFoot=[51.73,-3.47],ic=[46.97,-3.47],ne=[51.73,-19.28];
  slab(soffit,'#b07b4e','wood');
  slab(floor2,'#bdbbb1','stone');
  plate(NW,SW,[3.68,-19.38],[3.68,-20.94],shoulder,'#89989c','metal');
  plate([3.68,-19.38],[28.86,-19.38],N,[3.68,-20.94],shoulder,'#89989c','metal');
  terrace(roof,'#a9b1b0','metal');
  terrace(13.49,'#9d704b','wood');
  // Glass vestibules and the two public doors share a low illuminated
  // header. Door leaves are recessed behind bronze jambs, not painted on.
  function entrance(w,s,sign,width=3.88){
    const {box,panel,trim,r,p}=w,l=s-width/2,t=s+width/2;
    const n=width<3?2:4,head=2.49;
    for(let k=0;k<=n;k++){
      const a=l+width*k/n;
      box(a,1.28,.06,.052,2.55,.117,metal,'steel');
      if(k===n)continue;
      const b=a+width/n;
      panel(a,b,.06,head,.01,'#709daa','skyglass');
      trim(a,b,.115,.055,.13,.102,'#819297','steel');
      box((k%2? a+.14:b-.14),1.11,.148,.032,.66,.031,white,'steel');
      for(const h of [.85,1.38])box((k%2? a+.14:b-.14),h,.117,.032,.035,.09,metal);
    }
    trim(l-.055,t+.055,head,.04,.126,.23,metal);
    panel(l,t,head,soffit,-.015,'#50869a','skyglass');
    box(s,2.60,-.09,width,.066,.098,lit,'light');
    for(const x of [l,t]){
      box(x,1.76,-1.06,.081,3.5,2.13,ink);
      box(x,1.48,-1.85,.065,2.96,.057,metal);
    }
    box(s,1.41,-2.03,width,2.82,.064,'#548394','poolglass');
    for(const x of [l,s,t])box(x,1.4,-2,.083,2.8,.11,ink);
    if(sign){
      trim(s-3.87,s+3.87,3.194,.36,.484,.15,'#22333b');
      g.sign('ROBERT H. LEE ALUMNI CENTRE',P(p(s,3.19,.442)),7.62,.421,yaw+r,'#f9f6ec','#22333b');
    }
  }
  function wall(a,b,door=null,width=3.88,label=true){
    const w=side(a,b),{box,L,panel,p,trim}=w;
    const sill=[0,.25,.5,.75,1].reduce((h,t)=>{
      const [x,,z]=p(t*L,0);return Math.max(h,ground(x,z)-deck+.226);
    },.046);
    panel(0,L,-1.28,sill,-.022,'#a6aaa4','concrete');
    trim(0,L,sill,.006,.086,.133,'#6a736e','steel');
    const bays=(l,r)=>{
      const n=Math.max(1,Math.round((r-l)/1.57));
      for(let j=0;j<n;j++){
        const s=l+(r-l)*j/n,t=l+(r-l)*(j+1)/n;
        panel(s,t,sill,soffit,0,j%4===0?'#7498a1':cool,'poolglass');
        box(s,(soffit+sill)/2,0,.048,soffit-sill,.121,ink,'steel');
      }
      box(r,(soffit+sill)/2,0,.06,soffit-sill,.125,ink,'steel');
    };
    if(door===null)bays(0,L);
    else{
      bays(0,door-width/2);bays(door+width/2,L);
      entrance(w,door,label,width);
    }
    trim(0,L,3.429,0,.123,.188,dark);
    // Recessed lights under the shelter and two thin wood fascia lines.
    if(L>7){
      for(let i=1;i<L-1;i+=3.14)box(i,3.481,.70,.134,.066,.141,lit,'light');
      for(const d of [.41,.93])trim(.08,L-.08,3.483,d,.026,.022,'#845a39','wood');
    }
    return w;
  }
  const front=wall(elbow,se,7.58);
  wall(sw,elbow);
  wall(nw,sw,14.35,2.08,false);
  wall(northEntry,nw,2.79,3.68);
  wall(backDoor,northEntry);
  wall(se,ic);
  // Raised court thresholds, entirely under the cantilever. The upper
  // glazing sits at a single datum while the skirt follows the DEM.
  plate(sw,elbow,[elbow[0],nw[1]],nw,.018,'#d0c6b6','stone');
  plate(elbow,se,[se[0],nw[1]],[elbow[0],nw[1]],.018,'#d0c6b6','stone');
  function steps(w,a,b,depth,n){
    const {p,box}=w;
    for(let k=0;k<n;k++){
      const d=depth/n*(k+.5);
      const h=-.147*k;
      const [x,,z]=p((a+b)/2,0,d);
      const foot=ground(x,z)-deck-.23;
      if(foot>=h)continue;
      box((a+b)/2,(foot+h)/2,d,b-a,h-foot,depth/n,'#b9bab0','concrete');
      box((a+b)/2,h+.008,d+depth/(2*n)-.046,b-a,.021,.088,'#e1e2d6','stone');
    }
  }
  steps(front,3.12,12.28,1.73,4);
  steps(side(nw,sw),11.04,17.03,3.23,4);
  steps(side(northEntry,nw),.60,7,1.93,5);

  // Silk-screened vertical stripes on the upper glass. Solid bands at the
  // spandrels and parapet are continuous behind them. The stair stays open
  // from floor 2 to the clerestory. West and north have a lower shoulder.
  function screen(a,b,{bottom=soffit,top=roof,atrium=false,glassType='skyglass',pitch=.208}={}){
    const {L,panel,box,trim}=side(a,b);
    const levels=[bottom,4.88,7.75,9.19,10.66,11.64,13.49,roof]
      .filter((h,j)=>j===0||(h>bottom+.04&&h<top-.04&&(h!==11.64||bottom===shoulder)));
    levels.push(top);
    const n=Math.max(1,Math.round(L/1.565));
    for(let j=1;j<levels.length;j++){
      const lo=levels[j-1],hi=levels[j];
      const shadow=hi<=4.88||(!atrium&&lo===9.19&&hi<=10.67)||lo>=13.48;
      if(shadow)panel(0,L,lo,hi,-.087,lo<11?'#293f53':'#445e72','metal');
      if(hi===shoulder&&lo>10)panel(0,L,lo,hi,-.087,'#78888e','metal');
      for(let i=0;i<n;i++){
        const u=L*i/n,v=L*(i+1)/n;
        panel(u,v,lo,hi,0,(i+j)%5===2?'#789db4':glass,glassType);
      }
      trim(0,L,lo,-.03,.038,.096,slate);
    }
    for(let j=0;j<=n;j++)box(j*L/n,(bottom+top)/2,-.051,.043,top-bottom,.107,dark,'steel');
    trim(0,L,top,-.04,.092,.154,edge);
    trim(0,L,bottom+.055,-.036,.101,.157,silver);
    // Subdivide the frit independently of the structural window modules.
    // Flat strips (2 triangles each) keep the mesh lean at riding distance.
    const strips=Math.round(L/pitch);
    for(let i=0;i<strips;i++){
      const s=L*(i+.5)/strips,w=atrium?.034:.046;
      panel(s-w/2,s+w/2,bottom+.095,top-.047,.026,i%6===3?'#e9edeb':'#cfdbdf','matte');
    }
  }
  const stairPoint=[27.85,along(27.85)];
  screen(SW,bend);screen(bend,stairPoint);screen(stairPoint,SE,{atrium:true});
  screen(SE,corner,{atrium:true});screen(corner,E);
  screen(NW,SW,{top:shoulder});screen(N,NW,{top:shoulder});
  screen([3.68,-19.38],SW,{bottom:shoulder});
  screen([28.86,-19.38],[3.68,-19.38],{bottom:shoulder});
  // North lobby facing the Nest. The west corner reads as a double-height
  // room, so keep an actual timber ceiling visible through these panes.
  for(const z of [-5.24,-10.42,-15.60]){
    for(let i=0;i<4;i++){
      const h=8.99;
      const u=3.19+6.09*i;
      B([u,h,z],[4.84,.08,.092],lit,'light');
    }
  }
  // Off-white service volume at the back and on the short east leg.
  // Recessed meeting-room ribbon, service grilles and loading doors.
  function services(a,b,door){
    const w=side(a,b),{L,trim,box,panel}=w;
    panel(0,L,-1.38,roof-.024,-.05,'#aaa99f','stone');
    trim(0,L,roof-.014,-.04,.104,.173,metal);
    const cycles=Math.max(2,Math.round(L/1.14));
    for(let j=0;j<cycles;j++)box(L*j/cycles,8.32,-.012,.018,15.80,.085,'#979c96');
    for(let k=0;k<12;k++)trim(0,L,1.17+k*1.319,.015,.017,.045,'#959d99');
    for(const [y,h] of [[7.72,1.09],[11.01,2.16]]){
      const start=1.52,len=L-3.28;
      if(len<2)continue;
      trim(start,start+len,y+h/2,.016,h+.24,.142,ink);
      const n=Math.round(len/1.51);
      for(let i=0;i<n;i++){
        box(start+len*(i+.5)/n,y+h/2,.092,len/n-.065,h,.035,slate,i%4===2?'warmglass':'glass');
      }
      trim(start-.086,start+len+.086,y-.06,.148,.109,.214,silver);
    }
    if(door){
      box(L-3.29,1.63,.126,4.30,3.22,.30,ink);
      box(L-3.29,1.52,.297,3.93,2.95,.062,slate);
      for(let i=0;i<16;i++)box(L-3.29,.23+.173*i,.346,3.83,.049,.039,metal);
      box(L-3.29,3.37,.35,4.69,.188,.82,asphalt);
      box(L-3.29,3.253,.59,3.18,.056,.122,lit,'light');
      for(const x of [2.42,3.57]){
        box(x,1.29,.082,1.14,2.48,.18,dark);
        box(x,1.64,.191,.91,1.26,.04,slate,'darkglass');
        box(x,1.05,.23,.81,.067,.054,edge);
      }
    }
  }
  services(E,NE,true);services(NE,notch,true);
  const returnWall=side(notch,N);
  returnWall.panel(0,returnWall.L,-1,shoulder,0,'#afaea3','stone');
  for(const w of [side(ic,eastFoot),side(eastFoot,ne),side(ne,backDoor)]){
    w.panel(0,w.L,-1.2,soffit,-.016,'#adb1a9','stone');
    w.trim(0,w.L,3.36,.022,.14,.093,slate);
  }
  // Roof edge, inset mechanical ventilation and the skylight above the
  // stair hall. None rises through the parapet from street level.
  for(const [cx,cz,w,d] of [[10,-10.83,7.4,5.11],[22,-11.5,7.05,6.32],[35,-12.2,5.15,5.88]]){
    B([cx,16.59,cz],[w,.58,d],'#9babae');
    B([cx,16.94,cz],[w+.13,.142,d+.14],metal);
    for(let k=0;k<8;k++)B([cx,17.014,cz-d*.42+k*.12*d],[w-.43,.064,.065],slate);
  }
  const skylight=side([27.2,.48],[43.81,4.96]);
  skylight.box(skylight.L/2,16.41,0,skylight.L,.17,1.36,slate,'glass');
  for(let j=0;j<=14;j++)skylight.box(skylight.L*j/14,16.54,0,.065,.079,1.42,metal);

  // Behind the screen. Repeated glulam slats, coffers, linear luminaires,
  // round columns and the exposed timber return stair give the three
  // levels real depth when seen from the plaza and the bus loop.
  function column(x,z,start,stop,r=.225,c=white){
    for(let i=0;i<12;i++){
      const pt=(j,h)=>[x+Math.cos(j*Math.PI/6)*r,h,z+Math.sin(j*Math.PI/6)*r];
      Q(pt(i,start),pt(i+1,start),pt(i+1,stop),pt(i,stop),c,'stone');
    }
  }
  g.tri([[15.59,9.185,-.07],[27.85,9.185,along(27.85)],[27.85,9.185,-.07]].map(P),walnut,'wood');
  B([13.98,9.545,-10.22],[27.72,.734,20.22],'#ae7b50','wood');
  B([13.98,10.354,-10.22],[27.72,.63,20.22],'#987052','wood');
  B([37.77,10.403,-10.48],[19.68,.50,16.71],'#b88254','wood');
  // The exposed steel cores are deliberately back from the glass.
  B([37.87,7.27,-10.39],[18.82,14.55,15.12],'#d8cdb8','stone');
  B([41.21,7.15,-2.741],[10.64,14.32,.274],maple,'wood');
  B([12.4,1.69,-10.9],[3.05,3.40,7.42],'#594b40','stone');
  B([12.4,1.05,-7.19],[2.42,.66,.054],ink);
  B([12.4,.856,-7.147],[2.12,.114,.04],'#ff923b','light');
  for(const x of [4.26,11.92,19.76,26.31,32.14,39.48,46.02]){
    const z=x<15.82?-2.23:along(x)-2.48;
    column(x,z,0,x>27.8?13.49:9.16,x>27.8?.187:.215);
    column(x,-18.48,0,x>27.8?3.45:9.16,.204);
  }
  // Ballroom with a glazed north and west perimeter and a double
  // row of warm ceiling strips. Clerestory along the third floor.
  for(const u of [2.3,5.37,8.44,11.51,14.58,17.65,20.72,23.79,26.86]){
    const end=u<15.64?-.58:along(u)-.62;
    const begin=u<3.68?-17.12:-18.27;
    for(let j=0;j<4;j++){
      const z=begin+(end-begin)*(j+.5)/4;
      B([u,9.123,z],[.13,.078,(end-begin)/4-.24],lit,'light');
      if(u>3.7)B([u,13.315,z],[.116,.092,(end-begin)/4-.26],glow,'light');
    }
    if(u>3.7)B([u,11.816,-11.82],[.081,2.37,12.03],honey,'wood');
  }
  // Broad luminous panels are shaded warm rather than white-hot.
  for(let j=0;j<11;j++){
    const u=1.85+j*2.31;
    B([u,6.92,-11.61],[2.17,4.05,.12],j%3===0?'#8f7756':'#ab9268','light');
    B([u,2.017,-14.50],[.098,2.87,6.85],j%4===2?'#cbab7c':'#bfaf90','wood');
  }
  for(const x of [4.6,8.8,13.0,17.2,21.4,25.6,29.8,34.0,38.2,42.4,46.6]){
    const end=x<15.61?-.69:along(x)-.89;
    B([x,13.50,(end-18.50)/2],[.168,.131,18.50+end],ink,'wood');
    if(x>27.6)B([x,13.383,(end-18.50)/2],[.095,.112,18.32+end],glow,'light');
  }

  // The stair is suspended inside the eastern bay. Its two doglegs run
  // parallel to the angled glazing with full-depth maple stringers.
  function flight(a,b,h,H,w,n){
    const {box,p,L}=side(a,b),rise=(H-h)/n,run=L/n;
    for(let i=0;i<n;i++){
      box(run*(i+.5),h+rise*(i+.5),0,run+.015,rise,w,'#cfa87c','wood');
    }
    for(const d of [-w/2,w/2]){
      const low=p(0,h-.13,d),high=p(L,H-.13,d);
      const l=p(0,h+.98,d),r=p(L,H+.98,d);
      Q(low,high,r,l,oak,'wood');
      S(l,r,.1,honey,'wood',.127);
      S(p(0,h+.86,d),p(L,H+.86,d),.062,glow,'light',.053);
      for(let i=0;i<=n;i+=2)box(run*i,h+rise*i+.39,d,.033,1.01,.044,'#835238','wood');
    }
    S(p(0,h-.11),p(L,H-.11),w+.041,walnut,'wood',.25);
  }
  const stairZ=x=>along(x)-4.84;
  flight([27,stairZ(27)],[35,stairZ(35)],.042,2.72,2.45,16);
  flight([35,stairZ(35)],[41.42,stairZ(41.42)],2.72,floor2,2.45,13);
  flight([41.42,stairZ(41.42)],[34,stairZ(34)],floor2,7.77,2.45,17);
  flight([34,stairZ(34)],[26.65,stairZ(26.65)],7.77,floor3,2.45,17);
  const atr=side([27,stairZ(27)],[41.42,stairZ(41.42)]);
  atr.box(15.85,floor2-.178,0,2.84,.342,3.64,oak,'wood');
  atr.box(17.19,floor2+.41,0,.15,1.12,3.64,maple,'wood');
  atr.box(-1.28,floor3-.171,0,3.52,.36,3.94,honey,'wood');
  atr.box(8.39,floor3-.123,3.44,20.6,.235,1.85,'#d3b28a','wood');
  atr.box(8.39,floor3+.46,2.57,20.6,1.12,.166,oak,'wood');
  atr.box(8.39,floor3-.273,3.58,20.6,.061,.102,lit,'light');
  for(let j=0;j<19;j++){
    const u=28.7+j*.96,v=along(u)-1.11;
    B([u,12.68,v],[.081,1.52,.194],maple,'wood');
  }
  // Warm coffered lower lobby. A blue inset display, reception desk,
  // fireside lounge and cafe are visible through the recessed curtain.
  for(const x of [5.17,8.15,11.13,14.11,17.09,20.07,23.05,26.03]){
    for(const v of [-5.9,-11.0,-16.1])B([x,3.428,v],[.072,.058,4.22],lit,'light');
  }
  for(const x of [6.32,10.86,15.39]){
    B([x,3.355,-4.03],[3.79,.165,1.97],'#d3bd9b','light');
    B([x,1.18,-6.38],[2.56,2.39,.16],x>13?'#b9b1a2':'#cdc1ad','stone');
    for(const s of [-.53,.53]){
      B([x+s,.47,-3.33],[.85,.07,.77],white,'stone');
      B([x+s,.21,-3.33],[.132,.45,.132],dark);
      B([x+s,.29,-4.2],[.81,.35,.63],'#354252','matte');
      B([x+s,.51,-4.46],[.81,.78,.136],'#304258','matte');
    }
  }
  B([26.73,1.58,-6.78],[5.36,3.15,.41],oak,'wood');
  B([26.73,1.77,-6.55],[4.36,1.34,.066],'#2566a8','light');
  B([26.73,.53,-4.77],[5.5,1.068,.71],walnut,'wood');
  B([26.73,1.114,-4.77],[5.56,.064,.805],white,'stone');
  for(const x of [7.32,12.05,16.75,21.18]){
    B([x,2.58,-13.45],[3.76,1.73,.065],'#a99162','light');
    B([x,1.22,-15.72],[3.57,.999,.74],oak,'wood');
    B([x,1.724,-15.72],[3.62,.077,.84],white,'stone');
  }
}
