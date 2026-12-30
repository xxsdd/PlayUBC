// Aquatic fringe and dry banks are distinct habitats. Retain the terrace
// crosswalks, open pools, deck, grading and survey coordinate frame.
import {inlet,crossing,xy,post} from './boulevard-plan.js'
import {markPlant} from './plants29.js'
import {bulrush,banks} from './terrace-flora.js'
import {shrub} from './boulevard-buildings.js'
const P=(u,v,y)=>{const [x,z]=xy(u,v);return [x,y,z]}
export function terracePlanting(g,x,w,j,s,y){
 let seed=(Math.round((x+470)*77813)^(s*89341))>>>0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const gap=j%6===2||Math.abs(x+w/2-post[0])<5
 const count=Math.round(w*(gap?5.5:10))
 for(let q=0;q<count;q++){
   const u=x+.13+rand()*(w-.26),inside=gap?1.72:.98+.35*Math.sin(u*.68+s)
   const v=inlet(u)+s*(inside+rand()*(2.055-inside))
   if(Math.abs(u-crossing(v))<2.4||Math.hypot(u-post[0],v-post[1])<.85)continue
   const height=(.95+rand()*.91)*(.94+.20*Math.sin(u*.54+s))
   const root=P(u,v,y+.004)
   // Narrow round culms instead of broad leaves. Crossed strips keep the
   // upright silhouette readable from either bank.
   const culm=(H,bend,col)=>{
     const a=rand()*6.283,A=Math.cos(a),D=Math.sin(a)
     const pos=(t,d=0,b=0)=>P(u+bend*A*t+d*D+b*A,v+bend*D*t-d*A+b*D,y+.004+t*H)
     const r=.010+rand()*.005
     g.quad([pos(0,-r),pos(0,r),pos(1,r*.58),pos(1,-r*.58)],col,'matte')
     g.tri([pos(0,0,-r),pos(0,0,r),pos(1.02)],col,'matte')
     return pos
   }
   markPlant(g,bulrush,root,'culm')
   let leader
   for(let i=0;i<6;i++){
     const stem=culm(height*(i?.42+.55*rand():1),i?.06+rand()*.18:.054,
       ['#a28a48','#968446','#b09b52','#928043'][(q+i)%4])
     if(i===0)leader=stem
   }
   if(q%3===0){
     // Compact lateral cluster below the tip, no cylindrical cattail head.
     const pin=leader(.92)
     markPlant(g,bulrush,pin,'spikelet',root,false)
     for(let k=-1;k<=1;k++){
       const a=leader(.92,.062*k,.025),b=leader(.962-.009*k*k,.047*k,.008)
       g.tri([pin,leader(.945,.067*k-.017,.024),b],'#a57032','matte')
       g.tri([pin,b,leader(.945,.067*k+.017,.024)],'#85522d','matte')
       g.tri([a,b,leader(.951,.054*k,-.023)],'#b88543','matte')
     }
   }
   markPlant(g,bulrush,root,'straw',root,false)
   for(let i=0;i<4;i++)culm(height*(.26+rand()*.61),.09+rand()*.22,['#98723e','#bd9b64','#c7a973','#9c814e'][i])
   g.cycle?.()
 }
 const n=Math.max(2,Math.floor(w/1.07))
 for(let i=0;i<n;i++){
   const u=x+w*(i+.42+.16*rand())/n,v=inlet(u)+s*(2.55+.16*(rand()-.5))
   if(Math.abs(u-crossing(v))<2.81||Math.hypot(u-post[0],v-post[1])<1.06)continue
   const m=banks[(j*3+(s>0?2:0)+Math.floor(i/2))%banks.length]
   const r=.41+.14*rand(),height=(m.dwarf?.42:.71)+.28*rand()
   shrub(g,u,v,r,height,13+j*7+i,y+.016,m)
 }
}
