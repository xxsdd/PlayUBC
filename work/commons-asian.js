import {plants as flora,markPlant,plantAt,shrubAt,named} from './plants29.js'
// Asian Centre, 1871 West Mall. Local X points toward the C.K. Choi
// garden and local +Z toward Memorial Rd. Survey in commons-study/asian.
// The VBL ring follows the roof projection, not the doors beneath it.
const yaw=Math.atan2(40.2,-21.3),C=Math.cos(yaw),S=Math.sin(yaw);
const centre=[-782.7,71.125],wall=19.46,door=17.81,mid=-1,bridge=32.16;
const bell=[21.23,39.47]; // square notch in UBC hardscape 1281
const place=(x,z)=>[centre[0]+C*x+S*z,centre[1]-S*x+C*z];
export function asianObstacles(){
  const rings=[],rect=(l,r,a,b)=>rings.push([[l,a],[r,a],[r,b],[l,b]]);
  rings.push([[-wall,-wall],[wall,-wall],[wall,wall],[1.16,wall],
      [1.16,door],[-3.16,door],[-3.16,wall],[-wall,wall]]);
  // The small reflecting beds flank the bridge. The principal opening,
  // the side walk under the eave and the garden cross-path remain clear.
  for(const d of [-1,1]){
    const x=mid+d*1.94;
    rect(x-.19,x+.19,19.46,bridge);
  }
  rect(-19.4,-3.11,19.46,27.81);
  rect(1.11,19.4,19.46,27.81);
  const [u,v]=bell;
  rect(u-2.31,u+2.31,v-2.3,v+2.3);
  return rings.map(r=>r.map(p=>place(...p)));
}

function frame(g,base,k=0){
  const c=Math.cos(k*Math.PI/2),s=Math.sin(k*Math.PI/2);
  const site=(x,z)=>place(x*c+z*s,z*c-x*s);
  const at=([x,y,z])=>{const [u,v]=site(x,z);return [u,base+y,v];};
  const ground=(x,z)=>g.ground(...site(x,z))-base;
  const box=(x,y,z,w,h,d,color,finish='metal',a=0)=>g.box(at([x,y,z]),[w,h,d],color,finish,yaw+k*Math.PI/2+a);
  const beam=(p,q,w,d,color,finish='steel')=>g.beam(at(p),at(q),w,d,color,finish);
  const quad=(p,q,r,t,color,finish='metal')=>g.quad([p,q,r,t].map(at),color,finish);
  const tri=(p,q,r,color,finish='metal')=>g.tri([p,q,r].map(at),color,finish);
  const sign=(t,p,w,h,fg,bg)=>g.sign(t,at(p),w,h,yaw+k*Math.PI/2,fg,bg);
  function lathe(x,y,z,profile,n,col,kind='concrete'){
    const point=([r,h],i)=>[x+r*Math.cos(i*Math.PI*2/n),y+h,z+r*Math.sin(i*Math.PI*2/n)];
    for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
      const a=profile[j-1],b=profile[j];
      quad(point(a,i),point(b,i),point(b,i+1),point(a,i+1),col,kind);
    }
  }
  return {ground,box,beam,quad,tri,sign,lathe,at,g};
}

