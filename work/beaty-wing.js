// Beaty Biodiversity Centre, east research wing over the passage to the
// Food, Nutrition and Health courtyard. Dimensions come from photographs
// by Hellotravisss (1 November 2026, see docs/building-references.csv),
// scaled by the surveyed passage and the 6.5 m column rhythm.
// Local u runs east and v runs south, in the 28 degree campus frame.
export const base=94.3,soffit=base+5.1,roof=base+13.6;
const screen=-345.1,wall=-343.6,east=-331.04;
const rows=[265.2,271.7,278.2],lines=[-343.3,-337.6,-332];
// The first column of the last line stands inside the lobby.
const columns=rows.flatMap(v=>lines.filter(u=>v!==rows[0]||u===lines[0]).map(u=>[u,v]));
const lobby={u:-338.35,v:262.4,V:265.25};
const racks=[-343.05,-338.75].flatMap(u=>[0,1,2,3,4].map(i=>[u,266.7+i*.86]));
export function wingObstacles(rect){
  return [
    rect(-345.1,259.4,-340.6,261.3),rect(lobby.u,lobby.v,east,lobby.V),
    rect(east-.42,lobby.V,east,271.55),
    ...columns.map(([u,v])=>rect(u-.43,v-.26,u+.43,v+.26)),
    ...racks.map(([u,v])=>rect(u-.36,v-.06,u+.36,v+.06)),
  ];
}
const blade='#96958f',rod='#dcdddb',panel='#292c2e',frame='#e4e5e1',cedar='#b2683d',
      ceiling='#3b3c3e',concrete='#c8c3b7',red='#a5161d',seam='#1f2122',pane='#61798a';

// Bands of fixed grating hang 1.5 m outside the wall. The gaps between
// them line up with the upper half of each storey's windows.
const bands=[[5.02,6.8],[7.85,10.68],[11.65,13.6]],pitch=.104;
export function grating(m,v,V){
  const {B}=m,mid=(v+V)/2,length=V-v;
  for(const [lo,hi] of bands){
    for(let h=lo+.04;h<hi;h+=pitch)B(screen,base+h,mid,.095,.05,length,blade,'metal');
    for(const h of [lo,hi])B(screen,base+h,mid,.125,.045,length,rod,'metal');
  }
  for(const h of [6.25,8.87,9.9])B(screen+.06,base+h,mid,.05,.05,length,rod,'metal');
  for(let k=Math.ceil((v-260.35)/1.625);260.35+k*1.625<V-.05;k++){
    const main=k%2===0,z=260.35+k*1.625;
    B(screen-.075,base+9.31,z,main?.085:.03,8.6,main?.085:.03,rod,'steel');
    if(main)for(const h of [5.6,8.4,12.6])B((screen+wall)/2,base+h,z,wall-screen,.05,.05,rod,'steel');
  }
  B(wall+.14,(soffit+roof)/2,mid,.28,roof-soffit,length,panel,'metal');
  for(const [sill,head,phase] of [[6.62,8.1,0],[10.72,12.12,1.62]]){
    const start=265.3+phase;
    for(let k=Math.floor((v-start)/3.25);start+k*3.25<V;k++){
      const a=Math.max(v+.1,start+k*3.25),b=Math.min(V-.1,start+(k+1)*3.25);
      if(b-a<.7)continue;
      const l=a+.22,r=b-.04,h=(sill+head)/2;
      B(wall-.03,base+h,a+.09,.1,head-sill+.3,.17,cedar,'wood');
      B(wall-.035,base+h,(l+r)/2,.06,head-sill,r-l,frame,'metal');
      const n=r-l>1.8?2:1,w=(r-l)/n;
      for(let j=0;j<n;j++){
        const x=wall-.075,s=l+w*j+.09,t=l+w*(j+1)-.09;
        m.Q([x,base+sill+.09,s],[x,base+sill+.09,t],[x,base+head-.09,t],[x,base+head-.09,s],pane,(k+j)%5===0?'warmglass':'glass');
      }
    }
  }
}

