import {elevation,lobbyDoors} from './survey-faces.js';

// Woodward Library, Health Sciences Mall. Exterior references:
// https://about.library.ubc.ca/2019/02/11/woodward-library-to-start-space-improvements-on-february-19/
// The map traces the overhanging concrete upper storey, so the brick walls
// stand back from it. Levels were scaled from the south corner photograph to
// the mapped height. The northeast link is hidden from the street.
const concrete='#a3a198',weathered='#85837a',soffit='#77756d',white='#e0e0db',brick='#cdced1',
  aggregate='#8f8d88',seam='#7b7971',dark='#2c3133',metal='#c7cac9';
const level={sill:.2,mid:4.3,spandrel:5.5,band:10.1,rail:11.95,glass:13.5,mass:13.9,pier:15,roof:17.4};
const setback={wall:-1.9,fin:-1.52,band:-.9,rib:-.12,glass:-1.4};
const module=3.05;
const mixed=n=>{const k=Math.imul(n^(n>>>15),0x2c1b3c6d);return ((k^(k>>>12))>>>0)/4294967296};

export function woodward(g,b){
  const ring=b[3][0],o=ring[12],e=ring[13],W=Math.hypot(e[0]-o[0],e[1]-o[1]);
  const c=(e[0]-o[0])/W,s=(e[1]-o[1])/W;
  // U runs up Hospital Lane, V points across it, from the south corner.
  const plan=([u,v])=>[o[0]+c*u-s*v,o[1]+s*u+c*v];
  const local=([x,z])=>[c*(x-o[0])+s*(z-o[1]),c*(z-o[1])-s*(x-o[0])];
  const D=-local(ring[5])[1],[bu,bn]=local(ring[7]),bs=local(ring[8])[1];
  const top=b[1];
  // Sides in order: southeast, northeast, northwest, southwest.
  const block=(u0,u1,v0,v1)=>{
    const r=[[u0,v1],[u1,v1],[u1,v0],[u0,v0]].map(plan);
    return r.map((_,j)=>elevation(g,r,j));
  };
  const lid=(u0,u1,v0,v1,y,col=weathered)=>g.quad([[u0,v1],[u1,v1],[u1,v0],[u0,v0]]
    .map(p=>{const [x,z]=plan(p);return [x,g.base+y,z]}),col,'concrete');
  const coping=(f,y,l=0,r=f.L)=>{
    f.panel(l,r,y-.1,y+.1,.05,metal);f.shelf(l,r,y+.1,-.35,.05,metal);f.panel(l,r,y-.35,y+.1,-.35,metal);
  };

  // Board marked concrete, cast in lifts with open seams and stained edges.
  function cast(f,l,r,y,t,seed){
    f.panel(l,r,y,t,0,concrete,'concrete');
    for(let x=l+module*2;x<r-1;x+=module*2)f.panel(x-.02,x+.02,y,t,.012,seam,'concrete');
    if(t-y>5)f.panel(l,r,y+3.75,y+3.8,.012,seam,'concrete');
    const n=Math.round((r-l)*(t-y)/1.9);
    for(let i=0;i<n;i++){
      const k=seed*977+i*13,w=Math.min(.5+2.1*mixed(k),(r-l)*.7),h=.03+.05*mixed(k+1);
      const u=l+(r-l-w)*mixed(k+2),v=y+.12+(t-y-.35)*mixed(k+3);
      f.panel(u,u+w,v,v+h,.009,mixed(k+4)<.68?weathered:'#b9b7ad','concrete');
    }
  }

  // One run of the facade, from the brick wall out to the concrete mass.
  // Every layer is shortened by its own depth where it turns a corner.
  function run(f,l,r,{left=false,right=false,open=[],seed=1}={}){
    const a=d=>l-(left?d:0),z=d=>r+(right?d:0),w=setback.wall;
    const foot=Math.min(f.grade(a(w),w),f.grade((l+r)/2,w),f.grade(z(w),w))-.5;
    f.panel(a(w+.06),z(w+.06),foot,level.sill-.38,w+.06,aggregate,'concrete');
    f.panel(a(w+.16),z(w+.16),level.sill-.38,level.sill,w+.16,white,'concrete');
    f.shelf(a(w+.16),z(w+.16),level.sill,w-.15,w+.16,white,'concrete');
    f.shelf(a(w+.16),z(w+.16),level.sill-.38,w,w+.16,weathered,'concrete');

    // Brick piers alternate with a white fin between two slots. Corners and
    // the recess on the north side are glazed, with fins close together.
    const fins=[],L=z(w)-a(w),corner=2.7;
    const glazed=[...(left?[[a(w),a(w)+corner]]:[]),...(right?[[z(w)-corner,z(w)]]:[]),...open];
    for(const [p,q] of glazed){
      const n=Math.round((q-p)/.68);for(let i=0;i<=n;i++)fins.push(p+.08+(q-p-.16)*i/n);
    }
    const n=Math.max(1,Math.round(L/module)),gap=L/n;
    for(let i=0;i<=n;i++){
      const x=a(w)+i*gap;
      if(!glazed.some(([p,q])=>x>p-1.2&&x<q+1.2)&&x>a(w)+.3&&x<z(w)-.3)fins.push(x);
    }
    fins.sort((p,q)=>p-q);
    const slots=[];
    const add=(p,q)=>{if(q-p>.05)slots.push([p,q])};
    for(const [p,q] of glazed)add(p,q);
    for(const x of fins)if(!glazed.some(([p,q])=>x>=p&&x<=q))add(Math.max(a(w),x-.59),Math.min(z(w),x+.59));
    slots.sort((p,q)=>p[0]-q[0]);
    let u=a(w);
    for(const [p,q] of slots){
      f.panel(u,p,level.sill,level.band,w,brick,'brick');
      f.jamb(p,level.sill,level.band,w-.3,w,'#a9abae','brick');f.jamb(q,level.sill,level.band,w-.3,w,'#a9abae','brick');
      const k=mixed(Math.round(p*10)+seed*71);
      f.panel(p,q,level.sill,level.mid,w-.28,'#46535a',k<.4?'warmglass':'darkglass');
      f.panel(p,q,level.mid,level.spandrel,w-.14,aggregate,'concrete');
      f.shelf(p,q,level.mid,w-.28,w-.14,soffit,'concrete');
      f.panel(p,q,level.spandrel,level.band,w-.28,'#46535a',k<.7?'warmglass':'darkglass');
      u=q;
    }
    f.panel(u,z(w),level.sill,level.band,w,brick,'brick');
    for(const x of fins){
      const d=setback.fin;
      f.panel(x-.16,x+.16,level.sill,level.band,d,white,'concrete');
      for(const k of [-.16,.16])f.jamb(x+k,level.sill,level.band,w-.28,d,white,'concrete');
    }

    // White balcony front with its row of ribs underneath.
    const d=setback.band;
    f.panel(a(d),z(d),level.band,level.rail,d,white,'concrete');
    f.panel(a(d-.04),z(d-.04),level.band-.05,level.band+.14,d+.03,'#c9c9c4','concrete');
    f.shelf(a(d),z(d),level.band,w,d,'#8d8d88','concrete');
    f.shelf(a(d),z(d),level.rail,w-.4,d,white,'concrete');
    for(let x=a(w)+.3;x<z(w)-.2;x+=.61){
      f.shelf(x-.1,x+.1,level.band-.2,w,d-.1,white,'concrete');
      f.panel(x-.1,x+.1,level.band-.2,level.band,d-.1,white,'concrete');
      f.jamb(x+.1,level.band-.2,level.band,w,d-.1,'#bdbdb8','concrete');
      f.jamb(x-.1,level.band-.2,level.band,w,d-.1,'#bdbdb8','concrete');
    }

    // Raked strip glazing below the overhang, between deep concrete ribs.
    const t=setback.glass,back=w-.4;
    g.quad([f.at(a(0),level.mass,0),f.at(z(0),level.mass,0),f.at(z(t),level.glass,t),f.at(a(t),level.glass,t)],soffit,'concrete');
    const panes=Math.max(2,Math.round((z(t)-a(t))/1.52)),at=(i,y,lift=0)=>{
      const k=(y-level.rail)/(level.glass-level.rail),q=back+(t-back)*k;
      return f.at(a(q)+(z(q)-a(q))*i/panes,y,q+lift);
    };
    for(let i=0;i<panes;i++)
      g.quad([at(i,level.rail),at(i+1,level.rail),at(i+1,level.glass),at(i,level.glass)],'#566a70',
        mixed(seed*53+i)<.5?'warmglass':'darkglass');
    for(let i=0;i<=panes;i++)g.beam(at(i,level.rail,.03),at(i,level.glass,.03),.07,.07,dark,'metal');
    const ribs=Math.round((r-l)/(module*2));
    for(let i=1;i<ribs;i++){
      const x=l+(r-l)*i/ribs,p=setback.rib,y=level.rail-.95;
      const side=[[y+.5,back],[y,d+.1],[y,p],[level.mass+.05,p],[level.mass+.05,back]];
      for(const k of [-.17,.17]){
        g.quad(side.slice(0,4).map(([v,q])=>f.at(x+k,v,q)),concrete,'concrete');
        g.tri([side[0],side[3],side[4]].map(([v,q])=>f.at(x+k,v,q)),concrete,'concrete');
      }
      f.panel(x-.17,x+.17,y,level.mass,p,concrete,'concrete');
      f.shelf(x-.17,x+.17,y,d,p,soffit,'concrete');
    }
  }

  // Main reading floors, 41 by 47 m, under a continuous concrete crown.
  const main=block(0,W,-D,0),[se,ne,nw,sw]=main;
  const pier=(v0,v1,u0)=>{
    block(u0,4,v0,v1).forEach((f,j)=>{
      if(j===1)return;
      const foot=Math.min(f.grade(0),f.grade(f.L))-.5;
      f.panel(0,f.L,foot,level.pier,0,brick,'brick');coping(f,level.pier);
    });
    lid(u0,4,v0,v1,level.pier-.05);
  };
  const south=local(ring[11])[1];
  run(se,0,se.L,{left:true,right:true,seed:1});
  run(nw,0,nw.L,{left:true,right:true,seed:2,open:[[12.4,17.1]]});
  run(sw,0,4.8,{left:true,seed:3});run(sw,D+south,D,{right:true,seed:4});
  run(ne,0,4.9,{left:true,seed:5});run(ne,D-4.7,D,{right:true,seed:6});
  main.forEach((f,j)=>{cast(f,0,f.L,level.mass,level.roof,j+11);coping(f,level.roof)});
  lid(0,W,-D,0,level.roof-.3);
  ne.shelf(4.9,D-4.7,level.mass,-1.9,0,soffit,'concrete');
  ne.panel(4.9,D-4.7,9.5,level.mass,-1.9,brick,'brick');
  pier(-D+4.8,bn,-.25);pier(bs,south,local(ring[10])[0]);

  // Taller block facing Health Sciences Mall, with its rooftop plant.
  const tall=block(bu,bu+14.3,bn,bs);
  run(tall[3],0,tall[3].L,{seed:7});
  // The real library is entered through the centre next door. This doorway
  // marks the playable entrance to the Memorial Room, see room-sites.js. Its
  // porch reaches the mapped edge, where walkers cross into the room.
  {
    const f=tall[3],m=11.65,d=-.15,y=f.grade(m,d)+.03,t=y+2.95,l=m-1.45,q=m+1.45,back=setback.wall;
    lobbyDoors(g,f,m,y,d-.12,white);
    f.panel(l,m-1.15,y-.4,t,d,white,'concrete');f.panel(m+1.15,q,y-.4,t,d,white,'concrete');
    f.panel(l,q,y+2.33,t,d,white,'concrete');f.shelf(l-.15,q+.15,t,back,d+.35,white,'concrete');
    f.panel(l-.15,q+.15,t,t+.18,d+.35,white,'concrete');f.shelf(l-.15,q+.15,t+.18,back,d+.35,metal);
    for(const x of [l,q])f.jamb(x,y-.4,t,back,d,white,'concrete');
    f.shelf(l,q,y-.01,back,d+.9,aggregate,'concrete');
  }
  tall.forEach((f,j)=>{
    cast(f,0,f.L,j===3?level.mass:j===1?level.roof-.35:level.pier-.1,top,j+21);coping(f,top);
  });
  for(const [v,sgn] of [[bn,1],[bs,-1]]){
    // Underside and cheek where the overhang passes the brick piers.
    lid(bu,.2,Math.min(v,v+sgn*.1),Math.max(v,v+sgn*.1),level.mass,soffit);
    const f=tall[v===bn?2:0],near=v===bn?f.L:0,far=near+(v===bn?-1:1)*(1.9-.02);
    f.panel(Math.min(near,far),Math.max(near,far),level.mass,level.pier,0,concrete,'concrete');
  }
  lid(bu,bu+14.3,bn,bs,top-.35);
  const yaw=se.yaw,put=(u,v,y,w,h,d,col,mat='concrete')=>{
    const [x,z]=plan([u,v]);g.box([x,g.base+y+h/2,z],[w,h,d],col,mat,yaw);
  };
  put(5.5,bs-7,top-.35,6.4,1.15,7,'#8d908f','metal');put(5.5,bs-7,top+.8,2.6,.35,2.6,dark,'metal');
  put(5,bn+2.1,top-.35,2.4,1.1,2.4,concrete);
  put(W-5,-9.5,level.roof-.3,4,1.9,3.4,concrete);put(W-4,-D+7,level.roof-.3,2.6,1.5,3,concrete);
  for(const [u,v] of [[18,-34],[22,-28],[31,-35],[27,-9],[17,-7]])put(u,v,level.roof-.3,.9,.55,.9,metal,'metal');

  // Brick stair towers and the low link to the Instructional Resources Centre.
  const [lu,lv]=local(ring[0]),ev=local(ring[14])[1],ew=local(ring[15])[0];
  const nv=local(ring[2])[1],nu=local(ring[2])[0];
  for(const [u0,u1,v0,v1,t] of [[W-2,nu,nv,lv+.02,level.pier],[W-2,ew,local(ring[16])[1]-.02,ev,level.pier],
    [W-2,lu,lv,local(ring[17])[1],9.5]]){
    block(u0,u1,v0,v1).forEach((f,j)=>{
      if(j===3)return;
      f.panel(0,f.L,Math.min(f.grade(0),f.grade(f.L))-.5,t,0,t>10?brick:concrete,t>10?'brick':'concrete');
      coping(f,t);
    });
    lid(u0,u1,v0,v1,t-.05);
  }
}
