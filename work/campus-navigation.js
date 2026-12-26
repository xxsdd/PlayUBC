import {world,bounds,canWalk,onLand,inside,dist,clamp} from './simulation.js';
import {at as gardenPoint} from './rose-levels.js';
import {xy as campusPoint} from './boulevard-plan.js';
import {surveyedFootprint} from './survey-footprint.js';

// A spatial index keeps local map and street lookups independent of campus size.
const cellSize=120,cells=new Map(),streetPlaces=new Map(),streetLabels=[];
const lower=s=>String(s).normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const aliases=new Map(Object.entries({'UBC Exchange':'总站 公交 巴士 bus exchange','AMS Student Nest':'学生活动中心 the nest',
  'University Boulevard Trolley Loop':'busloop bus loop trolleybus 4 14 无轨电车 电车站 公交环线 回车环',
  'C-Shore Pavilion':'C Shore Cedar 木亭 木格栅 木疙瘩 大木疙瘩',
  'Chemistry Physics Building A':'Chemistry Physics 化学物理楼 化学物理',
  'Chemistry Building - B, C, D, E':'Chemistry Building 化学楼',
  "Triple O's": "Triple O Triple Os David Lam 汉堡", "The Leonard S. Klinck Building": "LSK Klinck 6356", "Geography Building": "UBC Geography 地理楼", "Hennings Building": "Hennings 物理楼", "Mathematics Annex": "Math Annex MATX 数学附楼", "Neville Scarfe Building": "Scarfe EDUC 教育学院", "Wesbrook Building": "Wesbrook WESB 旧医学院",
  'UBC Gateway Letters':'UBC sign 大字 校门 字标 地标 UBC标识 Wesbrook Mall',
  'Musqueam Post':'Musqueam welcome pole 图腾 木雕 迎宾柱',
  'University Boulevard Water Terraces':'reed stormwater cascade 水道 芦苇 水景',
  'Alumni Plaza Light Pillars':'Glass columns donor lights 校友中心 灯柱 玻璃柱',
  'Shoppers Drug Mart':'药店 药房 Shoppers on Campus SDM',
  'MacIsaac Health Building':'MIHB Gateway Health 健康大楼',
  'Martha Piper Plaza':'Fountain Main Mall 喷泉',
  'Brock Hall':'布洛克大厅 布鲁克学生服务',
  'Student Housing Main Office':'Housing Office SHCS Marine Drive Building 6 住宿办公室 宿舍办公室',
  'The Point':'The Point Grill Marine Drive Building 4 restaurant patio 餐厅 餐馆',
  'Simon Lee Pond':'Marine Drive Simon Lee fountain 池塘 喷泉 水池 樱花',
  'Marine Drive Residence - 1 Simon Lee':'MD1 Marine Drive 1 Simon K Y Lee 海滨宿舍1号楼',
  'Marine Drive Residence - 2':'MD2 Marine Drive 2 海滨宿舍2号楼',
  'Marine Drive Residence - 3 Commonsblock':'MD3 Marine Drive Commons Block 2205 Lower Mall 海滨宿舍公共楼',
  'Marine Drive Residence - 4':'MD4 Marine Drive 4 海滨宿舍4号楼',
  'Marine Drive Residence - 5':'MD5 Marine Drive 5 海滨宿舍5号楼',
  'Marine Drive Residence - 6':'MD6 Marine Drive 6 海滨宿舍6号楼',
  'Music Building':'音乐学院 音乐楼 音乐厅 School of Music Recital Hall',
  'Frederic Lasserre Building':'建筑学院 建筑楼',
  'Nitobe Memorial Garden':'日式庭院 日式花园 新渡户纪念庭园 日本庭园 茶室 japanese garden',
  'Reconciliation Pole':'和解纪念柱 和解柱 James Hart',
  'Tower Beach':'海岸线 海滩 海边 海岸 沙滩',
  'Leon and Thea Koerner University Centre':'UCLL 科纳大学中心 科尔纳大学中心 Faculty Club Sage Bistro Peter Wall Institute',
  'Walter C. Koerner Library':'图书馆 科纳图书馆 Koerner',
  'Ladner Clock Tower':'钟楼 钟塔',
  'Henry Angus Building':'Sauder School of Business 商学院 尚德',
  'Sauder Expansion':'Powerhouse 商学院扩建',
  'Beaty Biodiversity Centre':'博物馆 生物多样性 自然史 蓝鲸 Beaty Biodiversity Museum',
  'AERL (Aquatic Ecosystems Research Laboratory)':'水生生态 水生研究楼',
  'Fred Kaiser Building':'工程学院 工学院 电气工程 Kaiser',
  'Hector J. MacLeod Building':'麦克劳德 工学院 电气工程',
  'Engineering Student Centre':'工程学生中心 工程学院 ESC',
  'University Commons':'大学广场 校园广场 广场 university plaza','The Shadow':'树影 树影广场',
  'Great Trek Cairn':'大迁徙纪念碑','Millennial Time Machine':'马车 暗箱 玻璃亭',
  'Monkey and the Bearded Man':'老图书馆 猴子 石雕','Engineering Cairn':'红色 大红 E 工程碑',
  'UBC Rose Garden':'玫瑰园 花园 lookout arbour','UBC Flag Pole':'flagpole plaza 旗杆 旗桿 国旗','Rose Garden Parkade':'玫瑰园停车场 NW Marine Drive','Chan Centre for the Performing Arts':'陈氏表演艺术中心 音乐厅',
  'Allard Hall':'法学院 法律图书馆 law library','Forest Sciences Centre':'林学院 林业',
  'C.K. Choi Stone Garden':'五德石园 五德石園 儒家石 仁義禮智信 仁义礼智信 stone garden',
  'C.K. Choi Building for the Institute of Asian Research':'CK Choi 蔡章阁大楼 蔡章閣大樓 1855 West Mall',
  "X̱wi7x̱wa Library": "Xwi7xwa Library First Nations 图书馆", "PCN · Alcove Lounge": "Ponderosa Commons North Oak Cedar House Alcove Lounge", "University Transition Program": "UTP 240D 1924 West Mall", "West Parkade": "UBC West Parkade 停车楼", "Swing Building": "SWNG West Mall Swing Space", "Ponderosa Office Annex": "Ponderosa Office Annex A B C E F G", "Old Fire Hall": "2038 West Mall 旧消防局", "Liu Institute for Global Issues": "Liu Institute SPPGA 刘氏研究所",
  'Asian Centre':'亚洲中心 亚洲图书馆 asian library','Sopron Gate':'林学院 木门',
  'The Knoll':'草坡 草丘 草坪','Robert H. Lee Alumni Centre':'校友中心',
  'UBC Life Building':'学生活动楼 生活楼','UBC Bookstore / NCE':'书店',
  'Hebb Building':'物理楼','Abdul Ladha Science Student Centre':'理学院学生中心',
  'Irving K. Barber Learning Centre':'图书馆 ikblc library','Museum of Anthropology':'人类学博物馆 moa',
  'Wesbrook Community Centre':'社区中心 wesbrook village','UBC Farm - Farm Centre':'农场',
  'Buchanan Courtyard West':'布坎南西庭院 西庭院 展亭 pavilion',
  'Buchanan Tower Entrance':'布坎南塔楼入口 塔楼正门 1873 East Mall',
  'Buchanan Courtyard East':'布坎南东庭院 东庭院 雨水花园 rain garden grassy knoll'}));
