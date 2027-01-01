import {elevation,ribbon,lobbyDoors} from './survey-faces.js';

// Brock Commons Tallwood House. The surveyed long elevations have different
// bay sequences. Positions are fractions of the face, not metres in world XY.
const aluminium='#c9ccc8';
const charcoal='#343b46',recess='#202734',frame='#29313a',sill='#717d88';
// The laminate reads as one even colour in the photographs; neighbouring
// boards differ only slightly.
const timber=['#e2bf93','#dfbc91','#e0ba8d','#e3c197'];
const south=[[.025,.049],[.102,.026],[.188,.026],[.347,.024],[.391,.026],
  [.475,.026],[.531,.026],[.615,.026],[.806,.025],[.896,.026],[.971,.052]];
const north=[.026,.103,.188,.245,.331,.387,.472,.528,.614,.67,.756,.812,.898,.974]
  .map((u,i)=>[u,i===0||i===13?.049:.027]);
const narrow=[[.047,.077],[.619,.272],[.955,.074]];

function shaft(f,l,r,top,bottom,rise,pale){
  // The fronts sit about .84 m and .12 m proud of the .128 m cladding.
  const d=pale?.97:.248,skin=pale?'concrete':'metal';
  const wall=pale?'#bcb6b0':'#55555a',flat=pale?'#837c74':'#292932';
  f.box((l+r)/2,top/2,d*.5-.12,r-l,top,d+.24,wall,skin);
  f.box((l+r)/2,top+.063,d*.5-.11,r-l+.09,.135,d+.36,flat);
  const center=l+(r-l)*(pale?.29:.69);
  for(let i=0;i<17;i++){
    const y=bottom+i*rise;
    f.panel(l,r,y,y+.054,d+.012,flat);
    f.panel(center-.185,center+.185,y+.27,y+rise-.57,d+.019,frame);
    f.panel(center-.143,center+.143,y+.33,y+rise-.65,d+.03,'#617989',i%3?'darkglass':'warmglass');
  }
}

function cladding(f,bays,deck,top,step,sash){
  const L=f.L;
  f.panel(0,L,deck,top,0,charcoal);
  // Long continuous reveals and floor breaks; each storey shares a head
  // flashing. Keep glass, opaque spandrels and wood-grain HPL distinct.
  let prev=0;
  for(let n=0;n<=bays.length;n++){
    const [u,w]=bays[n]??[1,0],a=(u-w/2)*L,b=(u+w/2)*L;
    const span=a-prev;
    if(span>.24){
      const count=Math.ceil(span/2.9);
      for(let k=0;k<count;k++){
        const x=prev+span*k/count;
        f.panel(x+.022,x+span/count-.022,deck,top,.128,timber[(n*3+k)%4],'wood');
      }
      // Three boards fill each storey between the dark floor flashings.
      for(let i=0;i<17;i++)for(const k of [1,2]){
        const y=deck+step*(i+k/3);
        f.panel(prev+.02,a-.02,y-.008,y+.008,.1335,'#8d7357');
      }
      f.jamb(prev,deck,top,0,.13,frame);
      f.jamb(a,deck,top,0,.13,frame);
    }
    prev=b;
    if(n===bays.length)break;
    // Connected panes wrap around the corners and flank discrete blind panels.
    const wide=b-a>2.35;
    for(let i=0;i<17;i++){
      const y=deck+step*i+.36,t=y+step*.742;
      const k=(n*7+i*13+Math.floor(i/3))%19;
      f.panel(a,b,y-.052,t+.047,.027,recess);
      f.panel(a+.06,b-.06,y,t,.045,k<7?'#7b99a9':'#90acb6',k<15?'glass':'darkglass');
      // Both long faces keep the opening sash on one side for their whole
      // length: left along Walter Gage Road, right along the parkade.
      const left=sash?sash<0:n<bays.length/2;
      const split=a+(b-a)*(left?.35:.65),rail=y+(t-y)*.33;
      f.panel(split-.028,split+.028,y,t,.071,frame);
      f.panel(left?a+.06:split,left?split:b-.06,rail,rail+.055,.074,frame);
      if(wide)f.panel(a+(b-a)*.49,a+(b-a)*.51,y,t,.078,frame);
      f.shelf(a,b,y,.046,.137,sill);
    }
  }
  for(let i=0;i<17;i++){
    const y=deck+step*i;
    f.panel(0,L,y,y+.064,.141,recess);
  }
  f.box(L/2,deck-.17,.033,L+.1,.34,.29,charcoal);
  f.panel(0,L,top,top+.26,0,recess);
  for(let i=1;i<L/2;i++)f.panel(i*2-.04,i*2+.04,top,top+.27,.04,sill);
}

