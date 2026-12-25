import {westGrove} from './west-trees.js';
import {ShapeUtils,Vector2} from 'three';
import {rows,uv,line,xy,yaw,tables} from './boulevard-plan.js';

const ink='#293238',pale='#e7e5d8',steel='#a7b0ac',maple='#be8854',glow='#fff2cb';
const clear='#82a7b2';
export function facade(g,r,y){
  const P=(x,h,d)=>{const [u,v]=r.at(x,d);return [u,y+h,v]};
  const block=(x,h,d,w,t,k,color,mat='metal')=>g.box(P(x,h,d),[w,t,k],color,mat,r.angle);
  const panel=(l,a,b,t,d,color,mat='metal')=>g.quad([P(l,b,d),P(a,b,d),P(a,t,d),P(l,t,d)],color,mat);
  const sign=(txt,x,h,d,w,t,bg,fg='#fff')=>g.sign(txt,P(x,h,d),w,t,r.angle,fg,bg);
  const bar=(a,b,k,color,mat='steel')=>g.beam(P(...a),P(...b),k,k,color,mat);
  return {P,block,panel,sign,bar};
}

// Each shop occupies a separate bay. The transom, door, stocked window,
// canopy, projecting blade sign and patio share a single frontage frame.
export function shopRow(g,r){
  const grade=t=>g.ground(...r.at(t,.3))+.12;
  for(const unit of r.units){
    const {start:a,end:b,mid:m,kind:k,label,color}=unit,w=b-a;
    const y=grade(m),{block:B,panel:Q,sign,bar}=facade(g,r,y);
    const pharmacy=k==='pharmacy',dark=k==='pub',food=['food','pizza','coffee','pub','tea'].includes(k);
    const frame=pharmacy||k==='dental'?steel:dark?'#181e21':ink;
    const h=r.id==='VBL10256'?3.32:r.id==='VBL10065'?3.25:4.43;
    const top=h-1.03;
    const depth=k==='lobby'?1.3:2.15;
    B(m,1.65,-1.4,w,5.34,2.88,frame,'concrete');
    Q(a,b,-.45,top,.052,dark?'#374949':'#517078','glass');
    B(m,.052,.14,w,.31,.24,ink);
    if(r.id==='VBL10312'||r.id==='VBL10310')B(m,4.80,-.12,w,.83,.53,steel);
    B(m,top+.51,.15,w,1.04,.22,food?maple:steel,food?'wood':'metal');
    const gap=1.09;
    for(const side of [-1,1]){
      const l=side<0?a+.12:m+gap,u=side<0?m-gap:b-.12,n=Math.max(1,Math.round((u-l)/1.49));
      for(let i=0;i<n;i++){
        const x=l+(u-l)*i/n,X=l+(u-l)*(i+1)/n,t=(x+X)/2;
        B(x,top/2,.18,.075,top,.14,frame);
        Q(x+.04,X-.04,.19,top-.04,.269,clear,'skyglass');
        if((pharmacy||k==='market'||k==='optics'||k==='mobile')&&i%3!==2){
          for(let j=0;j<4;j++){
            B(t,.44+j*.34,.098,X-x-.1,.05,.08,steel);
            for(let s=0;s<6;s++)Q(x+.12+s*(X-x-.17)/6,x+.12+s*(X-x-.17)/6+.09,.48+j*.34,.63+j*.34+(s%3)*.024,.143,[pale,'#b35b4b','#5396a8','#daa64b'][((s+j)*3+i)%4]);
          }
        }else if(food||k==='ice'||k==='smoothie'){
          B(t,.92,.17,X-x-.1,.1,.2,maple,'wood');
          B(t,top-.41,.15,.024,.72,.024,ink);
          B(t,top-.84,.175,.33,.22,.16,'#d49242');
          B(t,top-.99,.175,.28,.07,.17,glow,'light');
          if(i%2)B(t,.64,.186,.53,.38,.12,color);
        }
      }
      const x=m+side*.515;
      Q(x-.475,x+.475,.12,2.55,.14,'#324955','darkglass');
      for(const d of [-.50,.50])B(x+d,1.27,.242,.07,2.55,.124,frame);
      for(const ht of [.16,2.54])B(x,ht,.239,1.02,.103,.14,frame);
      B(m+side*.192,1.28,.346,.038,.76,.059,pale);
      B(m+side*.192,1.28,.29,.06,.04,.11,pale);
      B(x,1.58,.212,.29,.17,.025,'#eee5cd');
    }
    B(m,top-.03,.247,w,.096,.125,frame);
    for(const x of [a+.085,b-.085])B(x,h/2,.28,.17,h+.07,.39,pharmacy?steel:ink);
    const canopy=h-.15;
    if(pharmacy){
      const step=w/4
      for(let j=0;j<4;j++){
        const x=a+step*(j+.5)
        B(x-step/2,2.71,.33,.79,5.52,.96,'#c8c9c3','stone')
        for(let k=0;k<6;k++)B(x,3.51+k*.126,.312,step-.68,.067,.096,'#485150')
        for(let k=-2;k<=2;k++){
          const t=x+k*(step-.76)/4
          for(let v=0;v<5;v++){
            const pt=q=>[t,4.37+.27*Math.sin(q*Math.PI),.28+q*2.03]
            bar(pt(v/5),pt((v+1)/5),.116,'#d9dfde')
          }
        }
        B(x,4.59,1.34,step-.7,.045,1.96,clear,'poolglass')
        if(j!==0||w>17){
          B(x,3.574,.59,3.72,.82,.21,'#be2739')
          sign('SHOPPERS',x,3.69,.708,3.3,.48,'#be2739')
          sign('on campus',x+.28,3.361,.708,1.7,.245,'#be2739')
        }
      }
      continue
    }
    B(m,canopy,depth/2,w,.09,depth,clear,'poolglass');
    B(m,canopy,depth,w,.132,.106,frame);
    for(let x=a+.2;x<b;x+=2.23){
      B(x,canopy-.065,depth/2,.074,.124,depth,frame);
      bar([x,canopy,depth-.13],[x,h+.59,.11],.031,steel);
    }
    B(m,canopy-.117,depth*.76,w-.25,.053,.086,glow,'light');
    const sw=Math.min(w-.52,pharmacy?11:Math.max(3.4,label.length*.39));
    B(m,top+.41,.363,sw+.13,.856,.22,color);
    sign(label,m,top+.41,.48,sw,.784,color);
    if(k!=='blank'&&k!=='lobby'){
      const x=a+.64;
      B(x,canopy-.55,1.55,.118,.836,1.22,color);
      for(const s of [-1,1])g.sign(pharmacy?'SHOPPERS':label.split(' ')[0],facade(g,r,y).P(x+s*.067,canopy-.55,1.55),1.15,.69,r.angle+s*Math.PI/2,pale,color);
      sign(k==='pharmacy'?'Pharmacy':k==='bank'?'ATM':k==='dental'?'DENTAL':k==='optics'?'EYE CARE':k==='coffee'?'COFFEE':k==='mobile'?'MOBILITY':'WELCOME',b-1.46,1.95,.305,1.7,.36,color);
    }
    if(k==='bank'){
      B(a+1.28,1.22,.365,1.45,2.37,.39,color);
      B(a+1.28,1.34,.61,.83,.96,.14,ink);
      B(a+1.28,1.44,.69,.56,.4,.03,clear,'light');
    }
    for(const t of tables(unit)){
      const {block:D}=facade(g,r,g.ground(...r.at(t,2.74))+.07);
      D(t,.76,2.74,.83,.07,.78,dark?maple:pale,'wood');
      D(t,.38,2.74,.091,.76,.091,ink);D(t,.061,2.74,.51,.06,.54,ink);
      for(const s of [-1,1]){
        const c=k==='coffee'?'#138e94':color;
        D(t+s*.77,.46,2.74,.43,.068,.47,c);
        D(t+s*.97,.73,2.74,.062,.39,.46,c);
        for(const q of [-1,1])D(t+s*.79,.23,2.74+q*.19,.36,.46,.046,ink);
      }
    }
  }
}

const palette={
  VBL10070:[5,'#bec2bf','#e0e3e1','#758c9b'],
  VBL10356:[6,'#e2dfd6','#f3efe6','#728894'],
  VBL10232:[6,'#dededa','#ebece8','#607786'],
  VBL10442:[6,'#d4d8d5','#e4e5df','#7295a1'],
  VBL10444:[6,'#93887a','#d1cfbf','#597a87']
};
export function avenueBuilding(g,b){
  const id=b[6],p=b[3][0],top=g.base+b[1];
  if(westBuilders[id])return westBuilders[id](g,b)
  if(id==='VBL10278')return davidLam(g,b)
  if(['VBL10359','VBL10252','VBL10411','VBL10216'].includes(id)||(id==='VBL10328'&&p.length===54))return campusWing(g,b)
  if(id==='VBL10328')return chemistry(g,b)
  if(id==='VBL10327')return physics(g,b)
  if(id==='VBL10266')return wesbrook(g,b)
  const [floors,wall,trim,pane]=palette[id],home=id==='VBL10232'||id==='VBL10356',health=id==='VBL10442',shrum=id==='VBL10444';
  const roof=p.map(q=>new Vector2(...q));
  for(const tri of ShapeUtils.triangulateShape(roof,[]))g.tri(tri.map(i=>[p[i][0],top,p[i][1]]),'#8d9291','concrete');
  const podium=g.base+(health?6.55:home?4.94:5.29);
  for(let i=0;i<p.length;i++){
    const r=line(uv(p[i]),uv(p[(i+1)%p.length])),w=r.L;
    const {block:B,panel:Q}=facade(g,r,0);
    const base=Math.min(g.ground(...p[i]),g.ground(...p[(i+1)%p.length]))-.35;
    Q(0,w,base,top,0,wall,'concrete');
    B(w/2,top+.14,0,w+.06,.28,.49,trim);
    if(w<2)continue;
    const count=Math.max(1,Math.round(w/(health?1.7:home?3.49:2.6))),pitch=w/count;
    B(w/2,podium-.19,.18,w,.41,.51,trim,'stone');
    let shop=(id==='VBL10356'&&i===12)||(id==='VBL10232'&&[8,9,10].includes(i))||(id==='VBL10070'&&i>=13&&i<=25)||(shrum&&i===7);
    if(w>4&&(home||health||shrum||id==='VBL10070')){
      streetWall(g,r,id,i,base,podium,top,shop)
      continue
    }
    for(let j=0;j<count;j++){
      const a=j*pitch,x=a+pitch/2;
      if(!shop||shrum&&j>=5){
        Q(a+.033,a+pitch-.033,base+.19,podium-.39,.04,pane,'darkglass');
        B(a,(base+podium)/2,.065,.11,podium-base,.17,health?maple:ink);
      }
      if(health&&j%3===1){
        B(a,(base+podium)/2,.32,.43,podium-base,.58,maple,'wood');
        B(a,podium-.24,1.06,.33,.42,2.4,maple,'wood');
      }
      for(let f=1;f<floors;f++){
        const rise=(top-podium)/(floors-1),h=podium+(f-1)*rise;
        const opaque=home&&(j+Math.floor(f/3)+2*i)%5===0;
        const edge=home?.194:health?.048:.145;
        if(opaque){
          Q(a+.04,a+pitch-.04,h,h+rise,.08,j%2?trim:wall);
          continue;
        }
        Q(a+edge,a+pitch-edge,h+.32,h+rise-.2,.068,(j+3*f)%7===1?'#809195':pane,(j+f*5)%13?'glass':'warmglass');
        B(a,h+rise/2,.13,health?.085:.14,rise,.26,health||shrum?trim:ink);
        if(!health)B(x,h+rise/2,.12,.069,rise-.37,.11,ink);
        if(home&&j%4===1&&w>12){
          B(x,h+.01,.63,pitch-.09,.19,1.45,trim,'concrete');
          Q(a+.09,a+pitch-.09,h+.11,h+1.09,1.29,clear,'skyglass');
          B(x,h+1.095,1.29,pitch-.1,.053,.066,steel);
          for(const s of [-1,1])B(x+s*(pitch*.5-.08),h+.565,1.29,.063,1.03,.063,steel);
        }
        if(health&&j%3!==0)B(a+.18,h+rise/2,.25,.078,rise,.57,pale);
      }
    }
    for(let f=1;f<floors;f++){
      const h=podium+f*(top-podium)/(floors-1);
      B(w/2,h-.073,.16,w,.25,health?.75:.48,home&&f!==floors-1?wall:trim,'concrete');
    }
    if(health&&w>15){
      B(w/2,podium-.48,1.22,w,.23,2.75,maple,'wood');
      B(w/2,podium-.42,2.55,w,.35,.2,trim);
    }
  }
  for(const r of rows)if(r.id===id)shopRow(g,r);
  if(id==='VBL10070'){
    shopRow(g,{...line([74.2,222.3],[74.2,207.5]),id,units:[{start:.1,end:14.7,mid:7.4,kind:'pharmacy',color:'#be2739',label:'SHOPPERS'}]})
  }
  if(id==='VBL10356'){
    const r=line([21.34,151.24],[23.99,140.55])
    const {block:B,panel:Q,sign}=facade(g,r,g.ground(...r.at(2.5))+.09)
    Q(.03,7,0,6.98,.45,'#283d45','darkglass')
    for(let j=0;j<6;j++)B(.05+j*1.38,3.48,.59,.114,6.97,.28,'#69767b')
    B(3.5,6.73,.88,7.2,.16,2.32,steel)
    B(3.57,4.72,.639,4.35,.94,.18,'#1c3f59')
    sign('JJ Bean',3.57,4.72,.738,4.31,.88,'#1c3f59','#7ce2ff')
  }
  if(health){
    const r=line(uv(p[8]),uv(p[9])),m=r.L/2,y=g.ground(...r.at(m,3))
    const {block:B,panel:Q,sign,bar}=facade(g,r,y)
    Q(0,r.L,-.45,top-y,.93,'#426271','darkglass')
    for(let k=0;k<=7;k++)B(k*r.L/7,(top-y)/2,1.05,.094,top-y,.27,steel)
    for(let k=0;k<=8;k++)B(m,4.3+k*3.3,1.12,r.L,.12,.26,ink)
    for(let i=0;i<4;i++){
      const x=m-2.8+i*1.4
      B(x+.7,1.59,1.27,1.41,3.37,.34,ink)
      Q(x+.08,x+1.32,.08,3.15,1.45,'#729299','glass')
      B(x+(i%2?.21:1.19),1.4,1.52,.043,.94,.11,pale)
    }
    B(m,5.12,3.43,11.72,.38,6.58,maple,'wood')
    for(let i=-7;i<=7;i++)B(m+i*.75,4.78,3.43,.136,.37,6.61,'#956237','wood')
    for(const j of [-1,1])bar([m+j*3.61,0,4.9],[m+j*5.34,4.96,5.2],.42,maple,'wood')
    sign('UBC    MACISAAC HEALTH BUILDING',m,4.96,6.772,11.65,.68,'#20354c')
  }
  if(shrum){
    const r=line([-23.15,178.73],[-76.2,164.48]);
    const x=28;
    const {block:B,sign}=facade(g,r,g.ground(...r.at(x)));
    B(x,3.57,1.33,13,.275,3.2,ink);
    sign('UBC    SCHOOL OF BIOMEDICAL ENGINEERING',x,3.66,2.98,12.92,.58,'#20354c');
    for(const j of [-1,1])B(x+5.7*j,1.78,2.65,.28,3.56,.28,steel);
  }
}
const westBuilders={
  VBL10207:lowerYard,VBL10284:westParkade,VBL10304:swingSpace,VBL10131:kennyWest,VBL10083:continuingEd,
  VBL10139:fireHouse,VBL10386:firstNations,VBL10283:westAnnex,VBL10228:audAnnex,
  VBL10177:liuWest,VBL10371:intHouse,VBL10146:ponderOffice,VBL10343:ponderOffice,
  VBL10344:ponderOffice,VBL10151:ponderOffice,VBL10152:ponderOffice,VBL10153:ponderOffice,
  VBL10310:commonsWest,VBL10311:commonsEast,VBL10312:commonsNorth,
  VBL10095:education,VBL10134:studio,VBL10130:studio,VBL10209:studio,
  VBL10081:jackBell,VBL10468:college
}
export const avenueSites=Object.fromEntries([...Object.keys(palette),...Object.keys(westBuilders),'VBL10327','VBL10266','VBL10328','VBL10359','VBL10252','VBL10411','VBL10216','VBL10278'].map(id=>[id,id==='VBL10278'?[avenueBuilding,lamObstacles,false]:[avenueBuilding,()=>[],true]]));