const eave=4.052,lip=4.659,ridge=18.81,edge=22.79,eye=3.41;
const metal='#384049',brass='#99734e',concrete='#a7a494',black='#242725',lamp='#ffefc4';
function tiledRoof(f,k){
  const {box,beam,quad}=f;
  // Slender overlapping metal courses. Folded lips catch grazing light
  // separately from the broad top faces and dark underside of the eave.
  const level=z=>lip+(edge-z)*(ridge-lip)/(edge-eye);
  const row=(z,h)=>[-z,level(z)+h,z];
  const other=([x,y,z])=>[-x,y,z];
  const slate=['#c7c9d0','#c2c5cb','#bec5d0','#c6c7ce'];
  const N=164;
  for(let i=0;i<N;i++){
    const z=edge-i*(edge-eye)/N,Z=edge-(i+1)*(edge-eye)/N;
    const a=row(z,.011),b=row(Z,0),c=row(z,0);
    quad(a,other(a),other(b),b,slate[(17*i+i%7)%4]);
    quad(c,other(c),other(a),a,'#919298');
  }
  beam([eye,ridge+.023,eye],[edge,lip+.023,edge],.084,.061,'#646974','metal');
  for(let i=0;i<6;i++){
    const dz=i*.009;
    box(0,eave+(i+.5)*.101,edge+dz,edge*2+.012*i,.096,.084,'#858992');
  }
  box(0,eave-.081,edge-.26,edge*2,.162,.506,'#262d2c');
  box(0,eave-.083,(edge+wall)/2-.275,edge*2-.89,.12,edge-wall-.45,'#393d39');
  for(let j=0;j<17;j++)
    box(0,eave-.147,wall+.157*j,edge*2-.88,.023,.027,black);
  // Snow stops on the principal roof slope. Fewer are needed over
  // the wooded service sides. Keep the central hip clear of hardware.
  if(k===0){
    for(let j=0;j<19;j++){
      const z=edge-.35-j*.863;
      let n=j<4?4+j*2:Math.min(11,Math.floor((z-1)/.772));
      for(let i=-n;i<=n;i++){
        const x=(i+.5*(j%2))*.779;
        const h=level(z);
        box(x,h+.089,z,.038,.166,.063,'#3e4447');
        box(x,h+.17,z,.149,.032,.053,'#6a6e71');
      }
    }
  }
  if(k===1||k===3){
    for(let i=0;i<36;i++){
      const z=edge-.571-i*.519;
      box(.04,level(z)+.158,z,.518,.083,.193,'#343941');
      for(const x of [-.154,.221])box(x,level(z)+.085,z,.042,.183,.08,'#4b5057');
    }
    beam([.04,level(22.1)+.31,22.1],[.04,level(4.1)+.31,4.1],.029,.025,'#b1b6b4');
  }
}
function monitor(f,k){
  const {beam,quad,box,tri}=f;
  // Sanyo lantern. The glazing angles out to the top. Raked bracing
  // and the raised central spar make the double chevron silhouette.
  const panel=(u,t)=>[u*(eye+t*.455),ridge+t*(1.49+(1-Math.abs(u))*2.034),eye+t*.579];
  const glaze='#9ab1b2';
  box(0,ridge+.042,eye,2*eye+.09,.148,.169,brass);
  for(let j=0;j<6;j++){
    const u=(j-3)/3,v=u+1/3;
    quad(panel(u,0),panel(v,0),panel(v,1),panel(u,1),glaze,'skyglass');
    beam(panel(u,0),panel(u,1),.098,.094,brass);
    beam(panel(u,.48),panel(v,.48),.092,.087,brass);
    beam(panel(u,1),panel(v,1),.162,.153,brass);
    const inward=([x,y,z])=>[x,y,z-.38];
    if(j%2===1)beam(inward(panel(u,0)),inward(panel(v,1)),.092,.107,'#89664b');
  }
  for(const d of [-1,1]){
    const p=(x,z,h)=>[x*d,h,z];
    const top=(u,z)=>p(u*3.865,z,22.37-u*2.033);
    tri(top(0,0),top(1,3.99),top(0,3.99),'#98a095','poolglass');
    // Exposed top purlins with round daylight between their ends.
    for(let j=0;j<4;j++){
      const z=3.98+j*.138;
      beam(top(0,z),top(1,z),.073,.108,j===3?'#c49b69':'#a78358');
    }
    beam(top(1,3.982),p(0,0,22.37),.119,.104,brass);
    beam(p(0,4.414,22.371),p(3.91,4.414,20.355),.152,.172,brass);
  }
  beam([0,22.37,0],[0,22.37,4.72],.246,.332,'#896548');
  beam([0,22.38,4.46],[0,22.61,4.949],.242,.354,'#866142');
  box(0,22.865,4.674,.218,.88,.253,'#a88254');
  if(k===0)box(0,ridge-.11,0,eye*2,.22,eye*2,'#586367','metal');
}

