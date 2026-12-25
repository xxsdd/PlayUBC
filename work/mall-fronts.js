// Registered to individual survey edges. The original roofs, ground profiles,
// non-street faces and access footprints stay in place.
import {line,uv,flights} from './boulevard-plan.js';
import {facade} from './boulevard-buildings.js';
import {foundation} from './building-foundations.js';
const schedule=[
  ['VBL10315',[9],'MORRIS AND HELEN BELKIN ART GALLERY','gallery'],
  ['VBL10405',[0],'FREDERIC WOOD THEATRE','theatre'],
  ['VBL10138',[6],'OLD ADMINISTRATION','stone'],
  ['VBL10072',[2],'EARTH SCIENCES BUILDING','timber'],
  ['VBL10060',[0],'H. R. MacMILLAN BUILDING','brick'],
  ['VBL10078',[22,18],'ICICS     /     COMPUTER SCIENCE','fins'],
  ['VBL10377',[0],'LANDSCAPE ARCHITECTURE','studio'],
  ['VBL10181',[0],'THE BARN','wood'],
  ['VBL10215',[11,22],'THUNDERBIRD     /     SELKIRK','residence',23],
  ['VBL10312',[5,7,4],'PONDEROSA COMMONS     /     OAK','precast'],
  ['VBL10310',[5,1,9,10],'PONDEROSA COMMONS     /     ARBUTUS','precast'],
  ['VBL10311',[1],'AUDAIN ART CENTRE','precast'],
  ['VBL10134',[3],'B.C. BINNING STUDIOS','studio'],
  ['VBL10130',[9],'DOROTHY SOMERSET STUDIOS','wood'],
  ['VBL10081',[12],'JACK BELL BUILDING','brick'],
  ['VBL10209',[0],'THEATRE AND FILM','studio',10],
  ['VBL10420',[3,0],'UBC','pump']
];
const dark='#2a3740',ivory='#dedbcf',maple='#bc8653',silver='#a9b2b6',red='#ab392b',blue='#163254';
function mallFace(g,r,y,top,label,type,retail){
  const w=r.L,h=top-y,m=w/2;
  const {block:B,bar,panel:Q,sign}=facade(g,r,y);
  const stone=type==='stone',prefab=type==='precast',timber=type==='timber',fins=type==='fins';
  const wood=type==='wood',brick=['brick','residence'].includes(type);
  const arts=type==='gallery'||type==='theatre',utility=type==='pump';
  const edge=stone?'#c9bfab':brick?'#915d4b':wood?'#805237':arts?'#8a9192':ivory;
  const skin=stone?'stone':brick?'brick':wood?'wood':arts?'metal':'concrete';
  const sill=retail?5.2:-2.3;
  B(m,(h+sill)/2,.17,w-.02,h-sill,.36,edge,skin);
  const head=timber?5.5:prefab?5.2:Math.min(h-.5,4.08);
  B(m,h-.09,.32,w+.10,.23,.72,stone?ivory:dark);
  if(arts||utility){
    for(let x=.25;x<w;x+=.71)B(x,h*.5,.393,.037,h-.25,.104,'#555e62');
    if(!utility){
      Q(.12,w-.12,.15,3.85,.475,dark,'darkglass');
      for(let x=.16;x<w;x+=1.43)B(x,2,.545,.075,3.75,.14,silver);
      if(type==='theatre')for(let x=1;x<w-1;x+=2.74)B(x,h*.5+1.6,.63,.41,h-3.2,.67,'#9a6854','brick');
      else for(let i=0;i<4;i++)B(m-4+i*.27,h*.68,.555,.17,3,.29,red);
    }else{
      for(let i=0;i<16;i++)B(m,2.75+i*.12,.54,w*.82,.063,.25,dark);
      return;
    }
  }else{
    const n=Math.max(3,Math.round(w/(prefab?3.34:stone?3.65:timber?2.57:3.12)));
    const pitch=w/n,levels=Math.max(1,Math.round((h-head)/(prefab?3.16:4.19))),rise=(h-head)/levels;
    for(let j=0;j<n;j++){
      const a=pitch*j,x=a+pitch*.5;
      if(!retail){
        Q(a+.07,a+pitch-.07,.33,head-.08,.395,'#547380','darkglass');
        B(x,head/2,.463,.069,head,.13,dark);
        B(a+.07,head/2,.51,brick||stone?.42:.14,head,.31,brick||stone?edge:silver,skin);
      }
      for(let k=0;k<levels;k++){
        const b=head+rise*k,shift=(k*5+j*7)%11,skip=prefab&&shift===0;
        if(prefab)Q(a+.013,a+pitch-.013,b,b+rise-.02,.367,shift<4?'#959899':'#deded6','concrete');
        if(skip)continue;
        const inset=stone?.63:brick?.36:prefab?.46:.095;
        const dx=prefab?(shift%2?.16:-.16):0;
        const bottom=b+Math.min(rise*.29,stone?.86:prefab?.72:.51),high=b+rise-(stone?.56:.24);
        const L=a+inset+dx,R=a+pitch-inset+dx;
        Q(L,R,bottom,high,.42,shift===1?'#8c9999':fins?'#466875':'#65828c',shift===3?'warmglass':'glass');
        B(x+dx,(bottom+high)/2,.46,.069,high-bottom,.114,stone?ivory:dark);
        if(stone||brick){
          B(x,bottom,.511,R-L+.38,.177,.36,ivory,'stone');
          B(x,high-.61,.458,R-L,.07,.09,ivory);
          if(stone)for(const u of [L,R])B(u,(bottom+high)/2,.48,.109,high-bottom,.18,ivory,'stone');
        }
      }
      if(timber||fins)B(a+.076,(head+h)/2,.59,.16,h-head,fins?1.08:.48,fins?ivory:silver);
    }
    if(!prefab)for(let k=0;k<levels;k++)B(m,head+rise*k,.49,w,.18,.39,stone?ivory:dark,'concrete');
    if(timber){
      B(m,5.14,1.9,w,.26,3.67,maple,'wood');
      B(m,5.31,3.72,w,.37,.16,dark);
      for(let i=0;i<11;i++){
        const a=(i+.5)*w/11;
        B(a,4.87,2,.21,.36,3.6,maple,'wood');
        for(const s of [-1,1])bar([a,.19,3.24],[a+2.05*s,4.96,3.24],.33,maple,'wood');
        B(a,-.42,3.24,.79,1.5,.78,'#797d78','concrete');
      }
    }
    if(wood)for(let i=.1;i<w;i+=.20)B(i,head-.27,.537,.079,.62,.16,maple,'wood');
  }
  if(!label||retail)return;
  const span=Math.min(w*.86,Math.max(4.8,label.length*.29)),accent=arts?red:blue;
  B(m,1.55,.635,4.4,3.72,.48,dark);
  for(const s of [-1,1]){
    for(let i=0;i<2;i++){
      const x=m+s*(.521+1.05*i);
      Q(x-.485,x+.485,.12,2.74,.889,'#698188','glass');
      B(x+.492*s,1.41,.92,.075,2.79,.13,silver);
      B(x,1.31,.953,.97,.058,.028,ivory);
    }
    B(m+s*.145,1.25,1.01,.064,.82,.07,ivory);
    bar([m+s*(span*.5-.29),3.39,2.22],[m+s*(span*.5-.29),4.27,.53],.041,dark);
  }
  B(m,3.25,1.39,span+.29,.19,2.31,arts?red:silver);
  B(m,3.12,1.71,span-.44,.038,.121,'#ffeccb','light');
  sign(label,m,3.32,2.563,span,.517,accent);
  sign('UBC',m-2.55,1.61,.762,.68,.79,blue);
}
export function mallFronts(g,buildings){
  scarfe(g); entranceSteps(g);
  for(const [id,edges,name,kind,size] of schedule){
    const b=buildings.find(b=>b[6]===id&&(!size||b[3][0].length===size));
    if(!b)continue;
    const p=b[3][0],top=foundation(b).base+b[1];
    for(const i of edges){
      const r=line(uv(p[i]),uv(p[(i+1)%p.length]));
      const y=g.ground(...r.at(r.L/2,.55))+.09;
      mallFace(g,r,y,top,i===edges[0]?name:'',kind,id==='VBL10312'&&i===7||id==='VBL10310'&&i===1);
    }
  }
}