// The measured street edges include the setbacks between the Strangway wings.
function streetWall(g,r,id,edge,y,base,top,retail){
  const {block:B,panel:Q,bar}=facade(g,r,0),w=r.L
  const clinic=id==='VBL10070',bio=id==='VBL10444',timber=id==='VBL10442',focal=id==='VBL10232'
  const h=top-base,n=clinic?4:5,hh=h/n
  const silver='#c6cfd0',stone='#c7c8c3',chalk='#ebece6'
  const bays=Math.max(1,Math.round(w/(clinic?5.6:timber?5.3:bio?3:3.67))),dx=w/bays
  const connector=clinic&&[19,23].includes(edge)
  if(!retail){
    Q(0,w,y,base,.07,'#54717c','darkglass')
    for(let i=0;i<w;i+=1.68)B(i,(base+y)/2,.14,.10,base-y,.22,ink)
  }
  if(!clinic&&!bio&&!timber){
    B(w/2,top+.25,.51,w+.76,.32,1.72,'#9d623c','wood')
    B(w/2,top+.48,.52,w+.84,.18,1.78,chalk)
  }
  for(let i=0;i<bays;i++){
    const x=i*dx,m=x+dx/2
    if(clinic){
      if(!connector){
        B(x+.29,(top+base)/2,.235,.71,h+.26,.57,stone,'stone')
        for(let k=0;k<2;k++)B(x+.73+k*(dx-1.06),(top+base)/2,.32,.116,h+.16,.47,silver)
      }
      if(edge===13||edge===10||edge===12)B(x+.28,(base+y)/2,.36,.75,base-y,1.02,stone,'stone')
    }
    if(timber)B(x,(top+y)/2,.76,.45,top-y,1.6,maple,'wood')
    if(bio)for(let k=0;k<3;k++)B(x+k*dx/3,(top+base)/2,.45,.139,h,.89,chalk)
    for(let j=0;j<n;j++){
      const floor=base+j*hh
      const veranda=!focal&&!clinic&&!bio&&!timber&&i%7===2
      const a=x+(clinic&&!connector?.69:focal?.042:bio||timber?.035:.36),b=x+dx-(focal?.035:.12)
      const lo=floor+(clinic?1.02:bio||timber?.12:.88),hi=floor+hh-(clinic?.09:focal?.33:.4)
      const color=['#648191','#748b99','#8fa0a9','#576e80'][(i+3*j)%4]
      if(clinic||bio||timber)B(m,(lo+floor)/2,.117,dx,lo-floor,.14,connector?'#333e48':clinic?'#85909b':timber?maple:silver)
      Q(a,b,lo,hi,.205,connector?'#354754':color,'glass')
      const panes=clinic?4:3
      for(let k=0;k<=panes;k++){
        B(a+k*(b-a)/panes,clinic?floor+hh/2:(lo+hi)/2,.258,.074,clinic?hh:hi-lo,.147,clinic?silver:'#66757e')
      }
      B((a+b)/2,lo+.42,.274,b-a,.058,.097,silver)
      if(i%4===j%5&&!bio)Q(a+.03,b-.04,hi-.46,hi,.264,'#b8bab3')
      if(veranda){
        B(m,floor+.2,.72,dx,.22,1.46,chalk,'concrete')
        Q(x,x+dx,floor+.3,floor+1.28,1.43,'#7392a0','skyglass')
        B(m,floor+1.28,1.43,dx,.07,.07,steel)
      }
    }
  }
  if(clinic&&edge===12){
    B(3.2,y+4.8,1.19,6.3,.116,2.6,'#b9d3dc','poolglass')
    for(let k=0;k<6;k++)B(.23+k*1.2,y+4.76,1.24,.125,.152,2.64,silver)
    B(3.2,y+4.13,.65,3.7,.82,.22,'#be2739')
    facade(g,r,0).sign('SHOPPERS',3.2,y+4.23,.775,3.51,.52,'#be2739')
    facade(g,r,0).sign('on campus',3.49,y+3.9,.775,1.88,.22,'#be2739')
  }
  if(bio)for(let j=0;j<13;j++)B(w/2,top-.08-j*.19,.95,w,.112,.23,chalk)
  if(timber&&[6,9].includes(edge)){
    for(let i=0;i<bays;i++){
      for(let j=0;j<4;j++){
        const col=['#a5553c','#c37954','#af6747','#c08765'][(i+j)%4]
        B(i*dx+.31+j*.328,base+h/2,1.84,.21,h,.74,col,'stone')
      }
      B(i*dx+.13,base/2+y/2,1.36,.52,base-y,1.3,maple,'wood')
    }
  }
  if(timber&&edge!==8)for(let j=0;j<6;j++){
    const y=base+j*hh
    B(w/2,y,1.02,w,.37,2.35,'#bd8756','wood')
    B(w/2,y,2.19,w,.2,.07,'#e5dfcd')
    for(let t=.7;t<w;t+=1.31)B(t,y-.23,1.12,.146,.26,2.23,maple,'wood')
  }
  if(focal&&[7,8,11].includes(edge)){
    const len=Math.min(w,edge===8?6.5:12)
    B(len/2,base+h/2,.36,len,h,.53,edge===8?'#384047':'#a25f48')
    for(let j=0;j<n;j++){
      const low=base+hh*j
      Q(.75,len-.77,low+.64,low+hh-.27,.66,'#526777','glass')
      B(len/2,low+.26,.88,len,.15,1.32,chalk)
      Q(.38,len-.38,low+.37,low+1.26,1.51,clear,'skyglass')
    }
    for(const x of [.29,len-.29])B(x,base+h/2,.86,.58,h,1.41,chalk)
  }
}

// Chemical laboratories. A separate upper plant enclosure keeps the lower
// projecting east wing below the mechanical roof line.
function physics(g,b){
  const r=line([-353.7,55.5],[-276,55.5]),y=g.ground(...r.at(32,1))+.1
  const {block:B,panel:Q,bar,sign}=facade(g,r,y)
  const taupe='#a19b8c',chalk='#d2d0c8',sill='#bdbbb1',shadow='#484c4c'
  const shell=(x,w,z,d,top,col)=>B(x,(top-3)/2,z,w,top+3,d,col,'concrete')
  shell(21.6,43.2,-11.36,21.86,18.3,taupe)
  shell(20.5,36,-12,12,21.0,'#99958a')
  shell(57.7,37.6,-20.2,17,19.9,taupe)
  shell(42,7,-12,15,22.3,'#a59e90')
  for(let k=0;k<6;k++){
    const x=3.3+k*6.72
    B(x+3.05,9,.14,1.18,18.55,1.44,taupe,'concrete')
    bar([x+3.05,18.31,.22],[x+3.05,18.84,2.33],.21,chalk)
    for(let j=0;j<4;j++){
      const a=1+j*4.23
      Q(x-2.61,x+2.5,a,a+2.25,-.36,'#586165','darkglass')
      for(let v=-2;v<=2;v++)B(x+v*1.07,a+1.12,-.265,.076,2.23,.13,steel)
      B(x,a+.82,-.24,5.3,.086,.11,steel)
      B(x,a-.18,-.19,5.37,.39,.53,sill,'concrete')
    }
  }
  for(let k=0;k<5;k++){
    const l=42+k*6.72,d=-3.08*k,w=k===4?8.42:6.89
    shell(l+w/2,w,d-6.65,12.5,16.34,'#807f76')
    for(let j=0;j<4;j++){
      const a=j*4.06
      Q(l,l+w,a-.05,a+2.2,d-.36,'#52646c','darkglass')
      for(let v=0;v<6;v++)B(l+v*w/6,a+1,d-.27,.073,2.23,.11,steel)
      B(l+w/2,a+1.32,d-.24,w,.073,.11,steel)
      B(l+w/2,a+3.03,d+.2,w+1.0,1.81,1.48,chalk,'concrete')
      B(l+w+.28,a+3.03,d-1.21,.79,1.81,4.18,chalk,'concrete')
      B(l+w/2,a+2.15,d+.856,w+1.04,.09,.29,sill)
      B(l+w-.08,a+1.05,d,.34,2.31,.53,chalk)
    }
  }
  for(const x of [11,27,51,64])for(let k=0;k<6;k++){
    const u=x+k*.89
    B(u,21.65,-14,.47,5.84,.47,'#bfc5c4','steel')
    B(u,24.52,-14,.52,.17,.51,shadow)
    B(u,22.17,-14,.5,.07,.51,ink)
  }
  B(46,2.18,.54,8.3,.21,2.33,chalk)
  sign('CHEMISTRY  •  PHYSICS',46,2.2,1.72,5.19,.39,'#253b50')
}
function wesbrook(g,b){
  const p=b[3][0],top=g.base+18.45
  for(const t of ShapeUtils.triangulateShape(p.map(v=>new Vector2(...v)),[]))
    g.tri(t.map(i=>[p[i][0],top,p[i][1]]),'#93958b','concrete')
  for(let i=0;i<p.length;i++){
    const r=line(uv(p[i]),uv(p[(i+1)%p.length])),w=r.L
    if(p.length===25&&i===3){
      const y=g.ground(...r.at(9.7,1)),h=top-y
      const {panel:Q,block:B,bar,sign}=facade(g,r,y)
      B(w/2,h/2-.6,0,w,h+1.35,.4,'#c5c8c3','concrete')
      for(let j=0;j<4;j++){
        const f=5.01+j*(h-5.01)/4
        B(w*.604,f-.25,.62,w*.8,.94,1.57,'#d4d6d1','concrete')
        Q(3.6,w,f+.21,f+(h-5.01)/4-.68,.32,'#6b8595','glass')
        for(let k=0;k<13;k++)B(3.69+k*(w-3.69)/12,f+1.49,.41,.095,2.87,.16,steel)
        B(w*.603,f+1.22,.43,w*.793,.087,.16,steel)
      }
      B(1.89,h/2,.84,3.76,h+1.68,1.97,pale,'concrete')
      Q(.47,3.35,.48,h-.3,1.84,'#56747e','glass')
      for(let i=1;i<5;i++)B(1.9,h*i/5,1.91,2.91,.16,.17,pale)
      Q(4.1,w,-.1,4.35,.29,'#415559','darkglass')
      for(let i=0;i<10;i++)B(4.3+i*1.38,2.14,.39,.154,4.47,.21,steel)
      B(9.7,4.44,1.35,9.8,.33,3.05,'#acaca4')
      sign('WESBROOK BUILDING',9.7,4.42,2.904,5.92,.51,'#21354c')
      for(const x of [5.93,13.47]){
        bar([x,1.83,2.21],[x,.99,4.87],.068,steel)
        for(const t of [2.21,4.87])B(x,t<3?1.21:.48,t,.069,1.18,.069,steel)
      }
      continue
    }
    const {panel:Q,block:B}=facade(g,r,top)
    Q(0,w,-24,0,0,'#e4e2d6','concrete')
    B(w/2,-.16,.2,w,.33,.73,'#e8e6df')
    const n=Math.max(1,Math.round(w/4.57)),dx=w/n
    if(w<2.7)continue
    for(let j=0;j<n;j++){
      const a=j*dx
      B(a,-7.03,.21,.39,13.73,.42,'#eeece4','concrete')
      for(let t=0;t<4;t++){
        const f=-4.22*(t+1)
        if(t<3)B(a+dx/2,f+.55,.118,dx,1.3,.16,'#a5987c')
        Q(a+.17,a+dx-.16,f+1.23,f+3.99,.12,'#566b74','glass')
        for(let v=1;v<3;v++)B(a+dx*v/3,f+2.58,.207,.11,2.86,.17,'#e8e6df')
        B(a+dx/2,f+3.16,.22,dx,.08,.125,'#e8e6df')
      }
    }
  }
}

function globe(g,[x,y,z],r){
  const p=(i,j)=>[x+r*Math.cos(i*Math.PI/6)*Math.sin(j*Math.PI/6),y+r*Math.cos(j*Math.PI/6),z+r*Math.sin(i*Math.PI/6)*Math.sin(j*Math.PI/6)]
  for(let i=0;i<12;i++)for(let j=0;j<6;j++){
    const q=[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)]
    if(j===0)g.tri(q.slice(1),glow,'light')
    else if(j===5)g.tri(q.slice(0,3),glow,'light')
    else g.quad(q,glow,'light')
  }
}
function ribbons(g,r,y,h){
  const {block:B,panel:Q}=facade(g,r,y)
  const n=Math.round(r.L/3.62),dx=r.L/n,t=(h-3.58)/3
  B(r.L/2,h/2-1.53,-.13,r.L,h+3.16,.34,'#d2d2ce','concrete')
  for(let j=0;j<n;j++){
    const a=j*dx,x=a+dx/2
    B(a+.08,h/2,.153,.17,h,.22,'#e3e0d9','concrete')
    Q(a+.17,a+dx,1.14,3.12,.122,'#3b4946','darkglass')
    for(let k=0;k<3;k++){
      const z=3.38+k*t
      B(x+.09,z+t*.18,.11,dx-.29,t*.33,.14,'#aaacac')
      Q(a+.19,a+dx-.04,z+.36*t,z+.92*t,.14,'#454f55','darkglass')
      B(x,z+t*.64,.175,.066,t*.56,.1,ink)
      B(x,z+t*.47,.178,dx-.22,.076,.104,ink)
    }
  }
}
function chemistryLink(g,p,y){
  for(const i of [0,1,2])ribbons(g,line(uv(p[i]),uv(p[i+1])),y,16.5)
  // The rear façades meet the downhill lawn below the main entrance level.
  for(let i=0;i<3;i++){
    const wall=line(uv(p[i]),uv(p[i+1]))
    const {block:D}=facade(g,wall,y)
    D(wall.L/2,-.87,.078,wall.L,3.18,.13,'#b3b1aa','concrete')
  }
  const r=line([-402.7,12.75],[-402.7,37.61]),w=r.L
  const {block:B,panel:Q,bar,sign}=facade(g,r,g.ground(...r.at(w/2)))
  B(w/2,6.56,-2.42,w,4.04,4.72,'#c7c8c4','concrete')
  for(const f of [4.45,8.65])B(w/2,f,-2.42,w+.1,.28,5.16,pale,'concrete')
  for(const s of [-1,1]){
    const d=-2.42+s*2.44
    for(let j=0;j<8;j++){
      const a=j*w/8
      B(a,6.55,d,.16,4.02,.24,pale,'concrete')
      for(let k=0;k<3;k++)for(let i=0;i<(k===1?2:3);i++){
        const x=a+.62+i*.86+(k===1?.43:0),z=4.84+k*1.19
        Q(x,x+.185,z,z+1,d+s*.035,'#252832','darkglass')
      }
    }
  }
  for(const a of [5.25,18.7])B(a,1.68,-.75,.33,5.35,.38,pale,'concrete')
  sign('CHEMISTRY',16.48,1.21,4.69,2.22,.72,'#1a3152')
  for(const x of [15.36,17.6])B(x,.78,4.63,.086,1.76,.1,steel)
}

function chemistry(g,b){
  const p=b[3][0],r=line(uv(p[3]),uv(p[0])),w=r.L,y=g.ground(...r.at(27,2))+.09
  const {block:B,panel:Q,sign,bar}=facade(g,r,y)
  const white='#d9d8d1',shade='#252b2c',step='#aea99c'
  chemistryLink(g,p,y)
  // Deep reveal and actual gaps in the three precast screens.
  B(w/2,8.28,-9.55,w-.8,14.5,16.4,'#777774','concrete')
  B(w/2,1.35,-9.1,w-1,6.7,15.55,shade)
  Q(.3,w-.3,0,16,-1.29,'#34434a','darkglass')
  B(w/2,16.65,-9,w+.23,.52,18.8,white,'concrete')
  for(const [x,h,l] of [[14,2,8],[39,3.18,11],[60,1.55,8]]){
    B(x,16.7+h/2,-9,l,h,7,'#bcb9ad','concrete')
    B(x,16.8+h,-9,l+.28,.13,7.21,white)
  }
  for(let j=0;j<3;j++){
    const f=2.4+4.69*j
    B(w/2,f,-.16,w+.24,.47,1.15,white,'concrete')
    for(let k=0;k<3;k++){
      const n=50,dx=w/n
      let prev=0
      for(let i=0;i<n;i++){
        const a=dx*(i+((i%2)===1?.77:.29))+(k===1?.49:0)
        if(a>w-.38||(j===0&&k===0&&a>15&&a<23))continue
        const z=f+.94+1.395*k
        B((prev+a)/2,z,-.07,a-prev,1.399,.56,white,'concrete')
        B(a+.123,z-.665,-.07,.247,.072,.56,white)
        prev=a+.246
      }
      B((w+prev)/2,f+.94+1.395*k,-.07,w-prev,1.397,.56,white,'concrete')
    }
  }
  for(let t=.4;t<w;t+=2.28)if(t<14||t>24)B(t,.78,-.21,.21,3.05,.35,white)
  B(19,2.6,.17,9,3.13,.7,shade)
  B(19,4.1,.65,9,.23,1.36,white)
  for(let x=15.4;x<23;x+=1.22){
    Q(x,x+1.15,1.03,3.64,.57,'#3f535b','glass')
    B(x,2.4,.63,.1,2.7,.12,steel)
    B(x+.9,2.2,.68,.058,.55,.13,white)
  }
  B(19,.51,1.42,9,1.08,1.9,step,'concrete')
  for(let i=0;i<7;i++)B(19,.472-i*.091,2.53+i*.39,9,.98-i*.116,.4,step,'concrete')
  for(const x of [14.59,19,23.41]){
    bar([x,2,2.31],[x,1,5.14],.065,ink)
    for(const z of [2.31,5.14])B(x,z===2.31?1.47:.49,z,.058,1.07,.058,ink)
  }
  sign('CHEMISTRY',19,3.8,.73,3.8,.39,ink)
}

