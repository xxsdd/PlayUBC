import {elevation,ribbon,lobbyDoors} from './survey-faces.js';

const chalk='#d8d5c8',zinc='#909895',ink='#374447';
function coping(f,h,col=zinc){
  f.box(f.L/2,h,.015,f.L+.07,.13,.27,col);
}

// East Mall. The GIS steps are the fins, not separate rooms. Anchor
// the curtains behind their noses. The penthouse stops short of both ends.
function mcgavin(g,r){
  const end=elevation(g,r,33), cap=12.15, red='#9c3f30', seam='#64322d';
  function glazed(f,l,h,shift=0){
    const w=h-l,centre=(l+h)/2;
    f.panel(l,h,-3,cap,shift-.09,'#41413d','concrete');
    ribbon(f,l,h,-1.85,1.96,shift-.04,1.18,5,chalk);
    f.box(centre,-1.75,shift,w,.34,.2,'#918b80','concrete');
    f.panel(l,h,.42,.48,shift, chalk);
    for(let k=0;k<2;k++){
      const floor=1.91+4.47*k, sill=floor+1.79,top=sill+2.63;
      f.box(centre,floor+.89,shift,w,1.78,.24,red);
      for(const y of [floor+.035,floor+.92,sill-.05])f.panel(l,h,y,y+.024,shift+.139,seam);
      const n=Math.ceil(w/2.15);
      for(let i=1;i<n;i++)f.panel(l+w*i/n-.014,l+w*i/n+.014,floor+.035,sill-.04,shift+.147,seam);
      ribbon(f,l,h,sill-.035,top,shift+.025,1.15,2*k+Math.round(l),chalk);
      for(const y of [sill+.57,top-.49])f.panel(l,h,y,y+.054,shift+.067,chalk);
      f.box(centre,sill,shift+.105,w,.076,.157,zinc);
    }
    f.box(centre,(cap+10.83)/2,shift,w,cap-10.83,.24,red);
    f.panel(l,h,cap-.35,cap-.32,shift+.14,seam);
    f.box(centre,cap+.014,shift,w+.05,.118,.31,seam);
  }
  function pier(f,l,h,d=0){
    const m=(l+h)/2,w=h-l;
    f.box(m,-.43,d-.88,w*.75,5.6,1.05,'#afa99b','concrete');
    f.box(m,7.13,d-.63,w,10.97,1.26,chalk,'concrete');
    f.panel(l+.12,h-.12,1.72,12.5,d+.025,'#9da39f');
    for(let y=1.83;y<12.42;y+=.201)f.panel(l+.12,h-.12,y,y+.042,d+.046,'#d2d2ca');
    for(let y=2.09;y<12;y+=3.41)f.panel(l,h,y,y+.042,d+.064,'#767670');
    f.box(m,12.65,d-.61,w+.075,.126,1.35,zinc);
  }
  for(let j=0;j<r.length;j++){
    const f=elevation(g,r,j),L=f.L;
    if(j===33){
      const mid=L/2;
      for(const [a,b]of [[0,5.29],[6.99,mid-2.95],[mid+2.95,L-6.99],[L-5.29,L]])glazed(f,a,b);
      for(const m of [6.14,L-6.14])pier(f,m-.85,m+.85,.72);
      f.panel(mid-3,mid+3,-3,cap,-.11,ink);
      ribbon(f,mid-2.98,mid+2.98,-1.7,11.92,.018,1,11,chalk);
      for(let y=1.3;y<12;y+=1.57)f.panel(mid-3,mid+3,y,y+.068,.071,chalk);
      f.box(mid,cap,0,6,.32,.35,chalk);
      f.box(mid,1.72,1.09,6.72,.29,2.42,ink);
      f.box(mid,1.84,1.13,6.78,.13,2.44,zinc);
      f.box(mid,1.56,1.68,2.12,.04,.105,'#ffeec6','light');
      lobbyDoors(g,f,mid,f.grade(mid,.45)+.06,.11);
    }else if((j>=6&&j<=31)||(j>=34&&j<=58)){
      if(j%4===0) pier(f,0,L);
      else if(L>2)glazed(f,0,L);
      else f.panel(0,L,-3,cap,0,'#96948b','concrete');
    }else if(j===32||j===59||j===1)glazed(f,0,L);
    else{
      f.panel(0,L,-3,cap,0,'#b9b4aa','concrete');
      if(L>5)for(const y of [2.52,7])ribbon(f,.71,L-.71,y,y+2.21,.052,1.1,j);
      coping(f,cap);
    }
  }
  end.box(11.86,11.9,-21.78,23.13,.32,43.59,'#7d7b73','concrete');
  end.box(11.69,11.89,-44.76,14.8,.33,3.14,'#87867f','concrete');
  end.box(11.55,13.81,-21.74,8.18,3.65,33.48,'#aaa599');
  end.box(11.55,15.67,-21.74,8.37,.15,33.65,'#d5d2c6');
  for(let i=0;i<6;i++){
    const d=-6.69-i*6.09;
    for(const s of [-1,1]){
      const x=11.7+s*10.75;
      end.box(x,13.44,d,.13,2.87,.13,'#c3c0af');
      end.box(x-s*2.21,13.05,d,4.53,.11,.105,'#784433');
      end.box(x-s*2.15,12.54,d+.92,1.57,1.06,1.77,'#706f69');
    }
  }
}