function facades(f,k){
  const {box,beam,quad,sign,lathe,ground}=f;
  const z=wall,glass='#749190',lintel='#4a4f49';
  // Narrow perimeter mullions and rounded concrete piers. The entrance
  // side has taller lobby windows over the two reflection pools. The
  // low garden retaining wall is adjusted independently under each bay.
  function run(a,b,n,first,front=false){
    const bay=(b-a)/n;
    box((a+b)*.5,3.835,z-.087,b-a,.283,.252,lintel);
    for(let i=0;i<n;i++){
      const X=a+bay*i,Y=X+bay,x=X+bay*.5;
      const foot=Math.min(ground(X,z),ground(x,z),ground(Y,z))-.34;
      const lower=Math.max(first,ground(X,z)+.236,ground(Y,z)+.236,ground(x,z)+.236);
      const nLite=front?3:4;
      box(x,(foot+lower)/2,z-.156,bay+.001,lower-foot,.304,concrete,'concrete');
      if(!front)box(x,lower-.353,z-.009,bay,.681,.086,lintel);
      box(x,3.71,z-.151,bay,.341,.33,concrete,'concrete');
      lathe(X,0,z,[[.179,foot],[.179,3.876]],12,'#999787');
      const head=front?3.36:3.47;
      for(let j=0;j<nLite;j++){
        const x=X+(j+.5)*bay/nLite,w=bay/nLite;
        const lit=front?(i+j)%7!==6:(k*5+i*4+j*7)%11<3;
        const kind=lit?'warmglass':(k+i+j)%3?'glass':'darkglass';
        box(x,(lower+head)/2,z-.028,w-.028,head-lower,.055,glass,kind);
        if(lit){
          box(x,head-.195,z+.004,w-.162,.021,.014,'#f3d69d','light');
          if(front)box(x,head-.256,z+.004,w-.164,.014,.014,'#cca878','light');
        }
        box(x-w/2,(lower+head)/2,z+.045,.063,head-lower,.108,black);
        if(!front&&(i+j*2+k)%7===1){
          const x1=x-w/2+.065,x2=x+w/2-.065;
          quad([x1,lower+.07,z+.215],[x2,lower+.07,z+.215],
            [x2,lower+.612,z+.048],[x1,lower+.612,z+.048],glass,'darkglass');
          box(x,lower+.061,z+.219,w-.12,.053,.053,black);
        }
      }
      const cuts=front?[lower,1.109,1.694,2.249,2.72,head]:[lower,lower+.592,head];
      for(const y of cuts)box(x,y,z+.042,bay,.056,.107,black);
      box(x,(head+3.73)/2,z-.005,bay,3.73-head,.077,lintel);
      if(front)box(x,3.561,z+.185,bay*.69,.036,.09,lamp,'light');
    }
    lathe(b,0,z,[[.184,ground(b,z)-.26],[.184,3.889]],12,'#a4a394');
  }
  if(k!==0){
    run(-wall,wall,8,.908);
    return;
  }
  run(-wall,-7.165,3,.658,true);
  run(1.156,wall,4,.207,true);
  box(-5.159,1.587,z-.079,4.031,4.67,.624,concrete,'concrete');
  box(-4.837,2.396,z+.27,3.517,.267,.102,'#252a27');
  sign('Asian Centre',[-5.632,2.394,z+.337],1.519,.191,'#f1f0dc','#252a27');
  // External soffit, side reveals and bronze double doors recessed
  // from the shoulder of the entrance. Hardware is outside the glass.
  const P=mid;
  for(const d of [-1,1]){
    const x=P+2.121*d;
    box(x,1.707,(z+door)/2,.132,4.31,z-door+.05,'#756e61','concrete');
    box(P+2.085*d,1.712,z+.019,.081,3.597,.089,black);
    for(const h of [1.158,1.749,2.282,2.714,3.349]){
      box(x-.085*d,h,(z+door)/2,.047,.047,z-door,'#302f2c');
    }
  }
  box(P,1.75,door-.13,4.339,3.98,.197,'#544537','wood');
  box(P,3.663,(door+z)/2,4.34,.502,z-door+.06,black);
  for(const x of [-1.328,0,1.328])box(P+x,3.392,door+.825,.19,.042,.187,lamp,'light');
  box(P,3.689,21.096,4.834,.399,3.497,black);
  for(const x of [P-2.328,P+2.328])box(x,3.475,21.143,.044,.034,3.359,'#fcdb8c','light');
  for(const d of [-1,1]){
    const x=P+d*.498;
    box(x,1.158,door+.055,.978,2.2,.108,black);
    box(x,1.248,door+.106,.844,1.92,.052,'#749393','warmglass');
    box(x,.201,door+.124,.874,.116,.054,'#765b3a');
    box(x,1.072,door+.159,.852,.057,.046,black);
    box(x-d*.375,1.179,door+.216,.042,.442,.047,'#b49c72');
    for(const y of [.976,1.379])box(x-d*.375,y,door+.178,.041,.041,.119,'#b49c72');
    const X=P+d*1.521;
    box(X,1.392,door+.019,.997,2.683,.046,'#8a8e83','warmglass');
    for(const y of [.071,.951,1.535,2.299,2.704])box(X,y,door+.067,1.036,.053,.066,black);
    for(const a of [1.003,2.053])box(P+d*a,1.684,door+.108,.073,3.328,.127,black);
  }
  for(let j=0;j<3;j++)box(P+1.384*(j-1),3.008,door+.032,1.349,.514,.048,'#9c9173','warmglass');
  for(const y of [2.311,2.703,3.294])box(P,y,door+.098,4.171,.079,.146,black);
  sign('1871 West Mall',[P,2.538,door+.159],1.711,.252,'#e6d7b2','#554c3b');
  box(P,.003,door+.712,4.089,.043,1.482,'#514c44','matte');
}