// Heritage and post-war buildings fitted to the surveyed perimeter.
// Positive d points out of the facade, x runs left to right as seen from the walk.
function campusWing(g,b){
  const id=b[6],p=b[3][0],edges=p.map((v,i)=>line(uv(v),uv(p[(i+1)%p.length])))
  const chem=id==='VBL10328',hen=id==='VBL10359',lsk=id==='VBL10252',geo=id==='VBL10411'
  const wall=chem?'#c7c5c1':hen?'#e4e3dc':lsk?'#bab9af':geo?'#bcbdb9':'#b2ae9d'
  const trim='#e6e3d9',slate='#777870',rock='#a4a097',blue='#143253'
  const top=g.base+(chem?19.95:hen?11.36:lsk?17.66:geo?9.69:9.43)
  for(const t of ShapeUtils.triangulateShape(p.map(a=>new Vector2(...a)),[]))
    g.tri(t.map(i=>[p[i][0],top,p[i][1]]),'#888984','concrete')
  for(const [i,r] of edges.entries()){
    const w=r.L,m=w/2,y=g.ground(...r.at(m,1)),h=top-y
    const {block:B,panel:Q,bar,sign,P}=facade(g,r,y)
    const stone=(x,H,d,W,T,D,c=wall)=>B(x,H,d,W,T,D,c,'stone')
    Q(0,w,-6,h,0,wall,chem?'stone':'concrete')
    B(m,h-.03,0,w+.12,.19,.45,chem?trim:slate)
    if(w<2.3)continue
    if(geo&&[4,8,12].includes(i)){geogWest(g,r,i,y,h);continue}
    if(lsk&&i===10){klinckDock(g,r,y,h);continue}
    // Inset mullions, transoms and drip sill.
    function pane(x,f,width,H,d,n=3,rows=2,frame=trim,glass='#445962'){
      const a=x-width/2
      Q(a,a+width,f,f+H,d,glass,'darkglass')
      for(let j=0;j<=n;j++)B(a+j*width/n,f+H/2,d+.048,j===0||j===n?.108:.081,H,.124,frame)
      for(let j=0;j<=rows;j++)B(x,f+j*H/rows,d+.052,width,.06,.12,frame)
      B(x,f-.064,d+.079,width+.28,.14,.29,chem?trim:lsk?'#7e5948':slate,'stone')
    }
    function entry(x,d,W,name,step=0){
      B(x,1.66+step,d,W,3.39,.36,ink)
      for(const s of [-1,1]){
        pane(x+s*W*.238,step+.03,W*.465,2.97,d+.21,2,1,hen?'#744438':ink,'#33454c')
        B(x+s*.16,step+1.19,d+.36,.041,.68,.06,steel)
        B(x+s*W*.23,step+1.33,d+.33,W*.46,.06,.046,steel)
      }
      sign(name,x,step+3.18,d+.23,W-.23,.375,blue)
    }
    // Stone surround with a shallow segmental head. Radius and rise are independent.
    function arch(x,f,R,rise,d,t){
      const point=j=>[x+R*(j/6-1),f+rise*(1-(j/6-1)**2),d]
      for(let j=0;j<12;j++){
        const a=point(j),b=point(j+1)
        bar(a,b,t,trim,'stone')
        g.tri([P(x,f,d-.07),P(a[0],a[1],d-.07),P(b[0],b[1],d-.07)],'#383532','matte')
      }
    }
    function oak(x,d,f,W){
      const R=W/2
      B(x,f+1.45,d,W+.15,2.95,.22,'#302521','wood')
      for(const s of [-1,1]){
        const c=x+s*(W+.1)/4
        B(c,f+1.38,d+.122,R-.09,2.76,.105,'#75412a','wood')
        for(let j=-1;j<=1;j++){
          const z=c+j*(R-.17)/3
          for(const [a,b,glass] of [[.63,.67,false],[1.66,.87,true],[2.38,.33,true]]){
            B(z,f+a,d+.189,(R-.27)/3,b,.05,glass?'#27211e':'#4e271a',glass?'darkglass':'wood')
            if(!glass)B(z,f+a,d+.22,(R-.42)/3,b-.13,.045,'#895339','wood')
          }
        }
        B(x+s*.235,f+1.1,d+.249,.071,.32,.078,'#c59953','metal')
        stone(x+s*(R+.17),f+1.41,d,.31,2.95,.62,trim)
      }
      stone(x,f+1.44,d+.21,.14,2.88,.22,trim)
      arch(x,f+2.85,R+.24,.62,d+.22,.33)
    }
    function lights(x,f,W,H,d,n){
      Q(x-W/2,x+W/2,f,f+H,d,'#343c41','darkglass')
      for(let j=0;j<=n;j++){
        const a=x+W*(j/n-.5)
        B(a,f+H/2,d+.073,.126,H+.12,.19,'#cdc9c0','stone')
        if(j<n)B(a+W/n/2,f+H/2,d+.028,.023,H,.045,'#777775')
      }
      for(let j=1;j<8;j++)B(x,f+H*j/8,d+.037,W,j===4?.15:.027,j===4?.18:.054,j===4?trim:'#878580')
      for(const a of [f,f+H])stone(x,a,d+.042,W+.31,.16,.32,trim)
    }
    if(chem&&i<=4){
      Q(0,w,-4,h,.035,'#d8d9da','brick')
      B(m,.32,.071,w,2.31,.13,'#bbbcb7','concrete')
      if(i===3){
        sign('Chemistry Building North Wing',4.6,5.15,.115,4.66,.38,'#393938')
        for(let t=.7;t<w;t+=1.1)shrub(g,...uv(r.at(t,1.02)),.83,.8+t%1.02,t*10|0)
        for(const a of [4,10,13]){
          B(a,h+.84,-6,3.9,1.68,4.2,'#babbb5')
          for(let j=0;j<6;j++)B(a,h+.22+j*.22,-3.85,3.74,.057,.11,slate)
          B(a,h+2.23,-5.84,1.12,1.22,1.12,steel)
        }
      }else ribbons(g,r,y,h)
      continue
    }
    if(chem&&[10,12,14].includes(i)){
      const H=h-1,offset=h-21.1
      if(i===12){
        stone(m,h*.5,.39,w,h+1.44,.81,'#c3c0b8')
        stone(m,h+.78,.43,w+.2,.24,1.11,trim)
        for(const s of [-1,1]){
          const a=m+4.44*s
          for(const f of [1.75,7.56])lights(a,f,1.94,3.96,.87,2)
          pane(a,13.85,2.46,1.64,.89,3,1)
          stone(a,15.76,1,2.86,.18,.45,trim)
          stone(m+s*2.62,h/2+.22,.89,1.2,h+1.82,.65)
          B(m+s*6.45,h/2,1,.104,h,.109,'#416861')
          for(const f of [12.11,17.57])B(m+s*6.45,f,1.13,.55,.38,.52,'#507971')
        }
        for(let j=0;j<4;j++)stone(m,4.97+.19*j,1.09+j*.17,2.42+.49*j,.21,.72+.33*j,trim)
        stone(m,11.57,1.62,3.16,11.92,1.78)
        for(const s of [-1,1]){
          const q=t=>[P(m+s*1.56,t,2.51),P(m+s*2.22,t,1.15)]
          g.quad([...q(5.62),...q(17.5).reverse()],wall,'stone')
          for(const [f,H] of [[7.53,4.12],[13.89,1.71]]){
            const p=(z,t)=>P(m+s*(1.56+.66*z),t,2.55-1.36*z)
            g.quad([p(.15,f),p(.85,f),p(.85,f+H),p(.15,f+H)],'#343c41','darkglass')
            g.beam(p(.15,f+H/2),p(.85,f+H/2),.1,.1,trim,'stone')
          }
        }
        lights(m,7.53,2.76,4.12,2.54,3)
        pane(m,13.89,2.64,1.71,2.54,3,1)
        for(const f of [5.82,7.31,12.07,16.09,17.53])stone(m,f,1.83,3.46,.19,1.87,trim)
        stone(m,h-.49,1.39,4.04,3.41,1.42)
        for(let j=-3;j<=3;j++)stone(m+j*.52,h+.43,2.14,.19,.92,.18,trim)
        stone(m,h+1.26,1.41,4.28,.26,1.66,trim)
        oak(m,.99,.57,3.02)
        sign('CHEMISTRY',m,3.88,1.32,.92,.29,'#292622','#ecd5a2')
        for(const s of [-1,1]){
          stone(m+s*2.19,.54,2.29,.51,1.64,2.97)
          bar([m+s*1.94,.93,3.68],[m+s*1.94,1.52,1.52],.053,ink)
          for(const d of [1.52,3.68])bar([m+s*1.94,0,d],[m+s*1.94,d>2?.93:1.52,d],.057,ink)
        }
      }else{
        const side=i===10?1:-1
        const x=t=>side===1?t:w-t
        stone(x(1.9),h/2,.49,3.8,h+1.02,1.14)
        oak(x(1.9),1.17,.32,2.12)
        lights(x(1.9),7.45,1.96,4.08,1.12,2)
        pane(x(1.9),14.22,2.33,1.6,1.13,3,1)
        const dx=(w-3.84)/5
        for(let j=0;j<5;j++){
          const c=x(3.84+dx*(j+.5)),out=j%2===0,D=out?1.27:.05
          if(out){
            stone(c,5.86+offset*.5,.58,dx-.11,13.5+offset,1.28)
            stone(c,12.68+offset,.67,dx+.08,.24,1.56,trim)
          }else{
            for(let k=-3;k<=3;k++)stone(c+k*.51,12.36+offset+(k%2)*.18,.076,.24,.21,.14,rock)
          }
          for(const f of [1.68,7.42])lights(c,f+offset,out?dx-.62:2.18,3.87,D,out?5:3)
          pane(c,13.42+offset,2.02,1.58,.074,3,1,trim,'#353d42')
          arch(c,15+offset,1.1,.32,.19,.16)
        }
        B(x(3.84),H/2,.52,.112,H,.128,'#496a66')
      }
      continue
    }
    if(chem&&[6,7,8,9,15,16,17,18,19,20].includes(i)){
      for(let k=0;k<3;k++)pane(m,1.7+k*5.84,w*.57,k===2?2.03:3.71,.1,3,2)
      continue
    }
    if(hen&&[1,3,5].includes(i)){
      const gray='#818088',cream='#e8e5df'
      function sash(c,z,W,H,d,n){
        Q(c-W/2,c+W/2,z,z+H,d,'#383942','darkglass')
        for(let j=0;j<=n;j++)B(c+W*(j/n-.5),z+H/2,d+.058,.118,H,.174,'#bfbdb9')
        for(const s of [-1,1]){
          const a=c+s*(W/2-W/(2*n))
          for(let k=1;k<5;k++)B(a,z+k*H/5,d+.054,W/n,.048,.069,'#55504c')
          B(a,z+H/2,d+.05,.04,H,.061,ink)
        }
        B(c,z-.07,d+.04,W+.23,.15,.31,gray,'stone')
      }
      if(i===3){
        const dx=(w-.72)/4
        B(m,.79,1.18,14.66,.069,2.29,'#a66451','brick')
        for(let j=0;j<4;j++){
          const c=.36+(j+.5)*dx
          B(c,2.23,.09,1.91,2.94,.2,'#562e27','wood')
          for(const s of [-1,1]){
            Q(c+.47*s-.32,c+.47*s+.32,1.45,3.38,.22,'#332f31','darkglass')
            B(c+s*.12,1.95,.26,.068,.38,.09,steel)
          }
          B(c,5.12,1.11,dx-.61,2.55,2.21,cream,'concrete')
          B(c,6.44,1.19,dx-.56,.15,2.28,cream)
          for(let k=-3;k<=3;k++)B(c+k*.398,6.06,2.23,.106,.52,.151,'#cbc8be')
          sash(c,6.97,dx-.96,3.41,.082,3)
        }
        for(let j=0;j<5;j++){
          const a=.36+j*dx
          stone(a,3.35,1.84,.82,7.87,1.11,gray)
          stone(a,7.31,1.84,.9,.2,1.2,rock)
        }
        for(const s of [-1,1]){
          stone(m+7.58*s,.31,3.27,.51,1.89,2.77,gray)
          B(m+7.58*s,2,4.38,.073,1.87,.073,ink)
          globe(g,P(m+7.58*s,2.99,4.38),.268)
        }
        sign('HENNINGS',w+1.39,1.11,4.83,2.03,.74,blue)
        for(const a of [w+.42,w+2.36])B(a,.72,4.76,.074,1.55,.11,steel)
      }else{
        const c=i===1?w-3.27:3.27
        stone(c,h*.5,.48,6.48,h+1.32,1.11,gray)
        stone(c,h+.66,.5,6.55,.21,1.23,rock)
        B(c,6.16,1.066,3.98,9.61,.16,'#cdcac1','concrete')
        for(const f of [1.81,7.01])sash(c,f,3.85,3.73,1.17,4)
        for(let k=-2;k<=2;k++)stone(c+k*.96,6.31,1.32,.16,9.29,.29,trim)
        arch(c,11.12,2.03,.35,1.29,.33)
        const dx=(w-6.54)/4
        for(let j=0;j<4;j++){
          const a=(i===1?0:6.54)+(j+.5)*dx
          for(const f of [1.9,7.06])sash(a,f,dx*.789,3.37,.081,5)
          B(a+(i===1?-1:1)*dx/2,6.31,.08,1.02,9.88,.21,cream,'concrete')
        }
        stone(m,.36,.14,w,1.95,.35,rock)
      }
      continue
    }
    if(lsk&&[1,3,5,7,9].includes(i)){
      const left=i===1,mid=i===5,dx=w/(left?9:mid?4:i===9?11:1)
      const x0=22.28
      if(left){
        const f=8.43,t=(h-f-.96)/2
        for(let j=0;j<9;j++){
          const a=j*dx,c=a+dx/2
          pane(c,f+t+.34,dx-.31,t-.55,.1,3,3,'#bbbcb4','#565963')
          Q(a+.13,a+dx-.13,f+.44,f+t-.25,.1,'#333c48','darkglass')
          Q(a+.13,a+dx-.13,f+t*.56,f+t-.22,.14,'#313443','metal')
          for(let k=1;k<3;k++)B(a+k*dx/3,f+t*.34+.14,.162,.049,t*.56,.062,ink)
          B(c,f+.41,.16,dx-.28,.086,.24,'#934e3c')
          for(const k of [0,1]){
            if(!k&&j>=6&&j<=8)continue
            const z=k?4.38:.55
            Q(a+.11,a+dx-.11,z,z+3.41,.36,'#313639','darkglass')
            for(const y of [.62,1.38,2.12,2.8])B(c+.67,z+y,.41,1.21,.06,.074,slate)
            B(c+.083,z+1.71,.41,.073,3.42,.11,ink)
          }
          if(j<6||j===8)stone(a,1.61,.51,.38,5.16,1.07,rock)
          stone(a,6.18,.51,.38,4.22,1.07,rock)
          stone(a,(f+h)/2,.13,.27,h-f-.44,.49)
        }
        for(const [z,H,d] of [[4.11,.39,1.03],[8.01,.36,1.19],[8.28,.18,1.07],[8.52,.21,.65]])
          stone(m,z,d/2,w,H,d,rock)
        B(x0,2.18,.19,8.47,4.19,.39,'#242426')
        for(let j=0;j<4;j++){
          const c=x0+(j-1.5)*1.41
          pane(c,.68,1.34,2.94,.44,1,1,ink,'#202629')
          B(c,1.81,.59,1.16,.065,.109,steel)
        }
        for(const [a,b] of [[3.88,.31],[4.11,.18],[4.26,.12]])B(x0,a,2.29,9.21,b,4.65,a<4?'#474843':rock,'concrete')
        for(const s of [-1,1]){
          const c=x0+s*6.95
          stone(c,.68,2.19,5.54,2.63,2.87,'#747472')
          for(const a of [5.12,6.83])bar([x0+s*3.86,0,a],[x0+s*3.86,a>6?.94:1.62,a],.05,ink)
          bar([x0+s*3.86,.94,6.83],[x0+s*3.86,1.62,5.12],.051,ink)
        }
        bar([x0,1.62,5.12],[x0,.94,6.83],.051,ink)
        for(const d of [5.12,6.83])bar([x0,0,d],[x0,d>6?.94:1.62,d],.05,ink)
        sign('6356',x0-4.63,1.62,3.67,.64,.42,'#282b28')
        sign('Leonard S. Klinck Building',x0-8.06,1.48,3.96,3.18,.8,blue)
        for(const a of [-9.66,-6.46])B(x0+a,.94,3.93,.102,1.99,.13,steel)
        stone(12,.12,5.44,10.98,.88,.96,rock)
        B(12,.62,5.44,10.93,.15,.97,'#928271','wood')
      }else{
        const t=(h-3.42)/3
        if(mid){
          stone(m,h+.32,.34,w+.25,1.61,1.11)
          stone(m,h+1.14,.39,w+.44,.18,1.37,trim)
        }
        for(let j=0;j<w/dx-.01;j++){
          const c=(j+.5)*dx
          for(let k=0;k<3;k++)pane(c,2.85+k*t,dx-(mid?.99:.75),t-.94,.15,2,4,k===0?ink:'#b1b0a9',k===0?'#465554':'#676c71')
          stone(c-dx/2,(h+1.89)/2,.32,mid?.54:.3,h-1.85,mid?1.16:.67)
          Q(c-.54,c+.54,.48,.68,.14,ink)
        }
        for(const z of [2.03,2.34])stone(m,z,.23,w+.05,.21,.84,trim)
      }
      continue
    }
    const levels=chem||lsk?4:2,dx=w/Math.max(1,Math.round(w/(geo?5.76:6.19)))
    for(let j=dx/2;j<w;j+=dx){
      for(let k=0;k<levels;k++){
        const f=h-(levels-k)*(chem?4.63:lsk?4.27:4.41)+.19
        pane(j,f,dx*(geo?.79:chem?.62:.68),chem?3.5:2.87,.11,dx>4?4:2,chem?4:3)
      }
    }
    if(!chem&&!hen&&!lsk){
      B(m,h*.45,.03,w,.21,.28,'#9d9988')
      if(w>12){
        const e=geo&&i===17||!geo&&i===15
        if(e){
          stone(m,h*.5+.42,.28,4.64,h+1.22,.82,wall)
          pane(m,h-3.76,2.85,2.77,.74,4,3)
          entry(m,.76,3.47,geo?'GEOGRAPHY':'MATHEMATICS ANNEX')
        }
        for(let k=0;k<2;k++)stone(k?w-1.39:1.39,h+.31,0,2.73,.69,.42,wall)
      }
    }
  }
}

