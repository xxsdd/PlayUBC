// Local axes are the measured faces of the pool, with U east along the
// platforms and V pointing towards the gym. The warped DEM is retained.
import {triangulate} from './exchange-field.js';
const turn=28*Math.PI/180, c=Math.cos(turn),s=Math.sin(turn);
const xy=(u,v)=>[c*u+s*v,-s*u+c*v],P=(u,y,v)=>[c*u+s*v,y,-s*u+c*v];
const stops=[
  {u:28.1,v:-7.6,du:0,dv:-1,n:12,span:6.5,half:true,name:'Unloading Only'},
  {u:-38,v:-4.95,du:1,dv:0,n:9,span:6.75,half:true,name:'Bay 1'},
  {u:76.25,v:33.1,du:-1,dv:0,n:16,span:6.65,half:false,name:'Bay 7'}
];
const spot=(r,i,d=0)=>[r.u+i*r.du-d*r.dv,r.v+i*r.dv+d*r.du];
const noEntry=[[32.45,1.12],[44.03,-4.42]];
const masts=[-40,-22,-4,14,62,90.6];
const bayPoles=Array.from({length:7},(_,i)=>[71.3-i*15.7,32.27]);
const rails=Array.from({length:23},(_,i)=>[23.82+3.42*Math.sin(i*Math.PI/44),-11.98+7.89*Math.cos(i*Math.PI/44)]);
const lodge=[[46.46,-28.67],[46.36,-6.01],[62.32,-12.43]];
const plinths=[[46.82,-28.5],[46.40,-6.0],[62.38,-12.45]];
export function terminalObstacles(){
  const rings=[lodge.map(p=>xy(...p))];
  for(const r of stops)for(let i=0;i<=r.n;i++){
    const [u,v]=spot(r,i*r.span),a=.23;
    rings.push([xy(u-a,v-a),xy(u+a,v-a),xy(u+a,v+a),xy(u-a,v+a)]);
  }
  for(const [u,v] of [...noEntry,...bayPoles,...masts.flatMap(u=>[[u,-5],[u,34]])]){
    const r=.092;
    rings.push([xy(u-r,v-r),xy(u+r,v-r),xy(u+r,v+r),xy(u-r,v+r)]);
  }
  for(let k=1;k<rails.length;k++){
    const [x,z]=rails[k-1],[X,Z]=rails[k],a=Math.atan2(Z-z,X-x);
    const dx=.118*Math.sin(a),dz=-.118*Math.cos(a);
    rings.push([xy(x+dx,z+dz),xy(X+dx,Z+dz),xy(X-dx,Z-dz),xy(x-dx,z-dz)]);
  }
  return rings;
}
export const terminalPaving=[];
export function terminal(g){
  const ground=(u,v)=>g.ground(...xy(u,v));
  const metal='#263039',edge='#434b51',fix='#9fa5a8',wood='#935b3c',lit='#fff1cd';
  const beam=(a,b,w,h,color=metal,kind='steel')=>g.beam(P(...a),P(...b),w,h,color,kind);
  const box=(u,y,v,w,h,d,tint=metal,kind='steel')=>g.box(P(u,y,v),[w,h,d],tint,kind,turn);
  // Share the elevated station triangles with the tyre contact sampler.
  terminalPaving.length=0;
  const paving={ground:g.ground,tri(points,color,role){
    if(role!=='matte')for(const [x,y,z] of points)terminalPaving.push([x,z,y]);
    g.tri(points,color,role);
  }};
  const surface=(poly,col,role='pavers',dy=.116)=>triangulate(paving,poly.map(p=>xy(...p)),col,role,dy);
  const rect=(u,v,U,V,col,role,dy)=>surface([[u,v],[U,v],[U,V],[u,V]],col,role,dy);
  // Forecourt, load zone and north–south dropoff. The cut corners track
  // the kerb survey, keeping the turning bay and crossings open.
  surface([[-54,-9.1],[13,-16],[24.68,-15.4],[24.6,-102],[34.52,-102],[34.52,-12],[32.2,-4],[30.1,-1.1],[26.2,1.4],[-50,1.4]],'#afa99f');
  rect(-46.5,1.61,36.9,7.74,'#b3aea3','busway');
  rect(34.56,-102,42.3,7.74,'#b7b3ac','busway');
  surface([[34.55,-12.2],[34.55,2.65],[25,2.65],[28.9,.69],[32.07,-3.57]],'#b7b3ac','busway',.124);
  surface([[42.35,-.02],[42.35,-31.8],[67,-21.9],[65.2,-2.3],[58,2],[42.4,2]],'#b4b1aa');
  rect(42.37,2.1,60.9,7.7,'#aba69f','busway');
  rect(-44,29.56,91.6,37.9,'#aaa9a0');
  rect(-45,23.41,89,29.47,'#b5b1a9','busway');
  for(const x of [29.2,33.55])rect(x,1.7,x+.21,7.66,'#eceae2','matte',.128);
  for(let v=-.2;v> -9;v-=.75)rect(36.98,v-.37,42.25,v,'#f2f0e8','matte',.132);
  for(let x=-42;x<32;x+=10)rect(x,1.18,x+2.35,1.36,'#c99a4d','matte',.129);
  // Red regulatory disks stand on the plaza side of the no-entry lane.
  for(const [u,v] of noEntry){
    const y=ground(u,v);
    box(u,y+1.48,v,.067,2.81,.067,fix);
    for(const [r,d,col] of [[.38,.037,'#fcfdfc'],[.334,.042,'#cb1f2c']]){
      const at=a=>P(u+r*Math.sin(a),y+2.55+r*Math.cos(a),v+d);
      for(let j=0;j<32;j++)g.tri([at(j*Math.PI/16),at((j+1)*Math.PI/16),P(u,y+2.55,v+d)],col,'matte');
    }
    box(u,y+2.55,v+.051,.48,.115,.01,'#fff','matte');
  }
  const cab=92.31;
  // The operators' pavilion is a triangular wedge. A single pitched plane
  // rises at its glazed corner with a deep cedar soffit on all three edges.
  const y=[95.38,97.62,95.39];
  const mid=[51.72,-15.70];
  const corners=plinths.map(([u,v],i)=>[mid[0]+1.23*(u-mid[0]),(y[i]-96.26)*1.23+96.26,mid[1]+1.23*(v-mid[1])]);
  const verts=dy=>corners.map(([u,h,v])=>P(u,h+dy,v));
  g.tri(verts(0),'#744a30','wood');g.tri(verts(.25),'#a7a6a3','metal');
  for(let i=0;i<3;i++){
    const j=(i+1)%3,a=lodge[i],b=lodge[j],dx=b[0]-a[0],dz=b[1]-a[1];
    const l=Math.hypot(dx,dz),count=Math.round(l/1.47);
    const at=(t,h,r=0)=>P(a[0]+dx*t-dz/l*r,h,a[1]+dz*t+dx/l*r);
    const top=t=>y[i]+(y[j]-y[i])*t;
    g.quad([verts(0)[i],verts(0)[j],verts(.25)[j],verts(.25)[i]],'#deded9','metal');
    g.beam(verts(.036)[i],verts(.036)[j],.061,.066,lit,'light');
    // Separate the folded drip edge from the timber fascia. Reuse the terminal batch.
    g.beam(verts(.238)[i],verts(.238)[j],.058,.043,fix,'metal');
    g.beam(verts(.091)[i],verts(.091)[j],.036,.021,edge,'metal');
    for(let k=0;k<count;k++){
      const f=k/count,t=(k+1)/count;
      const toe=Math.min(ground(a[0]+dx*f,a[1]+dz*f),ground(a[0]+dx*t,a[1]+dz*t))-.18;
      const apron=i===1&&k<2,door=i===1&&k===3;
      const panel=(y0,y1,c,kind,off=0)=>g.quad([at(f,y0,off),at(t,y0,off),at(t,y1,off),at(f,y1,off)],c,kind);
      panel(toe,cab,'#97978e','concrete');
      panel(cab-.05,cab+2.26,apron?'#25373c':door?'#496367':'#b4e5d9',door?'darkglass':'metal');
      if(!door&&!apron){
        panel(cab,cab+2.26,['#85afa8','#87b6b0','#80aea8','#81ada7'][(k*7+i)%4],'poolglass',.04);
        // Thin frit stripes and recessed rubber gaskets under the cap rails.
        for(const h of [.115,1.01,1.047,2.186])panel(cab+h,cab+h+.014,'#bac8bf','matte',.047);
        g.beam(at(f,cab+.073,.052),at(t,cab+.073,.052),.024,.031,metal);
      }
      if(apron)for(let n=0;n<14;n++){
        const h=cab+.18+n*.082;
        g.beam(at(f+.006,h,.049),at(t-.006,h,.049),.051,.041,edge);
      }
      g.quad([at(f,cab+2.26),at(t,cab+2.26),at(t,top(t)),at(f,top(f))],'#384657','darkglass');
      for(const h of [cab,cab+2.26])g.beam(at(f,h,.033),at(t,h,.033),.089,.071,metal);
      g.beam(at(f,toe,.031),at(f,top(f),.031),.07,.081,metal);
      g.beam(at(f,cab-.047,.094),at(t,cab-.047,.094),.069,.041,fix,'metal');
      g.beam(at(f,cab+2.31,.12),at(t,cab+2.31,.12),.18,.036,edge,'metal');
      g.beam(at(f,cab-.36,.019),at(f,cab-.06,.019),.022,.025,edge);
      if(k===0){
        g.beam(at(f,toe,.1),at(f,top(f),.1),.127,.14,metal);
        for(const h of [cab+.23,cab+1.98])g.beam(at(f,h,.074),at(f,h+.045,.074),.20,.22,fix);
      }
      if(door)g.beam(at(f+.014,cab+.63,.09),at(f+.014,cab+1.36,.09),.027,.035,fix);
    }
    if(i===0){
      g.beam(at(.04,91.51,1.),at(.96,91.51,1.),.69,.56,'#aaa8a3','concrete');
      for(let n=0;n<58;n++){
        const p=at(.045+.91*n/58,91.85+.071*Math.sin(n*22),1.);
        g.box(p,[.34,.26+.11*Math.cos(n*41),.43],n%3?'#425337':'#794f3f','matte',n*.89);
      }
    }
  }
  // Cantilever glass panels, glulam ribs, hanger rods, bolted collars and
  // underside lights. Roof stations interpolate the actual column heights.
  for(const r of stops){
    const pt=(i,h,d=0)=>{const [u,v]=spot(r,i,d);return P(u,h,v);};
    const pts=Array.from({length:r.n+1},(_,i)=>ground(...spot(r,i*r.span)));
    const interpolate=t=>{const j=Math.max(0,Math.min(r.n-1,Math.floor(t/r.span))),a=t/r.span-j;return pts[j]+a*(pts[j+1]-pts[j]);};
    const sides=r.half?[1]:[-1,1],reach=r.half?5.4:4.04;
    const roof=(t,d)=>pt(t,interpolate(t)+4.05+(r.half?-.027:.138)*Math.abs(d),d);
    for(let j=0;j<=r.n;j++){
      const t=j*r.span,base=pts[j],high=base+4.05;
      for(const k of [-1,1])g.beam(pt(t,base-.1,k*.142),pt(t,high+.05,k*.142),.345,.071,metal);
      g.beam(pt(t,base-.08),pt(t,high+.04),.085,.308,metal);
      g.box(pt(t,base+.162),[.53,.15,.53],'#92918b','concrete',turn);
      g.box(pt(t,base+.268),[.426,.077,.426],edge,'steel',turn);
      if(!r.half&&j%2===0){
        g.beam(pt(t,high),pt(t,high+2.84),.11,.115,metal);
        for(const i of [-1,1])for(const side of sides){
          const end=t+r.span*i;
          if(end>=0&&end<=r.n*r.span)g.beam(pt(t,high+2.55),roof(end,side*3.4),.024,.024,edge);
        }
      }
      const yaw=turn-Math.atan2(r.dv,r.du);
      if(j%4===0||j===1){
        const text=r.du===-1?'Bay '+Math.max(3,7-Math.floor(j/4)):r.du===1?'68   ·   Bay 1':'Unloading Only';
        g.box(pt(t,high-.94,.756),[.102,.675,1.07],'#143558','metal',yaw);
        for(const side of [-1,1]){
          const rot=yaw+side*Math.PI/2;
          g.sign('T    '+text,pt(t+.058*side,high-.84,.756),.99,.393,rot,'#ffffff','#0c4677');
          g.sign('UBC EXCHANGE',pt(t+.058*side,high-1.138,.756),.99,.164,rot,'#173354','#dde8ea');
        }
      }
      if(j===r.n)break;
      const end=t+r.span;
      g.beam(roof(t,0),roof(end,0),.32,.34,metal);
      for(const f of sides){
        const q=reach*f,track=q*.706;
        g.beam(roof(t,track),roof(end,track),.125,.174,edge);
        g.beam(roof(t,track).map((v,i)=>i===1?v-.112:v),roof(end,track).map((v,i)=>i===1?v-.112:v),.09,.034,lit,'light');
        const raised=(s,d,h)=>{const a=roof(s,d);a[1]+=h;return a;};
        for(let n=0;n<3;n++){
          const a=t+r.span*n/3,b=a+r.span/3;
          g.beam(raised(a,0,-.044),raised(a,q,-.044),.165,.362,wood,'wood');
          g.quad([raised(a,.012*f,.222),raised(a,1.035*q,.222),raised(b-.02,1.035*q,.222),raised(b-.02,.012*f,.222)],'#b9e4e4','skyglass');
          g.beam(raised(a,1.035*q,.222),raised(b,1.035*q,.222),.029,.028,'#7c9a98');
          for(const o of [.24,.91]){
            g.beam(raised(a,q*o,.113),raised(a,q*o,.252),.047,.047,fix);
            g.beam(raised(a-.107,q*o,.203),raised(a+.107,q*o,.203),.119,.026,fix);
          }
        }
      }
    }
  }
  // Lighting cable grid over the central planted divider.
  for(const x of masts){
    const head=ground(x,16)+8.72;
    for(const z of [-5,34]){
      const base=ground(x,z)-.17;
      box(x,(head+base)/2,z,.105,head-base,.105);
    }
    beam([x,head,-5],[x,head,34],.024,.025,metal);
    for(const z of [4,16,25.8]){
      box(x,head-.116,z,.51,.162,.356,edge);
      box(x,head-.221,z,.43,.044,.314,lit,'light');
    }
  }
  // Raked galvanized rail following the rounded dropoff corner.
  let lastRail;
  for(let i=0;i<23;i++){
    const angle=i*Math.PI/44;
    const [x,z]=rails[i],y=ground(x,z);
    const a=[x,y+.08,z],b=[x-.22*Math.sin(angle),y+.73,z-.22*Math.cos(angle)],d=[x,y+1.12,z];
    if(lastRail)beam(lastRail,d,.044,.043,'#b9c1bf');
    lastRail=d;
    beam(a,b,.048,.071,'#717d7e');beam(b,d,.048,.071,'#717d7e');
  }
  for(let i=0;i<7;i++){
    const [u,v]=bayPoles[i],y=ground(u,v);
    box(u,y+1.83,v,.075,3.7,.075,fix);
    box(u,y+3.1,v,.113,.62,.72,'#264666');
    for(const side of [-1,1])g.sign('T    BAY '+(7-i),P(u+side*.061,y+3.13,v),.69,.49,turn+side*Math.PI/2,'#f9f7df','#174671');
  }
}
