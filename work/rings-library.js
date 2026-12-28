// Additional street-level relief for the existing Library Garden scene.
// X runs to the right as one faces the entrance, Z points out of the wall.
// Bind the ornament to the same frames as model-library.py and ladner-clock.
import site from './library-site.json';
import {world} from './simulation.js';
import {foundation} from './building-foundations.js';
const [C,S]=site.axis;
const yaw=Math.atan2(S,C);
const worldAt=(u,v)=>[site.origin[0]+u*C+v*S,site.origin[1]+v*C-u*S];
const base=id=>site.buildings.find(b=>b.id===id).base;
const walk=(m,[x,z],a,y)=>{
  const c=Math.cos(a),s=Math.sin(a);
  const point=([u,h,v])=>[x+u*c+v*s,y+h,z-u*s+v*c];
  const grade=(u,v)=>{const [X,,Z]=point([u,0,v]);return m.ground(X,Z)-y;};
  const box=(u,h,v,w,t,d,col,k='stone',r=0)=>m.box(point([u,h,v]),[w,t,d],col,k,a+r);
  const rod=(p,q,b,d,col,k='stone')=>m.beam(point(p),point(q),b,d,col,k);
  const quad=(p,q,r,t,col,k='stone')=>m.quad([p,q,r,t].map(point),col,k);
  const tri=(p,q,r,col,k='stone')=>m.tri([p,q,r].map(point),col,k);
  const path=(pts,w,d,col,k='stone')=>{
    for(let i=1;i<pts.length;i++)rod(pts[i-1],pts[i],w,d,col,k);
  };
  return {point,grade,box,rod,tri,quad,path};
};
function barber(m){
  const {box,rod,tri,quad,path,grade}=walk(m,worldAt(118.27,-263.4),yaw-Math.PI/2,base('VBL10080'));
  const ash='#b2ab9f',stone='#a6a197',trim='#cac3b3',deep='#625f59';
  const dark='#23272a',brass='#a58356',silver='#9ea8ac',glow='#ffdd92';
  // Keep the older arched stone surround, the shield and both figures.
  // A dark arched transom replaces the generic lintel grid inside the reveal.
  const frame='#805031';
  for(let i=0;i<20;i++){
    const arch=j=>{const x=(j-10)*.152;return [x,2.34+1.08*Math.sqrt(1-(x/1.525)**2),.245];};
    const a=arch(i),b=arch(i+1);
    quad([a[0],.304,.245],[b[0],.304,.245],b,a,dark,'matte');
    rod(a,b,.089,.079,deep);
  }
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.704;
    box(x,1.273,.27,.696,1.89,.075,frame,'wood');
    box(x,1.481,.315,.496,1.225,.028,'#323f45','darkglass');
    box(x,.572,.318,.51,.32,.04,'#56351e','wood');
    for(const h of [1.02,1.84])box(x,h,.332,.55,.063,.058,frame,'wood');
    box(x,2.423,.297,.596,.227,.026,'#987552','warmglass');
    for(const h of [2.22,2.621])box(x,h,.356,.707,.105,.085,'#724022','wood');
    if(i===1||i===2){
      const k=x*.19;
      box(k,1.279,.407,.032,.38,.039,brass,'steel');
      for(const j of [-1,1])box(k,1.279+j*.16,.368,.039,.039,.086,brass,'steel');
    }
  }
  for(let j=-2;j<=2;j++)box(j*.704,1.456,.329,.081,2.28,.091,'#9d663b','wood');
  box(0,2.979,.308,.058,.731,.053,silver,'steel');
  // The stone portal projects in front of the doors. The original
  // heritage relief and these lanterns share the same carved front.
  {
  const {box,rod,tri,quad,path}=walk(m,worldAt(116.39,-263.4),yaw-Math.PI/2,base('VBL10080'));
  // Dark soffit of the vaulted door reveal, chamfered voussoirs in front.
  const jamb=(x,z)=>[x,2.34+Math.sqrt(Math.max(0,1.145**2-(Math.abs(x)-.385)**2)),z];
  for(let i=0;i<24;i++){
    const x=i*3.04/24-1.52,X=x+3.04/24;
    quad(jamb(x,.28),jamb(X,.28),jamb(X,-1.724),jamb(x,-1.724),'#4a4438','matte');
    quad(jamb(x,.06),jamb(X,.06),[X,3.88,.06],[x,3.88,.06],'#62594a','stone');
  }
  for(const d of [-1,1]){
    box(d*1.545,1.34,-.732,.061,2.089,2.013,'#544d43','stone');
    box(d*1.529,.412,-.744,.182,.211,2.023,stone);
    for(let j=0;j<7;j++)box(d*1.507,.664+j*.221,-.765,.019,.011,1.828,deep);
  }
  // Buttresses, the two short flights of pierced stonework, and the
  // stepped parapet directly in front of the recessed lancet.
  const colors=['#91897d','#a39a8d','#968c80','#88857a','#aa9f92','#989285'];
  for(const d of [-1,1]){
    for(let k=0;k<2;k++){
      const x=d*(3.947+2.781*k);
      box(x,4.011,.04,.662,7.417,.527,ash);
      for(let row=0;row<12;row++){
        box(x,.659+row*.589,.337,.633,.576,.194,colors[(row*7+k)%6]);
      }
      box(x,.637,.216,.919,.644,.751,stone);
      for(const h of [1.02,5.161,7.672])box(x,h,.294,.843,.135,.606,ash);
      box(x,7.909,.214,.707,.318,.655,stone);
    }
    for(let i=0;i<4;i++){
      const x=d*(4.365+i*.49);
      box(x,6.329,.138,.49,.994,.121,'#44423a','matte');
      for(const j of [-1,1]){
        path([[x-.25,6.29,.245],[x,6.29+j*.432,.245],[x+.25,6.29,.245]],.111,.145,ash);
      }
    }
    box(5.093*d,5.782,.18,2.983,.143,.38,stone);
    box(5.093*d,6.893,.197,2.966,.172,.406,ash);
    for(let i=0;i<4;i++){
      const x=d*(4.149+.619*i);
      box(x,7.201,.102,.604,.389,.305,colors[(i+1)%6]);
    }
    box(d*5.023,7.516,.191,2.986,.168,.453,trim);
    // Narrow dark, recessed vertical panels in the parapet returns.
    for(let j=0;j<3;j++){
      const x=d*(4.515+.628*j);
      box(x,3.226,.141,.553,3.941,.085,'#766f66');
      for(let i=0;i<8;i++)box(x,1.504+i*.491,.206,.497,.456,.117,colors[(i+2*j)%6]);
    }
  }
  for(let j=0;j<7;j++){
    const w=3.738-.13*Math.max(0,j-4);
    for(let i=0;i<7;i++){
      const x=(i-3)*w/3.5;
      box(x,5.241+j*.385,.081,2*w/7-.014,.369,.212,colors[(3*i+5*j)%6]);
    }
  }
  for(const d of [-1,1]){
    tri([0,8.473,.207],[3.883*d,7.689,.207],[0,7.689,.207],stone);
    for(let j=0;j<3;j++)rod([0,8.453+j*.102,.305],[d*3.934,7.649+j*.102,.305],.103,.345,j===1?deep:ash);
    // Weathered capstones either side of the peak. Separate drip edge
    // and stone returns leave the carved crest below the gable visible.
    const rake=(t,h,z)=>[d*3.934*t,8.657-.804*t+h,z];
    for(let j=0;j<6;j++){
      const a=j/6,b=(j+.984)/6;
      quad(rake(a,.084,.345),rake(b,.084,.345),rake(b,.018,.586),rake(a,.018,.586),colors[(j+1)%6]);
      quad(rake(a,.018,.586),rake(b,.018,.586),rake(b,-.049,.586),rake(a,-.049,.586),'#675f54');
      quad(rake(a,-.049,.586),rake(b,-.049,.586),rake(b,-.049,.401),rake(a,-.049,.401),'#49463e');
    }
    for(let i=0;i<4;i++)box(d*(.49+i*.935),6.868,.188,.89,.594,.17,colors[(i+3)%6]);
  }
  box(0,6.022,.25,7.231,.127,.216,stone);
  box(0,6.11,.224,7.259,.049,.235,deep);
  // A pair of wrought lanterns, frosted hexagonal panes and tapered hoods.
  for(const sign of [-1,1]){
    const x=sign*3.288;
    box(x,2.357,.14,.181,2.683,.33,dark,'metal');
    for(let k=0;k<7;k++)box(x,1.24+.425*k,.341,.273,.063,.201,dark,'metal');
    path([[x,2.79,.316],[x,3.394,.837],[x,3.647,.837]],.081,.085,dark,'metal');
    rod([x,3.59,.21],[x,3.59,.848],.072,.063,dark,'metal');
    const turn=(i,r,h)=>[x+r*Math.cos(i*Math.PI/3),h,.842+r*Math.sin(i*Math.PI/3)];
    for(let j=0;j<6;j++){
      const f=turn(j,.183,3.602),g=turn(j+1,.183,3.602);
      const p=turn(j,.245,4.217),q=turn(j+1,.245,4.217);
      quad(f,g,q,p,glow,'light');
      rod(f,p,.036,.039,dark,'metal');rod(f,g,.063,.056,dark,'metal');
      const r=turn(j,.298,4.212),s=turn(j+1,.298,4.212);
      tri(r,s,[x,4.507,.842],dark,'metal');
      rod(r,s,.042,.074,dark,'metal');
    }
    box(x,4.556,.842,.064,.172,.064,dark,'metal');
  }
  // Shape the stone reveals at the side of the carved tablets. Supporting
  // foliate corbels, a stepped drip course, and bevels read from below.
  for(const sign of [-1,1]){
    const x=sign*1.244;
    for(let i=0;i<4;i++){
      box(x,4.21+i*.06,.421+i*.03,.57+i*.104,.053,.198+i*.063,i%2?stone:ash);
      box(x,5.308+i*.042,.562-i*.025,.873+.033*i,.037,.211,i%2?ash:stone);
    }
    for(const k of [-1,1]){
      const at=(u,h,d)=>[x+k*u,h,d];
      path([at(.452,4.408,.514),at(.516,4.801,.472),at(.461,5.282,.482)],.074,.086,trim);
      for(let i=0;i<6;i++){
        const h=4.511+.127*i;
        const a=at(.492,h,.503),b=at(.605,h+.092,.495),c=at(.51,h+.112,.504);
        tri(a,b,at(.549,h+.068,.57),ash);
        tri(b,c,at(.549,h+.068,.57),trim);
      }
    }
    for(let i=0;i<3;i++){
      const z=.423+i*.019;
      rod([0,5.75+i*.084,z],[sign*2.731,5.357+i*.084,z],.065,.058,i===1?deep:trim);
    }
  }
  }
  // The original side stacks have plain window ribbons. Add small lights
  // separated by deep stone mullions, and return the projecting head to the bay.
  for(const x of [-11.6,11.7]){
    // Dressed returns at the lower edge of the recessed reading bays.
    // Alternate full and half blocks to break the straight corner joint.
    for(const sign of [-1,1]){
      for(let row=0;row<16;row++){
        const width=(row%2?.352:.515);
        box(x+sign*(4.28-width*.5),.765+row*.87,3.119,width,.829,.084,
          ['#918d85','#a19b90','#8d897f','#99948a'][(row+(sign+1))%4]);
      }
    }
    for(let i=0;i<9;i++){
      // The plinth under the paired casements has three courses. Offset
      // alternate joints and recess the bottom course into the rebate.
      const a=x+(i-4)*.909;
      for(let row=0;row<3;row++){
        const u=a+(row===1?.4545:0);
        const shade=['#8b897e','#969586','#908e80','#a3a194','#949081'];
        const at=(i*3+row+(x<0?1:0))%shade.length;
        if(row===1&&i===0)box(a-.228,.998,2.835,.434,.41,.193,shade[at]);
        const end=row===1&&i===8;
        box(end?u-.227:u,.58+row*.418,2.835,end?.435:.893,.407,row===0?.161:.193,shade[at]);
      }
      box(a,1.646,2.887,.901,.112,.185,trim);
    }
    for(const h of [2,7.5]){
      for(let j=0;j<4;j++){
        const a=x-2.46+j*1.61;
        for(const k of [-1,0,1]){
          const u=a+k*.687,b=k===0?.047:.0785;
          box(u,h+1.845,3.029,2*b,3.71,.28,ash);
          // Chamfered stone faces and recessed dark glazing beads. Keep
          // a continuous masonry highlight even at the oblique ride view.
          for(const side of [-1,1]){
            if(k===side)continue;
            const v=u+side*b;
            quad([v,h,3.169],[v,h+3.68,3.169],[v+side*.048,h+3.68,2.982],[v+side*.048,h,2.982],stone);
            box(v+side*.046,h+1.84,2.959,.032,3.68,.077,'#393e40','metal');
          }
        }
        for(let i=1;i<=5;i++)box(a,h+i*.611,2.987,1.336,.043,.065,deep,'metal');
        box(a,h+1.8,3.113,1.47,.102,.136,trim);
        const lip=(u,y,z)=>[a+u,h+y,z];
        quad(lip(-.79,.035,2.977),lip(.79,.035,2.977),lip(.79,-.062,3.287),lip(-.79,-.062,3.287),'#c0baac');
        box(a,h-.105,3.224,1.586,.087,.127,'#a59e8f');
        box(a,h-.163,3.217,1.586,.028,.105,'#59564a');
      }
      box(x,h+3.737,3.016,7.35,.168,.356,ash);
      box(x,h-.12,3.107,7.803,.086,.233,trim);
    }
    for(const sign of [-1,1])for(let j=0;j<14;j++){
      box(x+sign*4.042,1.06+j*.851,3.093,.584,.032,.139,deep);
    }
    box(x,12.827,3.042,8.851,.257,.712,ash);
    box(x,12.687,3.07,8.89,.043,.706,deep);
    box(x,13.061,2.893,8.47,.226,.379,stone);
    box(x,12.596,3.091,8.836,.102,.366,deep);
    // Deep, dark undercut on the projecting cornice in the west view.
    box(x,12.992,3.184,8.962,.104,.646,'#5a554e');
    for(const d of [-1,1])box(x+4.39*d,12.992,1.193,.152,.104,4.004,'#605a52');
    for(let i=0;i<9;i++){
      const a=x-3.968+.992*i;
      box(a,13.104,3.177,.983,.124,.59,i%3===2?'#867f75':'#928e81');
      box(a,13.18,3.123,.983,.042,.604,'#aba69a');
    }
    for(let i=-6;i<=6;i++)box(x+.656*i,12.455,3.161,.173,.213,.262,ash);
    // Short openings in the stone spandrels and bronze trim in side stacks.
    for(let i=-3;i<=3;i++){
      box(x+i*.984,6.54,2.772,.197,.116,.085,'#56514c','metal');
      box(x+i*.984,6.63,2.782,.236,.049,.106,ash);
    }
  }
  {
  const {box,rod,path}=walk(m,worldAt(121.74,-263.4),yaw-Math.PI/2,base('VBL10080')-2.65);
  // Smaller pointed lights and curved tracery sit forward of the historic
  // west lancet. Avoid covering the stained glass and the two outer openings.
  const lancet=(x,lo,r,h,z,w,col)=>{
    for(const sign of [-1,1]){
      const arc=Array.from({length:11},(_,i)=>{
        const t=i/10;return [x+sign*r*(1-t*t),lo+h*(1.44*t-.44*t*t),z];
      });
      path(arc,w,w*1.27,col);
    }
  };
  const fenestra=(x,h,r,z)=>{
    const pt=i=>[x+r*Math.cos(i*Math.PI/8),h+r*Math.sin(i*Math.PI/8),z];
    path(Array.from({length:17},(_,i)=>pt(i)),.076,.112,trim);
    for(let k=0;k<4;k++)rod([x,h,z],pt(2+k*4),.057,.084,stone);
  };
  for(let k=-1;k<=1;k++){
    const x=k*1.489;
    lancet(x,13.366,.733,1.059,.292,.123,ash);
    for(const j of [-1,1]){
      const a=x+.36*j;
      lancet(a,13.014,.329,.574,.325,.075,trim);
      box(a,11.139,.222,.049,3.66,.093,stone);
    }
    box(x,11.542,.307,.089,4.329,.144,ash);
    fenestra(x,13.88,.218,.309);
  }
  fenestra(0,15.046,.592,.29);
  for(const d of [-1,1]){
    fenestra(1.047*d,14.437,.332,.254);
    box(2.269*d,11.553,.225,.127,4.59,.172,ash);
    lancet(d*4.9,12.277,.816,1.366,.264,.104,trim);
    box(d*4.9,10.889,.316,.091,3.171,.108,ash);
    for(const h of [9.137,9.278])box(d*4.29,h,.213,3.104,.128,.338,h>9.2?trim:ash);
    box(6.42*d,18.46,.132,.887,.37,1.014,stone);
    path([[0,20.74,.441],[d*7.91,18.038,.441]],.233,.236,ash);
    for(let i=0;i<8;i++){
      const x=d*(7.17+i*1.003);
      path([[x,15.692,.167],[x+.502*d,16.457,.167],[x+1.003*d,15.692,.167]],.097,.133,ash);
    }
    box(d*11.2,16.542,.157,8.32,.168,.322,trim);
  }
  box(0,20.729,.469,.67,.492,.936,ash);
  box(0,20.276,.568,.475,.434,.472,stone);
  box(0,19.824,.372,.717,.131,.574,ash);
  }
  // Landing and stair treads are in the Blender shell. Newell posts,
  // return rails and inset drainage follow the outside edge of each tread.
  const tread=j=>.30-(9-j)*.158;
  const zAt=j=>8.12-.416*(j+.5);
  for(let j=0;j<10;j++){
    const z=zAt(j),h=tread(j);
    box(0,h-.021,z+.203,27.18,.042,.046,'#968e7e');
    box(0,h-.055,z+.212,27.19,.021,.018,'#686351');
    for(let i=-7;i<8;i++){
      const x=i*1.748+(j%2?-.534:.39);
      box(x,h-.073,z+.211,.013,.132,.012,'#605c52');
      box(x,h+.002,z,.011,.005,.378,'#6c6860');
    }
  }
  for(const d of [-1,1])for(const x of [3.275*d,9.16*d]){
    const last=Math.abs(x)>5?8:9;
    const seat=t=>Math.max(tread(t),grade(x,zAt(t)));
    const cap=t=>seat(0)+(seat(last)-seat(0))*t/last+.976;
    rod([x,cap(0),zAt(0)],[x,cap(last),zAt(last)],.053,.057,silver,'steel');
    for(const j of [0,4,last]){
      const h=seat(j),z=zAt(j);
      rod([x,h-.02,z],[x,cap(j),z],.063,.066,silver,'steel');
      box(x,h+.023,z,.147,.049,.122,'#54514a','steel');
      box(x,h+.006,z,.226,.012,.214,'#5d5c46','stone');
    }
    rod([x,cap(last),zAt(last)],[x,cap(last),zAt(last)-.33],.053,.057,silver,'steel');
    rod([x,cap(last),zAt(last)-.33],[x,cap(last)-.205,zAt(last)-.33],.053,.057,silver,'steel');
  }

}

