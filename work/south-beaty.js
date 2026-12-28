// Beaty Biodiversity Centre, Patkau Architects. The local grid is the 28°
// campus frame. Plan and section 16/17 in south-study/beaty/sources.json.
// Positions and levels reconstructed from two survey rings, photographs and
// the 6.5 m structural rhythm. Only public ground-level passages are playable.
const yaw=28*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
const xy=(u,v)=>[u*c+v*s,v*c-u*s];
const xyz=([u,y,v])=>[u*c+v*s,y,v*c-u*s];
const rect=(x,z,X,Z)=>[[x,z],[x,Z],[X,Z],[X,z]].map(p=>xy(...p));
const column=(u,v,r=.23)=>rect(u-r,v-r,u+r,v+r);
const glass='#769299',steel='#536068',nickel='#a4adaf',warm='#ffe4b2',shadow='#37424a',
      plaster='#dedad0',slate='#545959',grate='#8f9b9d',ash='#b5b3ac',charcoal='#202b2c';
const canopy=[-417.83,-411.35,-404.87].flatMap(x=>[x===-417.83?272.28:271.08,277.68].map(z=>[x,z]));
const arcade=Array.from({length:12},(_,i)=>[-419.6+i*6.12,262.24]);
const seating=[[-398.4,-390.2],[-389.8,-377.55],[-377.1,-363.2],[-362.7,-356.4]];
const hall=b=>b[3][0].length===4;
export function beatyObstacles(b){
  // The east passage under the laboratories is visible in the architect's
  // plan and in photograph 10. Keep the measured shared path clear.
  if(!hall(b))return [
    rect(-341,261.14,-331.04,272.46),rect(-345,267.31,-341,272.46),
    rect(-345,278.64,-331.04,342.75),rect(-331.04,279.92,-323.22,344.78),
    rect(-399.67,310.64,-345,318),rect(-397.66,318,-345,319.53),
    rect(-399.63,319.53,-345,326.94),rect(-398.07,326.94,-379.88,329.67),
    rect(-399.63,329.67,-379.88,349.27),rect(-399.63,349.27,-387.13,356.61),
    rect(-385.53,349.27,-379.88,351.24),
    ...seating.map(([a,b])=>rect(a,281.6,b,282.28))
  ];
  return [b[3][0],...canopy.map(p=>column(...p))];
}
export function aerlObstacles(){
  return [rect(-418.91,243.89,-352.68,255.14),rect(-420.6,255.14,-351.1,260.06),
          ...arcade.map(p=>column(...p))];
}

function frame(g){
  const y=(u,v)=>g.ground(...xy(u,v));
  const Q=(a,b,d,e,col,k='concrete')=>g.quad([a,b,d,e].map(xyz),col,k);
  const T=(a,b,d,col,k='concrete')=>g.tri([a,b,d].map(xyz),col,k);
  const B=(x,h,z,w,l,d,col,k='concrete',r=0)=>g.box(xyz([x,h,z]),[w,l,d],col,k,yaw+r);
  const bar=(a,b,w,d,col,k='steel')=>g.beam(xyz(a),xyz(b),w,d,col,k);
  const sign=(text,x,h,z,w,d,col,bg,r=0)=>g.sign(text,xyz([x,h,z]),w,d,yaw+r,col,bg);
  const face=(x,z,X,Z,lo,hi,col,k)=>Q([x,lo,z],[X,lo,Z],[X,hi,Z],[x,hi,z],col,k);
  const path=(x,z,h)=>[x,y(x,z)+h,z];
  let seed=873489;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Each step is short enough to follow the local triangular DEM.
  function paving(x,z,X,Z,col,d=.119,k='pavers',step=3){
    const a=Math.ceil((X-x)/step),b=Math.ceil((Z-z)/step);
    for(let i=0;i<a;i++)for(let j=0;j<b;j++){
      const p=(m,n)=>path(x+(X-x)*(i+m)/a,z+(Z-z)*(j+n)/b,d);
      Q(p(0,0),p(0,1),p(1,1),p(1,0),col,k);
    }
  }
  function bay(x,z,X,Z,lo,hi,n,k='glass',col=glass){
    for(let j=0;j<n;j++){
      const u=x+(X-x)*j/n,v=z+(Z-z)*j/n;
      const top=hi,base=Math.max(lo,y(u,v)+.143,y(u+(X-x)/n,v+(Z-z)/n)+.143);
      if(top<=base)continue;
      face(u,v,u+(X-x)/n,v+(Z-z)/n,base,top,col,typeof k==='function'?k(j):k);
      B(u,(base+top)/2,v,.062,top-base,.065,nickel,'metal');
    }
    for(const h of [lo,hi])bar([x,h,z],[X,h,Z],.108,.081,steel);
  }
  return {Q,T,B,bar,sign,y,face,path,random,paving,bay};
}