// Narrow late-modern window strips and the glazed stair return distinguish
// Block C from the much heavier grey volume across the service lane.
function medical(g,r){
  const roof=16.62,tan='#ab8970',bone='#dad4c5';
  for(let j=0;j<r.length;j++){
    const f=elevation(g,r,j),L=f.L,n=Math.round(L/3.88);
    f.panel(0,L,-2.68,roof,0,j===3||j===5?zinc:bone,'concrete');
    if(j===4){
      ribbon(f,.08,L-.08,-1.35,roof-.21,.06,.6,9,bone);
      for(let y=2.02;y<roof;y+=3.55)f.box(L/2,y,.11,L,.31,.26,bone);
    }else if(n>0&&L>3){
      const w=L/n;
      for(let i=0;i<n;i++){
        const a=i*w+.127,b=(i+1)*w-.127;
        f.panel(a,b,.28,roof-.39,.047,tan,'brick');
        if(f.grade(a)<-.5)ribbon(f,a,b,-1.44,-.29,.084,.95,i);
        for(let k=0;k<4;k++){
          const y=1.12+3.91*k;
          ribbon(f,a,b,y,y+1.67,.106,j===7?1.18:.92,i+3*k,bone);
          f.box((a+b)/2,y-.035,.13,b-a,.097,.26,'#c4bfb4','concrete');
          if(j===7||j===1)f.panel(a,b,y+1.24,y+1.297,.15,bone);
        }
        f.box(i*w+.015,8.23,.088,.231,16.39,.38,bone,'concrete');
      }
    }
    coping(f,roof,ink);
  }
  const f=elevation(g,r,7);
  f.box(25.14,16.41,-7.74,50.32,.31,15.51,'#a09e96','concrete');
  f.box(26,18.68,-7.25,38.8,4.27,5.02,'#b1ab99','concrete');
  f.box(26,20.85,-7.25,39.11,.16,5.29,'#ccc9c1');
  for(let x=10;x<45;x+=5.11)f.box(x,18.55,-4.72,.105,3.96,.12,'#8b877a');
  for(let x=11;x<41;x+=6.8)f.box(x,17.39,-11.28,1.78,1.64,2.83,'#797c78');
  lobbyDoors(g,f,4.21,f.grade(4.21,.24)+.04,.2);
}

function bollert(g,r){
  const f=elevation(g,r,4), buff='#d7ccb1',olive='#5b6153';
  // The upslope south face has a different exposed sill height. A low
  // return projects 4 m towards Marine Drive on the north elevation.
  for(let j=0;j<r.length;j++){
    const a=elevation(g,r,j),w=a.L,low=[0,1,7].includes(j),h=low?3.27:6.72;
    a.panel(0,w,-3.9,h,0,buff,'concrete');
    a.panel(0,w,-3.88,j===4?.05:-2.04,.012,'#a8a596','concrete');
    a.box(w/2,h-.12,.29,w+.68,.24,.93,'#c2b69b','concrete');
    a.box(w/2,h+.033,.32,w+.71,.08,.99,olive);
    const n=Math.round(w/3.86);
    if(w<5)continue;
    for(let i=0;i<n;i++){
      const m=(i+.5)*w/n;
      for(const y of low?[-1.94,.77]:[j===4?.42:-.97,3.55]){
        if(!low&&y<1&&j===4&&i===4){lobbyDoors(g,a,m,a.grade(m,.13)+.05,.14,olive);continue}
        const l=m-1.22,u=m+1.22,t=y+(low?1.58:1.82);
        ribbon(a,l,u,y,t,.048,.6,i+5*j,olive);
        a.panel(l,u,t-.47,t-.407,.093,olive);
        a.box(m,y-.037,.112,2.58,.104,.29,olive);
        for(const edge of [l,u])a.jamb(edge,y,t,.05,.136,'#aca48d','concrete');
      }
    }
    if(!low)a.box(w/2,3.28,.146,w,.119,.326,'#b7a786','concrete');
  }
  f.box(26.39,6.58,-6.09,52.85,.31,12.22,'#827f78','concrete');
  f.box(6.35,7.01,-4.61,3.16,.67,3.01,zinc);
  const ext=elevation(g,r,0);
  ext.box(ext.L/2,3.16,-2.22,ext.L+.12,.29,4.56,'#706e66');
  ext.panel(0,ext.L,3.29,6.72,-3.89,buff,'concrete');
  ext.box(ext.L/2,6.64,-3.54,ext.L+.42,.21,1.08,'#b6aa95');
  ribbon(ext,.46,ext.L-.46,3.68,5.55,-3.84,.76,11,olive);
}

