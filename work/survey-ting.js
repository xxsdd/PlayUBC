// Ting lookout. East boardwalk and stepped roof follow the garden's reception photos.
const pt=(x,z)=>[-274.5+.975*x-.224*z,1480.3+.224*x+.975*z];
const rails=[[-3.2,-2.85,-3.2,2.85]];
for(const s of [-1,1])rails.push([-3.2,s*2.85,3.2,s*2.85],[3.2,s*2.85,3.2,s*1.45],[3.2,s*1.45,10.4,s*1.45]);
export function tingObstacles(b){
  return rails.map(([x,z,X,Z])=>{
    const l=x-.17,r=X+.17,a=Math.min(z,Z)-.17,c=Math.max(z,Z)+.17;
    return [pt(l,a),pt(l,c),pt(r,c),pt(r,a)];
  });
}
export function ting(g,b){
  const wood='#664530',dark='#3e2d24',y=g.ground(...pt(0,0));
  const p=(x,z,h=0)=>{const [a,c]=pt(x,z);return [a,h?y+h:g.ground(a,c)+.11,c]};
  const beam=(a,c,w=.18,col=wood)=>g.beam(a,c,w,w,col,'wood');
  const up=(a,h)=>[a[0],a[1]+h,a[2]];
  for(const [x,z,X,Z] of rails){
    const a=p(x,z),c=p(X,Z);
    beam(up(a,-.072),up(c,-.072),.23);
    for(const h of [.23,.55,.99])beam(up(a,h),up(c,h),h===.99?.15:.08);
    for(const t of X===x?x<0?[]:[.5]:[0,.5,1]){
      const u=x+t*(X-x),v=z+t*(Z-z);
      beam(p(u,v),u>3.3?up(p(u,v),1.14):p(u,v,4.58),u>3.3?.18:.25);
    }
  }
  for(let i=-10;i<31;i++){
    const a=i*.34,c=a+.34,w=i<10?3:1.52;
    g.quad([p(a,-w),p(a,w),p(c,w),p(c,-w)],i%3?'#907960':'#9e876f','wood');
  }
  beam(p(-3.9,0,6.96),p(3.9,0,6.96),.17,dark);
  for(const s of [-1,1]){
    const x=s*3.2;
    for(const h of [4.26,4.68,5.02])beam(p(x,-2.93,h),p(x,2.93,h),.16,dark);
    for(const z of [-1.4,1.4]){
      beam(p(x,z,4.3),p(x,z,6.43),.26,dark);
      beam(p(x,z*2,3.57),p(x,z,4.35));
      beam(p(x,z,5.46),p(x,z*2.44,4.78),.22);
      beam(p(x,0,6.84),p(x,z*1.4,6.15),.22);
      if(s>0)beam(p(-3.5,z,4.53),p(3.5,z,4.53),.23,dark);
    }
    beam(p(-3.6,s*2.85,4.58),p(3.6,s*2.85,4.58),.26,dark);
    for(const [l,w,h,t] of [[1.38,3.46,5.59,4.88],[0,2,6.96,6.25]]){
      const a=p(-3.85,l*s,h),c=p(3.85,l*s,h),d=p(3.85,w*s,t),e=p(-3.85,w*s,t);
      g.quad([a,c,d,e],'#373837','metal');
      beam(d,e,.2,dark);
      beam(a,e,.17);beam(c,d,.17);
    }
  }
}
