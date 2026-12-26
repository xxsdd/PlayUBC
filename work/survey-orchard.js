import {ShapeUtils,Vector2} from 'three';
import {elevation,ribbon,lobbyDoors} from './survey-faces.js';

// UBC DP13034, elevations 301–304. Heights relative to Level 01, fitted
// to West Mall grade. The two Commons footprints share a single datum.
const grey='#586471',dark='#364149',white='#dce0df',silver='#aab6b9';
const xy=(u,v)=>[-323.2+.883*u+.4695*v,734.5-.4695*u+.883*v];
const wall=(g,a,b)=>elevation(g,[a,b],0);

// On the long elevations the white precast strips weave slightly in and
// out across the recessed windows. Six bends suffice for a full stack.
function tower(g,north,y){
  const start=north?xy(.2,26.2):xy(51.6,56.8);
  const end=north?xy(63.5,26.2):xy(51.6,122);
  const face=wall(g,start,end),L=face.L,D=15.5;
  const behind=u=>{const [x,,z]=face.at(u,0,-D);return [x,z]};
  const a=behind(0),b=behind(L);
  const h=y+(north?54.55:57.2),deck=y+8.5,N=north?17:18;
  face.shelf(0,L,h,-D,0,'#817f7b');
  for(const f of [face,wall(g,b,a)]){
    const front=f===face;
    const left=front===north?10.2:2.32,right=L-(left>5?2.32:10.2);
    const count=north?16:17,w=(right-left)/count;
    f.panel(0,L,deck,h,0,grey);
    for(let j=0;j<N;j++){
      const s=deck+j*2.65;
      for(let i=0;i<count;i++){
        const u=left+w*i,k=Math.floor(Math.abs(Math.sin(i*157.51+j*19.722+L))*1e4)%79;
        f.panel(u+.62,u+w-.62,s+.096,s+2.38,.04,k%3?'#668c9d':'#739ca4',
          k<21?'warmglass':k<60?'glass':'darkglass');
      }
      for(const u of [0,L-2.29])f.panel(u,u+2.29,s+.038,s+2.61,.036,'#558296','glass');
      f.panel(left,right,s+2.14,s+2.56,.052,'#576a74');
    }
    for(let i=0;i<=count;i++){
      const pt=(k,d,t)=>{
        const x=left+i*w+.22*Math.sin(k*1.26+i*.94);
        return f.at(x+t*.91,deck+(h+.55-deck)*k/6,d);
      };
      for(let k=0;k<6;k++){
        const p=pt(k,.27,-1),q=pt(k,.27,1),r=pt(k+1,.27,1),s=pt(k+1,.27,-1);
        g.quad([p,q,r,s],i%4?white:'#d3d7d5','concrete');
        g.quad([p,s,pt(k+1,0,-1),pt(k,0,-1)],silver,'metal');
        g.quad([q,r,pt(k+1,0,1),pt(k,0,1)],silver,'metal');
      }
    }
    f.panel(0,L,deck-.24,deck,.12,grey);
  }
  for(const f of [wall(g,a,start),wall(g,end,b)]){
    f.panel(0,D,deck,h,0,grey);
    const r=7.74;
    for(let j=0;j<N;j++){
      const s=deck+j*2.65;
      ribbon(f,.06,r,s,s+2.65,.04,2.53,j,silver);
      f.panel(D-1.32,D,s+.08,s+2.57,.04,'#548699','glass');
    }
    for(let j=0;j<36;j++)f.panel(r,D-1.32,deck+1.23*j,deck+1.23*j+.03,.02,dark);
  }
  const u=north?7:L-7;
  face.box(u,h+2,-8,11.7,4,6.5,grey);
  for(let i=0;i<5;i++)face.box(16+i*6,h+.81,-7.6,5.18,1.62,2.9,silver);
  face.box(L*.46,h+.4,-10.1,L*.76,.78,1.34,'#aeb0ab');
}