// The polygonal Triple O’s dining room follows the curved north end of the survey.
function davidLam(g,b){
  const p=b[3][0].map(uv),y=g.ground(...xy(-498,-85))+.08
  const {block:B,bar,P}=facade(g,line([0,0],[1,0]),y)
  const brick='#af8e7e',night='#302f31',glass='#395d63',rim='#938376'
  B(-500.73,2,-51.1,29.47,9,33.14,night,'concrete')
  B(-498.8,6.59,-51,33.34,.61,33.33,rim,'concrete')
  B(-498.8,12.68,-51,32.39,12.02,32.31,brick,'brick')
  B(-498.8,18.7,-51,33.7,.22,33.68,rim)
  for(const [a,c] of [[5,6],[8,28],[29,30],[31,32]]){
    const wall=line(p[a],p[c]),{panel:Q,block:D}=facade(g,wall,y),w=wall.L
    const count=Math.max(1,Math.round(w/4.52)),dx=w/count
    const z=a===5?-3.84:.09
    Q(0,w,-2,6.21,z,glass,'darkglass')
    for(let j=0;j<w;j+=1.31){
      D(j,2.45,z+.07,.089,7.55,.16,ink)
      if(a===5&&j>8&&j<19)D(j+.29,2.51,z+.19,.051,.67,.09,steel)
    }
    for(const f of [1.27,4.83])D(w/2,f,z+.06,w,.11,.14,rim)
    if(a===5){
      for(let j=0;j<=5;j++){
        const x=.67+(w-1.34)*j/5
        D(x,2.4,-.47,1.19,8.26,1.39,brick,'brick')
        D(x,.94,-.47,1.21,1.26,1.41,rim,'concrete')
      }
    }
    D(w/2,6.77,-.18,w,.95,.87,brick,'brick')
    for(let k=0;k<3;k++)D(w/2,6.05+.34*k,.21,w,.162,.31,'#b59683','brick')
    for(const f of [7.64,12.81,17.82])D(w/2,f,-.15,w+.13,1.65,.96,brick,'brick')
    for(let j=0;j<count;j++){
      const l=j*dx
      D(l,12.71,-.16,1.14,9.48,.99,brick,'brick')
      for(const f of [8.42,13.48]){
        Q(l+.47,l+dx-.47,f,f+3.59,-.29,glass,'darkglass')
        for(let k=1;k<3;k++)D(l+.5+(dx-1)*k/3,f+1.75,-.21,.072,3.55,.12,night)
        D(l+dx/2,f+3.44,-.04,dx-.99,.22,.59,night)
        D(l+dx/2,f+.06,-.03,dx-.97,.14,.59,rim)
      }
    }
    D(w,12.71,-.16,1.14,9.48,.99,brick,'brick')
  }
  // Barrel-vault skylight over the teaching block.
  for(let j=0;j<18;j++){
    const arc=(k,v)=>[-499+5.33*Math.cos(k*Math.PI/18),18.81+4.93*Math.sin(k*Math.PI/18),v]
    const a=arc(j,-67.7),c=arc(j+1,-67.7)
    g.tri([P(-499,18.8,-67.7),P(...a),P(...c)],clear,'glass')
    g.quad([a,c,arc(j+1,-34.4),arc(j,-34.4)].map(q=>P(...q)),clear,'glass')
    bar(a,c,.29,ink);bar(a,arc(j,-34.4),.12,ink)
    if(j%2===1)bar([a[0],18.81,a[2]],a,.105,ink)
  }
  // Glazed stair lantern on Main Mall.
  B(-494,10.2,-29.58,31.64,22.73,10.28,glass,'darkglass')
  for(let i=0;i<5;i++){
    const wall=line(p[i],p[i+1]),{block:D,panel:Q}=facade(g,wall,y),w=wall.L
    Q(0,w,0,21.68,.08,glass,'darkglass')
    for(let j=0;j<w;j+=1.53)D(j,11,.16,.13,21.66,.21,ink)
    for(let j=0;j<=5;j++)D(w/2,1.62+j*3.93,.2,w+.1,.162,.25,ink)
    g.tri([P(p[i][0],21.68,p[i][1]),P(p[i+1][0],21.68,p[i+1][1]),P(-489,26,-29)],night,'metal')
  }
  const roof=(i,k,h)=>P(-498.8+(p[i][0]+498.8)*k,h,-72.8+(p[i][1]+72.8)*k)
  for(let i=8;i<27;i++){
    const r=line(p[i],p[i+1]),w=r.L
    const {block:D,panel:Q,sign}=facade(g,r,y)
    Q(0,w,-.31,4.74,0,glass,'darkglass')
    D(w/2,4.66,.14,w+.16,.69,.63,night)
    D(w/2,.29,.02,w+.045,.58,.36,rim,'stone')
    for(let j=0;j<w;j+=1.55)D(j,2.45,.088,.1,4.06,.16,ink)
    D(w/2,3.64,.08,w,.105,.19,ink)
    if(i===9||i===12||i===17)sign("Triple O’s",w/2,4.67,.468,Math.min(3.44,w-.11),.59,night,'#fbf4df')
    if(i===10||i===11||i===13){
      Q(0,w,.54,4.26,.15,'#7d9092','glass')
      for(let j=0;j<w;j+=.255)D(j,2.42,.193,.035,3.81,.057,steel)
      for(let j=.54;j<4.3;j+=.25)D(w/2,j,.193,w,.037,.057,steel)
    }
    const a=roof(i,1.035,4.99),c=roof(i+1,1.035,4.99),l=roof(i,.52,7.47),t=roof(i+1,.52,7.47)
    g.quad([a,c,t,l],'#514c4a','metal')
    g.tri([l,t,P(-498.8,9.23,-72.8)],'#86a8ab','glass')
    for(let k=0;k<Math.ceil(w/.66);k++){
      const u=k/Math.ceil(w/.66),mix=(a,b)=>a.map((x,q)=>x+(b[q]-x)*u)
      g.beam(mix(a,c),mix(l,t),.063,.086,ink,'steel')
      g.beam(mix(l,t),P(-498.8,9.23,-72.8),.067,.083,ink,'steel')
    }
  }
  for(const [x,z] of [[-483,-80],[-486,-82.2],[-489,-84.6],[-481.6,-75]]){
    const {block:D}=facade(g,line([x,z],[x+1,z]),g.ground(...xy(x,z)))
    D(0,.78,0,.77,.062,.77,'#bace42');D(0,.39,0,.067,.77,.067,ink)
    for(const s of [-1,1]){
      D(.73*s,.446,0,.4,.044,.43,'#afc838')
      for(const j of [-1,1])D(.89*s,.44,j*.175,.036,.89,.036,steel)
      for(const j of [-1,1])D(.58*s,.23,j*.175,.036,.46,.036,steel)
      for(let i=0;i<3;i++)D(.892*s,.66+.09*i,0,.044,.061,.434,'#bcd43d')
    }
  }
  for(let i=0;i<8;i++){
    const x=-494+i*2.12
    const {block:D,panel:Q}=facade(g,line([x,-86.56],[x+1,-86.56]),g.ground(...xy(x,-86.56)))
    D(1.06,.03,0,2.123,.31,.36,rim,'concrete')
    Q(.03,2.09,.18,1.11,0,clear,'skyglass')
    D(0,.62,0,.06,1.29,.06,ink);D(1.06,1.17,0,2.18,.064,.061,ink)
  }
}

function lamObstacles(b){
  const edge=b[3][0].map(uv), wall=line(edge[5],edge[6])
  const body=b[3][0].slice()
  body.splice(5,2,wall.at(0,-3.82),wall.at(wall.L,-3.82),wall.at(wall.L))
  return [body,...Array.from({length:6},(_,i)=>{
    const a=.67+i*(wall.L-1.34)/5
    return [[-.595,-1.17],[.595,-1.17],[.595,.23],[-.595,.23]].map(([x,z])=>wall.at(a+x,z))
  })]
}

