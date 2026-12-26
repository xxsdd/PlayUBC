import {elevation} from './survey-faces.js';

// Campus Energy Centre, 6130 Agronomy Road. DIALOG's envelope diagrams,
// Ema Peter's exterior views and CDM2's night survey locate the openings.
// The orthophoto locates the three boiler stacks and the separate rear flue.
const zinc='#777f87', joint='#424b53', steel='#aeb9bd', frame='#485059';
const honey='#b98148', amber='#efaf21', lamp='#ffe6ba', slab='#c5bca8';

// The zinc veil varies from flush panels to open, backlit courses. Keep
// the punched strips in the same opaque mesh as the rest of the cladding.
function screen(g,f,l,r,y,a,b=a){
  const {at,panel}=f;
  g.quad([at(l,y),at(r,y),at(r,b),at(l,a)],zinc,'metal');
  const slope=(b-a)/(r-l);
  for(let j=1;j<Math.ceil((Math.max(a,b)-y)/.47);j++){
    const h=y+j*.47;
    let x=l,z=r;
    if(Math.abs(slope)>.001){
      const edge=l+(h+.03-a)/slope;
      if(slope>0)x=Math.max(l,edge);else z=Math.min(r,edge);
    }
    panel(x,z,h-.022,h,.022,joint);
    for(let i=l+(j%2)*.98;i<z-.52;i+=1.96){
      if(i<x)continue;
      const m=Math.floor(i*.51)*17+j*29;
      if((m*m*31+17*m)%97>22)continue;
      panel(i,Math.min(z,i+1.73),h-.318,h-.087,.028,m%3?'#5b666e':'#657078');
    }
  }
  g.beam(at(l,a-.045),at(r,b-.045),.118,.15,'#939aa0','metal');
}

function glazing(f,l,r,y,t,n,depth=-.36){
  f.panel(l,r,y,t,depth,'#88a9bb','poolglass');
  for(let i=0;i<=n;i++){
    const u=l+(r-l)*i/n;
    f.panel(u-.031,u+.031,y,t,depth+.096,steel);
    f.jamb(u,y,t,depth-.026,depth+.096,frame);
  }
  for(const h of [y+.085,t-.06])f.box((l+r)/2,h,depth+.047,r-l,.12,.16,frame);
}
function grille(f,l,r,y,t){
  const n=Math.ceil((t-y)/.33);
  for(let i=0;i<n;i++)f.panel(l,r,y+i*(t-y)/n,y+(i+.53)*(t-y)/n,-.012,joint);
  for(let i=l;i<r;i+=1.62)f.panel(i,i+.067,y,t,.012,zinc);
}
function base(f,l,r,h){
  // Faux grazing light, fading down the courses without point lights.
  const wash=['#b7aa90','#a6977e','#998c76','#938671','#8e826e','#897d6c','#857a6a','#807666'];
  for(let j=0;j<wash.length;j++){
    const top=h-.55*j;
    f.panel(l,r,j===wash.length-1?-3.2:top-.55,top,-.19,wash[j],'light');
    f.panel(l,r,top-.015,top,-.173,'#817a6f');
  }
  f.shelf(l,r,h,-.21,0,frame);
  f.box((l+r)/2,h-.066,-.068,r-l,.092,.068,lamp,'light');
  for(const u of [l,r])f.jamb(u,-3.2,h,-.2,0,slab,'concrete');
}

