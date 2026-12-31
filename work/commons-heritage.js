// Three outdoor details along Main Mall and the old library approach.
// Coordinates match the UTM frame used in world.json, positive Z south.
// Related photographs and attribution are in commons-study/heritage.
// All geometry is original. Surface finishes use the station renderer.
const C=.883154565574647,S=.46908209655097327,angle=Math.atan2(S,C);
const cairn=[-409.19825,185.52218]; // OSM 5973753602, verified against the Main Mall site map
const pavilion=[-476.175,-13.675]; // VBL10051, centre of the four roof corners
const west=angle-Math.PI/2;
function xy(origin,yaw,x,z){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  return [origin[0]+x*c+z*s,origin[1]-x*s+z*c];
}
export function heritageObstacles(){
  // The original pavilion and library footprints remain in simulation.
  // The cut-corner paved apron around the cairn stays open to pedestrians.
  const d=1.277;
  return [[[-d,-d],[d,-d],[d,d],[-d,d]].map(q=>xy(cairn,west,...q))];
}
function frame(g,origin,yaw,y0){
  function pt(x,y,z){const [u,v]=xy(origin,yaw,x,z);return [u,y0+y,v];}
  const grade=(x,z)=>g.ground(...xy(origin,yaw,x,z))-y0;
  const box=(x,y,z,w,h,d,col,k='steel',r=0)=>g.box(pt(x,y,z),[w,h,d],col,k,yaw+r);
  const beam=(a,b,w,d,col,k='steel')=>g.beam(pt(...a),pt(...b),w,d,col,k);
  const sign=(label,x,y,z,w,h,fg,bg,r=0)=>g.sign(label,pt(x,y,z),w,h,yaw+r,fg,bg);
  const tri=(a,b,c,col,k='matte')=>g.tri([a,b,c].map(p=>pt(...p)),col,k);
  const quad=(a,b,c,d,col,k='matte')=>g.quad([a,b,c,d].map(p=>pt(...p)),col,k);
  // Elliptical lathe. Ends taper to a vertex, so the poles don't leave
  // overlapping triangles or degenerate normals on the small stone faces.
  function oval(x,y,z,w,h,d,color,finish='matte',n=10,m=6){
    function point(i,j){
      const a=i*Math.PI*2/n,b=(j/m-.5)*Math.PI;
      return [x+w*Math.cos(a)*Math.cos(b),y+h*Math.sin(b),z+d*Math.sin(a)*Math.cos(b)];
    }
    for(let i=0;i<n;i++){
      tri(point(i,0),point(i,1),point(i+1,1),color,finish);
      for(let j=1;j<m-1;j++)quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),color,finish);
      tri(point(i,m-1),point(i,m),point(i+1,m-1),color,finish);
    }
  }
  return {pt,grade,box,beam,sign,tri,quad,oval};
}
function trek(g){
  const base=g.ground(...cairn)+.14;
  const {box,tri,quad,sign,grade}=frame(g,cairn,west,base);
  const edge=[[-1.53,-3],[1.53,-3],[3,-1.53],[3,1.53],[1.53,3],[-1.53,3],[-3,1.53],[-3,-1.53]];
  // Fit the apron to the grade at each edge without flattening the mall.
  const at=([x,z],d=0)=>[x,grade(x,z)+.14+d,z];
  const rim='#aaa391';
  for(let i=0;i<8;i++){
    const a=edge[i],b=edge[(i+1)%8];
    tri([0,0,0],at(a),at(b),'#bcb6a7','concrete');
    quad(at(a),at(b),at(b,-.18),at(a,-.18),rim,'concrete');
  }
  box(0,1.31,0,2.316,2.886,2.316,'#8b8579','stone');
  // Random-bond granite. Adjacent faces share course heights but have
  // different bond lengths. Each exposed stone has a bevel and a crown.
  const palette=['#767a78','#666e72','#938e84','#797976','#9d9386','#a7a298','#736b61','#89908e'];
  let seed=1922;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const levels=[-.125,.275,.677,1.033,1.437,1.775,2.11,2.482,2.789];
  for(let j=0;j<4;j++){
    const side=(x,y,z)=>[[x,y,z],[z,y,-x],[-x,y,-z],[-z,y,x]][j];
    for(let l=0;l<8;l++){
      const n=4+((l+j)%2),low=levels[l],hi=levels[l+1];
      let a=-1.187;
      for(let i=0;i<n;i++){
        const b=i===n-1?1.187:(i+1+rand()*.44-.22)*2.374/n-1.187;
        const m=(a+b)*.5,h=(low+hi)*.5,r=1.196+rand()*.038;
        const ring=[[a+.087,low+.009],[b-.086,low+.012],[b-.011,low+.073],[b-.012,hi-.081],
          [b-.09,hi-.01],[a+.101,hi-.009],[a+.013,hi-.092],[a+.009,low+.075]];
        const inner=ring.map(([x,y])=>side(m+.86*(x-m),h+.88*(y-h),r+.013*rand()));
        const outer=ring.map(([x,y])=>side(x,y,1.14));
        const col=palette[Math.floor(rand()*palette.length)],centre=side(m,h,r+.021);
        for(let k=0;k<8;k++){
          const q=(k+1)%8;
          quad(outer[k],outer[q],inner[q],inner[k],col,'stone');
          tri(inner[k],inner[q],centre,col,'stone');
        }
        a=b;
      }
    }
    for(let i=0;i<6;i++){
      const x=-1.16+i*2.32/6,X=x+2.32/6;
      const a=side(x,2.76,1.16),b=side(X,2.76,1.16),c=side(X*.87,2.897,1.012),d=side(x*.87,2.897,1.012);
      quad(a,b,c,d,palette[(i+j+1)%8],'stone');
      tri(c,d,[0,2.98,0],rim,'concrete');
    }
  }
  // Bronze interpretive plate facing Henry Angus, recessed sides and
  // incised dates. The small relief evokes the original framed building.
  const brass='#ac6b3d',patina='#583f2f',type='#37261d';
  box(0,1.405,1.263,.346,.491,.059,patina);
  box(0,1.405,1.295,.312,.451,.012,brass);
  box(0,1.499,1.304,.271,.148,.006,patina);
  for(let j=0;j<7;j++)box(.041*j-.123,1.491,1.309,.006,.119,.007,brass);
  for(let j=0;j<3;j++)box(0,1.455+.041*j,1.31,.251,.005,.005,brass);
  sign('GREAT TREK MEMORIAL CAIRN',0,1.385,1.307,.285,.026,type,brass);
  sign('28 OCTOBER 1922',0,1.245,1.307,.225,.035,type,brass);
  for(let j=0;j<7;j++)box(0,1.353-.011*j,1.304,.236+.018*Math.sin(j*4),.004,.004,patina);
  box(1.264,1.42,0,.046,.502,.469,patina);
  sign('1922',1.29,1.42,0,.361,.102,'#b99e77',patina,Math.PI/2);
  box(0,1.377,-1.25,.388,.56,.043,'#655846');
  sign('GREAT TREK',0,1.457,-1.276,.326,.051,'#d4c69f','#655846',Math.PI);
  sign('UBC',0,1.296,-1.276,.173,.072,'#d4c69f','#655846',Math.PI);
}

