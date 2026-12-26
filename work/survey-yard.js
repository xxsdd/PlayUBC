import {ShapeUtils,Vector2} from 'three';
import {ringId} from './survey-footprint.js';
import {elevation,streetFixtures} from './survey-faces.js';

// South Campus, 2025 orthophoto. Several GIS extents describe a whole
// concrete apron. Only the smaller raised volumes should block movement.
const parts={
  2658220898:[],1113145669:[],1980850301:[],
  2109363016:[[2.64,-10.23,3.82,3.12],[3.27,-5.71,2.08,3.29],[2.67,-1.16,3.16,2.27]],
  2486924836:[[3.12,-3.76,3.81,5.46]]
};
export function yardObstacles(b){
  const r=b[3][0],items=parts[ringId(r)];
  return items?streetFixtures(elevation({base:0},r,0),items):b[3];
}

const iron='#555859',rim='#c0bdb1',dark='#464443',ochre='#aa947b';
const tops={
  137691085:'#774f44',353505651:'#bebcb2',702552475:'#c4b6a2',
  1661566684:'#83524b',1009982234:'#764d43'
};

// Follow the grade with a fine grid. An empty footprint between the
// paired strips has no building shadow or roof in the 2025 image.
function apron(g,[a,b,c,d],open){
  function pt(u,v){
    const [x,z]=a.map((p,i)=>(p*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v);
    return [x,g.ground(x,z)+.069,z];
  }
  const colors=open?['#807b68','#827d6c','#817c6a']:['#939087','#969389','#99968c'];
  for(let i=0;i<6;i++)for(let j=0;j<12;j++){
    const l=i/6,r=(i+1)/6,t=j/12,k=(j+1)/12;
    const face=[pt(l,t),pt(r,t),pt(r,k),pt(l,k)];
    g.quad(open?face.reverse():face,colors[(i*7+j*j+Math.floor(j/4))%3],'stone');
  }
}

function skin(g,r,h,top,wall,trim,pitch=1.2,concrete=false,wing=false){
  const mat=concrete?'concrete':'metal';
  for(const t of ShapeUtils.triangulateShape(r.map(p=>new Vector2(...p)),[])){
    g.tri(t.reverse().map(i=>[r[i][0],g.base+h,r[i][1]]),top,'metal');
  }
  for(let i=wing?1:0;i<r.length;i++){
    const f=elevation(g,r,i),{L,panel,box}=f;
    const y=Math.min(f.grade(0),f.grade(L),f.grade(L*.5))-.28;
    panel(0,L,y,.03,0,iron,'concrete');
    panel(0,L,.03,h,0,wall,mat);
    panel(0,L,h-.21,h-.1,.014,iron);
    box(L/2,h-.033,0,L+.08,.155,.158,trim);
    box(L/2,.037,0,L+.05,.088,.086,trim);
    const n=Math.ceil(L/pitch);
    for(let k=1;k<n;k++){
      const u=L*k/n;
      if(pitch<.5){
        for(const side of [-1,1]){
          const a=u+side*.055,b=u+side*.014;
          const q=[f.at(a,.06),f.at(b,.06,.043),f.at(b,h-.11,.043),f.at(a,h-.11)];
          g.quad(side===1?q.reverse():q,wall,'metal');
        }
        panel(u-.014,u+.014,.06,h-.11,.043,wall);
      }
      else panel(u-.013,u+.013,.06,h-.19,.012,concrete?'#897a6b':iron,mat);
    }
    box(.058,h*.5,.014,.115,h-.08,.058,trim);
  }
}

function arc(g,p,h){
  // A single rounded outline on the western half of the pad.
  const f=elevation(g,p,0),c='#bc9d78',m=f.L*.5,t=h-1.14;
  skin(g,p,t,c,'#978a7a',c,.55);
  const point=(i,d)=>f.at(m-m*Math.cos(i*Math.PI/12),t+1.14*Math.sin(i*Math.PI/12),d);
  for(let i=0;i<12;i++){
    g.quad([point(i,0),point(i+1,0),point(i+1,-5.46),point(i,-5.46)],c,'metal');
    for(const d of [0,-5.46]){
      const pts=[f.at(m,t,d),point(i+1,d),point(i,d)];
      g.tri(d?pts.reverse():pts,c,'metal');
    }
  }
}

function sheet(f,length,depth,h,col,pitch=.36){
  const n=Math.floor(length/pitch);
  for(let i=1;i<n;i++)f.box(length*i/n,h+.016,-depth*.5,.04,.037,depth-.2,col);
}

// Stadium Road, 2022 lidar: the west wing falls from 5.0 to 2.8 m.
// The east roof stays level at 5.3 m. Interpolate on the actual GIS ends.
function stadiumRoad(g,r){
  const mid=(a,b)=>a.map((v,i)=>v*.53+b[i]*.47);
  const [a,b,c,d]=r,p=mid(a,d),q=mid(b,c),metal='#999b96';
  skin(g,[a,b,q,p],4.9,'#68635e',metal,rim,.43);
  skin(g,[p,q,c,d],2.4,'#777873',metal,rim,.43,false,true);
  const point=(a,b,u,h)=>[a[0]+(b[0]-a[0])*u,g.base+h,a[1]+(b[1]-a[1])*u];
  const high=u=>point(p,q,u,4.62),low=u=>point(d,c,u,2.4);
  g.quad([low(0),high(0),high(1),low(1)],'#bec3c0','metal');
  for(let i=0;i<=27;i++)g.beam(low(i/27),high(i/27),.061,.072,'#dbdbd5','metal');
  for(const i of [0,1]){
    const t=[low(i),point(p,q,i,2.4),high(i)];
    g.tri(i?t.reverse():t,metal,'metal');
  }
  const end=elevation(g,r,3);
  for(const [u,w,h] of [[4.45,2.34,2.13],[8.58,3.52,2.95]]){
    end.box(u,h,.48,w,.131,1.01,'#aeb5b3');
    end.box(u,h-.07,.94,w,.11,.102,iron);
  }
}

// Pale beams, squared pilasters and shadowed bays visible across the
// forecourt in the 2012 UBC photo. These are closed exterior panels.
function court(g,r,h){
  skin(g,r,h,'#605d50','#b39f82','#dfd6bd',2.8,true);
  const e=elevation(g,r,0);
  for(const d of [-4.1,-16.88])e.box(5.59,h+.01,d,10.73,.024,1.39,'#807d72','stone');
  e.box(5.4,h+.01,-10.49,1.47,.024,11.38,'#807d72','stone');
  const f=elevation(g,r,3);
  f.panel(.12,f.L-.14,.06,3.99,.031,'#342e29','concrete');
  for(let i=0;i<5;i++){
    const x=.24+3.75*i;
    f.box(x,1.99,.17,.22,4.05,.4,'#bbaa8d','concrete');
    if(i===4)continue;
    f.panel(x+.12,x+3.63,.11,3.58,.046,'#514b44');
    f.panel(x+.12,x+3.63,2.22,2.29,.057,'#797269');
    f.panel(x+.12,x+3.63,3.36,3.58,.057,'#3e3a35');
    f.panel(x+.12,x+3.63,.1,.82,.065,'#504b45','concrete');
  }
  f.box(7.74,4.22,.17,15.55,.45,.48,ochre,'concrete');
  f.box(7.74,4.46,.17,15.62,.098,.58,rim);
  f.panel(6.45,9.18,4.08,4.37,.429,'#304966');
  const side=elevation(g,r,5);
  side.box(.85,1.26,.032,1.14,2.53,.068,iron);
  side.panel(.35,1.34,.073,2.45,.08,'#d5d5c8');
  side.box(.48,1.05,.119,.059,.2,.071,iron);
  side.box(.85,-.055,.135,1.37,.107,.34,rim,'concrete');
}

export function yard(g,b){
  const r=b[3][0],key=ringId(r),f=elevation(g,r,0),top=tops[key];
  // 2022 lidar heights relative to the centre ground level, compensated
  // for each higher foundation datum in the game's sloping terrain.
  const h=({137691085:2.31,353505651:2.29,702552475:2.29,1661566684:2.23,1009982234:2.22,
    823653182:3.1,816792105:2.78,2353553463:2.94})[key];
  if(parts[key]){
    apron(g,r,key===1980850301);
    for(const [i,p] of yardObstacles(b).entries()){
      const local={...g,base:Math.max(...p.map(x=>g.ground(...x)))+.1};
      const c=[dark,'#bab6a5','#dbd6c6'][i];
      if(key===2486924836)arc(local,p,3.43);
      else skin(local,p,[2.21,2.34,1.72][i],c,'#aaa698',c,.38);
    }
  }else if(top){
    skin(g,r,h,top,'#96958a',iron,.3);
    sheet(f,f.L,key===137691085?2.84:2.29,h,top);
    if(key===1661566684||key===702552475){
      const worn=key===1661566684;
      for(const [u,d,w] of [[10.83,-.92,1.55],[9.74,-1.42,1.1],[7.93,-1.12,1.84],[2.16,-.61,.9]]){
        f.shelf(u-.041,u+.041,h+.055,d-w/2,d+w/2,worn?'#b6a08e':'#977559');
      }
    }
    if(key===1009982234)f.shelf(1.855,3.185,h+.054,-1.535,-.945,'#d0ccc0');
  }else if(key===2157056117)stadiumRoad(g,r);
  else if(key===3034498606)court({...g,base:g.base-.55},r,4.5);
  else if(key===823653182){
    skin(g,r,h,iron,'#c4beaa','#a84130',.34);
    for(let j=0;j<4;j++){
      const e=elevation(g,r,j);
        // The visible band is about 0.45 m deep on the 3.6 m short face.
        e.box(e.L/2,h-.219,.035,e.L+.086,.441,.107,'#9a3d30');
        e.box(e.L/2,h-.454,.045,e.L+.11,.044,.134,'#562d27');
    }
  }else if(key===816792105){
    skin(g,r,h,'#373938','#9e9b8f',iron,.37);
    f.box(-.88,2.29,-2.48,1.84,.109,4.97,'#dedbd4');
    for(let i=0;i<6;i++)f.box(-.88,2.35,-.15-.918*i,1.83,.053,.043,rim);
  }else if(key===2353553463){
    skin(g,r,h,'#464344','#858988','#756f67',.37);
    f.box(3,h+.038,-1.82,5.86,.086,3.42,'#544f4b');
    const [a,b,c,d]=[f.at(5.94,h,-3.67),f.at(11.95,h,-3.67),f.at(11.94,h+.46,-13.73),f.at(5.94,h+.46,-13.61)];
    const atRoof=p=>[p[0],g.base+h,p[2]];
    g.quad([a,b,c,d],'#464344','metal');
    g.quad([atRoof(d),d,c,atRoof(c)],iron,'metal');
    g.tri([a,d,atRoof(d)],iron,'metal');
    g.tri([b,atRoof(c),c],iron,'metal');
    for(const [x,y] of [[a,d],[b,c],[c,d]])g.beam(x,y,.105,.11,'#756f67','metal');
  }
}
