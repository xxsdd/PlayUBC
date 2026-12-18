// Exchange Residence, 5955 Student Union Boulevard. Survey-aligned reconstruction.
// Four wings share the elevated terrace. Axes and setbacks follow VBL10370,
// vertical modules and circulation follow the UBC DP15035 reissue (A202,
// A204, A401-A409) and DIALOG's completed-building photographs.
// The drawings predate completion. All street levels are fitted to the game DEM.
import {triangulate} from './exchange-field.js';
const rad=Math.PI/180,deck=100.75;
function frame(x,z,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  const pt=(u,y,v)=>[x+c*u+s*v,y,z-s*u+c*v];
  const sub=(u,v,turn=0)=>{const [x1,,z1]=pt(u,0,v);return frame(x1,z1,angle+turn*rad);};
  const floor=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
  return {pt,sub,floor,angle};
}
const A=frame(-1.6,-178.7,28*rad),B=frame(20.3,-182,16*rad);
const C=frame(32.7,-139,22*rad),D=frame(50.4,-95.7,28*rad);
const layover=[
  [-38.9,[-67.7,-48.3,-26.4,-4.5,17.6,30.4]],
  [-24.3,[-63.8,-43.8,-21.8,.2,21.7,34.7]]
];
const southStair=D.sub(-1.55,66.4,180),westStair=A.sub(-52.8,-1);
const shaded='#454746',zinc='#717673',aluminium='#acb3ad',linen='#ebe7dc';
const block='#b0ab9d',dark='#272f35',glazing='#6b8491';
const darkBrick='#71675f',coal='#4b4a4b',flashing='#494941';
const roomColours=['#86949a','#6c8492','#576978','#8096a3','#4c6373','#637a8d'];
// Only ground-level solids participate in movement. The bus-only lane
// under B must remain open, as must the long drop-off lane by the pool.
function bases(add){
  add(A,-48.9,-.27,1.28,16.95);
  add(A,-48,-41,-.9,1.28);
  add(A,-.3,6.2,.25,10.2);
  add(B,-14.25,-.6,-.03,12.15);
  add(B,-12.44,-.5,-1.91,-.03);
  add(B,-14.25,-.35,27.9,39.12);
  add(B,-12.5,-2.3,39.12,45.15);
  add(C,-15.72,-.6,.07,39.34);
  add(C,-13.6,-2.5,39.34,47.28);
  add(D,-5.55,-.6,0,39.2);
  add(D,-10.8,-1.6,39.2,43.48);
  add(southStair,0,4.1,0,22.92);
  add(westStair,0,3.7,0,23.95);
  for(const [u,points] of layover)for(const v of points)add(D,u-.34,u+.34,v-.39,v+.39);
}
export function residenceObstacles(){
  const solids=[];
  bases((f,l,r,a,b)=>solids.push([f.floor(l,a),f.floor(r,a),f.floor(r,b),f.floor(l,b)]));
  return solids;
}
// Surveyed aspens over the layover are rooted on the roof terrace.
export function residenceTreeY(x,z){
  const u=.882947593*(x-50.4)-.469471563*(z+95.7);
  const v=.469471563*(x-50.4)+.882947593*(z+95.7);
  return u>=-42.35&&u<=-10&&v>=-81&&v<=Math.min(49,u+74.7)?deck:null;
}

