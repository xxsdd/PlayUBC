// Acadia child care. The aerial constrains the roof forms, not the
// finishes behind the trees. Keep the lower level deliberately simple.
import {elevation,ribbon,lobbyDoors} from './survey-faces.js';
const trim='#e2e1d5',iron='#434845';
function monitor(g,f,u,d,colour){
  const p=(x,y,z)=>f.at(u+x,y,d+z),W=4.41,D=4.16;
  f.box(u,3.49,d,8.33,1.21,7.98,'#998978','wood');
  for(const s of [1,-1]){
    const a=p(0,5.96,D*s),b=p(-W,4.08,D*s),c=p(W,4.08,D*s);
    g.tri([b,a,c],'#ada694','wood');
    for(const q of [b,c])g.beam(a,q,.17,.19,trim);
    g.quad([p(W*s,4.08,-D),p(0,5.96,-D),p(0,5.96,D),p(W*s,4.08,D)],colour,'stone');
    f.box(u+s*W,4.02,d,.114,.18,D*2,trim);
    ribbon(f,u-3.8,u+3.8,3.11,3.92,s*4.021,1.43,2,trim);
    for(let j=1;j<11;j++){
      const x=W*s*j/11;
      g.beam(p(x,5.977-1.88*j/11,-D),p(x,5.977-1.88*j/11,D),.045,.037,'#7c7a73');
    }
  }
  f.box(u,5.99,d,.16,.11,2*D+.04,trim);
}
function skylights(g,f){
  for(const [u,d] of [[5.4,-4.24],[-8.1,-17.4],[4.73,-25.1],[-19.5,-27.3],[-8.6,-38.6],[-19.9,-49.3]])
    monitor(g,f,u,d,u>0&&d<-20?'#555854':'#989790');
  const u=-8.2,d=-27.4;
  f.box(u,3.71,d,7.78,1.61,7.78,'#829ca0','glass');
  f.box(u,4.52,d,8.36,.16,8.36,trim);
  for(let j=0;j<4;j++){
    const p=(i,w,y)=>f.at(u+w*(i%4<2?1:-1),y,d+w*((i%4===1||i%4===2)?1:-1));
    g.quad([p(j,4.18,4.6),p(j+1,4.18,4.6),p(j+1,1.46,5.73),p(j,1.46,5.73)],'#868780','metal');
  }
  f.box(u,5.75,d,3.02,.16,3.02,'#c5c8c1');
}
export function acadia(g,b){
  const r=b[3][0],admin=b[6]==='VBL10306',H=admin?2.93:2.1;
  for(let i=0;i<r.length;i++){
    const f=elevation(g,r,i),L=f.L;
    f.panel(0,L,-4.64,H,0,admin?'#b09d89':'#909c90','wood');
    f.box(L/2,H-.075,.12,L+.31,.16,.41,admin?'#875643':iron);
    f.box(L/2,H-.19,.09,L+.26,.085,.25,trim);
    if(L<4.75)continue;
    const n=Math.max(1,Math.round(L/3.52)),w=L/n;
    for(let j=0;j<n;j++){
      const m=w*(j+.5),y=f.grade(m,.18);
      if(j===0&&(admin?i===19||i===28:i===7)){
        lobbyDoors(g,f,m,y,.07,trim);
        f.box(m,y+2.51,.84,2.91,.17,1.83,iron);
        f.box(m,y+2.37,.98,.76,.053,.23,'#fff1d4','light');
        for(const s of [-1,1])f.box(m+s*1.24,y+1.1,.55,.14,2.68,.15,'#996439','wood');
      }else{
        const a=Math.min(1.24,w*.375),top=Math.min(y+2.32,H-.44);
        ribbon(f,m-a,m+a,top-1.46,top,.061,.65,j+i,trim);
        f.box(m,top-1.46,.096,a*2+.12,.088,.21,trim);
        f.panel(m-a,m+a,top-.46,top-.41,.083,trim);
      }
    }
  }
  const f=elevation(g,r,0);
  if(admin)skylights(g,f);
  else for(const [u,d] of [[19.1,-16.3],[7.7,-7.8]]){
    f.box(u,3.48,d,1.33,3.27,1.28,iron);
    f.box(u,5.16,d,1.51,.14,1.45,'#797977');
    f.box(u,5.24,d,1.33,.07,1.27,'#a1b0ab','glass');
  }
}