// Circular end plates face Health Sciences Mall. Only the visible run of
// each boiler is modelled behind the glass, including the burner and riser.
function boiler(g,f,u){
  const {at,box}=f;
  const point=(i,r,d)=>at(u+r*Math.cos(i*Math.PI/6),2.02+r*Math.sin(i*Math.PI/6),d);
  for(let i=0;i<12;i++){
    const a=point(i,1.81,-4.4),b=point(i+1,1.81,-4.4);
    g.quad([a,b,point(i+1,1.81,-9.7),point(i,1.81,-9.7)],i<6?'#a4a8a1':'#757970','light');
    g.quad([a,b,point(i+1,1.61,-4.35),point(i,1.61,-4.35)],'#c0c2ac','light');
    g.tri([point(i,1.61,-4.35),point(i+1,1.61,-4.35),at(u,2.02,-4.35)],'#435b5b','light');
    g.quad([point(i,1.46,-4.32),point(i+1,1.46,-4.32),point(i+1,1.415,-4.32),point(i,1.415,-4.32)],joint);
  }
  box(u,.09,-6.7,3.14,.62,4.53,frame);
  box(u,1.83,-3.85,1.46,1.22,1.24,'#ba4c23');
  box(u,1.77,-3.03,1.32,1.52,.51,'#ab690e');
  f.panel(u-.64,u+.64,1.04,2.51,-2.762,'#ba801b','light');
  box(u,1.93,-2.74,.56,.34,.13,joint);
  for(let j=0;j<4;j++)f.panel(u-.22+j*.12,u-.144+j*.12,1.41,1.54,-2.72,j?'#ece2c1':'#d54127','light');
  for(let j=0;j<2;j++){
    const x=u-2.77-j*.19;
    f.panel(x,x+.123,0,5.11,-5.17,j?'#8d9892':'#858779','light');
    for(let i=0;i<5;i++)f.panel(x-.032,x+.155,.3+i*.91,.351+i*.91,-5.11,joint);
  }
  box(u,4.97,-6.91,.84,2.65,.86,steel,'steel');
  box(u,6.29,-9.14,.85,.83,5.16,'#c9d0cc','steel');
  for(const s of [-1,1]){
    box(u+2.28*s,2.71,-4.39,.134,5.96,.14,steel);
    box(u+2.28*s,3.34,-4.39,.29,.186,.29,'#b44328');
    box(u+.58*s,.55,-3.08,.11,1.2,.16,frame);
    box(u+1.96*s,2.65,-3.24,.076,4.24,.08,'#c4b8a3','light');
  }
}
function hall(g,f,top){
  const {L,panel,shelf,jamb,box}=f,l=3.18,r=29.65;
  screen(g,f,0,l,5.29,top);
  screen(g,f,l,r,12.14,top);
  screen(g,f,r,L,2.16,top);
  base(f,r,L,2.16);
  glazing(f,.32,l,-2.61,5.29,2);
  grille(f,0,l,2.46,5.29);
  glazing(f,l,r,-2.61,5.29,20);
  glazing(f,l,r,8.33,12.14,20);
  for(const h of [2.44,4.84,11.17])box((l+r)/2,h,-.29,r-l,.083,.12,frame);
  panel(l,r,5.29,8.33,-.31,'#1e2c36');
  for(let j=0;j<13;j++)panel(l,r,5.36+j*.228,5.428+j*.228,-.19,zinc);
  for(let j=0;j<=20;j++)panel(l+j*(r-l)/20-.029,l+j*(r-l)/20+.029,5.29,8.33,-.14,steel);
  jamb(l,5.28,12.14,-.53,.01,joint);
  jamb(r,-2.61,12.14,-.53,.01,joint);
  shelf(l,r,12.14,-.51,.01,honey,'wood');
  // Enclose the display hall, with a timber ceiling and lit clerestory.
  panel(0,r,-2.83,12.33,-11.58,'#655138','light');
  jamb(r,-2.83,12.33,-11.58,-.4,zinc);
  shelf(0,r,12.18,-11.59,-.32,'#b28e57','light');
  shelf(5.64,r,-.06,-11.59,-.4,'#948973','light');
  jamb(5.64,-2.71,-.065,-11.59,-.4,'#918479','concrete');
  shelf(0,5.64,-1.91,-11.59,-.4,'#b2a793','concrete');
  panel(5.64,r,-2.81,-.061,-.44,'#837767','concrete');
  for(let i=0;i<10;i++){
    const x=5.64+i*2.4;
    panel(x,x+.078,0,.98,-.56,frame);
  }
  panel(5.64,r,.91,.988,-.534,steel);
  panel(5.64,r,.48,.534,-.534,steel);
  for(let i=0;i<9;i++){
    const x=5.64-i*.29;
    shelf(x-.29,x,-.25-.19*i,-6.77,-1.36,slab,'concrete');
    jamb(x-.29,-.44-.19*i,-.25-.19*i,-6.77,-1.36,'#827867','concrete');
  }
  panel(l,r,8.44,11.48,-11.49,'#ad8252','light');
  for(let i=0;i<8;i++){
    const x=1.85+i*3.62;
    box(x,11.68,-5.92,.24,.91,11.06,honey,'wood');
    box(x,5.14,-7.51,.117,.114,7.67,lamp,'light');
    box(x,9.57,-6.67,.117,.114,9.42,lamp,'light');
    box(x,5.84,-10.66,.185,11.8,.26,'#b99568','light');
  }
  for(const u of [12.62,19.57,26.52])boiler(g,f,u);
  // Pipe bank and service cabinet in the gap before the first boiler.
  box(6.47,1.67,-6.89,1.09,3.49,1.49,steel);
  panel(6.03,6.97,.04,3.34,-6.11,'#968559','light');
  for(let i=0;i<6;i++){
    const u=7.4+i*.31;
    panel(u,u+.23,0,5.17,-6.24,i%3?'#929088':'#ab3723','light');
    for(let j=0;j<3;j++)panel(u-.032,u+.262,.7+1.59*j,.777+1.59*j,-6.16,frame);
  }
  for(const y of [4.13,4.58])box(16.5,y,-3.59,25.53,.12,.13,amber,'light');
  for(const y of [4.87,5.83])box(15.0,y,-5.1,28.4,.27,.26,steel,'steel');
  // Ground rises almost two metres from the entrance to the service yard.
  for(let i=0;i<12;i++){
    const a=l+(r-l)*i/12,b=l+(r-l)*(i+1)/12;
    const rise=Math.max(f.grade(a),f.grade(b))+.11;
    box((a+b)/2,(rise-2.84)/2,-.16,b-a,rise+2.84,.41,slab,'concrete');
  }
}

