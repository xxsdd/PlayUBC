// Allard Hall, VBL10104. Ground-floor plan, section and exterior views from
// Diamond Schmitt and UBCPT are recorded in commons-study/law/sources.json.
// U increases from East Mall towards Iona Dr, V from the court to the lawn.
// This is the campus 28 degree frame. Heights refer to the south plaza.
const yaw=28*Math.PI/180,C=Math.cos(yaw),S=Math.sin(yaw),datum=85.15;
const xy=(u,v)=>[u*C+v*S,v*C-u*S];
const P=(u,y,v)=>[u*C+v*S,y+datum,v*C-u*S];
// Survey is to the edge of the parapet. Pull in the base on the three
// cantilevers, particularly where the footpath passes below the south bay.
const groundPlan=[
  [-173,-414.86],[-173,-472.6],[-200,-472.6],[-200,-469],
  [-203.62,-469],[-203.62,-466.1],[-206.5,-466.1],[-206.5,-448.25],
  [-208,-448.25],[-208,-451.3],[-217,-451.3],[-217,-470],
  [-222.3,-470],[-222.3,-468.25],[-224,-468.25],[-224,-472.8],
  [-236,-472.8],[-236,-435.3],[-237.65,-435.3],[-237.65,-420.4],
  [-236,-420.4],[-236,-412.86],[-223,-412.86],[-223,-414.86],
  [-217.6,-414.86],[-217.6,-416.56],[-204.2,-416.56],[-204.2,-414.86]
];
const seats=[[-222.5,-407.4],[-218.4,-407.4],[-220.7,-405.0],
  [-205.1,-410.25],[-200.8,-410.25],[-197.3,-408],[-201.4,-405.7]];
const pond=[-213.16,-460.3,6.36,11.48],post=[-219.8,-486.6,1.26,1.26];
const rect=([x,z,w,d])=>[[x-w/2,z-d/2],[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2]];
export function lawObstacles(){
  return [groundPlan,rect(pond),rect(post),...seats.map(([x,z])=>rect([x,z,2.75,.82]))]
    .map(r=>r.map(a=>xy(...a)));
}

