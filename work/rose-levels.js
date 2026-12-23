// Local axes follow the surveyed walks above the garage roof.
export const C=.883154565574647,S=.46908209655097327,angle=Math.atan2(S,C);
const X=-612.7399359993392,V=-208.05555723760665;
export const at=(x,z)=>[X+x*C+z*S,V-x*S+z*C];
export const local=(x,z)=>[(x-X)*C-(z-V)*S,(x-X)*S+(z-V)*C];
export const deck=86.05,balcony=deck+3.74,plaza=balcony+.64;
export const wall=x=>-2.68+Math.min(3.05,.015*x*x);
export const lip=x=>4.45+.011*x*x;
export const mast=[-5.2,41.35];
export const axis=21.905,edge=23.2,street=-42.1,roof=-30.3,summit=12.36;
const width=2*(edge-axis);
export const stairs=[
  // x, first riser, width, tread, flights, landing, bottom and top.
  [0,-32.35,3.5,.34,[3,3],1.05,deck-.94,deck],
  ...[-1,1].flatMap(s=>[
    [s*6.3,11.1,3.8,.315,[4],0,balcony,plaza],
    [s*axis,1,width,(summit-1-1.86)/25,[12,13],1.86,deck,plaza],
    [s*axis,street,width,(roof-street-1.92)/26,[12,14],1.92,null,deck]
  ])
];
export function flights([x,z,w,run,counts,gap,bottom,top],ground){
  const low=bottom??ground(...at(x,z))+.15;
  const rise=(top-low)/counts.reduce((a,b)=>a+b,0);
  let y=low;
  return counts.map((n,i)=>{
    const f={x,z,w,run,n,rise,y,landing:i===counts.length-1?0:gap};
    z+=n*run+f.landing;y+=rise*n;
    return f;
  });
}
export const westGap=street+stairs[3][3]*12;
const sat=t=>Math.min(1,Math.max(0,t));
const ease=t=>sat(t)**2*(3-2*sat(t));
export function paving(x,z,y){
  const edgeFactor=sat(Math.min((64-z)/3,(30-Math.abs(x))/5.5));
  // Ease the descent toward the west shelters over the full apron.
  // Preserve the upper stair threshold and the circular lawn.
  const shoulder=edge-10*ease((z-summit)/10)*ease((-x-10)/6)*(1-ease((z-29)/10));
  const weight=(1-ease((z-14)/32))*(1-ease((Math.abs(x)-shoulder)/(30-shoulder)));
  const old=y+.215*edgeFactor*(1-weight)+weight*(plaza-y);
  return old+(plaza-old)*ease((x-17)/6.2)*(1-ease((x-33.6)/9))*(1-ease((z-29)/9));
}
// Continuous slopes outside the two rails. Match the western side exit
// exactly across the full landing. The east path crosses the roof at grade.
export function verge(x,z,ground){
  const y=ground(...at(x,z)),u=Math.abs(x),d=u-edge;
  if(z<roof){
    const [a,b]=flights(stairs[x<0?3:6],ground);
    const h=a.y+a.n*a.rise*sat((z-street)/(westGap-street))+
      b.n*b.rise*sat((z-b.z)/(roof-b.z));
    return y+.15*sat((37-u)/4)+(h-y-.15)*(1-ease((d-.6)/12));
  }
  if(z>=summit&&x<0)return paving(x,z,y);
  if(x<0){
    const h=deck+(plaza-deck)*sat((z-1)/(summit-1));
    return Math.max(y,y+.15*sat((-z-5)/8)+(h-y-.15*sat((-z-5)/8))*(1-ease((d-.6*sat(-z/19))/(6.8+5.2*sat(-z/19)))));
  }
  // The forest extends behind the stone edging all the way to the
  // pergola. Bring its floor up to the level of the direct walk.
  const w=ease((x-24)/12);
  const floor=walkGrade(x,y);
  const woods=y+.18*sat((z-roof)/3)*sat((56-x)/2)+(deck-y-.18*sat((z-roof)/3)*sat((56-x)/2))*(1-w);
  return woods+(floor-woods)*ease((z-forestEdge(x)+9)/8.8);
}
export const woodlandAxis=-14.51;
export const pathZ=x=>-1.05+(x-axis)*(16.1+1.05)/(57.2-axis);
export const forestEdge=x=>pathZ(x)-1.81-1.42*ease((x-edge)/10)-5.7*ease((x-50)/6);
export const parkingEdge=x=>Math.min(summit,1+(x-edge));
// The bottom step meets a level sill across its entire width.
export function apron(x,z,ground){
  const y=ground(...at(x,z)),u=Math.abs(x);
  if(u<14.25)return y+.12;
  if(z< -49.3||u>29)return y;
  const blend=sat((z-street+1.5)/1.5)*sat(2.5-Math.abs(u-axis));
  return y+.15+(ground(...at(Math.sign(x)*axis,street))-y)*blend;
}
// Chan court. Flight origins are at the bottom nosing. The upper two
// flights meet a shared landing, one at each end.
export const lower=87.12,landing=88.27,crescent=89.77;
export const courtRuns=[
  {x:39.6,z:27,dx:-1,dz:0,w:3.56,n:15,run:.4,lo:landing,hi:plaza},
  {x:46,z:21.65,dx:0,dz:1,w:10,n:8,run:3.35/8,lo:lower,hi:landing},
  {x:51,z:27,dx:1,dz:0,w:3.56,n:12,run:.4,lo:landing,hi:crescent}
];