function entrance(g,f){
  const {L,panel,jamb,box}=f;
  const h=f.grade(9.13)+.086;
  glazing(f,.36,13.21,-2.66,5.44,9);
  glazing(f,L-8.36,L-.36,-2.66,5.44,6);
  grille(f,0,13.21,2.28,5.45);
  grille(f,L-8.36,L,2.28,5.45);
  base(f,13.21,L-8.36,2.28);
  screen(g,f,13.21,L-8.36,2.28,5.44);
  panel(0,13.21,-2.81,5.52,-7.91,'#8f8068','light');
  f.shelf(.36,13.21,5.39,-7.93,-.37,'#b5ab8b','light');
  f.shelf(.36,13.21,h-.025,-7.93,-.37,'#9a9588','light');
  jamb(13.21,-2.81,5.52,-7.91,-.17,slab,'concrete');
  jamb(L-8.36,-2.81,5.52,-1.38,-.17,slab,'concrete');
  for(let j=0;j<17;j++){
    const x=11.87-.337*j;
    box(x,h+.185*j,-3.63,.34,.167,1.72,amber);
  }
  g.beam(f.at(11.94,h-.22,-2.81),f.at(6.37,h+2.84,-2.81),.22,.2,steel);
  g.beam(f.at(11.94,h+.88,-2.81),f.at(6.37,h+3.94,-2.81),.056,.06,amber);
  for(let i=0;i<5;i++)box(11.87-i*1.35,h+.4+i*.74,-2.81,.053,1.09,.059,steel);
  box(4.68,h+2.96,-3.63,3.45,.212,1.72,steel);
  box(3.19,h+1.48,-3.63,.18,2.98,.18,frame);
  for(const x of [8.11,9.13,10.15])box(x,h+1.18,-.24,.066,2.36,.18,steel);
  for(const y of [h+.062,h+1,h+2.34])box(9.13,y,-.24,2.09,.087,.21,steel);
  for(const x of [9.01,9.25])box(x,h+1.06,-.095,.046,.71,.07,frame);
  for(const x of [8.11,9.13,10.15])panel(x-.046,x+.046,h+.08,h+2.34,-.112,frame);
  panel(8.04,10.22,h+2.32,h+2.42,-.11,frame);
  box(5.13,h+3.57,-3.36,3.2,.064,.08,amber);
  for(let i=0;i<7;i++)box(3.53+i*.48,h+3.25,-3.32,.038,.64,.047,steel);
  box(9.13,h-.074,-.01,2.93,.154,.69,slab,'concrete');
  box(6.68,4.92,-1.18,12.26,.115,.12,lamp,'light');
  box(6.68,1.12,-6.02,11.98,.14,.11,'#d9c184','light');
}