function approach(f){
  const {ground,box,quad,beam}=f;
  const pave='#b7b2a7';
  const on=(x,z)=>ground(x,z)+.132;
  const deck=(x,z)=>z<20.5?.028+.062*(20.5-z)/2.8:on(x,z);
  // A continuous, gently draped apron, surveyed at both edges. Avoid
  // a stepped slab above ground at the low side of the approach.
  function strip(rows,height,material,color,n){
    for(let i=1;i<rows.length;i++){
      const pt=(s,j)=>{
        const [x,X,z]=rows[s],t=x+(X-x)*j/n;
        return [t,height(t,z),z];
      };
      for(let j=0;j<n;j++)quad(pt(i-1,j),pt(i-1,j+1),pt(i,j+1),pt(i,j),color,material);
    }
  }
  const rows=[[mid-2.09,mid+2.09,door+.22],[mid-2.12,mid+2.12,19.61]];
  for(let z=21;z<bridge;z+=1.581)rows.push([mid-2.12,mid+2.12,z]);
  rows.push([mid-2.12,mid+2.12,bridge]);
  strip(rows,deck,'concrete',pave,4);
  strip([rows.at(-1),[-7.65,4.19,33.525],[-5.378,3.14,35.69],[-4.23,2.671,37.23],
    [-3.96,2.44,39.086],[-4.08,2.48,41.26],[-4.51,2.63,43.34],[-5.45,2.887,45.38],
    [-6.964,3.314,46.84],[-8.43,3.984,48.127],[-10.02,5.283,49.37]],on,'concrete',pave,8);
  for(const d of [-1,1]){
    const x=mid+d*1.963;
    for(let i=2;i<rows.length;i++){
      const z=rows[i-1][2],Z=rows[i][2],a=deck(x,z),b=deck(x,Z);
      beam([x,a+.258,z],[x,b+.258,Z],.387,.531,'#86857b','stone');
      beam([x,a+.538,z],[x,b+.538,Z],.396,.057,'#c3beb0','stone');
    }
    // Narrow water gardens either side of the walkway. Surface follows
    // the mapped grade, with inset granite coping and deep dark reveals.
    const inner=mid+d*2.108;
    for(let j=0;j<12;j++){
      const a=inner+(d*19.4-inner)*j/12,b=inner+(d*19.4-inner)*(j+1)/12;
      for(let h=0;h<6;h++){
        const z=19.49+1.38*h,Z=z+1.38;
        const bed=(x,v,o)=>[x,ground(x,v)+o,v];
        quad(bed(a,z,.068),bed(b,z,.068),bed(b,Z,.068),bed(a,Z,.068),'#2b4239','metal');
        quad(bed(a,z,.086),bed(b,z,.086),bed(b,Z,.086),bed(a,Z,.086),'#4e746b','poolglass');
      }
      const z=27.81;
      beam([a,on(a,z)+.095,z],[b,on(b,z)+.095,z],.239,.436,'#777362','concrete');
      beam([a,on(a,z)+.32,z],[b,on(b,z)+.32,z],.248,.047,'#c4b49b','concrete');
    }
  }
}

