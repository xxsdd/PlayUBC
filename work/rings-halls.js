// East Mall and Memorial Road. All dimensions in the rotated UBC survey frame.
// VBL10331, VBL10101, VBL10042. References and camera estimates in rings-study.
// Ground-floor pieces are independent of projecting upper storeys and links.
const yaw=28*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
const xy=(x,z)=>[c*x+s*z,-s*x+c*z];
const rect=(x,X,z,Z)=>[[x,z],[X,z],[X,Z],[x,Z]].map(p=>xy(...p));
const post=([x,z,w,d=w])=>rect(x-w/2,x+w/2,z-d/2,z+d/2);
const alu='#bfc8c8',chalk='#eeeae2',silver='#838786',dark='#293138',warm='#ffe8b3';
const bone='#d3c9b8',bronze='#503f39',umber='#74645a',navy='#123663';
const wingArc=[[-170.47,-249.43],[-167.73,-249.44],[-166.40,-252.36],[-164.86,-258.67],[-164.56,-266.90],[-165.39,-273],[-167.74,-279.46],[-170.47,-279.44]];
const rotunda=Array.from({length:15},(_,i)=>[-179.43+7.18*Math.cos(Math.PI*i/14),-225.18+6.72*Math.sin(Math.PI*i/14)]);
const linkSupports=[-547.95,-544.82,-540.24,-536.19,-532.22].flatMap(x=>[-287.96,-284.62].map(z=>[x,z,.21]));
const artPosts=Array.from({length:9},(_,i)=>-528.88+5.8*i).flatMap(x=>[-283.06,-303.04].map(z=>[x,z,.38,.59]));
const courtyardSeats=[[-549.17,-276.66,2.42,.57],[-546.05,-276.66,2.42,.57]];
const seats=[[-552.3,-283.08,2.26,.56],[-562,-282.23,1.26,1.26],[-560.6,-282.5,.92,.92]];
const eastEntry=[[-187.8,-211.48,.13],[-184.89,-211.48,.13]];
const bodies={
  VBL10331:[
    rect(-230.45,-207.33,-293.47,-235.47),
    rect(-234.78,-230.4,-291.25,-280.9),rect(-234.44,-230.4,-248.96,-237.37),
    rect(-207.36,-188.42,-287.12,-241.3),rect(-188.52,-170.47,-286.14,-225.17),
    wingArc.map(t=>xy(...t)),rotunda.map(t=>xy(...t)),...eastEntry.map(post)],
  VBL10101:[rect(-579.3,-549.68,-329.26,-284.3),rect(-579.3,-566,-284.3,-282.18),
    rect(-566,-562.84,-284.3,-281.86),rect(-550.49,-549.68,-284.3,-282.15),
    ...seats.map(post),...courtyardSeats.map(post),...linkSupports.map(post)],
  VBL10042:[rect(-527.2,-483,-300.6,-285.48),rect(-501,-484,-285.5,-282.3),...artPosts.map(post)]
};
export const hallsObstacles=b=>bodies[b[6]];
export function halls(g,b){
  const id=b[6],datum=id==='VBL10331'?86.29:id==='VBL10101'?85.77:87.42;
  const world=([u,y,v])=>[c*u+s*v,datum+y,-s*u+c*v];
  const level=(x,z)=>g.ground(...xy(x,z))-datum;
  const box=(x,h,z,w,H,d,col,m='concrete')=>g.box(world([x,h,z]),[w,H,d],col,m,yaw);
  const core=(x,X,z,Z,bot,top,col,m)=>box((x+X)/2,(bot+top)/2,(z+Z)/2,X-x,top-bot,Z-z,col,m);
  const beam=(a,b,w,d,col,m='metal')=>g.beam(world(a),world(b),w,d,col,m);
  const tri=(a,b,c,col,m)=>g.tri([a,b,c].map(world),col,m);
  function wall(x,z,angle=0){
    const a=yaw-angle,dx=Math.cos(angle),dz=Math.sin(angle);
    const p=(i,h,k)=>[x+i*dx-k*dz,h,z+i*dz+k*dx];
    const H=(u,k=0)=>level(x+u*dx-k*dz,z+u*dz+k*dx);
    const F=(u,h,k,w,l,d,col,m='metal')=>g.box(world(p(u,h,k)),[w,l,d],col,m,a);
    const S=(u,h,k,w,l,txt,fg=chalk,bg=navy)=>g.sign(txt,world(p(u,h,k)),w,l,a,fg,bg);
    const Q=(l,r,y,t,k,col,m)=>g.quad([p(l,y,k),p(r,y,k),p(r,t,k),p(l,t,k)].map(world),col,m);
    function pane(l,r,y,t,k,kind='glass',tint='#809ca6'){
      const lo=Math.max(y,H(l,k)+.165,H(r,k)+.165,H((l+r)/2,k)+.165);
      if(lo<t)Q(l,r,lo,t,k,tint,kind);
    }
    function doors(u,w,k=0,frame=alu){
      const low=Math.max(H(u-w/2),H(u),H(u+w/2))+.19;
      F(u,low-.18,k,w+.21,.36,.43,silver,'stone');
      for(const i of [-.5,0,.5])F(u+w*i,low+1.13,k+.066,.076,2.29,.144,frame);
      for(const i of [-1,1]){
        const a=u+i*w*.25;
        pane(a-w/4,a+w/4,low,low+2.245,k+.032,'warmglass');
        F(a,low+.108,k+.055,w/2,.215,.076,frame);
        F(a,low+.992,k+.125,w/2,.055,.067,frame);
        F(u+i*.129,low+1.06,k+.18,.028,.57,.034,frame);
      }
      F(u,low+2.27,k+.077,w+.14,.108,.15,frame);
    }
    return {p,H,F,S,Q,pane,doors};
  }
  // Fine dark aggregate seams in the forecourt follow the triangulated DEM.
  function apron(x,X,z,Z,tile=3.4,w=.117,col='#c6bbaa'){
    const seg=(a,A)=>{
      const n=Math.ceil((A-a)/tile),step=(A-a)/n;
      return Array.from({length:n},(_,i)=>[a+step*i,a+step*i+w,a+step*(i+1)]);
    };
    for(const [a,d,e] of seg(x,X))for(const [b,f,h] of seg(z,Z)){
      for(const [l,r,t,u,color] of [[a,d,b,h,'#968574'],[d,e,b,f,'#968574'],[d,e,f,h,col]]){
        g.quad([[l,t],[l,u],[r,u],[r,t]].map(([x,z])=>world([x,level(x,z)+.066,z])),color,'stone');
      }
    }
  }
  function band(f,width,y,h,count,mat=bronze,kind='glass'){
    const w=width/count;
    for(let i=0;i<count;i++){
      f.pane(w*i,w*(i+1),y,y+h,.04,(i*13+Math.floor(y*7))%13<3?'warmglass':kind,'#647a85');
      f.F(w*i,y+h*.5,.07,.061,h,.11,mat);
    }
    for(const t of [y,y+h])f.F(width/2,t,.076,width,.095,.165,mat);
  }
  function barrel(outline,centre,top,count){
    for(let i=1;i<outline.length;i++){
      const [x,z]=outline[i-1],[u,v]=outline[i],d=Math.hypot(u-x,v-z);
      const f=wall(x,z,Math.atan2(v-z,u-x));
      f.Q(0,d,-1.54,top,0,'#ded4ca','stone');
      tri([x,top,z],[u,top,v],[centre[0],top,centre[1]],silver,'concrete');
      for(let j=0;j<count;j++){
        const h=1+j*4.12;
        band(f,d,h,2.43,Math.max(1,Math.round(d/1.65)),bronze,'darkglass');
        f.F(d*.5,h-.113,.044,d+.071,.145,.165,'#ae9c93');
      }
      f.F(d/2,top,.01,d+.035,.116,.22,bronze);
    }
  }
  if(id==='VBL10331'){
    // The 1940 hall faces East Mall. No demolished 1950s north annex.
    const buff='#bfa68c',masonry='#ab7862';
    core(-230.45,-207.33,-293.47,-235.47,-2,11.42,masonry,'brick');
    const west=wall(-230.45,-280.88,Math.PI/2);
    for(let i=0;i<7;i++){
      const x=2.29+i*4.54;
      west.F(x,5.76,.09,3.2,8.24,.18,buff,'stone');
      west.pane(x-1.35,x+1.35,1.99,9.57,.21,i%3?'glass':'warmglass');
      for(let j=-2;j<3;j++)west.F(x+j*.59,5.79,.267,.072,7.6,.127,bronze);
      for(let j=0;j<7;j++)west.F(x,2.08+j*1.22,.263,2.69,.068,.126,bronze);
      west.F(x,1.84,.235,3.29,.25,.49,bone,'stone');
    }
    for(const sign of [-1,1]){
      const z=sign<0?-286.07:-243.15;
      core(-234.55,-226.92,z-5.67,z+5.67,-1.9,12.43,masonry,'brick');
      core(-234.79,-226.74,z-5.87,z+5.87,12.34,12.68,buff,'stone');
      const f=wall(-234.55,z,Math.PI/2);
      f.F(0,1.925,.09,4.37,4.44,.26,buff,'stone');
      f.doors(0,2.46,.237,bronze);
      f.F(0,3.23,.898,5.14,.25,1.89,bronze);
      f.F(0,3.099,.91,2.3,.043,.106,warm,'light');
      f.S(0,3.82,.246,3.35,.489,'Brock Hall');
      for(const i of [-1,0,1]){
        f.pane(i*2.23-.75,i*2.23+.75,5.22,9.14,.047,'glass');
        f.F(i*2.23,7.2,.13,1.55,.091,.113,buff);
        f.F(i*2.23,5.18,.132,1.8,.208,.267,bone,'stone');
      }
      const end=wall(-218.89,sign<0?-293.47:-235.47,sign<0?Math.PI:0);
      for(let i=-2;i<=2;i++)end.pane(3.3*i-.88,3.3*i+.88,4.93,8.75,.05,i%2?'glass':'warmglass');
    }
    core(-230.85,-207.2,-293.68,-235.13,10.95,11.56,bone,'stone');
    core(-230.28,-207.34,-292.84,-235.93,11.56,11.96,umber,'metal');
    core(-224,-213.75,-283,-248,11.96,13.66,silver,'metal');
    // Student Services east wing with a tapered drum and a rounded prow.
    core(-207.33,-188.42,-287.09,-241.3,-2,10.72,'#dcd3c9','stone');
    core(-188.52,-170.47,-286.14,-225.17,-2,9.29,'#d9cfc4','stone');
    barrel([...rotunda].reverse(),[-179.43,-225.18],9.295,2);
    barrel(wingArc,[-170.47,-264.46],13.63,3);
    core(-190,-169.98,-286,-247.4,9.29,13.61,bone,'stone');
    band(wall(-190,-247.4),20.02,10.08,2.65,13,bronze);
    core(-190.17,-169.95,-286.22,-247.25,13.61,13.91,bronze,'metal');
    core(-186,-173.52,-282,-252,13.61,15.68,silver,'metal');
    for(const [x,z,angle,d,n] of [[-188.52,-241.24,Math.PI/2,16.07,2],[-170.47,-225.17,-Math.PI/2,24.24,2],[-188.52,-286.14,Math.PI,18.81,2],[-170.47,-286.14,Math.PI,18.04,3]]){
      const f=wall(x,z,angle);
      for(let j=0;j<n;j++)band(f,d,1+j*4.12,2.44,Math.round(d/1.7),bronze,'darkglass');
    }
    const a=wall(-192.24,-241.3);
    for(let i=-9;i<=1;i++){
      const x=i*1.6;
      for(let j=0;j<3;j++)a.pane(x-.763,x+.763,.26+3.38*j,3.61+3.38*j,.067,(j===0||i%4===0)?'warmglass':'glass');
      a.F(x-.8,5.26,.11,.077,10.53,.14,bronze);
    }
    for(const y of [3.58,6.98,10.37])a.F(-6.38,y,.129,17.53,.081,.16,bronze);
    for(const x of [-11.14,-3.94,2.61])a.F(x,5.64,.27,.61,11.8,.68,chalk,'stone');
    for(let i=0;i<22;i++){
      const x=-11.1+i*.62;
      beam(a.p(x,9.54+i%2*.64,.65),a.p(x+.62,9.54+(1-i%2)*.64,.65),.104,.118,chalk);
    }
    for(const y of [9.54,10.18])a.F(-4.28,y,.65,13.83,.098,.24,chalk);
    a.F(.11,3.09,.339,6.92,.28,.43,bronze);
    a.doors(-1.285,2.46,.54);a.doors(1.285,2.46,.54);
    a.F(0,3.364,1.451,6.36,.61,2.765,chalk,'stone');
    a.S(0,3.40,2.842,2.51,.358,'WELCOME');
    for(const x of [-2.21,-1.09,.05,1.17,2.3])a.F(x,3.044,1.918,.196,.04,.185,warm,'light');
    apron(-195.64,-188.61,-241.28,-202.35,2.45,.051,'#b2aaa1');
    const h=level(-186.34,-211.48),sign=wall(-186.34,-211.48);
    for(const [x,z] of eastEntry)box(x,h+1.13,z,.134,2.48,.15,alu,'steel');
    sign.F(.03,h+1.47,.018,2.897,1.575,.097,navy);
    sign.S(.105,h+1.99,.078,2.311,.42,'Brock Hall');
    sign.S(.105,h+1.55,.078,2.311,.4,'East Wing');
    sign.S(.118,h+1.13,.078,2.412,.276,'Student Services');
    sign.S(.118,h+.831,.078,2.412,.238,'1874 East Mall');
    for(const y of [.997,1.301])sign.F(.157,h+y,.085,2.638,.018,.03,chalk);
    let seed=9841;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<156;i++){
      const x=-188.4+3.89*random(),z=-212.77+2.67*random(),y=level(x,z),len=.29+random()*.48;
      const hue=['#82724e','#a69863','#93945a','#c7aa75'][i%4];
      for(let j=0;j<7;j++){
        const a=random()*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a),r=random()*.34;
        tri([x+dz*.029,y,z-dx*.029],[x-dz*.029,y,z+dx*.029],[x+dx*r,y+len,z+dz*r],hue,'turf');
      }
    }
    return;
  }
  if(id==='VBL10101'){
    // The cast-in-place stair pier divides the south elevation. Its narrow
    // vertical glazing runs through both floors of exposed aggregate panels.
    const music=wall(-564.47,-282.13),aggregate='#bcafa3',grain='#756e61';
    core(-579.27,-549.65,-329.23,-282.16,5.42,15.82,bone);
    core(-579.37,-549.54,-329.37,-282.03,15.82,16.03,alu,'metal');
    core(-575.22,-561.51,-323.8,-284.5,16.03,19.86,bone);
    core(-575.33,-561.43,-323.89,-284.39,19.86,20.02,alu,'metal');
    core(-575,-562,-319,-309,19.93,21.27,'#aaa99f','metal');
    core(-579.27,-549.68,-329.26,-284.33,-3.5,5.42,grain);
    core(-579.27,-565.88,-284.33,-282.26,-1.05,5.42,dark);
    core(-550.49,-549.68,-284.33,-282.15,-1.02,5.42,bone);
    core(-566.02,-562.91,-284.33,-282,-1,15.83,dark,'metal');
    for(const side of [-1,1]){
      // Board-textured projecting piers continue above the high slit.
      music.F(1.12*side,7.56,.4,.55,16.31,.81,'#716e68','concrete');
      for(let j=-3;j<=3;j++){
        const x=1.12*side+j*.077;
        music.F(x,7.56,.824,.05,16.19,.082,j%2?'#867e73':'#9a9186','stone');
      }
      music.F(1.12*side,15.826,.452,.62,.235,.89,'#c0bcb5','concrete');
      music.F(1.12*side,15.669,.447,.61,.061,.878,'#58504a');
      music.F(1.12*side,.122,.401,.593,.289,.854,'#5f5c56','stone');
      music.F(.81*side,7.74,.309,.065,15.77,.56,bronze);
      music.F(.27*side,7.74,.304,.062,15.77,.35,alu);
    }
    for(let i=0;i<3;i++)music.pane(-.812+.54*i,-.281+.54*i,.12,15.47,.195,'darkglass','#1b252c');
    for(const h of [3.24,5.35,10.59,15.24])music.F(0,h,.236,1.59,.091,.14,alu);
    music.S(0,1.192,.508,1.42,.43,'Music Building');
    function cast(f,a,b,levels=2){
      const cols=Math.max(1,Math.round((b-a)/7.92)),pitch=(b-a)/cols;
      for(let i=0;i<cols;i++){
        const left=a+i*pitch,right=left+pitch;
        for(let j=0;j<levels;j++){
          const lo=6.36+j*4.69;
          const panels=['#bcb0a0','#baab9e','#c2b5a4','#bfb2a2'];
          const mid=(left+right)/2;
          f.F(mid,lo+1.997,.148,pitch-1.298,4.0,.325,panels[(i+(j<<1))%4]||aggregate,'stone');
          f.F(mid,lo-.017,.15,pitch-1.246,.049,.331,'#605d57');
          f.F(mid,lo+4.032,.113,pitch-1.257,.051,.277,'#948b82');
          for(const sign of [-1,1]){
            const pos=mid+sign*(pitch/2-.644);
            f.F(pos,lo+2,.179,.028,3.986,.265,'#84796d','stone');
            f.F(pos+sign*.019,lo+2,.109,.015,3.975,.08,'#322e2e');
          }
          for(let k=1;k<3;k++)f.F(left+.65+k*(pitch-1.3)/3,lo+1.99,.311,.018,3.998,.012,'#817973');
          for(const side of [-1,1]){
            const p=side<0?left+.337:right-.337;
            f.F(p,lo+1.999,.01,.552,4.00,.12,bronze);
            f.pane(p-.237,p+.237,lo+.09,lo+3.9,.085,(i+j+(side>0?1:0))%4?'darkglass':'warmglass','#38525e');
            f.F(p,lo+.75,.107,.493,.05,.102,alu);
            f.F(p,lo+3.18,.107,.493,.04,.09,alu);
          }
        }
      }
    }
    cast(music,-14.57,-1.47);cast(music,1.47,14.57);
    for(const [x,z,a,d] of [[-549.65,-282.16,-Math.PI/2,47.07],[-579.27,-329.23,Math.PI/2,47.07],[-549.65,-329.23,Math.PI,29.62]]){
      const f=wall(x,z,a);cast(f,.17,d-.17);
      for(let j=.87;j<d-.29;j+=1.73){
        f.F(j,1.33,.096,.177,8.16,.19,silver,'stone');
        f.pane(j+.094,Math.min(j+1.54,d),.77,4.22,.056,Math.floor(j)%4?'darkglass':'glass');
      }
    }
    for(const [u,w,k] of [[-14.42,12.77,-.117],[1.56,12.2,-2.152]]){
      for(let j=0;j<26;j++){
        const a=u+j*w/26,b=a+w/26;
        if(u>0&&a>5.58&&a<8.68)continue;
        music.pane(a,b,.2,5.389,k,j%6?'darkglass':'glass',u>0?'#222d34':'#34414a');
        music.F(a,2.477,k+.114,.084,5.882,.225,u>0?'#68645e':'#57534f');
        music.F(a-.033,2.477,k+.238,.028,5.779,.033,'#b3aa98');
        music.F(a+.211,4.995,k+.023,.462,.586,.025,'#313237');
      }
    }
    // Recessed entrance, deep concrete ribs at the soffit and dark lintel.
    music.F(7.688,5.387,-1.114,12.326,.101,2.254,'#645f56','concrete');
    music.F(7.688,5.226,-2.003,12.31,.261,.264,'#50473d','concrete');
    for(let j=0;j<6;j++){
      const z=-.22-j*.315;
      music.F(7.688,5.301,z,12.31,.071,.172,'#797168','concrete');
    }
    music.F(7.03,2.591,-2.091,3.226,5.403,.113,'#23262b','matte');
    for(const d of [-1,1]){
      music.F(7.03+d*1.538,2.513,-1.914,.147,5.324,.377,'#7a756f','metal');
      music.F(7.03+d*1.209,1.157,-2.041,.181,2.346,.17,'#4f4844','metal');
    }
    music.doors(7.03,2.18,-2.008,'#837e77');
    music.F(7.03,3.903,-2.029,3.024,2.244,.098,'#12263c');
    music.S(7.03,4.508,-1.967,2.93,.371,'UBC School of Music');
    music.S(7.03,3.84,-1.967,2.469,.358,'Roy Barnett');
    music.S(7.03,3.435,-1.967,2.452,.349,'Recital Hall');
    music.S(9.13,5.83,.029,1.094,.229,'6361 Memorial',chalk,dark);
    for(let u=1.85;u<14;u+=1.51)music.F(u,5.39,-1.06,.142,.058,.142,warm,'light');
    apron(-577.83,-540.89,-284.11,-264.44,3.54,.17,'#a69e97');
    apron(-540.9,-519.03,-272,-267.67,2.33,.08,'#b6aaa0');
    // Tapered cast planters at the glass stairs.
    for(const [x,z,w] of seats.slice(1)){
      const y=level(x,z)+.058;
      const point=(i,h)=>[x+Math.sin(i*Math.PI/8)*w*(.24+h*.17),y+h*w,z+Math.cos(i*Math.PI/8)*w*(.24+h*.17)];
      for(let i=0;i<16;i++){
        g.quad([point(i,0),point(i+1,0),point(i+1,.65),point(i,.65)].map(world),silver,'stone');
        tri(point(i,.65),point(i+1,.65),[x,y+.82*w,z],'#50683d','turf');
        // Compact clumps of narrow leaves and sparse flower heads.
        const crown=point(i,.731),bud=point(i,.672);
        for(let k=0;k<3;k++){
          const a=i*2.391+k*.73;
          const width=.031*w,dx=Math.cos(a)*width,dz=Math.sin(a)*width;
          const y=crown[1]+w*(.101+.123*(1+Math.sin(i+k*17)));
          const x=bud[0]-.163*w*Math.sin(a*3.63),z=bud[2]+.167*w*Math.cos(a*.741);
          tri([bud[0]-dx,bud[1],bud[2]-dz],[bud[0]+dx,bud[1],bud[2]+dz],[x,y,z],['#597345','#6a8445','#364934'][k],'turf');
          g.cycle?.('pot',world([x,y,z]),Math.sin(i)*5);if((i+k)%6===0)box(x,y,z,.063,.081,.065,i%2?'#c17855':'#d1b994','matte');g.cycle?.();
        }
        const p=point(i,.638);
        tri([x,y+.65*w,z],point(i+1,.61),[p[0],p[1]+(.18+.12*Math.sin(i))*w,p[2]],'#597345','turf');
      }
    }
    const [mx,mz]=seats[0],seatH=level(mx,mz);
    for(const u of [-.9,.9]){
      box(mx+u,seatH+.277,mz,.05,.55,.41,dark,'steel');
      box(mx+u,seatH+.705,mz-.195,.05,.667,.044,dark,'steel');
    }
    for(let i=0;i<4;i++){
      box(mx,seatH+.524,mz-.141+i*.11,2.26,.063,.094,'#925e39','wood');
      box(mx,seatH+.71+i*.09,mz-.178,2.26,.08,.06,'#925e39','wood');
    }
    for(const [x,z] of courtyardSeats){
      const y=level(x,z);
      for(let n=0;n<6;n++){
        box(x,y+.51,z-.211+.083*n,2.42,.048,.071,'#7c674d','wood');
        box(x,y+.675+.072*n,z-.235-.016*n,2.42,.057,.046,'#7c674d','wood');
      }
      for(const u of [-1.063,0,1.063]){
        for(const k of [-.17,.15])box(x+u,y+.243,z+k,.051,.551,.077,dark,'steel');
        beam([x+u,y+.471,z-.17],[x+u,y+1.079,z-.364],.051,.056,dark);
        box(x+u,y+.441,z,.058,.072,.542,dark,'metal');
        box(x+u,y+.695,z-.054,.047,.051,.51,dark,'metal');
        box(x+u,y+.601,z+.192,.043,.221,.049,dark,'metal');
      }
    }
    // Sheltered passage to Frederic Lasserre. No wall across the path.
    const soffit=4.19;
    core(-549.7,-529.72,-288.29,-284.21,soffit,soffit+.23,'#41594e','metal');
    for(const [x,z] of linkSupports){
      const h=level(x,z)-.06;
      box(x,(soffit+h)/2,z,.21,soffit-h,.21,bone);
      box(x,soffit-.12,z,.366,.26,.37,alu);
    }
    for(let x=-549.3;x<-529.9;x+=1.5){
      box(x,soffit-.096,-286.2,.104,.18,4.28,bronze,'wood');
      box(x,soffit-.21,-286.2,.079,.047,1.04,warm,'light');
    }
    for(const z of [-288.26,-284.24])box(-539.66,soffit+.13,z,20.12,.146,.097,'#739380','metal');
    return;
  }
  if(id!=='VBL10042')throw Error('Unknown Memorial Road building');
  // Frederic Lasserre, raised studio floor, screened west light and clerestory.
  const shell='#dedfd8';
  core(-527.2,-483,-300.6,-285.48,-3.6,3.45,umber,'brick');
  core(-501,-484,-285.5,-282.3,-2.5,3.45,umber,'brick');
  core(-530,-480.8,-304.13,-282,3.45,14.09,shell);
  core(-527.96,-482.4,-302.36,-284.12,14.09,16.14,bronze);
  core(-530.89,-479.93,-305.04,-281.09,16.14,16.4,chalk,'metal');
  for(const [x,z] of artPosts)box(x,.724,z,.38,5.45,.59,shell);
  for(const [x,z,angle,d,n] of [[-530,-282,0,49.2,8],[-480.8,-304.13,Math.PI,49.2,8],[-530,-304.13,Math.PI/2,22.13,4],[-480.8,-282,-Math.PI/2,22.13,4]]){
    const w=d/n,f=wall(x,z,angle),t=wall(x+2*Math.cos(angle)-Math.sin(angle)*-2.12,z+2*Math.sin(angle)+Math.cos(angle)*-2.12,angle);
    for(let i=0;i<n;i++){
      const off=i*w+.14;
      f.F(off,8.75,.112,.286,10.53,.28,shell,'concrete');
      for(let j=0;j<4;j++){
        const a=off+.154+j*(w-.286)/4;
        for(let n=0;n<2;n++)f.pane(a,a+(w-.28)/4,4.14+n*4.84,8.8+n*4.84,.079,(i+j+n)%5?'glass':'warmglass');
        f.F(a,8.97,.14,.064,9.79,.124,alu);
      }
      f.F(off+w*.5,8.865,.211,w-.19,.114,.19,alu);
      if(angle===Math.PI/2&&i!==2){
        for(let j=0;j<21;j++)f.F(off+.29+j*(w-.48)/21,8.92,.261,.111,9.54,.203,'#aebcbc');
      }
    }
    band(t,d-4.17,14.1,1.92,Math.round(d/1.46),alu,'glass');
  }
  const door=wall(-522,-285.48);
  for(let j=-2;j<=5;j++)door.pane(j*2.06-.939,j*2.06+.939,.22,3.31,.076,j%3?'darkglass':'warmglass');
  door.doors(0,2.32,.157);door.S(0,2.98,.144,3.818,.392,'Frederic Lasserre Building');
  apron(-529.75,-512.2,-285.28,-281.92,2.34,.054,'#c8baab');
  apron(-523.34,-518.77,-282.26,-271.92,2.54,.047,'#c8baab');
  for(let x=-528.9;x<-482;x+=3.25)box(x,3.422,-283.78,.19,.072,.29,warm,'light');
}