function lecture(g,y,x,X){
  // Two dark masonry wings flank the tall glazed south stair.
  const s=wall(g,xy(x,123.3),xy(X,123.3));
  const t=y+17.86,b=y+7.37,L=s.L;
  s.shelf(0,L,t,-22.5,0,'#807e79');
  s.shelf(0,L,b,-22.5,0,'#ab774c','wood');
  for(const f of [s,wall(g,xy(X,100.8),xy(x,100.8)),wall(g,xy(x,100.8),xy(x,123.3)),wall(g,xy(X,123.3),xy(X,100.8))]){
    const bays=f.L<23?[[6.5,15]]:L>45?[[14,6],[23,6],[32,6],[41,9.7]]:[[3,6],[12,3],[18,3],[24,3]];
    f.panel(0,f.L,b,t,0,'#5f626a','brick');
    for(const [a,span] of bays){
      ribbon(f,a,a+span,b+.22,t-1.06,.057,1.52,a,silver);
      for(let j=0;j<9;j++){
        const h=b+.38+j*1.04;
        f.panel(a,a+span,h,h+.056,.12,silver);
        if(j===2||j===6)for(let n=0;n<4;n++){
          const v=h+n*.395;
          f.shelf(a,a+span,v,.08,.65,silver);
          f.panel(a,a+span,v,v+.127,.65,white);
        }
      }
    }
  }
  if(x<1)s.box(1.54,(b+y-2)/2,-18.6,3,b-y+2,6.8,'#535c67','brick');
  s.box(.52*L,t+1.01,-10.52,.68*L,2.02,5.3,'#687078');
  for(let i=0;i<11;i++)s.panel(9+i*2.45,11.37+i*2.45,t+.21,t+1.98,-7.8,silver);
  for(let u=1;u<L;u+=4.54)s.shelf(u,u+.48,b-.022,-1.21,-1.1,'#f2dbb1','light');
}

export function orchard(g,b){
  const r=b[3][0],north=r.length===14,y=89-g.base,deck=y+8.5;
  for(const ids of ShapeUtils.triangulateShape(r.map(p=>new Vector2(...p)),[]))
    g.tri(ids.map(i=>[r[i][0],g.base+deck,r[i][1]]),'#777878','metal');
  for(let i=0;i<r.length;i++){
    const f=elevation(g,r,i),L=f.L;
    const court=north?i===10:i===5;
    const street=!north&&[6,7,8,10,12,14,16,17].includes(i);
    if(!court&&!street){
      f.panel(0,L,y-3,deck,0,dark,'brick');
      if(L>10)ribbon(f,.6,L-.6,deck-2.21,deck-.55,.057,1.89,i);
      continue;
    }
    ribbon(f,0,L,y-3,deck,.038,1.64,i,silver);
    for(let j=1;j<5;j++)f.panel(0,L,deck-j*1.56,deck-j*1.56+.072,.09,silver);
    const x=north?39.16:L*.58;
    if(court||i===7||i===8||i===12)lobbyDoors(g,f,x,f.grade(x)+.03,north?.74:.133);
    if(court){
      f.shelf(0,L,deck-.26,0,1.66,'#af7346','wood');
      f.panel(0,L,deck-.27,deck,1.66,silver);
      for(let u=2;u<L;u+=5.12){
        f.box(u+.42,deck-.31,.87,.94,.063,.12,'#f9dfb5','light');
        f.box(u,y+3.17,.33,.22,10.17,.34,'#a86e44','wood');
      }
    }
  }
  if(!north){
    lecture(g,y,-.67,51.5);
    lecture(g,y,67.29,109.27);
  }else{
    // Glazed stair on the east end of the bleachers. Keep the path
    // between the two surveyed footprints clear at ground level.
    const f=elevation(g,r,10),h=y+12.7;
    for(let i=0;i<2;i++){
      ribbon(f,35,43,deck-4.11+i*4.14,deck+.02+i*4.14,.64,1.34,i,silver);
      f.jamb(i?43:35,deck-4.11,h,-1.57,.62,grey);
    }
    f.shelf(35,43,h,-1.6,.65,dark);
    const bridge=wall(g,xy(43,26.1),xy(43,35.3));
    bridge.box(4.6,deck-.2,-3.4,9.3,.43,6.8,grey);
    for(const d of [0,-6.8])ribbon(bridge,0,9.2,deck-1.86,deck-.38,d,1.31,7,silver);
    bridge.shelf(0,9.2,deck-1.86,0,-6.8,'#a07a56','wood');
    // Terrace segments follow the three-metre change in grade.
    for(let j=0;j<4;j++){
      const x=12.5+j*5.12,p=f.grade(x+4.8,1);
      for(let i=0;i<5;i++){
        const d=2.09-i*.39;
        f.box(x+2.56,p-.73+i*.19,d,5.12,1.74,.395,'#c9c6bd','concrete');
      }
      g.beam(f.at(x,p+1.02,2.22),f.at(x,p+1.78,.25),.049,.054,grey);
      for(const d of [.3,2.19])f.box(x,p+1.4-.39*d,d,.042,.93,.042,grey);
    }
  }
  tower(g,north,y);
}