function koerner(m){
  const angle=yaw+Math.PI/2;
  const {grade,box,rod,quad,tri,path,point}=walk(m,worldAt(-38.1,-263.1),angle,base('VBL10154'));
  const white='#bac6c9',steel='#73818b',shadow='#2a383f',green='#adc4cb';
  // The zinc cornice and shelf above the basement windows are both
  // rolled, with a shaded return underneath. Draw only the exposed arc.
  function rolledEdge(a,b,h,z,r,upper){
    const arc=(x,i)=>{
      const t=(i/8-.5)*Math.PI;
      return [x,h+r*Math.sin(t),z+r*Math.cos(t)];
    };
    const tones=upper?['#424956','#545f70','#626d7b','#74808f','#7a8898','#8998a7','#84909a','#747e8b']:
      ['#565b59','#777c7c','#939896','#a0a5a0','#b0b3ae','#b4b7ae','#adaea4','#858880'];
    for(let j=0;j<8;j++){
      quad(arc(a,j),arc(b,j),arc(b,j+1),arc(a,j+1),tones[j],'steel');
      for(const x of [a,b])tri([x,h,z],arc(x,j),arc(x,j+1),'#697279','metal');
    }
  }
  // Rebuild the recessed vestibule from the actual ground height. The fixed
  // lintel is on the library datum, over a metre above the local plaza grade.
  const h=grade(0,.92)+.11;
  const t=3.089,doorHeight=2.551;
  for(let j=-2;j<=2;j++){
    const x=j*1.46;
    box(x,(t+h)/2,.62,1.45,t-h,.156,'#354953','darkglass');
    box(x,h+doorHeight,.735,1.454,.106,.132,steel,'steel');
    box(x,h+.125,.711,1.436,.205,.127,steel,'steel');
    for(const k of [-1,1]){
      box(x+.695*k,(h+t)/2,.759,.055,t-h,.176,white,'steel');
      box(x+.53*k,h+1.142,.915,.035,.47,.046,white,'steel');
      for(const s of [-1,1])box(x+.53*k,h+1.142+s*.187,.835,.044,.039,.182,steel,'steel');
    }
    box(x,h+.997,.732,1.432,.065,.085,steel,'steel');
    box(x,t-.51,.737,.933,.059,.07,'#f9d895','light');
  }
  box(0,t-.031,1.381,7.565,.082,1.916,shadow,'metal');
  for(const d of [-1,1])box(2.121*d,t-.083,1.92,2.362,.046,.175,'#ffdba8','light');
  // Layered header with deep side returns, ventilation grilles and
  // laminated glazing over the public entry. All depth is in site metres.
  box(0,3.451,.693,13.584,.637,.18,'#b9b9af');
  box(0,3.804,.592,13.868,.061,.467,'#657373','metal');
  box(0,3.102,.672,13.772,.037,.36,'#2c3840','metal');
  for(const d of [-1,1]){
    for(let j=0;j<4;j++){
      const x=d*(4.005+j*.734);
      box(x,2.403,1.579,.697,1.193,.112,'#263a45','metal');
      box(x-.36*d,2.407,1.689,.061,1.18,.179,white,'steel');
    }
    for(let j=0;j<7;j++){
      const x=d*(7.115+j*3.992);
      box(x,2.332,-2.037,.061,1.155,.422,steel,'steel');
      for(let k=0;k<7;k++){
        const u=x+.528*d*k;
        box(u,2.302,-2.018,.076,1.168,.293,white,'steel');
      }
    }
  }
  // Granite plinth with a splayed reveal and the narrow strip of windows
  // over the stone base. The projecting ends rise from the varying DEM.
  for(const d of [-1,1]){
    for(let j=0;j<10;j++){
      const a=3.733+j*2.852,b=Math.min(32.123,a+2.841);
      const z=j<1?2.021:j===1?.08:-1.762;
      const g0=Math.min(grade(d*a,z),grade(d*b,z))-.204;
      const step=(1.651-g0)/7;
      // Raked, shadowed backing closes the stone joints, particularly
      // when viewed uphill from the edge of the plaza.
      const backing=(x,k)=>[d*x,g0+step*k,z-.078*k-.005];
      quad(backing(a-.012,0),backing(b+.012,0),backing(b+.012,7),backing(a-.012,7),'#484a47','matte');
      for(let k=0;k<7;k++){
        const y=g0+step*(k+.49);
        // Stagger granite joints. Keep the backing solid and return the
        // dressed faces along the two setbacks by the glazed entry.
        const front=z-.078*k+.065;
        const cut=a+(b-a)*(k%2?.31:.69);
        const block=(start,end,shift)=>{
          const color=['#989fa3','#92999f','#a4a8ab','#8d969c','#9da5a8','#979ea2'];
          const tint=(3*j+5*k+shift+(d<0?1:0))%color.length;
          box(d*(start+end)*.5,y,front-1.382,end-start,step-.014,2.764,color[tint]);
          // Shadow joint at the toe of the stone course, progressively
          // darker at grade. Position above the lower projecting tread.
          const edge=(start+end)*.5*d;
          const joint=(x,h)=>[d*x,y-step*.5+h,front+.008];
          quad(joint(start,.007),joint(end,.007),joint(end,.029),joint(start,.029),k<2?'#565e53':'#666f73');
        };
        block(a,cut-.009,0);block(cut+.009,b,2);
      }
      for(let k=0;k<4;k++){
        const x=d*(a+(b-a)*(k+.5)/4);
        box(x,2.287,z-.53,(b-a)/4-.041,1.402,.111,'#2a383f','darkglass');
        box(x+.35,2.286,z-.446,.075,1.401,.177,white,'steel');
      }
      box(d*(a+b)/2,2.982,z-.637,b-a,.229,.833,steel,'steel');
      box(d*(a+b)/2,3.108,z-.624,b-a,.082,.834,white,'steel');
    }
    for(let k=0;k<2;k++){
      const x=(k===0?6.58:9.42)*d;
      box(x,1.485,k===0?1.306:-.585,.052,3.01,1.649,'#738184','metal');
    }
    // A shallow curved shoulder dips towards the barrel. Project the
    // standing seams forward of the sheet on the same radius.
    const shoulder=j=>{
      const t=j/22;
      return [d*(5.28+Math.sin(t*1.535)*1.885),.542-1.737*(1-Math.cos(t*1.535)),
        15.27+1.16*t*t];
    };
    for(let i=0;i<22;i++){
      const [x,z,top]=shoulder(i),[X,Z,peak]=shoulder(i+1);
      quad([x,3.714,z],[X,3.714,Z],[X,peak,Z],[x,top,z],i%2?'#8b909a':'#9599a1','steel');
      rod([x,top,z],[X,peak,Z],.074,.082,white,'steel');
      const a=i/22*1.535;
      box(x+.015*d*Math.sin(a),(top+3.714)*.5,z+.015*Math.cos(a),.023,top-3.714,.047,white,'metal',d*a);
    }
    // Laminated glass screens in front of the reading rooms, complete
    // with bolted outriggers, ledges and secondary seams.
    for(let i=0;i<6;i++){
      const x=7.212+i*4.032;
      const z=i===0?-.125:i===1?-1.019:-1.507;
      if(i===1||i===2){
        const up=i===1?-.125:-1.019;
        const join=(h,v)=>[d*(x-.032),h,v];
        quad(join(3.43,z),join(3.43,up),join(16.46,up),join(16.46,z),'#526777','metal');
        box(d*(x-.032),3.49,(z+up)*.5+.317,.089,.322,up-z+.032,'#8d9498','steel');
      }
      for(let j=0;j<3;j++){
        const lo=3.733+j*4.201;
        // Recessed shadow box behind the open joint between floors.
        // The bright folded nose catches the sky below the dark gasket.
        box(d*(x+2.014),lo-.044,z-.193,4.024,.331,.127,shadow,'metal');
        box(d*(x+2.014),lo+.006,z-.089,4.024,.049,.182,'#91a6b3','steel');
        box(d*(x+2.014),lo+.012,z+.012,4.024,.025,.029,'#c1cbce','steel');
        for(let k=0;k<2;k++){
          const u=d*(x+k*2.008);
          // The 72 laminated outer panes have their own shader in
          // library-scene.js. Slim blackout returns close the edge gap.
          box(u+d*1.004,lo+.054,z,1.987,.051,.048,shadow,'metal');
          for(const f of [1.711,2.117])
            box(u+d*1.004,lo+f,z+.024,2.002,.021,.042,shadow,'metal');
          for(const h of [lo+.236,lo+2.117,lo+3.971]){
            const x=u+d*.065;
            box(x,h,z+.061,.126,.079,.091,steel,'steel');
            box(x,h,z+.119,.056,.055,.041,white,'steel');
          }
          // Paired line fittings sit behind the outer laminate.
          for(const off of [.62,1.59]){
            const x=u+d*off;
            rod([x,lo+3.271,z-.101],[x,lo+3.286,z-1.044],.046,.051,'#bdd0d8','steel');
          }
          box(u,lo+2.02,z+.012,.046,4.136,.105,shadow,'metal');
          box(u+d*1.004,lo+.236,z+.029,2.005,.073,.079,steel,'steel');
        }
        box(d*x,lo+2.03,z+.106,.143,4.157,.326,green,'metal');
        for(const k of [-1,1]){
          const a=d*x+k*.16;
          rod([a,lo+3.897,z-1.212],[a,lo+4.157,z+.912],.107,.109,white,'steel');
          box(a,lo+4.156,z+.917,.134,.137,.102,white,'steel');
          // Glazed fins return toward the street with hard aluminum edges.
          box(a,lo+2.153,z+.308,.023,3.947,.522,'#638e9f','poolglass');
          box(a,lo+2.153,z+.569,.031,3.97,.047,white,'steel');
          for(const f of [1.29,2.72])
            box(a,lo+f,z+.32,.034,.044,.551,steel,'steel');
        }
        rod([d*x,lo+.196,z-.11],[d*x,lo+.355,z+.689],.112,.131,shadow,'steel');
        box(d*x,lo+.353,z+.705,.132,.144,.047,white,'steel');
      }
      box(d*(x+2.013),16.41,z-.12,4.017,.159,.454,white,'steel');
      box(d*(x+2.013),17.017,z-.19,4.034,1.05,.048,green,'poolglass');
      for(let j=0;j<4;j++)box(d*(x+.996*j),17.015,z-.194,.039,1.184,.088,white,'metal');
      box(d*(x+2.018),17.573,z-.145,4.035,.057,.08,white,'metal');
      box(d*(x+2.028),17.928,z-.71,4.034,.404,2.326,steel,'metal');
      // A joint at each screen bay leaves an expansion seam in the roll.
      rolledEdge(d*x,d*(x+4.012),17.928,z+.452,.204,true);
      rolledEdge(d*x,d*(x+4.012),3.493,z+.315,.176,false);
      box(d*(x+2.018),3.493,z+.087,4.029,.282,.464,'#aeb3aa','steel');
      box(d*(x+2.018),3.682,z+.261,4.029,.044,.129,'#80634b','metal');
      box(d*(x+2.018),3.319,z+.189,4.029,.051,.217,shadow,'metal');
    }
  }
  rod([-5.344,18.518,.34],[5.344,18.518,.34],.082,.084,shadow,'metal');
  for(let j=-2;j<=2;j++){
    box(j*2.135,15.845,.336,.059,5.35,.058,steel,'metal');
  }
  rod([-5.344,13.176,.34],[5.344,13.176,.34],.059,.078,steel,'metal');
  // Steel ribs over the nave extend past the glass on the plaza side.
  const roof=(i,z,r=0)=>{
    const t=(i/18-.5)*2.435;
    return [(7.316+r)*Math.sin(t),17.276+(4.269+r)*Math.cos(t),z];
  };
  for(const z of [.291,1.777,3.259]){
    path(Array.from({length:19},(_,i)=>roof(i,z)),.129,.154,white,'steel');
    for(let i=0;i<18;i++){
      if(z>.3){
        quad(roof(i,z,.04),roof(i+1,z,.04),roof(i+1,z-1.466,.04),roof(i,z-1.466,.04),green,'poolglass');
        rod(roof(i,z),roof(i,z-1.576),.064,.081,steel,'steel');
      }
    }
  }
  for(let i=-4;i<=4;i++){
    const x=1.317*i;
    box(x,11.091,.333,.043,14.867,.05,steel,'steel');
    rod([x,18.512,.332],roof(i+9,1.766),.057,.061,shadow,'metal');
  }
  m.sign('1958  Main Mall',point([4.514,1.324,1.714]),1.013,.216,angle);
}
function ladner(m){
  const b=world.buildings.find(o=>o[6]==='VBL10376'),r=b[3][0];
  const centre=[0,1].map(i=>r.reduce((sum,p)=>sum+p[i],0)/r.length);
  const angle=-Math.atan2(r[1][1]-r[0][1],r[1][0]-r[0][0]);
  const baseY=foundation(b).base;
  // As at Ladner, each corner is made up of 14 light boxes. The glass
  // stripes and face dimensions are estimates from Don Erhardt's UBC photo.
  for(let j=0;j<4;j++){
    const {box,quad}=walk(m,centre,angle+(j+.5)*Math.PI/2,baseY);
    const inner='#434a46',sill='#888d82',shade='#333b3d';
    box(0,14.651,2.911,.661,29.861,.114,inner,'steel');
    for(const d of [-1,1]){
      quad([d*.33,-.309,2.968],[d*.33,29.547,2.968],[d*.348,29.547,2.47],[d*.348,-.309,2.47],sill,'stone');
      box(.324*d,14.645,2.983,.046,29.842,.062,shade,'metal');
    }
    for(let k=0;k<14;k++){
      const h=.452+1.944*k;
      for(let t=0;t<6;t++){
        const y=h+.324*(t+.5);
        // A shallow folded diffuser inside each frame. Restrict geometry to
        // the exposed face, with separate dim returns at the retaining rails.
        const hue=t%2?['#8a4e11','#cc8119','#ffbc38']:['#0b3963','#1265bd','#379ffa'];
        const rim=[-.283,-.254,-.118,.118,.254,.283];
        for(let i=0;i<5;i++){
          const x=rim[i],X=rim[i+1];
          const front=u=>2.998-.024*(u/.283)**2;
          const a=front(x),b=front(X);
          quad([x,y-.148,a],[X,y-.148,b],[X,y+.148,b],[x,y+.148,a],hue[Math.min(i,4-i)],'light');
        }
        // Narrow cast lip on the underside catches warm reflected light.
        quad([-.29,y-.149,2.966],[.29,y-.149,2.966],[.29,y-.149,3.003],[-.29,y-.149,3.003],sill,'steel');
      }
      box(0,h,2.995,.633,.052,.046,inner,'metal');
    }
    const f=walk(m,centre,angle+j*Math.PI/2,baseY);
    // A single recessed plinth down to the lowest surveyed elevation. The
    // corners overlap under the light channels and cannot expose a thin sky
    // slit where the vertical precast panels stop above the sloping pavers.
    const foot=Math.min(...[-1.97,0,1.97].map(x=>f.grade(x,2.055)))-.17;
    f.box(0,(foot+.144)/2,1.984,4.046,.144-foot,.156,'#79776e','concrete');
    f.box(0,.129,2.068,4.038,.066,.056,'#a9a494','stone');
    f.box(0,.086,2.065,4.029,.019,.028,'#444541','metal');
    // Recessed chambers of the carillon around the existing working dial.
    for(let k=0;k<7;k++){
      f.box(-1.1325+.375*k,30.681,2.18,.19,2.729,.054,shade,'metal');
      f.box(-1.1325+.375*k,30.681,2.216,.019,2.06,.029,'#9a8050','light');
    }
    f.box(0,32.116,2.193,3.632,.094,.194,inner,'metal');
    f.box(0,29.225,2.191,3.472,.136,.186,sill,'metal');
    const p=(i,r)=>[r*Math.sin(i*Math.PI/24),34.18+r*Math.cos(i*Math.PI/24),2.184];
    for(let i=0;i<48;i++)f.quad(p(i,1.086),p(i+1,1.086),p(i+1,1.186),p(i,1.186),sill,'steel');
    f.box(0,36.923,2.199,4.119,.067,.161,inner,'steel');
  }
}
export function libraryDetails(m){
  barber(m);
  koerner(m);
  ladner(m);
}