export function passageWing(m){
  const {B,Q,bar,bay,paving,path,sign}=m,mid=269.52,deep=20.2;
  // Laboratories above, with the dark fascia set behind the screens.
  B((wall+east)/2,(soffit+roof)/2+.12,mid,east-wall,roof-soffit-.24,deep,panel,'metal');
  B((screen+east)/2+.2,roof-.02,mid,east-screen-.4,.16,deep,'#b9bab6','metal');
  B((wall+east)/2,soffit-.04,mid,east-wall,.08,deep,ceiling,'metal');
  for(let u=wall+1.24;u<east;u+=1.24)B(u,soffit-.083,mid,.022,.01,deep,seam,'matte');
  for(let v=259.9;v<279.4;v+=3.25)B((wall+east)/2,soffit-.083,v,east-wall,.01,.022,seam,'matte');
  // White brick closes the north end, down to the sunlit concrete pier.
  B((screen+east)/2,(soffit+roof)/2,259.36,east-screen,roof-soffit+.1,.3,'#dcdcd6','brick');
  for(const h of [6.62,10.72])bay(-341.5,259.17,-334.5,259.17,base+h,base+h+1.45,5);
  B(-342.85,(93.6+soffit)/2,260.35,4.5,soffit-93.6,1.9,concrete);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++)
    B(-344.3+i*1.45,base+.7+j*1.22,261.305,.045,.045,.012,'#8c887e','matte');
  for(const [u,v] of columns){
    const foot=m.y(u,v)-.35;
    B(u,(foot+soffit)/2,v,.86,soffit-foot,.5,concrete);
  }
  // Concrete return behind the lobby, leaving the surveyed route open.
  B(east-.2,(93.3+soffit)/2,268.4,.4,soffit-93.3,6.3,concrete);
  B(east-.43,base+1.2,270.7,.06,2.4,1.05,'#33363a','metal');
  B(-338.05,(93.1+soffit)/2,279.05,14.1,soffit-93.1,.45,concrete);
  // Glazed stair lobby. The red core is visible from both open sides.
  const {u,v,V}=lobby,sill=base+.18,h=(soffit+sill)/2;
  B((u+east)/2,base-.35,(v+V)/2,east-u,.98,V-v,'#aaa69c');
  Q([u,sill,v],[u,sill,V],[u,soffit,V],[u,soffit,v],'#8ba3a6','poolglass');
  Q([u,sill,V],[east,sill,V],[east,soffit,V],[u,soffit,V],'#8ba3a6','poolglass');
  Q([u,sill,v],[east,sill,v],[east,soffit,v],[u,soffit,v],'#8ba3a6','poolglass');
  for(const z of [v,V-1.35,V])B(u,h,z,.07,soffit-sill,.07,frame,'metal');
  for(let k=0;k<6;k++)for(const z of [v,V])B(u+k*1.45,h,z,.07,soffit-sill,.07,frame,'metal');
  for(const y of [sill+.03,base+3.52,soffit-.05]){
    B(u,y,(v+V)/2,.08,.07,V-v,frame,'metal');
    for(const z of [v,V])B((u+east)/2,y,z,east-u,.07,.08,frame,'metal');
  }
  B(u+1.75,h,V-.62,.24,soffit-sill,.9,red,'matte');
  B(u+3.05,h,V-.95,2.4,soffit-sill,.16,red,'matte');
  for(let k=0;k<13;k++)B(u+.55+k*.27,sill+.1+k*.19,v+.75,.3,.09,1.15,'#b9b6ad','concrete');
  bar([u+.4,sill+1.05,V-1.3],[u+3.9,sill+3.5,V-1.3],.05,.05,red,'metal');
  B(u+4.35+.05,sill+1.1,V+.05,.05,.7,.05,'#4a4d4f','metal');
  for(const [x,z] of [[-341,263.4],[-341,269],[-341,275],[-335,275]]){
    B(x,soffit-.12,z,.24,.08,.24,'#ffe4b2','light');
  }
  for(const [x,z] of racks){
    const y=m.y(x,z)+.13,a=.31,steel='#b6babb';
    for(const s of [-1,1])B(x+s*a,y+.3,z,.055,.62,.055,steel,'steel');
    for(let k=0;k<6;k++){
      const p=t=>[x-a*Math.cos(t*Math.PI/6),y+.6+a*Math.sin(t*Math.PI/6),z];
      bar(p(k),p(k+1),.055,.055,steel,'steel');
    }
  }
  paving(-345.08,259.4,east,272.43,'#bdb8ac',.164);
  for(let k=0;k<13;k++)bar(path(-345+k,274.1,.175),path(-344+k,274.1,.175),.13,.02,'#8b4a35','brick');
}
