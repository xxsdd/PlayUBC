import {plants as flora,markPlant,plantAt,shrubAt,named} from './plants29.js'
import {roseSites} from './beds28.js'
import {courtObstacles,buildCourt} from './rose-court.js';
// UBC Rose Garden. The 1994 garage is underground. Its surveyed volume
// must not replace either the garden or the open flag plaza above it.
// Local origin on the garden axis, 14.5 m south of the arbour. Layout
// follows UBC landscape polygons 3481, 3490–3500 and the footway network.
import {angle,at,axis,edge,apron,roof,street,summit,westGap,verge,woodlandAxis,deck,balcony,plaza,wall,lip,mast,stairs,flights,paving as plazaY} from './rose-levels.js';
const Z=-14.51;
const signs=[-1,1];
const ring=(x,z,r,n)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*Math.PI*2/n),z+r*Math.sin(i*Math.PI*2/n)]);
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
const lerp=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
function petal(s,t){
  // Two bowed sides meet at a small projecting square shoulder. The
  // inside return leaves room for the loop around the four stone posts.
  const P=([x,z])=>[s*x,Z+t*z];
  const turn=points=>points.slice(0,-1).reverse().map(([x,y])=>[y,x]);
  const curve=(a,b,c,d,N)=>{
    const result=[];
    for(let j=0;j<=N;j++){
      const u=j/N;
      const A=lerp(a,b,u),B=lerp(b,c,u),D=lerp(c,d,u);
      result.push(lerp(lerp(A,B,u),lerp(B,D,u),u));
    }
    return result;
  };
  const a=curve([1.135,9.58],[3.123,9.368],[4.682,7.981],[5.548,6.627],9);
  a.push([6.627,6.627]);
  const b=curve([1.135,5.475],[1.89,5.057],[2.257,4.523],[2.592,3.773],9);
  b.push([3.773,3.773]);
  const outer=[...a,...turn(a)].map(P),inner=[...b,...turn(b)].map(P);
  return {outer,inner,rim:[...outer,...inner.slice().reverse()],s,t};
}
const petals=signs.flatMap(s=>signs.map(t=>petal(s,t)));
// The measured planting centre and the pedestrian loop differ by half
// a metre. Split the difference to keep bicycle clearance around the lip.
const arborX=-.317,arborZ=Z-.112;
const bowls=[[arborX,arborZ,2.405],...signs.flatMap(s=>[[13.04*s,-23.021,1.531],[13.068*s,-4.979,1.459]])];
// Share the footprints with the pedestrian and chase-camera tests.
const arc=(n,half,fn)=>Array.from({length:n+1},(_,i)=>{
  const x=half*(i*2/n-1);return [x,fn(x)];
});
const rear=arc(48,20.61,wall),front=arc(24,10.5,lip);
const wingBeds=signs.flatMap(s=>signs.map(t=>[s*16.86,Z+t*2.7,7.36,2.67]));
const seats=Array.from({length:13},(_,i)=>{
  const x=(i-6)*2.32;
  return [x,wall(x)-.83,-Math.atan(.03*x),deck];
});
for(const s of signs){

  seats.push([s*2.46,9.68,0,balcony]);
  for(const x of [4.1,10.2,16.3])seats.push([s*x,20.85,0],[s*x,21.59,Math.PI]);
}
const columns=signs.flatMap(s=>[
  ...[20.75,23.06].flatMap(x=>[-24.4,-21.1,-17.8,-11.2,-7.9,-4.6].map(z=>[x*s,z])),
  ...[13.4,16.9,20.35].flatMap(x=>signs.map(t=>[x*s,Z+1.24*t]))
]);
const eastSills=[[roof,woodlandAxis-1.51],[woodlandAxis+1.51,-2.24]];
const barriers=[
  [0,11.38,8.85,2.04],[0,-35.62,10.8,.37],[0,-35.87,27,.47],[0,-37,5.46,3.31],
  [24.86,12.35,3.5,.48],[23.24,6.69,.31,11.5],[-23.34,-14.65,.39,31.3],...eastSills.map(([a,b])=>[23.35,(a+b)/2,.38,b-a]),[23.96,-3.18,.62,.65],
  ...signs.flatMap(s=>[
    [s*15.5,6.36,10.22,12.03],[s*10.38,8.72,.58,6.45],
    [s*14.39,12.04,12.39,1.96],[s*14.38,13.53,12.54,1.16],
    [s*12.85,-29.46,15.37,1.79],[s*5.27,-33,.4,5.45],
    [s*3.61,-31.35,3.68,2.02],[s*12.96,-33.22,15.18,6.34],
    [s*16.96,-39.29,7.2,6.98],[s*19.68,-25.65,.6,.6],
    [s*24.94,-43.64,.6,.6],[s*18.95,-28.15,.23,.23]
  ])
];
const strip=(a,b)=>[...a,...b.slice().reverse()];
const turn=(s,t,r)=>[s*(5.45-r*Math.sin(t)),-30.35+r*Math.cos(t)];
const arcEnd=s=>[...[0,1,2,3,4,5,6,7,8].map(i=>turn(s,i*Math.PI/16,1.61)),[s*5.45,-30.35]];
export function roseObstacles(){
  const shapes=[...courtObstacles(),...petals.map(p=>p.rim),...bowls.map(b=>ring(...b,32)),
    ...[...wingBeds,...barriers].map(b=>rect(...b)),
    ...columns.map(p=>rect(...p,.35,.35)),ring(...mast,.73,18),
    strip(rear,arc(48,20.61,x=>Math.abs(x)<=10.5?lip(x)+.16:3.85)),
    ...seats.map(([x,z,a])=>rect(0,0,1.96,.65).map(([u,v])=>
      [x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]))];
  for(const [x,z,w,run,counts,gap] of stairs){
    const d=run*counts.reduce((a,b)=>a+b,0)+gap*(counts.length-1);
    for(const s of signs){
      const u=x+s*w/2;
      if(x===-axis&&z===street&&s===-1){
        const a=westGap,b=a+gap;
        shapes.push(rect(u,(z+a)/2,.29,a-z+.18),rect(u,(b+roof)/2,.29,roof-b+.18));
      }else shapes.push(rect(u,z+d/2,.29,d+.4));
    }
  }
  for(let i=-5;i<=5;i++)shapes.push(ring(i*3.5,25.8,.15,8));
  for(const s of signs){
    shapes.push(arcEnd(s));
  }
  return shapes.map(r=>r.map(p=>at(...p)));
}

