import {plants as flora,markPlant,plantAt,shrubAt,named} from './plants29.js'
// Nitobe Memorial Garden. Local coordinates use the same survey axes as
// Commons. The tea house and service buildings use UBC footprint outlines.
// The smaller roofs, lanterns and bridges follow the illustrated guide.
// Pedestrian polygons supersede the coarse generic paths at the island.
import site from './rings-nitobe.json';
const yaw=Math.PI*28/180,c=Math.cos(yaw),s=Math.sin(yaw),tau=2*Math.PI;
const spot=(u,v)=>[u*c+v*s,-u*s+v*c];
const local=([x,z])=>[x*c-z*s,x*s+z*c];
const toWorld=([u,h,v])=>{const [x,z]=spot(u,v);return [x,h,z]};
const segment=b=>{const [u]=local(b[3][0][0]);return u> -774?'gate':u< -800?'store':'tea'};
export const nitobeTrees=site.trees;
// Keep the W-key walking/cycling contact independent of the terrain atlas.
// Project onto the tangent and transverse axes used to lay each deck. The
// short eased transitions at the threshold avoid a sudden step in the view.
const spans=[[-826.51,-295.85,-816.47,-281.7,77,2.104,.42],
 [-841.8,-268.98,-838.3,-265,11,1.85,.12],[-792.1,-310.4,-795.2,-310.4,10,1.19,.072],
 [-794.09,-340.13,-789.32,-337.67,10,1.99,.083]];
export function nitobeRise(x,z){
 if(x< -918||x> -810||z<50||z>180)return 0;
 const u=x*c-z*s,v=x*s+z*c;
 for(const [x0,z0,x1,z1,n,w,rise] of spans){
   const a=x1-x0,b=z1-z0,k=a*a+b*b;
   const f=((u-x0)*a+(v-z0)*b)/k;
   const across=(u-x0)*b-(v-z0)*a;
   if(across*across>k*(w/2+.27)**2||f<-.2||f>1.2)continue;
   const L=Math.sqrt(k);
   const end=Math.min(f,1-f)*L,dist=w/2-Math.abs(across)/L;
   const feather=Math.max(0,Math.min(1,1+end/.55,1+dist/.27));
   const t=Math.max(0,Math.min(f,1));
   return feather*(.204+4*rise*t*(1-t));
 }
 return 0;
}
const lampSites=[[-802.75,-303.39,.96],[-780.75,-322.2,1.77],[-838.77,-272.65,1.34],
  [-845.52,-280.64,1.56],[-835.16,-259.07,1.36],[-789.31,-258.64,1.47]];