export function law(g,b){
  const white='#eee9da',silver='#acb3b0',tin='#6c7777',charcoal='#2b373a';
  const cedar='#a46e45',bronze='#71442d',light='#fff0ce',edge='#243e49';
  const level=(u,v)=>g.ground(...xy(u,v))-datum;
  const box=(u,y,v,w,h,d,col,mat='metal')=>g.box(P(u,y,v),[w,h,d],col,mat,yaw);
  const slab=(l,r,a,b,y,h,col,mat)=>box((l+r)/2,y-h/2,(a+b)/2,r-l,h,b-a,col,mat);
  function face(a,b){
    const w=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/w,v=(b[1]-a[1])/w;
    const angle=yaw-Math.atan2(v,u);
    const p=(x,y,z)=>P(a[0]+u*x-v*z,y,a[1]+v*x+u*z);
    const panel=(l,r,h,t,d,col,mat='metal')=>g.quad([p(l,h,d),p(r,h,d),p(r,t,d),p(l,t,d)],col,mat);
    const part=(x,y,z,w,h,d,col,mat='metal')=>g.box(p(x,y,z),[w,h,d],col,mat,angle);
    const ground=x=>level(a[0]+u*x,a[1]+v*x);
    const sign=(txt,x,y,z,w,h,fg,bg)=>g.sign(txt,p(x,y,z),w,h,angle,fg,bg);
    return {w,p,ground,panel,part,sign};
  }
  const south=(l,r,v)=>face([l,v],[r,v]),north=(l,r,v)=>face([r,v],[l,v]);
  const east=(a,b,u)=>face([u,b],[u,a]),west=(a,b,u)=>face([u,a],[u,b]);
  const greens=['#284e32','#78a843','#579140','#31502c','#a4b96a'];
  const sky=['#70939c','#5c767b','#658691','#5e7a82','#849c9e'];
  // The lowest panes follow the sampled ground at both jambs rather than
  // repeating a four-storey texture through the 1.5 m fall towards Iona.
  function base(f,doors=[],show=false){
    const {w,p,panel,part,sign,ground}=f;
    const count=Math.max(1,Math.round(w/1.57)),dx=w/count,head=show?3.69:3.02;
    panel(0,w,-2.4,4.5,-(show?3.25:.16),charcoal,'matte');
    panel(0,w,head,4.53,.01,show?tin:bronze,show?'metal':'wood');
    part(w/2,head,.037,w,.095,.126,silver);
    if(show){
      // Shallow lobby behind actual glass. Close the sides against the
      // flanking rooms so they aren't visible through the door reveals.
      part(w/2,3.66,-1.58,w,.16,3.23,cedar,'wood');
      part(w/2,-.15,-1.6,w,.18,3.24,'#908980','concrete');
      for(const x of [.05,w-.05])part(x,1.6,-1.63,.09,4.2,3.25,bronze,'wood');
    }
    for(let i=0;i<count;i++){
      const l=i*dx,r=l+dx,x=l+dx/2,y=Math.max(ground(l),ground(r),ground(x));
      const door=doors.includes(i),z=door?-.062:0,top=y+(door?.164:.27);
      panel(l,r,-2.26,top,.012,charcoal,'stone');
      panel(l,r,top,head,z,sky[(4*i+count)%5],show?'poolglass':door||i%6<4?'warmglass':'glass');
      part(l,(head+top)/2,.058,.063,head-top,.112,silver);
      part(x,top,.026,dx,.079,.102,door?silver:tin);
      if(show){
        const left=p(l,0,-3.18),right=p(r,0,-3.18);
        const s=Math.max(g.ground(left[0],left[2]),g.ground(right[0],right[2]))-datum;
        panel(l,r,s+.24,3.61,-3.18,'#b18c67',i%4?'warmglass':'wood');
        if(i%2===0)part(x,3.54,-1.5,.11,.065,2.35,light,'light');
        if(!door){
          part(x,.72,-1.54,dx-.04,.09,.72,cedar,'wood');
          part(x,1.03,-1.2,.48,.33,.078,charcoal);
          part(x,.36,-1.5,.07,.72,.11,tin);
        }
      }
      if(!door)continue;
      const h=y+2.52,side=doors.includes(i-1)?l+.16:r-.16;
      for(const sideX of [l+.056,r-.056])part(sideX,(top+h)/2,.044,.093,h-top,.136,tin);
      part(x,h,.057,dx,.109,.125,silver);
      part(x,top+.11,.07,dx-.14,.22,.09,tin);
      part(side,top+1.04,.155,.038,.83,.05,silver,'steel');
      part(x,top+1.27,.085,dx-.14,.036,.02,'#c1d2ce');
      part(x,top+1.71,.089,.22,.25,.034,'#183462');
    }
    part(w-.027,(head-1.38)/2,.042,.079,head+1.38,.103,silver);
    if(doors.length&&show)sign('ALLARD HALL',dx*(doors[0]+doors.length/2),3.14,.142,2.52,.34,'#eff4ed','#213338');
  }
  for(let i=0;i<groundPlan.length;i++){
    const f=face(groundPlan[i],groundPlan[(i+1)%groundPlan.length]);
    const doors=({0:[9,10],5:[0,1],9:[1,2],18:[0,1],25:[2,3]})[i]||[];
    base(f,doors,i===25||i===9||i===21);
  }
  // Curtain wall with a shadow box between successive floors, recessed
  // vision panels and projecting pressure plates. The reading-room ends
  // have a second bronze screen standing proud of the glazed surface.
  const floor=4.5;
  function glass(f,low,high,mode='silver'){
    const {w,part,panel}=f,green=mode==='green',front=mode==='entry',deep=mode==='end';
    const n=Math.max(1,Math.round(w/(green?1.27:1.66))),dx=w/n;
    const h=(high-low)/Math.max(1,Math.round((high-low)/floor));
    const reading=green&&w>3.1;
    if(reading)for(const x of [.025,w-.025])part(x,(low+high)/2,-.66,.05,high-low,1.35,tin);
    for(let y=low,j=0;y<high-.01;y+=h,j++){
      const bot=y+(green?.1:front?.77:1.53),top=y+h-(green?.67:front?1.0:.36);
      if(reading){
        part(w/2,top-.022,-.67,w,.107,1.37,cedar,'wood');
        part(w/2,bot-.02,-.67,w,.114,1.37,tin);
        part(w/2,bot+.72,-.979,w,.084,.62,cedar,'wood');
      }
      for(let i=0;i<n;i++){
        const l=i*dx,r=l+dx,x=l+dx/2,seed=(i*7+3*j+n)%13;
        const accent=green&&(seed===2||seed===9);
        panel(l,r,bot,top,0,sky[seed%5],reading?'skyglass':green||front||seed<5?'warmglass':'glass');
        if(reading){
          panel(l,r,bot-.05,top+.04,-1.35,'#b59b77',seed===3?'wood':'warmglass');
          if(i%2===1)part(x,bot+.83,-.669,.45,.52,.098,charcoal);
        }
        panel(l,r,y,bot,.01,green?'#354634':sky[(seed+3)%5]);
        panel(l,r,top,y+h,.01,green?greens[seed%5]:front?'#9aadae':tin);
        if(accent)panel(l,l+dx*.49,bot,top,.064,greens[seed%5],'skyglass');
        if(i%3===1||accent)part(l+dx*.54,y+h*.5,.044,.04,h,.087,silver);
        if(reading&&i%3===0){
          part(x,top-.326,-.52,.027,.66,.026,tin);
          part(x,top-1.04,-.52,.116,.77,.116,light,'light');
        }
      }
      for(const k of [bot,top,y+h])part(w/2,k,.072,w,.071,.13,silver);
      if(deep||front){
        const out=deep?.47:.23;
        part(w/2,bot+.24,out,w,.088,.15,deep?bronze:tin,'steel');
        part(w/2,bot+.24,out/2,w,.037,out,tin);
        for(let i=0;i<n;i+=2)part(i*dx+.07,y+.87,out,.07,1.75,.085,tin);
      }
    }
    for(let i=0;i<=n;i++)part(i*dx,(low+high)/2,.072,.072,high-low,.146,i%2?tin:silver);
    part(w/2,high+.025,.01,w+.04,.12,.21,silver);
  }
  function brick(f,l,r,b,t,out=.14){
    f.part((r+l)/2,(b+t)/2,out-.2,r-l,t-b,.4,white,'brick');
  }
  // The white brick wings are made of a stepped, continuous ribbon. Model
  // the window returns so the masonry has depth in the view down East Mall.
  function strip(f,low,high,start=0,end=0,first=1.1){
    const {w,part,panel}=f;
    const count=Math.max(1,Math.round((high-low)/floor)),h=(high-low)/count;
    const r=w-end,n=Math.max(1,Math.round((r-start)/1.62)),dx=(r-start)/n;
    if(start)brick(f,0,start,low,high);
    if(end)brick(f,r,w,low,high);
    let last=low;
    for(let j=0;j<count;j++){
      const bottom=low+h*j+first,top=bottom+1.88;
      brick(f,start,r,last,bottom);
      for(let i=0;i<n;i++){
        const l=start+i*dx;
        panel(l,l+dx,bottom,top,-.15,sky[(i+2*j)%5],(i+4*j)%8<3?'warmglass':'glass');
        part(l+.03,(bottom+top)/2,-.075,.063,top-bottom,.13,tin);
      }
      part((start+r)/2,bottom,.008,r-start,.08,.37,silver);
      part((start+r)/2,top,-.003,r-start,.086,.22,charcoal);
      last=top;
    }
    brick(f,start,r,last,high);
    part(w/2,high-.028,.065,w,.129,.28,silver);
  }
  // South side. The low glazed bay and entrance line project through the
  // gap between the library and the two-storey frame around the lecture wing.
  const outside=south(-217.63,-199.26,-412.1);
  glass(outside,4.5,9.46,'entry');
  glass(west(-414,-412.1,-217.63),4.5,9.46,'entry');
  glass(east(-414,-412.1,-199.26),4.5,9.46,'entry');
  slab(-217.66,-199.23,-416.65,-412.06,9.54,.16,silver);
  slab(-217.66,-199.23,-416.65,-412.06,4.51,.18,cedar,'wood');
  outside.part(8.15,4.52,.32,15.9,.88,.14,'#263234');
  outside.sign('PETER A. ALLARD SCHOOL OF LAW',8.15,4.55,.406,15.7,1.11,'#fff5dc','#263234');
  for(let i=0;i<9;i++){
    box(-216.68+i*2,4.302,-413.13,.18,.067,.18,light,'light');
    box(-216.68+i*2,4.302,-415.44,.18,.067,.18,light,'light');
  }
  strip(south(-223,-217.63,-414),4.5,9.14,0,.14);
  glass(south(-223,-212,-414),9.14,18.95);
  const southFrame=south(-212,-173,-413.82);
  strip(south(-199.26,-173,-413.82),4.5,9.39,1.62,9.09);
  brick(southFrame,0,2,9.39,19);
  brick(southFrame,32.6,35.3,9.39,19);
  brick(southFrame,2,32.6,17.43,19);
  glass(south(-210,-179.4,-414.02),9.39,17.44);
  glass(south(-176.7,-173,-414.02),9.39,19);
  southFrame.part(19.5,18.99,.025,39.05,.14,.32,silver);
  // North court. The tall east bay, green frit and glass bridge are read
  // together from the Iona lawn. The pond leaves a parallel open walk.
  glass(north(-206.5,-200,-469),4.5,18.4,'green');
  glass(west(-469,-448.25,-206.5),4.5,18.4,'green');
  glass(north(-208,-206.5,-448.25),4.5,18.4,'green');
  glass(west(-451.3,-448.25,-208),4.5,14.31,'green');
  glass(north(-217,-208,-451.3),4.5,14.31,'green');
  glass(north(-217,-208,-447.72),14.21,18.4,'green');
  brick(east(-451.3,-447.72,-217),0,3.58,14.31,18.97);
  glass(west(-448.25,-447.72,-208),14.31,18.4,'green');
  slab(-217,-208,-451.4,-447.56,14.38,.18,tin);
  slab(-206.58,-200,-469.12,-465.96,4.53,.2,cedar,'wood');
  for(let i=0;i<3;i++)box(-205.42+i*2.08,4.31,-468,.17,.057,.17,light,'light');
  strip(north(-200,-173,-472.6),4.5,19,.19,3.61);
  strip(west(-472.6,-469,-200),4.5,19,0,1);
  strip(east(-472.6,-413.82,-173),4.5,19,2.82,4.24);
  strip(east(-470,-451.3,-217),4.5,18.97,.12,.12,.41);
  const knuckle=north(-222.3,-217,-470);
  for(let j=0;j<3;j++){
    const lo=4.5+j*4.82,l=j<2?0:2.71,r=l+2.59;
    brick(knuckle,0,5.3,j===0?3.06:lo,lo+.43);
    brick(knuckle,0,5.3,lo+2.34,lo+4.82);
    brick(knuckle,j<2?r:0,j<2?5.3:l,lo+.43,lo+2.34);
    for(let k=0;k<2;k++)knuckle.panel(l+1.295*k,l+1.295*(k+1),lo+.43,lo+2.34,-.14,sky[j],j===1?'warmglass':'glass');
    knuckle.part(l+1.295,lo+1.37,-.076,.071,1.92,.123,silver);
    knuckle.part(l+1.295,lo+.431,0,2.59,.071,.35,silver);
  }
  knuckle.part(2.65,18.95,.01,5.41,.14,.41,tin);
  glass(west(-470,-468.25,-222.3),4.5,18.86);
  glass(north(-224,-222.3,-468.25),4.5,18.86);
  // Library, faculty offices and west stair. Two broad floating roof
  // planes at the ends, with a lower parapet at the centre.
  for(const northEnd of [true,false]){
    const v=northEnd?-474.3:-411.43;
    const end=northEnd?north(-236,-224,v):south(-236,-223,v);
    const start=northEnd?v:-421,stop=northEnd?-464:v,x=northEnd?-224:-223;
    glass(end,4.5,18.82,'end');
    glass(west(start,stop,-236),4.5,18.82);
    glass(east(northEnd?v:-414,northEnd?-468.25:v,x),4.5,18.82);
    const inset=northEnd?1:-1;
    const row=v+inset*1.07;
    box((-236+x)/2,4.41,row,236+x,.21,2.45,cedar,'wood');
    for(let i=0;i<4;i++)box(-234.5+3*i,4.29,row,.204,.078,.2,light,'light');
    box((-236+x)/2,18.89,v+inset*3.85,237+x,.36,12.98,silver);
    box((-236+x)/2,18.66,v+inset*3.85,236.85+x,.11,12.86,cedar,'wood');
    const side=northEnd?[end.w-.23,.23]:[.23,end.w-.23];
    for(const [lo,hi] of [[4.51,8.51],[13.35,15.47]]){
      end.part(side[0],(lo+hi)/2,.21,.55,hi-lo,1.63,white,'brick');
      end.part(side[1],(lo+hi)/2,.21,.49,hi-lo,1.46,white,'brick');
      box(-236.24,(lo+hi)/2,v+inset*4.83,.5,hi-lo,9.89,white,'brick');
    }
    if(northEnd){
      end.part(5,13.71,.48,8.5,.92,.12,edge);
      end.sign('ALLARD HALL',5,13.71,.56,8.46,1.09,'#f0ead5',edge);
      end.sign('UBC | LAW',9.83,12.79,.56,2.87,.6,'#f2ecd6',edge);
    }
  }
  const long=west(-464,-435.3,-236);
  glass(long,4.5,13.79);
  strip(long,13.79,19.42,.48,1.16,.39);
  glass(north(-237.65,-236,-435.3),4.5,18.5,'green');
  glass(west(-435.3,-420.4,-237.65),4.5,18.5,'green');
  glass(south(-237.65,-236,-420.4),4.5,18.5,'green');
  // Soffits, parapets and the long louvred plant enclosure on the roof.
  slab(-236,-173,-448.28,-414.84,4.43,.18,bronze,'wood');
  slab(-236,-217,-470,-412.8,4.48,.16,bronze,'wood');
  slab(-223,-217.63,-414.84,-414,4.51,.18,bronze,'wood');
  slab(-206.5,-173,-469,-413.81,4.49,.16,bronze,'wood');
  slab(-200,-173,-472.6,-413.86,18.97,.21,'#999b95');
  slab(-206.52,-200,-469,-413.9,18.36,.17,'#959694');
  slab(-208,-206.52,-448.27,-413.9,18.37,.17,'#959694');
  slab(-217,-206.52,-447.74,-413.98,18.39,.25,'#b8b8b0');
  slab(-236,-217,-470,-414,18.83,.24,'#b3b4ae');
  slab(-237.68,-236,-435.4,-420.4,18.49,.22,tin);
  slab(-215,-176,-425.8,-417,23.82,5.61,'#aeb3b2');
  slab(-215.19,-175.81,-426,-416.85,24,.22,silver);
  slab(-200,-176.04,-459.8,-425.8,23.81,5.58,'#aeb3b2');
  slab(-200.19,-175.89,-460,-426,23.98,.22,silver);
  for(let i=0;i<17;i++){
    const y=19.03+i*.286;
    box(-195.5,y,-416.97,39.04,.063,.16,'#879193');
    box(-207.5,y,-425.83,15.04,.063,.16,'#879193');
    box(-188,y,-459.83,24.03,.063,.16,'#879193');
    box(-175.964,y,-438.4,.146,.063,42.83,'#879193');
    box(-215.036,y,-421.4,.146,.063,8.83,'#879193');
    box(-200.036,y,-442.8,.146,.063,34.03,'#879193');
  }
  for(const x of [-211,-187,-181]){
    const z=x< -200?-421.4:-432;
    box(x,24.53,z,3,1.13,5,'#979d9c');
    box(x,25.12,z,3.23,.11,5.19,tin);
  }
  // Public seating is offset from the cross-lawn paths. Each concrete
  // plinth is grounded independently, with a recessed light under timber.
  for(const [x,z] of seats){
    const y=level(x,z);
    box(x,y+.119,z,2.58,.551,.736,'#c7bfb0','concrete');
    box(x,y+.39,z,2.61,.064,.758,light,'light');
    for(let j=0;j<7;j++)box(x,y+.478,z+(j-3)*.119,2.75,.11,.11,j%2?bronze:cedar,'wood');
  }
  const [x,z,w,d]=pond,y=level(x,z)+.211;
  box(x,y-.31,z,w,.61,d,'#777972','concrete');
  box(x,y-.008,z,w-.17,.04,d-.17,'#254146','metal');
  box(x,y+.046,z,w-.28,.024,d-.28,'#90b8c4','poolglass');
  for(const dir of [-1,1]){
    box(x+dir*(w-.13)*.5,y+.054,z,.124,.167,d,white,'stone');
    box(x,y+.054,z+dir*(d-.13)*.5,w-.26,.167,.124,white,'stone');
  }
  box(x-1,y+.074,z,1.43,.24,3.68,silver,'concrete');
  box(x-1,y+.184,z,1.29,.06,3.51,'#415530','turf');
  for(let i=0;i<37;i++){
    const u=x-1+.53*Math.sin(13*i),v=z+1.54*Math.cos(2*i);
    const h=.33+.67*(.5+.5*Math.sin(8.4*i));
    g.tri([P(u-.078,y+.19,v),P(u+.08,y+.19,v+.02),P(u+.12*Math.cos(i),y+h,v+.24*Math.sin(i))],i%2?'#596a3e':'#829154','turf');
  }
  // Site marker only. Keep the footprint, plinth, material and height of
  // the north House Post without duplicating the commissioned carving.
  const [px,pz]=post,py=level(px,pz);
  box(px,py+1.19,pz,1.26,2.67,1.26,'#513b32','metal');
  box(px,py+2.54,pz,1.30,.068,1.30,'#7c5c3f','metal');
  const rim=(i,h,r)=>P(px+r*Math.cos(Math.PI*i/8),py+h,pz+r*Math.sin(Math.PI*i/8));
  for(let i=0;i<16;i++){
    g.quad([rim(i,2.55,.545),rim(i,8.77,.47),rim(i+1,8.77,.47),rim(i+1,2.55,.545)],i%3?'#bf8e5d':'#bd874f','wood');
    g.tri([rim(i,8.77,.47),P(px,py+8.77,pz),rim(i+1,8.77,.47)],'#a36c41','wood');
  }
  for(const side of [-1,1])box(px+side*.373,py+9.08,pz,.18,.84,.86,cedar,'wood');
}
