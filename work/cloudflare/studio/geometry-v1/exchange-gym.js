// War Memorial Gymnasium, survey feature VBL10161. The footprint has a
// 64 m arena and a smaller, recessed Memorial Hall to its west. Elevations
// follow the pane grids and proportions in the UBC heritage study (2016,
// pp. 1–7) and the stairs on the recreation accessibility plan. Heights
// of exposed members and the rooftop plant are estimates in metres.
const yaw=Math.atan2(30.1,56.4), C=Math.cos(yaw), S=Math.sin(yaw);
const toWorld=(u,v)=>[-16.9+C*u+S*v,60.7-S*u+C*v];
const W=63.94,D=55.32;
const steps=[
  // start centre (low end), travel vector, width, steps, lateral rails
  [-5,-1.5,0,10.8,4.80,23,[-2.29,0,2.29]],
  [-18.8,47.9,8.8,0,5.2,24,[-2.47,-.92,.92,2.47]],
  [68.84,14.65,-4.90,0,9.7,17,[-4.73,0,4.73]],
  [68.84,41.50,-4.90,0,11,16,[-5.37,0,5.37]]
];
// The original collision polygon already includes the enclosed halls.
// Add only exterior landings and stairs, not overhead cantilevers.
export function gymObstacles(b){
  const rect=(x,z,X,Z)=>[[x,z],[x,Z],[X,Z],[X,z]].map(([u,v])=>toWorld(u,v));
  return [
    rect(-10,9.3,0,12.22),rect(-10,43.04,0,50.5),
    ...steps.map(([u,v,x,z,w])=>x?rect(Math.min(u,u+x),v-w/2,Math.max(u,u+x),v+w/2):
      rect(u-w/2,v,u+w/2,v+z))
  ];
}

