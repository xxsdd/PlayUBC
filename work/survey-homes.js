import {ShapeUtils,Vector2} from 'three';
import {elevation,ribbon,lobbyDoors} from './survey-faces.js';

const iron='#363c40',cream='#e0d6bf',roof='#98968e';
function cap(g,r,y,col=roof){
  for(const t of ShapeUtils.triangulateShape(r.map(p=>new Vector2(...p)),[]))
    g.tri(t.map(j=>[r[j][0],g.base+y,r[j][1]]),col,'metal');
}
function rail(f,a,b,y,d,n){
  f.box((a+b)/2,y+.97,d,b-a,.05,.06,iron);
  for(let i=0;i<=n;i++){
    const u=a+(b-a)*i/n;
    f.panel(u-.019,u+.019,y,y+.97,d,iron);
  }
}

// Place Vanier: the eight tall dining bays overlook the west lawn.
// The two stairs run in opposite directions under a projecting gallery.
function vanier(g,r){
  const h=8.45,m=2.86,tan='#c4aa86',stone='#cfbb9c',red='#955a4e';
  cap(g,r,h);
  for(let j=0;j<r.length;j++){
    const f=elevation(g,r,j),L=f.L;
    f.panel(0,L,-3,h,0,tan,'brick');
    f.panel(0,L,-3,-1.1,.013,'#948a7e','concrete');
    f.box(L/2,h+.03,-.44,L,.16,1.11,red);
    f.box(L/2,h-.31,0,L,.92,1.16,stone,'concrete');
    f.box(L/2,h+.17,0,L,.07,1.18,cream);
    if(L<5)continue;
    f.box(L/2,m+.03,.04,L,.51,.84,stone,'concrete');
    if(j===8)continue;
    const east=j===12;
    const n=Math.round((L-2)/4.15),w=(L-2)/n;
    for(let i=0;i<n;i++){
      const x=1+(i+.5)*w,p=x-.37*w,q=x+.37*w;
      if(east&&i>=n-3){
        f.box(x,1,.12,2.1,2.7,.25,'#877a67');
        for(let k=0;k<15;k++)f.panel(x-.935,x+.935,-.2+k*.17,-.113+k*.17,.255,'#3c3733');
        continue;
      }
      ribbon(f,p,q,m+.61,h-1.14,.055,1.28,i);
      f.box(x,m+.54,.08,q-p+.18,.14,.31,cream,'concrete');
      if(east&&Math.abs(i-n*.48)<1)continue;
      ribbon(f,p,q,.22,2.29,.06,1.24,j+i);
    }
    if(east){
      const x=17,y=f.grade(x);
      ribbon(f,x-4,x+4,y,2.7,.16,1.36,1,iron,true);
      lobbyDoors(g,f,x,y,.24,iron);
      f.box(x,2.81,1.05,9,.28,2.94,stone,'concrete');
      for(const k of [-3,0,3])f.box(x+k,2.65,1.83,.83,.043,.19,'#ffdfac','light');
    }
  }
  const f=elevation(g,r,8),L=f.L;
  f.box(L/2,h-.3,.86,L+.69,1.07,1.9,stone,'concrete');
  f.box(L/2,h+.26,.86,L+.71,.069,1.92,cream);
  f.box(L/2,m+.12,1,L+.7,1.16,2.28,stone,'concrete');
  f.box(L/2,m+.75,1.97,L-5,.17,.21,iron);
  f.box(L/2,-1.22,1.1,13.5,2.22,2.34,stone,'concrete');
  f.box(L/2,-.102,1.11,13.58,.12,2.48,cream,'concrete');
  for(let i=0;i<79;i++)f.panel(2.5+i*.44,2.68+i*.44,m+.38,m+.68,2.16,'#574e45');
  for(let i=0;i<8;i++){
    const x=L/2+(i-3.5)*3.45;
    f.panel(x-1.6,x+1.6,m+.68,h-.63,.062,iron);
    for(let j=0;j<2;j++){
      const a=x+(j-1)*1.55;
      f.panel(a+.026,a+1.53,m+.72,h-.72,.09,'#464a49',(i+j)%3?'darkglass':'warmglass');
    }
    f.box(x-1.73,m+2.81,.22,.4,4.48,.55,tan,'brick');
    ribbon(f,x-1.57,x+1.57,-1.08,2.43,.062,1,i);
    f.box(x-1.72,.65,.33,.36,3.55,.71,tan,'brick');
    f.panel(x-1.56,x+1.56,1.35,1.44,.077,iron);
    if(i===1||i===6)lobbyDoors(g,f,x,-1.11,.15,iron);
    f.box(x,2.37,.86,.65,.046,.15,'#f8dfbd','light');
  }
  f.box(L/2+13.8,m+2.81,.22,.4,4.48,.55,tan,'brick');
  for(const k of [-1,1]){
    const x=L/2+k*8.62,y=-1.11,a=x+1.8*k,b=a+6.48*k;
    f.box(x,y-.83,1.18,4.45,1.66,2.54,stone,'concrete');
    for(let i=0;i<5;i++)f.box(x,y-.5-i*.16,2.57+i*.32,4.45,.99,.34,stone,'concrete');
    for(let i=0;i<23;i++)f.box(a+k*(i+.5)*.282,y+i*.166-.105,.93,.29,.22,1.72,cream,'concrete');
    for(const d of [.2,1.92]){
      for(const l of [d-.084,d+.084])
        g.quad([f.at(a,y-.65,l),f.at(b,m-.91,l),f.at(b,m+.32,l),f.at(a,y+.58,l)],stone,'concrete');
      g.beam(f.at(a,y+.58,d),f.at(b,m+.32,d),.18,.08,cream,'concrete');
      g.beam(f.at(a,y+.928,d),f.at(b,m+.72,d),.054,.054,iron);
      for(let i=0;i<=5;i++)f.box(a+1.296*k*i,y+.72+i*.75,d,.049,.44,.049,iron);
    }
    f.box(x+5.1*k,y-.62,3.8,5.63,1.6,.31,cream,'concrete');
    for(let j=0;j<10;j++){
      const u=x+(2.62+j*.55)*k;
      f.box(u,y+.22+.043*Math.cos(j*3),3.09,.79,.88,.91,j%3?'#51632e':'#445b2d','boxwood');
      if(j<6)f.box(x-(2.73+j*.58)*k,y-.08+.039*Math.cos(j),3.36,.86,1.69,1.08,'#3a5226','boxwood');
    }
    g.beam(f.at(x,y+.95,2.12),f.at(x,y+.19,3.88),.05,.05,iron);
    for(const d of [2.12,3.88])f.box(x,y+.46-(d-2.12)*.43,d,.052,1,.052,iron);
  }
  // Raised east clerestory and rooftop mechanical curbs.
  f.box(20,h+1.21,-26.43,27.3,2.42,8.2,'#b6a596','brick');
  f.box(20,h+2.45,-26.43,27.55,.21,8.41,red);
  f.box(20,h+2.55,-26.43,24.4,.12,5.72,roof);
  ribbon(f,7,33,h+.27,h+2.24,-22.29,1.48,2);
  for(const x of [6,23,30])for(const d of [-6.2,-17.8])f.box(x,h+.5,d,1.57,1,1.19,'#b5b7b5');
}

