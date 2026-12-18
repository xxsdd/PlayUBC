// UBC Life Building, VBL10248. Survey ring at the roof edge. The long
// direction is U, V increases towards the Nest. Structural spacings from
// the existing SUB grid in DP14023 (the proposed exterior was withdrawn).
// Entrances and window treatments follow photographs, not that proposal.
// The recesses, service doors, west steps and bike loops sit inside the
// existing roof silhouette. No new obstacles on the surrounding plaza.
import {triangulate} from './exchange-field.js';
export function lifeObstacles(b){return [];}

export function life(g,b){
  const [,ne,nw,sw]=b[3][0],yaw=Math.atan2(nw[1]-ne[1],ne[0]-nw[0]);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const W=Math.hypot(nw[0]-ne[0],nw[1]-ne[1]),D=Math.hypot(nw[0]-sw[0],nw[1]-sw[1]);
  const xy=(u,v)=>[nw[0]+c*u+s*v,nw[1]-s*u+c*v];
  // South-facing window wall sets the ground-floor datum. Fit the apron
  // below each remaining bay separately to handle the 2.7 m crossfall.
  const deck=g.ground(...xy(62.8,70.78))+.311;
  const P=(u,y,v)=>[nw[0]+c*u+s*v,deck+y,nw[1]-s*u+c*v];
  const B=(u,y,v,w,h,d,col,finish='metal',r=0)=>g.box(P(u,y,v),[w,h,d],col,finish,yaw+r);
  const S=(a,z,w,d,col,k='steel')=>g.beam(P(...a),P(...z),w,d,col,k);
  const Q=(a,b,c,d,col,k='metal')=>g.quad([a,b,c,d].map(q=>P(...q)),col,k);
  const dark='#22272a',iron='#353834',bronze='#514b43',slate='#59554c',copper='#60584e';
  const wall='#b9b7af',ivory='#ddd9ca',sand='#aea28e',ink='#202a34',rock='#918c82';
  const zinc='#969995',alum='#bbbdb6',lit='#fff0c8',white='#f2efdd',aqua='#397f83';
  const cornice=6.77;
  function side(u,v,a){
    const t=Math.sin(a),r=Math.cos(a);
    const pt=(x,y,z)=>[u+x*r+z*t,y,v-x*t+z*r];
    const floor=(x,z)=>{const [U,,V]=pt(x,0,z);return g.ground(...xy(U,V))-deck;};
    const box=(x,y,z,w,h,d,color,k='metal')=>B(...pt(x,y,z),w,h,d,color,k,a);
    const panel=(x,X,y,Y,z,d,col,k)=>box((x+X)/2,(y+Y)/2,z,X-x,Y-y,d,col,k);
    const beam=(a,b,w,d,col,k)=>S(pt(...a),pt(...b),w,d,col,k);
    const quad=(l,b,r,d,col,k)=>Q(pt(...l),pt(...b),pt(...r),pt(...d),col,k);
    const sign=(text,x,y,z,w,h,fg,bg)=>g.sign(text,P(...pt(x,y,z)),w,h,yaw+a,fg,bg);
    function sill(x,X,z){
      const n=Math.max(1,Math.ceil((X-x)*2));
      let hi=-Infinity;
      for(let j=0;j<=n;j++)for(const dz of [-.19,.24])
        hi=Math.max(hi,floor(x+(X-x)*j/n,z+dz));
      return hi+.307;
    }
    // Recessed seams between pairs of exposed aggregate ribs. The
    // horizontal shadow is the break between the precast panels.
    function ribs(x,X,z,base=-4.15,head=4.98,cut=3.29){
      panel(x,X,base,head,z-.22,.43,rock,'concrete');
      const n=Math.max(1,Math.round((X-x)/.639));
      for(let j=0;j<n;j++){
        const w=(X-x)/n,mid=x+w*(j+.5),f=.079+.019*(j%2===1);
        const color=['#bebeb6','#b6b8af','#c3c1b7','#bab9b1','#c0c1bc'][j%5];
        const block=(lo,hi)=>box(mid,(lo+hi)/2,z+.045,w-.094,hi-lo,f+.032,color,'concrete');
        if(base<cut&&head>cut){block(base,cut-.041);block(cut+.041,head);}
        else block(base,head);
      }
      panel(x,X,head,head+.056,z-.028,.35,slate);
    }
    function upper(x,X,z,panels,base=4.86){
      const pitch=(X-x)/panels,top=cornice-.04;
      for(let j=0;j<panels;j++){
        const f=x+j*pitch;
        const warm=(j*7+Math.round(x))%9<4;
        panel(f,f+pitch,base,top,z,.082,warm?'#98795c':['#53636d','#607078','#4d626c'][j%3],warm?'warmglass':'darkglass');
        panel(f-.021,f+.021,base-.026,top+.022,z+.051,.129,dark);
      }
      for(const y of [base,top])box((x+X)/2,y,z+.06,X-x,.089,.18,iron);
    }
    function fascia(x,X,z,base=3.21,top=4.92){
      const w=X-x;
      panel(x,X,base,top,z-.17,.34,sand,'stone');
      panel(x,X,base+.145,base+.17,z+.011,.034,slate,'stone');
      panel(x,X,top-.083,top,z+.01,.052,bronze);
      const n=Math.ceil(w/4.88);
      for(let k=0;k<n;k++){
        const u=x+w*(k+.5)/n;
        for(const dx of [-1.46,.15,1.73]){
          box(u+dx,top-.21,z+.073,.118,.52,.147,ivory,'concrete');
          box(u+dx,base+.77,z+.017,.054,.056,.048,slate);
        }
      }
    }
    function doors(x,X,z,n=2,top=3.16,threshold){
      let y=threshold??sill(x,X,z);
      const head=Math.min(top-.11,y+2.26),w=(X-x)/n;
      panel(x,X,-4.17,y,z-.11,.28,rock,'concrete');
      panel(x,X,y,top,z-.053,.15,dark,'metal');
      panel(x,X,head+.06,top,z+.044,.072,'#91a1a2','warmglass');
      for(let j=0;j<n;j++){
        const a=x+w*j,m=a+w*.5,d=j%2?-1:1;
        panel(a+.054,a+w-.054,y+.166,head-.044,z+.035,.072,'#59747c',j%3?'glass':'warmglass');
        box(m,y+.088,z+.074,w-.038,.164,.042,bronze);
        box(a,head+(top-head)/2,z+.064,.046,top-head,.072,iron);
        box(m,y+.884,z+.087,w-.113,.026,.023,zinc);
        const k=m+d*(.5*w-.144);
        box(k,y+1.03,z+.205,.033,.553,.044,alum,'steel');
        for(const h of [.81,1.25])box(k,y+h,z+.139,.032,.034,.153,alum,'steel');
      }
      box((x+X)/2,head,z+.10,X-x,.103,.16,dark);
      for(const k of [x,X])panel(k-.069,k+.069,y,top,z+.062,.174,iron);
      box((x+X)/2,top-.053,z+.36,X-x-.09,.041,.065,lit,'light');
    }
    function windows(x,X,z,n,top=3.16){
      for(let j=0;j<n;j++){
        const a=x+(X-x)*j/n,b=x+(X-x)*(j+1)/n,y=sill(a,b,z);
        panel(a,b,-4.16,y,z-.11,.27,rock,'concrete');
        panel(a,b,y,top,z,.109,['#809499','#6b848e','#a2a397'][j%3],j%4?'glass':'warmglass');
        panel(a,b,y,y+.103,z+.074,.125,iron);
        panel(a-.04,a+.04,y,top,z+.062,.095,iron);
      }
      panel(x,X,top-.067,top,z+.085,.118,dark);
    }
    // Deeply shaded lintel and the suspended black canisters at the
    // original concourse axis. The centre set of doors is recessed.
    function portal(x,X,z,depth,level){
      const middle=(x+X)/2,width=X-x;
      const y=level??sill(x,X,z-depth);
      for(const edge of [x,X]){
        box(edge,(3.3-4.1)/2,z-depth/2,.18,7.4,depth,rock,'concrete');
        for(let j=0;j<7;j++)box(edge,1.47,z-depth*(j+.45)/7,.26,3.85,depth/7-.05,wall,'concrete');
      }
      panel(x,X,3.39,4.97,z-.33,.64,sand,'stone');
      panel(x,X,3.24,3.39,z-depth/2,depth+.11,wall,'concrete');
      panel(x,X,3.65,3.69,z+.003,.024,rock,'stone');
      panel(x,X,4.83,4.96,z+.021,.085,bronze);
      doors(middle-2.78,middle+2.78,z-depth,6,3.23,y);
      for(const [l,r] of [[x+.045,middle-2.78],[middle+2.78,X-.045]]){
        windows(l,r,z-depth,2,3.22);
        box((l+r)/2,3.20,z-depth*.65,.59,.04,.19,lit,'light');
      }
      for(const d of [-.82,.82])box(middle+d,3.76,z+.131,.016,.31,.068,zinc);
      sign('6138   Student Union Boulevard',middle,3.58,z+.166,2.25,.33,'#f6f4e9','#262b31');
      for(let j=0;j<9;j++){
        const u=x+.56+j*(width-1.12)/8;
        box(u,cornice-.259,z+.3,.164,.476,.164,dark);
        box(u,cornice-.512,z+.3,.13,.039,.133,lit,'light');
      }
    }
    return {box,panel,beam,quad,sign,sill,floor,ribs,upper,fascia,doors,windows,portal};
  }
  const south=side(0,0,0),east=side(W,D,Math.PI/2),north=side(W,0,Math.PI),west=side(0,0,-Math.PI/2);
  // Interior mass behind the door recesses. Side returns expose actual
  // reveal depth, with no unbroken slab hiding the transparent window wall.
  B(W/2,1.28,D/2,W-13.6,10.88,D-16,'#3b4043','matte');
  B(W/2,4.94,D/2,W-5.85,.19,D-5.91,slate,'concrete');
  B(W/2,6.66,D/2,W-6.56,.14,D-6.65,dark,'matte');
  // Continuous shadow behind the glass band and the four returns. Do
  // not allow daylight through joints between the stepped wall modules.
  B(W/2,5.78,D/2,W-7.18,1.63,D-7.57,iron,'matte');
  for(const u of [4.45,W-4.45])for(const v of [4.52,D-4.52])
    B(u,.43,v,5.69,9.07,5.93,wall,'concrete');

  // South plaza and Nest passage. Recessed wall thickness and the primary
  // groups of piers are visible from the other end of MacInnes Field.
  south.ribs(1.45,11.65,72.19);
  south.ribs(11.65,28.38,70.42);
  south.ribs(38.14,48.65,72.19);
  south.portal(28.38,38.14,69.95,3.48);
  south.upper(2.45,93.29,69.97,57,4.965);
  south.fascia(48.65,81.19,71.63,3.36,4.96);
  south.panel(48.65,81.19,3.16,3.36,70.75,1.76,ivory,'concrete');
  for(const u of [11.64,28.38,38.14,48.65,81.19]){
    south.box(u,.41,69.34,.249,9.07,5.72,wall,'concrete');
  }
  south.ribs(81.19,82.16,72.19);
  south.ribs(82.16,86.58,72.19,2.47);
  south.ribs(86.58,W-1.46,72.19);
  south.panel(82.16,86.58,-4,.17,71.92,.62,rock,'concrete');
  for(let k=0;k<3;k++){
    const u=82.9+1.47*k;
    south.box(u,1.34,72.06,1.458,2.31,.132,'#c2bfba');
    south.box(u,1.92,72.139,.869,.509,.048,'#4d514d','darkglass');
    south.box(u+.535,1.18,72.18,.052,.36,.09,bronze);
  }
  south.doors(49.11,52.91,70.42,4);
  south.windows(52.91,55.84,70.42,2);
  south.windows(63.23,75.19,70.42,8);
  south.doors(75.19,80.89,70.42,6);
  for(const x of [48.84,55.67,63.05,68.65,75.18,80.99])
    south.panel(x-.185,x+.185,-4.1,3.19,70.47,.373,rock,'concrete');
  // A shallow display bay. The wash of ceiling light, study counter and
  // turquoise chairs show through the three sheets behind the white type.
  south.panel(55.92,62.8,-4.12,-.022,70.27,.34,rock,'concrete');
  south.panel(55.92,62.8,-.028,.103,70.39,.068,dark);
  south.panel(55.92,62.8,.103,3.14,70.42,.002,'#83adbf','poolglass');
  for(let n=0;n<=3;n++){
    const u=55.92+n*6.88/3;
    south.box(u,1.58,70.445,n&&n<3?.068:.103,3.16,.115,iron);
  }
  for(const y of [.12,3.11])south.box(59.36,y,70.437,6.88,.091,.12,iron);
  south.box(59.36,.053,68.34,7.14,.094,4.06,'#82847b','concrete');
  for(let j=0;j<5;j++)
    south.panel(55.91+j*1.38,57.29+j*1.38,.075,3.22,66.76,.074,'#73888d',j%2?'warmglass':'glass');
  for(const x of [56.97,59.39,61.75]){
    south.box(x,2.94,68.48,1.91,.045,.11,lit,'light');
    south.box(x,3.02,68.48,1.97,.103,.152,alum);
    south.box(x,2.756,67.11,1.876,.122,.112,'#f6dba5','light');
    south.box(x,2.809,67.16,1.919,.081,.125,slate);
    for(const k of [-.72,.72])south.box(x+k,3.117,68.48,.021,.123,.024,zinc);
    south.box(x,.842,69.28,2.035,.036,.054,'#e5c083','light');
    south.box(x,.48,68.82,.09,.84,.43,slate);
  }
  south.box(59.36,.919,68.87,6.84,.092,.92,'#af8658','wood');
  south.box(59.36,.497,68.69,6.71,.78,.18,'#bdb7a6','matte');
  for(let n=0;n<7;n++){
    const u=56.48+.959*n,z=69.51+.082*Math.sin(23*n);
    south.box(u,.581,z,.44,.056,.439,aqua);
    for(const t of [-.181,.181])for(const k of [-.16,.16])
      south.box(u+t,.341,z+k,.028,.482,.028,aqua);
    for(let j=-2;j<=2;j++)south.beam([u+j*.099,.593,z+.19],[u+j*.099,1.079,z+.24],.037,.032,aqua);
    south.box(u,1.088,z+.238,.456,.038,.043,aqua);
  }
  // White vinyl on the glass. Vector strokes remain clear between the
  // window bars, without an opaque sign plane or photographic texture.
  function letters(){
    const face=70.459,ink='#fafaf4';
    function arc(x,y,a,b,A,B,t,n=14){
      const point=(i,d)=>[x+Math.cos(i)*(a+d),y+Math.sin(i)*(b+d),face+.001];
      for(let j=0;j<n;j++){
        const p=A+(B-A)*j/n,q=A+(B-A)*(j+1)/n;
        south.quad(point(p,t/2),point(q,t/2),point(q,-t/2),point(p,-t/2),ink,'matte');
      }
    }
    const pi=Math.PI;
    const stroke=(x,y,X,Y)=>south.panel(x,X,y,Y,face,.006,ink,'matte');
    for(const u of [56.13,57.05])stroke(u,1.276,u+.229,2.327);
    arc(56.704,1.276,.46,.427,pi,2*pi,.23);
    stroke(57.485,.748,57.702,2.333);
    for(const [a,y,r,k] of [[57.967,1.944,.322,.28],[57.976,1.201,.387,.341]]){
      arc(a,y,r,k,-pi/2,pi/2,.225);
      for(const h of [y-k,y+k])stroke(57.691,h-.112,a,h+.112);
    }
    arc(59.282,1.544,.544,.703,.224*pi,1.777*pi,.237,24);
    stroke(60.196,.754,60.326,2.34);stroke(60.314,.754,60.86,.89);
    stroke(61.014,.751,61.152,1.954);
    arc(61.083,2.215,.054,.054,0,2*pi,.104);
    stroke(61.474,.75,61.61,2.133);
    arc(61.764,2.133,.222,.214,.39*pi,pi,.135);
    stroke(61.349,1.822,61.832,1.957);
    arc(62.343,1.309,.313,.523,0,1.772*pi,.129,22);
    stroke(62.043,1.289,62.714,1.419);
  }
  letters();
  // A sloping concrete pad occupies the full depth of the recessed
  // arcade. Cut every slab along the DEM triangle edges and keep a
  // shallow shadow joint between casts. Flush join to the plaza at D.
  const pad=(u,v,U,V,h,tint)=>triangulate(g,[xy(u,v),xy(U,v),xy(U,V),xy(u,V)],tint,'concrete',h);
  pad(48.7,70.23,81.16,D,.146,'#7b7c74');
  for(let j=0;j<12;j++){
    const x=48.7+j*2.705;
    pad(x+.008,70.23,x+2.697,D-.008,.154,['#bab9ad','#b5b4ad','#bdbcb4','#b7b6ac'][j%4]);
  }
  for(const [x,X] of [[48.9,55.5],[55.86,62.85],[63.25,68.29],[68.97,74.85],[75.38,80.78]]){
    const u=(x+X)/2,w=X-x-.4;
    south.box(u,3.119,71.28,w,.072,.129,bronze);
    south.box(u,3.073,71.28,w-.05,.025,.077,'#f8e4bb','light');
    for(const dx of [-.235,.235])south.box(u+w*dx,3.052,71.28,.032,.019,.093,alum);
  }
  // Inverted U bike loops and embedded mounting plates.
  for(let j=0;j<7;j++){
    const x=54.23+j*1.305,z=71.83;
    for(const h of [-.314,.314]){
      const foot=south.floor(x,z+h);
      south.box(x,(foot+.809)/2,z+h,.044,.511-foot,.046,zinc,'steel');
      south.box(x,foot+.168,z+h,.14,.034,.133,zinc,'steel');
      for(const k of [-.047,.047])south.box(x+k,foot+.19,z+h,.016,.015,.016,iron);
    }
    south.box(x,.392,z,.047,.044,.62,zinc,'steel');
    const at=k=>[x,.66+.316*Math.sin(k*Math.PI/10),z+.314*Math.cos(k*Math.PI/10)];
    for(let k=0;k<10;k++)south.beam(at(k),at(k+1),.045,.046,alum);
  }

  // The two stepped east service bays and the west-facing stairs keep
  // their narrower 24-foot rhythm. The wide facade glass faces the pool.
  for(const f of [east,west]){
    f.upper(2.74,D-2.74,-3.16,46,4.979);
    f.ribs(1.39,12.18,-1.55);
    if(f===west)f.ribs(12.18,32.11,-3.01);
    f.ribs(32.11,33.31,-1.55);
    f.ribs(33.31,37.12,-1.55,2.49);
    f.ribs(37.12,39.54,-1.55);
    const foot=f.sill(33.31,37.12,-1.57);
    f.panel(33.31,37.12,-4.15,foot,-1.77,.38,rock,'concrete');
    for(const j of [0,1]){
      const x=33.31+j*1.905;
      f.panel(x+.018,x+1.887,foot,2.49,-1.639,.159,bronze);
      f.box(x+(j?.17:1.74),foot+1.17,-1.47,.069,.38,.083,zinc);
    }
    for(const x of [12.16,32.13,39.52,61.46])
      f.box(x,.364,-3.91,.194,9.23,4.86,wall,'concrete');
    f.ribs(61.42,D-1.39,-1.55);
  }
  east.windows(12.31,32,-3.166,13);
  east.fascia(12.23,32,-2.36,3.18,4.964);
  east.panel(12.24,32,3.145,3.267,-2.841,1.13,wall,'concrete');
  east.fascia(39.6,61.4,-1.89,3.206,4.964);
  east.panel(39.6,61.4,3.155,3.30,-2.597,1.77,ivory,'concrete');
  east.windows(39.6,46.62,-3.12,5);
  east.doors(46.62,51.02,-3.12,4);
  east.windows(51.02,61.4,-3.12,7);
  east.sign('UBC Life Building',48.82,3.63,-1.64,3.51,.43,'#e6ebf3','#183450');
  for(const x of [14.15,19.77,26.78,30.22,41.37,46.51,51.21,57.57])
    east.panel(x-.118,x+.118,-3.79,3.24,-3.064,.374,wall,'concrete');
  west.fascia(39.61,61.53,-1.89,3.24,4.964);
  west.panel(39.6,61.4,3.15,3.29,-4.1,4.54,wall,'concrete');
  west.doors(39.73,46.5,-6.21,6,3.15,-.18);
  west.windows(46.6,61.32,-5.4,9,3.15);
  west.panel(39.66,46.63,-3.21,-.19,-5.85,1.05,rock,'concrete');
  for(let j=0;j<12;j++){
    const z=-.43-j*.402,y=-.18-1.59*(11-j)/12;
    west.panel(39.66,46.63,-3.33,y,z,.407,wall,'concrete');
    west.box(43.145,y+.012,z+.14,6.95,.028,.084,zinc);
  }
  for(const x of [39.76,43.13,46.55]){
    west.beam([x,-.618,-.29],[x,.89,-5.062],.065,.067,alum);
    for(const i of [.25,.68,.94]){
      const z=-.29-i*4.77,y=-.618+i*1.508;
      west.box(x,y-.553,z,.056,1.116,.059,zinc);
    }
  }
  west.sign('UBC Life Building',43.2,3.59,-1.658,3.24,.47,'#f8f8f4','#162d41');
  // Facing Recreation Centre North. The existing entrance is a deep
  // cut on the same structural axis as the central south entrance.
  north.ribs(1.45,19.41,-1.39);
  north.ribs(48.03,57.64,-1.39);
  north.ribs(67.4,W-1.44,-1.39);
  north.upper(2.74,W-2.49,-3.18,58,4.965);
  north.fascia(19.43,48.04,-2.41,3.16,4.98);
  north.panel(19.44,48.04,3.115,3.21,-3.52,2.29,ivory,'concrete');
  for(const x of [19.4,48.06,57.61,67.4])north.box(x,.41,-3.94,.221,9.06,5.031,wall,'concrete');
  north.windows(19.48,47.98,-3.83,16,3.15);
  // Short reveal around the central loading shutters, with protected
  // jambs, roller slats and a lit underside to the concrete lintel.
  for(let j=0;j<4;j++){
    const x=22.91+7.04*j,width=5.71,y=north.sill(x-width/2,x+width/2,-3.63);
    north.panel(x-width/2,x+width/2,y,1.335,-3.64,.13,'#39434a');
    for(let k=0;k<14;k++)north.box(x,y+(1.33-y)*(k+.5)/14,-3.553,width,.032,.052,slate);
    for(const a of [-1,1])north.box(x+a*2.89,(1.39+y)/2,-3.57,.28,1.39-y,.36,rock,'concrete');
    north.box(x,1.396,-3.45,6.13,.21,.92,wall,'concrete');
    north.box(x,1.25,-3.132,1.25,.038,.054,lit,'light');
  }
  north.portal(57.64,67.4,-2.31,3.87,-.19);
  north.panel(57.67,67.33,-3.95,-.19,-5.61,1.36,wall,'concrete');
  for(let j=0;j<16;j++){
    const y=-.19-(15-j)*.156;
    north.panel(57.67,67.33,-3.95,y,-.341-j*.303,.307,wall,'concrete');
  }
  for(const x of [57.8,62.52,67.17]){
    north.beam([x,-1.57,-.27],[x,.88,-5.016],.057,.055,zinc);
    for(let k=0;k<4;k++){
      const z=-.582-k*1.436,y=-1.411+k*.741;
      north.box(x,y-.533,z,.047,1.067,.055,alum);
    }
  }
  // Bronze fascia, pale soffit panels, a shallow hipped copper roof and
  // the paired raised vents behind the ridge. The thin seams catch light
  // obliquely, while the continuous skirt carries under the overhang.
  B(W/2,cornice+.066,D/2,W-.08,.132,D-.08,ivory,'stone');
  B(W/2,cornice+.533,D/2,W,.818,D,copper);
  B(W/2,cornice+.917,D/2,W+.117,.096,D+.117,bronze);
  for(const [f,L] of [[north,W],[south,W],[west,D],[east,D]]){
    const n=Math.round(L/1.82);
    for(let i=0;i<n;i++){
      const x=L*(i+.5)/n;
      f.box(x,cornice+.53,.023,.019,.783,.036,bronze);
      f.box(x,cornice-.011,-1.39,.016,.023,2.76,slate);
      if(i%2)continue;
      f.box(x,cornice-.02,-1.265,.169,.043,.173,dark);
      f.box(x,cornice-.045,-1.265,.128,.019,.121,lit,'light');
    }
  }
  const lower=[[.13,.13],[W-.13,.13],[W-.13,D-.13],[.13,D-.13]];
  const upper=[[17,18],[W-17,18],[W-17,D-18],[17,D-18]];
  for(let i=0;i<4;i++){
    const form=(p,h)=>[p[0],h,p[1]],j=(i+1)%4;
    const a=form(lower[i],7.72),b=form(lower[j],7.72),l=form(upper[i],10.36),r=form(upper[j],10.36);
    Q(a,b,r,l,i%2?'#77756b':'#797369');
    const interp=(a,b,t)=>a.map((q,k)=>q+(b[k]-q)*t);
    for(let k=0;k<47;k++)S(interp(a,b,k/47),interp(l,r,k/47),.043,.062,slate);
  }
  B(W/2,10.24,D/2,W-33.98,.235,D-35.98,slate);
  for(const [x,v,w,d,h,reverse] of [[18,22,25.2,27.6,12.56,true],[44.11,24.6,16,26.1,14.3,false],[60.94,21.26,18.19,33.45,12.47,false]]){
    const lx=reverse?h:h-1.18,rx=reverse?h-1.18:h;
    const at=u=>lx+(rx-lx)*(u-x)/w;
    const points=[[x,lx,v],[x+w,rx,v],[x+w,rx,v+d],[x,lx,v+d]];
    Q(...points,slate);
    for(let k=0;k<4;k++){
      const a=points[k],b=points[(k+1)%4];
      Q([a[0],9.76,a[2]],[b[0],9.76,b[2]],b,a,'#8b8172');
      S(a,b,.11,.127,bronze);
    }
    for(let k=0;k<=w;k+=.63){
      const u=x+k,Y=at(u);
      for(const z of [v,v+d])B(u,(9.76+Y)/2,z,.042,Y-9.76,.139,slate);
    }
    for(let j=0;j<3;j++){
      B(x+w+.04,h-.92,v+4.2+j*7.2,.108,1.058,5.63,iron);
      for(let k=0;k<6;k++)B(x+w+.15,h-.49-k*.172,v+4.2+j*7.2,.181,.071,5.58,zinc);
    }
  }
}