export function gym(g,b){
  const grade=(u,v)=>g.ground(...toWorld(u,v));
  const datum=grade(0,D);
  const xyz=(u,y,v)=>[C*u+S*v-16.9,datum+y,60.7-S*u+C*v];
  const box=(u,y,v,du,h,dv,color,finish='concrete')=>g.box(xyz(u,y,v),[du,h,dv],color,finish,yaw);
  const beam=(a,d,w,h,color,finish='steel')=>g.beam(xyz(...a),xyz(...d),w,h,color,finish);
  const slab=(u,v,X,V,low,high,color,finish='concrete')=>box((u+X)/2,(low+high)/2,(v+V)/2,X-u,high-low,V-v,color,finish);
  const white=0xe6e6de, ivory=0xd9dcd7, charcoal=0x454e52, alum=0x97a5a8,
        wet=0x677570, navy=0x234475, blue=0x166895, zinc=0x737f82;
  const podium=3.63, belt=8.92, eaves=16.83, roof=eaves+.48;
  const glass=(col)=>col%5===2?'warmglass':'glass';
  // Keep the head of each opening level. Fit the entire sill to the high
  // side of its apron, allowing for up to 16 cm of finish above the DEM.
  function sill(u,v,U,V){
    const m=Math.max(1,Math.ceil(Math.abs(U-u)*3)),n=Math.max(1,Math.ceil(Math.abs(V-v)*3));
    let top=-Infinity;
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++)
      top=Math.max(top,grade(u+(U-u)*i/m,v+(V-v)*j/n));
    return top-datum+.32;
  }
  // Ground recedes beneath the projecting change rooms. The plinth runs
  // below the lowest ground sample. Windows follow a single storey datum.
  slab(.16,.48,W-.13,D-.48,-1.8,podium-.02,wet);
  slab(.14,.12,W-.16,D-.12,podium-.07,belt,white);
  slab(.21,.30,W-.2,D-.30,belt-.02,eaves+.04,0x334857,'matte');

  // Continuous underside of the overhanging slab, with a narrow rim above
  // the zinc drip edge. The visible roof is well below the survey maximum.
  slab(-3.86,-3.94,W+3.8,D+3.91,eaves,eaves+.31,ivory);
  slab(-3.91,-3.99,W+3.85,D+3.96,eaves+.31,roof,0x929a98,'metal');
  slab(-3.66,-3.74,W+3.6,D+3.71,roof,roof+.025,0x626969,'matte');
  for(let i=0;i<=25;i++){
    const u=-3.44+i*2.826;
    for(const v of [-2.1,D+2.08]){
      box(u,eaves-.014,v,.024,.022,3.61,alum,'metal');
      if(i%2===1)box(u,eaves-.03,v,.16,.04,.16,0xf6dcaa,'light');
    }
  }
  for(let i=0;i<21;i++)for(const u of [-2,W+2])box(u,eaves-.012,-.85+i*2.85,3.48,.02,.027,alum,'metal');
  const highestPlant=b[1]-roof-.06;
  for(const [u,v,w,d,h] of [[12,19,5,4,1.4],[43.5,27,7,5,highestPlant],[27,20,4.7,4.7,1.65],[40,35,5.5,4,2.5]]){
    box(u,roof+h/2,v,w,h,d,zinc,'metal');
    box(u,roof+h,v,w+.24,.12,d+.18,0x9baba8,'metal');
    for(const side of [-1,1]){
      box(u,roof+h*.56,v+side*(d/2+.015),w*.85,h*.56,.028,charcoal,'metal');
      for(let i=0;i<6;i++)box(u,roof+h*(.30+.092*i),v+side*(d/2+.067),w*.85,.054,.12,alum,'steel');
    }
  }
  // Window-to-wall ratio differs on each tier. Both long elevations have
  // six deep structural bays, with blue upper glass and lighter vision panes.
  const bay=(W-.72)/6;
  for(const side of [-1,1]){
    const face=side<0?0:D;
    const edge=(u,y,dist,w,h,d,color,mat)=>box(u,y,face+dist*side,w,h,d,color,mat);
    for(let j=0;j<=6;j++){
      const u=.36+j*bay;
      edge(u,(eaves-1.35)/2,.06,.56,eaves+1.35,.50,white);
      edge(u,3.27,.335,.54,.073,.07,alum,'steel');
      edge(u,12.9,.336,.48,.036,.065,alum,'steel');
    }
    for(let j=0;j<6;j++){
      const u0=.36+j*bay, centre=u0+bay/2;
      edge(centre,podium-.06,-.1,bay-.44,.18,.44,ivory);
      edge(centre,podium-.27,-.405,bay-.48,.19,.11,0x303739,'metal');
      edge(centre,belt,-.01,bay-.49,.16,.31,0x9fa6a6,'metal');
      const divider=belt+(eaves-belt)*.42;
      edge(centre,(belt+divider)/2,-.108,bay-.5,divider-belt,.14,0x7093a4,glass(j));
      edge(centre,(divider+eaves)/2,-.108,bay-.5,eaves-divider,.14,0x405881,'darkglass');
      // Slim blue steel diagonals behind the glazing bars.
      if(j===1||j===4)for(const dir of [-1,1]){
        const u=centre+dir*(bay/2-.34),x=centre-dir*(bay/2-.34),z=face+side*.018;
        beam([u,belt+.12,z],[x,eaves-.09,z],.097,.07,0x395e7c);
      }
      for(let k=0;k<=10;k++){
        const width=k%5===0?.083:.032;
        edge(u0+.31+k*(bay-.62)/10,(belt+eaves)/2,.078,width,eaves-belt,.104,alum,'steel');
      }
      for(let k=1;k<=7;k++){
        const y=belt+(eaves-belt)*k/8;
        edge(centre,y,.129,bay-.54,k===3?.119:.043,.044,alum,'steel');
      }
      // Ventilation panels and their open horizontal blades.
      if(j===1||j===2||j===4){
        edge(centre,belt+1.57,.142,1.88,.94,.053,charcoal,'matte');
        for(let n=0;n<5;n++)edge(centre,belt+1.21+n*.177,.202,1.91,.057,.14,alum,'metal');
      }
      for(let k=0;k<3;k++){
        if((j===0&&k===0)||(j===5&&k===2))continue;
        const u=u0+(k+.5)*bay/3;
        edge(u,5.88,-.087,1.82,1.91,.142,0x7b8686);
        edge(u,5.89,.006,1.64,1.77,.079,0x293b48,(k+j)%3?'darkglass':'warmglass');
        for(const pos of [-.85,0,.85])edge(u+pos,5.88,.076,.078,1.82,.119,charcoal,'steel');
        for(const pos of [5.04,5.88,6.76])edge(u,pos,.08,1.75,.065,.126,charcoal,'steel');
        edge(u,4.94,.012,1.99,.10,.52,ivory);
        edge(u,4.85,-.056,1.95,.087,.171,0x7f898a);
        if((j+k)%3===1){
          // Top-hinged, partially opened lower sash.
          const v=face+side*.16,x=u-.42;
          g.quad([[x-.375,5.88,v],[x+.375,5.88,v],[x+.375,5.36,v+side*.21],[x-.375,5.36,v+side*.21]].map(q=>xyz(...q)),0x617e88,'glass');
          edge(x,5.36,.38,.8,.044,.07,alum,'steel');
        }
      }
      for(let k=0;k<3;k++){
        const u=u0+1.92+k*3.34;
        if(j===2&&k===0&&side===1){
          const foot=sill(u-1.22,face-.5,u+1.22,face+.16),high=3.29;
          edge(u,(foot-1)/2,-.29,2.44,foot+1,.48,wet);
          edge(u,(high+foot)/2,-.385,2.35,high-foot,.21,navy,'metal');
          for(const dx of [-.55,.55]){
            const bottom=foot+.345,top=high-.09;
            edge(u+dx,(top+bottom)/2,-.255,.97,top-bottom,.065,0x445360,'warmglass');
            edge(u+dx,foot+.18,-.20,1.01,.33,.07,alum,'steel');
            edge(u+dx*.33,foot+1.02,-.152,.074,.57,.088,alum,'metal');
          }
          edge(u,3.37,-.06,2.88,.13,.98,charcoal,'steel');
          g.sign('UBC   6081',xyz(u,3.94,face+.04),2.29,.44,yaw,'#ffffff','#133360');
        }else{
          const lift=Math.max(0,sill(u-1.46,face-.5*side,u+1.46,face)-1.89),mid=2.52+lift/2;
          edge(u,mid,-.375,2.87,1.19-lift,.22,0x3a494b,'matte');
          edge(u,mid,-.243,2.74,1.04-lift,.102,0x658681,'glass');
          for(let t=-2;t<=2;t++)edge(u+.46*t,mid,-.167,.029,1.05-lift,.07,alum,'steel');
          edge(u,mid,-.155,2.78,.032,.09,alum,'steel');
          edge(u,1.94+lift,-.214,2.9,.097,.33,ivory);
        }
      }
    }
    // Ribbed glass stair enclosures project beyond the change rooms.
    for(const u of [2.12,W-2.12]){
      edge(u,8.63,.32,3.94,9.7,1.2,white);
      edge(u,8.63,.927,3.66,9.48,.11,0x90a9a6,'glass');
      for(let j=1;j<36;j++)edge(u-1.82+j*.101,8.63,.999,.023,9.46,.027,0x93a8aa,'metal');
      for(const y of [3.83,7.11,10.29,13.36])edge(u,y,1.03,3.83,.117,.185,ivory,'metal');
      edge(u,3.75,.46,4.17,.22,1.33,ivory);
    }
  }

  // Recessed, narrow clerestory on the two short ends.
  for(const dir of [-1,1]){
    const x=dir<0?0:W;
    const end=(v,y,dist,w,h,d,color,mat)=>box(x+dir*dist,y,v,d,h,w,color,mat);
    end(D/2,11.3,-.21,D-.51,5.21,.27,white);
    for(let j=0;j<5;j++){
      const v=(j+.5)*D/5;
      end(v,15.3,-.088,D/5-.23,2.96,.14,0x425e7b,j===2?'warmglass':'darkglass');
      for(let k=-4;k<5;k++)end(v+k*1.203,15.32,.004,.055,3.01,.074,alum,'metal');
      for(const y of [13.84,14.78,15.78])end(v,y,.047,D/5-.08,.073,.089,alum,'metal');
      if(dir>0){
        // Place the lower ribbon in front of the plinth and break it at
        // both exit stairs and the two glazed corner returns.
        const [a,b]=[[5.91,9.46],[19.88,21.24],[23.32,32],[34.17,35.57],[47.34,49.40]][j];
        const middle=(a+b)/2,width=b-a,panels=Math.ceil(width/1.05);
        end(middle,2.82,-.04,width,.78,.12,0x56717a,'glass');
        for(let k=0;k<=panels;k++)end(a+k*width/panels,2.82,.052,.057,.81,.086,alum,'steel');
        for(const y of [2.43,3.21])end(middle,y,.027,width+.07,.069,.17,alum,'steel');
        for(let k=-1;k<=1;k++){
          const t=v+k*3.03;
          end(t,6.87,-.02,1.89,1.21,.3,0x668187,'darkglass');
          end(t,6.87,.145,.065,1.24,.11,alum,'metal');
          end(t,6.18,.075,2.04,.11,.49,white);
        }
      }
    }
    for(let k=0;k<=5;k++)end(.29+(D-.58)*k/5,(eaves+1)/2,-.085,.31,eaves-1,.31,white);
    for(let j=1;j<=7;j++)end(D/2,3.76+1.28*j,-.07,D-.68,.023,.076,0x919893,'metal');
  }
  // Projecting memorial hall. The upper stone box is suspended over the
  // lower lobby. Doors along its two flanks meet the stair landings.
  slab(-9.95,12.25,.18,43.02,-1.48,3.62,0x59696d);
  slab(-11.64,12.25,.33,43.02,3.6,12.87,0x36454b,'matte');
  slab(-12.86,12.16,-11.53,43.09,3.28,12.94,white);
  slab(-13.35,10.26,.48,44.78,12.85,13.17,ivory);
  slab(-13.41,10.22,.51,44.81,13.17,13.31,alum,'metal');
  for(let v=13.8;v<43;v+=2.4)box(-12.869,8.3,v,.024,9.1,.026,0xb9b9b3,'metal');
  for(let y=4.78;y<12.75;y+=1.32)box(-12.877,y,27.63,.025,.026,30.83,0xb9b9b3,'metal');
  box(-12.95,7.43,27.63,.21,3.1,11.82,0x344e62,'darkglass');
  for(let j=-6;j<=6;j++)box(-13.09,7.43,27.63+j*.978,.094,3.17,.089,alum,'metal');
  box(-13.28,5.78,27.63,1.03,.21,12.42,ivory);
  box(-12.78,2.99,27.63,2.02,.44,11.94,ivory);
  const west=sill(-10.55,16.62,-9.93,38.64);
  slab(-10.37,16.62,-9.92,38.64,-1.48,west,wet);
  slab(-10.49,16.62,-9.93,38.64,west,west+.09,zinc,'metal');
  slab(-10.31,16.685,-9.93,38.575,west+.09,2.705,0x5a7887,'warmglass');
  for(let k=-9;k<=9;k++)box(-10.37,(west+2.825)/2,27.63+k*1.18,.21,2.645-west,.082,zinc,'metal');
  for(const v of [17.64,21.68,33.58,37.6])box(-11.31,1.05,v,.41,4.50,.42,ivory);
  const entry=(x,v,dir,n,pitch)=>{
    const door=(u,y,dist,w,h,d,color,finish)=>box(u,y,v+dir*dist,w,h,d,color,finish);
    door(x,7.89,.037,n*pitch,8.6,.144,0x6c8b99,'warmglass');
    for(let j=0;j<=n;j++){
      const u=x+(j-n/2)*pitch;
      door(u,7.98,.16,.091,8.8,.15,alum,'steel');
      if(j>0){
        door(u-pitch/2,3.95,.165,pitch-.072,.34,.094,charcoal,'steel');
        door(u-.21,4.82,.32,.053,.67,.08,alum,'steel');
        door(u-.21,4.51,.255,.05,.046,.15,alum,'steel');
        door(u-.21,5.13,.255,.05,.046,.15,alum,'steel');
      }
    }
    for(const y of [3.74,6.08,8.61,10.36,12.47])door(x,y,.226,n*pitch+.08,.112,.12,alum,'metal');
    for(const u of [x-4.14,x-1.42,x+1.42,x+4.14])door(u,12.817,.87,.2,.065,.2,0xffde99,'light');
  };
  entry(-6.19,12.24,-1,9,1.16);
  entry(-6.19,43.02,1,9,1.16);
  slab(-10,9.30,.27,12.48,3.22,3.64,white);
  slab(-10,42.91,.28,50.50,3.22,3.64,white);
  for(const v of [9.52,50.27])for(const u of [-9.65,-.51])box(u,1.26,v,.35,4.5,.35,white);
  // Wall directory and handrails on the entrance side.
  box(-10.145,3.78,44.04,.09,1.67,2.34,0x162d54,'metal');
  for(const [word,y,h] of [['War Memorial',4.24,.328],['Gymnasium',3.91,.33],['6081 University Boulevard',3.32,.164]])
    g.sign(word,xyz(-10.21,y,44.04),2.14,h,yaw-Math.PI/2,'#f7f9f7','#162d54');
  // From bay 7 the stepped end of the gym is visible through the first
  // shelter. Its tiled screen slopes upward towards the outer corner,
  // with a grille and blue glazing bars beneath the cantilever.
  for(const dir of [1,-1]){
    const d=t=>dir===1?t:D-t;
    const panel=(v,y,x,w,h,depth,col,finish='concrete')=>box(W+x,y,d(v),depth,h,w,col,finish);
    const corner=(x,y,v)=>xyz(W+x,y,d(v));
    const high=v=>11.42+Math.max(0,6.2-v)*.61;
    panel(4.94,7.50,.22,9.6,7.84,.72,white);
    for(const x of [-.128,.58])
      g.tri([corner(x,11.42,.14),corner(x,high(.14),.14),corner(x,11.42,6.2)],white,'concrete');
    g.quad([corner(-.14,high(.14),.14),corner(.58,high(.14),.14),corner(.58,11.42,6.2),corner(-.14,11.42,6.2)],ivory,'metal');
    panel(.15,(11.42+high(.14))/2,.22,.03,high(.14)-11.42,.72,ivory);
    const joint=0xb8bcb7;
    for(let i=1;i<=5;i++){
      const v=.14+1.60*i;
      panel(v,(3.64+high(v))/2,.588,.021,high(v)-3.64,.017,joint,'metal');
    }
    for(let i=1;i<=7;i++){
      const h=3.62+1.44*i,end=h>11.42?6.2-(h-11.42)/.61:9.74;
      panel((.14+end)/2,h,.59,end-.14,.023,.018,joint,'metal');
    }
    panel(9.03,10.69,.64,.89,.63,.11,ivory,'steel');
    for(let i=0;i<3;i++)panel(9.03,10.52+i*.156,.715,.72,.059,.064,zinc,'metal');
    const toe=sill(W-.18,d(.07),W+.25,d(5.41)),head=3.58;
    panel(2.74,(toe-1)/2,-.061,5.34,toe+1,.28,wet);
    panel(2.74,(head+toe)/2,.025,5.21,head-toe,.17,0x3d5461,'darkglass');
    for(let i=0;i<=5;i++)panel(.14+i*1.04,(head+toe)/2,.162,.098,head-toe,.127,blue,'metal');
    for(const h of [toe+.057,(head+toe)/2,head-.057])panel(2.74,h,.18,5.31,.114,.096,blue,'metal');
    g.tri([corner(.36,3.59,5.41),corner(.36,3.59,5.87),corner(.36,2.24,5.87)],white,'concrete');
  }
  // Exit doors at the two rear stairs on the east side.
  for(const v of [14.65,41.5]){
    box(W+.061,4.89,v,.19,2.48,6.24,0x355366,'glass');
    for(let j=-3;j<=3;j++)box(W+.18,4.9,v+j*1.01,.091,2.53,.069,alum,'metal');
    box(W+.56,6.2,v,1.56,.21,6.89,white);
  }
  // Steps start at the terrain under each landing. Treads, risers, edge
  // stringers and handrails have separate profiles and colours.
  for(const [u,v,x,z,w,count,rails] of steps){
    const run=Math.hypot(x,z),dx=x/run,dz=z/run, tread=run/count;
    const base=grade(u,v)-datum-.021;
    const rise=(podium-base)/count;
    const row=(n,off,h)=>[u+dx*tread*n-dz*off,base+rise*n+h,v+dz*tread*n+dx*off];
    const piece=(n,h,hh,wide,deep,color)=>{
      const [x,y,z]=row(n,0,h);
      box(x,y,z,dx?deep:wide,hh,dx?wide:deep,color);
    };
    for(let i=0;i<count;i++){
      piece(i+.5,-.013,rise+.044,w,tread+.012,0x935f50);
      piece(i+.5,rise*.5-.025,.058,w+.025,tread+.061,0xc7c2b3);
    }
    for(const off of rails){
      if(Math.abs(off)>.4*w)beam(row(0,off,-.087),row(count,off,-.087),.18,.49,white,'concrete');
      for(const h of [.53,.99])beam(row(.14,off,h),row(count,off,h),.066,.064,blue,'metal');
      for(let i=.5;i<count;i+=4)beam(row(i,off,.01),row(i,off,1.01),.054,.062,blue,'steel');
    }
  }
  for(const [u,x,v] of [[-10,-7.4,9.32],[-2.6,-.3,9.32],[-10,-.31,50.38]]){
    const w=x-u;
    box((x+u)/2,4.63,v,w,.076,.079,blue,'metal');
    box((x+u)/2,4.1,v,w,.63,.082,0xc5cfcf,'metal');
    for(let i=0;i<=Math.ceil(w/1.4);i++)box(u+i*w/Math.ceil(w/1.4),4.14,v,.061,1.02,.1,blue,'metal');
  }

  // Individually mounted blue letters stand clear of the white fascia.
  // Section offsets follow the three separate inter-column runs.
  const paths={
    W:[[0,1,.16,0,.49,.74,.79,0,1,1]], A:[[0,0,.49,1,1,0],[.20,.37,.80,.37]],
    R:[[0,0,0,1,.65,1,.93,.83,.93,.66,.68,.5,0,.5],[.48,.5,1,0]],
    M:[[0,0,0,1,.5,.36,1,1,1,0]],E:[[1,0,0,0,0,1,1,1],[0,.52,.84,.52]],
    O:[[.23,0,0,.19,0,.81,.23,1,.78,1,1,.81,1,.19,.78,0,.23,0]],
    I:[[.5,0,.5,1]], L:[[0,1,0,0,1,0]],
    G:[[1,.78,.79,1,.23,1,0,.79,0,.22,.24,0,.76,0,1,.18,1,.47,.55,.47]],
    Y:[[0,1,.5,.54,1,1],[.5,0,.5,.54]]
  };
  const lettering=(word,center,width)=>{
    const step=width/word.length;
    for(const [i,char] of [...word].entries()){
      const point=(x,y)=>[center+step*(i-(word.length-1)/2)+(x-.5)*Math.min(.85,step*.79),7.48+y*1.03,D+.055];
      for(const path of paths[char])for(let j=2;j<path.length;j+=2)
        beam(point(path[j-2],path[j-1]),point(path[j],path[j+1]),.127,.11,navy,'metal');
    }
  };
  lettering('WAR',18.44,4.48);lettering('MEMORIAL',26.79,8.92);lettering('GYM',34.92,4.30);
}