// Big Blue. This anatomical approximation is articulated on a 26 m centre
// curve. It uses independent vertebrae, arched ribs and paired mandibles,
// modelled in the round since the specimen is seen from both sides.
function whale({Q,T,B,bar}){
  const centre=-411.34;
  const ivory='#efd398',ochre='#d6ad7c',bone='#f3dfb5',cut='#b89367';
  const gradient=[ivory,'#ffffda','#f3dfad','#d6b583','#b39264','#97764d','#c3a171','#e3c68a'];
  const pt=([f,y,r])=>[centre+r,y,286.38+f];
  function tube(rows,col,steps=6){
    const ring=(i,k)=>{
      const [f,y,r,w,h]=rows[i],a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)];
      const phi=Math.atan2(b[1]-a[1],b[0]-a[0]),theta=k*Math.PI*2/steps;
      const v=h*Math.cos(theta);
      return pt([f-v*Math.sin(phi),y+v*Math.cos(phi),r+w*Math.sin(theta)]);
    };
    for(let i=1;i<rows.length;i++)for(let k=0;k<steps;k++)
      Q(ring(i-1,k),ring(i-1,k+1),ring(i,k+1),ring(i,k),k===0?col:gradient[Math.floor(8*k/steps)],'matte');
    for(const i of [0,rows.length-1])for(let k=1;k<steps-1;k++)T(ring(i,0),ring(i,k),ring(i,k+1),cut,'matte');
  }
  const spine=f=>97.87+.34*Math.sin((f-4.2)*.29)-1.03*Math.exp(-(((f-2.5)/3.53)**2));
  const connect=(a,b,w,col,d=w)=>bar(pt(a),pt(b),w,d,col,'matte');
  // Tapered tail vertebrae, the lumbar arch and progressively shorter neck.
  const fs=Array.from({length:65},(_,j)=>{
    const t=j/64;
    return 18.72*(t-.121*Math.sin(t*Math.PI*2));
  });
  for(let i=0;i<64;i++){
    const f=fs[i],F=fs[i+1],m=.5*(f+F),r=.052+.176*Math.min(1,f/6),top=spine(m);
    tube([[f,spine(f),0,r,r],[m,top,0,r*.79,r*.9],[F-.011,spine(F-.011),0,r,r]],i%3?ivory:ochre,5);
    if(i<5)continue;
    const h=r*(f<14?3.24:2.5);
    tube([[m,top,0,r*.7,r*.65],[m-.31*h,top+h*.72,0,r*.28,r*.42],[m-.58*h,top+h,0,r*.22,r*.46]],ivory,4);
    for(const side of [-1,1]){
      connect([m,top,0],[m-.12,top-.06,side*r*2.84],r*.47,ivory,.152);
      if(i<30)connect([m,top-.11,side*.085],[m-.08,top-r*2.25,0],.062,ochre);
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<15;i++){
      const t=i/14,f=12.74+t*5.68,h=spine(f),rows=[];
      const width=1.42+.25*Math.sin(t*Math.PI)-.49*(1-t)**3;
      const drop=1.66+1.41*Math.sin((t+.12)*Math.PI*.78);
      const sweep=2.04*(1-t)+.31,thick=.041+.026*t;
      for(let j=0;j<=12;j++){
        const k=j/12,phi=k*2.41;
        rows.push([f-sweep*k,h+.12*Math.sin(phi)-drop*(1-Math.cos(phi))*.58,
          s*(.24+width*Math.sin(phi)),thick*(.78+.24*k),thick*1.28]);
      }
      tube(rows,i%4?bone:ivory,5);
    }
    // Scapula, elbow and phalanges of each flipper.
    const elbow=[15.48,95.68,2.19*s];
    const shoulder=[[15.86,97.62,s*1.53],[16.42,97.99,s*1.55],[17.24,97.96,s*1.53],
                    [17.72,97.48,s*1.56],[17.85,96.94,s*1.68],[17.53,96.31,s*1.71]];
    for(let i=0;i+1<shoulder.length;i++)
      T(pt(shoulder[i]),pt(shoulder[i+1]),pt([16.13,96.26,s*1.86]),ivory,'matte');
    tube([[17.38,96.47,1.71*s,.17,.19],[16.79,95.92,1.87*s,.168,.13],[16.17,95.79,2.1*s,.22,.16]],ochre);
    for(const d of [-1,1])connect([16.18,95.79+d*.15,2.13*s],[elbow[0],elbow[1]+d*.096,elbow[2]],.09,ivory);
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const p=t=>[15.53-t*(1.2+Math.sin(i*.97)*.51),95.71+t*(i-1.5)*.22,s*(2.24+.26*t)];
      connect(p(j/4),p((j+.86)/4),.057-j*.006,bone);
    }
    // Massive occipital bones and long paired upper maxillae.
    tube([[18.31,97.44,.34*s,.32,.34],[18.85,97.65,.42*s,.67,.63],
          [19.8,97.67,.84*s,.68,.6],[20.25,97.62,1.17*s,.43,.42]],ivory,8);
    tube([[19.83,97.83,.69*s,.39,.41],[20.95,97.92,.82*s,.33,.32],
          [23,98.04,.53*s,.26,.21],[25.2,97.97,.24*s,.13,.133],[26,97.88,.059*s,.049,.065]],bone,8);
    tube([[19.33,97.45,1.18*s,.25,.27],[19.98,97.1,1.42*s,.282,.316],
          [21.65,96.25,1.48*s,.19,.253],[23.03,95.48,1.2*s,.154,.205],
          [24.39,94.98,.56*s,.111,.125],[24.91,94.75,.095*s,.067,.089]],ivory,8);
    tube([[19.11,97.61,.33*s,.29,.36],[20.04,97.59,.34*s,.24,.29],[21.54,97.83,.15*s,.19,.09],
          [24.35,97.96,.07*s,.055,.045]],ochre);
    for(const f of [2.6,7.9,12.46,17.44,19.62,23.14]){
      const r=(f<10?.21:.63)*s;
      bar(pt([f,100.76,r]),pt([f,f>18?97.85:spine(f),f<18?r*.39:r]),.012,.012,steel);
    }
    bar(pt([22.14,100.77,s*1.15]),pt([22.14,95.99,s*1.37]),.009,.009,steel);
  }
}