function timeMachine(g){
  // The glazed long wall looks southwest. Positive local X follows the
  // rear lens towards the surveyed giant sequoia southeast of the garden.
  const yaw=-Math.atan2(8.35,8.15),base=Math.max(...[[-469.5,-12.1],[-477.6,-20.4],[-482.9,-15.3],[-474.7,-6.9]].map(p=>g.ground(...p)))+.237;
  const {box,beam,quad,tri,grade,oval}=frame(g,pavilion,yaw,base);
  const white='#e3e1d6',silver='#999e9c',cream='#e4dece',glass='#9abfbc',ink='#20262a',light='#fff8dd';
  const H=3.045;
  box(0,-.092,0,11.295,.184,6.95,white,'stone');
  box(0,-.482,0,10.77,.76,6.365,'#6e716b','concrete');
  box(0,H+.101,0,11.654,.202,7.28,white,'stone');
  box(0,H+.209,0,11.55,.021,7.207,silver,'metal');
  for(const x of [-5.54,5.54])for(const z of [-3.454,3.454]){
    const y=grade(x,z)-.088;
    box(x,(H+y)/2,z,.546,H-y,.361,white,'concrete');
  }
  for(const x of [-5.374,5.374,-1.47])box(x,H-.033,0,.136,.063,6.92,silver,'metal');
  for(const z of [-3.39,3.39])box(0,H-.036,z,10.93,.072,.102,silver,'metal');
  for(let k=0;k<10;k++)box(-4.67+k*1.044,.003,0,.011,.006,6.86,silver,'metal');
  for(let k=0;k<6;k++)box(0,.004,-2.731+1.09*k,11.12,.009,.012,silver,'metal');
  // Continuous laminated glass panels, surface clips, central service
  // spine and the open end. No dense double-sided box around the carriage.
  function panes(x,z,X,Z,n){
    const p=(k,h)=>[x+(X-x)*k/n,h,z+(Z-z)*k/n];
    for(let i=0;i<n;i++){
      quad(p(i,.026),p(i+1,.026),p(i+1,H-.026),p(i,H-.026),glass,'poolglass');
      if(i>0){
        beam(p(i,.01),p(i,H),.013,.012,'#68888a','metal');
        for(const h of [.064,H-.064])box(...p(i,h),.055,.086,.059,silver);
      }
    }
    for(const h of [.019,H-.022])beam(p(0,h),p(n,h),.028,.045,silver);
  }
  for(const z of [-2.459,2.459])panes(-1.55,z,4.454,z,4);
  panes(4.454,2.459,4.454,-2.459,4);
  panes(-1.54,2.459,-1.54,-2.459,4);
  box(-1.733,H/2,0,.512,H,2.44,'#c3c4be','concrete');
  box(-2.018,H/2,.137,.041,2.69,1.25,white);
  box(-2.108,1.25,.62,.12,.035,.211,ink);
  for(let j=0;j<5;j++)for(let k=0;k<4;k++){
    const x=-.893+1.136*j,z=-1.77+k*1.18;
    box(x,H-.027,z,.637,.047,.651,silver);
    box(x,H-.054,z,.546,.027,.565,light,'light');
  }
  // Landau. Axles at different heights carry paired spoked wheels, with
  // curved spring packs underneath the narrow centre of the body.
  const steel='#313132',umber='#302723',paint='#181f22',trim='#7f6540',canvas='#484038';
  for(const [x,r,count] of [[.2,.49,12],[2.85,.625,14]]){
    box(x,r,0,.089,.094,1.673,steel);
    for(const d of [-1,1]){
      const z=d*.795;
      const wheel=(a,R)=>[x+R*Math.cos(a),r+R*Math.sin(a),z];
      for(let i=0;i<36;i++){
        const a=i*Math.PI/18,b=a+Math.PI/18;
        beam(wheel(a,r-.026),wheel(b,r-.026),.059,.052,paint);
        beam(wheel(a,r-.056),wheel(b,r-.056),.067,.014,'#5d5143');
      }
      for(let j=0;j<count;j++)
        beam([x,r,z],wheel(j*2*Math.PI/count,r-.062),.022,.028,steel);
      oval(x,r,z,.094,.094,.121,steel,'steel',10,6);
      oval(x,r,z+d*.108,.045,.045,.031,trim,'metal',8,5);
      for(const sign of [-1,1]){
        const offset=.545*d;
        for(let k=0;k<10;k++){
          const p=j=>[x+(j/10-.5)*.994,r+.152+sign*.131*Math.sin(Math.PI*j/10),offset];
          beam(p(k),p(k+1),.041,.027,steel);
        }
      }
    }
  }
  box(1.543,.577,0,2.692,.138,.96,paint);
  box(1.642,.656,0,.981,.366,1.16,umber);
  for(const d of [-1,1]){
    const z=d*.607;
    const profile=[[.54,1.17],[1.12,1.17],[1.24,.653],[2.023,.653],[2.26,1.12],[3.099,1.12],[2.975,1.372],[.72,1.372]];
    for(let i=1;i<profile.length-1;i++)
      tri([profile[0][0],profile[0][1],z],[profile[i][0],profile[i][1],z],[profile[i+1][0],profile[i+1][1],z],paint);
    box(1.625,.396,z*1.19,.607,.039,.344,steel);
    for(const x of [1.403,1.841])beam([x,.395,z*1.19],[x,.688,z],.025,.029,steel);
    box(1.642,1.012,z*1.027,.752,.63,.023,steel);
    box(1.642,.984,z*1.055,.647,.482,.035,paint);
    box(1.355,1.21,z*1.088,.125,.033,.039,trim);
    beam([.33,.638,d*.491],[-.603,1.02,d*.412],.076,.065,umber);
    beam([-.19,.746,d*.44],[-.65,1.043,d*.41],.043,.041,trim);
    beam([.48,.68,z],[.676,1.23,z],.036,.061,paint);
    box(.473,1.274,z,.114,.149,.112,'#d4bc89','glass');
    for(const y of [1.177,1.361])box(.473,y,z,.163,.047,.161,ink);
    for(let j=0;j<3;j++)
      beam([2.86,.815,z],[3.21+j*.061,1.258,z],.038,.037,steel);
  }
  box(.189,.896,0,.471,.459,.724,paint);
  box(.317,1.109,0,.438,.164,.803,umber);
  box(.567,1.25,0,.098,.327,.816,paint);
  box(1.892,1.253,0,2.293,.265,1.164,paint);
  // Folding leather hoods with brass edging, a framed drop window in
  // each door and the rear camera obscura lens.
  for(const [l,r] of [[.875,1.32],[2.054,2.947]]){
    box((l+r)/2,1.784,0,r-l,.816,1.236,canvas,'matte');
    for(const d of [-1,1]){
      const z=d*.627;
      for(let j=0;j<4;j++)beam([l+(r-l)*j/4,2.158,z],[(l+r)*.5,1.39,z],.022,.015,umber);
      for(const x of [l,r])box(x,1.759,z,.03,.843,.026,trim);
    }
  }
  box(1.901,2.204,0,2.112,.083,1.284,canvas,'matte');
  for(const z of [-.616,.616]){
    box(1.687,1.77,z,.714,.765,.051,'#34505c','darkglass');
    for(const y of [1.387,2.151])box(1.687,y,z,.805,.037,.073,trim);
  }
  function lens(x,r,X,R,col){
    const p=(i,u,h)=>[u,1.78+h*Math.sin(i*Math.PI/9),h*Math.cos(i*Math.PI/9)];
    for(let j=0;j<18;j++){
      quad(p(j,x,r),p(j+1,x,r),p(j+1,X,R),p(j,X,R),col,'metal');
      if(X>3.54)tri(p(j,X,R),p(j+1,X,R),[X,1.78,0],'#364647','darkglass');
    }
  }
  lens(2.92,.228,3.04,.211,trim);lens(3.04,.194,3.487,.149,'#977745');lens(3.487,.182,3.552,.182,ink);
}

export function heritage(g,b){
  trek(g);
  timeMachine(g);
}
