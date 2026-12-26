// Arts Student Centre, Brock Commons. The drum is concentric with the
// skylight visible in the 2025 image. Radial folds, not flat painted stripes.
import {elevation,lobbyDoors,ribbon} from './survey-faces.js';
export function artsCentre(g,b){
  const [x,z]=[b[3][0][0][0],b[3][0][6][1]];
  const n=72,r=10.48,h=b[1],rad=i=>i*2*Math.PI/n;
  const circle=(i,R)=>[x+Math.cos(rad(i))*R,z-Math.sin(rad(i))*R];
  const pt=(i,y,R)=>{const [a,c]=circle(i,R);return [a,g.base+y,c]};
  const near=(i,j)=>Math.abs((i-j+n*1.5)%n-n*.5);
  const ring=Array.from({length:n},(_,i)=>circle(i,r));
  const grey='#35353c',ink='#212226',gold='#b98250',silver='#969795';
  for(let i=0;i<n;i++){
    const f=elevation(g,ring,i),L=f.L;
    const d=near(i,45),lobby=d<21,band=d<12;
    const strip=(y,a,c,t,m='metal')=>g.quad([pt(i,y,a),pt(i+1,y,a),pt(i+1,y,c),pt(i,y,c)],t,m);
    if(lobby){
      // The dark outer column line is separate from the shopfront.
      ribbon(f,0,L,-1.35,3.69,-.52,1.13,i,ink,d<10);
      f.shelf(0,L,3.68,-.59,.68,gold,'wood');
      if(i%3===0)f.box(0,1.25,.24,.139,4.95,.15,ink);
      f.box(L/2,3.59,-.29,.74,.05,.11,'#ffe2b3','light');
    }else f.panel(0,L,-1.33,3.68,-.03,grey);
    if(i===45)lobbyDoors(g,f,L/2,f.grade(L/2)+.034,-.43,'#6b655f');
    if(band){
      ribbon(f,0,L,4.22,6.98,-.36,1,i,ink,true);
      f.panel(0,L,3.68,4.22,.03,ink);
      f.panel(0,L,6.98,8.18,-.29,gold,'wood');
      f.shelf(0,L,8.18,-.41,.47,gold,'wood');
      if(i%3===0)f.box(0,5.94,.114,.115,4.51,.12,ink);
      if(i%2===0)f.panel(0,L,7.03,7.082,-.26,'#ffdd98','light');
    }
    const fin=(lo,hi,open)=>{
      if(open){
        ribbon(f,.09,L-.09,lo+.14,hi-.54,-.075,1.08,i,ink);
        f.panel(0,L,lo,lo+.15,0,grey);f.panel(0,L,hi-.55,hi,0,grey);
        for(let y=lo+1.15;y<hi-.55;y+=1.18)f.panel(0,L,y,y+.051,-.041,ink);
        for(const l of [0,L-.099])f.panel(l,l+.099,lo,hi,0,ink);
      }else{
        const point=(u,y,d)=>f.at(u*L,y,d);
        g.quad([point(0,lo,0),point(.2,lo,.21),point(.2,hi,.21),point(0,hi,0)],'#45454e','metal');
        g.quad([point(.2,lo,.21),point(1,lo,0),point(1,hi,0),point(.2,hi,.21)],grey,'metal');
      }
      f.jamb(0,lo,hi,-.09,.24,ink);
      f.panel(0,.039,lo,hi,.232,'#696972');
    };
    if(!band)fin(lobby?3.68:-1.34,8.18,i%9===7);
    fin(8.19,h,i%6===2||i===55);
    f.panel(0,L,8.10,8.21,.249,ink);
    f.panel(0,L,h-.094,h,.245,ink);
    strip(h,r+.26,5.42,'#dddcd5','concrete');
    strip(h+.016,5.42,5.1,grey);
    g.quad([pt(i,h,5.1),pt(i+1,h,5.1),pt(i+1,h+.77,5.1),pt(i,h+.77,5.1)],'#81a0aa','glass');
    g.tri([pt(i,h+.77,5.12),pt(i+1,h+.77,5.12),pt(0,h+.79,0)],'#e0ded8','metal');
    f.panel(0,L,h+.51,h+.568,.01,silver);
    if(i%2===0)f.panel(0,.039,h,h+.53,.013,silver);
    if([15,37,42,47,52,57,62].includes(i))f.box(L*.5,h+.19,-2.1,.97,.376,1.6,'#80827e');
  }
}
