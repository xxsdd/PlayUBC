// Old Library porch, west doors of the Irving K. Barber Learning Centre.
// Heights and widths are scaled from two photographs by Hellotravisss
// (24 December 2026, see docs/building-references.csv), using the surveyed
// spacing of the street lanterns. x is south, y is above the building
// datum and d is west of the door line, as in barber-steps.js.
const F=2.1,edge=4.72;
const rubble=['#9b9c98','#8f918e','#a7a7a1','#86847f','#978c8b','#a09f99','#7f7776','#93958f'],slate='#5c6164';
const smooth='#b3b1a9',pale='#c0beb5',worn='#83827a',moss='#6d7062',joint='#5f605c',black='#24282b';
const noise=(i,j)=>{const v=Math.sin(i*127.1+j*311.7)*43758.5453;return v-Math.floor(v);};
// Outer edge of the arch, and the four-centred opening below it.
const hood=x=>4.59-.69*(Math.abs(x)/1.84)**1.35;
const opening=x=>{const t=Math.min(1,Math.abs(x)/1.42);return 2.7+.79*(1-t**2.6)**.476+.11*(1-t);};
const coping=x=>Math.abs(x)<2.73?7.47-.128*Math.abs(x):7.05;

export function porch({box:B,rod:R,quad:Q,tri:T,path},label){
  const slab=(l,r,a,b,y,Y,col,k='stone')=>B((l+r)/2,(y+Y)/2,(a+b)/2,r-l,Y-y,b-a,col,k);
  // Structure behind the facing, with the doorway and terrace left open.
  for(const s of [-1,1]){
    const side=(a,b,z,Z,y,Y,col)=>slab(Math.min(s*a,s*b),Math.max(s*a,s*b),z,Z,y,Y,col);
    side(1.42,edge,.12,F-.06,-1.3,5.5,joint);
    side(0,2.95,F-.62,F-.06,5.5,6.9,joint);
    side(4.6,edge,F-.62,F-.06,5.5,6.9,joint);
    side(1.42,2.41,F-.1,F+.05,.3,3.9,smooth);
    for(let j=0;j<8;j++){
      B(s*1.915,.52+j*.45,F+.052,.985,.012,.006,joint,'matte');
      if(j%2)B(s*1.95,.745+j*.45,F+.052,.012,.44,.006,joint,'matte');
    }
    // Sloping plinth blocks with pyramidal caps beside the steps.
    side(2.1,3.0,F,F+.62,-.1,2.44,smooth);
    side(2.04,3.06,F,F+.68,2.44,2.56,worn);
    const c=[s*2.55,3.23,F+.2],p=[[s*2.04,2.56,F],[s*3.06,2.56,F],[s*3.06,2.56,F+.68],[s*2.04,2.56,F+.68]];
    for(let j=0;j<4;j++)T(p[j],p[(j+1)%4],c,worn);
    // Smooth pier between the gable and the pierced screens.
    for(let j=0;j<4;j++)side(2.38+(j%2)*.09,2.95,F-.04,F+.035,5.52+j*.355,5.865+j*.355,j%2?smooth:pale);
    side(2.95,3.05,F-.3,F+.03,5.52,6.94,smooth);
    side(4.56,edge,F-.3,F+.03,5.52,6.94,smooth);
    side(3.03,4.58,F-.3,F+.02,6.64,6.94,smooth);
    for(let j=0;j<3;j++){
      const x=s*(3.29+j*.515),z=F-.12;
      for(const k of [-1,1])R([x-.22,6.38-k*.24,z],[x+.22,6.38+k*.24,z],.13,.2,smooth);
      if(j)B(x-s*.257,5.95,z,.1,.62,.2,smooth);
    }
    // Weathered string course. A small carved figure closes each end.
    Q([s*2.8,5.52,F-.02],[s*edge,5.52,F-.02],[s*edge,5.38,F+.17],[s*2.8,5.38,F+.17],moss);
    side(2.8,edge,F,F+.17,5.27,5.38,worn);
    side(2.4,2.8,F-.02,F+.1,5.2,5.54,worn);
    figure({B,R},s,s*2.6,5.37,F+.1);
  }
  slab(-edge,edge,-3.2,F-.5,5.2,5.44,'#77776f');
  // Random coursed granite, trimmed to the ashlar around the doorway.
  const reach=y=>{
    if(y<3.95)return 2.41;
    return y>=4.59?0:1.84*((4.59-y)/.69)**(1/1.35);
  };
  for(let row=0,y=-.2;y<7.2;row++){
    const h=[.27,.19,.31,.23,.16,.29][row%6],inner=reach(y+.02);
    // Courses line up with the arch shoulder and the string course.
    const stop=[3.95,5.44,7.4].find(v=>v>y+.03),Y=stop-y-h<.06?stop:y+h;
    const outer=y>5.44?2.4:edge;
    let x=-outer-noise(row,3)*.35;
    for(let k=0;x<outer;k++){
      const w=.24+.52*noise(row,k+9),a=Math.max(x,-outer),b=Math.min(x+w,outer);x+=w;
      const parts=inner?[[a,Math.min(b,-inner)],[Math.max(a,inner),b]]:[[a,b]];
      for(const [l,r] of parts){
        if(r-l<.05)continue;
        const top=Math.min(Y,coping((l+r)/2)-.2);
        if(top-y<.05)continue;
        const v=noise(k,row*3+1),proud=.02+.035*noise(row+5,k);
        slab(l+.007,r-.007,F-.07,F+proud,y+.007,top-.007,v>.95?slate:rubble[Math.floor(v*8.4)%8]);
      }
    }
    y=Y;
  }
  // Arch face, a carved hollow with five bosses, and the splayed reveal.
  const n=28;
  for(let i=0;i<n;i++){
    const u=t=>1.42*(2*t/n-1),a=u(i),b=u(i+1),A=a*1.84/1.42,C=b*1.84/1.42;
    const ring=(x,X,t)=>[x+(X-x)*t,opening(x)+(hood(X)-opening(x))*t];
    const strip=(t,Z,w,W,col)=>{
      const p=ring(a,A,t),q=ring(b,C,t),r=ring(b,C,w),v=ring(a,A,w);
      Q([...p,Z],[...q,Z],[...r,W],[...v,W],col);
    };
    strip(0,F+.05,.34,F+.1,smooth);strip(.34,F+.1,.4,F-.02,worn);
    strip(.4,F-.02,.66,F-.02,worn);strip(.66,F-.02,.7,F+.13,worn);
    strip(.7,F+.13,1,F+.13,i%4<2?pale:smooth);
    Q([a,opening(a),F+.05],[b,opening(b),F+.05],[b,opening(b),.12],[a,opening(a),.12],'#6e6a62');
    Q([a,opening(a),.13],[b,opening(b),.13],[b,4.6,.13],[a,4.6,.13],'#59564f');
    Q([A,hood(A),F+.13],[C,hood(C),F+.13],[C,hood(C),F-.03],[A,hood(A),F-.03],worn);
  }
  for(const s of [-1,1]){
    B(s*2.1,3.72,F+.04,.56,.36,.1,smooth);
    B(s*2.13,3.93,F+.07,.58,.07,.15,worn);
    for(let j=0;j<8;j++)B(s*1.415,.5+j*.29,1.1,.02,.012,1.9,joint,'matte');
  }
  for(const x of [-1.33,-.67,0,.67,1.33]){
    const m=x*1.42/1.65,y=opening(m)+(hood(x)-opening(m))*.53,z=F+.035;
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      R([x,y,z],[x+.115*Math.cos(a),y+.115*Math.sin(a),z+.02],.055,.05,j%2?worn:smooth);
    }
    B(x,y,z+.045,.07,.07,.04,pale);
  }
  // Moulded coping rises to a low gable in the centre.
  const cap=[[-edge,7.05],[-2.73,7.05],[-2.73,7.12],[0,7.47],[2.73,7.12],[2.73,7.05],[edge,7.05]];
  for(let i=1;i<cap.length;i++){
    const [a,y]=cap[i-1],[b,Y]=cap[i];if(a===b)continue;
    const f=(x,h,o,z)=>[x,h+o,z];
    Q(f(a,y,0,F-.05),f(b,Y,0,F-.05),f(b,Y,-.09,F+.24),f(a,y,-.09,F+.24),moss);
    Q(f(a,y,-.09,F+.24),f(b,Y,-.09,F+.24),f(b,Y,-.16,F+.22),f(a,y,-.16,F+.22),worn);
    Q(f(a,y,-.16,F+.22),f(b,Y,-.16,F+.22),f(b,Y,-.25,F+.03),f(a,y,-.25,F+.03),'#4e4f4a');
    Q(f(a,y,0,F-.05),f(b,Y,0,F-.05),f(b,Y,0,F-.62),f(a,y,0,F-.62),worn);
    Q(f(a,y,0,F-.62),f(b,Y,0,F-.62),f(b,5.44,0,F-.62),f(a,5.44,0,F-.62),worn);
  }
  crest({B,R,Q,T,path});
  // Hexagonal lantern hanging in the vault.
  const lamp=(j,r,y)=>[r*Math.cos(j*Math.PI/3),y,1.25+r*Math.sin(j*Math.PI/3)];
  R([0,3.5,1.25],[0,3.12,1.25],.025,.025,black,'metal');
  for(let j=0;j<6;j++){
    Q(lamp(j,.13,2.72),lamp(j+1,.13,2.72),lamp(j+1,.155,3.0),lamp(j,.155,3.0),'#fff0d2','light');
    R(lamp(j,.133,2.7),lamp(j,.16,3.02),.022,.022,black,'metal');
    R(lamp(j,.16,3.02),lamp(j+1,.16,3.02),.03,.03,black,'metal');
    R(lamp(j,.133,2.7),lamp(j+1,.133,2.7),.03,.03,black,'metal');
    T(lamp(j,.16,3.03),lamp(j+1,.16,3.03),[0,3.16,1.25],black,'metal');
  }
  label('IRVING K. BARBER LEARNING CENTRE',[0,2.485,.41],2.7,.19,'#e5e7e8','#2c3a4c');
}