function area(r){
  return r.reduce((a,[x,z],i)=>{const [u,v]=r[(i+1)%r.length];return a+x*v-z*u;},0);
}
// Offset contiguous runs of kerb, coping and clipped boxwood together.
// Keeping the miter at the returns avoids crossed faces in the notches.
function inset(r,dist){
  const direction=Math.sign(area(r));
  function normal([x,z],[u,v]){
    const n=Math.hypot(u-x,v-z);
    return [(z-v)/n*direction,(u-x)/n*direction];
  }
  return r.map((p,i)=>{
    const [a,b]=normal(r[(i+r.length-1)%r.length],p),[c,d]=normal(p,r[(i+1)%r.length]);
    const s=dist/Math.max(.61,1+a*c+b*d);
    return [p[0]+s*(a+c),p[1]+s*(b+d)];
  });
}
const shades=['#3d652d','#425931','#62813e','#416837','#537333','#638545'];
const flowers=[
  ['#8d2837','#de2945','#ff6578','#f7c59e'],['#bb5552','#ff906f','#ffb899','#ffe4c5'],
  ['#ba8367','#ffce9a','#ffebd5','#ffe497'],['#982b53','#ef5b92','#ffadd8','#fff2b9'],
  ['#6f546d','#af80b7','#e6c9e5','#ffc66d']
];
export function rose(g){
  const phone=!!globalThis.__ubcMobile;
  const Y=()=>deck,terrain=(x,z)=>g.ground(...at(x,z));
  const pt=([x,y,z])=>{const [u,v]=at(x,z);return [u,y,v];};
  const B=(x,y,z,w,h,d,c,m='concrete',a=0)=>g.box(pt([x,y,z]),[w,h,d],c,m,angle+a);
  const Q=(a,b,c,d,k,m='stone')=>g.quad([a,b,c,d].map(pt),k,m);
  const T=(a,b,c,k,m='matte')=>g.tri([a,b,c].map(pt),k,m);
  const beam=(a,b,w,h,c,m='metal')=>g.beam(pt(a),pt(b),w,h,c,m);
  let seed=1994;
  function random(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296;}
  const pick=arr=>arr[Math.floor(random()*arr.length)];
  const limestone='#c5b9a4',warm='#d5cbb9',base='#aa9b83',steel='#385461',bark='#7b644a';
  const paving='#ac9f8d',grass='#698d3d',boxwood='#769236';
  const roadY=(x,z)=>plazaY(x,z,terrain(x,z));
  const grey='#9f9d92',coping='#c0baaa',rail='#37424b',leaf='#415c2d';
  function cylinder(x,z,y,r,h,col,m='metal',r2=r,n=12){
    const p=(i,r,y)=>[x+r*Math.cos(i*2*Math.PI/n),y,z+r*Math.sin(i*2*Math.PI/n)];
    for(let i=0;i<n;i++){
      Q(p(i,r,y),p(i+1,r,y),p(i+1,r2,y+h),p(i,r2,y+h),col,m);
      T(p(i,r2,y+h),p(i+1,r2,y+h),[x,y+h,z],col,m);
    }
  }
  function band(chain,y,h,width,col,kind='stone',offset=0){
    for(let i=1;i<chain.length;i++){
      const [x,z]=chain[i-1],[u,v]=chain[i];
      beam([x,y+h/2,z+offset],[u,y+h/2,v+offset],width,h,col,kind);
    }
  }
  function ribbon(chain,offset,d,y,col,m){
    for(let i=1;i<chain.length;i++){
      const [x,z]=chain[i-1],[u,v]=chain[i];
      Q([x,y,z+offset],[u,y,v+offset],[u,y,v+d],[x,y,z+d],col,m);
    }
  }
  // Roof slabs are cut to the opening of the central 3+3 stairs.
  B(0,deck-.16,-13.75,46.4,.32,29.5,'#aaa69f','gardenTile');
  for(const s of signs){
    B(s*12.475,deck-.16,-29.425,21.45,.32,1.85,'#aaa69f','gardenTile');
    for(const [a,b] of s>0?eastSills:[[roof,1]]){
      B(s*23.35,deck-1.68,(a+b)/2,.32,4.21,b-a,grey,'stone');
      B(s*23.35,deck+.45,(a+b)/2,.4,.09,b-a,coping);
    }
    for(const t of signs){
      const z=Z+t*6;
      B(s*10.85,deck+.018,z,19.54,.036,9.92,'#71953c','turf');
      B(s*10.85,deck+.03,Z+t*1.035,19.57,.034,.068,coping);
      B(s*1.08,deck+.03,z,.07,.034,9.92,coping);
    }
  }
  B(0,deck-.16,-28.88,3.5,.32,.76,'#aaa69f','gardenTile');
  const disk=ring(0,Z,9.65,64);
  disk.forEach(([x,z],i)=>{
    const [u,v]=disk[(i+1)%disk.length];
    T([0,deck+.027,Z],[x,deck+.027,z],[u,deck+.027,v],'#aaa69f','gardenTile');
  });
  ribbon(arc(44,21,x=>wall(x)), -2.51,.08,deck+.04,'#aaa69f','gardenTile');
  band(arc(44,21,x=>wall(x)),deck+.015,.048,.08,coping,'stone',-2.51);
  // Polygonal planters have a recessed base and a separate, projecting
  // cap. Soften the slope across each short stretch of formal hedging.
  const raised=(x,z,v)=>[x,v,z];
  function surround(r,top,trim=true){
    const profile=[[.039,null,'#998f7d'],[.039,-.151,base],[-.063,-.137,'#8b8377'],
        [-.063,-.017,limestone],[-.045,0,warm],[.216,0,limestone],[.216,-.051,'#76644b']];
    if(trim)profile.push([.256,-.021,'#556d32'],[.281,.194,'#58752a'],[.331,.267,boxwood],
      [.558,.267,'#859c40'],[.621,.181,'#678338'],[.647,-.039,'#4c6330']);
    let previous;
    for(let j=0;j<profile.length;j++){
      const [offset,y,col]=profile[j];
      const next=inset(r,offset).map(([x,z])=>raised(x,z,y===null?Y(x,z)-.076:top(x,z)+y));
      if(j)for(let i=0;i<r.length;i++){
        const k=(i+1)%r.length;
        Q(previous[i],previous[k],next[k],next[i],col,j>=7?'boxwood':'stone');
        if(j===4){
          const a=next[i],b=next[k],n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/1.147);
          for(let m=0;m<n;m++){
            const p=lerp(previous[i],previous[k],m/n),q=lerp(a,b,m/n);p[1]+=.009;q[1]+=.009;
            beam(p,q,.011,.012,'#847766');
          }
        }
        if(trim&&j===9){
          const a=next[i],b=next[k],length=Math.hypot(b[0]-a[0],b[2]-a[2]);
          for(let m=0;m<Math.ceil(length*14);m++){
            const [x,h,z]=lerp(a,b,random()),t=random()*Math.PI;
            const dx=Math.cos(t)*.074,dz=Math.sin(t)*.074;
            T([x-dx,h-.047,z-dz],[x+dz*.5,h+.064*random(),z-dx*.5],
              [x+dx,h-.052,z+dz],pick(['#789736','#698830','#93a740']),'turf');
          }
        }
      }
      previous=next;
    }
  }

  // The texture supplies individual leaves at walking distance. Stagger
  // the shoulders and add small shoots along the sunlit hedge silhouette.
  function hedge(x,z,y,w,d,h,c='#61783d'){
    markPlant(g,flora.box,pt([x,y,z]))
    const path=rect(x,z,w,d);
    const bevel=Math.min(.093,h*.24,w*.17,d*.17);
    let prev;
    for(const [offset,height,tint] of [[.01,0,'#40582b'],[0,h-bevel,c],[bevel,h,c]]){
      const next=inset(path,offset).map(([u,v])=>[u,y+height,v]);
      if(prev)for(let i=0;i<4;i++)Q(prev[i],prev[(i+1)%4],next[(i+1)%4],next[i],tint,'boxwood');
      prev=next;
    }
    Q(...prev,c,'boxwood');
    for(let i=0;i<4;i++){
      const a=prev[i],b=prev[(i+1)%4],len=Math.hypot(a[0]-b[0],a[2]-b[2]);
      for(let j=0;j<len*13;j++){
        // Keep every fourth shoot on phones. Always draw its four random
        // values so the next bed, rose colour and vines stay in register.
        const along=random(),r=.022+random()*.042,rise=random()*.064,tint=pick(shades);
        if(phone&&j%4)continue;
        const [u,v,t]=lerp(a,b,along);
        T([u-r,v-.018,t-r],[u+r,v-.017,t+r],[u+r,v+rise,t-r],tint,'boxwood');
      }
    }
    g.cycle?.()
  }
  function roseHead(x,y,z,r,id){
    g.cycle?.('rose',pt([x,y,z]),6*Math.sin(9*x+13*z));
    const pal=flowers[id],a=random()*6.28,f=.45+.48*random(),s=Math.sin(a),c=Math.cos(a);
    const R=(angle,d,h)=>{const v=Math.cos(angle)*d,t=Math.sin(angle)*d;
      return [x+r*(v*c-t*s*f+h*s),y+r*(t*(1-f)+h*f),z+r*(v*s+t*c*f-h*c)];};
    const under=R(0,0,-.48),core=R(0,0,.2);
    if(phone){
      // Three broad folded petals share the original tilt, full-radius
      // tips and raised heart. The lower triangles close the cup beneath.
      for(let j=0;j<3;j++){
        const t=j*2*Math.PI/3,A=R(t,.78,.05),B=R(t+.53,1,.37),C=R(t+2*Math.PI/3,.78,.05);
        T(A,C,under,pal[j%2]);
        Q(C,B,A,core,pal[1+j%2]);
      }
      T(R(0,.53,.32),R(.94,.45,.67),R(2.12,.48,.33),pal[3]);
      g.cycle?.();
      return;
    }
    for(let j=0;j<6;j++){
      const t=j*Math.PI/3,A=R(t,.78,.05),B=R(t+.53,1,.37),C=R(t+Math.PI/3,.78,.05);
      Q(A,B,C,under,pal[j%2]);Q(C,B,A,core,pal[1+j%2]);
      if(j%2===0)T(R(t,.53,.32),R(t+.94,.45,.67),R(t+2.12,.48,.33),pal[j===0?3:2]);
    }
    g.cycle?.();
  }
  // Five irregular sides from the original eight radial samples. Zero
  // means that the preceding face spans this sample as well.
  const phoneSpans=[2,0,1,2,0,1,2,0];
  function bush(x,y,z,r,h,id,count=4,vine=null){
    const n=8,hue=pick(shades),phase=random()*6.28;
    const around=(i,l,d)=>[x+r*Math.cos(i*6.283/n+phase)*l,y+d*h,z+r*Math.sin(i*6.283/n+phase)*l];
    // Bare woody scaffold remains after leaf drop.
    if(g.cycle){
      const root=pt([x,y+.08,z])
      if(!vine)roseSites.push(root)
      plantAt(root[0],root[2],vine||flora.rose,'Garden estimate')
      for(let i=0;i<4;i++){
        const a=phase+i*1.57,u=Math.cos(a)*r,v=Math.sin(a)*r
        const foot=[x,y,z],joint=[x+u*.29,y+h*.44,z+v*.29]
        beam(foot,joint,.022,.022,'#604132','wood')
        beam(joint,[x+u*.68,y+h*.86,z+v*.68],.014,.015,'#74573d','wood')
        beam(joint,[x+u*.29-v*.25,y+h*.72,z+v*.29+u*.25],.012,.012,'#856442','wood')
      }
      markPlant(g,vine||flora.rose,pt([x,y,z]),'leaf',root,false)
    }
    // Two rounded shoulders with small outward-facing leaf sprays.
    const rim=Array.from({length:n},(_,j)=>around(j,.9+.18*random(),.4+.25*random()));
    const top=Array.from({length:n},(_,j)=>around(j,.48+.24*random(),.78+.18*random()));
    for(let j=0;j<n;j++){
      // Consume each spray's height and tint before skipping a small face.
      const lift=.98+.14*random(),tint=pick(shades);
      const span=phone?phoneSpans[j]:1;
      if(!span)continue;
      const k=(j+span)%n;
      Q(around(j,.57,0),around(k,.57,0),rim[k],rim[j],'#37582e','boxwood');
      Q(rim[j],rim[k],top[k],top[j],hue,'boxwood');
      T(top[j],top[k],[x,y+h,z],hue,'boxwood');
      if(phone&&j!==0)continue;
      const a=top[j],b=around(j+.2,.8,lift);
      Q(lerp(a,rim[j],.56),around(j-.29,.74,.91),b,around(j+.44,.72,.95),tint,'boxwood');
    }
    g.cycle?.()
    for(let i=0;i<count;i++){
      const a=random()*Math.PI*2,d=random()*.85;
      const m=id===-1?pick([0,0,1,2,2,3]):id;
      roseHead(x+r*Math.cos(a)*d,y+h*(1-.24*d+random()*.165),z+r*Math.sin(a)*d,.08+.052*random(),m);
    }
  }
  for(const {s,t,inner,outer,rim} of petals){
    const datum=Y(s*4.45,Z+t*4.45),top=(x,z)=>.418+datum;
    const v=p=>[p[0],top(...p)-.047,p[1]];
    surround(rim,top);
    for(let j=1;j<outer.length;j++){
      Q(v(outer[j-1]),v(outer[j]),v(inner[j]),v(inner[j-1]),'#574638','matte');
    }
    // Quadrants grouped by cultivar. North and south plantings use
    // distinct blush, pink, red and ivory combinations.
    const colours=t===1?(s<0?[1,1,1,2,3]:[0,0,0,3,0]):(s<0?[3,0,2,0]:[1,2,2,1]);
    for(let i=0;i<19;i++)for(let j=0;j<4;j++){
      const u=(i+.338+.324*random())/19*18+1;
      const a=Math.floor(u),b=a+1,t=u-a;
      const [x,z]=lerp(lerp(outer[a],outer[b],t),lerp(inner[a],inner[b],t),
        .184+j*.203+.064*random());
      if(Math.abs(x)<1.778||Math.abs(z-Z)<1.778)continue;
      bush(x,top(x,z)-.069,z,.374+random()*.17,.375+.25*random(),pick(colours),4);
    }
  }
  // Circular arbour and four detached round beds. The central
  // cylinder appears as a rose bed, rather than a water feature, in
  // the university photographs and planting polygons.
  for(const [x,z,r] of bowls){
    const h=Y(x,z)+.43,big=r>2,top=()=>h,loop=ring(x,z,r,big?52:26);
    surround(loop,top,big);
    for(let j=0;j<loop.length;j++){
      const q=i=>[loop[i][0],h-.058,loop[i][1]];
      T(q(j),q((j+1)%loop.length),[x,h-.058,z],'#523b2d');
    }
    for(let i=0;i<(big?35:15);i++){
      const a=i*2.39997,R=Math.sqrt(i/(big?35:15))*(big?1.698:.977);
      bush(x+Math.cos(a)*R,h-.079,z+Math.sin(a)*R,.38+random()*.119,big?.661+.503*random():.29+random()*.155,
        big?-1:pick([4,2,4]),big?6:3);
    }
  }
  // The four cylindrical stone supports sit under crossing strips
  // of painted metal. The lower two spring lines face Main Mall.
  const Y0=Y(arborX,arborZ)+.43;
  const foot=(s,t)=>[arborX+s*1.089,Y0+1.792,arborZ+t*1.071];
  for(const s of signs)for(const t of signs){
    const [x,y,z]=foot(s,t);
    const r=ring(x,z,.128,12);
    for(let j=0;j<r.length;j++){
      const a=i=>[r[i][0],Y0-.02,r[i][1]],b=i=>[r[i][0],y,r[i][1]];
      const k=(j+1)%r.length;
      Q(a(j),a(k),b(k),b(j),'#baac91');
    }
    B(x,y,z,.361,.128,.361,warm);
    B(x,y+.136,z,.213,.177,.223,steel,'metal');
    B(x,y+.235,z,.249,.047,.252,'#476579','metal');
  }
  function arch(a,b,H){
    const p=t=>{const q=lerp(a,b,t);q[1]+=.24+Math.pow(Math.sin(Math.PI*t),.735)*H;return q;};
    for(let j=0;j<23;j++)beam(p(j/23),p((j+1)/23),.057,.056,steel);
  }
  for(const s of signs){
    arch(foot(s,-1),foot(s,1),1.534);
    arch(foot(-1,s),foot(1,s),s>0?1.183:1.356);
    arch(foot(-1,s),foot(1,-s),1.692);
  }
  function lamp(x,z,y){
    B(x,y+1.838,z,.077,3.733,.077,steel,'metal');
    B(x,y+.304,z,.221,.606,.221,steel,'metal');
    B(x,y+3.642,z,.283,.117,.281,steel,'metal');
    const p=(i,j)=>{
      const a=i*Math.PI/6,b=(j-2.5)*Math.PI/6;
      return [x+.215*Math.cos(a)*Math.cos(b),y+3.866+.215*Math.sin(b),z+.215*Math.sin(a)*Math.cos(b)];
    };
    for(let i=0;i<12;i++)for(let j=0;j<5;j++)Q(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),'#fff5da','light');
  }
  // Four wings, with the columns set in the stone shoulders of the beds.
  for(const [x,z,w,d] of wingBeds){
    surround(rect(x,z,w,d),()=>deck+.416);
    B(x,deck+.26,z,w-.45,.198,d-.45,'#5d4838','matte');
    for(let i=-5;i<=5;i++)for(const t of signs)
      bush(x+.53*i,deck+.339,z+t*.36,.4,.39+random()*.27,pick([0,1,3]),4);
  }
  const timber='#726a58';
  for(const [x,z] of columns){
    cylinder(x,z,deck,.151,2.62,'#b5af99','stone',.128);
    B(x,deck+.16,z,.38,.32,.38,grey);
    B(x,deck+2.56,z,.39,.145,.39,coping);
    if(random()<.58){
      let a=[x+.18,deck+.23,z];
      for(let j=1;j<=17;j++){
        const b=[x+.17*Math.cos(j*.61),deck+.23+.14*j,z+.17*Math.sin(j*.61)];
        beam(a,b,.023,.024,bark,'wood');
        if(j>6)T(a,b,[b[0]+.23*Math.cos(j),b[1]+.07,b[2]+.22*Math.sin(j)],pick(shades),'turf');
        a=b;
      }
    }
  }
  for(const s of signs){
    for(const x of [20.75,23.06])B(s*x,deck+2.72,-14.5,.155,.24,20.64,timber,'wood');
    for(let j=0;j<=48;j++)B(s*21.905,deck+2.91,-24.65+j*.423,3.39,.164,.108,'#918571','wood');
    for(const t of signs){
      B(s*16.96,deck+2.72,Z+t*1.24,7.91,.236,.176,timber,'wood');
      for(const x of [13.4,16.9,20.35]){
        cylinder(s*x+.29,Z+t,deck+2.23,.121,.203,steel,'metal',.073);
        B(s*x+.29,deck+2.224,Z+t,.148,.033,.148,'#fff1cd','light');
        B(s*x+.29,deck+2.52,Z+t,.045,.31,.045,steel);
      }
    }
    for(let j=0;j<19;j++)B(s*(13.16+j*.399),deck+2.919,Z,.108,.164,3.56,'#938a76','wood');
    for(let i=0;i<48;i++){
      const x=s*(20.78+random()*.51),z=-24.5+random()*19.94;
      const m=s<0?flora.wisteria:flora.climber
      const base=pt([x,deck+2.818,z])
      bush(x,deck+2.818,z,.32+random()*.28,.22+random()*.24,3,0,m)
      // The old rose-head draws are replaced by species-specific blooms.
      // Keep the established random sequence for every subsequent plant.
      for(let q=0;q<6*(i%3);q++)random()
      // Hanging racemes over the west arbour and climbing roses on the east.
      for(let j=0;j<3;j++){
        const u=x+.34*Math.sin(j*2+i),v=z+.25*Math.cos(i*j),y=deck+2.825
        markPlant(g,m,pt([u,y,v]),'flower',base,false)
        for(let k=0;k<(s<0?10:6);k++){
          const a=k*2.4+i,t=s<0?y-.047*k:y-.065*Math.cos(k),r=s<0?.086-.005*k:.091
          const U=u+r*Math.cos(a),V=v+r*Math.sin(a)
          T([u,t+.042,v],[U,t-r,V],[U-r*Math.sin(a),t-.058,V+r*Math.cos(a)],k%2?'#'+m.petal:s<0?'#9562ce':'#d93966','matte')
        }
        g.cycle?.()
      }
    }
  }

  // The retaining wall curves away at the ends, below a second lookout.
  band(rear,deck-.12,1.79,.51,'#948f82','stone',.21);
  band(rear,deck+1.65,.1,.63,coping,'stone',.21);
  band(rear,deck+.03,.59,.38,leaf,'boxwood',-.19);
  ribbon(rear,.42,4.87,deck+1.61,leaf,'boxwood');
  band(rear,deck+1.64,.41,1.15,'#584635','boxwood',1.1);
  band(rear,deck+1.62,.76,1.37,leaf,'boxwood',2.38);
  band(rear,deck+1.65,.69,1.44,'#456333','boxwood',3.75);
  for(let i=0;i<196;i++){
    const x=-20+40*random();
    bush(x,deck+1.92,wall(x)+.8+.56*random(),.32,.22,i%4?0:1,4);
  }
  for(let i=1;i<front.length;i++){
    const [x,z]=front[i-1],[u,v]=front[i];
    Q([x,deck+1.62,wall(x)+4.58],[u,deck+1.62,wall(u)+4.58],[u,deck+1.62,v],[x,deck+1.62,z],leaf,'boxwood');
    Q([x,balcony,z],[u,balcony,v],[u,balcony,11.13],[x,balcony,11.13],'#bdb7a9','concrete');
    const a=[x,balcony,z],b=[u,balcony,v];
    for(let j=0;j<7;j++){
      const [px,y,pz]=lerp(a,b,j/7);
      B(px,y+.61,pz,j?.021:.054,1.074,j?.021:.054,rail,'metal');
    }
  }
  band(front,deck+1.47,balcony-deck-1.45,.32,grey);
  band(front,balcony,.105,.39,coping);
  for(const h of [.17,1.13])band(front,balcony+h,.052,.066,rail,'metal');
  B(0,balcony+.95,lip(0)+.06,1.16,.32,.051,'#866c47','metal');
  g.sign('UBC   ROSE GARDEN',pt([0,balcony+.96,lip(0)+.089]),1.11,.22,angle,'#f5e1ad','#735833');
  B(0,balcony+.397,11.38,8.85,.81,2.04,grey,'stone');
  B(0,balcony+.834,11.38,8.98,.095,2.13,coping);
  B(0,balcony+.957,11.38,8.61,.191,1.79,'#554531','boxwood');
  for(let i=0;i<119;i++)bush((random()-.5)*8.29,balcony+1,10.66+random()*1.39,.195,.151,3,i%3);
  for(const s of signs){
    // The planting and the curved seating stop on the garden side of the
    // flight. A narrow cheek on the outside leaves the east walk open.
    const start=10.5,end=axis-1.295,w=end-start,cx=s*(start+w/2);
    const levels=[1.69,3.14,plaza-deck];
    const edges=[.29,5.07,8.88,summit];
    for(let j=0;j<3;j++){
      const h=levels[j],d=edges[j+1]-edges[j],z=edges[j]+d/2;
      B(cx,deck+h/2-.23,z,w,h+.46,d,grey,'stone');
      B(cx,deck+h,z,w+.04,.1,d+.038,coping);
      B(cx,deck+h+.048,z,w-.32,.033,d-.35,'#493728','matte');
      if(j===2)hedge(cx,z+.45,plaza+.069,w-.5,1.96,.79);
      for(let k=0;k<(j===2?16:43);k++){
        const x=cx+(k%15-7)*.61+.15*random(),pz=edges[j]+.58+Math.floor(k/15)*(d-1.32)/2+.23*random();
        bush(x,deck+h+.057,pz,.39+.22*random(),.24+.41*random(),j===0?2:3,k%5===0?4:1);
      }
    }
    B(s*9.36,balcony+.27,11.72,2.32,.89,1.51,grey);
    hedge(s*9.36,11.72,plaza-.01,2.26,1.47,1);
    B(s*14.34,plaza+.08,13.53,12.29,.23,1.23,grey);
    hedge(s*14.34,13.53,plaza+.17,12.22,1.16,.84);
    B(s*10.49,balcony-.54,8.76,.36,3.14,6.45,grey,'stone');
    B(s*10.49,balcony+1.02,8.76,.49,.09,6.45,coping);
    B(s*10.48,balcony-1.22,4.62,.47,2.45,2.17,grey,'stone');
    B(s*18.18,deck+.76,2.61,4.69,1.64,4.6,grey,'stone');
    for(const z of [6.38,8.32,10.16]){
      for(let k=0;k<6;k++)bush(s*(8.68+.72*(k%3)),balcony+.25,z+.65*Math.floor(k/3),.46,.53,2,3);
    }
    B(s*9.45,balcony+.08,8.52,1.94,.56,5.18,grey,'stone');
    // Flush solid apron from each last riser to the first paver course.
    B(s*axis,plaza-.27,summit+.4,2.59,.536,.84,grey);
  }
  // Use the same risers and landing intervals for the visible stairs
  // and for foot placement. North stairways climb from opposite grades.
  for(const stair of stairs){
    for(const f of flights(stair,g.ground)){
      const {x,z,y,w,run,n,rise,landing}=f,end=z+run*n,high=y+rise*n;
      const bottom=stair[6]??80.3;
      for(let j=0;j<n;j++){
        const h=y+rise*(j+1),v=z+run*j;
        B(x,(bottom+h)/2-.087,v+run*.5,w,h-bottom+.174,run,'#878479');
        B(x,h-.014,v+.033,w+.012,.03,.091,'#cbc8ba','stone');
      }
      if(landing)B(x,(bottom+high)/2-.087,end+landing/2,w,high-bottom+.174,landing,'#a39f96');
      for(const s of signs){
        const a=x+s*(w/2-.065),b=z-.5*run,c=end-.5*run;
        const pole=(v,h)=>B(a,h+.432,v,.054,1.02,.054,rail,'metal');
        const spans=Math.ceil(run*n/1.45);
        for(let j=0;j<=spans;j++)pole(b+(c-b)*j/spans,y+n*rise*j/spans);
        beam([a,y+.94,b],[a,high+.94,c],.055,.057,'#7c8788');
        if(y===bottom||stair[6]===null&&z===stair[1])beam([a,y+.94,b-.32],[a,y+.94,b],.055,.057,'#7c8788');
        const exit=stair[0]===-axis&&stair[1]===street&&s===-1&&landing;
        beam([a,high+.94,c],[a,high+.94,c+(exit?.18:landing||.48)],.055,.057,'#7c8788');
        if(exit)pole(end,high);
        if(x===axis&&z>=1&&s===1){
          const D=run*n;
          for(let j=0;j<32;j++)pole(b+j*D/32,y+n*rise*j/32);
          for(let j=0;j<landing/.142;j++)pole(c+j*.142,high);
          beam([a,y+.172,b],[a,high+.172,c],.043,.043,rail);
          if(landing)beam([a,high+.172,c],[a,high+.172,c+landing],.043,.043,rail);
        }
        if(z>=1&&Math.abs(x)===axis&&Math.sign(x)===s){
          for(let j=0;j<n;j++){
            const h=y+rise*(j+1),v=z+run*j;
            B(a,h-.94,v+run*.5,.145,2.1,run,grey,'stone');
          }
        }
      }
    }
  }

  // Slatted metal seats with hoop armrests, oriented to the arc.
  for(const [x,z,a,y=roadY(x,z)] of seats){
    const P=(u,h,v)=>[x+u*Math.cos(a)+v*Math.sin(a),y+h,z-u*Math.sin(a)+v*Math.cos(a)];
    const tone=z>16?'#a7a79e':'#645c50';
    for(let j=0;j<6;j++){
      beam(P(-.93,.458,.22-j*.084),P(.93,.458,.22-j*.084),.068,.039,tone,'wood');
      beam(P(-.93,.535+.068*j,.205+j*.015),P(.93,.535+.068*j,.205+j*.015),.047,.052,tone,'wood');
    }
    for(const s of signs){
      const U=s*.84;
      beam(P(U,.398,-.22),P(U,.398,.23),.058,.059,rail);
      beam(P(U,.38,.196),P(U,.89,.306),.046,.049,rail);
      for(const t of signs)beam(P(U,-.11,.213*t),P(U,.42,.169*t),.05,.05,rail);
      const hoop=i=>P(U,.396+.327*Math.sin(i*Math.PI/9),.261*Math.cos(i*Math.PI/9));
      for(let i=0;i<9;i++)beam(hoop(i),hoop(i+1),.037,.042,'#7b8281');
    }
  }

  // The garage has a low projecting stone fascia and a daylight booth.
  const dark='#242a2e',blue='#153f72',white='#f2eee4';
  const title=(text,x,h,z,w,d,bg=dark)=>g.sign(text,pt([x,h,z]),w,d,angle+Math.PI,white,bg);
  B(0,deck-.94-.127,-34.05,10.95,.254,3.4,grey);
  B(0,deck-.47,-35.62,10.92,.96,.36,grey,'stone');
  B(0,deck+.04,-35.62,11.12,.122,.54,coping);
  B(0,deck-1.24,-35.32,28.33,.41,2.83,grey);
  B(0,83.53,-34.45,28,3.12,.24,dark,'matte');
  B(0,deck-.534,-36.22,12.7,1.14,.99,grey,'stone');
  B(0,deck+.059,-36.22,12.92,.108,1.08,coping);
  B(0,deck-.25,-36.741,12.69,.32,.095,'#b5afa0','stone');
  B(0,82.83,-37.05,5.16,2.17,3.18,grey);
  B(0,84.38,-37.05,4.96,1.05,3,'#426172','darkglass');
  B(0,84.895,-37.03,5.4,.171,3.31,grey);
  for(let x=-2.4;x<=2.4;x+=1.2)B(x,84.37,-38.58,.058,1.04,.06,steel);
  for(const s of signs){
    // At the north projection a short transverse hedge flanks the steps.
    // The longer boxwood run is set back, with a rose border on its inside.
    const x0=5.44,x1=20.58,mid=(x0+x1)/2;
    B(s*mid,deck+.112,-29.6,x1-x0,.26,1.69,grey);
    B(s*mid,deck+.248,-29.6,x1-x0+.06,.088,1.81,coping);
    B(s*mid,deck+.297,-29.6,x1-x0-.31,.034,1.5,'#493527','matte');
    hedge(s*mid,-30.09,deck+.306,x1-x0-.14,.59,.91,'#5a7037');
    hedge(s*mid,-28.87,deck+.3,x1-x0-.16,.235,.255,'#a0b854');
    for(let j=0;j<26;j++)bush(s*(x0+.47+j*.565),deck+.296,-29.34,.268,.27+.31*random(),j%4?3:2,j%3===0?4:1);
    for(let i=0;i<10;i++){
      const p=(j,h,r)=>{const [x,z]=turn(s,j*Math.PI/20,r);return [x,deck+h,z]};
      for(const [r,h,R,H,c,m] of [[1.58,0,1.58,.205,grey,'concrete'],[1.61,.205,1.61,.29,coping,'stone'],[1.61,.29,1.28,.29,coping,'stone'],[1.35,.29,1.35,.52,'#94ac51','boxwood'],[1.35,.52,1.1,.52,'#a0b854','boxwood'],[1.1,.52,1.1,.29,leaf,'boxwood']])
        Q(p(i,h,r),p(i+1,h,r),p(i+1,H,R),p(i,H,R),c,m);
      T(p(i,.29,1.3),p(i+1,.29,1.3),p(i,.29,0),'#473527');
    }
    // The paved recess in front of the transverse hedge is part of
    // the continuous deck. Keep the soil and edging behind the return.
    B(s*5.34,deck-.44,-33.05,.37,1.06,5.38,grey,'stone');
    B(s*3.55,deck-.508,-31.35,3.58,1.156,2.02,grey);
    B(s*3.55,deck+.07,-31.35,3.6,.085,2.02,coping);
    B(s*3.55,deck+.102,-31.43,3.29,.037,1.52,'#47372c','matte');
    hedge(s*3.54,-31.14,deck+.122,3.09,.72,.78);
    for(let j=0;j<11;j++)bush(s*(2.08+j*.293),deck+.119,-31.91,.236,.19,j%4?2:3,3);
    B(s*1.84,deck+.13,-29.99,.235,.26,.62,grey);
    B(s*1.84,deck+.274,-29.99,.273,.054,.65,coping);
    B(s*1.84,deck+.14,-29.67,.158,.132,.035,rail);
    for(let j=0;j<4;j++)B(s*1.84,deck+.094+j*.027,-29.646,.14,.009,.015,'#c7c2ac','metal');
    // Planted returns alongside the projecting terrace, above the garage.
    B(s*13,deck-1.03,-33.26,15.08,2.02,6.45,grey,'stone');
    B(s*12.98,deck-.011,-33.26,14.83,.038,6.09,'#45372d','matte');
    B(s*5.34,deck+.123,-33.25,.39,.13,4.43,coping);
    for(let i=0;i<5;i++){
      const x=s*(6.19+i*.8),z=-31.17-i*.81;
      cylinder(x,z,deck,.039,1.01,bark,'wood',.025,7);
      bush(x,deck+.82,z,.355,.48,3,5);
    }
    for(let i=0;i<80;i++){
      const u=5.93+(i%16)*.91,v=-30.99-Math.floor(i/16)*1.14;
      bush(s*u,deck,v,.38+.19*random(),.21+.45*random(),i%4?2:3,i%3===0?5:2);
    }
    for(const x of [2.79,8.28,13.83]){
      B(s*x,83.46,-35.57,.44,3.23,2.41,grey);
      for(let k=0;k<7;k++){
        const z=-43.7+k;
        beam([s*x,terrain(s*x,z)+.204,z],[s*x,terrain(s*x,z+1)+.204,z+1],.36,.17,'#e4ab41');
      }
      cylinder(s*x,-43.55,terrain(s*x,-43.55),.062,1.33,'#bf4d27');
    }
    for(const x of [5.52,11.03]){
      B(s*x,84.72,-36.66,4.68,.19,.15,dark);
      title(s>0?'Do Not Enter':'Entrance',s*x,84.72,-36.746,2.82,.19);
      B(s*x,84.94,-35.98,2.31,.06,.142,'#fff4c5','light');
    }
    for(let j=0;j<3;j++){
      const y=deck-3.12+j*1.14,z=-41.04+j*2.25;
      B(s*17.22,y-1.4,z,6.73,2.8,2.26,grey,'stone');
      B(s*17.22,y,z,6.78,.129,2.29,coping);
      for(let i=0;i<16;i++)bush(s*(14.43+(i%8)*.80),y+.05,z+.79*Math.floor(i/8)-.39,.56,.39+.5*random(),3,i%3);
    }
    // Continue the paving outside the roof, with the same heights the
    // player uses. No planter or wall crosses either east exit.
    const h=(x,z)=>verge(x,z,g.ground);
    const sideGrid=(a,b,c,d,col,kind,dy=0)=>grid(s<0?-b:a,s<0?-a:b,c,d,(x,z)=>h(x,z)+dy,col,kind,.57);
    sideGrid(edge,37,street,roof,s>0?'#68503a':'#64813f',s>0?'matte':'turf');
    if(s<0)sideGrid(edge,37,roof,summit,'#668445','turf');
    if(s<0){
      sideGrid(edge,31.4,westGap,westGap+1.92,'#aba398','pavers',.027);
      for(const v of [westGap-.09,westGap+2.01]){
        for(let k=0;k<9;k++){
          const x=-23.69-k*.56;
          bush(x,h(x,v)-.07,v+(v<westGap?-.32:.32),.43,.46,2,k%3);
        }
      }
    }else{
      // Open the eastern end of the arbour axis between two hedge returns.
      for(let j=0;j<130;j++){
        const x=23.81+random()*2.88,z=-29.76+random()*25.57;
        if(Math.abs(z-woodlandAxis)<4.15)continue;
        bush(x,h(x,z)-.11,z,.64+random()*.55,.58+random()*1.61,j%3?0:2,j%3===0?6:1);
      }
      for(const z of [-24.4,-17.8,-11.2,-7.9,-4.6]){
        for(const x of [20.75,23.06]){
          cylinder(x+(x<22?.39:-.39),z,deck+2.23,.14,.218,rail,'metal',.069);
          cylinder(x+(x<22?.39:-.39),z,deck+2.22,.1,.019,'#ffe6ae','light');
          B(x+(x<22?.39:-.39),deck+2.54,z,.035,.28,.044,rail);
          for(let i=0;i<14;i++){
            const a=i*.74+z;
            bush(x+.147*Math.cos(a),deck+.25+i*.182,z+.193*Math.sin(a),.131+.088*random(),.29,x<22?0:2,i%3?2:4);
          }
        }
      }
      // The exposed facade supports the plaza without consuming the walk.
      for(let k=0;k<25;k++){
        const z=1+11.36*k/25,z1=1+11.36*(k+1)/25;
        const H=deck+(plaza-deck)*(k+1)/25;
        B(edge+.026,(H+deck)/2-.12,(z+z1)/2,.122,H-deck+.28,z1-z,grey,'stone');
      }
      buildCourt({g,B,Q,T,beam,grid,bush,cylinder,hedge,lamp,terrain,random,pt,angle});
      // Sword ferns scattered over the unretained cedar bank.
      for(let j=0;j<53;j++){
        const x=23.59+random()*10,z=-41.55+random()*22,y=h(x,z);
        for(let i=0;i<8;i++){
          const a=i*.785+random()*.3,k=.31+random()*.39;
          const p=(d,t)=>[x+Math.cos(a)*d-Math.sin(a)*t,y+.035+k*Math.sin(d/k*2.55)*.71,z+Math.sin(a)*d+Math.cos(a)*t];
          for(let q=0;q<5;q++)T(p(q*k/5,0),p((q+1)*k/5,.076),p((q+1)*k/5,-.076),pick(shades),'boxwood');
        }
      }
    }
    for(const [x,z] of [[s*19.68,-25.65],[s*24.94,-43.64],...(s>0?[[23.96,-3.18]]:[])]){
      const h=z<-40?terrain(x,z):deck;
      cylinder(x,z,h,.284,.83,rail,'steel',.32);
      cylinder(x,z,h+.82,.34,.057,steel);
      cylinder(x,z,h+.875,.245,.015,dark);
      for(let i=0;i<14;i++)B(x+.314*Math.cos(.449*i),h+.437,z+.314*Math.sin(.449*i),.028,.792,.03,'#708083');
    }
    lamp(s*13.12,-44.37,terrain(s*13.12,-44.37));
    lamp(s*20.68,20.9,roadY(s*20.68,20.9));
    lamp(s*18.95,-28.15,deck);
  }
  function grid(x0,x1,z0,z1,h,col,m,step=1.26){
    const P=(x,z)=>[x,h(x,z),z];
    for(let x=x0;x<x1-.00001;x+=step)for(let z=z0;z<z1-.00001;z+=step){
      const u=Math.min(x+step,x1),v=Math.min(z+step,z1);
      Q(P(x,z),P(u,z),P(u,v),P(x,v),col,m);
    }
  }
  const drive=(x,z)=>terrain(x,z)+.12;
  grid(-14.25,14.25,-50,-34.49,drive,'#777675','busway');
  for(const s of signs)grid(s<0?-29:14.25,s<0?-14.25:29,-49.3,street,(x,z)=>apron(x,z,g.ground),grey,'pavers',.45);
  for(let x=-10.5;x<11;x+=1.13)grid(x,x+.56,-49.5,-46.44,(x,z)=>drive(x,z)+.032,white,'matte');
  const signY=drive(-10.2,-46);
  B(-10.2,signY+1.14,-46,1.18,2.28,.127,blue);
  title('P',-10.2,signY+1.871,-46.07,.89,.76,blue);
  title('UBC Parking',-10.2,signY+1.21,-46.07,1.12,.23,blue);
  B(-10.2,signY+.602,-46.08,1,.841,.027,white);
  for(const x of [2.45,9.38]){
    const y=drive(x,-46);
    B(x,y+.632,-46,.045,1.28,.046,rail);
    const point=i=>[x+.287*Math.cos(i*Math.PI/10),y+1.24+.287*Math.sin(i*Math.PI/10),-46];
    for(let j=0;j<20;j++)T(point(j),point(j+1),[x,y+1.24,-46],'#be2726');
    B(x,y+1.24,-46.019,.43,.099,.023,white);
  }

  // Crescent Road's square paving grid and pale inlaid bands continue
  // round the off-axis traffic island at the head of Main Mall.
  grid(-30,edge,summit,64,roadY,'#a69d90','pavers');
  grid(edge,30,38,64,roadY,'#a69d90','pavers');
  const stripe=(x,z)=>roadY(x,z)+.022;
  for(let i=-6;i<=6;i++)grid(i*3.5-.076,i*3.5+.076,14,63,stripe,'#d4c9b8','stone');
  for(let z=15.3;z<63;z+=3.5)grid(-23.2,23.2,z-.073,z+.073,(x,t)=>stripe(x,t)+.004,'#cfc4af','stone');
  for(let i=-5;i<=5;i++){
    const x=i*3.5,z=25.8,h=roadY(x,z);
    cylinder(x,z,h-.04,.113,.811,'#616865');
    cylinder(x,z,h+.758,.119,.168,white);
    cylinder(x,z,h+.921,.12,.04,rail);
  }
  const [mx,mz]=mast;
  const circle=(r,i,h)=>{
    const a=i*Math.PI/48,x=mx+r*Math.cos(a),z=44+r*Math.sin(a);
    return [x,roadY(x,z)+h,z];
  };
  for(let i=0;i<96;i++){
    for(let r=0;r<9.5;r+=.95){
      const R=Math.min(9.5,r+.95);
      if(R-r<.001)break;
      Q(circle(r,i,.142),circle(r,i+1,.142),circle(R,i+1,.142),circle(R,i,.142),'#789840','turf');
    }
    for(const [r,h,d,k] of [[9.46,.17,9.79,.17],[9.79,.17,9.79,0],[16.57,.034,16.85,.034]])
      Q(circle(r,i,h),circle(r,i+1,h),circle(d,i+1,k),circle(d,i,k),coping);
  }
  // Low clipped lettering facing Main Mall.
  const letters=['10010111001111','10010100101000','10010111001000','10010100101000','01100111001111'];
  letters.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(v==='1'){
      const x=mx+(i-6.5)*.649,z=45.21+j*.669;
      B(x,roadY(x,z)+.221,z,.652,.222,.674,'#2d542b','turf');
    }
  }));
  const H=roadY(mx,mz);
  cylinder(mx,mz,H,.71,.308,coping,'stone',.69,24);
  cylinder(mx,mz,H+.302,.364,.279,'#989990','metal',.235);
  cylinder(mx,mz,H+.57,.184,20.66,'#f8f6e9','metal',.079,16);
  cylinder(mx,mz,H+21.23,.119,.19,'#d4b66a','metal',.073);
  for(const h of [18.45,20.85])B(mx+.082,H+h,mz,.18,.066,.082,steel,'metal');
  for(const t of signs)beam([mx-.205,H+1.44,mz+.035*t],[mx-.11,H+21.16,mz+.035*t],.016,.016,'#d5c9b2');
  B(mx-.194,H+1.51,mz,.12,.29,.066,steel,'metal');
}