function lantern(m){
  const {B,Q,bar,bay,y,face,sign,paving,path}=m;
  const top=100.91,X=[-417.83,-404.87],rows=Array.from({length:9},(_,i)=>284.66+6.506*i);
  B(-411.35,101.08,304.1,13.5,.34,64.5,ash,'metal');
  B(-411.35,101.19,276.16,19.48,.21,12.95,nickel,'metal');
  B(-411.35,100.86,302.3,13.27,.08,60.5,'#e4dfce','concrete');
  for(const [u,v] of canopy)B(u,(y(u,v)+99.27)/2,v,.41,99.93-y(u,v),.5,ash);
  Q([-421,99.84,262.78],[-421,99.84,274.82],[-401.63,99.84,274.82],[-401.63,99.84,262.78],glass,'skyglass');
  for(const v of [262.86,274.71])B(-411.35,99.84,v,19.42,.36,.19,nickel,'metal');
  for(let z=262.94;z<274.74;z+=.158)Q([-421,99.62,z],[-421,99.68,z+.063],[-401.65,99.68,z+.063],[-401.65,99.62,z],'#879393','metal');
  for(let u=-420.96;u< -401.7;u+=1.66)B(u,99.59,268.8,.09,.08,12,steel,'metal');
  for(const x of X){
    const dir=x< -410?-1:1;
    for(let i=0;i<8;i++){
      const z=rows[i],far=rows[i+1];
      B(x,(top+y(x,z)-.33)/2,z,.36,top-y(x,z)+.45,.405,ash);
      for(let j=0;j<3;j++){
        const a=z+j*6.506/3,b=Math.min(a+6.506/3,335.48);
        const base=Math.max(y(x,a),y(x,b),y(x,(a+b)*.5))+.172;
        if(b<=a)continue;
        face(x,a,x,b,base,top,glass,'poolglass');
        face(x,a,x,b,base-.91,base,slate);
        B(x+dir*.04,(base+top)/2,a,.12,top-base,.064,nickel,'metal');
        B(x+dir*.042,base+.014,(a+b)/2,.13,.067,b-a,charcoal,'steel');
        B(x+dir*.071,97.53,(a+b)/2,.052,.052,b-a,steel,'metal');
      }
      B(x+dir*1.634,100.985,(z+far)/2,3.39,.083,far-z,'#9ea4a6','metal');
      B(x+dir*3.323,101.091,(z+far)/2,.1,.21,far-z,steel,'metal');
      for(let k=0;k<4;k++)B(x+dir*1.704,100.91,z+k*1.6265,3.48,.135,.073,nickel,'metal');
      for(let k=0;k<12;k++){
        const d=x+dir*(k+.5)*.278;
        Q([d,100.89,z],[d,100.89,far],[d+.06,100.98,far],[d+.06,100.98,z],nickel,'metal');
      }
      for(const zc of [z+.27,z+3.23]){
        B(x-dir*.9,100.59,zc,.114,.24,.116,steel,'steel');
        B(x-dir*.9,100.456,zc,.121,.026,.124,warm,'light');
      }
    }
    const threshold=y(x,rows[0])+.18;
    face(x,280.02,x,rows[0],threshold,top,glass,'poolglass');
    face(x,280.02,x,rows[0],93.05,threshold,slate);
    for(const z of [280,282.35])B(x,97,z,.13,7.81,.083,nickel,'metal');
    B(x,98,335.34,.39,6.76,.4,ash);
  }
  for(const z of rows){
    B(-411.35,100.75,z,13.06,.265,.131,plaster);
    for(const x of [-414.9,-411.4,-407.85]){
      B(x,100.52,z,.1,.231,.11,slate,'steel');
      B(x,100.405,z,.14,.04,.14,warm,'light');
    }
  }
  for(const z of [276.44,278.61])for(let i=0;i<12;i++){
    B(-420.6+1.69*i,100.68,z,.11,.18,.111,charcoal,'steel');
    B(-420.6+1.69*i,100.57,z,.106,.038,.108,warm,'light');
  }
  B(-413.42,97.05,280.24,9.45,7.86,.47,'#d6d7d2','brick');
  B(-409.01,94.87,279.994,3.92,3.21,.23,'#c3baab');
  sign('BEATY BIODIVERSITY MUSEUM',-409.02,95.84,279.87,3.6,.415,'#232528','#b9b1a2',Math.PI);
  sign('DJAVAD MOWAFAGHIAN ATRIUM',-409.02,95.475,279.87,3.45,.22,'#474a46','#b9b1a2',Math.PI);
  bay(-404.89,280.021,-408.94,280.021,93.64,100.89,4,'poolglass');
  bay(-404.89,279.57,-407.14,279.57,93.64,96.36,2,'poolglass');
  for(const u of [-404.89,-405.986,-407.14])
    B(u,95,279.56,.094,2.75,.17,nickel,'steel');
  B(-406,96.4,279.71,2.38,.153,.58,nickel,'metal');
  for(const u of [-405.85,-406.12])B(u,94.79,279.4,.026,.72,.052,charcoal,'steel');
  bay(-417.82,335.4,-404.92,335.4,96.94,top,8,'poolglass');
  // Dark, low barriers follow the sloping visitor ramp around the whale.
  for(const x of [-414.8,-407.97]){
    for(let i=0;i<17;i++){
      const z=284+i*1.72,h=95.35+i*.041;
      B(x,h-.65,z,.095,1.315,1.734,'#36383b','metal');
      if(x> -411){
        const edge=(a,b)=>[x+.069+a*.17,h-.175+a*.18,z+b];
        Q(edge(0,-.84),edge(0,.84),edge(1,.84),edge(1,-.84),i%3?'#887363':'#b7b395','metal');
        for(let j=0;j<5;j++)
          Q(edge(.21,.105+j*.127),edge(.21,.17+j*.127),edge(.68,.17+j*.127),edge(.68,.105+j*.127),plaster,'matte');
        B(x+.026,h+.038,z,.097,.035,1.63,'#ffd598','light');
      }
      B(x,h,z,.123,.034,1.73,nickel,'steel');
    }
  }
  for(const u of [-417.61,-405.15])for(const v of [284.66,291.17,297.67,304.18,310.68]){
    const toward=u< -410?1:-1;
    B(u+toward*.16,100.69,v,.41,.206,.17,steel,'metal');
    B(u+toward*.16,100.58,v,.34,.033,.126,'#ffe2ad','light');
    const a=u+toward*.16;
    Q([a,98.12,v-.196],[a,98.12,v+.196],[a,100.51,v+.196],[a,100.51,v-.196],'#e4ae60','light');
  }
  B(-411.4,98.2,325.88,9.48,5.04,12.4,'#363633','metal');
  for(let i=0;i<7;i++){
    B(-415.53+i*1.3,98.2,319.59,1.195,4.9,.17,i%2?'#8a5529':'#5d4735','wood');
    B(-415.53+i*1.3,100.52,319.48,.67,.03,.115,warm,'light');
  }
  whale(m);
  paving(-421,264.48,-401.15,337.88,'#bcbdb7',.153);
  for(let i=0;i<5;i++){
    const z=337.88+i*.34;
    for(let x=-420.7;x< -402;x+=1.58){
      bar(path(x,z,.115),path(x+1.58,z,.115),.33,.071,'#b5b2aa','concrete');
    }
  }
}