function index(type,data,box){
  const entry={type,data,box};
  for(let x=Math.floor(box[0]/cellSize);x<=Math.floor(box[2]/cellSize);x++){
    for(let z=Math.floor(box[1]/cellSize);z<=Math.floor(box[3]/cellSize);z++){
      const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(entry);
    }
  }
}
function nearby([cx,cz],r){
  const entries=new Set(),left=cx-r,top=cz-r,right=cx+r,bottom=cz+r;
  for(let x=Math.floor(left/cellSize);x<=Math.floor(right/cellSize);x++){
    for(let z=Math.floor(top/cellSize);z<=Math.floor(bottom/cellSize);z++){
      for(const item of cells.get(x+','+z)??[]){
        const [a,b,c,d]=item.box;
        if(c>=left&&a<=right&&d>=top&&b<=bottom)entries.add(item);
      }
    }
  }
  return entries;
}
for(const [name,width,points] of world.roads){
  if(points.length<2)continue;
  index('roads',{name,width,points},bounds(points));
  if(!name)continue;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=dist(a,b);
    const score=Math.min(width,10)*4+Math.min(len,100);
    if(len<1||score<=(streetPlaces.get(name)?.score??0))continue;
    const center=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(!canWalk(center))continue;
    streetPlaces.set(name,{id:'street:'+name,name,kind:'street',center:b.slice(),pos:center,score});
  }
}
for(const s of streetPlaces.values())streetLabels.push({name:s.name,p:s.pos,minZoom:5});
// UBC Housing lists these English house names alongside the full Saltwater names.
// Keep the original names as destination IDs and searchable aliases.
const saltwaterHouses=new Map([
  ['VBL10381','Orca House'],['VBL10383','Herring House'],['VBL10382','Octopus House'],
  ['VBL10384','Sea Otter House'],['VBL10378','Sturgeon House']
]);
export function buildingLabel(row){return saltwaterHouses.get(row[6])??row[0];}
// The proposed Lot 40 footprint covers the existing Carey Hall. Keep the
// source record available, but don't offer a second destination on top of it.
export const mappedBuildings=world.buildings.filter(row=>row[6]!=='VBL10449'||!surveyedFootprint(row));
for(const row of mappedBuildings){
  const name=buildingLabel(row),rings=row[3];
  if(name!==row[0])aliases.set(name,row[0]);
  index('buildings',{name,rings},bounds(rings[0]));
}
for(const [kind,rings] of world.surfaces){
  if(kind===9||kind===2||kind===3||kind===5||kind===8)index('surfaces',{kind,rings},bounds(rings[0]));
}
const stops=new Map();
for(const route of world.routes)for(const stop of route.stops)stops.set(stop.name,stop);
export const transitPlaces=[...stops.values()],streetDestinations=[...streetPlaces.values()];
export {streetLabels};
function marker(name,kind,p){index('markers',{name,kind,p},[...p,...p]);}
for(const dock of world.docks)marker(dock.name,'bike',dock.p);
for(const stop of transitPlaces)marker(stop.name,'bus',stop.p);
export function indexLandmark(name,p){marker(name,'landmark',p);}
export function mapAround(p,radius){
  const r=Number.isFinite(radius)?clamp(radius,45,550):125;
  const result={center:p.slice(),radius:r,roads:[],buildings:[],surfaces:[],markers:[]};
  for(const {type,data} of nearby(p,r))result[type].push(data);
  return result;
}
export function nearestStreet(p){
  let nearest='',best=65*65;
  for(const {type,data} of nearby(p,65)){
    if(type!=='roads'||!data.name)continue;
    for(let i=1;i<data.points.length;i++){
      const a=data.points[i-1],b=data.points[i],dx=b[0]-a[0],dz=b[1]-a[1];
      const t=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
      const d=(p[0]-a[0]-t*dx)**2+(p[1]-a[1]-t*dz)**2;
      if(d<best){best=d;nearest=data.name;}
    }
  }
  return nearest;
}