// West of the fountain. Elevations are absolute so the ground can slope
// independently of the raised residential floors and continuous soffits.
function site(g){return facade(g,line([0,0],[1,0]),0)}
function level(g,u,v){return g.ground(...xy(u,v))}
function mass(g,l,r,a,b,y,t,c,m='concrete'){
  site(g).block((l+r)/2,(y+t)/2,(a+b)/2,r-l,t-y,b-a,c,m)
}
function edgesOf(l,r,a,b){
  return [line([r,a],[l,a]),line([l,b],[r,b]),line([r,b],[r,a]),line([l,a],[l,b])]
}
export function shrub(g,u,v,R,H,k=1,y=level(g,u,v)){
  const [x,z]=xy(u,v),seed=u*.34+v*.71+k,n=8
  H*=.94+.10*Math.sin(seed*2.5)
  westGrove.hedge(x,y,z,R,H,k)
  // Recess the solid core beneath the fine foliage. It prevents see-through
  // holes up close and remains as a cheap silhouette beyond the leaf range.
  const ring=(r,h)=>Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n+seed,l=r*R*(1+.068*Math.sin(3*a+seed))
    return [x+Math.cos(a)*l,y+H*(h+.052*Math.cos(3*a+seed)),z+Math.sin(a)*l]
  })
  const base=ring(.67,-.12),mid=ring(.88,.37),top=ring(.62,.76),peak=[x,y+.9*H,z]
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    g.quad([base[i],mid[i],mid[j],base[j]],'#364725','boxwood')
    g.quad([mid[i],top[i],top[j],mid[j]],'#485f2e','boxwood')
    g.tri([top[i],peak,top[j]],'#5b7538','boxwood')
  }
}
function orchard(g,u,v,k){const [x,z]=xy(u,v);westGrove.plant(x,level(g,u,v),z,k)}
function grasses(g,u,v,k){
  const {P}=site(g),h=level(g,u,v)+.05
  for(let i=0;i<13;i++){
    const a=i*2.4+k,c=Math.cos(a),s=Math.sin(a),r=.28+.17*Math.sin(k+i),t=.36+.24*Math.sin(i+k)
    g.tri([P(u-.09*s,h,v+.09*c),P(u+c*r,h+t,v+s*r),P(u+.09*s,h,v-.09*c)],['#b6a86c','#899144','#9fa558','#778033'][i%4],'matte')
  }
}
function entryGlass(g,r,x,y,label,w,depth=2.36){
  const {block:B,panel:Q,sign}=facade(g,r,y)
  Q(x-1.85,x+1.85,-.31,3.15,.075,ink)
  for(let i=0;i<4;i++){
    const a=x-1.8+i*.9
    Q(a+.044,a+.863,0,2.72,.103,i===1||i===2?'#314f55':'#4f7174','warmglass')
    B(a,1.42,.124,.058,2.9,.092,steel)
    B(a+.45,.86,.14,.89,.043,.058,steel)
  }
  B(x+1.8,1.42,.124,.058,2.9,.092,steel)
  B(x,2.76,.14,3.66,.08,.11,steel)
  B(x,2.93,.218,3.84,.25,.39,'#303739')
  B(x,.018,.24,3.83,.054,.41,steel,'steel')
  for(const s of [-1,1]){
    B(x+s*.13,1.24,.213,.042,.66,.074,pale)
    B(x+s*1.9,1.44,.19,.14,3.24,.45,ink)
    Q(x+s*.45-.407,x+s*.45+.407,.048,.182,.133,'#717b7b','steel')
    for(const h of [.96,1.52])B(x+s*.13,h,.157,.037,.037,.108,steel)
    B(x+s*w*.32,2.97,depth*.46,.085,.16,depth*.87,ink)
  }
  B(x,3.15,depth/2-.15,w,.18,depth+.5,'#995936','wood')
  B(x,3.039,depth*.66,Math.min(w*.54,3.62),.053,.18,glow,'light')
  B(x,3.37,depth/2-.15,w+.06,.32,depth+.56,'#414849')
  sign(label,x,3.37,depth+.15,w*.81,.325,'#414849')
}
// Full-height mullions meet the roof and sill and are backed by a solid
// facade. Only the front and two side folds can ever face the street.
function mullion(g,P,x,lo,hi,back,front,width,col){
  const l=x-width/2,r=x+width/2
  g.quad([P(l,lo,front),P(r,lo,front),P(r,hi,front),P(l,hi,front)],col,'metal')
  for(const t of [l,r])
    g.quad([P(t,lo,back),P(t,lo,front),P(t,hi,front),P(t,hi,back)],col,'metal')
}
function curtain(g,r,lo,hi,art=false){
  const {block:B,panel:Q,P}=facade(g,r,0),w=r.L
  const n=Math.max(2,Math.round(w/1.42)),step=w/n
  const floors=art?[lo,92.28,96.78,101.28,hi]:hi-lo>7.75?[lo,hi-3.83,hi]:[lo,hi]
  const accents=['#f6c946','#45a998','#517bb8','#cd5839','#89d0da','#385486','#e7ecde']
  for(let i=0;i<n;i++){
    const x=i*step
    for(let j=1;j<floors.length;j++){
      const y=floors[j-1],t=floors[j]
      Q(x,x+step,y,t,-.17,art?['#597588','#648495','#456271','#63808d'][(j*5+i*7)%4]:['#345356','#42615e','#305053'][(i+j)%3],'glass')
      if(art&&j>1){
        if((3*i+j*5)%7<2)Q(x+.03,x+.33,y+.14,t-.07,-.139,accents[(i+3*j)%7])
        else if((i+2*j)%6===0){
          Q(x+.03,x+.5,y+1.14,t-.24,-.124,ink)
          g.quad([P(x+.08,y+1.19,.39),P(x+.46,y+1.19,.39),P(x+.46,t-.27,-.09),P(x+.08,t-.27,-.09)],'#456476','darkglass')
          g.tri([P(x+.46,t-.27,-.09),P(x+.46,y+1.19,.39),P(x+.46,y+1.19,-.09)],ink,'metal')
        }
      }else if(!art&&i%11===2)Q(x+.05,x+.35,y,t,-.13,'#23765c')
    }
    mullion(g,P,x,lo,hi,-.1855,-.0845,.057,ink)
    if(!art&&i%4===0)B(x+.17,(hi+lo)/2,-.03,.28,hi-lo,.32,'#b4b7ae','concrete')
  }
  for(const t of floors.slice(1)){
    B(w/2,t-.08,-.11,w,.16,.18,ink)
    if(art)B(w/2,t-.72,-.1,w,.043,.17,ink)
  }
}
// Group offsets by floor pairs so the vertical slots step sideways on Oak.
function residence(g,l,r,a,b,datum,levels,kind,faces=[0,1,2,3]){
  const top=datum+levels*3.08,oak=kind==='oak'||kind==='spruce',dark=kind==='cedar'
  const tints=oak?['#e6e5de','#edece5','#dfdfdc','#eae9e4']:dark?['#535459','#626368','#696a6d','#575961']:['#abaeb0','#77797d','#d4d2cb','#969699','#656970','#bfc1be']
  mass(g,l+.24,r-.24,a+.24,b-.24,77,datum,'#263c40')
  mass(g,l-.25,r+.25,a-.25,b+.25,datum-.24,datum,'#965633','wood')
  mass(g,l,r,a,b,datum,top,tints[0],'metal')
  mass(g,l-.05,r+.05,a-.05,b+.05,top,top+.14,'#707579','metal')
  for(const [f,e] of edgesOf(l,r,a,b).entries()){
    if(!faces.includes(f))continue
    const {panel:Q,P}=facade(g,e,0),w=e.L,n=Math.round(w/(oak?3.46:2.97)),dx=w/n
    curtain(g,e,Math.min(...[0,w,w/2].map(x=>g.ground(...e.at(x))))-.7,datum-.23)
    for(let i=0;i<n;i++){
      const x=i*dx,h=i*23+f*7+levels
      for(let j=0;j<levels;j++){
        const z=datum+j*3.08,k=h+Math.floor((j+i%2)/2)*7
        const left=x+(oak?([.54,.12,.39,.13][k%4]):.14+(k%3)*.070)*dx
        const right=left+dx*(oak&&i%9===5&&left-x<dx*.3?.58:oak?.297:.412)
        Q(x+.012,x+dx-.012,z+.013,z+3.067,.049,tints[(h+Math.floor(j/3)*5)%tints.length])
        if(kind==='spruce'&&f===1&&i!==1)continue
        Q(left,right,z,z+3.08,.071,'#45494d')
        Q(left+.059,right-.058,z+.46,z+2.86,.086,['#70878a','#829296','#566975','#667780'][(i*11+j*3+f)%4],'glass')
        Q(left+.239,left+.278,z+.46,z+2.86,.102,ink)
        Q(left+.045,right-.045,z+.92,z+.974,.113,ink)
        // Folded sill and shadow reveal on each metal rainscreen panel.
        Q(left-.016,right+.016,z+.405,z+.465,.145,'#364048')
        g.quad([P(left,z+.47,.11),P(left,z+.46,.22),P(right,z+.46,.22),P(right,z+.47,.11)],'#879194','steel')
        // Fold the lower storeys' metal trim back to the glass. Above these
        // the shader's inner gasket is sufficient from pedestrian eye height.
        if(j<2){
          for(const [inside,outside] of [[left+.059,left],[right-.058,right]])
            g.quad([P(inside,z+.47,.084),P(outside,z+.46,.19),P(outside,z+2.91,.19),P(inside,z+2.86,.084)],'#4b555c','metal')
          g.quad([P(left,z+2.91,.19),P(left+.059,z+2.86,.084),P(right-.058,z+2.86,.084),P(right,z+2.91,.19)],'#394145','metal')
        }
        if(k%5===1)Q(left+.06,left+.233,z+.47,z+.91,.117,'#202f37')
      }
      mullion(g,P,x,datum,top,.0235,.1005,.031,'#686e72')
    }
  }
}
function commonsWest(g,b){
  residence(g,-676.9,-643,113.66,128.19,90.95,6,'maple')
  residence(g,-721.57,-681.7,113.78,128.21,90.95,6,'maple')
  residence(g,-738.78,-724,113.54,156.71,90.95,11,'arbutus')
  for(const [l,r] of [[-681.7,-676.9],[-724,-721.57]]){
    mass(g,l,r,115.54,128.12,80,108.8,'#455760')
    curtain(g,line([r,115.22],[l,115.22]),82,108.7)
  }
  entryGlass(g,line([-643,128.19],[-643,113.65]),10.5,86.34,'MAPLE HOUSE',7.34)
  entryGlass(g,line([-724,113.54],[-739,113.54]),7.5,83.43,'ARBUTUS HOUSE',14.8)
  entryGlass(g,line([-681.7,113.78],[-721,113.78]),12,83.12,'PONDEROSA COMMONS WEST',8.75)
  for(const r of rows)if(r.id===b[6])shopRow(g,r)
  for(let i=0;i<7;i++){
    const x=-687-i*5
    if(i===1||i===2)continue
    const y=level(g,x,106)
    mass(g,x-2.25,x+2.25,105.4,106.65,y-.25,y+.37,'#875139','metal')
    for(let j=-2;j<=2;j++)shrub(g,x+j*.82,106,.63,.72,(i+j+8)%7,y+.33)
    if(i%2===0)orchard(g,x,106,i)
  }
  hoops(g,line([-734.9,111],[-738.8,111]),4)
}
function commonsEast(g){
  const face=line([-622.13,126.68],[-622.13,157.08])
  entryGlass(g,face,19.4,level(g,-622.13,146.08),'SPRUCE HOUSE',6.7)
  paving(g,-628,-622,143.6,148.6,'#d2cbbc')
  hoops(g,line([-624.1,131],[-624.1,140]),8)
  residence(g,-622.13,-607.8,126.68,157.08,93.08,14,'spruce')
  residence(g,-607.79,-588.25,142.3,157.09,93.08,5,'maple',[0,1,2])
  mass(g,-621.92,-579,114,126.67,85,106.02,'#48545c','brick')
  const e=line([-579,113.69],[-622.2,113.69])
  curtain(g,e,86.34,106.06,true)
  curtain(g,line([-622.2,113.7],[-622.2,126.71]),86.4,106.06,true)
  curtain(g,line([-578.74,118.84],[-578.74,113.7]),88.4,106.06,true)
  const {block:B,sign}=facade(g,e,0)
  B(21.6,92.14,.85,43.66,.26,2.52,'#905132','wood')
  B(21.6,92.39,.86,43.72,.29,2.57,ink)
  entryGlass(g,e,39.11,87.23,'6398    UNIVERSITY BLVD',5.68,1.33)
  sign('AUDAIN ART CENTRE',36.73,92.65,2.169,11.21,.63,ink)
  for(let i=0;i<5;i++)orchard(g,-582-i*5.6,107,i)
  for(let i=0;i<10;i++)grasses(g,-586-i*1.1,107.68,i)
}
function commonsNorth(g,b){
  westWalk(g)
  residence(g,-710.29,-641.86,54.61,69.05,90.56,6,'oak')
  residence(g,-724.57,-710.3,54.59,68.48,90.56,4,'oak',[0,1])
  residence(g,-739.2,-724.58,29.43,68.56,90.56,6,'oak')
  residence(g,-739.26,-664.78,14.51,29.42,90.56,14,'cedar')
  entryGlass(g,line([-739.2,68.56],[-724.58,68.56]),7.2,82.67,'OAK HOUSE',9.25)
  entryGlass(g,line([-710,69.05],[-642,69.05]),15,83.85,'PONDEROSA COMMONS NORTH',8)
  for(const r of rows)if(r.id===b[6])shopRow(g,r)
  oakGarden(g)
  alcove(g)
}
function hoops(g,r,count){
  for(let i=0;i<count;i++){
    const x=(i+.5)*r.L/count,{bar}=facade(g,r,g.ground(...r.at(x)))
    let a=[x-.34,-.08,0]
    for(let j=0;j<=8;j++){
      const b=[x-.34*Math.cos(j*Math.PI/8),.56+.34*Math.sin(j*Math.PI/8),0]
      bar(a,b,.059,'#b7bcba');a=b
    }
    bar(a,[x+.34,-.08,0],.059,'#b7bcba')
  }
}
function paving(g,l,r,a,b,c,m='pavers',offset=.087){
  const p=(x,z)=>[xy(x,z)[0],level(g,x,z)+offset,xy(x,z)[1]]
  for(let x=l;x<r-.001;x+=2)for(let z=a;z<b-.001;z+=2){
    const X=Math.min(x+2,r),Z=Math.min(z+2,b)
    g.quad([p(x,z),p(x,Z),p(X,Z),p(X,z)],c,m)
  }
}
function oakGarden(g){
  const {block:B,P}=site(g)
  paving(g,-739.9,-725,75,88.8,'#898d6f','turf',.11)
  paving(g,-733.32,-730.68,73,93.21,'#d5cfc0','pavers',.158)
  for(let i=0;i<19;i++)for(let j=0;j<17;j++){
    const x=-739.48+i*.738+.17*(j%2),z=75.5+j*.76
    if(Math.abs(x+732)<1.67)continue
    const points=[[-.34,-.31],[-.37,.25],[.25,.37],[.34,-.28]].map(([u,v],k)=>{
      const X=x+u+.069*Math.sin(i*17+j*3+k),Z=z+v+.043*Math.sin(j+i*k)
      return P(X,level(g,X,Z)+.144,Z)
    })
    g.quad(points,['#aea997','#c5c0b1','#93927f','#b6b5aa'][(i+3*j)%4],'stone')
  }
  for(const x of [-736,-730])for(const z of [79,85]){
    const y=level(g,x,z)
    B(x,y+.18,z,2.14,.51,2.14,ink,'concrete')
    for(const s of [-1,1]){
      B(x+s*1.03,y+.54,z,.8,.33,2.86,'#a39c8e','concrete')
      B(x,y+.54,z+s*1.03,1.26,.33,.8,'#aca99e','concrete')
    }
    orchard(g,x,z,Math.round(z+x+700)%7)
  }
  for(let j=0;j<7;j++){
    const z=77+j*2
    B(-740.6,level(g,-740.6,z),z,.49,1.07,2,'#c2c0ae','concrete')
  }
  paving(g,-697,-682,76,92,'#d8d2c1','pavers',.13)
  for(const x of [-692,-687])for(const z of [85,89]){
    const y=level(g,x,z)
    B(x,y+.22,z,1.93,.48,1.45,'#706f68','concrete')
    B(x,y+.52,z,2.54,.31,2.11,'#afa998','concrete')
    for(let i=-4;i<=4;i++)B(x+i*.272,y+.677,z,.26,.018,2.09,'#9f907c','wood')
  }
  const y=level(g,-690,81)
  B(-690,y+.91,81,12.11,2.27,.46,'#b6b4a6','concrete')
  B(-690,y+1.18,81.24,11.62,1.52,.066,'#666c6c')
  const {bar}=site(g)
  for(let i=0;i<26;i++)for(let j=0;j<3;j++)for(let k=0;k<4;k++){
    const u=-695.49+i*.432,h=y+.6+j*.439
    bar([u+.14*Math.sin(k+i),h+.1*k,81.29],[u+.13*Math.cos(k+j),h+.097*k+.086,81.29],.017,'#b9b8a8')
  }
  for(let j=0;j<52;j++){
    grasses(g,-724+j*.45,90+1.83*Math.sin(j*.12),j)
    if(j%2===0)shrub(g,-724+j*.46,85+2*Math.cos(j*.24),1.2,.66+.3*Math.sin(j),j)
    if(j<34)grasses(g,-697+j*.41,92.1+.19*Math.sin(j),j)
    if(j<25)grasses(g,-740+j*.47,89.23+.18*Math.cos(j),j)
  }
  for(const x of [-698,-681,-716,-706,-676])orchard(g,x,79,3)
  const Y=level(g,-651,88.8)
  B(-651,Y+.55,88.8,9.1,1.65,1.29,'#dc880c')
  for(const s of [-1,1])B(-651+s*2.28,Y+2.49,88.8,1.66,2.32,1.06,'#ffbf0d')
}
function studio(g,b){
  const [id,p]=[b[6],b[3][0]],south=id==='VBL10209',tiny=south&&p.length===4
  const l=south?(tiny?-576.91:-583.45):id==='VBL10134'?-599.57:-578.26
  const r=south?-558.56:id==='VBL10134'?-583.89:-558.94
  const a=south?(tiny?148.5:131.4):8.53,z=south?(tiny?155.76:146.95):id==='VBL10134'?66.49:68.8
  const wall=south?'#354d49':id==='VBL10134'?'#4f5946':'#556454',roof='#454942',trim='#d4d2bb'
  const y=level(g,(l+r)/2,south?a:z),h=y+(tiny?4.4:6.74),peak=h+(tiny?1.67:3.52),w=r-l
  mass(g,l,r,a,z,y-4,h,wall,'wood')
  for(const [f,e] of edgesOf(l,r,a,z).entries()){
    const {P,block:B,panel:Q,sign,bar}=facade(g,e,0)
    if(f<2){
      g.tri([P(0,h,0),P(w,h,0),P(w/2,peak,0)],wall,'wood')
      for(const s of [-1,1]){
        const t=w/2+s*(w*.5-.22)
        bar([t,h,.05],[w/2,peak,.05],.21,trim)
        g.tri([P(w/2+s*.26,h+.12,.038),P(t-s*1.62,h+.12,.038),P(w/2+s*.26,peak-.74,.038)],'#aeaf91','wood')
        for(const m of [w/2+s*w*.228,w/2+s*w*.378])studioPane(m,y+1.27,2.24,2.41)
      }
      B(w/2,y+1.34,.043,2.42,3.55,.15,trim)
      B(w/2,y+1.36,.131,.04,3,.036,ink)
      studioPane(w/2,y+3.23,2.44,.7)
      if(!tiny&&f===(south?0:1))sign(south?'THEATRE AND FILM':id==='VBL10134'?'B.C. BINNING STUDIOS':'DOROTHY SOMERSET STUDIOS',w/2,y+4.45,.16,3.33,.44,'#223431')
    }else{
      for(let x=2.31;x<e.L-1.5;x+=4.5)studioPane(x,y+1.29,2.87,2.52)
      const d=w/2
      g.quad([P(-.16,h,.29),P(e.L+.16,h,.29),P(e.L+.16,peak,-d),P(-.16,peak,-d)],roof,'metal')
    }
    function studioPane(x,f,W,H){
      Q(x-W/2,x+W/2,f,f+H,.102,'#31444b','darkglass')
      for(let i=0;i<=5;i++)B(x-W/2+W*i/5,f+H/2,.153,.055,H,.092,trim)
      for(let i=0;i<=4;i++)B(x,f+H*i/4,.154,W,.054,.091,trim)
    }
  }
}
function jackBell(g,b){
  const p=b[3][0],top=g.base+13.66
  for(const t of ShapeUtils.triangulateShape(p.map(q=>new Vector2(...q)),[]))g.tri(t.map(i=>[p[i][0],top,p[i][1]]),'#9d9482','metal')
  for(const [i,a] of p.entries()){
    const e=line(uv(a),uv(p[(i+1)%p.length])),w=e.L,{panel:Q,block:B}=facade(g,e,top-13.66)
    Q(0,w,-6,13.66,0,'#b7ab96','concrete')
    B(w/2,13.66,0,w,.17,.33,'#615e53')
    if(w<3)continue
    const n=Math.round(w/3.36),d=w/n
    for(let j=0;j<3;j++)for(let k=0;k<n;k++){
      const x=(k+.5)*d,h=j*4+1.36
      Q(x-d*.34,x+d*.34,h,h+2.31,.04,'#566065','glass')
      for(let t=-1;t<=1;t++)B(x+t*d*.166,h+1.16,.089,.071,2.32,.125,ink)
      B(x,h+1.83,.089,.68*d,.073,.11,ink)
    }
    if(i===11||i===12){
      entryGlass(g,e,w/2,g.ground(...e.at(w/2))+.08,'JACK BELL BUILDING',w-.4,1.56)
      for(const s of [-1,1])B(w/2+s*(w/2-.68),1.55,1,1,6.63,1.17,'#b7ab96','concrete')
    }
  }
}
function education(g){
  const {block:B,bar,P}=site(g),white='#e1e3df',silver='#929b9e',frame='#6a767e'
  function wing(l,r,a,b,y,t,n,braced=false){
    mass(g,l,r,a,b,y-3,t,braced?'#a7adae':white,'metal')
    mass(g,l-.16,r+.16,a-.16,b+.16,t,t+.29,'#c8ccc9','metal')
    for(const [j,e] of edgesOf(l,r,a,b).entries()){
      const {block:F,panel:Q,bar:rail}=facade(g,e,0),w=e.L,m=Math.round(w/4.4),dx=w/m,h=(t-y)/n
      for(let i=0;i<m;i++){
        const x=i*dx
        for(let k=0;k<n;k++){
          const z=y+h*k,L=z+h*.32,T=z+h*.83
          Q(x+.115,x+dx-.115,L,T,.06,braced?'#4a6067':k?'#95a4a5':'#465a5b',braced?'darkglass':'glass')
          F(x+dx/2,(L+T)/2,.11,.069,T-L,.13,white)
          F(x+dx/2,L+.39,.13,dx-.22,.076,.116,white)
          F(x+dx/2,z+.16,.08,dx,.18,.19,braced?silver:white)
        }
        F(x+.053,(y+t)/2,.12,.21,t-y,.34,braced?silver:white)
      }
      if(braced&&(j===0||j===2||j===1)){
        const count=Math.max(1,Math.round(w/16)),s=w/count
        for(let i=0;i<count;i++){
          const x=i*s
          for(const d of [-1,1]){
            rail([x+s*.5,y,.41],[x+s*(.5+d*.5),y+2*h,.41],.255,frame)
            rail([x+s*(.5+d*.5),y+2*h,.41],[x+s*.5,t,.41],.255,frame)
          }
          F(x+s*.5,(y+t)/2,.4,.255,t-y,.255,frame)
        }
      }
    }
  }
  wing(-550,-485.85,113.08,136.01,93.22,109.18,4,true)
  wing(-485.84,-482.17,119.01,126.13,93.32,109.2,4,true)
  wing(-515.16,-488.61,145,194.02,94.41,107.15,3)
  wing(-519.2,-473.32,203,215.89,95.02,105.09,2)
  wing(-503.8,-496.84,194.01,202.99,94.95,104.44,2)
  const back=[[-515,163],[-523,161],[-521,149],[-536,145],[-550,149],[-550,165],[-548,174],[-551,180],[-546,180],[-545,192],[-536,194],[-527,192],[-522,173],[-524,170],[-515,170]]
  for(const t of ShapeUtils.triangulateShape(back.map(a=>new Vector2(...a)),[]))
    g.tri(t.map(i=>P(back[i][0],104.26,back[i][1])),'#aeb0ae','concrete')
  for(const [i,a] of back.entries()){
    const e=line(a,back[(i+1)%back.length])
    facade(g,e,0).panel(0,e.L,91,104.26,0,'#bcbbb4','brick')
  }
  mass(g,-504,-493.52,136,145,92,106.98,'#304952')
  const atrium=line([-493.2,145],[-493.2,136])
  curtain(g,atrium,93.82,106.98)
  const {panel:Q,block:F}=facade(g,atrium,0)
  for(let i=0;i<3;i++){
    Q(0,9,95.37+i*3.87,98.95+i*3.87,.019,'#387578','glass')
    F(4.5,95.14+i*3.87,.08,9,.28,.2,white)
  }
  for(let i=0;i<=6;i++)F(i*1.5,101,.09,.085,12,.15,white)
  entryGlass(g,atrium,4,94.4,'EDUCATION',5.1,1.26)
  mass(g,-488.54,-471.77,155.75,171.24,92,99.95,'#d8d7d3','brick')
  mass(g,-488.65,-471.65,155.6,171.36,99.85,100.26,silver,'metal')
  const relief=facade(g,line([-471.7,155.68],[-488.54,155.68]),96.89)
  for(let i=0;i<3;i++)for(let k=0;k<16;k++){
    const a=k*.22+i*1.35,x=4.25+i*3.48
    relief.bar([x,0,.22],[x+1.32*Math.cos(a),1.49*Math.sin(a),.38+Math.sin(3*a)*.18],.151,['#314a47','#637168','#43504e'][i])
  }
  const lib=line([-471.72,171],[-471.72,155.8])
  facade(g,lib,97.4).sign('Neville Scarfe Building',5.26,.38,.13,4.22,.36,'#323732')
  wing(-485.5,-471.29,177.02,192.07,94.42,99.7,1)
  mass(g,-489.01,-485.49,182,188,93,99.54,frame)
  const ribbon=line([-471.24,192.1],[-471.24,177.02])
  const band=facade(g,ribbon,0)
  band.panel(0,15.08,95.69,98.63,.26,'#2f4a49','darkglass')
  for(let i=0;i<=12;i++)band.block(i*1.257,97.15,.31,i%4?.067:.17,3,.14,'#bdc3be')
  band.block(7.54,96.46,.34,15.09,.092,.15,'#bdc3be')
  band.block(7.54,98.84,.48,15.36,.25,1.14,silver)
  for(const z of [162,168,181,187])hoops(g,line([-465.9,z+2.75],[-465.9,z-2.75]),6)
  for(let i=0;i<14;i++){
    shrub(g,-470,156.5+i*1.04,.91,1.38,i)
    shrub(g,-469.71,177.72+i*1.04,.8,.92,i)
  }
  for(let i=0;i<15;i++)for(let j=0;j<3;j++){
    if((i*3+j)%11===1)continue
    shrub(g,-485.15,132.13+j*1.29+.26*Math.cos(i),.95,1.86,i+j,93.9+i*.925)
  }
  paving(g,-488.6,-466,138,155.55,'#b3afa5')
  paving(g,-493.14,-488.6,136.4,145,'#b3afa5')
  const doors=line([-488.34,154.5],[-488.34,145])
  entryGlass(g,doors,3.98,95.24,'2125   MAIN MALL',6.97,1.68)
  B(-484.75,98.49,146.3,8.34,.21,3.52,ink)
  for(const x of [-487.54,-484.25,-480.92])for(const z of [144.72,147.91])B(x,96.24,z,.11,4.4,.115,ink)
  for(let j=0;j<8;j++)B(-488.2+j,98.33,146.3,.096,.14,3.72,ink)
  B(-488.1,99.27,150.4,.28,.5,8.13,white)
  facade(g,doors,94.17).sign('NEVILLE SCARFE   /   FACULTY OF EDUCATION',4.79,5.07,.428,8.13,.469,'#153655')
  for(const z of [148.03,150.5,153.04]){
    bar([-484.13,96.13,z],[-481.91,95.43,z],.069,steel)
    for(const [x,h] of [[-484.13,96.13],[-481.91,95.43]])B(x,h-.51,z,.062,1.02,.062,steel)
  }
  B(-480.42,94.197,147.025,2.9,.55,12.45,'#b3afa5','concrete')
  const ramp=(x,z)=>P(x,level(g,x,z)+.39+.7*(-x-481.9)/6.28,z)
  g.quad([ramp(-488.18,144.96),ramp(-488.18,147.6),ramp(-481.9,147.6),ramp(-481.9,144.96)],'#bdbbb1','concrete')
  for(const z of [144.96,147.6])g.quad([ramp(-488.18,z),P(-488.18,94,z),P(-481.9,94,z),ramp(-481.9,z)],'#aca899','concrete')
  for(const z of [144.97,147.61]){
    bar([-488.18,96.25,z],[-481.9,95.54,z],.057,steel)
    for(let j=0;j<5;j++)B(-488.15+j*1.55,95.74-j*.176,z,.058,1.07,.058,steel)
  }
  for(const z of [138.3,152.12]){
    B(-474.86,94.19,z,8.4,.88,2.03,'#b3ad9f','concrete')
    for(let i=0;i<8;i++)shrub(g,-478.52+i,z,.98,.82,i,94.62)
    B(-475.43,95.94,z,.09,3.26,.09,ink)
    for(let j=-3;j<=3;j++){
      const r=.62*Math.cos(j*.421)
      B(-475.43,97.52+j*.089,z,r,.091,r,j===0?ink:'#ebe9d6',j===0?'metal':'light')
    }
  }
  for(let i=0;i<=21;i++)B(-535.81+i*1.49,119.96,60.08,.061,5.04,.67,'#82b5b9','glass')
  const node=(i,j)=>{
    const a=(i/27-.5)*2.63,t=j/6
    return [-508+3.41*Math.sin(a)*(1+.08*t),level(g,-508,88.5)+.11+t*(1.54+1.82*a*a*.63),88.8+2.22*(Math.cos(a)-.62)+t*.32*Math.cos(a*2)]
  }
  for(let i=0;i<=27;i++)for(let j=0;j<=6;j++){
    if(i<27)bar(node(i,j),node(i+1,j),.134,'#c5935e','wood')
    if(j<6)bar(node(i,j),node(i,j+1),.141,'#c4905e','wood')
  }
}
// The survey uses the redevelopment footprint here. Only the approach
// and the first collegiate range are interpreted in the earlier style.
function college(g){
  const {block:B}=site(g)
  for(const [l,r,t] of [[-826.36,-798.5,94.4],[-798.5,-780,92.49],[-780,-763.75,95.14]]){
    mass(g,l,r,130.34,146.31,78,t,'#a75f49','brick')
    mass(g,l-.46,r+.46,129.77,146.88,t,t+.4,'#3b514c','metal')
    for(const [i,e] of edgesOf(l,r,130.34,146.31).entries()){
      if(i===3&&l>-826||i===2&&r<-764)continue
      const {block:F,panel:Q}=facade(g,e,0),n=Math.round(e.L/3.22),dx=e.L/n
      for(let j=0;j<n;j++){
        const x=(j+.5)*dx
        for(let k=0;k<3;k++){
          const y=t-3.28-k*3.54
          Q(x-.96,x+.96,y,y+2.26,.04,'#476466','darkglass')
          for(const d of [-.97,0,.97])F(x+d,y+1.13,.12,.095,2.31,.13,pale)
          F(x,y,.16,2.22,.14,.36,'#d2c6b2','stone')
          F(x,y+1.69,.14,2,.087,.16,pale)
        }
      }
    }
  }
  const e=line([-763.74,146.3],[-763.74,130.34])
  entryGlass(g,e,8.13,82.43,'ST. JOHN’S COLLEGE',8.7,3.5)
  for(const z of [134.7,141.66])B(-760.76,83.91,z,.48,4.12,.48,'#a36548','brick')
  paving(g,-763.74,-755.9,135.11,141.18,'#b4ae9d')
  paving(g,-791,-761,120,124,'#b3afa4')
  paving(g,-763,-759,104,138,'#b8b2a8')
  for(const x of [-768,-777,-786]){
    orchard(g,x,117,2)
    orchard(g,x,127,5)
    B(x+2.7,level(g,x+2.7,125)+.28,125,2.8,.52,.8,'#956f51','wood')
  }
  for(let i=0;i<10;i++)shrub(g,-764-i*1.25,128.56,1.1,1.04,i)
}