// Walk centres in the 15-degree courtyard frame. Clear the paving and
// the wider porch steps without thinning the beds between adjacent homes.
const walks=[
  [769.76,1524.04,5.2],[772.56,1535.28,7.8],[775.92,1546.32,10.9],[771.52,1557.05,6.8],
  [776.74,1529.86,11],[779.78,1540.83,8.1],[782.94,1552.23,4.9],[778.39,1563.44,9.4]
];
export function inHomePath(x,z){
  if(x<1131||x>1168||z<1266||z>1314)return false;
  const u=.966*x-.259*z,v=.259*x+.966*z;
  for(let i=0;i<8;i++){
    const w=walks[i],d=(u-w[0])*(i<4?-1:1);
    if(d>-.61&&d<w[2]+.62&&Math.abs(v-w[1])<(i>=4&&d<3.58?2.22:1.43))return true;
  }
  return false;
}

// 5608 Berton, DP19036 sheet 32. Four offset homes, each with a
// smaller copper-clad third storey behind its white courtyard wing.
function conservatory(g,r){
  const copper='#ab5639',white='#e1e1d8',dark='#494c51';
  for(let i=0;i<4;i++){
    const west=elevation(g,r,2*i),east=elevation(g,r,14-2*i);
    const L=west.L,y=i<2?-.39:-1.43;
    const D=(Math.hypot(...[0,2].map(k=>west.at(0,0)[k]-east.at(east.L,0)[k]))+
      Math.hypot(...[0,2].map(k=>west.at(L,0)[k]-east.at(0,0)[k])))*.5;
    west.box(L/2,y+1.7,-D/2,L,9.7,D,white,'concrete');
    west.box(L*.33,y+7.93,-D/2,L*.66,3.04,D-.12,copper);
    west.box(1.42,y+3.5,-D/2,2.9,12.04,D+.04,dark);
    west.box(L*.33,y+9.47,-D/2,L*.66+.16,.16,D+.13,copper);
    west.box(L*.33,y+9.54,-D/2,L*.66-.24,.07,D-.16,'#b6b4ac');
    west.box(1.42,y+9.59,-D/2,2.7,.09,D+.05,dark);
    west.box(L*.824,y+6.59,-D/2,L*.35,.14,D+.08,'#aeaa9f');
    for(const f of [west,east]){
      const w=f===west,xx=w?0:L-2.84;
      for(const u of [.92,1.88])f.panel(xx+u,xx+u+.031,y,9.5+y,.091,iron);
      for(const h of [3.35,6.46])f.panel(xx,xx+2.82,y+h,y+h+.043,.091,iron);
    }
    west.panel(2.88,3.78,y,y+9.31,.087,copper);
    for(let k=0;k<3;k++){
      const z=y+.18+3.04*k;
      ribbon(west,2.91,3.7,z+.05,z+2.48,.14,.91,i+k);
      if(k<2){
        ribbon(west,L-3.98,L-.69,z,z+2.66,.11,1.09,k+i);
        west.box(L-2.33,z+2.64,.18,3.45,.16,.48,dark);
        for(const u of [L-4.02,L-.65])west.box(u,z+1.31,.1,.095,2.72,.21,dark);
        west.shelf(L-4.09,L-.62,z,.035,.32,iron);
        if(k===1)rail(west,L-3.97,L-.7,z,.28,8);
      }
    }
    ribbon(west,4.13,6.12,y+.88,y+1.99,.11,1,i+1);
    west.box(7.1,y+3.01,.33,7.2,.14,.85,iron);
    west.panel(3.61,7.28,y+6.42,y+9.41,-.016,copper);
    ribbon(west,3.78,7.14,y+6.64,y+8.76,.03,1.2,i+7);
    west.box(5.51,y+8.81,.45,4.88,.16,1.21,cream);
    west.panel(L*.66,L,y+6.7,y+7.65,.074,'#839fad','skyglass');
    west.box(.83*L,y+7.66,.074,L*.34,.044,.05,iron);
    west.jamb(L,y+6.7,y+7.65,-D,.074,'#8fa5ad','skyglass');
    west.box(L,y+7.66,-D/2,.06,.044,D,iron);
    const X=east.L;
    east.panel(0,X,y-2,y+.008,.082,'#a79d90','concrete');
    east.panel(X-7.54,X-2.88,y,y+9.43,.1,copper);
    east.panel(X-2.92,X,y-2,y+9.46,.086,dark);
    for(let j=0;j<3;j++){
      const t=y+j*3.12;
      ribbon(east,X-2.76,X-.79,t+.81,t+3.02,.133,.97,j,dark);
      ribbon(east,X-5.64,X-3.62,t+(j===1?.2:1.09),t+2.43,.165,1,j+4);
      east.panel(X-7.49,X-2.89,t+.82,t+.857,.17,iron);
    }
    rail(east,X-5.64,X-3.62,y+3.32,.32,6);
    ribbon(east,.48,3.39,y+.12,y+2.91,.085,.8,i,dark,true);
    east.box(1.91,y+3,.46,3.73,.17,1.22,dark);
    east.box(1.81,y+2.88,.89,.49,.045,.14,'#ffd69e','light');
    east.box(2.36,y+1.08,.164,.048,.68,.075,iron);
    const steps=Math.max(1,Math.ceil((y+.13-east.grade(2,1.33))/.17));
    for(let n=0;n<steps;n++)east.box(2,y-.82-n*.16,.22+n*.39,3.2,1.84,.41,cream,'concrete');
    if(steps>2)for(const x of [.52,3.48]){
      const d=steps*.39-.18;
      g.beam(east.at(x,1.03+y,.18),east.at(x,1.19+y-steps*.16,d),.055,.055,iron);
      for(const k of [0,steps-1])east.box(x,y+.57-k*.16,.18+k*.39,.05,.96,.05,iron);
    }
    // Lane-side concrete paths and the short courts facing the green.
    for(const [f,u,len] of [[west,2.98,walks[i][2]],[east,2,walks[i+4][2]]]){
      const p=(s,d)=>f.at(u+s,f.grade(u+s,d)+.057,d);
      for(let n=0;n<len;n++){
        const t=Math.min(len,n+1);
        g.quad([p(-.73,n),p(.73,n),p(.73,t),p(-.73,t)],'#c7bfae','concrete');
      }
      for(const [a,b] of [[.21,u-.85],[u+.85,f.L-.21]]){
        const c=(a+b)/2;
        f.box(c,f.grade(c,len*.48)-.144,len*.48,b-a,.84,.172,cream,'concrete');
      }
    }
  }
}