// The walk selector uses two surveyed coordinate frames. Keep the caption,
// position and aim together by ID, even where two views share a caption.
export function campusViews(stops,options){
  const views=[null];
  for(let i=1;i<options.length;i++){
    const id=Number(options[i].value),point=id<55?gardenPoint:campusPoint;
    const [x,z,u,v,pitch]=stops[id];
    const name=options[i].text.replace(/^\d+\s+/,'');
    views[id]={name,pos:point(x,z),center:point(u,v),pitch:pitch*Math.PI/180};
  }
  return views;
}

function footprintDistance(p,rings){
  if(inside(p,rings[0])&&!rings.slice(1).some(r=>inside(p,r)))return 0;
  let best=Infinity;
  for(const ring of rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[j],b=ring[i],dx=b[0]-a[0],dz=b[1]-a[1],x=p[0]-a[0],z=p[1]-a[1];
    const t=clamp((x*dx+z*dz)/(dx*dx+dz*dz||1),0,1);
    best=Math.min(best,(x-t*dx)**2+(z-t*dz)**2);
  }
  return Math.sqrt(best);
}

// Large buildings can span an entire block. A doorway across the block
// should not make a pond on the next street appear closer than this wall.
export function districtLookup(landmarks,featured){
  const districts=[...landmarks].filter(([id,v])=>!v.kind&&v.center&&id&&!/^\d+$/.test(id))
    .map(([id,v])=>[v.name??id,v]);
  const known=new Set(districts.map(([name])=>name));
  return (p,previous='',roofOnly=false)=>{
    let title='',best=44;
    function consider(name,d){
      const score=d-(featured.has(name)?8:0)-(name===previous?6:0);
      if(score<best){best=score;title=name}
    }
    if(!roofOnly)for(const [name,v] of districts)consider(name,Math.min(dist(p,v.center),dist(p,v.pos)));
    const radius=roofOnly?0:24;
    for(const {type,data} of nearby(p,radius)){
      if(type!=='buildings'||!known.has(data.name))continue;
      const d=footprintDistance(p,data.rings);
      if(d<=radius)consider(data.name,d);
    }
    return title;
  };
}