export function residence(g,b){
  const box=(f,a,c,lo,hi,z0,z1,color,finish='concrete')=>{
    g.box(f.pt((a+c)/2,(lo+hi)/2,(z0+z1)/2),[c-a,hi-lo,z1-z0],color,finish,f.angle);
  };
  const panel=(f,a,c,lo,hi,z,color,finish='metal')=>{
    g.quad([f.pt(a,lo,z),f.pt(c,lo,z),f.pt(c,hi,z),f.pt(a,hi,z)],color,finish);
  };
  const beam=(f,a,c,w,h,color,finish='steel')=>g.beam(f.pt(...a),f.pt(...c),w,h,color,finish);
  const grade=(f,x,z)=>g.ground(...f.floor(x,z));
  const floor=(f,x0,x1,z0,z1)=>Math.min(grade(f,x0,z0),grade(f,x0,z1),grade(f,x1,z0),grade(f,x1,z1),grade(f,(x0+x1)/2,(z0+z1)/2))-.55;
  const gray='#89908d';
  // Column shoes and pier screens match the shared movement footprints.
  bases((f,x0,x1,z0,z1)=>{
    if(f===southStair||f===westStair)return;
    const pier=x1-x0<1;
    const y=floor(f,x0,x1,z0,z1);
    box(f,x0,x1,y,pier?deck-.8:deck,z0,z1,pier?'#5a5d5e':coal,pier?'concrete':'brick');
    if(!pier)return;
    box(f,x0-.1,x1+.1,y,y+.97,z0-.09,z1+.09,'#3a3c39');
    box(f,x0-.35,x1+.35,deck-1.87,deck-1.02,z0-.24,z1+.24,'#414344');
    for(const h of [1.32,1.65,1.98])box(f,x0-.027,x1+.027,y+h,y+h+.13,z0-.025,z1+.025,'#a58133','metal');
    box(f,x0-.036,x1+.036,96.6,98.4,z0-.035,z1+.035,'#23486d','metal');
  });
  // Concrete podium above the diagonal bus layover. The southeast bevel
  // shares its edge with the driver's building, beside the public bus bays.
  const corners=[[-55.8,-84],[-6,-84],[-6,49],[-23.8,49],[-42.35,32.35],[-42.35,-67.8],[-55.8,-70.2]];
  const top=(p,y)=>D.pt(p[0],y,p[1]);
  for(let i=0;i<corners.length;i++){
    const a=corners[i],c=corners[(i+1)%corners.length];
    const mid=[-27,-21];
    g.tri([top(mid,deck),top(a,deck),top(c,deck)],'#c6beaa','concrete');
    g.tri([top(mid,deck-1.13),top(c,deck-1.13),top(a,deck-1.13)],'#21272b','concrete');
    g.quad([top(a,deck-1.13),top(c,deck-1.13),top(c,deck),top(a,deck)],'#cec8b6','concrete');
    if(i===0||i===1)continue;
    const len=Math.hypot(c[0]-a[0],c[1]-a[1]),angle=Math.atan2(a[1]-c[1],c[0]-a[0])/rad;
    const face=D.sub(a[0],a[1],angle);
    box(face,0,len,deck-1.72,deck+1.2,-.14,.15,'#cdcac2');
    box(face,0,len,deck+1.2,deck+1.27,-.17,.18,zinc,'metal');
    box(face,0,len,deck-1.79,deck-1.71,-.21,.14,'#5b5d60','metal');
    box(face,0,len,deck-1.84,deck-1.24,-.88,-.20,'#343638');
    for(let x=.18;x<len;x+=4.7)box(face,x,x+.016,deck-1.70,deck+1.18,-.155,.16,'#848280');
    for(let x=2.4;x<len;x+=10.8){
      box(face,x-.31,x+.31,deck+.16,deck+.33,.15,.30,gray,'metal');
      box(face,x-.26,x+.26,deck+.13,deck+.16,.19,.30,'#fff2cd','light');
    }
  }
  // North and south skylight edges give way to a deep, permanently
  // sheltered layover. Fit the cast-in-place apron to the DEM triangles.
  const pave=(f,ring,col,y=.122)=>triangulate(g,ring.map(p=>f.floor(...p)),col,'busway',y);
  for(const [l,r,tone] of [[-42.3,-41.2,'#858588'],[-41.2,-39,'#65676c'],[-39,-36.2,'#4d5157'],[-36.2,-6,'#393f45']]){
    const edge=u=>Math.min(48.55,32.35+(u+42.35)*.897);
    pave(D,[[l,-67.8],[r,-67.8],[r,edge(r)],[l,edge(l)]],tone);
  }
  pave(D,[[-55.8,-80.75],[-6,-80.75],[-6,-67.8],[-42.35,-67.8],[-55.8,-70.2]],'#343842');
  for(let v=-66;v<32.4;v+=5.5){
    box(D,-42.2,-7,deck-1.55,deck-1.12,v-.18,v+.18,'#383d41');
    for(const x of [-36,-23]){
      box(D,x-.72,x+.72,deck-1.32,deck-1.12,v+.98,v+1.19,shaded,'metal');
      box(D,x-.68,x+.68,deck-1.35,deck-1.31,v+1,v+1.17,'#fff6e4','light');
      box(D,x-.78,x+.78,deck-1.87,deck-1.82,v+.02,v+.13,'#61656b','metal');
      for(const a of [-.74,.74])box(D,x+a-.02,x+a+.02,deck-1.83,deck-1.54,v+.02,v+.07,zinc,'metal');
    }
  }
  for(const u of [-39.15,-24.65,-11.84])box(D,u-.25,u+.25,deck-1.6,deck-1.12,-71,33,'#282a2f');
  for(const x of [-36,-23])for(const o of [-.56,-.34,-.12,.26,.48])
    box(D,x+o-.067,x+o+.067,deck-1.83,deck-1.7,-66.5,32.55,o>0?'#40484d':'#1c2024','metal');
  for(const v of [-66.2,-56.3,-46.4,-36.5,-26.6,-16.7,-6.8,3.1,13,22.9]){
    const y=deck-1.73;
    beam(D,[-40,y,v],[-24,y,v+7.2],.19,.24,'#31343a');
  }
  box(D,-40,-18,deck,deck+.023,-44,27,'#789444','matte');
  box(D,-41.93,-38.2,deck,deck+.21,-66,27,'#616438','matte');
  box(D,-35,-19,deck,deck+.085,-66,-50,'#ae8562','wood');
  for(let v=-65;v<28;v+=4)box(D,-41.85,-41.5,deck+.19,deck+.67,v,v+3.8,'#83904a','matte');
  for(let v=-65;v<29;v+=15){
    box(D,-37.1,-34.8,deck+.32,deck+.52,v,v+.6,'#93684a','wood');
    for(const x of [-36.9,-35.3])box(D,x,x+.13,deck,deck+.33,v,v+.57,shaded,'steel');
  }

  // Stair guards follow each of the two changes of slope. Exterior only.
  function stairs(f,width,length){
    const y=grade(f,width/2,0)-.045,landing=(length-3*.37-3*14*.4)/2;
    const base=floor(f,0,width,0,length);
    let z=0,h=y;
    for(let j=0;j<3;j++){
      const run=(length-landing*2)/3,step=run/14,rise=(deck-y)/42;
      for(let i=0;i<14;i++){
        const v=z+step*i,t=h+(i+1)*rise;
        box(f,.15,width-.15,base,t,v,v+step,'#e6e4dd');
        box(f,.16,width-.16,t-.03,t+.004,v-.018,v+.033,'#bbb8b0','steel');
        if(i===0)box(f,.16,width-.16,t,t+.004,v+.11,v+.17,'#777771','steel');
      }
      for(const x of [.13,width-.13]){
        const east=f===southStair&&x<1,lip=east?.24:1.14;
        for(const s of [-.12,.12]){
          const u=x+s;
          g.quad([f.pt(u,base,z),f.pt(u,base,z+run),f.pt(u,h+14*rise+lip,z+run),f.pt(u,h+lip,z)],'#d1ccbd','concrete');
        }
        beam(f,[x,h+lip,z],[x,h+14*rise+lip,z+run],.27,.07,'#e3e0d5','concrete');
        if(east){
          for(let i=0;i<4;i++){
            const a=z+run*i/4,c=a+run/4,lo=h+14*rise*i/4,hi=lo+14*rise/4;
            g.quad([f.pt(x,lo+lip,a),f.pt(x,hi+lip,c),f.pt(x,hi+1.11,c),f.pt(x,lo+1.11,a)],'#a4c4cf','poolglass');
            box(f,x-.027,x+.027,lo+lip,lo+1.12,a-.022,a+.023,aluminium,'steel');
          }
          beam(f,[x,h+1.11,z],[x,h+14*rise+1.11,z+run],.054,.049,aluminium);
        }
        const outer=x<1?0:width;
        for(let i=0;i<10;i++){
          const v=z+run*(i+.5)/10;
          box(f,outer-.006,outer+.006,base,h+14*rise*(i+.5)/10+lip-.08,v-.009,v+.009,'#999489');
        }
        const rail=x<1?.39:width-.39;
        beam(f,[rail,h+.89,z],[rail,h+.89+14*rise,z+run],.053,.055,aluminium);
        for(const v of [0,run*.5,run])beam(f,[rail,h+14*rise*v/run,z+v],[rail,h+14*rise*v/run+.89,z+v],.04,.04,zinc);
        if(!j)box(f,x-.12,x+.12,base,h+lip,z-.02,z+.06,'#d5cebb');
        if(f===southStair)for(const t of [.18,.5,.82]){
          const a=z+run*t,b=h+14*rise*t+.83;
          box(f,rail-.036,rail+.036,b,b+.035,a-.17,a+.17,'#ffdda4','light');
        }
      }
      z+=run;h+=14*rise;
      if(j<2){
        box(f,.01,width-.01,base,h,z,z+landing,'#d1ccbd');
        for(const x of [.13,width-.13]){
          const east=f===southStair&&x<1,rail=x<1?.39:width-.39;
          box(f,x-.12,x+.12,h,h+(east?.24:1.14),z,z+landing,'#d1ccbd');
          if(east){
            g.quad([f.pt(x,h+.24,z),f.pt(x,h+.24,z+landing),f.pt(x,h+1.11,z+landing),f.pt(x,h+1.11,z)],'#a4c4cf','poolglass');
            beam(f,[x,h+1.11,z],[x,h+1.11,z+landing],.054,.049,aluminium);
          }
          beam(f,[rail,h+.89,z],[rail,h+.89,z+landing],.053,.055,aluminium);
        }
        z+=landing;
      }
    }
  }
  stairs(southStair,4.1,22.92);
  stairs(westStair,3.7,23.95);
  // Narrow planting bed alongside the east glass balustrade and fine
  // vertically ribbed wall of the stair core, visible on Wesbrook Mall.
  const south=southStair;
  for(let i=0;i<54;i++){
    const z=.34+i*.417,y=grade(south,-.39,z)+.11;
    box(south,-.76,0,y-.19,y+.015,z-.21,z+.21,'#674636','matte');
    box(south,-.71,-.05,y+.015,y+.23+.078*Math.sin(i*73),z-.207,z+.207,i%4?'#6a5539':'#6a6a3f','matte');
  }
  box(D,-10.79,-5.65,92.9,deck-.58,43.48,43.55,'#94918b');
  box(D,-10.89,-10.80,92.9,deck-.62,39.2,43.53,'#76736d');
  for(let i=0;i<18;i++)box(D,-10.76+i*.28,-10.735+i*.28,92.95,deck-.68,43.55,43.573,'#706e68');
  // Leave the landing flush and visually connected to the terrace.
  box(D,-5.67,-1.52,deck-.39,deck,42.37,43.51,'#d3cfc6');

  function pane(f,x0,x1,y0,y1,z,id,warm=false){
    const q=Math.abs(Math.imul(1866803979,id+3859))>>>0;
    const tint=roomColours[(q>>>6)%roomColours.length];
    panel(f,x0,x1,y0,y1,z,tint,warm||q%9<3?'warmglass':'glass');
  }
  // Projecting masonry piers separate recessed residential windows. The
  // spandrels and the extra mullion in each double bay are independent.
  function street(f,span,levels,seams,seed){
    const roof=deck+levels*2.8,count=seams.length,total=seams.reduce((a,b)=>a+b,0);
    const sill=y=>deck+y*2.8;
    const edge=.28,p=(span-edge*2)/total;
    box(f,0,span,deck-.03,roof,-.26,-.012,'#403f3e','metal');
    let cursor=edge;
    const bands=levels===5?[0,1,4]:Array.from({length:Math.floor((levels-1)/2)+1},(_,i)=>i?i*2-1:0).concat(levels-1);
    for(let i=0;i<count;i++){
      const type=seams[i],w=type*p;
      const cut=type===3.6||type===3.3;
      const a=cursor+(cut?.07:p*.48),c=cursor+w-(cut?.07:p*.48);
      const splitter=c-a>1.24,mid=(a+c)/2;
      const wall=i%4===2?'#e4e0d7':linen;
      if(!cut){
        box(f,cursor,a,deck,roof-1.94,-.07,.176,wall,'brick');
        box(f,c,cursor+w,deck,roof-1.94,-.07,.176,wall,'brick');
      }
      box(f,a-.027,a+.028,deck,roof-1.94,-.015,.041,dark,'steel');
      box(f,c-.028,c+.027,deck,roof-1.94,-.015,.041,dark,'steel');
      if(splitter)box(f,mid-.026,mid+.026,deck,roof-.07,-.02,.045,dark,'steel');
      for(let j=0;j<levels;j++){
        const y=sill(j),t=j===levels-1;
        const panelBase=y+(t?.25:.77),z=.012;
        pane(f,a,c,panelBase,y+2.55,z,seed+i*197+j*2911,cut&&j%3===1);
        if(!t){
          panel(f,a,c,y+.025,panelBase-.02,.008,cut?'#c1ced3':(i%5===2?'#775f52':'#64584f'));
          if(splitter)panel(f,mid,c,y+1.12,y+1.168,.03,flashing);
          if(cut)box(f,a,c,y+.1,y+.34,.02,.115,'#b0bbbd','metal');
        }
        panel(f,a,c,panelBase-.04,panelBase,.023,dark);
        panel(f,a,c,y+2.55,y+2.65,.023,dark);
      }
      if(cut)box(f,a,c,roof-2.71,roof-1.94,.009,.04,gray,'metal');
      else for(const level of new Set(bands)){
        const y=sill(level);
        box(f,a,c,y-.04,y+(level===levels-1?.86:.48),-.024,.175,wall,'brick');
      }
      const num=Math.max(1,Math.round(w/1.24));
      for(let q=0;q<num;q++){
        const left=cursor+w*q/num;
        panel(f,left,left+w/num-.045,roof-1.94,roof-.22,.054,glazing,'glass');
        box(f,left-.039,left+.01,roof-1.94,roof-.1,.056,.12,dark,'steel');
      }
      cursor+=w;
    }
    for(const a of [0,span-edge])box(f,a,a+edge,deck,roof-1.93,0,.19,linen,'brick');
    box(f,-.33,span+.33,roof-.22,roof,-.26,1.22,block);
    box(f,-.35,span+.35,roof,roof+.10,-.30,1.24,aluminium,'metal');
    box(f,0,span,roof-1.97,roof-1.91,.117,.25,flashing,'metal');
    for(let i=0;i<span;i+=3.6)box(f,i,i+.052,roof+.1,roof+.99,-.045,.008,shaded,'metal');
    box(f,0,span,roof+.96,roof+1.02,-.041,.026,shaded,'metal');
  }
  const Bwindows=[2.93,2.93,3.6,2.93,1.74,1.74,2.93,2.93,1.74,1.74,2.93,3.6];
  const ACwindows=[2.96,1.72,1.72,2.96,3.3,1.72,2.96,2.96,1.72,2.96,1.72,2.96,2.96,3.3,2.96,1.72,2.96];
  const Dwindows=[1.8,2.9,2.9,2.9,1.8,1.8,2.9,2.9,1.8,2.9,1.8,2.9,2.9,1.8,2.9,2.9];
  function headhouse(f,y,depth,length){
    // Mechanical screens above the penthouse retain the stepped silhouette.
    box(f,0,length,y,y+2.58,0,depth,'#888981','metal');
    for(const z of [-.04,depth+.04]){
      box(f,.14,length-.14,y+.31,y+2.42,z-.03,z+.03,'#333536','metal');
      for(let i=0;i<15;i++)box(f,.12,length-.12,y+.4+i*.133,y+.448+i*.133,z-.058,z+.064,gray,'metal');
    }
    box(f,-.1,length+.1,y+2.58,y+2.68,-.1,depth+.1,'#93968b','metal');
    for(let x=1;x<length-1;x+=3.7)box(f,x,x+.9,y+2.65,y+3.16,depth/2-.45,depth/2+.44,'#6c7270','metal');
  }
  function curtain(f,span,bottom,top,across,rows,lit=false){
    box(f,0,span,bottom,top,-.14,-.005,'#323a42','metal');
    for(let i=0;i<across;i++){
      const x=i*span/across;
      for(let j=0;j<rows;j++){
        const y=bottom+j*(top-bottom)/rows;
        pane(f,x+.03,x+span/across-.03,y+.04,y+(top-bottom)/rows-.04,0,2005+i*83+j*337,lit);
      }
    }
    for(let i=0;i<=across;i++){
      const x=i*span/across;
      box(f,x-.037,x+.037,bottom,top,.001,.11,dark,'steel');
    }
    for(let j=0;j<=rows;j++){
      const y=bottom+j*(top-bottom)/rows;
      box(f,0,span,y-.047,y+.047,.001,.117,shaded,'steel');
    }
  }
  // Use one sill level for all sides of each stepped entrance. The north
  // corner rises by >50 cm over a single frontage. Sample both the wall
  // and its projecting trim, including the 0.12 m apron and bottom rail.
  function plinth(sides){
    let high=-Infinity;
    for(const [f,w] of sides){
      const n=Math.ceil(w/.4);
      for(let i=0;i<=n;i++)for(const z of [0,.14])high=Math.max(high,grade(f,w*i/n,z));
    }
    const sill=high+.185;
    for(const [f,w] of sides)box(f,0,w,floor(f,0,w,-.13,.14),sill-.018,-.13,.14,'#a49f96');
    return sill;
  }
  function glazedLink(f,l,r,a,b,levels){
    const roof=deck+levels*2.8-.13;
    box(f,l,r,deck-.05,roof,a,b,gray,'metal');
    const w=b-a;
    for(const side of [f.sub(r,b,90),f.sub(l,a,-90)]){
      curtain(side,w,deck,roof,Math.round(w/1.6),levels);
      for(let j=1;j<=levels;j++)box(side,0,w,deck+2.8*j-.32,deck+2.8*j-.17,.07,.23,aluminium,'metal');
    }
  }
  function cap(f,w,d,levels){
    // White return, a narrow stair window, projecting concrete elevator spine.
    const h=deck+levels*2.8;
    box(f,0,w,deck,h,-.25,0,'#dfdfd7','stone');
    curtain(f.sub(.25,.015),w*.46,h-2.01,h-.25,8,1);
    box(f,-.22,w*.48,h-.25,h+.035,-.31,.79,aluminium,'metal');
    box(f,w*.52,w*.88,deck-.32,h+3.14,-d,.52,'#bab6a9');
    box(f,w*.51,w*.89,h+3.13,h+3.24,-d-.11,.56,zinc,'metal');
    for(const k of [.495,.788]){
      const left=w*k;
      curtain(f.sub(left,.546),w*.098,deck-.2,h,2,levels*2);
      box(f,left-.085,left+w*.098+.085,h-.06,h+.085,.48,1.06,'#d4d1c5');
    }
    for(let j=1;j<levels;j++)panel(f,w*.592,w*.789,deck+2.8*j-.015,deck+2.8*j+.017,.53,'#8d8982');
  }

  // Student Union Boulevard wing A and the narrow, west-facing main entry.
  const roofA=deck+22.4;
  box(A,-48.85,-.08,deck-.13,roofA,.03,17.37,'#cdc8be','stone');
  street(A.sub(-2,0,180),41.2,8,ACwindows,454);
  street(A.sub(-43,17.4),40.8,8,ACwindows,1554);
  box(A,-48.93,-43,deck-.08,roofA+2.95,.04,9.62,'#ada99e');
  box(A,-48.99,-42.9,roofA+2.95,roofA+3.04,-.04,9.73,shaded,'steel');
  curtain(A.sub(-44.65,-.021,180),2.4,deck-.2,roofA,2,16);
  const stairWindow=A.sub(-48.96,1.93,-90);
  curtain(stairWindow,2.02,plinth([[stairWindow,2.02]]),roofA,2,21);
  curtain(A.sub(-48.96,6.16,-90),5.31,deck,roofA,4,8);
  headhouse(A.sub(-38,4.3),roofA,7.8,17);
  // Wesbrook Mall tower B with a dark masonry corner wrapped by glass.
  const roofB=deck+33.6;
  box(B,-14.36,-.045,deck-.14,roofB,0,39.15,'#dddcd4','stone');
  street(B.sub(0,39.15,90),32.15,12,Bwindows,2936);
  street(B.sub(-14.38,7,-90),31.7,12,Bwindows,868);
  box(B,-14.45,.04,deck-.45,roofB+3.37,-.18,7,coal,'brick');
  box(B,-14.57,.1,roofB+3.37,roofB+3.5,-.29,7.1,flashing,'metal');
  const north=B.sub(.05,-.26,180);
  curtain(north,4.1,deck,roofB+.38,3,12);
  curtain(B.sub(.12,4.04,90),4.27,deck,roofB+.38,3,12);
  for(const f of [north,B.sub(.12,4.04,90)]){
    for(let j=0;j<12;j++)box(f,0,4.1,deck+j*2.8-.24,deck+j*2.8+.48,.11,.16,coal,'metal');
    box(f,-.17,4.35,roofB+.06,roofB+.27,-.06,.92,aluminium,'metal');
  }
  for(let j=0;j<12;j++){
    for(let i=0;i<4;i++){
      const a=7.06+i*1.8,y=deck+j*2.8+.47;
      panel(north,a-.089,a+.91,y-.1,y+2.17,.006,dark);
      pane(north,a,a+.82,y,y+2.06,.018,8091+j*23+i);
      panel(north,a,a+.82,y+.56,y+.62,.028,dark);
      box(north,a-.104,a+.94,y-.065,y+.01,.042,.17,zinc,'steel');
    }
    if(j%2===1)box(north,4.18,14.43,deck+j*2.8-.027,deck+j*2.8+.021,.004,.064,flashing,'metal');
  }
  headhouse(B.sub(-11,21),roofB,17,8);
  glazedLink(B,-12.54,-1.69,39.13,46.24,8);
  glazedLink(A,-.56,7.82,3.2,10.45,8);
  curtain(A.sub(5.94,1.07,180),6.2,deck-.12,roofA,5,8);
  // The eight-storey central wing and five-storey southern wing.
  box(C,-16.03,-.03,deck-.12,roofA,.02,39.27,'#d3d1cb','stone');
  street(C.sub(0,39.29,90),39.29,8,ACwindows,837);
  street(C.sub(-16.04,0,-90),39.28,8,ACwindows,1538);
  headhouse(C.sub(-11.86,3.5),roofA,16,8.1);
  curtain(C.sub(-16.04,39.31),3.68,deck,roofA,3,8);
  glazedLink(C,-13.69,-2.18,39.27,47.72,5);
  box(C,-13.69,-2.18,deck+14,roofA+.13,39.27,43.52,coal,'brick');
  const roofD=deck+14;
  box(D,-16.12,-.015,deck-.07,roofD,.02,39.33,'#d3d2cf','stone');
  street(D.sub(0,39.36,90),39.35,5,Dwindows,4664);
  street(D.sub(-16.15,0,-90),39.32,5,Dwindows,7874);
  cap(D.sub(-16.12,42.29),14.58,5.79,5);
  box(D,-16.12,-1.55,deck-.12,roofD,39.32,42.28,'#d7d6cd','concrete');
  headhouse(D.sub(-12.2,22),roofD,15,8);

  function townhouses(f,w,n,seed){
    const l=w/n;
    const doors=['#a03935','#426882','#7a7745','#af7427','#515965','#693f59'];
    box(f,-.06,w+.06,deck-.38,deck+.25,-1.4,.75,'#aaa59a');
    box(f,-.06,w+.06,deck+.22,deck+.32,.70,.81,shaded,'metal');
    for(let j=0;j<n;j++){
      const x=j*l,q=f.sub(x,0),y=grade(q,l*.5,0);
      const base=y-.53,first=y+3.08;
      box(q,0,l,base,deck-.38,-.58,-.046,darkBrick,'brick');
      box(q,0,.32,base,deck-.36,-1.43,.75,'#b9b3a4');
      box(q,.58,1.98,y-.19,y+2.49,-.08,.07,dark,'metal');
      box(q,.68,1.86,y-.18,y+2.34,.04,.10,doors[(j+seed)%doors.length],'metal');
      box(q,.61,1.98,y+2.49,y+2.76,.044,.08,glazing,'glass');
      box(q,1.62,1.72,y+.88,y+1.18,.095,.19,aluminium,'steel');
      box(q,.57,2.02,y+2.79,y+2.88,-.01,.45,zinc,'metal');
      box(q,.71,1.86,y+2.76,y+2.8,.19,.28,'#ffe6ac','light');
      box(q,.42,2.07,y-.36,y+.11,-.2,.64,block);
      const a=l*.44,c=l-.43;
      curtain(q.sub(a,.02),c-a,y+.43,y+2.76,3,1);
      curtain(q.sub(a,.02),c-a,first+.33,deck-.59,3,1);
      curtain(q.sub(.83,.02),.96,first+1.02,deck-.61,1,1);
      box(q,.39,l-.24,first-.12,first+.14,-.03,.143,'#6f6860','metal');
      box(q,a-.12,c+.12,y-.2,y+.38,.14,.78,'#999289');
      for(let k=0;k<5;k++){
        const u=a+(k+.5)*(c-a)/5;
        box(q,u-.25,u+.25,y+.35,y+.56+.14*Math.sin(2*k+j),.21,.7,k%2?'#606432':'#556339','matte');
      }
    }
    box(f,w-.29,w,grade(f,w,0)-.66,deck-.33,-1.43,.74,'#b9b3a4');
  }
  townhouses(A.sub(-1,1.14,180),39.88,6,3);
  townhouses(B.sub(-.29,39.09,90),11.19,2,0);
  townhouses(C.sub(-.52,39.21,90),37.6,6,2);
  townhouses(D.sub(-.52,31.89,90),31.6,4,0);
  const lobby=A.sub(-41,-.97,180),lobbyReturn=A.sub(-48.06,-.92,-90);
  const threshold=plinth([[lobby,6.9],[lobbyReturn,3.1]]);
  curtain(lobby,6.9,threshold,99.03,5,3,true);
  curtain(lobbyReturn,3.1,threshold,99.03,3,3,true);
  box(lobby,-.08,7,99,100.48,-.52,.28,coal,'brick');
  box(lobby,-.16,7.2,95.2,95.44,-.04,1.78,'#7b756e','metal');
  box(lobby,2.56,6.15,threshold-.02,95.21,.07,.19,dark,'metal');
  for(let i=0;i<2;i++)box(lobby,2.47,6.24,threshold-.66,threshold-.024-i*.151,.16+i*.39,.55+i*.39,block);
  for(const x of [2.68,4.38]){
    panel(lobby,x,x+1.6,threshold+.074,94.99,.2,glazing,'warmglass');
    box(lobby,x+.7,x+.76,93.1,93.8,.215,.32,aluminium,'metal');
  }
  g.sign('EXCHANGE RESIDENCE',lobby.pt(3.52,95.91,.26),5.9,.66,lobby.angle,'#f1eeec','#304048');
  // Glass cube and recessed corner windows above the bus portal.
  box(B,-15.1,.44,deck-1.08,deck+.15,-2.18,9.94,'#545353','brick');
  const northern=[[B.sub(-.58,9.02,90),10.88,7],[B.sub(-.54,-1.935,180),9.91,7],[B.sub(-.49,.02,90),1.94,2]];
  const northSill=plinth(northern);
  for(const [f,w,n] of northern)curtain(f,w,northSill,deck-1.07,n,4,true);
  box(B,-12.44,-10.43,93.08,deck-1.05,-1.9,.27,coal,'brick');
  box(B,-10.62,-.5,93.26,94.21,-1.91,.02,block);
  box(B,-10.62,-.5,deck-1.36,deck-1.06,-2.05,-1.89,shaded,'metal');
  // Wesbrook vehicle entrance. Local +Z faces the street. The passage
  // between the two ground-floor footprints is 15.75 m wide. Its ceiling
  // steps down to the layover slab where the two grids meet at 12 degrees.
  const portal=B.sub(-.34,27.9,90),head=deck-.24;
  const concrete='#e1ded6',shadow='#252b31',ink='#182123';
  box(portal,-1.05,20.02,head,deck+.83,-.26,.90,concrete);
  box(portal,-1.10,20.06,deck+.83,deck+.93,-.13,.94,'#626361','metal');
  box(portal,-1.05,0,93.6,head,-.29,.9,concrete);
  box(portal,18.92,20.02,93.6,head,-.29,.90,concrete);
  box(portal,0,15.76,head-.07,deck-.11,-14.14,-.19,'#393b3e');
  box(portal,0,15.76,deck-1.13,deck-.11,-18.04,-14.14,shadow);
  box(portal,.01,15.74,head-.38,head,-.38,.045,'#7c7c78');
  box(portal,.01,15.74,head-.13,head-.064,-3.78,-.38,'#888680');
  // Matte blue cassette cladding wraps the services core and continues
  // along the rear of the Student Union Boulevard wing. Dark joints,
  // different step heights and the intake grilles are visible from outside.
  const frontBlues=['#2a4579','#295394','#1366bf','#1182d4','#27a0ec'];
  const innerBlues=['#182846','#1e3258','#204375','#20568c','#2d6898'];
  const deepBlues=['#12182b','#19233d','#202d47','#202f4b','#263853'];
  function lining(f,len,bottom,top,n,colours){
    const step=len/n;
    panel(f,0,len,bottom,top,.002,'#111c2a');
    for(let j=0;j<n;j++){
      const left=j*step,tones=colours(j);
      for(let k=0;k<5;k++){
        const lo=k===0?bottom:top-6.12+k*.94;
        const hi=k===4?top:top-6.12+(k+1)*.94;
        panel(f,left+.009,left+step-.009,lo+.012,hi-.010,.018,tones[k]);
      }
    }
  }
  const returnWall=portal.sub(15.75,.28);
  box(returnWall,0,3.17,93.56,head,-.68,-.001,shadow);
  lining(returnWall,3.17,93.56,head,2,()=>frontBlues);
  const right=portal.sub(15.746,-13.94,-90);
  lining(right,14.22,93.22,head-.08,10,i=>i<6?deepBlues:innerBlues);
  lining(A.sub(-48.89,16.965),48.62,90.9,deck-1.145,39,i=>i>29?deepBlues:i%3?innerBlues:frontBlues);
  const left=portal.sub(.004,.06,90);
  for(const [a,c,tint] of [[0,1.25,'#b9b6ae'],[1.25,2.86,'#878480'],[2.86,5.12,'#5a5859'],[5.12,14.03,'#2a2b2d']])
    panel(left,a,c,93.21,head-.08,.012,tint,'concrete');
  for(const y of [96.97,100.12]){
    box(returnWall,.85,1.76,y-.32,y+.32,.023,.09,'#adadab','metal');
    panel(returnWall,.93,1.68,y-.25,y+.25,.097,'#181c20');
    for(let i=0;i<4;i++)box(returnWall,.93,1.68,y-.20+i*.12,y-.16+i*.12,.1,.148,gray,'metal');
  }
  box(returnWall,1.75,2.81,94.95,95.21,.02,.11,aluminium,'metal');
  for(const u of [1.94,2.28,2.62]){
    box(returnWall,u-.066,u+.066,95.015,95.14,.11,.2,shaded,'steel');
    box(returnWall,u-.047,u+.047,95.035,95.12,.2,.24,aluminium,'steel');
  }
  for(const [f,u,w,h] of [[right,13.24,.55,.72],[left,.76,.24,.32]]){
    box(f,u-w/2,u+w/2,95.37-h/2,95.37+h/2,.025,.21,'#b8292e','metal');
    box(f,u+w*.29,u+w*.41,95.28,95.42,.21,.255,aluminium,'steel');
    panel(f,u-w*.36,u+w*.36,95.37+h*.25,95.37+h*.37,.218,linen);
  }
  // Cable trays, returns, ventilation ducts and the two downlight rows.
  for(const [x,w] of [[.91,.29],[3.62,.056],[8.35,.11],[8.68,.16],[9.12,.26],[10.6,.084],[11,.11],[11.34,.154],[13.82,.42],[14.41,.52]]){
    const y=head-.28+w*.06;
    box(portal,x-w/2,x+w/2,y-.11,y-.015,-13.97,-.96,w>.38?'#333535':'#1b2024','metal');
    box(portal,x-w/2,x+w/2,y-.11,head-.06,-1.06,-.95,shaded,'steel');
  }
  for(let i=0;i<7;i++){
    const z=-1.35-1.95*i;
    for(const x of [1.7,9.75,13.9]){
      box(portal,x-1.24,x+1.25,head-.45,head-.39,z,z+.079,'#2e3133','steel');
      for(const d of [-1.2,1.2])box(portal,x+d-.016,x+d+.016,head-.45,head-.075,z,z+.034,gray,'steel');
    }
  }
  box(portal,4.66,5.87,head-.78,head-.07,-13.95,-7.17,'#282729','metal');
  for(let i=0;i<10;i++){
    const z=-1.69-2.93*i,low=i<5?head-.56:deck-1.41;
    for(const x of [3.68,11.18]){
      box(portal,x-.034,x+.034,low,low+.49,z-.03,z+.03,shaded,'metal');
      box(portal,x-.22,x+.22,low-.09,low,z-.17,z+.17,dark,'metal');
      box(portal,x-.193,x+.193,low-.126,low-.09,z-.153,z+.153,'#ffefc5','light');
    }
  }
  // Painted edge lines and the inward arrow terminate before the turn.
  // The apron rides above the terrain texture. No kerb crosses the lane.
  const slabs=[[-18,-11,'#242830','#333741'],[-11,-6,'#292e35','#42474e'],[-6,-3,'#30343a','#676970'],[-3,-1.3,'#404449','#939398'],[-1.3,.95,'#53575b','#b9b8b6']];
  for(const [z0,z1,lane,walk] of slabs){
    for(const [a,c,color] of [[0,2.05,walk],[2.05,13.94,lane],[13.94,15.75,walk]])
      pave(portal,[[a,z0],[c,z0],[c,z1],[a,z1]],color,.139);
    for(const x of [2.05,13.80])
      pave(portal,[[x,z0],[x+.14,z0],[x+.14,z1],[x,z1]],z1> -3?'#dad9ce':'#706f70',.15);
  }
  pave(portal,[[7.87,.79],[8.17,.79],[8.17,-.87],[7.87,-.87]],'#e7e5d6',.152);
  pave(portal,[[7.45,-.86],[8.02,-1.9],[8.59,-.86]],'#c1c0b9',.152);
  // Flush sidewalk, cycle crossing and the breaks in its white edge line.
  const apron=(l,r,z,Z,c,y)=>pave(portal,[[l,z],[r,z],[r,Z],[l,Z]],c,y);
  apron(-11,28,1.01,4.8,'#c3c2bb',.119);
  apron(1.95,14.16,1.01,4.8,'#cfcfc9',.13);
  apron(-11,28,4.83,6.47,'#479b77',.134);
  for(const z of [4.83,6.35])for(let u=-11;u<28;u+=2)
    apron(u,u+(u>0&&u<16?1.06:1.99),z,z+.12,'#f0ede6',.147);
  for(let u=-11;u<28;u+=2.32)apron(u,u+.016,1.01,4.8,'#969693',.145);
  // The right-hand white placard reads MAXIMUM 15 km/h in the photograph.
  for(const x of [1.86,14.12]){
    const y=grade(portal,x,.49)+.14,tall=x>8;
    const board=portal.sub(x,.49);
    box(board,-.036,.036,y-.15,y+(tall?4:3.56),-.066,.015,aluminium,'steel');
    box(board,-.385,.385,y+2.28,y+3.49,.024,.084,dark,'metal');
    panel(board,-.363,.363,y+2.30,y+3.47,.091,'#fbfaf2');
    const circle=a=>board.pt(.324*Math.cos(a),y+3.105+.324*Math.sin(a),.103);
    for(let k=0;k<20;k++)g.tri([board.pt(0,y+3.105,.103),circle(k*.1*Math.PI),circle((k+1)*.1*Math.PI)],'#ce1727','matte');
    panel(board,-.287,.287,y+3.04,y+3.17,.116,'#ffffff');
    const label=(s,h,w,t,bg='#fbfaf2')=>g.sign(s,board.pt(0,y+h,.127),w,t,board.angle,ink,bg);
    label('EXCEPT',2.654,.65,.212);
    label('BUSES',2.43,.61,.22);
    g.quad([[0,1.36],[.31,1.78],[0,2.2],[-.31,1.78]].map(([u,h])=>board.pt(u,y+h,.082)),'#f8ad18','metal');
    panel(board,-.112,.112,y+1.717,y+1.842,.096,'#2f3133');
    if(tall){
      box(board,-.397,.397,y+3.49,y+4.42,.023,.089,dark,'metal');
      panel(board,-.376,.376,y+3.51,y+4.4,.098,'#fbfaf2');
      label('MAXIMUM',4.296,.68,.173);
      label('15',3.948,.57,.51);
      label('km/h',3.62,.58,.18);
    }
  }
  const southLobby=D.sub(-.55,39.2,90);
  curtain(southLobby,6.95,plinth([[southLobby,6.95]]),deck-.73,5,3,true);
  box(D,-.83,.65,deck-.76,deck-.58,32.1,39.37,'#877b68','wood');
  box(D,-1.71,-.42,deck-.8,deck+1.18,39.37,44.37,block);
  for(const p of [A.sub(-41.4,-.07,180),B.sub(-12.24,-.04,180),C.sub(-.57,39,90)]){
    const y=grade(p,0,0);
    box(p,-.09,.09,y-.24,y+2.11,.47,.65,'#314950','metal');
    box(p,-.2,.21,y+1.46,y+1.54,.35,.74,'#ffdfa2','light');
  }
}