// DP19014T, sheets DP1.02, DP3.01 and DP3.03. Coordinates in the modular
// bay grid. Separate recessed north and south returns, not a solid cube.
function annex(g,r){
  const wall='#989997',foot='#c2bfb7',cap=3.48;
  const f=elevation(g,r,3);
  for(let j=0;j<r.length;j++){
    const a=elevation(g,r,j),w=a.L;
    a.panel(0,w,-1.83,.05,0,foot,'concrete');
    a.panel(0,w,.05,cap,0,[0,4,5,7].includes(j)?'#b2b3af':wall);
    const n=Math.round(w/1.16);
    for(let i=1;i<n;i++)a.panel(i*w/n-.014,i*w/n+.014,.05,cap,.023,'#555956');
    a.panel(0,w,2.53,2.56,.029,'#5c5c59');
    coping(a,cap,chalk);
    const windows=[[2.64],[3.59,6.97,10.29,13.67,17.07],[6.03,9.54,13.05,16.61,19.4],[1.84,5.45,9.04,12.61,16.23],[],[],[1.46,4.68,8.11,11.38],[]][j];
    for(const m of windows){
      a.panel(m-.53,m+.53,.37,2.59,.051,chalk);
      a.panel(m-.433,m+.433,.45,2.46,.085,'#789396',m<8?'warmglass':'glass');
      a.panel(m-.46,m+.46,1.96,2.036,.11,chalk);
      for(const side of [-1,1])a.box(m+side*.498,1.47,.136,.063,2.23,.26,chalk);
      a.box(m,.37,.153,1.09,.073,.31,chalk);
    }
  }
  const west=elevation(g,r,2);
  lobbyDoors(g,west,3.46,.012,.052);
  const start=3.02,end=14.03;
  const top=x=>.042+(x-start)/(end-start)*(west.grade(end,1.22)-.025);
  const p=(x,d,h)=>west.at(x,top(x)+h,d);
  g.quad([p(start,0,0),p(start,1.51,0),p(end,1.51,0),p(end,0,0)],foot,'concrete');
  for(let k=0;k<=24;k++){
    const x=start+(end-start)*k/24;
    g.beam(p(x,1.49,-.14),p(x,1.49,.99),.043,.043,zinc,'steel');
  }
  for(const h of [-.045,.97])g.beam(p(start,1.49,h),p(end,1.49,h),.091,.085,chalk,'metal');
  f.box(19.49,1.54,-.045,3.32,3.22,.26,ink);
  lobbyDoors(g,f,19.02,.021,.132,chalk);
  f.box(19.91,3.27,1.36,4.32,.21,3.06,'#b19b77','wood');
  f.box(19.91,3.43,1.38,4.42,.17,3.13,ink);
  f.box(18.98,3.133,.92,1.39,.049,.106,'#fff1ca','light');
  f.box(19.89,-.35,1.37,4.21,.735,3.16,foot,'concrete');
  f.box(9.54,3.32,-11.49,19.05,.22,22.96,zinc);
  f.box(19.96,3.32,-11.53,4.89,.22,14.32,zinc);
  f.box(19.59,3.32,-2.17,1.18,.22,4.38,zinc);
  for(let i=1;i<6;i++)f.box(9.49,3.455,-4.28-i*2.38,18.92,.06,.062,'#b5b7b0');
  f.box(7.76,3.99,-9.05,4.13,1.27,5.68,'#545955');
  for(const d of [-11.82,-6.26])f.box(7.74,4.18,d,4.31,1.52,.15,wall);
  for(const x of [5.64,9.85])f.box(x,4.18,-9.04,.15,1.52,5.62,wall);
}
const draw={VBL10043:mcgavin,VBL10094:medical,VBL10201:bollert,VBL10421:annex};
export function campus(g,b){draw[b[6]](g,b[3][0])}