// The walk crosses the edge of the forecourt mesh. Share the same
// elevation there so the path does not dip at the change in paving.
function walkGrade(x,y){
  const base=y+.17-.022*ease((x-53)/2);
  return base+Math.max(0,deck-.009*(x-edge)-base)*(1-ease((x-44)/11));
}
export const blends=(x,z,y)=>{
  const base=walkGrade(x,y);
  const start=summit+2.64*ease((x-41)/8);
  return base+(lower-base)*sat((z-start)/(21.65-start))*(1-ease((x-51)/4));
};
export function upperWalk(x,z,y){
  const end=paving(x,z,y);
  const target=crescent+(y+.16-crescent)*ease((z-33.2)/4.8);
  return end+(target-end)*ease((x-33.6)/13.4)*(1-ease((x-59)/6));
}
export function courtHeight(x,z,y){
  if(z>=29&&x<=33.6)return paving(x,z,y);
  if(z<29&&x<=33.6)return plaza;
  for(const f of courtRuns){
    const u=x-f.x,v=z-f.z,t=u*f.dx+v*f.dz;
    if(Math.abs(v*f.dx-u*f.dz)>f.w/2||t< -1e-7||t>f.n*f.run+1e-7)continue;
    return f.lo+(f.hi-f.lo)*Math.min(f.n,Math.floor((t+1e-7)/f.run)+1)/f.n;
  }
  if(z>=29||z>=25&&x>=55.8)return upperWalk(x,z,y);
  if(z>=25)return landing;
  return blends(x,z,y);
}
export const universityPaths=[
  [-38,-30,20.4,54.5,'#a2a29d'],
  [-69.95,-38,30.69,34.62,'#bebbaa'],
  [-41.46,-38,13,30.69,'#b3b09f']
];
export function roseHeight(Xw,Zw,y,ground){
  if(Xw<X-65||Xw>X+83||Zw<V-65||Zw>V+77)return y;
  const [x,z]=local(Xw,Zw),u=Math.abs(x);
  if(x<=-30&&z>=13&&universityPaths.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d))return paving(x,z,y)+.105;
  if(z>64||z< -50||x< -37||x>65)return y;
  if(x>=55&&x<58&&z>12.15&&z<19.78)return y+.108;
  if(x>edge&&(x<55||x<65&&z>=25)&&z>=summit&&z<38)return courtHeight(x,z,y);
  if(z>=summit&&u<30){
    const height=paving(x,z,y);
    return height+(Math.hypot(x-mast[0],z-44)<9.77?.142:0);
  }
  if(z<street)return apron(x,z,ground);
  if(u>edge){
    if(z<summit&&(u<37||x<55&&x>edge&&z>=roof))return verge(x,z,ground);
    return y;
  }
  for(const stair of stairs){
    const [cx,start,w]=stair;
    if(Math.abs(x-cx)>w/2+.001||z<start-1e-7)continue;
    for(const f of flights(stair,ground)){
      if(z<f.z+f.run*f.n+f.landing-1e-7)
        return f.y+f.rise*Math.min(f.n,Math.floor((z-f.z+1e-7)/f.run)+1);
    }
  }
  if(u<5.5&&z>=-35.8&&z< -32.35)return deck-.94;
  if(z<roof-1e-7)return y+(u<14.25?.12:0);
  if(z<=wall(u)+.1||u>=20.5&&z<1)return deck;
  if(u<10.5&&z>=lip(x)-.1&&z<=11.1)return balcony;
  return z>10.8?plaza:deck;
}
export function gardenSite(x,z){
  const [u,v]=local(x,z);
  return (u< -23&&u> -46.5&&v> -8.5&&v<53.5)||(Math.abs(u)<23.55&&v> -51&&v<64)||
    (Math.abs(u)<36.99&&v> -49&&v<13)||(u>22&&u<65&&v>=-3&&v<36)||
    (u>=23&&u<56&&v>=roof-1&&v<18);
}
