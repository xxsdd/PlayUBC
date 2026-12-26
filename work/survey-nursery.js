import {elevation,ribbon,streetFixtures} from './survey-faces.js';
import {ringId} from './survey-footprint.js';

const iron='#414c4f',zinc='#aeb6af',sill='#777871',roof='#414549';

// Open north edge. Dimensions of each bay follow the concrete returns
// visible in the orthophoto, independent of the former OSM building tag.
const posts=[.15,4.1,8,11.8,15.7,19.2,27.5],depths=[12,8.3,8.4,9,8.8,8.2,12.2];
function bays(){
  const items=[[13.825,-1.37,27.8,.61]];
  posts.forEach((x,i)=>items.push([x,-1.68-depths[i]/2,.53,depths[i]]));
  for(let i=0;i<6;i++)items.push([(posts[i]+posts[i+1])/2,-4.93,posts[i+1]-posts[i]-.58,6.5]);
  return items;
}
export function nurseryObstacles(b){return streetFixtures(elevation({base:0},b[3][0],2),bays())}

function yard(g,f){
  for(const [x,z,w,d] of bays().slice(0,8)){
    const n=Math.ceil(Math.max(w,d)/1.7);
    for(let i=0;i<n;i++){
      const u=x+(w>d?w*((i+.5)/n-.5):0),v=z+(w>d?0:d*((i+.5)/n-.5));
      const y=f.grade(u,v);
      const rows=d>w&&x>.3&&x<27&&v<-5.6?3:4;
      for(let j=0;j<rows;j++)f.box(u,y+.08+j*.62,v,(w>d?w/n:w)-.012,.612,(w>d?d/n:d)-.012,j===rows-1?'#9b978a':sill,'concrete');
    }
  }
  bays().slice(8).forEach(([x,z,w,d],i)=>{
    const color=['#c5c5b9','#363840','#735540','#d3d4ca','#babeb9','#292f34'][i];
    const p=(j,k)=>{
      const u=x+w*(j/6-.5),v=z+d*(k/9-.5);
      const h=Math.sin(j*Math.PI/6)*Math.sin(k*Math.PI/9);
      return f.at(u,f.grade(u,v)-.13+Math.sqrt(Math.abs(h))*(1.36+.25*Math.sin(j*8+k*3+i)),v);
    };
    for(let j=0;j<6;j++)for(let k=0;k<9;k++)
      g.quad([p(j,k),p(j,k+1),p(j+1,k+1),p(j+1,k)],color,i===2?'stone':'matte');
  });
}

function door(f,x,w=1.18){
  const y=f.grade(x)+.035,l=x-w/2,r=x+w/2;
  f.box(x,y+1.12,.085,w+.14,2.28,.115,iron);
  f.panel(l,r,y,y+2.16,.154,'#73827d');
  if(w<1.5){
    f.panel(l+.14,r-.14,y+.91,y+1.97,.171,'#83a8a5','warmglass');
    f.box(r-.097,y+1,.198,.04,.31,.08,zinc);
  }else for(let v=.18;v<2.14;v+=.21)f.panel(l,r,y+v,y+v+.022,.172,'#485354');
  f.box(x,y+2.27,.12,w+.24,.076,.31,iron);
}