// The field of thin aluminium sun screens is independent of the glass
// behind it. Change the number of mesh blades with the bay width.
function labSkin(m,x,z,X,Z,lo,top,n,pattern,screen=false,offset=0){
  const {B,bar,face,bay}=m;
  const length=Math.hypot(X-x,Z-z),a=(X-x)/length,b=(Z-z)/length;
  const p=(u,d)=>[x+a*u+b*d,z+b*u-a*d];
  const h=(top-lo)/n;
  const count=Math.max(2,Math.round(length/2.37));
  for(let row=0;row<n;row++){
    const l=lo+row*h,H=lo+(row+1)*h;
    const clear=l+(row===0?.39:1.21),cap=H-(row===0?.51:1.18);
    const start=p(0,offset),end=p(length,offset);
    face(...start,...end,row===0&&l<97?l-2.35:l,clear,pattern,'concrete');
    face(...start,...end,cap,H,pattern,'metal');
    bay(...start,...end,clear,cap,count,i=>((i*3+row*5)%11<3?'warmglass':(i+row)%5?'glass':'darkglass'));
    bar([start[0],clear-.052,start[1]],[end[0],clear-.052,end[1]],.17,.13,steel);
    if(screen){
      const u=p(0,offset+.211),v=p(length,offset+.211);
      face(...u,...v,l,clear-.04,'#77858b','metal');
      face(...u,...v,cap+.044,H,'#919798','metal');
      for(let ht=l+.112;ht<H;ht+=.268){
        if(ht>clear-.084&&ht<cap+.071)continue;
        const r=p(0,offset+.27),t=p(length,offset+.27);
        bar([r[0],ht,r[1]],[t[0],ht,t[1]],.12,.038,'#aeb7b9','metal');
      }
    }
  }
  for(let i=0;i<=count;i++){
    const [u,v]=p(length*i/count,offset+(screen?.302:.065));
    B(u,(lo+top)*.5,v,.067,top-lo,.067,screen?nickel:ash,'metal');
  }
  const U=p(0,offset+.18),V=p(length,offset+.18);
  bar([U[0],top,U[1]],[V[0],top,V[1]],.17,.18,nickel,'steel');
}

