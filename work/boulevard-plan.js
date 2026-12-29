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
 ['VBL10065',[-296.45,118.81],[-306.45,118.81],[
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
// The two pieces end before the diagonal. Even the corner of a wet
// tray is at least a metre behind the path, with a triangular dry garden.
export const beds=[[-399,-393.1,2],[-378.8,-269,27]]
export const crossing=v=>-386+1.16*(v-90)
export function walkRise(u,v){
  if(u>=-481.9&&u< -479&&v>=140.8&&v<=153.25)return .39
  if(u< -481.9&&u>=-488.18&&v>=144.96&&v<=147.6)return .39+.7*(-u-481.9)/6.28
  if(u>=-269&&u<=-266.22&&Math.abs(v-90)<3.68)return .29+.04*(u+269)+.032*(v-90)
  return v>=83&&v<=97&&Math.abs(u-crossing(v))<=2.09?.034:0
}
export const outbound=line([-177.4,123.6],[83.2,193.3]);
export const buses=[[34,9,'BOUNDARY'],[79,14,'HASTINGS'],[141,4,'POWELL']];
export const pavilion=-406;
export const gateway=line([80.4,190.96],[82.7,182.03]);
export const post=[-304.2,inlet(-304.2)+.58];
const place=(name,from,to)=>({name,pos:xy(...from),center:xy(...to)});
export const stops=[
  place('Swing Building',[-636.24,220],[-641,219.94]),
  place('West Parkade',[-756,251],[-740,222]),
  place('Douglas T. Kenny Building',[-621.23,179.88],[-611.25,179.78]),
  place('Continuing Studies Building',[-635.81,150.82],[-641.01,150.42]),
  place('Spruce House',[-624.62,142.05],[-618.61,142.05]),
  place('Ponderosa Commons North',[-637,88],[-654,65]),
  place('PCN · Alcove Lounge',[-631,62],[-642,62]),
  place('Ponderosa Office Annex',[-632,-4],[-643,-26]),
  place('Old Fire Hall',[-631,-33],[-616,-41]),
  place('Klinck Service Court',[-632,-51],[-616,-62]),
  place('X̱wi7x̱wa Library',[-634,-95],[-652,-103]),
  place('Geography Building',[-629.17,-128.29],[-615.3,-128.2]),
  place('West Mall Annex',[-633.42,-161],[-644.09,-171]),
  place('University Transition Program',[-632.88,-189.51],[-621.48,-203.59]),
  place('International House',[-651,-414.47],[-672,-415.51]),
  place('Liu Institute for Global Issues',[-686,-382],[-706,-402]),
  place('Chemistry North Wing',[-419,-87],[-407,-79]),
  place('Neville Scarfe Courtyard',[-471,146],[-488,149]),
  place('Audain Art Centre',[-616,105],[-616,114]),
  place('Maple House',[-643,105],[-645,114]),
  place('Arbutus House',[-731,103],[-731,114]),
  place('Oak House Garden',[-735,94],[-733,80]),
  place('St. John’s College',[-757,138],[-764,138]),
  place('C-Shore Pavilion',[-407.3,98],[-407.3,90]),
  place('University Boulevard Trolley Loop',[-115,147],[-116,142]),
  place('UBC Gateway Letters',[89.8,191.1],[81.5,186.5]),
  place('Musqueam Post',[-295,96],post),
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
export const racks=[[-334,-79.48],[-567.88,-83.53],[-405.34,32.9],[-409.24,32.9],[-413.14,32.9],[-417.04,32.9],[68.6,197.15],[7.55,152.46],[-79,125.71],[-492.2,104.4],[-671.5,106.6]];
export const timberFeet=Array.from({length:11},(_,i)=>[-475.8,330-(i+.5)*85/11]);
export function streetObstacles(){
  const rect=(f,a,b,l,r)=>[f(a,l),f(b,l),f(b,r),f(a,r)];
  const box=(x,z,w,d)=>rect(xy,x-w,x+w,z-d,z+d);
  const h=pavilion;
  return [
    box(-493,610,.07,7),box(-463.7,514,.25,6.4),box(-416,514.56,.54,5.1),
    ...[7,12,16].map(t=>box(-507.3+t,332.1,1.02,.45)),
    ...[.6,5.44,12.36,17.2].map(t=>box(-474,554.4-t,.285,.245)),
    box(-417.7,582.5,.38,34.08),
    box(-574.6,619.74,3.95,.87),
    box(-547.4,619.12,21.6,1.08),
    box(-607.75,619.12,22.74,1.08),
    box(-741.71,279.9,.089,2.46),box(-740.05,274.84,.16,.16),box(-740.05,265.16,.16,.16),
    box(-637.1,213,.28,4),box(-635.82,264,.17,.17),
    ...[178,193,208,223].map(z=>box(-622,z,.18,.18)),
    box(-760.76,134.7,.24,.24),box(-760.76,141.66,.24,.24),
    ...[138.3,152.12].map(z=>box(-474.86,z,4.2,1.02)),
    ...[88.4,93.32,97.07,100.14,103.36,106.69,109.89,113.09,116.29].map(z=>box(-636.87,z,.085,.085)),
    ...[-687,-702,-707,-712,-717].map(x=>box(x,106,2.25,.625)),
    box(-651,88.8,4.54,.68),box(-508,88.5,3.48,1.62),
    box(-690,81,6,.23),box(-740.6,83,.25,7),
    ...[-736,-730].flatMap(u=>[79,85].map(v=>box(u,v,1.42,1.42))),
    ...[-692,-687].flatMap(u=>[85,89].map(v=>box(u,v,1.25,1.05))),
    ...[-465.9].flatMap(u=>[162,168,181,187].map(v=>box(u,v,.46,2.71))),
    box(h,87.92,4.2,.32),box(h-4,90,.31,2.11),box(h+4,90,.31,2.11),
    box(h-3.07,92.05,1.05,.32),box(h+1.91,92.05,2.21,.32),
    box(h+1.2,88.56,2.2,.44),box(h+3.45,90,.34,1.54),
    ...buses.flatMap(([t])=>[
      rect(outbound.at,t-3.8,t+3.8,5.48,6.15)]),
    ...[-1,1].map(s=>[xy(s<0?-399:-269,86.32),xy(crossing(86.32)+s*2.11,86.32),
      xy(crossing(93.98)+s*2.11,93.98),xy(s<0?-399:-269,93.98)]),
    ...[18,31.45].map(v=>box(-401.95,v,.17,.19)),
    ...Array.from({length:5},(_,j)=>box(-315.76-j*3.745,-72.94,.41,.56)),
    box(-570.2,-84.9,.21,.21),
    box(-545.9,-80.94,5.49,.49),
    ...racks.map(([x,z])=>box(x,z,1.87,.45)),
    ...[3.3,6.36,9.42,12.48,15.54].map(t=>box(-541.42,-98-t,.32,1.135)),
    ...[[-541.4,-96.4],[-541.4,-117.1],[-562.95,-101],[-573.25,-95.7]].map(p=>box(...p,.15,.15)),
    box(-485.52,-86.56,8.48,.17),
    ...[[-483,-80],[-486,-82.2],[-489,-84.6],[-481.6,-75]].map(p=>box(...p,.98,.41)),
    box(-549.23,-77.69,2.77,1.45),box(-563.13,-77.69,2.77,1.45),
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
  if((u> -645&&u< -620&&v> -375&&v< -270)||
     (u> -648&&u< -614&&v> -245&&v< -90)||
     (u> -646&&u< -614&&v>120&&v<269)||
     (u> -747&&u< -733&&v>183&&v<280)||
     (u> -734&&u< -663&&v> -444&&v< -378))return true
  if((u> -445&&u< -408&&Math.abs(v+96-(u+444)*.49)<4.3)||
     (u> -495&&u< -466&&v>137&&v<154)||
     (u> -741&&u< -724&&v>69&&v<94)||(u> -700&&u< -681&&v>69&&v<94)||
     (u> -625&&u< -612&&v>103&&v<114)||(u> -739&&u< -724&&v>105&&v<114))return true
  return (u>74&&u<91&&v>179&&v<197)||(u> -427&&u< -256&&Math.abs(v-inlet(u))<6.1)||
    (u> -234&&u< -184&&v>96&&v<115);
}

// Survey wall, doorway offset, width, landing depth, tread count and rise.
// Shared by the visual model and the simulation so the avatar follows each tread.
export const flights=[
  [[-409.96,471.01],[-409.96,531.63],54.6,10.6,5.6,9,.15],
  [[-417.37,548.4],[-417.37,616.6],34.1,9,1.52,6,.15],
  [[-630.2,620.1],[-521,620.1],55.56,9.2,1.37,5,.15],
  [[-528,547.4],[-528,527.8],9,11,1.2,7,.15],
  [[-315.4,-71.1],[-331.1,-71.1],7.85,14.8,2.11,6,.13],
  [[-533.9,-75.5],[-561.4,-75.5],22.28,8.19,5.05,4,.165],
  [[-410.8,-35.3],[-410.9,-21.4],6.95,4.07,1.76,4,.14],
  [[-410,-59.8],[-410,-35.3],1.9,2.98,1.5,2,.16],
  [[-410,-21.4],[-409.9,3.1],22.6,2.98,1.5,2,.16],
  [[-399,22],[-399,30],4,7.8,4.11,6,.12],

  [[-491,-85.8],[-509,-85.8],5.2,4.4,.65,3,.13],
  [[-488,154],[-488,145],3.48,5.44,4,5,.14,.39],
  [[-479,151],[-479,139],6,8.4,1.18,3,.13],
  [[-739,68.7],[-725,68.7],7,5.35,2.45,5,.135],
  [[-724,113.5],[-739,113.5],7.5,5,2.35,6,.125],
].map(([a,b,m,w,d,n,rise,baseRise=0])=>{
  const wall=line(a,b),[x,z]=wall.at(m);
  return {wall,x,z,m,w,d,n,rise,baseRise,c:Math.cos(wall.angle),s:Math.sin(wall.angle)}
})
export function landingRise(x,z){
  const rise=walkRise(...uv([x,z]))
  if(rise)return rise
  for(const a of flights){
    const dx=x-a.x,dz=z-a.z
    if(Math.abs(dx*a.c-dz*a.s)>a.w*.5)continue
    const t=dx*a.s+dz*a.c
    if(t>=0&&t<=a.d+a.n*.42)return a.baseRise+(a.n-Math.max(0,Math.floor((t-a.d)/.42)))*a.rise
  }
  return 0
}