function garden(f){
  const {ground,beam,tri,quad}=f;
  let seed=197004;
  const rnd=()=>{seed=Math.imul(1664525,seed)+1013904223|0;return(seed>>>0)/4294967296;};
  const leafy=['#425334','#61713d','#738349','#687138','#575f39','#49582f'];
  const blue=['#394936','#46523c','#58664d','#444f39','#526242','#405134'];
  const rock=['#827c6f','#938979','#786e5f','#71695e','#98917d','#8c856e'];
  let leafSeed=8361;
  const rand=()=>{leafSeed=Math.imul(1103515245,leafSeed)+12345|0;return (leafSeed>>>0)/4294967296;};
  // Leaf tips on the exposed portions of the garden-facing crowns.
  // Vary the tangent and droop to break up the outlines from the path.
  function tips(x,y,z,w,h,d,pine){
    const colors=pine?['#617456','#819279','#566a51','#405844']:['#89934a','#859551','#677938','#919752'];
    const count=pine?20:35;
    for(let i=0;i<count;i++){
      const a=i*2.39996+rand()*.246,c=Math.cos(a),s=Math.sin(a);
      const f=rand()*.934-.08,r=Math.sqrt(1-f*f)*(.76+.248*rand());
      const X=x+c*r*w,Y=y+h*f,Z=z+s*r*d;
      const span=(pine?.072:.061)*(.56+rand()*.56);
      const l=(.74+rand())*(pine?.13:.101),droop=(f+rand()*.72-.31)*l;
      const color=colors[Math.floor(rand()*4)];
      tri([X-s*span,Y,Z+c*span],[X+c*l,Y+droop,Z+s*l],[X+s*span,Y+.013,Z-c*span],color,'matte');
    }
  }
  // Each plant forms a shallow asymmetric dome. The upper polygons
  // receive the pale leaf tips, with an irregular rim of smaller tufts.
  function heap(x,y,z,rx,h,rz,palette,n=7){
    const mix=palette===rock?'stone':'turf';
    const shift=rnd()*6.28,shade=()=>palette[Math.floor(rnd()*6)];
    const pt=[x+rx*(rnd()-.5)*.42,y+h,z+rz*(rnd()-.5)*.42];
    const band=(v,q)=>Array.from({length:n},(_,i)=>{
      const a=shift+i*2*Math.PI/n+(rnd()-.5)*.23,r=q*(.88+rnd()*.26);
      return [x+rx*r*Math.cos(a),y+(v+.19*(rnd()-.5))*h,z+rz*r*Math.sin(a)];
    });
    const lo=band(-.67,.53),rim=band(-.14,1),hi=band(.62,.71);
    if(palette!==rock&&n<=5&&Math.abs(x)<12.5)tips(x,y,z,rx,h,rz,palette===blue);
    for(let j=0;j<n;j++){
      const t=(j+1)%n;
      if(y-.67*h>ground(x,z))tri(lo[t],lo[j],[x,y-.75*h,z],palette[0],mix);
      quad(lo[j],lo[t],rim[t],rim[j],palette[0],mix);
      quad(rim[j],rim[t],hi[t],hi[j],shade(),mix);
      tri(hi[j],hi[t],pt,shade(),mix);
    }
  }
  function shrub(x,z,r,h,pal=leafy){
    const y=ground(x,z)+.36*h;
    const foot=f.at([x,y,z])
    markPlant(f.g,pal===blue?flora.salal:shrubAt(foot[0],foot[2]),foot)
    heap(x,y,z,r,h,r*.72,pal,10);
    for(let i=0;i<10;i++){
      const t=i*.628+.069*rnd(),a=.55+.278*rnd(),w=.236+.147*rnd();
      heap(x+r*a*Math.cos(t),y+h*(1.14-a),z+r*.73*a*Math.sin(t),r*w,h*.357,r*w*.83,pal,5);
    }
    f.g.cycle?.()
  }
  for(const [x,z,w,h] of [[-4.62,30.26,1.55,.691],[-7.24,28.87,1.31,.657],[-3.95,31.01,.818,.616],
      [-6.52,29.09,.65,.427],[-9.84,30.123,1.545,.858],[2.896,30.85,1.473,.759],[4.651,29.56,1.433,.86],
      [7.215,29.315,1.254,.684],[9.18,29.163,1.428,.897],[11.815,29.384,1.772,.923],
      [13.899,28.664,.971,.943],[16.619,29.187,1.33,1.189],[-13.45,29.365,1.701,.953],
      [-16.413,29.347,1.541,1.181],[-18.956,29.886,1.602,1.25],[-21.663,30.023,1.353,.909],
      [-6.602,37.782,.971,.894],[-5.209,39.283,.963,.557],[4.252,40.947,1.351,.794],
      [17.565,43.674,1.634,.924],[23.513,44.221,1.723,1.21],[25.743,40.012,1.233,1.059]])
    shrub(x,z,w,h,rnd()<.74?leafy:blue);
  for(const [x,z,r,h] of [[-8.08,30.61,.726,.864],[-7.418,31.169,.427,.233],[-5.631,38.03,.84,.47],
    [-7.58,37.184,1.005,.521],[6.341,30.37,.835,.523],[7.64,30.408,.521,.351],[13.678,29.826,.829,.406],
    [18.421,43.88,.92,.686],[17.745,42.591,.432,.377],[16.746,42.751,.889,.46],[-23.752,29.367,.9,.61]]){
    const y=ground(x,z);heap(x,y+h*.275,z,r,h,r*.827,rock,8);
  }
  const branch='#483c31';
  function pine(x,z,h,r){
    const pt=f.at([x,ground(x,z),z])
    markPlant(f.g,named.get('Pinus thunbergii'),pt)
    const T=(x0,u,z0)=>[x+r*x0,ground(x,z)+h*u,z+r*z0];
    beam(T(0,-.03,0),T(-.094,.579,-.063),.182,.157,branch,'wood');
    beam(T(-.094,.579,-.063),T(.07,.989,.028),.122,.114,branch,'wood');
    for(let k=0;k<10;k++){
      const t=k*2.404,v=.374+.063*k,a=(.968-.055*k)*(.876+rnd()*.294),w=(.54-k*.017)*r;
      const u=Math.cos(t)*a,s=Math.sin(t)*a*.75;
      const A=T(-.063,v-.167,0),B=T(u*.731,v-.047,s*.682),M=T(u,v,s);
      beam(A,B,.079,.069,branch,'wood');beam(B,M,.042,.046,branch,'wood');
      heap(...M,w,h*.061,w*.81,blue);
      for(let i=0;i<5;i++){
        const q=i*1.257;
        heap(M[0]+Math.cos(q)*w*.69,M[1]+h*(.006+rnd()*.033),M[2]+Math.sin(q)*w*.499,
          w*.388,h*.038,w*.304,blue,5);
      }
    }
    heap(...T(.071,1,.023),r*.449,h*.072,r*.418,blue);f.g.cycle?.()
  }
  pine(-8.021,29.16,4.29,1.843);
  pine(4.338,29.18,3.13,1.841);
  pine(5.617,29.326,2.51,1.616);
  pine(-14.382,29.38,4.703,2.116);
  pine(16.632,29.171,3.621,2.291);
  // The individual stepping stones head from the Pacific Bell back
  // toward the front entrance. Height follows the pedestrian surface.
  for(let j=0;j<19;j++){
    const x=2.404+j*.815,z=37.45+2.31*Math.sin(j*.149+.167);
    const at=(x,z)=>[x,ground(x,z)+.156,z];
    quad(at(x-.307,z-.268),at(x+.296,z-.19),at(x+.297,z+.224),at(x-.334,z+.207),
      j%2?'#a49e87':'#b1a997','stone');
  }
}

