// Sauder School of Business. The roof footprint spans a walkable colonnade.
// References, photo credits, lens estimates and Powerhouse status are in
// south-study/sauder/sources.json. U,V follow the campus 28-degree axis.
import {triangulate} from './exchange-field.js';
const yaw=28*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
const xy=(u,v)=>[c*u+s*v,-s*u+c*v],pt=(u,y,v)=>[c*u+s*v,y,-s*u+c*v];
const shell=[[-482.84,-12.4],[-478.36,-12.4],[-478.36,-24.35],[-522.64,-24.35],
 [-522.64,-13.18],[-518.31,-13.18],[-518.31,-4.18],[-511.63,-4.18],[-511.63,-2.53],
 [-504.32,-2.53],[-504.32,3.4],[-524.5,3.4],[-524.5,36.8],[-504.1,36.8],[-504.1,43.77],
 [-535.91,43.77],[-535.91,59.45],[-504.43,59.45],[-504.43,57.9],[-501.58,57.9],
 [-501.58,65.73],[-482.84,65.73]];
const rectangle=(u,v,w,d)=>[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]];
const south=[[-485.85,68.12,5.12,1.91],[-495.1,68.12,6.52,1.91]];
const east=[[-478.43,48.15,1.32,9.63],[-478.35,58.6,1.44,8.25]];
const marker=[-474.24,-16.155,1.23,4.02];
const sideBrace=[-505.76,63.38,1.14,8.04];
const piers=Array.from({length:14},(_,i)=>-11.45+i*4.22);
const posts=[0,8,16,24,32];
// Powerhouse is still under construction. Keep the legacy path under
// the overhang, with working-zone barriers set back from both lanes.
const site=[[-530.83,-4.01],[-542.25,-30.28],[-550,-26.78],[-583.01,-25.81],
 [-583.41,-19.76],[-595.95,-19.72],[-598.46,-20.55],[-601.85,-22.05],
 [-610.15,-28.41],[-607.75,-13.1],[-595,-8.74],[-574,-4.2],[-559,-1.05],[-543.6,-1.71]];