function entranceSteps(g){
  for(const {wall,m,w,d,n,rise} of flights){
    for(let i=0;i<n;i++){
      const t=i===0?0:d+.42*i,end=d+.42*(i+1),mid=(t+end)/2
      const {block:B}=facade(g,wall,g.ground(...wall.at(m,mid)))
      B(m,(n-i)*rise-.5,mid,w,1,end-t,'#aba79e','concrete')
      B(m,(n-i)*rise-.024,end-.039,w+.014,.058,.081,ivory)
    }
  }
}

function scarfe(g){
  // Keep the surveyed library, stairs and rear lecture blocks.
  const r=line([-485.7,113.32],[-549.8,113.42])
  const {block:B,panel:Q}=facade(g,r,94.18)
  for(let i=0;i<15;i++){
    const a=i*r.L/15,b=a+r.L/15
    B(a+.16,7.1,.4,.39,17.67,.84,ivory,'concrete')
    for(let j=0;j<4;j++){
      const f=.11+j*3.91
      Q(a+.36,b-.06,f,f+2.87,.55,'#536e7d','glass')
      B((a+b)/2,f+3.33,.42,b-a,1.05,.85,'#c6bcab','concrete')
      B((a+b)/2,f+2.05,.63,b-a,.086,.15,silver)
      for(let k=1;k<3;k++)B(a+.26+k*1.29,f+1.45,.64,.089,2.91,.16,silver)
      B((a+b)/2,f+2.93,.89,b-a,.15,.63,ivory)
    }
  }
  B(r.L/2,15.99,.57,r.L,.39,1.34,'#ae9b89')
  const front=line([-470.92,171.3],[-470.92,155.7])
  const {block:D,panel:R,sign,bar}=facade(g,front,g.ground(...front.at(7.8,1)))
  D(7.8,2.37,.11,15.49,5.48,.7,dark)
  for(let i=0;i<12;i++){
    const x=.19+i*1.27
    R(x,x+1.22,.09,4.51,.52,'#45626a','darkglass')
    D(x,2.25,.62,.08,4.62,.19,silver)
    if(i>3&&i<8)D(x+(i%2?.17:1.08),1.26,.77,.048,.72,.17,ivory)
  }
  for(const x of [1.45,4.02,11.62,14.16]){
    D(x,2.39,1.53,.33,4.89,.4,ivory,'concrete')
    bar([x,3.8,1.53],[x,4.76,3.07],.11,dark)
  }
  D(7.8,4.94,1.33,15.93,.35,3.56,dark)
  D(7.8,4.73,1.55,15.74,.14,3.01,maple,'wood')
  sign('NEVILLE SCARFE   /   FACULTY OF EDUCATION',7.8,4.97,3.15,12.98,.57,blue)
}