// Crossing furniture and parallel sidewalk strips follow the slope.
function westWalk(g){
  const {block:B,bar}=site(g),pave='#c0bdb0',grey='#454d50'
  for(const [l,r,a,b] of [[-741,-640,104.12,105.94],[-740,-640,95.96,97.95],[-742,-726,106.13,113.6],[-622,-579,110,113.74],[-622,-612,102.8,110.09],[-644,-637,105.44,128],[-696,-692,105.69,113.82],[-699,-693,69.16,76.16],[-595,-588,66.54,82.28],[-571,-566,68.65,82.13],[-470.7,-463.21,153,193]])
    paving(g,l,r,a,b,pave,'pavers',.083)
  for(const x of [-632.5,-747.9]){
    for(const s of [-1,1]){
      paving(g,x+4.84*s-.24,x+4.84*s+.24,98.1,104.73,'#e5e1d3','concrete',.118)
      const u=x+s*6.37
      for(const z of [94.64,106.63]){
        const y=level(g,u,z)
        B(u,y+1.77,z,.092,3.7,.092,grey)
        B(u,y+3.41,z,2.45,.36,.1,'#142c44')
        for(const d of [-1,1]){
          const e=line([u-1.23*d,z],[u+1.23*d,z])
          const {sign}=facade(g,e,y)
          sign('University Blvd',1.23,3.42,.07,2.39,.31,'#112e48')
          facade(g,line([u,z-d],[u,z+d]),y).sign(x< -700?'Lower Mall':'West Mall',1,3.05,.059,2,.29,'#142d47')
        }
      }
    }
  }
  for(const x of [-482,-525,-573,-609,-644,-681,-719]){
    const z=x< -630?95.45:104.46,y=level(g,x,z)
    B(x,y+3.69,z,.115,7.5,.115,grey)
    B(x,y+5.18,z,1.16,.11,.086,grey)
    B(x+.61,y+5.16,z,.76,.17,.46,'#8a9192')
    B(x+.61,y+5.08,z,.67,.066,.38,glow,'light')
    for(const h of [6.45,7.11])for(const s of [-1,1]){
      B(x+s*.24,y+h,z,.48,.067,.063,grey)
      B(x+s*.44,y+h-.11,z,.235,.26,.34,grey)
    }
    for(const s of [-1,1]){
      const e=line([x,z+s*.97],[x,z+s*.1])
      facade(g,e,y).sign('UBC',.435,3.87,.027,.87,1.58,'#1d3656')
    }
  }
  for(const z of [88.4,93.32,97.07,100.14,103.36,106.69,109.89,113.09,116.29]){
    const x=-636.87,y=level(g,x,z)
    B(x,y+.437,z,.16,1.01,.16,grey)
    B(x,y+.816,z,.166,.068,.166,'#dfc76b')
  }
  for(let i=0;i<14;i++){
    const x=-604+i*1.4
    grasses(g,x,106.21,i)
    if(i%3===0)shrub(g,x,107.43,1.12,.77,i)
  }
  for(const [x,z] of [[-550,72],[-570,74],[-596,73],[-610,72],[-624,74],[-649,76],[-735,110]])orchard(g,x,z,-x%5)
  for(const [x,z,d] of [[-732,68.7,1],[-731.5,113.5,-1]])for(const s of [-1,1]){
    const u=x+s*2.22
    const point=(t,h)=>[u,level(g,u,z+d*t)+h,z+d*t]
    bar(point(2.34,1.67),point(5,.96),.065,steel)
    bar(point(2.34,1.67),point(2.34,.48),.068,steel)
    bar(point(5,.96),point(5,0),.068,steel)
  }
}

