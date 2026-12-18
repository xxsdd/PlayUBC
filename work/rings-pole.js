// The concrete circle is polygon 2881 in the UBC hard landscape survey.
// Original, simplified cedar relief for distant exterior views. No photo maps.
// Reference: 7idansuu (James Hart), Reconciliation Pole, 2017.
const angle=28*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
const u=-446.86726,v=692.35093;
const x=c*u+s*v,z=c*v-s*u;
const at=(a,b)=>[x+a*c+b*s,z-a*s+b*c];
const circle=(n,r)=>Array.from({length:n},(_,i)=>at(r*Math.sin(i*Math.PI*2/n),r*Math.cos(i*Math.PI*2/n)));
export const poleRing=circle(24,.899);
export const polePlace={name:'Reconciliation Pole',center:[x,z],pos:at(1.8,13.45)};

export function pole(m){
  let state=2881;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const y=m.ground(x,z)+.102;
  const p=(a,b,h)=>{const [X,Z]=at(a,b);return [X,y+h,Z]};
  const box=(a,b,h,w,d,H,col,k='wood')=>m.box(p(a,b,h),[w,H,d],col,k,angle);
  const beam=(a,b,w,d,col)=>m.beam(p(...a),p(...b),w,d,col,'wood');
  const cedar='#967760',light='#c5ad90',dark='#3b2d26',red='#8a3a2d',cream='#dac8a8';
  const sides=[-1,1],tau=2*Math.PI;
  const bed=circle(60,2.752);
  const bedP=([X,Z])=>[X,m.ground(X,Z)+.103,Z];
  for(let i=0;i<bed.length;i++)m.tri([p(0,0,0),bedP(bed[i]),bedP(bed[(i+1)%bed.length])],'#928170','matte');
  // River rock apron on the actual, gently sloping lawn.
  const rocks=['#928e85','#c7b294','#cecac0','#e2d6bd','#cabbac','#8a776a'];
  for(let j=0;j<9;j++){
    const r=.88+.213*j,n=Math.floor(r*25);
    for(let i=0;i<n;i++){
      const t=tau*(i+rand()*.39)/n+j*.37,d=r+rand()*.055;
      const [X,Z]=at(Math.sin(t)*d,Math.cos(t)*d),Y=m.ground(X,Z)+.106;
      const rim=Array.from({length:6},(_,k)=>[X+(.116+.05*rand())*Math.cos(t+k*tau/6),Y+.041*rand(),Z+(.099+.044*rand())*Math.sin(t+k*tau/6)]);
      const cap=[X+.035*rand(),Y+.079+.09*rand(),Z],col=rocks[Math.floor(rand()*rocks.length)];
      rim.forEach((a,k)=>m.tri([a,rim[(k+1)%6],cap],col,'matte'));
    }
  }
  const profile=[[0,.848],[.78,.848],[.86,.786],[3.99,.731],[4.16,.707],[5.27,.73],[6.73,.69],[7.8,.645],[8.1,.584],[8.9,.596],[9.46,.635],[11.01,.546],[13.11,.487],[13.89,.498],[15.51,.421],[16.48,.299]];
  const bark=['#967762','#916f5a','#876955','#8b6b56','#9e826a'];
  for(let k=0;k<40;k++){
    const shell=([h,r],j)=>p(r*Math.sin(j*tau/40),r*Math.cos(j*tau/40),h),col=bark[Math.floor(rand()*bark.length)];
    for(let i=1;i<profile.length;i++){
      const a=profile[i-1],b=profile[i];
      m.quad([shell(a,k),shell(a,k+1),shell(b,k+1),shell(b,k)],col,'wood');
    }
  }
  // Closed relief bosses with separately fitted dark insets.
  const oval=(a,b,h,w,d,H,color,n=14)=>{
    const ring=(i,r,f)=>p(a+w*Math.sin(tau*i/n)*r,b+d*f,h+H*Math.cos(tau*i/n)*r);
    for(let i=0;i<n;i++){
      m.quad([ring(i,1,0),ring(i+1,1,0),ring(i+1,.77,.74),ring(i,.77,.74)],color,'wood');
      m.tri([ring(i,.77,.74),ring(i+1,.77,.74),p(a,b+d,h)],color,'wood');
    }
  };
  const head=(a,b,h,k)=>{
    oval(a,b,h,.49*k,.26*k,.5*k,light);
    for(const f of sides){
      oval(a+f*.194*k,b+.19*k,h+.081*k,.161*k,.09*k,.088*k,dark);
      oval(a+f*.194*k,b+.239*k,h+.081*k,.128*k,.055*k,.045*k,cream);
      oval(a+f*.194*k,b+.286*k,h+.081*k,.043*k,.03*k,.042*k,dark,8);
      beam([a+f*.05*k,b+.274*k,h+.193*k],[a+f*.35*k,b+.23*k,h+.214*k],.051*k,.059*k,dark);
    }
    oval(a,b+.226*k,h-.05*k,.077*k,.164*k,.142*k,cedar);
    oval(a,b+.206*k,h-.216*k,.215*k,.047*k,.062*k,red);
  };
  // Lower log and two tiers of shallow relief.
  oval(0,.612,1.79,.292,.223,.65,cedar);
  head(0,.794,2.026,.44);
  for(const f of sides){
    beam([f*.56,.43,.87],[f*.56,.496,1.43],.161,.124,cedar);
    beam([0,.733,4.13],[f*.571,.506,3.739],.038,.046,dark);
    beam([f*.095,.713,4.35],[f*.155,.728,5.47],.11,.11,light);
  }
  head(0,.676,5.75,.53);
  oval(0,.662,6.50,.465,.315,.413,cedar);
  // The projecting school building forms the middle horizontal break.
  box(0,0,7.52,2.08,1.48,.781,'#6c5343');
  for(const f of sides){
    box(f*.81,.041,7.57,.5,1.57,.945,cedar);
    for(const t of sides)beam([f*.81,.82,8.239],[f*.81+t*.306,.82,7.995],.054,.075,dark);
    for(let i=0;i<12;i++){
      const a=(i-5.5)*.164;
      for(const h of [7.4,7.734])box(a,f*(Math.abs(a)>.59?.838:.761),h,.108,.039,.221,'#302925');
    }
    box(0,f*.788,7.37,.252,.084,.519,light);
    box(0,f*.838,7.337,.173,.039,.393,dark);
  }
  box(0,0,7.099,2.17,1.73,.101,dark);
  box(0,0,7.981,2.16,1.62,.105,dark);
  for(let j=0;j<9;j++){
    const a=j*tau/9,t=Math.sin(a),r=Math.cos(a);
    box(t*.585,r*.585,8.676,.243,.23,.687,j%2?cream:dark);
    oval(t*.587,r*.586,9.133,.139,.143,.193,j%2?light:cedar);
  }
  for(const f of sides){
    head(f*.4,.51,9.219,.375);
    beam([f*.49,.393,9.48],[f*.50,.51,10.284],.159,.154,light);
    oval(f*.246,.484,10.419,.275,.227,.39,light);
    oval(f*.225,.655,10.493,.145,.068,.164,dark);
    beam([f*.42,.57,10.075],[f*.59,.34,9.79],.107,.149,red);
    beam([f*.338,.412,11.12],[f*.544,.354,11.672],.178,.229,light);
    beam([f*.543,.354,11.655],[f*.495,.372,12.837],.182,.196,cream);
    for(let k=0;k<3;k++){
      const path=[[f*.066,.566,12.952],[f*.467,.427,12.641],[f*.08,.575,12.113],[f*.502,.384,11.616]];
      for(let j=1;j<path.length;j++)beam(path[j-1].map((t,i)=>i===2?t-k*.078:t),path[j].map((t,i)=>i===2?t-k*.078:t),.082,.087,[dark,cream,cedar][k]);
    }
    beam([f*.593,.064,14.06],[f*.646,.042,15.503],.137,.139,cream);
    beam([f*.416,.136,13.677],[f*.602,.195,15.09],.334,.39,cedar);
  }
  head(0,.51,13.45,.904);
  // Twin carved hulls, eagle silhouette, and short timber saddle.
  for(const f of sides){
    beam([f*.19,.321,13.977],[f*.359,.684,15.482],.408,.365,light);
    beam([f*.318,.397,14.138],[f*.482,.784,15.492],.116,.148,dark);
    beam([f*.359,.692,15.482],[f*.36,.85,15.815],.093,.085,cream);
    const shape=[[.12,16.45],[.48,16.642],[1.271,16.66],[1.014,16.561],[.454,16.455],[.204,16.322]];
    for(let i=1;i<shape.length-1;i++)m.tri([shape[0],shape[i],shape[i+1]].map(([a,h])=>p(f*a,.124,h)),dark,'wood');
    beam([f*.166,0,16.455],[f*1.233,.12,16.638],.165,.089,dark);
  }
  oval(0,.108,16.549,.284,.275,.219,dark);
  oval(0,.29,16.704,.153,.181,.113,cream);
}