export function mapSelection(p,views,district){
  // A tap on a viewpoint must preserve the chosen subject. For a tap on a
  // roof, use the original polygon, not the road at the safe landing point.
  let title='',best=.8;
  for(let i=1;i<views.length;i++){
    const d=dist(p,views[i].pos);
    if(d<best){best=d;title=views[i].name}
  }
  return title||district(p,'',true);
}
export function searchCatalog(catalog,text='',limit=12){
  const query=lower(text),terms=query.split(' ').filter(Boolean),rows=[];
  for(const [id,target] of catalog){
    const name=target.name??id,normal=lower(name),hay=normal+' '+lower(aliases.get(name)??'');
    if(!terms.every(t=>hay.includes(t)))continue;
    const rank=!query?0:normal===query?0:normal.startsWith(query)?1:hay.includes(query)?2:3;
    rows.push({id,name,kind:target.kind??'building',rank});
  }
  rows.sort((a,b)=>a.rank-b.rank);
  return rows.slice(0,Number.isFinite(limit)?clamp(Math.floor(limit),1,80):12).map(({rank,...row})=>row);
}
export function landingPoint(x,z){
  const p=[x,z];if(!onLand(p))return null;
  if(canWalk(p))return p;
  // A map tap on a roof lands on nearby accessible ground, on any building side.
  for(let radius=2;radius<=42;radius+=2){
    for(let i=0;i<24;i++){
      const angle=i*Math.PI/12,q=[x+Math.cos(angle)*radius,z+Math.sin(angle)*radius];
      if(canWalk(q))return q;
    }
  }
  return null;
}
export function relocate(player,p,lookAt){
  if(!p||!canWalk(p))return false;
  Object.assign(player,{p:p.slice(),speed:0,ride:null,request:false,deck:1,pitch:.03});
  if(lookAt&&dist(p,lookAt)>.1)player.yaw=Math.atan2(lookAt[0]-p[0],lookAt[1]-p[1]);
  return true;
}
