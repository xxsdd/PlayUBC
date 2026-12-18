// UBC Rose Garden. The 1994 garage is underground. Its surveyed volume
// must not replace either the garden or the open flag plaza above it.
// Local origin on the garden axis, 14.5 m south of the arbour. Layout
// follows UBC landscape polygons 3481, 3490–3500 and the footway network.
import {triangulate} from './exchange-field.js';
const C=.883154565574647,S=.46908209655097327,angle=Math.atan2(S,C);
const origin=[-612.7399359993392,-208.05555723760665];
const at=(x,z)=>[origin[0]+x*C+z*S,origin[1]-x*S+z*C];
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
const beds=[
  ...signs.flatMap(s=>[[s*12.93,-29.623,16.061,1.67],[s*17.316,-11.861,5.967,1.54],
    [s*18.513,-5.843,3.571,1.596],[s*16.171,2.793,8.722,1.603],
    [s*14.525,14.911,11.804,1.711],[s*11.046,11.097,1.507,5.925]]),
  [4.431,14.869,5.671,1.708]
];
const rails=signs.map(s=>[[1.327*s,-2.037],[4.366*s,-1.798],[7.604*s,-1.271],
  [10.974*s,-.286],[13.296*s,.593],[20.647*s,.65]]);
function hedgeWall(path){
  return [...path.map(([x,z])=>[x,z-.191]),...path.slice().reverse().map(([x,z])=>[x,z+.191])];
}
const trellises=signs.flatMap(s=>[
  [s*17.372,-10.219,5.283,2.605],[s*19.532,-19.884,2.662,4.179]
]);
const posts=trellises.flatMap(([x,z,w,d])=>signs.flatMap(i=>signs.map(j=>[x+i*w/2,z+j*d/2])));
const benches=signs.flatMap(s=>[s*7.704,s*16.797]);
export function roseObstacles(){
  const shapes=[...petals.map(p=>p.rim),...bowls.map(b=>ring(...b,32)),...beds.map(b=>rect(...b)),
    ...rails.map(hedgeWall),...posts.map(p=>rect(...p,.332,.332)),
    ...benches.map(x=>rect(x,-26.422,1.95,.505))];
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
  const Y=(x,z)=>g.ground(...at(x,z));
  const pt=([x,y,z])=>{const [u,v]=at(x,z);return [u,y,v];};
  const B=(x,y,z,w,h,d,c,m='concrete',a=0)=>g.box(pt([x,y,z]),[w,h,d],c,m,angle+a);
  const Q=(a,b,c,d,k,m='stone')=>g.quad([a,b,c,d].map(pt),k,m);
  const T=(a,b,c,k,m='matte')=>g.tri([a,b,c].map(pt),k,m);
  const beam=(a,b,w,h,c,m='metal')=>g.beam(pt(a),pt(b),w,h,c,m);
  const cover=(r,col,kind,h)=>triangulate(g,r.map(p=>at(...p)),col,kind,h);
  const slab=(x,z,w,d,col,kind,h)=>cover(rect(x,z,w,d),col,kind,h);
  let seed=1994;
  function random(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296;}
  const pick=arr=>arr[Math.floor(random()*arr.length)];
  const limestone='#c5b9a4',warm='#d5cbb9',base='#aa9b83',steel='#385461',bark='#7b644a';
  const paving='#ac9f8d',grass='#698d3d',boxwood='#769236';
  // Exact terrain cuts avoid compressing the paving into the sloped
  // coastal DEM. A clear centreline links the gate and both side paths.
  slab(0,-5.281,46.99,49.68,paving,'pavers',.079);
  slab(0,-13.333,42.5,26.08,grass,'turf',.097);
  slab(0,Z,42.8,2.021,paving,'pavers',.119);
  slab(0,-13.266,2.039,27.166,paving,'pavers',.135);
  cover(ring(0,Z,5.847,56),paving,'pavers',.149);
  for(const s of signs){
    slab(s*16.084,-10.717,10.843,4.849,paving,'pavers',.123);
    slab(s*19.472,-20.361,4.088,8.354,paving,'pavers',.123);
    slab(s*20.044,-14.545,2.701,5.517,paving,'pavers',.129);
    slab(s*16.182,8.964,9.411,10.454,'#628544','turf',.112);
    slab(s*14.169,1.187,14.042,2.461,'#819548','turf',.099);
    for(const sign of [-1,1])slab(s*1.078,Z+7.58*sign,.092,4.782,warm,'stone',.143);
  }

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
        Q(previous[i],previous[k],next[k],next[i],col,j>=7?'turf':'stone');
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

  // The flower heads are small cupped rosettes, each tilted toward a
  // different side. The cupped petal and pale inner fold share one lip.
  function roseHead(x,y,z,r,id){
    const pal=flowers[id],a=random()*6.28,f=.36+.53*random(),s=Math.sin(a),c=Math.cos(a);
    const R=(v,t,h)=>[x+r*(v*c-t*s*f+h*s),y+r*(t*(1-f)+h*f),z+r*(v*s+t*c*f-h*c)];
    const p=(i,d,h)=>R(Math.cos(i*1.256637)*d,Math.sin(i*1.256637)*d,h);
    const face=R(.088,.037,.37),under=R(0,0,-.524);
    for(let j=0;j<5;j++){
      const A=p(j,1,j%2?.276:.109),B=p(j+1,1,j%2?.109:.276);
      T(A,B,under,pal[j%2]);T(B,A,face,pal[1+j%2]);
    }
    T(p(0,.48,.302),p(2,.404,.525),p(4,.44,.417),pal[3]);
  }
  function bush(x,y,z,r,h,id,count=4){
    const n=7,hue=pick(shades),M=[x,y+h,z],dz=.21*random();
    const around=(i,l,d)=>[x+r*Math.cos(i*6.283/n+dz)*l,y+d*h,z+r*Math.sin(i*6.283/n+dz)*l];
    for(let j=0;j<n;j++){
      const v=.77+random()*.286,a=around(j,1,.53),b=around(j+1,1,.53);
      Q(around(j,.54,0),around(j+1,.54,0),b,a,hue,'turf');
      T(a,b,M,pick(shades),'turf');
      const tip=around(j+.48,v+.21,.803+random()*.131);
      T(a,tip,around(j+.47,.528,.719),pick(shades),'turf');
      T(around(j+.47,.528,.719),tip,b,pick(shades),'turf');
      const leaf=around(j+.32,.728,.69);
      T(around(j+.39,.428,.667),around(j,.59,.807),
        [leaf[0],y+h*1.06,leaf[2]],pick(shades),'turf');
    }
    for(let i=0;i<count;i++){
      const a=random()*Math.PI*2,d=random()*.75;
      const m=id===-1?pick([0,0,1,2,2,3]):id;
      roseHead(x+r*Math.cos(a)*d,y+h*(.934-.224*d+random()*.229),z+r*Math.sin(a)*d,.061+.046*random(),m);
    }
  }
  for(const {s,t,inner,outer,rim} of petals){
    const datum=Y(s*4.45,Z+t*4.45),top=(x,z)=>.628+.58*Y(x,z)+.42*datum;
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
      bush(x,top(x,z)-.069,z,.374+random()*.17,.472+.291*random(),pick(colours),4);
    }
  }
  // Circular arbour and four detached round beds. The central
  // cylinder appears as a rose bed, rather than a water feature, in
  // the university photographs and planting polygons.
  for(const [x,z,r] of bowls){
    const h=Y(x,z)+.65,big=r>2,top=()=>h,loop=ring(x,z,r,big?52:26);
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
  const Y0=Y(arborX,arborZ)+.65;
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
  // Long peripheral rose borders with a taller green backing at the
  // far end and a second retaining hedge on the south terrace.
  for(const [x,z,w,d] of beds){
    const r=rect(x,z,w,d),top=(u,v)=>Y(u,v)+.582;
    const height=(x,z)=>[x,top(x,z)-.055,z];
    surround(r,top,false);
    Q(...r.map(p=>height(...p)),'#47452f','matte');
    const vert=d>w,N=Math.ceil(Math.max(w,d)/.741);
    for(let i=0;i<N;i++){
      const f=(i+.5)/N-.5,u=x+(vert?0:f*w),v=z+(vert?f*d:0),y=top(u,v);
      bush(u,y-.077,v,.513,.496+.33*random(),-1,3);
    }
    for(const s of signs){
      const x1=x+s*(w*.5-.281),z1=z+s*(d*.5-.32);
      const a=vert?[x1,z-d*.5+.2]:[x-w*.5+.22,z1],b=vert?[x1,z+d*.5-.2]:[x+w*.5-.22,z1];
      const tall=z< -27&&s<0?1.048:.275;
      for(let i=0;i<N;i++){
        const p=t=>{const [u,v]=lerp(a,b,t);return [u,top(u,v)+tall*.5-.02,v];};
        beam(p(i/N),p((i+1)/N),.233,tall+.04,tall>.8?'#386032':'#678434','turf');
      }
    }
  }

  // Two open pergola bays on each side of the garden. Separate
  // columns allow pedestrians to step between them.
  for(const [x,z,w,d] of trellises){
    const H=Y(x,z)+2.949;
    for(const i of signs){
      for(const j of signs){
        const X=x+w*i/2,V=z+d*j/2,y=Y(X,V);
        B(X,(H+y)/2,V,.242,H-y+.16,.242,'#b0a58e');
        B(X,H-.173,V,.369,.136,.371,limestone);
        B(X,y+.234,V,.366,.321,.361,base);
        for(const s of signs)
          beam([X,H-.594,V],[X-(s<0?i*.484:0),H,V-(s>0?j*.503:0)],.087,.098,bark,'wood');
      }
      B(x,H,z+i*d/2,w+.818,.192,.172,bark,'wood');
      B(x+i*w/2,H-.046,z,.157,.193,d+.767,bark,'wood');
    }
    const n=Math.ceil(w/.388);
    for(let j=0;j<=n;j++){
      const u=x+w*(j/n-.5);
      B(u,H+.218,z,.115,.266,d+1.278,'#998162','wood');
      B(u,H+.357,z,.121,.017,d+1.279,'#b6a588','wood');
    }
  }
  for(const chain of rails){
    for(let j=0;j<chain.length-1;j++){
      const a=chain[j],b=chain[j+1];
      const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.13);
      const P=(i,h)=>{const [x,z]=lerp(a,b,i/n);return [x,Y(x,z)+h,z];};
      beam(P(0,.139),P(n,.139),.401,.342,base,'stone');
      beam(P(0,.346),P(n,.346),.424,.121,warm,'stone');
      for(const h of [.533,1.264])beam(P(0,h),P(n,h),.045,.047,steel);
      for(let i=0;i<n;i++){
        const w=i%12===0?.051:.021;
        beam(P(i,.391),P(i,1.257),w,w,steel);
      }
      beam(P(n,.389),P(n,1.276),.052,.052,steel);
    }
  }
  function lamp(x,z){
    const y=Y(x,z);
    B(x,y+1.838,z,.077,3.733,.077,steel,'metal');
    B(x,y+.304,z,.221,.606,.221,steel,'metal');
    B(x,y+3.642,z,.283,.117,.281,steel,'metal');
    const p=(i,j)=>{
      const a=i*Math.PI/6,b=(j-2.5)*Math.PI/6;
      return [x+.215*Math.cos(a)*Math.cos(b),y+3.866+.215*Math.sin(b),z+.215*Math.sin(a)*Math.cos(b)];
    };
    for(let i=0;i<12;i++)for(let j=0;j<5;j++)Q(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),'#fff5da','light');
  }
  for(const s of signs){
    lamp(s*12.528,-30.303);
    lamp(s*21.353,2.768);
    for(const x of benches.filter(x=>x*s>0)){
      const z=-26.422,H=Y(x,z)+.526;
      for(const i of signs){
        B(x+.754*i,H-.207,z,.059,.561,.49,steel,'metal');
        B(x+.754*i,H+.229,z-.213,.056,.573,.066,steel,'metal');
      }
      for(let i=0;i<5;i++)B(x,H,z+.097*i-.194,1.938,.052,.079,bark,'wood');
      for(let i=0;i<3;i++)B(x,H+.204+.112*i,z-.199,1.938,.092,.051,bark,'wood');
    }
  }
}
