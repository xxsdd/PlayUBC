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
export const avenueSites=Object.fromEntries([...Object.keys(palette),'VBL10327','VBL10266','VBL10328','VBL10359','VBL10252','VBL10411','VBL10216','VBL10278'].map(id=>[id,[avenueBuilding,()=>[],true]]));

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

function chemistry(g,b){
  const p=b[3][0],r=line(uv(p[3]),uv(p[0])),w=r.L,y=g.ground(...r.at(27,2))+.09
  const {block:B,panel:Q,sign,bar}=facade(g,r,y)
  const white='#d9d8d1',shade='#252b2c',step='#aea99c'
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
  const wall=chem?'#cfcabc':hen?'#e4e3dc':lsk?'#bab9af':geo?'#a9a797':'#b2ae9d'
  const trim='#e6e3d9',slate='#777870',rock='#a4a097',blue='#143253'
  const top=g.base+(chem?19.95:hen?12.16:lsk?17.66:geo?9.69:9.43)
  for(const t of ShapeUtils.triangulateShape(p.map(a=>new Vector2(...a)),[]))
    g.tri(t.map(i=>[p[i][0],top,p[i][1]]),'#888984','concrete')
  for(const [i,r] of edges.entries()){
    const w=r.L,m=w/2,y=g.ground(...r.at(m,1)),h=top-y
    const {block:B,panel:Q,bar,sign,P}=facade(g,r,y)
    const stone=(x,H,d,W,T,D,c=wall)=>B(x,H,d,W,T,D,c,'stone')
    Q(0,w,-6,h,0,wall,chem?'stone':'concrete')
    B(m,h-.03,0,w+.12,.19,.45,chem?trim:slate)
    if(w<2.3)continue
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
    if(chem&&[10,12,14].includes(i)){
      const center=i===12
      const n=center?1:4,dx=w/n
      for(let j=0;j<n;j++){
        const x=(j+.5)*dx,D=center?1.26:.84,span=center?6.45:4.35
        stone(x,6.24,D*.5,span+.54,14.46,D)
        stone(x,13.54,D*.51,span+.68,.29,D+.26,trim)
        for(let k=0;k<2;k++){
          const f=.7+k*6.17
          pane(x,f,span,4.82,D+.046,5,6,trim)
          for(let q=1;q<5;q++)B(x+span*(q/5-.5),f+2.41,D+.19,.136,4.89,.234,trim,'stone')
          B(x,f+2.39,D+.19,span,.146,.2,trim)
        }
        const R=center?2.37:1.51,F=14.36
        pane(x,F,R*2,2.24,.06,3,3)
        for(let k=0;k<14;k++){
          const point=t=>[x+R*Math.cos(t),F+2.24+.71*Math.sin(t),.17]
          const a=point(Math.PI*k/14),c=point(Math.PI*(k+1)/14)
          bar(a,c,.19,trim,'stone')
          g.tri([P(x,F+2.2,.084),P(a[0],a[1],.084),P(c[0],c[1],.084)],'#405461','darkglass')
        }
      }
      if(center){
        for(const x of [1.15,w-1.15]){
          stone(x,h*.5+.88,.73,2.26,h+2.8,1.7,'#bdb8ab')
          stone(x,h+2.35,.73,2.5,.27,1.94,trim)
          for(let k=0;k<5;k++)stone(x-.87+k*.43,h+1.83,1.62,.22,.65,.28)
          for(const z of [3,10.5,17])pane(x,z,.8,2.78,1.63,2,3)
        }
        stone(m,h+.63,.49,w-4.3,1.4,1.09)
        entry(m,1.48,4.81,'CHEMISTRY')
      }else for(const x of [.52,w-.52]){
        stone(x,h*.5+.66,.61,1.08,h+2.25,1.48,'#bdbbb1')
        stone(x,h+1.76,.61,1.37,.25,1.7,trim)
        B(x,h*.49,1.43,.106,h,.132,'#5c7973')
      }
      for(let j=0;j<17;j++)B(m,1.09+j*1.09,.015,w,.026,.034,'#978f82')
      continue
    }
    if(hen&&[1,3,5].includes(i)){
      if(i===3){
        for(let j=0;j<3;j++){
          const x=(j+.5)*w/3
          entry(x,.29,4.03,'HENNINGS',.78)
          stone(x,5.32,.78,w/3,2.26,1.49,trim)
          pane(x,7.36,3.45,3.65,.09,4,3)
        }
        for(let j=0;j<=3;j++)stone(w*j/3,3.64,.95,.74,8.53,2.04,rock)
        continue
      }
      const x=i===1?w-3.12:3.12
      stone(x,h*.51,.56,6.1,h+1.33,1.3,rock)
      stone(x,h+.69,.6,6.31,.21,1.49,trim)
      for(const f of [1.67,7.2])pane(x,f,3.72,3.96,1.25,4,3)
      for(let k=0;k<9;k++)bar([x-2.1+k*.47,11.58+.41*Math.sin(k*.35),1.41],[x-2.1+(k+1)*.47,11.58+.41*Math.sin((k+1)*.35),1.41],.26,trim)
      for(let j=0;j<5;j++){
        const a=(i===1?0:6.2)+(j+.5)*(w-6.2)/5
        for(let k=0;k<2;k++)pane(a,1.66+k*5.39,4.42,3.62,.106,5,4,'#9c9e98')
      }
      stone(m,.68,.14,w,1.22,.35,rock)
      continue
    }
    if(lsk&&[1,5,9].includes(i)){
      const center=i===5,n=center?4:i===1?9:11,dx=w/n
      if(center)stone(m,h/2+.38,.12,w,h+1,.47,wall)
      const d=center?.45:.13
      for(let j=0;j<n;j++){
        const a=j*dx,x=a+dx/2
        for(let k=0;k<4;k++){
          const f=h-(4-k)*4.28+.29
          pane(x,f,dx-(center?.82:.28),3.45,d+(k<2?.27:0),k===3?3:2,k===2?1:3,k<3?ink:trim,k===2?'#324c66':'#51636c')
        }
        stone(a,h/2,d+.12,center?.57:.27,h+.16,.57)
        if(!center)stone(a,4.01,d+.33,.28,9.21,.54,rock)
      }
      stone(m,h-8.92,.45,w,.33,1,rock)
      if(i===1){
        const x=w-5.22
        entry(x,.82,5.56,'6356   AGRICULTURAL ROAD',.66)
        B(x,4.23,2.37,8.65,.42,5.05,ink)
        B(x,4.48,2.37,8.74,.12,5.16,steel)
        for(const s of [-1,1]){
          stone(x+s*6.03,.69,2.15,5.49,2.45,2.89,'#777873')
          bar([x+s*2.91,.94,7.26],[x+s*2.91,1.7,5.24],.06,ink)
          for(const a of [5.24,7.26])bar([x+s*2.91,.03,a],[x+s*2.91,a>6?.94:1.7,a],.055,ink)
        }
        sign('Leonard S. Klinck Building',x-5.88,1.64,3.65,4.47,.81,blue)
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
  B(-498.8,9,-51,33.34,21.92,33.33,brick,'stone')
  B(-498.8,20.02,-51,33.7,.22,33.68,rim)
  for(const [a,c] of [[5,6],[8,28],[29,30],[31,32]]){
    const wall=line(p[a],p[c]),{panel:Q,block:D}=facade(g,wall,y),w=wall.L
    const count=Math.round(w/5.16),dx=w/count
    for(let j=0;j<count;j++){
      const x=j*dx
      D(x+dx/2,3,.27,dx,7,.55,night)
      Q(x+.18,x+dx-.18,1.37,5.82,.57,glass,'darkglass')
      D(x+.31,3.24,.78,.72,7.5,1.71,brick,'stone')
      for(let i=0;i<3;i++){
        D(x+dx/2,6.09+i*.23,.64,dx,.12,.4,rim)
        const f=7.78+4.14*i
        D(x+dx/2,f+1.25,.14,dx-1.04,2.57,.31,night)
        Q(x+.65,x+dx-.65,f+.09,f+2.44,.31,glass,'darkglass')
        for(let k=1;k<3;k++)D(x+.65+(dx-1.3)*k/3,f+1.24,.35,.092,2.48,.1,night)
      }
    }
  }
  // Barrel-vault skylight over the teaching block.
  for(let j=0;j<18;j++){
    const arc=(k,v)=>[-499+5.33*Math.cos(k*Math.PI/18),20.15+4.93*Math.sin(k*Math.PI/18),v]
    const a=arc(j,-67.7),c=arc(j+1,-67.7)
    g.tri([P(-499,20.14,-67.7),P(...a),P(...c)],clear,'glass')
    g.quad([a,c,arc(j+1,-34.4),arc(j,-34.4)].map(q=>P(...q)),clear,'glass')
    bar(a,c,.29,ink);bar(a,arc(j,-34.4),.12,ink)
    if(j%2===1)bar([a[0],20.15,a[2]],a,.105,ink)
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