// Local plan runs along the eave then inward. Vertical offsets are
// relative to the highest foundation, not LiDAR centre-ground.
export function nursery(g,b){
  const r=b[3][0],id=ringId(r),site=b[6];
  if(site==='way/98828747')return yard(g,elevation(g,r,2));
  const f=elevation(g,r,+(site==='VBL10005'||site==='VBL10337'&&id===376301988));
  const pt=(x,y,z)=>f.at(x,y,-z);
  const bar=(a,b,w=.06,c=iron)=>g.beam(a,b,w,w,c,'metal');
  function wing(x,z,l,d,h,col,glass=false){
    const ring=[[x,z],[x+l,z],[x+l,z+d],[x,z+d]].map(([u,v])=>{
      const [a,,c]=pt(u,0,v);return [a,c];
    });
    const faces=ring.map((_,i)=>{
      const a=elevation(g,ring,i),m=a.L;
      const y=glass?Math.min(a.grade(0),a.grade(m))+.15:Math.max(a.grade(0),a.grade(m))+.18;
      a.panel(0,m,-5,y,0,sill,'concrete');
      if(glass){
        a.panel(0,m,y,h,0,iron);
        const n=Math.ceil(m/.97);
        for(let k=0;k<n;k++){
          const u=m*k/n+.035,v=m*(k+1)/n-.035;
          a.panel(u,v,y+.04,h-.55,.021,(i+k)%4?col:'#8c9992',(i+k)%9?'glass':'warmglass');
          a.panel(u,v,h-.5,h-.04,.021,'#b3bfbb','glass');
          const foot=Math.max(a.grade(u),a.grade(v))+.21;
          a.panel(u-.035,v+.035,y,foot,.041,'#838780','concrete');
          a.box((u+v)/2,foot,.066,v-u+.07,.09,.12,zinc);
          if(k%3===0)a.box(u-.034,(y+h)/2,.065,.064,h-y,.088,zinc);
        }
        a.box(m/2,h-.525,.044,m,.05,.056,zinc);
        a.box(m/2,h-1.69,.044,m,.044,.044,zinc);
        if(m>15)for(const s of [.12,.88]){
          const x=m*s;
          bar(a.at(x-1.6,a.grade(x-1.6),.071),a.at(x+1.6,h-.55,.071),.038,zinc);
        }
      }else{
        a.panel(0,m,y,h,0,col,'wood');
        for(let u=.4;u<m-.1;u+=.46)a.panel(u,u+.021,y,h,.011,'#686965','wood');
      }
      a.box(m/2,h-.04,.047,m+.19,.15,.19,glass?zinc:iron);
      if(!glass)a.box(m/2,y,.03,m,.095,.11,iron);
      return a;
    });
    const flat=(c)=>f.box(x+l/2,h+.048,-z-d/2,l+.3,.155,d+.3,c);
    function ridge(rise,tone,field=false){
      const m=z+d/2,top=h+rise,trim=glass?zinc:iron;
      for(const j of [1,3]){
        const a=faces[j];
        g.tri([a.at(0,h),a.at(d,h),a.at(d/2,top)],col,glass?'glass':'wood');
        if(glass)for(let u=.65;u<d-.2;u+=.65)bar(a.at(u,h,.02),a.at(u,h+rise*(1-Math.abs(2*u/d-1)),.02),.046,zinc);
      }
      for(const s of [-1,1]){
        const p=(u,t)=>pt(x+u,top-rise*t,m+s*t*d/2);
        const t=1+.28/d;
        g.quad([p(-.14,0),p(l+.14,0),p(l+.14,t),p(-.14,t)],tone,glass?'glass':'metal');
        const n=Math.ceil(l/(glass ? .87 : 1.31));
        for(let k=0;k<=n;k++){
          const u=-.14+(l+.28)*k/n;
          bar(p(u,0),p(u,t),(k===0||k===n) ? .115 : .044,trim);
        }
        if(glass)for(const v of [.34,.68])bar(p(0,v),p(l,v),.043,zinc);
        if(field)for(const [u,v] of [[16.7,36],[6.5,8.2]]){
          const q=(a,t)=>p(a,t).map((c,i)=>i===1?c+.07:c);
          g.quad([q(u,.02),q(v,.02),q(v,.48),q(u,.48)],'#48483f','darkglass');
          for(let j=0;j<=3;j++)bar(q(u,.02+.15*j),q(v,.02+.15*j),.052,sill);
        }
      }
      bar(pt(x-.17,top,m),pt(x+l+.17,top,m),.119,trim);
    }
    return {faces,flat,ridge};
  }

  if(id===1195332264){
    const head=wing(0,0,15.24,7.84,3.24,'#bbb9ad');
    head.flat('#92918b');
    door(head.faces[1],3.57,2.82);
    ribbon(head.faces[0],3.3,9.1,1.07,2.57,.059,1.21);
    f.box(8.25,3.49,-2.32,1.44,.26,1.46,zinc);
    f.box(8.25,3.65,-2.32,1.12,.12,1.14,'#91a5ab','glass');
    for(const [z,h,rise,c] of [[12.65,1.93,1.92,'#8da29c'],[26.59,2.24,1.54,'#a6b1aa']]){
      wing(2.36,z-4.97,3.78,5.08,h-.31,c,true).flat('#829495');
      const hall=wing(-6.43,z,21.66,8.8,h,c,true);
      hall.ridge(rise,c);
      door(hall.faces[1],4.4,1.4);
      for(const u of [2.3,7.4,12.4,19.5]){
        const a=hall.faces[2],y=a.grade(u);
        a.box(u,y+.62,.19,.76,.82,.45,zinc);
        for(let j=0;j<7;j++)a.panel(u-.32,u+.32,y+.32+.085*j,y+.37+.085*j,.43,iron);
      }
    }
    return;
  }
  if(id===3061358548||id===2217510391){
    const west=id===3061358548;
    const house=wing(0,0,f.L,west?6.27:6.79,west?1.38:.96,west?'#7d8c82':'#849789',true);
    house.ridge(west?1.36:1.34,west?'#6a746e':'#74847a');
    door(house.faces[3],west?3.13:3.39,1.34);
    return;
  }
  if(id===1420994898||id===376301988){
    // Campbell presents one level at the boardwalk and a lower one
    // to the descending garden. Its green metal rim returns around a well.
    const admin=id===1420994898,l=f.L,d=admin?18.84:10.73,h=admin?4.49:2.58;
    const {faces}=wing(0,0,l,d,h,admin?'#967e64':'#b8b7a8');
    for(let j=0;j<4;j++){
      const a=faces[j],n=admin?5:3,w=a.L/n;
      for(let i=0;i<n;i++){
        const x=(i+.5)*w;
        if(j===0&&i===(n>>1)){
          door(a,x,1.34);
          if(admin){
            a.box(x,2.39,.36,3.18,.14,1.04,iron);
            for(const sign of [-1,1])a.box(x+sign*.94,1.09,.102,.41,2.44,.14,'#584b40','wood');
            ribbon(a,x-.75,x+.75,2.5,2.91,.08,.5,0,iron);
          }
          continue;
        }
        const half=admin ? 1.27 : .93;
        ribbon(a,x-half,x+half,.76,h-.55,.071,1.05,i+j,iron);
        a.box(x,.703,.084,2*half+.2,.107,.23,zinc);
        if(admin){
          a.box(i*w,2.17,.096,.16,4.59,.21,iron,'wood');
          a.box(x,3.37,.099,half*2,.071,.13,iron);
          if(j===2)ribbon(a,x-half,x+half,-2.16,-.54,.071,1.05,i);
        }
      }
      if(admin){
        if(j===0)for(const s of [-1,1])a.box(a.L/2+s*(a.L/4+.39),-.22,.09,a.L/2-.68,.34,.26,iron);
        else a.box(a.L/2,-.22,.09,a.L+.21,.34,.26,iron);
      }
    }
    const e=admin ? .55 : .28,k=admin?5.2:d/2,t=admin?6.21:4.27;
    const ring=(a,b,y)=>[[a,b],[l-a,b],[l-a,d-b],[a,d-b]].map(([x,z])=>pt(x,y,z));
    const edge=ring(-e,-e,h),rim=ring(k,admin?5.01:k,t);
    f.box(l/2,h-.04,-d/2,l+2*e,.09,d+2*e,iron,'wood');
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      bar(edge[i],edge[j],.21,admin?'#53635a':zinc);
      bar(edge[i],rim[i],.073,iron);
      if(admin||i===0)bar(rim[i],rim[j],.12,iron);
      if(!admin&&i%2)g.tri([edge[i],edge[j],rim[i]],roof,'metal');
      else g.quad([edge[i],edge[j],rim[j],rim[i]],roof,'metal');
    }
    if(admin){
      const well=ring(k,5.01,4.7);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        g.quad([well[i],well[j],rim[j],rim[i]],'#56615a','metal');
      }
      g.quad(well,'#716f65','metal');
      for(const [x,z] of [[6.3,7],[8.2,9.4],[8.4,12.4]])f.box(x,5,-z,.33,.69,.33,zinc);
    }else for(let j=0;j<5;j++)f.box(l/2-2.8+j*1.4,t-.09,-k-.54,.24,.41,.26,zinc);
    return;
  }
  if(id===2122260865){
    // Two aligned but unequal half spans at the step in the south wall.
    const a=wing(0,0,3.74,5.21,.94,'#757776');
    const c=wing(3.74,0,6.8,5.8,1.74,'#868581');
    a.ridge(1.32,'#424447');c.ridge(1.48,'#34383b');
    door(c.faces[1],2.9,2.31);
    ribbon(c.faces[2],.94,4.54,.55,1.43,.057,1.2);
    return;
  }
  if(id===339395565){
    // The blue shelter has a continuous barrel vault, not a ridge.
    const a=wing(0,.19,f.L,6.3,.85,'#93a1a2');
    const arc=[.85,1.4,1.81,2.09,2.28,2.38,2.4,2.38,2.28,2.09,1.81,1.4,.85];
    const q=(x,i)=>pt(x,arc[i],.19+i*.525);
    for(let i=0;i<12;i++){
      g.quad([q(0,i),q(f.L,i),q(f.L,i+1),q(0,i+1)],'#7ca7c2','metal');
      for(let k=0;k<=8;k++)bar(q(f.L*k/8,i),q(f.L*k/8,i+1),.044,'#6993af');
      for(const x of [0,f.L])g.tri([pt(x,.85,3.34),q(x,i),q(x,i+1)],'#92b3c7','metal');
    }
    door(a.faces[3],3.15,2.13);
    return;
  }
  if(id===3198480435){
    const a=wing(0,0,f.L,7.76,3.23,'#b8b6a6');
    a.ridge(.11,'#686a6c');
    door(a.faces[2],2.35);
    ribbon(a.faces[2],4.4,9.8,1.07,2.21,.057,1.34);
    f.box(2.4,3.48,-7.14,.17,.78,.18,zinc);
    return;
  }
  if(id===1435986370){
    const a=wing(0,0,f.L,7.54,2.2,'#a8a99b');
    a.ridge(2.24,roof,true);
    for(const x of [4.1,12.4,29.3])door(f,x,x===12.4?3.17:1.16);
    for(const x of [5.5,17.8,23.2,31.1])ribbon(f,x,x+(x<6?2.43:4.13),.86,1.88,.059,1.31);
    for(const x of [8.5,16.6])f.box(x,.7,.17,.16,2.95,.32,iron);
    door(a.faces[3],3.7,2.54);
    return;
  }
  if(id===2092073676){
    const a=wing(0,0,f.L,3.48,3.31,'#857d6e');
    a.flat('#42474b');door(a.faces[3],1.74);
    for(const u of [2.1,8.2]){
      f.box(u,2.1,.043,.93,.53,.11,iron);
      for(let i=0;i<6;i++)f.box(u,1.91+i*.078,.104,.88,.018,.07,zinc);
    }
  }
}