export function beaty(g,b){
  const m=frame(g);
  if(hall(b)){lantern(m);return;}
  research(m);garden(m);
}
export function aerl(g,b){northLab(frame(g));}

function northLab(m){
  const {B,y,bay,paving,sign}=m;
  B(-385.8,101.563,249.82,65.77,15.11,11.45,plaster);
  B(-385.81,104.94,259.78,69.56,10.717,9.09,plaster);
  B(-385.8,110.62,254.2,69.76,.68,20.99,'#d0cac3','metal');
  B(-387.67,111.38,253.41,34.7,1.02,7.24,ash,'metal');
  B(-385.79,98.465,262.26,69.6,.29,4.4,'#c0beb8');
  for(const [x,v] of arcade){
    const top=98.52,base=y(x,v)-.31;
    B(x,(top+base)*.5,v,.47,top-base,.48,ash);
    B(x,98.27,v-.47,1.85,.065,.126,warm,'light');
  }
  bay(-420.54,260.02,-351.28,260.02,94.01,98.37,40,i=>i%8<2?'warmglass':'glass');
  for(let i=0;i<34;i++){
    const u=-419.55+i*2.013;
    B(u,94.23,259.8,2.03,1.78,.32,slate);
  }
  B(-385.86,96.02,256.85,69.4,5.29,5.82,slate);
  B(-385.88,98.91,260.03,69.57,1.08,8.52,plaster);
  labSkin(m,-350.98,264.47,-420.61,264.47,98.48,110.62,3,plaster);
  // Northwest corner seen from Main Mall. Pale returns frame the glazed stair.
  const lightBrick='#e1e2dd';
  B(-385.8,101.88,243.69,66.36,17.5,.44,lightBrick,'brick');
  for(let i=0;i<4;i++){
    const base=95.48+3.97*i;
    bay(-417.69,243.41,-353.96,243.41,base,base+2.19,51,
     j=>j%13===4?'warmglass':'glass');
    for(let j=0;j<52;j++)
     B(-417.69+1.2496*j,base+1.1,243.37,.136,2.23,.19,ash,'metal');
  }
  labSkin(m,-351.02,255.1,-351.02,264.42,98.48,110.62,3,nickel,true);
  labSkin(m,-352.55,243.87,-352.55,255.12,94.49,110.62,4,plaster);
  B(-351.02,96.46,257.54,.26,4.65,4.86,'#a5a4a1');
  B(-418.85,101.9,249.41,.44,17.53,11.9,lightBrick,'brick');
  B(-419.77,104.54,259.72,1.96,12.13,9.6,lightBrick,'brick');
  B(-420.36,96.45,257.54,.64,4.65,4.86,lightBrick,'brick');
  B(-419.15,102.85,255.03,3.16,15.54,.42,lightBrick,'brick');
  B(-419.48,103.45,254.6,2.71,18.91,2.41,'#809d9e','glass');
  for(const z of [253.36,254.6,255.84])B(-420.89,103.45,z,.13,18.94,.075,nickel);
  for(let i=0;i<=5;i++)B(-420.89,94.46+3.68*i,254.6,.18,.104,2.57,nickel);
  B(-419.48,112.96,254.6,2.89,.158,2.64,plaster);
  for(const x of [-416.8,-415.64,-414.48,-413.32]){
    B(x,95.98,260.16,1.13,3.34,.121,'#395967','glass');
    B(x-.57,95.98,260.26,.076,3.34,.108,nickel);
    B(x+.36,95.64,260.32,.047,.64,.089,ash);
  }
  sign('INSTITUTE FOR THE OCEANS AND FISHERIES',-415.62,97.97,260.31,7.23,.46,'#f5f5ed','#264557');
  sign('AQUATIC ECOSYSTEMS RESEARCH LABORATORY',-417.34,98.94,264.56,6.42,.45,'#383d40','#deddd6');
  paving(-421,260.02,-351.12,264.48,'#c8c4b9',.139);
}
function research(m){
  const {B,y,bay,face,bar,paving,sign}=m;
  // The research wings meet at right angles on the east side of the meadow.
  // Their screen lengths and the tower setbacks follow the surveyed plan.
  B(-372.25,102.2,318.73,54.68,13.96,16.02,steel,'metal');
  B(-372.27,109.25,318.79,55.24,.32,16.4,ash,'metal');
  B(-334.1,104.04,311.3,21.55,10.67,65,'#818a8b','metal');
  B(-334.03,109.39,311.12,22.08,.37,65.66,ash,'metal');
  B(-338,104.19,269.54,13.74,10.55,20.19,ash,'metal');
  B(-338,109.54,269.52,14.08,.33,20.35,ash,'metal');
  B(-372.34,101.66,310.54,54.79,15.36,.24,'#d9d9d4','brick');
  for(let i=0;i<4;i++)for(const [a,b] of [[-395.4,-378.6],[-372.2,-348.3]])
    bay(a,310.37,b,310.37,95.9+i*3.51,97.61+i*3.51,Math.round((b-a)/1.48));
  labSkin(m,-345.04,326.98,-379.88,326.98,94.99,109.37,4,grate,true);
  labSkin(m,-399.75,318.02,-399.75,310.63,95.57,109.37,4,grate,true);
  labSkin(m,-399.71,326.93,-399.71,319.52,96.01,109.37,4,grate,true);
  B(-398.62,102.38,318.77,1.98,13.99,1.53,slate,'metal');
  B(-397.79,98.01,318.765,.11,4.12,1.44,glass,'glass');
  sign('BIODIVERSITY RESEARCH CENTRE',-399.99,100.31,318.72,5.34,.37,'#e1e3e2','#38484f',-Math.PI/2);
  labSkin(m,-345.08,310.69,-345.08,259.42,98.37,109.37,3,grate,true);
  // The screened bridge leaves a clear east-west passage at pavement level.
  for(const [z,Z] of [[267.31,272.46],[278.64,310.64],[326.98,342.76]]){
    const low=z===326.98?95.02:94.05;
    bay(-345.065,z,-345.065,Z,low,98.31,Math.round((Z-z)/2),i=>i%3?'darkglass':'warmglass');
    B(-338.53,(98.29+low)*.5,(z+Z)*.5,12.9,98.29-low,Z-z,steel,'metal');
    B(-338.54,low-.55,(z+Z)*.5,13.07,1.16,Z-z,slate);
    if(z>320)labSkin(m,-345.08,Z,-345.08,z,98.37,109.37,3,grate,true);
  }
  B(-336.1,96.25,264.22,9.8,4.49,6.19,slate,'metal');
  bay(-341.07,261.1,-341.07,267.3,94.62,98.31,3,'darkglass');
  bay(-345.08,267.31,-341,267.31,94.62,98.31,2,'darkglass');
  bay(-341.07,261.1,-331.04,261.1,94.62,98.31,5,'glass');
  for(const v of [272.46,278.64]){
    bay(-345.05,v,-331.1,v,94.31,98.35,7,'warmglass');
    B(-338,98.18,v+(v>275?-.58:.58),13.77,.13,.13,warm,'light');
  }
  B(-338,98.63,275.55,14.1,.62,6.18,grate);
  labSkin(m,-323.12,279.93,-323.12,344.81,94.56,109.44,4,ash);
  labSkin(m,-330.96,261.14,-330.96,279.93,98.37,109.33,3,grate,true);
  labSkin(m,-345,259.4,-331,259.4,98.35,109.33,3,nickel,true);
  labSkin(m,-345,342.83,-323.18,342.83,94.91,109.38,4,grate,true);
  B(-334.4,110.57,317.35,12.3,2.34,35.73,nickel,'metal');
  B(-364.94,110.65,318.27,33.43,2.69,12.55,nickel,'metal');
  for(let i=0;i<12;i++)B(-364.94,109.36+i*.213,311.94,33.43,.092,.126,plaster,'metal');
  // Six storeys at Fairview Grove, in the newer surveyed return.
  const stone='#f1e8d4',warmgrey='#b9b5a9',black='#313837';
  B(-389.73,108.05,338.06,19.43,24.98,21.95,stone);
  B(-393.42,108.62,352.84,12.23,24.13,7.45,warmgrey);
  B(-382.74,108.61,350.04,5.36,23.74,2.33,ash,'metal');
  B(-393.41,120.7,341.96,12.92,.34,29.79,plaster,'metal');
  B(-383.49,120.69,339.39,7.31,.35,24.51,plaster,'metal');
  B(-391.66,121.66,339.5,9.95,2.04,15.3,warmgrey,'metal');
  for(const [x,z,X,Z] of [[-399.67,327.04,-399.67,356.58],[-399.67,356.58,-387.14,356.58],
                           [-387.14,356.58,-387.14,351.26],[-387.14,351.26,-379.88,351.26],
                           [-379.88,351.26,-379.88,326.99]]){
    const count=Math.round(Math.hypot(x-X,z-Z)/2.78);
    for(let i=0;i<6;i++){
      const low=96.61+i*3.95,top=low+3.95;
      bay(x,z,X,Z,low+.32,top-.49,count*2,j=>(j+i*3)%13<4?'warmglass':'darkglass');
      face(x,z,X,Z,low-.48,low+.32,i===0?black:stone,'concrete');
      if(i===0)face(x,z,X,Z,low-.83,low-.48,black,'metal');
      for(let j=0;j<count;j++){
        const u=x+(X-x)*(j+.5)/count,v=z+(Z-z)*(j+.5)/count;
        B(u,(top+low)/2,v,x===X?.45:.16,3.96,x===X?.16:.45,i===0?nickel:stone,'metal');
        if(i>0&&j%4===2)
          B(u,(top+low)/2,v,x===X?.23:1.26,3.96,x===X?1.26:.23,plaster,'concrete');
      }
    }
    face(x,z,X,Z,119.89,120.9,plaster,'metal');
  }
  B(-399.88,99.96,332.41,1.35,.177,7.9,black,'metal');
}
function garden(m){
  const {B,bar,bay,paving,y,path,T,Q,random}=m;
  paving(-401.15,264.48,-345.08,277.65,'#c0beb2',.146);
  paving(-401.0,265.48,-352.51,269.19,'#abab79',.177,'turf');
  paving(-345.08,272.43,-324.27,278.62,'#b2afa9',.164);
  paving(-401.15,277.65,-399.35,336.9,'#b7b3aa',.143);
  paving(-399.35,277.65,-345.05,310.64,'#788049',.121,'turf');
  for(let j=0;j<17;j++){
    const x=-399.41+2.71*j;
    paving(x,282.36,x+2.425,286.96,'#d4d2c6',.172);
  }
  paving(-399.34,304.71,-353.01,307.52,'#b2b5ac',.172);
  paving(-354.33,282.36,-351.16,307.62,'#cfcab9',.179);
  for(const [x,X] of seating){
    const n=Math.ceil((X-x)/1.94);
    for(let i=0;i<n;i++){
      const u=x+(X-x)*i/n,U=x+(X-x)*(i+1)/n;
      for(let j=0;j<5;j++){
        const v=281.64+j*.129;
        bar(path(u,v,.655),path(U,v,.655),.112,.116,j%2?'#9f7653':'#936645','wood');
      }
      B(u,y(u,281.86)+.305,281.93,.25,.57,.58,ash);
    }
  }
  // Reeds, meadow edge, silver grass and small shrubs in the four
  // planting beds. Heights and distributions are seeded once per parcel.
  for(const [x,z,w,d,n,h] of [[-398.66,277.83,47.5,3.55,683,1.68],
                              [-399,307.62,50.4,2.69,330,.74],
                              [-401.53,265.51,48.8,3.63,224,.585],
                              [-351.1,280.46,5.42,20.14,350,.98],
                              [-399.2,287,2.37,16.9,136,.74],
                              [-420.91,280.34,1.39,54.3,405,.67],
                              [-394.4,287.4,39.7,17.2,235,.46]]){
    for(let i=0;i<n;i++){
      const u=x+w*random(),v=z+d*random(),H=h*(.57+.57*random()),Y=y(u,v)+.134;
      if(h>1){
        const tip=.08+random()*.15;
        T([u-.038,Y+H*.84,v+tip],[u+.038,Y+H*.84,v+tip],[u+.12,Y+H*1.3,v+tip+.09],i%2?'#d9be80':'#c5a260','matte');
      }
      const tone=h>1?(i%2?'#bd984f':'#997746'):(i%2?'#859145':'#697332');
      for(let j=0;j<3;j++){
        const t=random()*6.283,c=Math.cos(t),s=Math.sin(t),a=h>1?.029+random()*.054:.042+random()*.072;
        T([u-c*a,Y,v-s*a],[u+c*a,Y,v+s*a],[u+s*.25,Y+H*(.62+.44*random()),v-c*.25],tone,'matte');
      }
    }
  }
  for(let j=0;j<9;j++){
    const u=-398.14+j*5.87;
    B(u,y(u,269.28)+.17,269.28,5.84,.096,.123,steel,'metal');
  }
  for(let j=0;j<8;j++){
    const u=-394.22+j*.87,z=269.78;
    for(const dx of [-.3,.3])bar(path(u+dx,z,.14),path(u+dx,z,1.1),.049,.049,nickel);
    bar(path(u-.3,z,1.1),path(u+.3,z,1.1),.047,.047,nickel);
  }
  // New path skirts the 2025 addition, replacing the blocked diagonal.
  const route=[[-403.36,336.64],[-402.4,355.5],[-398,359.3],[-386,359.3],[-382.36,353.81]];
  for(let k=1;k<route.length;k++){
    const [x,z]=route[k-1],[X,Z]=route[k],w=Math.hypot(x-X,z-Z),n=Math.ceil(w/2);
    const edge=(a,b)=>path(x+(X-x)*a+(Z-z)*b/w,z+(Z-z)*a-(X-x)*b/w,.178);
    for(let j=0;j<n;j++)Q(edge(j/n,1.16),edge(j/n,-1.16),edge((j+1)/n,-1.16),edge((j+1)/n,1.16),'#b9b8ac','pavers');
  }
}