// UBC shield: open book over water and the rays of a setting sun, inside
// curling stone leaves with a weathered hood above.
function crest({B,R,Q,T,path}){
  const z=F+.17;
  B(0,6.33,F+.05,1.66,1.02,.12,worn);
  const s=[[-.405,6.64],[.405,6.64],[.405,6.1],[0,5.9],[-.405,6.1]];
  for(let i=0;i<5;i++){
    const a=s[i],b=s[(i+1)%5];
    T([...a,z],[...b,z],[0,6.35,z+.03],pale);
    Q([...a,z],[...b,z],[...b,F],[...a,F],worn);
  }
  for(const y of [6.6,6.5])
    path(Array.from({length:9},(_,i)=>[(i-4)*.097,y+.014*Math.sin(i*1.6),z+.03]),.02,.02,worn);
  for(let i=-4;i<=4;i++){
    const a=i*.3;
    R([.07*Math.sin(a),5.98+.07*Math.cos(a),z+.03],[Math.max(-.37,Math.min(.37,.42*Math.sin(a))),5.98+.4*Math.cos(a),z+.03],.026,.024,smooth);
  }
  // Open book.
  for(const d of [-1,1]){
    B(d*.17,6.8,z+.02,.33,.2,.1,moss);
    Q([0,6.71,z+.09],[d*.33,6.72,z+.06],[d*.33,6.89,z+.06],[0,6.87,z+.09],worn);
    B(d*.36,6.8,z+.03,.05,.27,.12,worn);
    // Mantling curls out and down either side of the shield.
    const curl=(X,Y,r,a,b,w)=>path(Array.from({length:8},(_,i)=>{
      const t=a+(b-a)*i/7,q=r*(1-.55*i/7);
      return [d*(X+q*Math.cos(t)),Y+q*Math.sin(t),z-.03+.02*(i%2)];
    }),w,.12,worn);
    curl(.66,6.74,.24,2.6,-1.4,.12);curl(.62,6.42,.19,2.2,-2.6,.09);
    curl(.64,6.13,.18,1.9,-3.1,.09);curl(.6,5.98,.13,1.2,-3.4,.07);
    path([[d*.55,6.98,z],[d*.78,6.9,z],[d*.93,6.72,z],[d*.98,6.5,z]],.13,.16,moss);
    B(d*.99,6.47,z-.03,.15,.17,.17,worn);
  }
  path([[-.55,6.97,z+.04],[-.3,7.05,z+.06],[0,7.08,z+.07],[.3,7.05,z+.06],[.55,6.97,z+.04]],.15,.24,moss);
}

// The bearded man (north) and the monkey (south) are small corbels, about
// 35 cm high. Their open scrolls read FUNDA and EVOLUT on the building.
function figure({B,R},side,x,y,z){
  const c='#96948b',dark='#4c4c47';
  B(x,y-.1,z+.05,.3,.14,.16,c);
  B(x,y+.07,z+.07,.17,.18,.15,c);
  for(const d of [-1,1]){
    B(x+d*.038,y+.095,z+.148,.026,.018,.01,dark,'matte');
    R([x+d*.13,y-.01,z+.06],[x+d*.05,y-.09,z+.15],.055,.055,c);
    if(side>0)B(x+d*.1,y+.09,z+.06,.05,.07,.05,c);
  }
  B(x,y+.055,z+.15,.035,.04,.03,c);
  if(side<0)for(let k=-2;k<=2;k++)B(x+k*.026,y-.01+Math.abs(k)*.012,z+.14,.024,.11,.04,k%2?'#a9a79d':c);
  B(x,y-.105,z+.145,.19,.09,.03,'#aaa79c');
  for(const k of [0,1])B(x,y-.09-k*.03,z+.162,.13,.01,.006,dark,'matte');
}
