// The Biological Sciences Road entrance sits one storey below the sidewalk.
// Two flights with a landing between them lead down to a brick forecourt.
// u runs along the facade from its East Mall end, d runs out to the street.
// The facade is edge 29 of the surveyed footprint of VBL10082.
export const edge=[[-123.9,348.6],[-170.1,373]];
const [[ax,az],[bx,bz]]=edge,L=Math.hypot(bx-ax,bz-az),c=(bx-ax)/L,s=(bz-az)/L;
export const toFace=(x,z)=>[(x-ax)*c+(z-az)*s,(z-az)*c-(x-ax)*s];

export const court={left:4.2,right:30.4,mid:19.1,half:2.7,curb:6.9,foot:2.8,tread:.3,riser:.18,count:6,landing:1.1,apron:.7,top:92.42};
const {left,right,mid,half,curb,foot,tread,riser,count,landing,apron,top}=court;
export const courtFloor=top-2*count*riser;

// The front edge of every level, from the first tread below the sidewalk.
export const courtSteps=[];
for(let i=0,d=curb;i<2*count-1;i++){
  const run=i===count-1?landing:tread;
  courtSteps.push({from:d,to:d-run,y:top-(i+1)*riser});
  d-=run;
}
export const level=d=>{
  if(d>=curb)return top;
  const step=courtSteps.find(a=>d>=a.to-1e-7);
  return step?step.y:courtFloor;
};

// Height of a walker on the flights. The ground below is cut lower.
export function forecourtGrade(x,z,h){
  if(x< -160||x> -120||z<340||z>380)return h;
  const [u,d]=toFace(x,z);
  return Math.abs(u-mid)<half&&d<curb+apron&&d>1.5?Math.max(h,level(d)):h;
}
