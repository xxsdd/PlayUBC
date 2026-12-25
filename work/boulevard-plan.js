// Coordinates in the campus street frame. Depth is positive toward the street.
// The frontages are fitted to the survey, individual leases are approximate.
export const yaw=28*Math.PI/180,C=Math.cos(yaw),S=Math.sin(yaw);
export const xy=(x,z)=>[C*x+S*z,-S*x+C*z];
export const uv=([x,z])=>[C*x-S*z,S*x+C*z];
export function line([x,z],[u,v]){
  const L=Math.hypot(u-x,v-z),c=(u-x)/L,s=(v-z)/L;
  const at=(t,d=0)=>xy(x+c*t-s*d,z+s*t+c*d);
  return {L,at,angle:yaw-Math.atan2(s,c)};
}
export const rows=[
 ['VBL10070',[75.35,200.73],[53,200.76],[
  ['Shoppers Drug Mart',22,'SHOPPERS   DRUG MART','#c11d38','pharmacy']]],
 ['VBL10070',[53.12,199.05],[-3.93,183.69],[
  ['David Strangway Building',6,'5950    DAVID STRANGWAY','#264861','lobby'],
  ['Scotiabank',10,'Scotiabank','#d92932','bank'],
  ['The Boulevard Coffee Roasting Co.',9,'THE BOULEVARD','#30271f','coffee'],
  ["Osmow’s Shawarma",9,'OSMOW’S','#b22e25','food'],
  ['Steve’s Poké Bar',9,'STEVE’S   POKÉ BAR','#1f645b','food'],
  ['House of Vision',7,'HOUSE OF VISION','#395c72','optics'],
  ['Chatime',8,'Chatime','#74328c','tea']]],
 ['VBL10444',[-23.15,178.73],[-36.39,175.17],[
  ["Chachi’s",13,"CHACHI’S","#a52831",'food']]],
 ['VBL10356',[-51.03,131.02],[21.14,151.33],[
  ['DownLow Chicken Shack',11,'DL   CHICKEN SHACK','#bc3130','food'],
  ['Nori Bento & Udon',9,'NORI   BENTO & UDON','#253235','food'],
  ["Uncle Fatih’s Pizza",9,"UNCLE FATIH’S   PIZZA",'#c4452a','pizza'],
  ['',7,'6035','#435055','blank'],
  ['Chipotle',12,'CHIPOTLE','#6d3026','food'],
  ['Central',5,'6015    CENTRAL','#3e4047','lobby'],
  ['Rain or Shine Ice Cream',8,'RAIN OR SHINE','#288e9e','ice'],
  ['JJ Bean Coffee Roasters',14,'JJ Bean','#1a4378','coffee']]],
 ['VBL10232',[-129.45,106.68],[-69.1,124.04],[
  ['Browns Crafthouse',19,'BROWNS   CRAFTHOUSE','#252326','pub'],
  ['Kinton Ramen',9,'KINTON   RAMEN','#8f2c28','food'],
  ['Sesame',10,'SESAME','#c94929','food'],
  ['Body Energy Club',9,'BODY ENERGY CLUB','#164485','smoothie'],
  ['Focal Dental',8,'FOCAL DENTAL','#36717a','dental'],
  ['TELUS / Koodo',8,'TELUS    |    Koodo','#522476','mobile']]],
 ['VBL10312',[-673,69.62],[-655,69.62],[
  ['Harvest Market',18,'HARVEST','#547549','market']]],
 ['VBL10310',[-646,113.04],[-666,113.1],[
  ['Mercante',20,'MERCANTE','#983e2d','pizza']]],
 ['VBL10256',[-212.9,85.86],[-202.3,88.76],[
  ['Loafe Café',10,'LOAFE   CAFÉ','#49372d','coffee']]],
 ['VBL10065',[-270.4,159],[-270.4,149],[
  ['The Corner Store',10,'THE CORNER STORE','#224e66','market']]]
].map(([id,a,b,bays])=>{
  const side=line(a,b);
  let t=0;
  const scale=side.L/bays.reduce((n,b)=>n+b[1],0);
  return {id,...side,units:bays.map(([name,w,label,color,kind])=>{
    let start=t;t+=w*scale;
    return {name,label,color,kind,start,end:t,mid:(start+t)/2};
  })};
});
// The glass grove follows the south promenade, east of East Mall.
// Keep an uninterrupted walk between the two irregular runs.
export const donorColumns=[
 [-225,99],[-222.1,101.8],[-220,98.6],[-216.8,102],[-213.1,100.2],
 [-209,103],[-205.5,101.6],[-201.4,104.3],[-196.1,104.5],[-191.6,104],
 [-224,106.4],[-220.3,108.6],[-217.5,106.8],[-214.3,108.6],[-211,107.8],
 [-207,110.2],[-203.6,109.7],[-199.6,112],[-195,110.2],[-190.8,111.9]
];
export const inlet=u=>90.02-.004*(u+320);
export const beds=[[-399,-395,2],[-389,-358,9],[-345,-326,5],[-320,-300,5],[-296,-275,7]];
export const outbound=line([-177.4,123.6],[83.2,193.3]);
export const buses=[[24,4,'POWELL'],[64,14,'HASTINGS']];
export const pavilion=-406;
export const gateway=line([80.4,190.96],[82.7,182.03]);
export const post=[-333.6,inlet(-333.6)+2.19];
const place=(name,from,to)=>({name,pos:xy(...from),center:xy(...to)});
export const stops=[
  place('C-Shore Pavilion',[-407.3,98],[-407.3,90]),
  place('University Boulevard Trolley Loop',[-115,147],[-116,142]),
  place('UBC Gateway Letters',[89.8,191.1],[81.5,186.5]),
  place('Musqueam Post',[-326,97],post),
  place('University Boulevard Water Terraces',[-285,97],[-302,90]),
  place('Alumni Plaza Light Pillars',[-236,104],[-208,105]),
  place('MacIsaac Health Building',[58,176],[58,149]),
  place("Triple O's",[-476,-90],[-496,-78]),
  place('Martha Piper Plaza',[-448,108],[-448,90.63]),
  ...rows.flatMap(r=>r.units.filter(b=>b.name&&b.kind!=='lobby').map(b=>({
    name:b.name,pos:r.at(b.mid,r.id==='VBL10256'?5:6.3),center:r.at(b.mid)
  })))
];
// Racks on the outer edge of the sidewalk, leaving the shops' central aisles open.
export const racks=[[68.6,197.15],[7.55,152.46],[-79,125.71],[-313.4,109.8],[-492.2,104.4],[-671.5,106.6]];
export const timberFeet=Array.from({length:11},(_,i)=>[-475.8,330-(i+.5)*85/11]);
export function streetObstacles(){
  const rect=(f,a,b,l,r)=>[f(a,l),f(b,l),f(b,r),f(a,r)];
  const box=(x,z,w,d)=>rect(xy,x-w,x+w,z-d,z+d);
  const h=pavilion;
  return [box(h,87.92,4.2,.32),box(h-4,90,.31,2.11),box(h+4,90,.31,2.11),
    box(h-3.07,92.05,1.05,.32),box(h+1.91,92.05,2.21,.32),
    box(h+1.2,88.56,2.2,.44),box(h+3.45,90,.34,1.54),
    ...buses.flatMap(([t])=>[rect(outbound.at,t-6.1,t+6.14,.16,2.94),
      rect(outbound.at,t-3.8,t+3.8,5.48,6.15)]),
    ...beds.map(([a,b])=>rect((x,d)=>xy(x,inlet(x)+d),a,b,-3.56,3.56)),
    ...racks.map(([x,z])=>box(x,z,1.87,.45)),
    ...timberFeet.map(([x,z])=>box(x,z,.47,.47)),
    ...[3.3,6.36,9.42,12.48,15.54].map(t=>box(-541.42,-98-t,.32,1.135)),
    ...[[-541.4,-96.4],[-541.4,-117.1],[-562.95,-101],[-573.25,-95.7]].map(p=>box(...p,.15,.15)),
    box(-485.52,-86.56,8.48,.17),
    ...[[-483,-80],[-486,-82.2],[-489,-84.6],[-481.6,-75]].map(p=>box(...p,.98,.41)),
    box(-550.2,-77.65,2.75,1.45),box(-562.2,-77.65,2.75,1.45),
    box(-229,105,1.06,5.9),box(-216,111.6,6.75,1.4),box(-198,114.6,5.9,1.35),
    box(...post,.93,.93),...donorColumns.map(p=>box(...p,.26,.26)),
    ...[2.07,4.6,7.13].map(t=>rect(gateway.at,t-1.31,t+1.31,-.51,.51)),
    ...rows.flatMap(r=>r.units.flatMap(b=>[
      rect(r.at,b.start,b.end,-.45,.17),
      ...tables(b).map(t=>rect(r.at,t-.9,t+.9,1.92,3.51))
    ]))
  ];
}
export function tables(b){
  if(!['coffee','pub','pizza','ice','tea'].includes(b.kind))return [];
  const list=[];
  for(let t=b.start+1.65;t<b.end-1.15;t+=2.85)if(Math.abs(t-b.mid)>1.58)list.push(t);
  return list;
}
export function reservedStreet(x,z){
  const u=C*x-S*z,v=S*x+C*z;
  return (u>74&&u<91&&v>179&&v<197)||(u> -427&&u< -256&&Math.abs(v-inlet(u))<6.1)||
    (u> -234&&u< -184&&v>96&&v<115);
}

// Survey wall, doorway offset, width, landing depth, tread count and rise.
// Shared by the visual model and the simulation so the avatar follows each tread.
export const flights=[
  [[-315.4,-71.1],[-331.1,-71.1],7.85,14.8,2.11,6,.13],
  [[-533.9,-75.5],[-561.4,-75.5],22.28,6.12,5.05,4,.165],
  [[-203.4,139.7],[-217.5,149.9],9.7,7.58,2.24,6,.14],
  [[-491,-85.8],[-509,-85.8],5.2,4.4,.65,3,.13],
].map(([a,b,m,w,d,n,rise])=>{
  const wall=line(a,b),[x,z]=wall.at(m);
  return {wall,x,z,m,w,d,n,rise,c:Math.cos(wall.angle),s:Math.sin(wall.angle)}
})
export function landingRise(x,z){
  for(const a of flights){
    const dx=x-a.x,dz=z-a.z
    if(Math.abs(dx*a.c-dz*a.s)>a.w*.5)continue
    const t=dx*a.s+dz*a.c
    if(t>=0&&t<=a.d+a.n*.42)return (a.n-Math.max(0,Math.floor((t-a.d)/.42)))*a.rise
  }
  return 0
}