// West Mall. Work in the same rotated metre grid as the original survey.
function wmEdges(b){
  const p=b[3][0].map(uv)
  return p.map((a,i)=>line(a,p[(i+1)%p.length]))
}
function wmShell(g,b,top,col,kind='concrete',roof='#7c807f'){
  const p=b[3][0]
  for(const tri of ShapeUtils.triangulateShape(p.map(a=>new Vector2(...a)),[]))
    g.tri(tri.map(i=>[p[i][0],top,p[i][1]]),roof,'metal')
  const es=wmEdges(b)
  for(const e of es){
    const {panel:Q,block:B}=facade(g,e,0)
    Q(0,e.L,top-32,top,0,col,kind)
    B(e.L/2,top,.015,e.L+.05,.17,.24,roof)
  }
  return es
}
function wmRibbon(g,e,x,w,f,h,n,frame='#b4b7b5',d=.11,col='#415f6c'){
  const {panel:Q,block:B}=facade(g,e,0)
  for(let i=0;i<n;i++){
    const a=x+w*i/n
    Q(a,a+w/n,f,f+h,d,i%4===2?'#586c71':col,'darkglass')
    B(a,f+h/2,d+.044,.063,h,.13,frame)
  }
  B(x+w,f+h/2,d+.044,.067,h,.13,frame)
  for(const t of [f,f+h])B(x+w*.5,t,d+.055,w+.12,.09,.24,frame)
}
function wmRail(g,e,a,b,y,d,k='#424e53',height=1.04){
  const {block:B}=facade(g,e,y)
  for(const h of [.4,.69,1])B((a+b)/2,h*height,d,b-a,.056,.066,k)
  const n=Math.ceil((b-a)/2.65)
  for(let j=0;j<=n;j++)B(a+j*(b-a)/n,.5*height,d,.069,height,.071,k)
}
function wmMarker(g,u,v,dir,name,num){
  const e=line([u,v+dir],[u,v-dir]),{block:B,sign}=facade(g,e,level(g,u,v))
  for(const x of [.04,1.96])B(x,.79,0,.072,1.81,.11,'#aeb7bc')
  B(1,1.11,0,1.94,1.06,.127,'#133051')
  B(1,1.6,.07,1.94,.062,.045,'#5499bd')
  sign(name,1,1.24,.073,1.87,.29,'#133051')
  sign(num,1,.87,.073,1.51,.206,'#133051','#d5e5f4')
}
function wmSeat(g,e,x,d){
  const {block:B}=facade(g,e,g.ground(...e.at(x,d)))
  for(const k of [-1,1])B(x+1.09*k,.19,d,.31,.51,.69,'#b3afa6','concrete')
  for(let j=-2;j<=2;j++)B(x,.481,d+j*.133,2.7,.13,.116,'#a77149','wood')
}
function westParkade(g,b){
  const blue='#215797',slab='#afafaa',grey='#777b79',{block:B,bar,sign}=site(g)
  const packs=[[-740,-704.6,193.6,264.76,5,82.23,[3]],[-734.83,-704.6,264.74,278.45,4,82.23,[1,3]],
    [-735.26,-704.6,180.3,193.6,5,82.23,[0,3]],[-704.6,-675,186,273,5,83.68,[0,1,2]],[-675,-669.86,199.2,259.3,5,83.68,[0,1,2]]]
  for(const [l,r,a,z,count,y,faces] of packs){
    mass(g,l+3.21,r-1.65,a+2.3,z-2.4,78,y+count*3.13-.5,'#22282c','matte')
    for(let j=0;j<=count;j++){
      const t=y+j*3.13
      mass(g,l,r,a,z,t-.34,t,j===count?'#868787':'#676d70')
      if(j)for(let v=a+.8;v<z;v+=2.16)B((l+r)/2,t-.47,v,r-l,.41,.196,grey,'concrete')
    }
    for(const k of faces){
      const e=edgesOf(l,r,a,z)[k],{block:D}=facade(g,e,y),w=e.L,n=Math.max(1,Math.round(w/7.55))
      for(let j=0;j<=count;j++){
        const h=j*3.13
        D(w/2,h-.148,.035,w+.025,.966,.33,slab,'concrete')
        if(j)wmRail(g,e,.03,w-.03,y+h,.018,blue,.98)
        if(j===count)continue
        for(let i=0;i<=n;i++){
          const x=.4+i*(w-.8)/n
          D(x,h+1.32,-.38,.58,3.69,.65,'#bcbebc','concrete')
          D(x,h+2.37,-.36,.86,.42,.8,slab,'concrete')
          if(i<n)D(x+w/n/2,h+2.47,-1.7,1.66,.055,.19,'#ffedcc','light')
        }
      }
    }
  }
  for(const v of [193.52,264.87])for(let i=0;i<5;i++)B(-737.4,82.1+3.13*i,v,5.2,1,.28,slab,'concrete')
  const e=line([-734.84,264.92],[-734.84,275.08]),f=facade(g,e,83.38)
  const Z=d=>4.79-.176*d
  for(let j=0;j<34;j++){
    const x=.3*j
    g.quad([f.P(x,Z(0),0),f.P(x,Z(6),6),f.P(x+.302,Z(6),6),f.P(x+.302,Z(0),0)],j%2?'#acbac6':'#cbd1cf','metal')
    f.bar([x,Z(0),0],[x,Z(6),6],.043,'#899ca8')
  }
  for(const x of [.24,9.92]){
    f.block(x,1.6,5.21,.18,3.56,.18,blue)
    f.bar([x,2.89,0],[x,2.89,5.21],.121,blue)
    f.bar([x,Z(0),0],[x,Z(6),6],.14,blue)
    for(let j=0;j<6;j++)f.bar([x,j%2?2.89:Z(j),j],[x,j%2?Z(j+1):2.89,j+1],.094,blue)
  }
  f.block(5.08,Z(6),6,10.21,.16,.2,blue)
  f.sign('P    WEST PARKADE',5.08,3.34,5.95,4.8,.46,blue)
  for(let k=0;k<4;k++)f.block(2+k*2,.58,.89,.116,1.16,.116,'#f9ae19')
  for(let i=0;i<53;i++)shrub(g,-741.05,194.3+1.32*i,.91,.87,i)
  for(let i=0;i<7;i++)orchard(g,-741.45,199+i*9.42,i)
  paving(g,-744,-734.88,265,275,'#b3b1aa')
  const y=level(g,-741.2,276.7)
  B(-741.2,y+.45,276.7,.32,.89,.32,'#a32d28')
  B(-741.2,y+.94,276.7,.37,.19,.37,'#e9b630')
  B(-741.2,y+.61,276.7,.59,.18,.19,'#ac3121')
  for(const v of [191,227,260]){
    B(-735,101.1,v,.085,6.8,.085,grey)
    B(-734.71,104.5,v,.7,.12,.31,ink)
  }
}
function swingSpace(g,b){
  const es=wmEdges(b),bone='#f1ece2',frame='#ced5d6',sky='#344e6b'
  mass(g,-664.94,-640.35,198.63,222,84,103.7,bone)
  mass(g,-665,-646.85,195.43,199.2,84,103.57,'#d1c9bb')
  mass(g,-669.65,-647.3,223.9,265.08,83,101.62,'#d5cfc1')
  mass(g,-665,-644.97,221.99,224,84,101.6,bone)
  mass(g,-660,-650,225,249,101,104,'#b4afa5')
  const face=es[12],{block:B,panel:Q,sign}=facade(g,face,86.27)
  for(let k=0;k<4;k++){
    B(11.71,k*4.17,.046,23.3,.038,.061,'#9d9995')
    for(let i=0;i<6;i++){
      const x=2.09+i*3.84,y=1.02+k*4.17
      if(!k&&i===0)continue
      Q(x-.76,x+.76,y-.06,y+1.7,.1,'#7b7465')
      Q(x-.59,x+.59,y+.09,y+1.66,.132,sky,'darkglass')
      for(const s of [-1,1])B(x+.77*s,y+.83,.19,.15,1.88,.27,bone,'concrete')
      B(x,y-.065,.19,1.68,.16,.32,'#cbc9bb')
      B(x,y+1.74,.19,1.7,.14,.29,bone)
    }
  }
  entryGlass(g,face,2.02,86.35,'2175   WEST MALL',8.6,3.19)
  B(2,3.68,1.61,8.8,.28,3.48,bone)
  sign('SWING',5.01,1.75,.26,1.39,.58,'#16334b')
  const e=es[8],w=e.L,t=facade(g,e,86.48)
  t.block(w/2,10.45,-4.78,w,23.5,.32,'#243348')
  for(let j=0;j<5;j++){
    const h=j*4.38
    t.block(w/2,h+4.08,-2.05,2.62,.086,.16,glow,'light')
    for(const s of [0,1]){
      const a=s?w-1:1,r=s?1:w-1,d=s?-2.65:-1.18
      t.bar([a,h+s*2.19,d],[r,h+(s+1)*2.19,d],.35,'#bdb9a9','concrete')
      for(let i=0;i<14;i++)t.block(a+(r-a)*(i+.5)/14,h+s*2.19+(i+1)*2.19/14,d,.5,.174,1.45,'#bbbdb8','concrete')
      t.bar([a,h+s*2.19+1,d],[r,h+(s+1)*2.19+1,d],.075,frame)
    }
  }
  for(const i of [7,8,9]){
    const E=es[i],{panel,block}=facade(g,E,86.48),n=i===8?5:4
    // Leave the real staircase visible through all three faces.
    panel(0,E.L,-.6,22.14,-.05,sky,'skyglass')
    for(let k=0;k<=n;k++)block(E.L*k/n,10.8,.04,.096,22.7,.155,frame)
    for(let k=0;k<=20;k++)block(E.L/2,k*1.1,.045,E.L,k%4===0?.193:.077,.158,frame)
    block(E.L/2,22.33,-.05,E.L+.13,.55,.32,frame)
  }
  t.block(w/2,22.41,-2.41,w+.14,.3,5.15,frame)
  for(const i of [6,5]){
    const E=es[i],f=facade(g,E,86.6)
    // Group the glazing at the actual transoms, with solid spandrels.
    const bays=Math.ceil(E.L/3.6)
    for(let j=0;j<bays;j++){
      const a=j*3.6,b=Math.min(E.L,a+3.6)
      for(const [lo,hi] of [[-.58,4.64],[4.64,9.28],[9.28,10.44]]){
        f.panel(a,b,lo,hi,-.053,'#2b4960','darkglass')
        f.block((a+b)/2,hi-.23,-.018,b-a,.42,.066,'#455361')
      }
      f.block((a+b)/2,5.19,.022,.053,10.52,.13,frame)
    }
    for(let j=0;j<10;j++)f.block(E.L/2,j*1.16,.03,E.L,.085,.18,frame)
    for(let x=0;x<E.L;x+=3.6)f.block(x,5.19,.04,.117,10.52,.28,frame)
    for(const y of [5.3,9.27,10.51]){
      f.block(E.L/2,y,.48,E.L+.36,.102,1.26,frame)
      for(let x=.42;x<E.L;x+=3.58)f.bar([x,y,1.04],[x,y+.7,.03],.037,frame)
    }
  }
  mass(g,-647.4,-644.6,235,265,96.9,97.17,'#a7acaa')
  for(let i=0;i<4;i++)wmRibbon(g,es[0],2,37,87+i*3.57,1.91,19)
  paving(g,-643.9,-636.35,198.5,266.8,'#c0bab0')
  for(let i=0;i<15;i++){
    const x=5.42+i*.56
    B(x,.4,3.14,.32,.84,.33,'#cb4435')
    B(x,.823,3.14,.3,.12,.31,'#313637')
  }
  const {block:D}=site(g)
  for(let i=0;i<5;i++)D(-643.4-1.72*i,level(g,-643.4-1.72*i,268)+.54,268,.145,1.13,.145,'#275e90')
  wmMarker(g,-640,264,1,'SWING BUILDING','2175 WEST MALL')
  for(let j=0;j<3;j++)orchard(g,-640,242+j*8,j)
  hoops(g,line([-641,250],[-641,257]),6)
  const crossing=facade(g,line([-636.15,264],[-635.15,264]),level(g,-635.82,264))
  crossing.block(.33,1.7,0,.06,3.44,.07,steel)
  crossing.block(.33,2.89,.06,.68,.78,.07,'#f4dc30')
  for(const [x,y,u,v]of [[.29,3.06,.36,2.86],[.36,2.86,.21,2.62],[.35,2.86,.5,2.64],[.31,3,.15,2.85],[.31,3,.49,2.9]])
    crossing.bar([x,y,.12],[u,v,.12],.048,ink)
  crossing.block(.288,3.13,.12,.096,.1,.06,ink)
  for(let i=0;i<8;i++)paving(g,-635.9+i*.93,-635.44+i*.93,265.2,267.6,'#ecebdc','concrete',.133)
}
function kennyWest(g,b){
  const es=wmShell(g,b,102.1,'#b6ad9d'),wall='#b3ab9e'
  mass(g,-604,-572,175,219,101.8,107.42,'#b6afa3')
  mass(g,-601,-589,186,203,107.2,110.4,'#999387')
  mass(g,-585,-579,169,213,102,108.6,'#a79e92')
  for(const i of [10,11,13,22,5,1,6]){
    const e=es[i],w=e.L,f=facade(g,e,0)
    for(let j=0;j<3;j++){
      const y=89.12+j*4.18
      wmRibbon(g,e,1,w-2,y,1.63,Math.round((w-2)/1.43),'#553e39',.098,'#393f44')
      f.block(w/2,y+1.86,.17,w+.03,.45,.48,wall,'concrete')
      f.block(w/2,y-.22,.18,w+.04,.36,.55,'#aaa596','concrete')
    }
    for(let x=1;x<w;x+=6.9)f.block(x,95.41,.019,.03,13.14,.066,'#908b80')
  }
  const e=es[10]
  entryGlass(g,es[11],12,89.98,'DOUGLAS T. KENNY BUILDING',8.9)
  wmMarker(g,-624,234,-1,'DOUGLAS T. KENNY','2136 WEST MALL')
  for(let j=0;j<4;j++)orchard(g,-622,178+15*j,j)
  for(let j=0;j<8;j++){
    const v=176+j*7.35
    const {block:B}=site(g)
    B(-616.45,88.48,v,1.13,1.19,7.34,'#aba599','concrete')
    for(let k=0;k<5;k++)shrub(g,-616.45,v+k*1.47-2.91,.73,.57,j+k,89.06)
  }
  paving(g,-628,-595,236.3,239.24,'#b9b5ab')
  paving(g,-627,-617,164,166.17,'#c0bbae')
  for(let i=0;i<3;i++)wmSeat(g,e,11+i*14,11.2)
}
function continuingEd(g,b){
  const es=wmShell(g,b,96.6,'#d7d0bd','concrete','#69777b')
  for(const [i,e] of es.entries()){
    if(e.L<5)continue
    const w=e.L,n=Math.floor(w/3.51),dx=w/n,f=facade(g,e,0)
    for(let j=0;j<n;j++){
      const x=dx*(j+.5)
      if(i===24&&Math.abs(x-9)<3.8)continue
      for(let k=0;k<3;k++){
        const y=87.26+k*3.1
        wmRibbon(g,e,x-dx*.35,dx*.7,y,1.77,2,'#b5c7bf',.078,'#41636a')
        f.block(x,y-.13,.15,dx*.72,.18,.35,'#92a39a','concrete')
      }
    }
    f.block(w/2,96.53,.16,w+.18,.39,.69,'#597777')
  }
  const e=es[24],{block:B}=facade(g,e,86.46)
  for(let i=0;i<5;i++)wmRibbon(g,e,5.3,7.35,86.51+i*1.94,1.9,5,'#a9bdb7',.197,'#40717a')
  for(let j=0;j<=5;j++)B(5.3+j*1.47,4.99,.32,.09,10.08,.15,'#c9cdc7')
  entryGlass(g,line([-640.7,158.8],[-640.7,142.4]),8.97,86.47,'CONTINUING STUDIES',7.44,2.14)
  for(const x of [5.62,12.35])B(x,1.61,1.91,.197,3.28,.18,'#447571')
  mass(g,-689,-666,160.28,169,96.5,98.12,'#92968f')
  paving(g,-640.13,-636,147.31,153.06,'#ccc6b5')
  wmMarker(g,-638.63,155,1,'CONTINUING STUDIES','2121 WEST MALL')
  hoops(g,line([-639,175],[-639,162]),10)
  for(const z of [138,179])orchard(g,-638.72,z,3)
}
function alcove(g){
  const e=line([-641.86,69.05],[-641.86,54.61]),y=level(g,-641.86,61.83)
  const {block:B,panel:Q,sign}=facade(g,e,y)
  B(8.85,.03,1.14,8.69,.32,2.69,'#ac9c85','wood')
  B(8.85,4.12,1.19,8.73,.28,2.92,'#946444','wood')
  Q(4.54,13.15,.19,4,.085,'#806248','wood')
  for(let i=0;i<26;i++)B(4.68+i*.32,2.08,.119,.053,3.79,.083,'#be915e','wood')
  for(let i=0;i<3;i++){
    const x=6.04+2.76*i,c=['#a0b054','#267281','#cd8150'][i]
    B(x,.43,.84,2.12,.56,.9,c,'matte')
    B(x,.92,.45,2.14,.64,.24,c,'matte')
    B(x,.44,1.75,.15,.62,.15,ink)
    B(x,.78,1.75,.98,.096,.73,'#c49b71','wood')
    B(x,3.64,1.38,.032,.82,.032,ink)
    B(x,3.11,1.38,.52,.26,.48,'#f9d997','light')
  }
  for(let j=0;j<=6;j++)B(4.55+j*1.43,2.03,2.4,.081,3.94,.13,ink)
  Q(4.55,13.13,.18,4,2.38,'#70969b','skyglass')
  for(const x of [4.55,13.13])g.quad([e.at(x,0),e.at(x,2.4),e.at(x,2.4),e.at(x,0)].map(([u,v],i)=>[u,y+(i>=2?4:.2),v]),'#698386','skyglass')
  for(const t of [.22,1.25,3.14,3.97])B(8.84,t,2.43,8.68,.085,.117,ink)
  entryGlass(g,e,2.46,y,'OAK  /  CEDAR',4.09,2.37)
  sign('PCN    /    ALCOVE LOUNGE',8.84,3.57,2.47,5.41,.49,'#18394b')
  paving(g,-642,-637,55,69,'#c6bfb2')
}
function wmGable(g,l,r,a,b,y,rise,c,end,along=false,extra=.34){
  const {P,bar}=site(g),at=(x,h,z)=>along?[z,y+h,x]:[x,y+h,z],p=(...args)=>P(...at(...args))
  const mid=(l+r)/2
  for(const z of [a,b]){
    g.tri([p(l,0,z),p(r,0,z),p(mid,rise,z)],end,'concrete')
    for(const x of [l,r])bar(at(x,0,z+(z===a?-extra:extra)),at(mid,rise,z+(z===a?-extra:extra)),.19,'#ddd8c4','wood')
  }
  for(const x of [l,r]){
    const v=x===l?x-extra:x+extra
    g.quad([p(v,-.16,a-extra),p(v,-.16,b+extra),p(mid,rise,b+extra),p(mid,rise,a-extra)],c,'metal')
    bar(at(v,-.16,a-extra),at(v,-.16,b+extra),.15,ink)
  }
  bar(at(mid,rise,a-extra),at(mid,rise,b+extra),.17,c)
}
function fireHouse(g,b){
  const red='#a94c42',eggshell='#efe2c2',roof='#4c4d4c',y=level(g,-616,-40.5)
  mass(g,-616,-603,-46,-35,y-2,y+5.77,red,'wood')
  mass(g,-603,-596,-44,-37,y-1,y+5.5,red,'wood')
  wmGable(g,-46,-35,-616,-603,y+5.77,2.29,roof,red,true)
  wmGable(g,-44,-37,-603,-596,y+5.5,1.78,roof,red,true)
  mass(g,-607,-602,-43,-38,y+4,y+10.59,red,'wood')
  wmGable(g,-607,-602,-43,-38,y+10.6,1.4,roof,red)
  for(const e of edgesOf(-607,-602,-43,-38)){
    const f=facade(g,e,y)
    f.block(2.5,10.52,.16,5.5,.21,.43,eggshell,'wood')
    for(let i=0;i<3;i++){
      const x=1.24+i*1.26
      f.block(x,9.13,.04,.98,1.68,.13,eggshell)
      for(let j=0;j<8;j++)f.block(x,8.47+j*.19,.14,.79,.15,.11,'#50352b','wood')
    }
  }
  const e=line([-616,-46],[-616,-35]),{block:B,sign,bar}=facade(g,e,y)
  for(const x of [3.08,7.92]){
    B(x,2.08,.045,4.42,4.42,.21,eggshell,'wood')
    B(x,4.28,.453,1.13,.095,.21,glow,'light')
    for(const s of [-1,1]){
      B(x+s*2.18,2.07,.25,.164,4.29,.29,eggshell,'wood')
      for(const ht of [.41,1.77,3.95])B(x+s*1.92,ht,.34,.37,.069,.057,'#373535','steel')
      B(x+s*.14,1.33,.37,.057,.386,.12,'#d0b993','steel')
    }
    for(let j=0;j<4;j++){
      const a=x+(j-1.5)*1.036
      B(a,2.03,.18,1.014,4.03,.14,'#823329','wood')
      for(let k=0;k<3;k++)B(a,2.31+k*.58,.273,.872,.493,.07,'#32444a','darkglass')
      for(let k=0;k<4;k++)B(a-.35+.232*k,1.03,.27,.043,1.82,.052,'#aa5345','wood')
    }
  }
  B(5.5,4.45,.26,10.81,.22,.68,eggshell,'wood')
  sign('OLD FIRE HALL',5.5,5.06,.121,4.56,.67,'#923833',eggshell)
  B(5.5,6.31,.03,1.48,.89,.16,eggshell)
  for(let i=0;i<4;i++)B(5.01+i*.33,6.32,.16,.281,.72,.09,'#436273','warmglass')
  for(const x of [1,2.84,8.16,10])bar([x,5.62,.14],[x,6.16,.63],.14,eggshell,'wood')
  for(const r of edgesOf(-616,-603,-46,-35).slice(0,2))
    for(let j=0;j<5;j++)wmRibbon(g,r,1.1+j*2.4,1.45,y+1.64,1.75,2,eggshell)
  paving(g,-627,-616,-45.98,-35.1,'#a3a19a')
}
function klinckDock(g,e,y,h){
  const {block:B,panel:Q,sign,bar}=facade(g,e,y),w=e.L,m=w/2,c='#b8b7af'
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const x=m+s*(2.18+(w/2-3.13)*(j+.5)/3)
    for(const [f,t]of [[5.6,2.92],[h-5.41,1.12],[h-3.62,2.64]])wmRibbon(g,e,x-1.68,3.36,y+f,t,4,'#63584c')
    B(x-1.82,h/2+2.09,.23,.36,h-4.28,.55,c,'concrete')
  }
  B(m,h/2+2.9,.16,4.77,h-3.1,.53,c,'concrete')
  Q(m-1.65,m+1.65,5.56,h-.93,.49,'#819098','glass')
  for(let i=0;i<4;i++)B(m-1.74+i*1.16,h/2+2.41,.58,.22,h-5.37,.35,c,'concrete')
  for(let f=5.7;f<h-1;f+=.24)Q(m-1.65,m+1.65,f,f+.022,.503,'#adb6b5')
  B(m,4.93,.23,w+.27,.38,.64,'#95958e','concrete')
  for(const x of [8.1,11.7,18.4]){
    B(x,2.37,.21,2.61,2.95,.33,'#424b50')
    B(x,2.36,.42,2.41,2.74,.18,x>14?'#777e81':'#416c93')
    B(x,.59,1.47,3.44,.91,2.87,'#73777a','concrete')
    for(let j=0;j<6;j++)B(x,.5-j*.08,3+j*.31,2.98,1.1-j*.16,.34,'#999993','concrete')
    for(const d of [-1,1])bar([x+d*1.49,1.98,2.79],[x+d*1.49,1,4.8],.06,ink)
  }
  sign('BUILDING AIR INTAKE',19.01,2.66,.532,1.02,.52,pale,ink)
  paving(g,-627.54,-616,-74.7,-49.32,'#827f7b','busway')
  for(let v=-73;v< -49;v+=3.1)paving(g,-624.7,-619.6,v,v+.084,'#dbd7c8','concrete',.128)
}
function geogWest(g,e,i,y,h){
  const {block:B,panel:Q,bar,sign,P}=facade(g,e,y),w=e.L,m=w/2,wall='#bcbdb9',edge='#efeddf'
  const long=i===8,n=long?13:2,dx=(w-(long?1.45:2.54))/n
  if(!long){
    g.tri([P(0,h,.02),P(m,h+.78,.02),P(w,h,.02)],wall,'concrete')
    for(const x of [0,w])bar([x,h,.06],[m,h+.8,.06],.199,'#4a5558')
  }else for(const x of [7,23,37])B(x,h+.095,.04,3.32,.38,.44,'#7a8181')
  for(let j=0;j<n;j++){
    const x=(long?.72:1.27)+(j+.5)*dx,k=long?2:3,a=long?.961:1.065
    for(let floor=0;floor<2;floor++){
      const z=1.35+floor*4.07
      if(long&&floor&&j===12)continue // upper landing doors occupy this bay
      if(long&&!floor&&(j===1||j===11)){
        B(x,1.43,.08,1.8,2.93,.18,ink)
        B(x,1.39,.22,1.55,2.68,.21,'#414943','wood')
        B(x,2.02,.348,1.17,1.07,.09,'#475961','darkglass')
        B(x,3.01,.96,2.85,.158,2.1,ink)
        B(x,2.91,1.33,.98,.064,.23,glow,'light')
        for(const s of [-1,1]){
          B(x+s*.135,1.04,.37,.036,.48,.057,steel)
          bar([x+s*1.29,2.34,.1],[x+s*1.29,2.93,1.58],.052,ink)
        }
        B(x,.11,.37,1.94,.2,.83,'#8e908c','concrete')
        continue
      }
      // Stone surrounds enclose the recess. The back is a single panel,
      // with slim glazing bars instead of a separate solid for each muntin.
      Q(x-k*a/2,x+k*a/2,z,z+2.5,.025,edge,'stone')
      for(const s of [-1,1])B(x+s*(k*a/2+.023),z+1.25,.102,.104,2.5,.22,edge,'stone')
      B(x,z+2.54,.109,k*a+.15,.144,.24,edge,'stone')
      for(let l=0;l<k;l++){
        const t=x+(l-(k-1)/2)*a
        Q(t-a*.46,t+a*.46,z+.04,z+2.46,.043,ink)
        Q(t-a*.415,t+a*.415,z+.11,z+2.39,.055,'#394957','darkglass')
        for(const v of [1.3,1.86])B(t,z+v,.081,a*.88,.039,.038,ink)
        for(const s of [-1,1])Q(t+s*a*.142-.016,t+s*a*.142+.016,z+1.3,z+2.42,.086,ink)
      }
      B(x,z-.048,.11,k*a+.36,.151,.36,edge,'stone')
      Q(x-k*a/2-.111,x+k*a/2+.111,z-.19,z-.116,.008,'#86847e','concrete')
    }
  }
  if(!long){
    for(let j=0;j<12;j++)shrub(g,...uv(e.at(.3+.88*j,2.41)),1.42,1.29+.09*(j%4),j)
    return
  }
  for(const x of [3.88,15.45,27.13,38.7])B(x,h/2,.124,.105,h,.145,'#535a58')
  const x=41.5
  // Extend the exterior flight to the actual ground and keep the walkway
  // through the supports unobstructed at the main entrance.
  const extra=Math.max(0,Math.min(11,Math.ceil((1.04+y-g.ground(...e.at(33.9,1.89)))/.163)))
  for(let j=-extra;j<21;j++){
    const x=35.8+j*.315,y=1.08+j*.163
    const p=(u,t,d)=>P(x+u,y+t,1.89+d)
    const slab=(a,b,c,d,uv)=>g.quad([a,b,c,d],'#aaa9a5','concrete',uv)
    slab(p(-.165,.0935,-.88),p(.165,.0935,-.88),p(.165,.0935,.88),p(-.165,.0935,.88),[0,0,0,-1,0,-1,0,0])
    slab(p(-.165,.0935,-.88),p(-.165,-.0935,-.88),p(-.165,-.0935,.88),p(-.165,.0935,.88),[0,0,0,-1,0,-1,0,0])
    for(const d of [-.88,.88])slab(p(-.165,.0935,d),p(.165,.0935,d),p(.165,-.0935,d),p(-.165,-.0935,d))
    slab(p(-.165,-.0935,-.88),p(.165,-.0935,-.88),p(.165,-.0935,.88),p(-.165,-.0935,.88))
    slab(p(.165,.0935,-.88),p(.165,-.0935,-.88),p(.165,-.0935,.88),p(.165,.0935,.88))
  }
  for(const d of [1.12,2.65]){
    const s=35.65-extra*.315,base=1.05-extra*.163
    bar([s,base,d],[42.29,4.44,d],.26,'#a6a6a2','concrete')
    bar([s,base+1.04,d],[42.29,5.48,d],.062,ink)
    const n=Math.ceil((42.29-s)/1.14)
    for(let j=0;j<=n;j++)B(s+(42.29-s)*j/n,base+.52+(4.44-base)*j/n,d,.064,1.09,.064,ink)
  }
  B(44.48,4.37,1.48,4.57,.22,3.1,wall,'concrete')
  for(const t of [43.24,46.25]){
    const ground=g.ground(...e.at(t,2.65))-y
    B(t,(4.26+ground)/2,2.65,.21,4.31-ground,.21,ink)
    B(t,ground+.15,2.65,.39,.35,.39,'#94938b','concrete')
  }
  for(const level of [4.98,5.48]){
    bar([42.29,level,2.65],[46.62,level,2.65],.055,ink)
    bar([46.62,level,2.65],[46.62,level,.09],.055,ink)
  }
  for(let j=1;j<=4;j++)B(42.29+j*1.0825,4.98,2.65,.057,1.04,.057,ink)
  for(const d of [.09,1.36])B(46.62,4.98,d,.057,1.04,.057,ink)
  B(44.41,5.66,.165,1.91,2.51,.19,ink)
  for(const s of [-1,1]){
    Q(44.41+(s<0?-.87:.055),44.41+(s>0?.87:-.055),4.63,6.75,.28,'#486268','warmglass')
    B(44.41+s*.138,5.47,.34,.048,.63,.086,steel)
  }
  B(44.44,7.07,1.34,3.31,.151,2.95,ink)
  B(44.44,6.95,1.63,1.64,.094,.27,glow,'light')
  const near=facade(g,e,g.ground(...e.at(x,7.3)))
  near.bar([x,2.04,6.71],[x,.9,9.96],.06,ink)
  for(const d of [6.71,8.28,9.96])near.block(x,1.53-(d-6.71)*.35,d,.063,1.09,.063,ink)
  for(let j=0;j<36;j++){
    const t=1+j*1.31
    if(Math.abs(t-x)>2.2)shrub(g,...uv(e.at(t,7.85)),1.11,1.29,j)
  }
  wmMarker(g,-625,-127,-1,'GEOGRAPHY','1984 WEST MALL')
  for(const v of [-157,-138,-118])orchard(g,-622.9,v,Math.abs(v))
}
function ponderOffice(g,b){
  const letter=b[0].slice(-1),one=letter==='G',y=Math.max(...b[3][0].map(a=>g.ground(...a)))+.2
  const wall=({A:'#978d79',B:'#8c6d5a',C:'#948876',E:'#a48c73',F:'#97958a',G:'#85745f'})[letter]
  const t=y+(one?3.72:6.81),es=wmShell(g,b,t,wall,'wood','#596164')
  const door=letter==='B'?0:letter==='A'?10:es.indexOf(es.reduce((a,b)=>a.L>b.L?a:b))
  for(const [i,e]of es.entries()){
    const w=e.L
    if(w<5)continue
    const f=facade(g,e,0),n=Math.max(1,Math.floor(w/3.1)),dx=w/n,mid=(Math.floor(n/2)+.5)*dx
    f.block(w/2,t,.19,w+.35,.31,.99,'#53524c','wood')
    for(let j=0;j<n;j++){
      const x=dx*(j+.5)
      for(let k=0;k<(one?1:2);k++){
        if(i===door&&!k&&Math.abs(x-mid)<2.12)continue
        wmRibbon(g,e,x-dx*.376,dx*.752,y+.84+3.18*k,1.64,2,'#ece4cc',.11,'#42564e')
      }
      f.block(dx*j,y+3,.089,.085,one?1.1:6.83,.18,'#574e46','wood')
    }
    if(i===door)entryGlass(g,e,mid,g.ground(...e.at(mid)),letter==='A'?'PONDEROSA   A   /   2011':'PONDEROSA   ANNEX   '+letter,4.68,1.74)
  }
  if(letter==='B'){
    wmGable(g,-655,-642,-45.3,-2.88,t,1.51,'#606260',wall)
    for(const v of [-39,-32,-15,-8])orchard(g,-639.6,v,45+v)
    paving(g,-642,-636,-27,-21,'#b9b5a6')
    wmMarker(g,-638,-20,1,'PONDEROSA ANNEX B','2029 WEST MALL')
  }
  if(letter==='A'){
    wmGable(g,-76,-62.5,-670.68,-646.41,t,1.82,'#5e6862',wall,true)
    paving(g,-644,-637,-73,-67,'#c2bfb7')
    wmMarker(g,-639,-65,1,'PONDEROSA ANNEX A','2011 WEST MALL')
  }
}
function westAnnex(g,b){
  const es=wmShell(g,b,89.68,'#927763','wood','#5a5650')
  wmGable(g,-659.03,-643.51,-242.35,-161.94,89.66,1.69,'#515253','#7d6856')
  for(const [i,e] of es.entries()){
    const w=e.L,n=i%2?4:20,dx=w/n,f=facade(g,e,82.27)
    for(let j=0;j<n;j++){
      const x=(j+.5)*dx
      for(let k=0;k<=1;k++){
        if(!i&&!k&&[3,10,16].includes(j)){
          entryGlass(g,e,x,g.ground(...e.at(x)),j===10?'WEST MALL ANNEX':'1933   WEST MALL',4.23,2.45)
          paving(g,-643.49,-637.21,-161.87-x-1.79,-161.87-x+1.79,'#beb9b0')
          continue
        }
        wmRibbon(g,e,x-dx*.39,dx*.78,83.33+3.41*k,1.94,3,'#e1ded2',.11)
        f.block(x,2.54+k*3.41,.19,dx*.78,.068,.075,pale)
      }
      f.block(j*dx,3.29,.13,.143,8.01,.26,'#5a4636','wood')
    }
    for(const y of [.21,3.65,7.16])f.block(w/2,y,.18,w+.25,.245,.47,'#513f30','wood')
    if(i!==0)continue
    for(let j of [2,9,15]){
      const x=j*dx
      f.block(x+dx,3.67,1.31,dx*2.05,.31,2.68,'#80634b','wood')
      wmRail(g,e,x,x+2*dx,86.07,2.58)
      for(let k=0;k<3;k++)f.block(x+k*dx,3.6,2.53,.195,7.4,.19,'#524537','wood')
      f.block(x+dx,7.32,1.49,dx*2.12,.21,3.08,'#504e4a')
    }
  }
  wmMarker(g,-638.5,-200,1,'WEST MALL ANNEX','1933 WEST MALL')
  hoops(g,line([-639.5,-191],[-639.5,-178]),12)
  for(const v of [-238,-218,-191,-168])orchard(g,-640.46,v,250+v)
}
function audAnnex(g,b){
  const road=b[3][0].length===4,es=wmShell(g,b,91.1,'#c0b9a4','concrete','#777573')
  for(const [i,e]of es.entries()){
    const w=e.L
    if(w<4)continue
    const n=Math.floor(w/3.51),dx=w/n,f=facade(g,e,83)
    for(let j=0;j<n;j++){
      const x=dx*(j+.5)
      for(let k=0;k<2;k++){
        if(road&&i===2&&!k&&Math.abs(x-11)<3.9)continue
        wmRibbon(g,e,x-dx*.36,dx*.72,84.09+3.82*k,2.31,3,'#dedcc9')
        f.block(x,2.62+3.82*k,.21,dx*.72,.07,.11,pale)
      }
    }
    f.block(w/2,7.94,.11,w+.25,.34,.51,'#66665a')
  }
  if(road){
    const e=es[2],f=facade(g,e,83)
    entryGlass(g,e,11,83,'UNIVERSITY TRANSITION PROGRAM',7.51)
    f.sign('1924   WEST MALL    /    240-D',11,4.08,.35,5.62,.44,'#18324a')
    for(const x of [7.48,14.51])f.block(x,1.6,2.1,.23,3.21,.24,'#dedac9','concrete')
    paving(g,-628,-621.41,-208.1,-203,'#cbc5b4')
    wmMarker(g,-625.4,-201.84,-1,'AUDITORIUM ANNEX','1924 WEST MALL')
    for(const v of [-211,-198])orchard(g,-624,v,216+v)
  }
}
function firstNations(g,b){
  if(b[3][0].length<20){
    const es=wmShell(g,b,86.86,'#80563e','wood','#585554')
    const e=es[2],{block:B,P,bar}=facade(g,e,86.86)
    // A sloped cedar roof follows the long diagonal spine.
    for(let j=0;j<14;j++){
      const a=e.L*j/14,x=e.L*(j+1)/14,u=i=>1.3+2.61*Math.pow(2*i/e.L-1,2)
      g.quad([P(a,u(a),1.56),P(x,u(x),1.56),P(x,0,-10.66),P(a,0,-10.66)],'#625950','wood')
      g.quad([P(a,-.2,.044),P(x,-.2,.044),P(x,u(x),.044),P(a,u(a),.044)],'#36565b','darkglass')
      bar([a,u(a),1.75],[a,0,-10.66],.38,'#bd8658','wood')
      B(a,-1.57,.22,.36,10.77,.46,'#a3724e','wood')
    }
    for(const i of [3,5,7,9,11,13,15,17]){
      const a=es[i]
      if(a.L>3)wmRibbon(g,a,.39,a.L-.78,82.61,2.65,Math.ceil(a.L/1.38),'#b69475')
    }
    entryGlass(g,es[17],4.7,81.53,'FIRST NATIONS LONGHOUSE',6.3)
    return
  }
  const {P,bar,block:B}=site(g),x=-653.05,v=-103.09,t=84.62
  const q=(i,r,y,n=32)=>[x+Math.cos(i*2*Math.PI/n)*r,t+y,v+Math.sin(i*2*Math.PI/n)*r]
  const p=(...a)=>P(...q(...a))
  const wood='#765542',aged='#94725a',iron='#394547'
  // Retaining wall and daylight on the downhill side of the circular library.
  for(let j=0;j<32;j++){
    const [a,,z]=q(j,11.84,0),[d,,h]=q(j+1,11.84,0),e=line([d,h],[a,z])
    const f=facade(g,e,t)
    f.block(e.L/2,-2.19,-.09,e.L+.033,4.28,.24,'#9c9788','concrete')
    if(j>=11&&j<=23)wmRibbon(g,e,.04,e.L-.08,t-3.89,3.27,2,'#496464')
    g.quad([p(j,5.33,.12),p(j+1,5.33,.12),p(j+1,11.96,.12),p(j,11.96,.12)],j%2?'#a29886':'#9e9483','pavers')
    g.tri([P(x,t+.087,v),p(j,5.36,.087),p(j+1,5.36,.087)],'#242b2a','matte')
    if(j>=5&&j<=26)wmRail(g,e,0,e.L,t+.1,-.1,iron)
    for(const y of [.39,.76,1.16])bar(q(j,5.59,y),q(j+1,5.59,y),.066,iron)
    if(!(j%2))bar(q(j,5.59,.12),q(j,5.59,1.16),.071,iron)
  }
  for(let j=0;j<8;j++){
    const a=q(j+.43,7.73,.1,8),b=q(j+.43,4.32,4.12,8)
    const [sx,,sz]=q(j+.43,8.04,.1,8)
    B(sx,t+.152,sz,.6,.068,.33,iron)
    B(sx,t+.193,sz,.48,.034,.21,'#ffda9d','light')
    bar(a,b,.32,wood,'wood')
    bar(q(j+.43,7.73,.14,8),q(j+.43,7.47,.46,8),.38,iron)
    for(let k=0;k<3;k++){
      const r=6.24-k*.58
      bar(q(j+.43,r,2.29+k*.73,8),q(j+1.43,r,2.29+k*.73,8),.28,k%2?wood:aged,'wood')
    }
  }
  for(let j=0;j<4;j++)bar(q(2*j+.43,5.36,.13,8),q(2*j+.43,4.3,3.97,8),.26,aged,'wood')
  bar([x-3,t+.1,v-.7],[x+.74,t+6.17,v+1.03],.44,'#84654a','wood')
  const e=line([-642,-98],[-642,-109])
  wmSeat(g,e,.72,.38)
  paving(g,-645,-637,-111,-95,'#ada695','pavers',.106)
  wmMarker(g,-639.2,-109,1,'X̱wi7x̱wa Library','1985 WEST MALL')
  wmMarker(g,-665.8,-105,-1,'X̱wi7x̱wa Library','FIRST NATIONS')
  paving(g,-642,-636.7,-107.1,-99,'#a79f90')
  for(let j=0;j<10;j++)shrub(g,-643.2-j*1.2,-92+Math.sin(j*.3),.94,.81,j)
}
function intHouse(g,b){
  const c='#dfd9c9',navy='#334147',rail='#526367',y=79.59
  const {block:B}=site(g),es=wmEdges(b)
  mass(g,-698.45,-672.54,-425.86,-406,77.63,y+9.56,'#485355')
  mass(g,-699.98,-671.24,-427.95,-404.68,y+9.48,y+9.91,c)
  mass(g,-699.6,-671.58,-427.54,-404.92,y+9.91,y+10.07,'#747775')
  mass(g,-696,-686,-421,-410,y+10.07,y+10.63,'#8c9188')
  for(let i=0;i<4;i++){
    const e=es[i],w=e.L,n=i%2?7:5,dx=w/n,{block:D,panel:Q}=facade(g,e,y)
    const north=i===1
    for(let j=0;j<n;j++){
      const a=j*dx
      D(a,4.3,.08,.245,10.56,.41,c,'concrete')
      if(i===2||i===3&&j>=4||i===0&&j===4){
        D(a+dx/2,4.47,0,dx-.12,10.05,.24,'#b68a67','brick')
        wmRibbon(g,e,a+.46,dx-.92,y+6.22,1.72,3,navy,.18)
        continue
      }
      wmRibbon(g,e,a+.1,dx-.2,y-.55,3.52,3,rail,.024,'#364c4d')
      wmRibbon(g,e,a+.09,dx-.18,y+3.52,5.78,3,navy,.037,'#517585')
      D(a+dx/2,7.81,.084,dx,.089,.14,navy)
      if(!north)Q(a+.13,a+dx-.12,3.5,4.33,.108,j%3?'#b28353':'#477976','wood')
    }
    D(w/2,3.23,north?.92:.17,w+.35,.48,north?2.47:.69,c,'concrete')
    if(north){
      wmRail(g,e,0,w,y+3.43,2.09,rail,1.11)
      for(let j=0;j<=7;j++)D(j*dx,4.53,1.95,.14,10.12,.16,c)
      for(let j=0;j<63;j++)D(.19+.417*j,3.98,2.06,.034,1.105,.041,rail)
    }
  }
  entryGlass(g,es[0],7.38,y,'INTERNATIONAL HOUSE',8.24,4.14)
  for(const v of [-409.62,-417.12])B(-668.63,y+1.54,v,.19,3.34,.19,c)
  paving(g,-672.42,-657,-418,-409,'#b1ada0')
  paving(g,-662,-658,-413,-383,'#b4b0a6')
  paving(g,-662,-634.84,-386,-382.93,'#b4b0a6')
  wmMarker(g,-662.8,-407,1,'INTERNATIONAL HOUSE','1783 WEST MALL')
  for(let j=0;j<3;j++){
    const v=-421.62+j*1.61
    B(-665.4,y+3.31,v,.058,7.26,.061,steel)
    B(-665.4,y+6.29,v+.581,.058,.76,1.16,['#95322f','#294a73','#528e8b'][j])
  }
  for(let k=0;k<12;k++)shrub(g,-697.71+k*2.1,-405.27,1.14,.91,k)
  for(let i=0;i<3;i++)orchard(g,-660-i*4,-423-i*2,i)
}
function liuWest(g,b){
  const es=wmEdges(b),y=79.22,cedar='#bb8653',silver='#abb3b0',carbon='#39484b'
  mass(g,-711.96,-701.89,-425.24,-388.65,77,89.92,'#4e5e5d')
  mass(g,-720.53,-711.89,-406.9,-400.88,77,87.1,'#68888c')
  mass(g,-735.19,-720.26,-413.24,-391,77,89.6,'#8f928a')
  mass(g,-712.6,-701,-425.75,-387.89,89.91,90.21,'#9daba9','metal')
  mass(g,-736.1,-719.48,-413.95,-390.33,89.57,89.94,'#8a9897','metal')
  for(const i of [0,1,2,4,5,6,18,20,21]){
    const e=es[i],{block:B,panel:Q}=facade(g,e,y),w=e.L
    if(i===18)Q(0,w,-2,10.48,0,'#617276')
    for(let j=0;j<3;j++){
      const z=j*3.52
      wmRibbon(g,e,.064,w-.128,y+z+.12,3.25,Math.ceil(w/1.47),carbon,.131,'#597c7f')
      B(w/2,z+3.41,.22,w+.15,.22,.56,silver)
      if(j){
        B(w/2,z+.46,.21,w,.71,.28,silver)
        for(let k=0;k<4;k++)B(w/2,z+.23+k*.15,.363,w,.026,.043,'#717f81')
        B(w/2,z+2.77,.5,w+.18,.084,.99,silver)
      }
    }
    for(let x=.13;x<w;x+=3.02)B(x,5.27,.183,.129,10.54,.25,carbon)
  }
  for(const i of [3,19])wmRibbon(g,es[i],0,es[i].L,y,7.82,6,silver)
  const {P,bar,block:B}=site(g),x=-728.44,v=-386.16
  function q(j,r,h){return [x+r*Math.cos(j*Math.PI/14),y+h,v+r*Math.sin(j*Math.PI/14)]}
  for(let j=0;j<28;j++){
    const [u,,z]=q(j,6.67,0),[U,,Z]=q(j+1,6.67,0),e=line([U,Z],[u,z]),f=facade(g,e,y)
    f.block(e.L/2,1.54,-.13,e.L+.066,5.12,.39,'#a19b8c','concrete')
    wmRibbon(g,e,0,e.L,y+3.72,4.34,1,carbon,.09,'#587779')
    wmRibbon(g,e,0,e.L,y+.17,3.18,1,cedar,.11)
    f.block(0,4.08,.236,.182,8.37,.24,cedar,'wood')
    f.block(e.L/2,3.52,.18,e.L+.23,.51,.55,'#898e8a')
    g.tri([P(x,y+9.36,v),P(...q(j,7.64,8.31)),P(...q(j+1,7.64,8.31))],'#638179','metal')
    bar(q(j,7.64,8.24),q(j+1,7.64,8.24),.265,carbon)
    bar(q(j,.35,8.96),q(j,7.53,8.03),.188,cedar,'wood')
  }
  entryGlass(g,es[0],9,y,'LIU INSTITUTE FOR GLOBAL ISSUES',9.72,3.92)
  paving(g,-701.84,-687.95,-405.51,-381.95,'#b9b3a6')
  paving(g,-694,-659,-396.03,-392.81,'#b4b2a6')
  for(let i=0;i<4;i++){
    const u=-699.32+i*3.11
    B(u,80.67,-405.1,.28,3.75,3.46,'#b7b3a4','concrete')
    for(let j=0;j<3;j++)shrub(g,u+.96,-405.5+j*1.07,.76,.91,j)
  }
  for(let i=0;i<4;i++){
    const z=-401+i*2.35
    B(-698.04,80.89,z,.19,3.62,.19,cedar,'wood')
    B(-699.77,82.48,z,4.35,.23,.16,cedar,'wood')
  }
  wmMarker(g,-688.4,-390.41,1,'LIU INSTITUTE','6476 NW MARINE DR')
  for(const d of [6.6,10.7])wmSeat(g,es[0],3.79,d)
  for(let j=0;j<7;j++)orchard(g,-710.2+j*3.65,-376.13-2.34*Math.sin(j),j)
}
function lowerYard(g,b){
  const es=wmShell(g,b,90.16,'#d9d8d3','concrete','#84898b'),{block:B,bar}=site(g)
  const e=es[7],f=facade(g,e,83.58)
  f.block(3,2.29,.04,5.5,4.52,.21,'#807a75','metal')
  f.panel(.41,5.6,.02,3.93,.17,'#34383a','matte')
  f.block(3,5.32,.44,2.22,.15,.82,'#37454a','steel')
  f.block(3,5.23,.55,1.92,.068,.31,'#ffedcc','light')
  for(let j=0;j<17;j++)f.block(3,.19+j*.224,.179,5.13,.024,.027,'#525e61','steel')
  for(let j=0;j<7;j++)f.block(3,3.97+.161*j,.213,5.13,.132,.13,'#b1b3b0')
  for(const x of [.36,5.61])f.block(x,.61,.45,.154,1.29,.17,'#daa748')
  for(const x of [-734.95,-728.13,-721.32,-714.41]){
    B(x,86.23,285.13,.181,5.82,.18,'#315148')
    B(x,89.01,287.14,.18,.27,4.4,'#315148')
    bar([x,87.93,285.13],[x,88.95,286.73],.113,'#315148')
  }
  B(-724.68,89.2,287.12,21.18,.17,4.51,'#6a746e')
  for(const x of [-731.54,-724.73,-717.87])B(x,88.94,287.25,2.36,.11,.24,glow,'light')
  for(let i=0;i<4;i++){
    const x=-731+i*3.38,h=level(g,x,288.29)
    B(x,h+.59,288.29,2.46,1.21,1.01,'#708281')
    B(x,h+1.27,288.29,2.56,.15,1.1,'#324547')
  }
  paving(g,-744.7,-705,279,289,'#8a8680','busway')
  const gate=line([-741.71,277.47],[-741.71,282.31]),a=facade(g,gate,level(g,-741.71,280)),iron='#384044'
  for(let i=0;i<=2;i++)a.block(2.4*i,.99,0,.095,2.28,.11,iron)
  for(const h of [.12,1.11,2.04])a.block(2.4,h,0,4.81,.053,.064,iron)
  for(let k=-9;k<23;k++)for(const s of [1,-1]){
    const u=Math.max(0,k*.21),v=Math.min(4.8,k*.21+1.92)
    a.bar([u,s*(u-k*.21-.96)+1.08,0],[v,s*(v-k*.21-.96)+1.08,0],.017,'#655f54')
  }
  a.block(4.28,1,0,.51,2.31,.41,'#53433c','brick')
  a.sign('EXIT ONLY',4.28,1.63,.226,.87,.53,'#ebc632','#1f2325')
  a.sign('DO NOT ENTER',3.28,1.63,.119,.94,.53,'#b33329')
  for(let j=0;j<5;j++)shrub(g,-742.45,277.81+j*.79,.63,.61,j)
}