function flue(g,f,u,d,base,h,r){
  function at(j,y,radius){
    return f.at(u+radius*Math.cos(j*Math.PI/5),y,d+radius*Math.sin(j*Math.PI/5));
  }
  for(let i=0;i<10;i++){
    const a=at(i,h,r),b=at(i+1,h,r);
    g.quad([at(i,base,r),a,b,at(i+1,base,r)],'#abb3b8','steel');
    g.quad([a,b,at(i+1,h,r-.08),at(i,h,r-.08)],steel);
    g.tri([at(i,h-.12,r),at(i+1,h-.12,r),f.at(u,h-.12,d)],'#252d32','matte');
  }
  f.box(u,base+.21,d,2.6*r,.45,2.6*r,zinc);
}

export function energy(g,b){
  const [east,north,west,south]=b[3][0].map((_,i)=>elevation(g,b[3][0],i));
  const high=b[1]-.32,low=high-7.26;
  hall(g,west,high);
  entrance(g,north);
  // The veil slopes down towards the lawn. It wraps a stepped, flat roof.
  screen(g,north,0,north.L-8.52,5.44,low,high);
  screen(g,north,north.L-8.52,north.L,5.44,high);
  screen(g,south,0,8.52,3.22,high);
  screen(g,south,8.52,south.L,3.22,high,low);
  base(south,0,south.L,3.22);
  for(let i=0;i<21;i++)south.panel(12.55,16.8,-1.2+i*.2,-1.02+i*.2,-.12,zinc);
  for(let i=0;i<3;i++){
    const l=[0,18.62,34.54][i],r=[18.62,34.54,east.L][i],y=[1.38,2.74,5.38][i];
    screen(g,east,l,r,y,low);
    if(i<2)base(east,l,r,y);
    else{
      glazing(east,l,r-.36,-2.66,y,7);
      grille(east,l,r,2.74,y);
      east.jamb(l,-2.66,y,-6.83,0,slab,'concrete');
    }
  }
  east.panel(18.65,22.34,4.26,5.6,.065,joint);
  for(let i=0;i<5;i++)east.panel(18.74+i*.71,19.41+i*.71,4.37,5.5,.09,'#d7ae63','light');
  east.panel(14.39,16.66,-1.4,1.16,-.08,'#77736d');
  east.panel(15.49,15.54,-1.4,1.16,-.055,joint);
  // Use the two distinct survey widths so the roof and step returns meet
  // both ends of the slightly tapered footprint without daylight cracks.
  const front=(x,h)=>north.at(north.L-x,h);
  const rear=(x,h)=>south.at(x*south.L/north.L,h);
  const depths=[0,10.64,22.8,north.L],levels=[14.61,13.28,8.9];
  for(let j=0;j<3;j++){
    const a=depths[j],c=depths[j+1],h=levels[j];
    g.quad([front(a,h),rear(a,h),rear(c,h),front(c,h)],'#838683','metal');
    if(j<2)g.quad([front(c,h),rear(c,h),rear(c,levels[j+1]),front(c,levels[j+1])],zinc,'metal');
  }
  for(const u of [13.14,20.08,27.01])flue(g,west,u,-12.37,13.28,19.72,.48);
  flue(g,west,36.91,-9.38,14.61,19.13,.67);
  west.box(34.12,9.48,-28.3,6.7,1.27,4.96,zinc);
  for(let j=0;j<4;j++)west.box(31.89+j*1.42,10.18,-28.3,1.13,.19,3.61,joint);
}