function podium(g,f,deck,front){
  // The door stands between two window bays, .4 m right of the nearer one.
  const m=f.L*(front?.677:.5),top=deck-.343;
  const low=f.grade(m,.4)+.13;
  const entry=front&&low<top-2.6;
  const base=entry?low:Math.min(-.02,low);
  const cut=entry?2.2:0,canopy=Math.min(top-.45,low+3.55);
  f.panel(0,f.L,-2.36,base+.17,.017,'#968c81','concrete');
  f.panel(0,f.L,base-.2,top,.015,frame);
  for(const [l,r] of [[0,m-cut],[m+cut,f.L]]){
    ribbon(f,l,r,base+.17,top-.03,.08,1.79,Math.round(l));
    f.box((l+r)/2,base+.49,.115,r-l,.062,.08,sill);
    // The street front has slim aluminium posts; the other sides keep piers.
    if(entry)for(let u=m+(l?4.55:-4.55);u>l+.2&&u<r-.2;u+=l?4.55:-4.55){
      const head=Math.abs(u-m)<6.3?canopy:top;
      f.box(u,(base+head)*.5,.2,.1,head-base,.14,aluminium);
    }
    else for(let u=l+2.85;u<r-.25;u+=5.72)f.box(u,(base+top)*.5,.127,.41,top-base,.35,'#afa899','concrete');
  }
  if(!entry)return;
  for(const k of [-1,1]){
    // White glazed panels flank the vestibule, not masonry piers.
    f.box(m+2.56*k,(low+canopy)*.5,.15,.72,canopy-low,.16,'#dcdfd8','matte');
    f.box(m+1.42*k,(low+canopy)*.5,.2,.07,canopy-low,.16,aluminium);
    // Each pair of tie rods spreads from one bracket above the canopy.
    const tie=f.at(m+k*2.6,canopy+1.15,.16);
    for(const s of [-1,1])g.beam(tie,f.at(m+k*2.6+s*1.05,canopy+.09,1.9),.032,.032,'#c3c9ca');
    f.box(m+k*2.6,canopy+1.15,.13,.13,.17,.1,'#c3c9ca');
  }
  ribbon(f,m-cut,m+cut,low+.01,top-.01,.112,1.24,2,frame,true);
  lobbyDoors(g,f,m,low,.205,'#d3d5d0');
  // Solid dark fascia between the canopy and the first residential floor.
  f.panel(m-6.3,m+6.3,canopy+.12,top,.16,charcoal);
  f.box(m,canopy,1.39,12.58,.155,2.8,'#767e84');
  f.box(m,canopy-.081,1.37,12.51,.023,2.68,'#a17f52','wood');
  for(let j=-1;j<=1;j++)f.box(m+j*.83,canopy-.091,1.42,.64,.043,2.43,'#e6eef0','light');
  f.box(m,canopy-.081,2.79,12.69,.19,.079,'#979995');
  f.box(m,low-.12,.65,4.57,.22,1.33,'#bcb8b2','concrete');
  g.sign('6088 Walter Gage Road',f.at(m,low+2.62,.214),1.86,.285,f.yaw,'#f9edce','#282d31');
}

export function tallwood(g,b){
  const ring=b[3][0],roof=b[1],deck=4.65,top=roof-.46,step=(top-deck)/17;
  for(let j=0;j<4;j++){
    const f=elevation(g,ring,j);
    podium(g,f,deck,j===1);
    cladding(f,j===1?north:j===3?south:narrow,deck,top,step,j===1?-1:j===3?1:0);
    if(j%2===0){
      f.panel(f.L*.278,f.L*.334,deck,top,.15,charcoal);
      f.panel(f.L*.289,f.L*.32,deck,top,.17,recess);
    }
    if(j===3){
      shaft(f,f.L*.209,f.L*.323,roof+3.94,deck,step,true);
      shaft(f,f.L*.676,f.L*.79,roof-.08,deck,step,false);
      const width=elevation(g,ring,0).L;
      f.box(f.L/2,roof-.118,-width/2,f.L+1.75,.269,width+1.91,'#333942');
      f.box(f.L*.266,roof+1.9,-width*.256,f.L*.114,3.96,width*.525,'#bcb6b0','concrete');
    }
  }
}