export function nitobeObstacles(b){
  const rings=[b[3][0]];
  if(segment(b)!=='gate')return rings;
  for(const r of site.blocked)rings.push(r.map(p=>spot(...p)));
  const rect=(l,r,t,h)=>rings.push([spot(l,t),spot(r,t),spot(r,h),spot(l,h)]);
  rect(-774.19,-773.81,-341,-301.11);
  rect(-774.19,-773.81,-298.87,-245.22);
  for(const z of [-341,-245.22])rect(-789.4,-774,z-.195,z+.195);
  for(const [u,v] of lampSites)rect(u-.25,u+.25,v-.25,v+.25);
  rect(-829.59,-828.55,-296.33,-295.31);
  return rings;
}
const charcoal=0x312c27,wood=0x5b3f2e,cedar=0x916f4d,shingle=0x53564e,paper=0xede3d1;
const moss=[0x6c8538,0x879142,0x4e6933,0x768c3a,0x78874d,0x537b34];
const stone=[0x736f68,0x888783,0x89887d,0x51504d,0x898479,0x6d6d64];
export function nitobe(g,b){
 let seed=1960;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=list=>list[Math.floor(rand()*list.length)];
 const grade=(u,v)=>g.ground(...spot(u,v));
 const pt=(u,v,h=0)=>[u,grade(u,v)+h,v];
 const box=(u,y,v,w,h,d,col,mat='wood',rot=0)=>g.box(toWorld([u,y,v]),[w,h,d],col,mat,yaw+rot);
 const beam=(a,b,w,d,col,mat='wood')=>g.beam(toWorld(a),toWorld(b),w,d,col,mat);
 const Q=(a,b,c,d,col,mat='wood')=>g.quad([a,b,c,d].map(toWorld),col,mat);
 const T=(a,b,c,col,mat='wood')=>g.tri([a,b,c].map(toWorld),col,mat);
 function hip(u,y,v,w,d,rise,col){
   const ring=(f,h)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>
      [u+a*(w-f*Math.min(w,d))*.5,y+h,v+b*(d-f*Math.min(w,d))*.5]);
   const edge=ring(0,0),base=ring(0,-.15),mid=ring(.27,rise*.18),tip=ring(.992,rise);
   for(let i=0;i<4;i++){
     const j=(i+1)%4;
     Q(edge[i],edge[j],mid[j],mid[i],col,'metal');
     Q(mid[i],mid[j],tip[j],tip[i],col,'metal');
     Q(edge[i],base[i],base[j],edge[j],wood);
     beam(edge[i],mid[i],.084,.083,col,'metal');beam(mid[i],tip[i],.085,.084,col,'metal');
     for(let k=1;k<14;k++){
       const lerp=r=>r[i].map((n,t)=>n+(r[j][t]-n)*k/14);
       beam(lerp(edge),lerp(mid),.022,.023,0x474a43,'metal');
       beam(lerp(mid),lerp(tip),.022,.023,0x474a43,'metal');
     }
   }
   Q(...base,wood);Q(...tip,col,'metal');
 }
 // A stepped profile with a flat top works for moss, river rocks and
 // Japanese-style cloud pruning. Different base radii keep roots planted.
 function mound(u,y,v,w,h,d,col,kind='stone',n=6){
   const a=rand()*tau,A=[],B=[];
   for(let i=0;i<n;i++){
     const x=w*Math.cos(a+tau*i/n)*(.83+.32*rand()),z=d*Math.sin(a+tau*i/n)*(.82+.32*rand());
     A.push([u+x,y-.22*h,v+z]);B.push([u+x*.77,y+h*(.54+.31*rand()),v+z*.82]);
   }
   // Preserve the draw sequence used for the older garden layout.
   // Maple crowns follow the surveyed branches instead of a closed mound.
   if(kind==='maple')return;
   const top=[u+w*.17,y+h,v];
   for(let i=0;i<n;i++){
     const j=(i+1)%n;
     Q(A[i],B[i],B[j],A[j],col,kind);T(B[i],top,B[j],col,kind);
   }
 }
 function azalea(u,v,r,col=pick(moss)){
   const y=grade(u,v);
   const foot=toWorld([u,y,v])
   markPlant(g,flora.azalea,foot)
   mound(u,y,v,r,r*.84,r*.81,col,'turf',7);
   for(let i=0;i<5;i++){
    const a=i*tau/5;
    mound(u+Math.sin(a)*r*.68,y+r*.15,v+Math.cos(a)*r*.57,r*.49,r*(.36+.43*rand()),r*.52,col,'turf',5);
   }
   g.cycle?.()
   for(let j=0;j<11;j++){
    const x=u+r*.58*Math.sin(j*2.4),z=v+r*.58*Math.cos(j*2.4),h=y+r*(.73+.11*Math.sin(4*j))
    markPlant(g,flora.azalea,toWorld([x,h,z]),'flower',foot,false)
    mound(x,h,z,.105,.082,.105,0xff9abc,'matte',5)
   }
   g.cycle?.()
 }
 function lantern(u,v,H){
   const h=grade(u,v)+.055,n=H<1?6:4,span=n===6?.60:.237;
   const section=(r,h0,i)=>[u+H*r*Math.cos((.5+i)*tau/n),h+H*h0,v+H*r*Math.sin((.5+i)*tau/n)];
   const frustum=(a,r,b,t,col,mat='stone')=>{
    for(let i=0;i<n;i++)Q(section(r,a,i),section(t,b,i),section(t,b,i+1),section(r,a,i+1),col,mat);
   };
   if(n===6)for(let i=0;i<n;i+=2)beam(section(.39,-.06,i),section(.235,.39,i),.098,.119,0x918777,'stone');
   else{frustum(-.06,.16,.13,.165,0x958e7c);frustum(.13,.124,.49,.084,0x8a806d);}
   frustum(.38,.18,.47,span*.7,0x776e5c);frustum(.47,span*.73,.529,span*.68,0xa09785);
   frustum(.529,span*.45,.73,span*.45,0x5d594c);
   for(let i=0;i<n;i++){
    const P=(f,t)=>{const a=section(span*.46,t,i),b=section(span*.46,t,i+1);return a.map((x,j)=>x*(1-f)+b[j]*f)};
    Q(P(.23,.553),P(.23,.681),P(.77,.681),P(.77,.553),0xffda94,'light');
    beam(P(.5,.551),P(.5,.691),.012,.014,charcoal);
    beam(P(.04,.52),P(.04,.74),.053,.055,0xa0987d,'stone');
   }
   frustum(.705,span*.42,.732,span,0x766e5d);
   frustum(.732,span,.756,span,0x958b72);
   frustum(.756,span,.823,span*.62,0x7d7e58);
   frustum(.823,span*.62,.86,.062,0x797154);
   frustum(.86,.06,.919,.083,0x938570);frustum(.919,.083,1,.011,0xa1997f);
 }
 function house(u,v,y,w,d,height){
   box(u,y+height*.5-.24,v,w,height+.48,d,0x726c60,'stone');
   for(const side of [-1,1]){
    for(const axis of [0,1]){
      const len=axis?w:d,n=Math.ceil(len/1.26),width=len/n;
      const panel=(shift,z,dist,depth,h,k,col,mat='wood')=>{
        box(u+(axis?shift:side*(w/2+dist)),y+z,v+(axis?side*(d/2+dist):shift),k,h,depth,col,mat,axis?0:Math.PI/2)
      };
      for(let i=0;i<n;i++){
        const x=(i+.5)*width-len/2;
        panel(x,height*.57,.008,.032,height*.85,width,paper,'matte');
        if((i!==0||w<5)&&i!==n-1){
          panel(x,height*.56,.038,.041,height*.64,width-.092,0x81776a,'warmglass');
          for(let j=1;j<5;j++)panel(x,height*(.24+.128*j),.072,.03,.023,width,wood);
          for(let j=-1;j<=1;j++)panel(x+j*width/4,height*.56,.073,.03,height*.64,.023,wood);
        }
        panel(x-width/2,height*.514,.066,.106,height,.088,charcoal);
      }
      for(const z of [.22,.58,height*.88,height])panel(0,z,.061,.086,.117,len,wood);
    }
   }
 }
 if(segment(b)==='store'){
   const y=grade(-823,-249.82);house(-823,-249.82,y,5.12,2.6,2.32);hip(-823,y+2.47,-249.82,6.09,3.69,.95,shingle);return;
 }
 if(segment(b)==='tea'){
   const h=grade(-782,-263.52)+.074;
   house(-781.92,-263.58,h,9.11,5.24,2.56);
   house(-780.74,-259.42,h,8.62,2.81,2.27);
   hip(-781.83,h+2.942,-263.57,11.35,7.37,1.95,0x494c45);
   hip(-780.74,h+2.55,-259.33,10.3,4.92,1.11,0x55564b);
   for(let i=0;i<6;i++)box(-781.8,h+.25,-266.27-.15*i,9.77,.081,.146,cedar);
   for(let j=-3;j<=3;j++)box(-781.8+j*1.48,h+1.53,-267.03,.105,2.73,.105,wood);
   for(const v of [-266.4,-266,-265.6])box(-786.93,h+.096,v,.75,.193,.395,0x706d67,'stone');
   return;
 }
 // The public entrance and its modest office replace the 27.3 m generic
 // envelope. The door axis is the measured paving junction at the gate.
 const gateZ=-299.99,G=grade(-774,gateZ);
 house(-769.99,-303.11,G,2.1,3.69,2.39);
 hip(-770.19,G+2.56,-303.61,3.26,4.97,.81,0x636750);
 // Match each return to the same centreline as the gate posts. Split the
 // stone base by course and add a dark tiled ridge above the white plaster.
 function wall(z0,z1){
  const count=Math.ceil((z1-z0)/2.42),d=(z1-z0)/count
  for(let i=0;i<count;i++){
   const a=z0+d*i,b=a+d,v=(a+b)/2,u=-774
   const ht=t=>grade(u,t)
   const P=(t,o,h)=>[u+o,ht(t)+h,t]
   const plank=(x,H,w,k,c,m)=>beam(P(a,x,H),P(b,x,H),w,k,c,m)
   box(u,ht(v)+1.37,v,.228,1.39,d+.013,paper,'matte')
   box(u,ht(v)+.223,v,.371,1.065,d+.012,0x5c5952,'stone')
   box(u,ht(a)+1.29,a,.282,1.514,.122,wood)
   plank(0,.742,.393,.059,0x9c9381,'stone')
   plank(0,1.98,.352,.131,charcoal,'wood')
   plank(0,2.187,.142,.138,0x4c504f,'metal')
   for(const side of [-1,1]){
    // Sloped stonework with irregular vertical joints.
    const face=(t,h)=>P(t,side*(.221-h*.03),h)
    const joints=(r,j)=>a+d*Math.max(0,Math.min(1,(j+(r%2)*.39+.11*Math.sin((r*31+j*7+i)*1.78))/4))
    for(let r=0;r<2;r++)for(let j=-1;j<=4;j++){
     const h0=r? .34:-.21,h1=r?.716:.331
     const aa=joints(r,j),bb=joints(r,j+1),cc=joints(r+1,j),dd=joints(r+1,j+1)
     if(Math.max(bb-aa,dd-cc)<.042)continue
     Q(face(aa+.007,h0),face(cc+.007,h1),face(dd-.007,h1),face(bb-.007,h0),stone[(i*13+j+9*r+2)%stone.length],'stone')
    }
    Q(P(a,0,2.192),P(a,side*.405,2.04),P(b,side*.405,2.04),P(b,0,2.192),0x555755,'metal')
    plank(side*.376,2.014,.086,.091,0x414440,'metal')
    for(let k=0;k<9;k++){
     const t=a+k*d/9
     beam(P(t,.029*side,2.204),P(t,.414*side,2.043),.057,.057,0x787978,'metal')
    }
   }
  }
 }
 wall(-341,gateZ-1.13);wall(gateZ+1.13,-245.22)
 // Low clipped pines along Lower Mall. Keep the opening and ticket path clear.
 for(const z of [-328,-322,-318,-315,-312,-309,-295,-292.4,-289.6,-283,-280.7,-278.1,-275.5,-272.9,-263.5,-260.9,-258.2,-255.4,-250.4]){
  const u=-771.76+.27*Math.sin(z*2),y=grade(u,z)
  beam([u,y,z],[u+.08,y+.9,z-.09],.077,.078,wood)
  for(let j=0;j<5;j++){
   const a=1.97*j,r=j===4?.08:.74,h=.48+j*.129
   const x=u+Math.sin(a)*r,v=z+Math.cos(a)*r
   beam([u,y+.263,z],[x,y+h,v],.052,.053,wood)
   mound(x,y+h-.04,v,.515,.299,.59,moss[(j+3)%moss.length],'turf',9)
  }
 }
 // Both short returns follow the garden edge, out of the paths.
 for(const v of [-341,-245.22])for(let i=0;i<7;i++){
  const u=-775.1-i*2.2,h=grade(u,v)
  box(u,h+.27,v,2.23,1.03,.399,0x777267,'stone')
  box(u,h+1.36,v,2.23,1.31,.22,paper,'matte')
  box(u+1.1,h+1.35,v,.137,1.47,.28,wood)
  box(u,h+2.05,v,2.26,.15,.73,shingle,'metal')
  box(u,h+2.156,v,2.26,.098,.143,charcoal)
 }
 for(const t of [-1,1]){
   const v=gateZ+1.13*t;
   box(-774,G+1.26,v,.238,2.58,.227,wood);box(-774,G+.145,v,.319,.29,.308,0x514f4c,'stone');
   box(-774,G+2.37,v,1.74,.146,.245,wood);
   box(-774,G+1.06,v+.39*t,.095,2.05,.72,wood);
   for(let j=-1;j<=1;j++)box(-773.936,G+1.07,v+t*.36+j*.19,.038,1.9,.023,charcoal);
 }
 box(-774,G+2.272,gateZ,.268,.274,3.39,charcoal);
 box(-774,G+2.666,gateZ,.269,.235,4.18,wood);
 for(const t of [-1,1]){
   const roof=(f,v)=>[-774+t*f,G+2.968-.4*f+.055*f*f,gateZ+v];
   for(let i=-8;i<8;i++){
     const v=i*.243;
     Q(roof(.02,v),roof(1.09,v),roof(1.09,v+.243),roof(.02,v+.243),0x555b48,'metal');
     beam(roof(.012,v),roof(1.088,v),.091,.068,0x777b5e,'metal');
     beam(roof(.023,v).map((n,k)=>k===1?n-.11:n),roof(1.1,v).map((n,k)=>k===1?n-.11:n),.078,.109,wood);
   }
   box(-774+t*1.088,G+2.555,gateZ,.146,.113,3.95,wood);
 }
 // Pebbled approach, individual stone pads and alternating wall masonry.
 for(let i=0;i<30;i++){
   const u=-769.87-i*.217;
   const h=grade(u,gateZ);
   box(u,h+.082,gateZ,.218,.039,1.606,0xa79679,'matte');
   for(let j=0;j<10;j++){
     const v=gateZ-.72+.157*j+.032*(rand()-.5);
     const t=.106+rand()*.039;
     box(u+.05*(rand()-.5),h+.108,v,.122+.075*rand(),.013,t,pick(stone),'stone',rand()*.72);
   }
 }
 for(let i=0;i<4;i++)for(const side of [-1,1])for(let j=0;j<4;j++){
   const z=gateZ+side*(1.53+.527*j+.18*(i%2));
   box(-773.818,G+i*.183+.108,z,.068,.171,.507,pick(stone),'stone',.022*rand());
 }
 box(-774,G+2.989,gateZ,.225,.137,4.09,shingle,'metal');
 for(let i=0;i<4;i++)mound(-773+.3*i,G,-297.94+.17*i,.47,.88-i*.15,.59,pick(stone));
 // These covers are measured along the same gridded terrain as the paths.
 // The campus heightmap has no bed elevations. The water follows the local
 // grade while the planar reflector uses its mean elevation (as at MOA).
 for(const [key,h,col,finish] of [['water',.093,0x244a35,'pond'],['moss',.051,0x677c37,'turf'],['gravel',.062,0xb1a99a,'matte']]){
   const list=site[key];
   for(let j=0;j<list.length;j+=3){
     const [a,b,c]=list.slice(j,j+3).map(([x,z])=>pt(x,z,h));
     T(a,b,c,col,finish);
   }
 }
 for(const [x,z,r] of site.rocks){
   const h=grade(x,z)+.04;
   const hScale=x> -806&&x< -793&&z> -316&&z< -301?.47:1;
   mound(x,h,z,r,r*(.37+.62*rand())*hScale,r*.91,pick(stone),'stone',6);
   if(rand()<.15)mound(x,h+r*.24*hScale,z,r*.65,r*.33,r*.61,pick(moss),'turf',5);
 }
 for(const p of lampSites)lantern(...p);
 // Seven receding stone roofs on the northern bank.
 const px=-829.07,pz=-295.82,py=grade(px,pz);
 box(px,py+.169,pz,1,.45,.98,0x625f52,'stone');
 box(px,py+.59,pz,.628,.49,.623,0x67675a,'stone');
 for(let k=0;k<7;k++){
   const y=py+.817+k*.237,w=.966-.068*k;
   box(px,y,pz,w,.09,w,0x515440,'stone');
   box(px,y+.091,pz,w*.61,.096,w*.61,0x68694b,'stone');
   box(px,y+.169,pz,.258,.17,.258,0x4d503d,'stone');
 }
 for(let i=0;i<8;i++)box(px,py+2.439+i*.071,pz,.215-i*.016,.065,.215-i*.016,0x6e725d,'stone');
 function bridge(x,z,u,v,n,w,rise){
   const a=Math.atan2(x-u,v-z),L=Math.hypot(u-x,v-z),d=L/n;
   const point=(k,l=0,h=0)=>{
     const f=k/n,b=x+f*(u-x)+Math.cos(a)*l,e=z+f*(v-z)+Math.sin(a)*l;
     return pt(b,e,.13+rise*(1-(2*f-1)**2)+h);
   };
   for(let i=0;i<n;i++){
     const [U,y,V]=point(i+.5);
     box(U,y,V,w,.148,d-.004,i%4?0x977957:0x967653,'wood',-a);
     if(n>20){
       for(const side of [-1,1]){
         const [X,Y,Z]=point(i+.5,side*w*.495);
         box(X,Y-.049,Z,.103,.143,d-.01,0x6f503b,'wood',-a);
       }
     }
   }
   for(const i of [-1,1]){
     for(let j=0;j<6;j++)beam(point(n*j/6,i*.3*w,-.143),point(n*(j+1)/6,i*.3*w,-.143),.108,.186,wood);
     for(const f of [.33,.67]){
       const [X,Y,Z]=point(n*f,i*.318*w);
       box(X,Y-.36,Z,.188,.682,.188,wood);
     }
   }
 }
 for(const args of spans)bridge(...args);
 // Azumaya, on the south bank adjacent to the arched bridge.
 const xu=-813.49,zv=-282.09,sill=grade(xu,zv)+.246;
 box(xu,sill-.174,zv,4.53,.388,3.93,0x867965,'stone');
 for(let i=0;i<21;i++)box(xu,sill+.06,zv+1.81-.18*i,4.43,.103,.176,cedar);
 for(const sx of [-1,1])for(const sz of [-1,1]){
   box(xu+1.944*sx,sill+1.288,zv+1.691*sz,.15,2.44,.15,wood);
   for(const [x,z] of [[-.55*sx,0],[0,-.44*sz]]){
    beam([xu+1.944*sx,sill+1.973,zv+1.691*sz],[xu+1.944*sx+x,sill+2.476,zv+1.691*sz+z],.088,.091,wood);
   }
 }
 for(const i of [-1,1]){
   box(xu+1.944*i,sill+2.42,zv,.13,.161,4.28,wood);
   box(xu,sill+2.42,zv+1.691*i,4.675,.161,.127,wood);
   box(xu+1.924*i,sill+.914,zv,.118,.105,3.325,wood);
   box(xu+1.71*i,sill+.536,zv,.395,.095,3.3,cedar);
   for(let j=0;j<18;j++)box(xu+1.924*i,sill+.482,zv-1.531+.18*j,.053,.758,.149,cedar);
 }
 box(xu,sill+.947,zv-1.66,3.76,.081,.093,wood);
 for(let j=0;j<22;j++)box(xu-1.789+.17*j,sill+.46,zv-1.66,.048,.858,.144,cedar);
 hip(xu,sill+2.68,zv,5.63,5.17,1.52,0x636547);
 // Forked, low-pruned accent trees. Background evergreens use instanced
 // campus crowns. The smaller canopies here are mirrored with the pavilion.
 function maple(x,z,h,r,col,lean){
   const y=grade(x,z),p=[x,y-.14,z],fork=[x+lean*.29,y+h*.27,z+.26];
   const foot=toWorld(p),m=named.get('Acer palmatum')
   plantAt(foot[0],foot[2],m,'Garden estimate','Japanese maple')
   beam(p,fork,.33,.32,0x503e33);
   for(let j=0;j<7;j++){
    const a=j*2.39,radius=r*(.47+.42*rand());
    const tip=[x+lean+radius*Math.cos(a),y+h*(.65+.32*rand()),z+radius*Math.sin(a)];
    const mid=tip.map((v,i)=>i===1?fork[i]*.43+.57*v:fork[i]*.75+.25*v);
    beam(fork,mid,.124,.131,0x5a4436);beam(mid,tip,.083,.072,0x5a4436);
    for(let k=0;k<7;k++){
     const u=tip[0]+r*.34*Math.cos(k*2.4),v=tip[2]+r*.36*Math.sin(k*2.4),y0=tip[1]+r*(.17*rand()-.04);
     beam(tip,[u,y0,v],.042,.037,wood);
     const depth=r*(.142+.159*rand());
     markPlant(g,m,toWorld([u,y0,v]),'leaf',foot,false)
     mound(u,y0,v,r*.30,depth,r*.292,pick(col),'maple',6);
     // Vary the opening and pitch of each twig. Two joined strips form
     // a shallow arc; the leaves hang down at the tips of outer twigs.
     for(let t=0;t<16;t++){
       const a=t*2.39999+.46*k;
       const rr=r*(.246+.135*rand());
       const lift=r*(.205*rand()-.054),span=r*(.116+.095*rand());
       const tint=pick(col),tipTint=pick(col);
       const dx=Math.sin(a),dz=Math.cos(a);
       const height=lift+depth*(t%3===1?.66:t%3===0?.10:-.48);
       const at=(f,side)=>[u+dx*f*rr+dz*span*side,
        y0+height*f+rr*.22*Math.sin(f*3.14)+side*span*.49*Math.cos(t*1.27),
        v+dz*f*rr-dx*span*side];
       const band=(s,e,colour)=>g.quad([at(s,-1),at(s,1),at(e,1),at(e,-1)].map(toWorld),colour,'maple',[0,s,1,s,1,e,0,e]);
       band(0,.5,tint);band(.5,1,tipTint);
     }
     g.cycle?.()
    }
   }
 }
 const amber=[0xb96238,0xba4624,0xc87530,0x993717,0xde9038];
 maple(-773.09,-297.28,5.9,2.85,moss,.3);
 maple(-815.45,-284.19,5.1,3.17,amber,-2.9);
 maple(-818.02,-296.53,7.8,3.69,[0xa2ad3b,0x7d9b37,0x9aa638],-1.1);
 maple(-806.46,-285.73,6.6,2.58,moss,-1.38);
 maple(-797.28,-306.46,4.7,2.58,moss,-1.11);
 maple(-788.32,-268.75,4.62,3.08,moss,-.47);
 maple(-836.66,-286.93,6.15,3.53,moss,-1.77);
 maple(-831.91,-302.82,8.3,4.1,moss,-.76);
 maple(-827.73,-297.84,5.8,3.7,moss,1.46);
 maple(-837.59,-292.69,7.4,4.75,moss,-.17);
 for(let i=0;i<17;i++){
   const x=-842+i*1.34;
   azalea(x,-294-(x+840)*.558+rand(),.79+rand()*.91);
 }
 for(const [u,v,r] of [[-815.2,-284.6,1.45],[-811.1,-283.2,1.38],[-801.5,-304.2,.37],[-801.03,-303.1,.47],[-800.4,-304.6,.76],
   [-807,-285.3,1.67],[-806,-282,1.23],[-803.7,-285.3,1.11],[-817,-302,1.2],[-816,-306,1.51],[-819,-299,1.02],[-829,-294,1.17],
   [-813,-317,1.7],[-783,-286,1.16],[-780,-292,.77],[-791,-278,1.1],[-789,-274,.85],[-789.5,-264,1.41],
   [-788.97,-268.73,.8],[-786.5,-258.03,.86],[-776,-257.41,1.1],[-775.9,-298.72,.61],[-782,-301,1.28]])azalea(u,v,r);
 for(let i=0;i<85;i++){
   const x=-775-rand()*57,v=-316-(x+775)*.31-rand()*19;
   if(v> -333&&v< -314&&x> -791&&x< -778)azalea(x,v,.34+rand()*.71);
 }
 for(let i=0;i<22;i++){
   const x=-780.2+rand()*3.2,z=-344.2+rand()*1.6;
   mound(x,grade(x,z),z,.61,rand()*1.34,.56,pick(stone));
 }
 for(let i=0;i<14;i++){
   const x=-779.58+(rand()-.5)*1.144;
   beam(pt(x,-345,.97),pt(x-.281,-343.886,.083),.068,.066,0xb4d0ca,'poolglass');
 }
 // Frame the island and bridge with layered foliage on the far bank.
 // Keep the bank in the garden mesh so the trees also appear in its reflection.
 const lime=[0x8ea847,0x99ac3a,0xc1c765,0x88a032,0xa2b74d];
 maple(-820.8,-296.7,6.5,4.35,lime,1.65);
 maple(-823.8,-293.4,7.1,4.9,moss,1.32);
 maple(-818.4,-301.9,5.3,3.8,amber,1.5);
 maple(-817.4,-308.4,7.6,4.7,lime,1.87);
 maple(-810.5,-279.6,8.4,4.9,lime,.8);
 maple(-805.8,-277.9,6.9,4.5,moss,1.2);
 maple(-802.8,-279.1,6.5,3.9,amber,.98);
 // Far shoreline beyond the 77-plank bridge. Break the gap under the
 // tall conifer crowns with small maples and low evergreen shrubs.
 maple(-834.6,-266.8,6.4,4.6,lime,1.3);
 maple(-827.9,-267.5,6.9,4.2,amber,.9);
 maple(-822.1,-273.8,5.7,3.4,lime,.3);
 maple(-815.6,-282.4,4.2,3.3,amber,-1.2);
 for(let i=0;i<12;i++){
   const x=-837+i*1.77,z=-264.2-Math.max(0,i-6)*1.36;
   azalea(x,z,2+rand()*1.27);
 }
 for(const [u,v] of [[-824,-293],[-821,-296],[-819,-298],[-818,-301],[-817,-304],
   [-817,-308],[-816,-312],[-811,-282],[-808,-281],[-805,-280],[-802,-281]]){
   azalea(u,v,1.4+rand()*.55);
   azalea(u+.63,v-.61,.53+rand()*.52,pick(lime));
 }
}