// Osoyoos Crescent, four flat-roof end wings and the long central hip.
// The road-facing end has awning sashes beside recessed balconies.
function pointGrey(g,r){
  const white='#e6e4d9',siding='#cec5b2',brown='#6d5750',h=11.83;
  cap(g,r,h,'#818487');
  for(let j=0;j<r.length;j++){
    const f=elevation(g,r,j),L=f.L;
    const end=j<7||j>8&&j<15||j>42&&j<49||j>49&&j<57;
    const balcony=[18,38,60,84].includes(j);
    f.panel(0,L,-3,2.02,0,'#884e42','brick');
    f.panel(0,L,2.02,h,0,siding,'metal');
    f.panel(0,L,h-.19,h+.14,.035,white);
    f.shelf(0,L,h+.14,.04,-.19,white);
    f.panel(0,L,1.92,2.1,.064,white);
    if(L<2.4)continue;
    for(let t=2.25;t<h;t+=.28)f.panel(0,L,t,t+.025,.014,'#b7ad9d');
    if(end){
      f.panel(0,L,h,12.07,.014,siding);
      f.shelf(0,L,12.09,.04,-.25,white);
    }
    const n=Math.max(1,Math.round(L/3.46));
    for(let k=0;k<4;k++){
      const y=-.82+3.11*k;
      for(let i=0;i<n;i++){
        const x=L*(i+.5)/n,w=Math.min(2.33,L/n-.46)*.5;
        if(j===72&&k===0){
          ribbon(f,.19,L-.19,f.grade(L/2),1.63,.083,.87,1,iron,true);
          lobbyDoors(g,f,L/2,f.grade(L/2),.11,iron);
          f.box(L/2,1.77,.63,L,.26,1.59,white,'concrete');
          f.box(L/2,1.63,.98,1.11,.03,.16,'#ffebc7','light');
          break;
        }
        const b=y+(balcony?.13:.66),t=y+2.66;
        f.panel(x-w-.094,x+w+.094,b-.105,t+.1,.04,white);
        f.shelf(x-w-.11,x+w+.11,b-.065,-.04,.24,white);
        f.panel(x-w-.11,x+w+.11,b-.135,b-.065,.24,white);
        ribbon(f,x-w,x+w,b,t,.1,w*.96,k+j+i,white);
        f.panel(x-w,x+w,t-.68,t-.6,.128,white);
        if(!balcony&&k%3===1&&i===0&&!end){
          const a=f.at(x-w,b,.122),c=f.at(x,b,.122),d=f.at(x,t-.68,.34),e=f.at(x-w,t-.68,.34);
          g.quad([a,c,d,e],'#7098a3','glass');
          for(const [u,v] of [[a,e],[e,d],[d,c]])g.beam(u,v,.042,.042,white,'metal');
        }
      }
      if(balcony&&k>0){
        f.box(L/2,y-.012,.46,L,.17,1.19,white,'concrete');
        rail(f,.07,L-.07,y+.062,1,L*5|0);
        for(const u of [.11,L-.11]){
          f.box(u,y+1.031,.52,.04,.05,1,iron);
          for(let t=.19;t<.92;t+=.18)f.jamb(u,y+.062,y+1.03,t,t+.037,iron);
          f.box(u,y+1.59,1,.15,3.12,.15,white,'concrete');
        }
      }
    }
    if(balcony)f.box(L/2,h,.48,L,.24,1.24,white,'concrete');
  }
  const p=(u,z,y=h+.16)=>[689.2+.8835*u+.4685*z,g.base+y,804.9-.4685*u+.8835*z];
  const a=p(7.9,5.93),b=p(25.27,5.93),c=p(25.27,69.75),d=p(7.9,69.75);
  const l=p(16.59,14,15.1),m=p(16.59,61.6,15.1);
  for(const x of [2.23,30.94])for(const z of [15,62]){
    for(const [u,t] of [[0,0],[1.16,-1.75],[2.39,.73],[-1.04,2.03]]){
      g.box(p(x+u,z+t,h+.16),[.42,.35,.46],white,'metal',.487);
    }
  }
  g.quad([a,d,m,l],brown,'metal');
  g.quad([b,c,m,l],brown,'metal');
  for(const pts of [[a,b,l],[c,d,m]])g.tri(pts,brown,'metal');
  for(const sign of [-1,1]){
    for(const z of [23.99,28.88,33.29,39.25,44.64,49.33,52.97]){
      const w=z===39.25?2.35:1.41;
      const x=16.6+sign*9.15;
      const a=p(x,z-w),b=p(x,z+w),c=p(x,z,h+1.27),t=p(x-sign*3.63,z,h+1.27);
      const e=p(x,z-w,h-.083),v=p(x,z+w,h-.083);
      g.quad([a,b,v,e],white,'metal');
      g.quad([e,v,p(x-sign*2.1,z+w,h-.083),p(x-sign*2.1,z-w,h-.083)],white,'metal');
      g.tri([a,b,c],white,'concrete');
      g.tri([a,c,t],brown,'metal');
      g.tri([b,c,t],brown,'metal');
      for(const v of [a,b])g.beam(v,c,.11,.13,white);
    }
  }
}
export function homes(g,b){
  const r=b[3][0];
  if(b[6]==='VBL10108')vanier(g,r);
  else if(b[6]==='VBL10428')conservatory(g,r);
  else if(b[6]==='VBL10145')pointGrey(g,r);
}