function pacificBell(f){
  const {ground,box,quad,beam,lathe}=f;
  const [X,Z]=bell,base=Math.max(...[-2.29,2.29].flatMap(x=>[-2.29,2.29].map(z=>ground(X+x,Z+z))))+.24;
  const post='#765338',ash='#9f7551',tile='#454f58',stone='#978d7f',bronze='#485349';
  const block=(x,y,z,w,h,d,c,m='wood')=>box(X+x,base+y,Z+z,w,h,d,c,m);
  const at=(x,h,z)=>[X+x,base+h,Z+z];
  block(0,-.402,0,4.62,.799,4.63,'#736e66','stone');
  block(0,-.079,0,4.722,.158,4.724,stone,'stone');
  for(let i=-2;i<=2;i++)block(i*.852,.006,0,.841,.013,4.478,'#a39c90','stone');
  for(const d of [-1,1]){
    for(const s of [-1,1]){
      const x=d*1.199,z=s*1.17;
      block(x,.157,z,.574,.286,.573,stone,'stone');
      block(x,1.653,z,.333,2.836,.336,post);
      for(let k=0;k<3;k++)block(x,2.477+k*.273,z,.664+k*.193,.17,.647+k*.196,ash);
      beam(at(x,2.363,z),at(x*.474,3.001,z),.16,.167,post,'wood');
      beam(at(x,2.363,z),at(x,3.001,z*.479),.16,.167,post,'wood');
    }
    block(d*1.199,2.694,0,.214,.201,3.514,post);
    block(0,2.754,d*1.17,3.493,.244,.202,post);
    block(0,3.262,d*1.17,4.588,.227,.282,ash);
    for(let h of [3.462,3.841,4.064])block(0,h,d*1.17,(4.682-h)*2.593,.203,.23,post);
    for(let i=-7;i<=7;i++){
      const z=i*.309;
      block(z,.535,d*2.21,.049,1.039,.058,ash);block(d*2.21,.535,z,.058,1.039,.049,ash);
    }
    block(0,1.071,d*2.21,4.51,.099,.106,post);
    block(d*2.21,1.071,0,.106,.099,4.51,post);
    // Cedar bargeboards below a curved tiled gable. Eaves sweep up
    // at the four corners. Each tile cap follows the same profile.
    const pt=(u,v,h=0)=>at(2.522*u*d,3.216+1.608*(1-u)**2+.25*v**4+h,2.531*v);
    for(let i=0;i<10;i++)for(let j=0;j<12;j++){
      const a=i/10,b=a+.1,t=(j-6)/6,T=t+1/6;
      quad(pt(a,t),pt(a,T),pt(b,T),pt(b,t),tile);
      beam(pt(a,t,.034),pt(b,t,.034),.081,.072,'#57616b');
      if(j%2===0)beam(pt(a,t,-.102),pt(b,t,-.102),.109,.193,ash,'wood');
      if(j===0||j===11){
        const f=j===0?-1:1;
        beam(pt(a,f,-.125),pt(b,f,-.125),.156,.252,post,'wood');
        beam(pt(a,f,.015),pt(b,f,.015),.196,.069,'#7a8488');
      }
    }
  }
  block(0,4.893,0,.294,.34,5.216,tile,'metal');
  block(0,3.411,0,.358,.378,3.082,post);
  block(0,3.047,0,.145,.408,.149,'#383c35','steel');
  const profile=[[.553,1.096],[.551,1.178],[.485,1.266],[.426,2.194],[.41,2.46],[.35,2.593],[.133,2.686],[.105,2.94]];
  lathe(X,base,Z,profile,22,bronze,'metal');
  for(const y of [1.184,1.302,1.88,2.37]){const r=.504-.067*(y-1.3);lathe(X,base,Z,[[r,y],[r,y+.038]],22,'#777355','metal');}
  for(let i=0;i<18;i++)for(let j=0;j<3;j++){
    const a=i*Math.PI/9,r=.446;
    block(Math.cos(a)*r,2.051+j*.112,Math.sin(a)*r,.05,.061,.047,'#847550','metal');
  }
}
export function asian(g,b){
  // Set the ridge from the highest surveyed point. Maintain a low,
  // level entrance while the pane sills track the grade independently.
  const highest=Math.max(...b[3][0].map(p=>g.ground(...p)),g.base-.18);
  const base=highest-.429;
  for(let k=0;k<4;k++){
    const f=frame(g,base,k);
    facades(f,k);tiledRoof(f,k);monitor(f,k);
    if(k===0){approach(f);garden(f);pacificBell(f);}
  }
}