const apron=[[-552.28,-1.41],[-544.52,-1.70],[-545.21,13.15],[-548.12,16.67],[-551.71,5.22]];
export function sauderObstacles(b){
  const rings=b[6]==='VBL10456'?[site,apron]:[shell,...[...east,...south,marker,sideBrace,[-534.62,63.38,1.14,8.04],[-477.10,15.6,1.12,30.6]].map(q=>rectangle(...q)),
    ...posts.map(v=>rectangle(-477.55,v,.20,.20)),
    ...piers.map(v=>rectangle(-482.33,v,.425,.44))];
  return rings.map(r=>r.map(p=>xy(...p)));
}
const white='#f1efe6',cement='#d0c7b3',edge='#9fa9a7',alum='#b2bfbb',black='#253a3c',warm='#fff6da';
function toolkit(g){
  const ground=(u,v)=>g.ground(...xy(u,v));
  const box=(u,y,v,w,h,d,col,mat='metal',angle=0)=>g.box(pt(u,y,v),[w,h,d],col,mat,yaw+angle);
  const beam=(a,b,w,d,col,mat)=>g.beam(pt(...a),pt(...b),w,d,col,mat);
  const side=(a,b)=>{
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const U=(b[0]-a[0])/l,V=(b[1]-a[1])/l,angle=-Math.atan2(V,U);
    const loc=(x,t)=>[a[0]+U*x-V*t,a[1]+V*x+U*t];
    const at=(x,y,t)=>{const [u,v]=loc(x,t);return pt(u,y,v);};
    const post=(x,y,t,w,h,d,col,mat='metal')=>g.box(at(x,y,t),[w,h,d],col,mat,yaw+angle);
    const panel=(x,X,y,Y,t,col,mat='concrete')=>g.quad([at(x,y,t),at(X,y,t),at(X,Y,t),at(x,Y,t)],col,mat);
    const base=(x,t=0)=>ground(...loc(x,t));
    return {l,post,panel,at,base};
  };
  return {ground,box,beam,side};
}
export function sauder(g,b){
  if(b[6]==='VBL10456')return powerhouse(g);
  const {ground:G,box:B,beam:S,side}=toolkit(g);
  const pave=(u,v,w,d,color,mat,offset)=>triangulate(g,rectangle(u,v,w,d).map(a=>xy(...a)),color,mat,offset);
  // Arcade and south entry. Clear pavements under the two cantilevers.
  pave(-478.1,26.25,9.8,79.2,'#c2c0b6','pavers',.148);
  pave(-491.68,67.94,22.25,4.18,'#c0bbaa','pavers',.148);
  // Ground-floor shopfronts and two sets of recessed glass doors.
  const lobby=side([-482.84,65.73],[-482.84,-12.4]);
  function shop(f,from,to,n,door=false){
    const {panel,post,base}=f,w=(to-from)/n;
    for(let i=0;i<n;i++){
      const x=from+i*w,X=x+w,m=x+w/2;
      const y=Math.max(base(x),base(X),base(m))+.2,head=96.66;
      panel(x,X,y-1.6,y,-.009,cement);
      const cap=Math.min(y+2.53,head-.14);
      panel(x,X,y,cap,0,door?'#548492':'#7c9992',door||i%5!==0||f===lobby?'warmglass':'darkglass');
      panel(x,X,cap,head,0,'#578685','glass');
      post(x,(y+head)/2,.035,.065,head-y,.118,alum);
      post(m,cap,.046,w,.076,.114,edge);
      post(m,y,.04,w,.11,.135,edge);
      if(door){
        post(m,y+.155,.074,w-.065,.235,.058,alum);
        post(x+(i%2?.14:w-.14),y+1.052,.135,.04,.89,.052,white);
        post(m,cap+.081,.076,w-.1,.078,.07,'#ebe3cf','light');
      }
    }
  }
  shop(lobby,0,14,10);shop(lobby,14,22,6);
  shop(lobby,22,26.8,4,true);shop(lobby,26.8,32.8,4,true);
  shop(lobby,32.8,59,18);shop(lobby,59,64.4,4,true);shop(lobby,64.4,lobby.l,10);
  shop(side([-478.36,-12.4],[-478.36,-24.35]),0,11.95,8);
  shop(side([-482.84,-12.4],[-478.36,-12.4]),0,4.48,3);
  for(const v of piers){
    const y=G(-482.33,v)-.345;
    B(-482.33,(y+96.8)/2,v,.39,96.8-y,.42,white,'concrete');
    B(-482.33,y+.51,v,.409,1.02,.434,cement);
    B(-480.8,96.513,v-1.93,.28,.046,2.61,warm,'light');
  }
  B(-491.12,96.896,22.64,25.8,.6,94.2,white,'concrete');
  // The screen on Main Mall uses a barcode rhythm in cool blue, mint
  // and chartreuse vertical bays, with a projecting return at the corner.
  const blues=['#248baf','#0773ae','#7bbeb1','#2a85a8','#c4e2d3','#327c40','#648b91','#abd6c6','#27826e','#307bb2','#738fab'];
  const greens=['#409892','#bfcf1b','#49a5b8','#117794','#accb37','#5fa591','#e8f223','#609aa9','#0f90c0','#35707d','#a6c17b','#6f9552','#9dbdc7'];
  function wrap(a,b,n,first,tint){
    const {l,post,panel}=side(a,b);const w=l/n;
    for(let i=0;i<n;i++){
      const x=w*i,X=w*(i+1),middle=(x+X)/2;
      const spectrum=tint&&i>12&&i<n-5?greens:blues;
      const col=spectrum[(i*7+(i%9)*3)%spectrum.length];
      const opaque=tint?(i%5===1||i%9===3||i%11===6||i%7===2):[0,2,5,7,11,12,15,17,20,21].includes(i);
      const frit=tint?col:['#55797f','#1f77bb','#48806b','#2c83a7','#346571','#80b49f','#2e74a2','#39865b','#268bbb','#397367'][Math.floor(i*.5)%10];
      for(let j=first;j<3;j++){
        const lo=97.21+j*3.782;
        // Coloured ceramic interlayer with a separate reflective glass pane.
        // A subset of strips carry translucent backlighting across the sill.
        if(opaque){
          panel(x,X,lo,lo+3.781,-.028,frit,i%5===1?'matte':'light');
          panel(x,X,lo+.01,lo+3.774,.012,frit,'poolglass');
        }else{
          panel(x,X,lo,lo+3.781,0,col,(i+j*17)%8<6?'warmglass':'glass');
          panel(x,X,lo,lo+.64,.013,'#9fbcba','metal');
        }
        if(!opaque&&((i*19+j*3)%6===0))panel(x,X,lo+2.88,lo+3.73,.02,'#9daaa0','matte');
        post(middle,lo+.644,.036,w,.051,.083,edge);
      }
      const H=11.39-first*3.782;
      post(x,108.6-H/2,.062,.067,H,.124,alum);
      if((tint&&i>=12&&i<=n-8&&i%2===0)||i%7===5){
        const fin=opaque?col:(i%4===0?'#d9ee38':'#99b7ab');
        post(x,108.6-H/2,.276,.069,H,.47,fin,i%3===2?'light':'matte');
        post(x,108.6-H/2,.517,.074,H,.031,edge);
      }
    }
    for(let j=first;j<=3;j++)post(l*.5,97.21+j*3.782,.061,l,.096,.105,black);
    post(l*.5,97.02+first*3.782,.054,l,.284,.286,white);
    post(l*.5,108.917,.004,l,.659,.224,white);
    post(l*.5,109.278,.021,l,.101,.31,edge);
  }
  wrap([-478.22,69.7],[-478.22,-24.41],88,0,true);
  wrap([-501.82,69.7],[-478.22,69.7],24,1,false);
  wrap([-501.82,65.95],[-478.32,65.95],24,0,false);
  wrap([-501.82,57.98],[-501.82,69.7],11,1,false);
  B(-490.02,100.779,67.86,23.59,.347,3.72,white,'concrete');
  B(-490.02,109.018,22.61,23.59,.363,94.13,'#a6a99e','concrete');
  B(-490.3,109.48,21.1,20,.47,90,'#cbc7ba','concrete');
  B(-496.4,110.05,25.2,6.89,.89,61.12,'#b8b8ae','steel');
  // Stepped southern base and the tall white seismic buttress.
  shop(side([-501.58,65.73],[-482.84,65.73]),0,18.74,14);
  shop(side([-501.58,57.9],[-501.58,65.73]),0,7.83,6);
  for(const u of [-501.39,-491.58,-483.15]){
    const y=G(u,65.73)-.27;
    B(u,(96.73+y)/2,65.77,.42,96.73-y,.467,'#d4cbbc','concrete');
  }
  for(const u of [-505.76,-534.62]){
    const y=G(u,64.8)-.48;
    for(const d of [-.5,.5]){
      g.quad([[59.28,y],[67.16,y],[60.43,105.82],[59.28,105.82]].map(([z,h])=>pt(u+d,h,z)),white,'concrete');
    }
    g.quad([pt(u-.5,y,67.16),pt(u+.5,y,67.16),pt(u+.5,105.82,60.43),pt(u-.5,105.82,60.43)],white,'concrete');
  }
  // University Boulevard office tower has a deeply modelled precast lattice.
  function old(a,b,n){
    const {l,post,panel,base}=side(a,b);const w=l/n;
    for(let i=0;i<n;i++){
      const x=i*w,X=x+w,h=Math.max(base(x),base(X))+.273;
      panel(x,X,h-2,h,-.029,cement);
      panel(x,X,h,96.52,-.019,'#749188',i%3?'glass':'warmglass');
      post(x,(h+96.36)/2,.016,.137,96.36-h,.316,white,'concrete');
      for(let j=0;j<7;j++){
        const m=96.68+j*2.982;
        panel(x,X,m,m+2.99,0,'#7c9a9b',(3*i+5*j)%9<3?'warmglass':'glass');
        panel(x,X,m,m+.669,.02,'#9eafa6','metal');
      }
      post(x,107.1,.16,.33,21.1,.51,white,'concrete');
      panel(x,X,117.5,122.59,.02,'#98c3c3',i%4===2?'warmglass':'glass');
      post(x,120,.16,.088,5.17,.212,alum);
      post(x,121.62,.53,.047,.053,1.05,black);
    }
    for(let i=0;i<=7;i++)post(l*.5,96.63+i*2.982,.045,l,.524,.631,white,'concrete');
    post(l*.5,121.645,.53,l,.075,1.083,'#7a9fa1','metal');
    post(l*.5,122.63,.09,l,.176,.426,edge);
  }
  old([-535.91,59.45],[-504.43,59.45],25);
  old([-504.43,43.77],[-535.91,43.77],25);
  old([-535.91,43.77],[-535.91,59.45],11);
  old([-504.43,59.45],[-504.43,43.77],11);
  B(-520.17,122.43,51.6,31.5,.32,15.65,cement,'concrete');
  B(-505.05,110.2,53.6,2.21,25.99,8.73,'#c5bda9','concrete');
  B(-503.36,109.22,51.66,2.92,24.8,12.1,'#789491','glass');
  B(-502.56,121.23,55.66,2.35,5.7,4.45,'#dfdbcc','concrete');
  B(-516,123.167,48.2,9.38,1.057,4.25,'#8c8c87','metal');
  // Courtyard and service-side academic wings.
  for(let i=2;i<=13;i++){
    const {l,panel,post,base}=side(shell[i],shell[i+1]);
    const h=i>=10&&i<13?113.21:109.14,n=Math.ceil(l/2.56);
    for(let j=0;j<n;j++){
      const x=j*l/n,X=(j+1)*l/n,y=Math.max(base(x),base(X))+.32;
      panel(x,X,y-2,y,-.02,cement);
      for(let t=0;t<(h>110?5:4);t++){
        const m=93.24+t*3.98;
        panel(x,X,t===0?y:m,m+3.98,0,'#66868a',(t+j*3)%5<2?'warmglass':'glass');
        panel(x,X,m+2.84,m+3.978,.019,cement,'concrete');
      }
      post(x,(y+h)/2,.056,.232,h-y,.262,white,'concrete');
    }
    post(l/2,h,.04,l,.327,.35,white);
  }
  B(-500.86,108.97,-18.8,43.51,.32,11.04,'#9c9e9f','concrete');
  B(-513.23,113.12,20.1,22.25,.27,33.45,cement,'concrete');
  B(-503.21,100.99,11.8,2.84,16.31,67.9,'#bfbfb6','concrete');

  // Chartreuse frame with a ribbed glass canopy and diffuse linear lighting.
  for(const v of posts){
    const bottom=G(-477.55,v)-.23;
    B(-477.55,(96.68+bottom)/2,v,.157,96.68-bottom,.166,'#c0db25','matte');
    B(-477.55,bottom+.411,v,.27,.28,.275,black);
    B(-480.11,96.412,v,5.27,.263,.148,'#bfd633','matte');
  }
  B(-477.55,96.546,16,.184,.356,32.43,'#c8dc33','matte');
  for(let i=0;i<16;i++){
    // Light-diffusing canopy, drop beams and narrow stainless glazing caps.
    const v=i*2+1;
    B(-480.06,96.553,v,4.92,.044,1.94,'#a8baa4','light');
    B(-480.06,96.425,v,5.04,.139,.099,'#b8cd2f','matte');
    B(-480.06,96.331,v,5.04,.039,.103,'#8c9f1c','matte');
    B(-480.91,96.44,v+.44,2.34,.046,.095,warm,'light');
    B(-480.06,96.49,v+.936,4.91,.041,.05,edge);
  }
  g.sign('UBC SAUDER',pt(-482.635,95.65,35.42),6.86,.594,yaw+Math.PI/2,'#fffff4','#203750');
  for(const [u,v,w,d] of [marker]){
    const h=G(u,v);
    B(u,h+.74,v,w,1.96,d,cement,'concrete');
    g.sign('Sauder School of Business',pt(u+.622,h+1.21,v),3.8,.446,yaw+Math.PI/2,'#383936','#d5cdb8');
    g.sign('2053 MAIN MALL',pt(u+.621,h+.632,v),2.5,.332,yaw+Math.PI/2,'#3f433f','#d5cdb8');
  }
  for(const [u,v,w,d] of east){
    const h=G(u,v);
    B(u,h+.163,v,w,.684,d,cement,'concrete');
    B(u,h+.611,v,w-.03,.453,d-.24,'#587036','turf');
    for(let i=0;i<13;i++)B(u,h+.851+Math.sin(5*i)*.037,v-d/2+.46+i*(d-.88)/12,w-.14,.19,d/13,['#597f41','#6b833a','#4d6d3a'][i%3],'turf');
  }
  // Bench edge along the colonnade. Keep a full crossing at v=38.
  for(let i=0;i<12;i++){
    const v=i*2.54+1.64,u=-476.92,h=G(u,v);
    B(-477.55,h+.13,v,.49,.924,2.55,'#313938','stone');
    for(let j=0;j<5;j++)B(u+j*.086,h+.383,v,.079,.092,2.515,'#ae764d','wood');
    B(u+.15,h+.09,v,.345,.55,1.97,'#5a5a5a','steel');
  }
  // Parked bicycles at the south racks. Each wheel samples its own contact
  // elevation. The frame interpolates between them on the sloping apron.
  function parked(u,v,angle,paint){
    const dx=Math.cos(angle),dz=Math.sin(angle);
    const h=t=>G(u+t*dx,v+t*dz)+.151;
    const p=(t,y,o=0)=>[u+t*dx-o*dz,h(-.531)*(.5-t/1.062)+h(.531)*(.5+t/1.062)+y,v+t*dz+o*dx];
    const steel='#59676a',tire='#1c2528';
    for(const x of [-.531,.531]){
      const r=t=>p(x+.331*Math.cos(t),.343+.331*Math.sin(t));
      for(let j=0;j<20;j++){
        const a=r(j*Math.PI/10),b=r((j+1)*Math.PI/10);
        S(a,b,.028,.034,tire,'matte');
        if(!(j%2))S(p(x,.343),a,.008,.008,edge,'steel');
      }
    }
    for(const o of [-.043,.043]){
      S(p(-.531,.343,o),p(-.169,.748),.023,.026,paint,'metal');
      S(p(-.531,.343,o),p(-.052,.309),.023,.026,paint,'metal');
      S(p(.531,.343,o),p(.398,.746),.028,.028,steel,'metal');
    }
    S(p(-.052,.309),p(-.21,.913),.036,.036,paint,'metal');
    S(p(-.052,.309),p(.398,.746),.045,.041,paint,'metal');
    S(p(-.164,.747),p(.376,.814),.034,.034,paint,'metal');
    S(p(.398,.746),p(.336,1.01),.023,.023,steel,'metal');
    S(p(.336,1.01,-.27),p(.336,1.01,.27),.033,.033,tire,'matte');
    S(p(-.323,.927),p(-.114,.927),.046,.121,tire,'matte');
  }
  for(const spec of [[-497.12,68.15,1.25,'#236b85'],[-496.16,68.15,-1.35,'#9e4d35'],
    [-494.48,68.17,1.19,'#334149'],[-492.86,68.17,-1.18,'#aa872d'],
    [-487.18,68.18,1.34,'#2f535b'],[-486.14,68.11,-1.29,'#8d4039'],
    [-484.46,68.15,-1.25,'#56746f']])parked(...spec);
  // Lean bars and hoops in front of the south glazing.
  for(const [u,v,w] of south){
    for(let i=0;i<w-.1;i+=.91){
      const a=u-w/2+i,h=G(a,v);
      const p=t=>[a,h+.21+.735*Math.sin(t),v+.398*Math.cos(t)];
      for(let j=0;j<10;j++)S(p(j*Math.PI/10),p((j+1)*Math.PI/10),.048,.044,'#6e8083','steel');
    }
  }
}
function powerhouse(g){
  const {box:B,side}=toolkit(g);
  const top=[[-529,-3.33],[-542,-30.7],[-549.94,-26.98],[-567.31,-26.51],
    [-564,-.19],[-556.4,2.64],[-554.34,4.92],[-548.95,21.1],[-541.42,15.84],[-540.98,14.75],[-543.58,-.72]];
  const deck=[[-563.98,-.16],[-567.31,-26.51],[-583.01,-25.98],[-583.65,-19.87],[-595.86,-19.96],
    [-601.86,-22.1],[-610.33,-29.05],[-608,-15.37],[-613.7,1.37],[-602.11,-5.2],[-599.71,-5.46]];
  const steel='#747c7c',net='#cf7646';
  for(const r of [site,apron]){
    for(let i=0;i<r.length;i++){
      const {l,panel,post,base}=side(r[i],r[(i+1)%r.length]);
      const n=Math.ceil(l/2.8);
      for(let j=0;j<n;j++){
        const x=j*l/n,X=x+l/n,h=base((x+X)/2);
        panel(x,X,h-.86,h+2.44,0,j%2?'#234256':'#1d3548','metal');
        post(x,h+1,.02,.08,3.1,.095,alum);
        panel(x,X,h+2.14,h+2.36,.03,'#95b831','metal');
        panel(x,X,h+2.43,96.25,-.4,steel,'metal');
      }
    }
  }
  g.sign('UBC SAUDER    POWERHOUSE',pt(-546.611,92.34,14.956),4.33,.49,yaw+.88,white,'#223b52');
  B(-553.33,116.3,-14.67,11.1,51.24,11.5,'#9e9b93','concrete');
  B(-587.5,100.4,-12.83,30.7,15.7,6.3,'#948e86','concrete');
  for(const [r,floors] of [[top,10],[deck,3]]){
    for(let i=0;i<r.length;i++){
      const a=r[i],b=r[(i+1)%r.length];
      const {l,post,panel}=side(a,b);
      const n=Math.ceil(l/4.1);
      for(let j=0;j<n;j++){
        const x=j*l/n,X=x+l/n;
        for(let k=0;k<floors;k++){
          const y=96.4+k*4.38;
          post((x+X)/2,y,-.63,X-x,.445,1.43,cement,'concrete');
          if(k===floors-1)continue;
          const closed=k<floors*.72&&i!==2;
          if(closed){
            panel(x,X,y+.205,y+4.237,-.17,'#709597','glass');
            panel(x,X,y+3.1,y+4.24,-.124,'#9eada9','metal');
            post((x+X)/2,y+2,-.061,.115,4.17,.15,steel);
          }else{
            post((x+X)/2,y+1.24,.024,X-x,.081,.071,net);
            post((x+X)/2,y+.738,.024,X-x,.058,.062,net);
          }
          post(x,y+2.19,-.21,.326,4.4,.419,closed?edge:cement,'concrete');
        }
      }
    }
    // Slender stepped roof and horizontal plates toward the central core.
    for(let k=0;k<floors;k++){
      const y=96.4+k*4.38;
      const sections=r===top?[[0,1,2],[2,3,4],[2,4,5],[2,5,10],[0,2,10],[5,6,10],[6,7,8],[6,8,9],[6,9,10]]:
        [[0,1,2],[0,2,3],[0,3,10],[3,4,10],[4,5,10],[5,6,7],[5,7,10],[7,8,9],[7,9,10]];
      for(const ids of sections)g.tri(ids.map(i=>pt(r[i][0],y+.21,r[i][1])),cement,'concrete');
    }
  }
}

