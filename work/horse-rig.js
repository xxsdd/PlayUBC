// Grey sport horse. Cross sections in metres, +Z forward. All stationary
// details on each bone share a single draw call, including mane and tack.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {S,mix,clamp} from './horse-motion.mjs';
const {sin,cos,PI,abs,min,max,hypot,sqrt}=Math,tau=2*PI;
const V=(...p)=>new T.Vector3(...p),up=V(0,1,0);
const pearl=0xf4f0e7,coat=0xe5e5e1,shade=0xc8cbd0,blue=0x8f99a4,slate=0x626977,
      horn=0x38343a,sole=0x222329,strap=0x39242a,hide=0x684033,edge=0x995536,
      wool=0x154452,welt=0xd9b576,steel=0xb8c4c8,gold=0xe5bc75;
function bone(parent,name,x=0,y=0,z=0){
  const b=new T.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);return b;
}
// Each rig owns its transforms. Immutable anatomy and tack are shared by
// all riders so a busy spawn does not rebuild the geometry for every guest.
let anatomy,reinTemplate;
function workshop(){
  if(anatomy){
    let index=0;
    const skip=()=>{};
    return {oval:skip,loft:skip,tube:skip,ring:skip,finish(b){
      b.add(anatomy[index++].clone());return b;
    }};
  }
  anatomy=[];
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,side:T.DoubleSide});
  let parts=[];
  function add(g,col,x=0,y=0,z=0){
    g.translate(x,y,z);
    if(!g.getAttribute('color')){
      const c=new T.Color(col),a=new Float32Array(3*g.attributes.position.count);
      for(let i=0;i<a.length;i+=3)c.toArray(a,i);
      g.setAttribute('color',new T.BufferAttribute(a,3));
    }
    g.deleteAttribute('uv');parts.push(g);
  }
  function finish(b){
    const geom=mergeGeometries(parts);parts=[];
    const obj=new T.Mesh(geom,mat);
    obj.castShadow=obj.receiveShadow=true;anatomy.push(obj.clone());b.add(obj);return b;
  }
  function oval(col,x,y,z,w,h,d,tilt=0,bank=0){
    add(new T.SphereGeometry(1,14,10).scale(w,h,d).rotateX(tilt).rotateZ(bank),col,x,y,z);
  }
  function tube(col,r,pts){
    const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
    add(new T.TubeGeometry(curve,Math.max(2,(pts.length-1)*4),r,7,false),col);
  }
  function ring(col,x,y,z,r,t=.006,rot=PI/2){
    add(new T.TorusGeometry(r,t,6,18).rotateY(rot),col,x,y,z);
  }
  // Cubic loft. Each row = [station, width radius, low, high, tint, lateral centre].
  function loft(rows,long=false,n=20,res=3){
    const pts=[],rgb=[],idx=[],color=rows.map(r=>new T.Color(r[4]??coat));
    for(let i=0;i<=(rows.length-1)*res;i++){
      const j=min(rows.length-2,Math.floor(i/res)),t=i/res-j;
      const f=k=>{
        const [a,b,c,d]=[-1,0,1,2].map(o=>rows[clamp(j+o,0,rows.length-1)][k]||0);
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
      };
      const s=f(0),r=max(.0005,f(1)),lo=f(2),hi=f(3),xc=f(5);
      const c=color[j].clone().lerp(color[j+1],t);
      for(let q=0;q<n;q++){
        const angle=tau*q/n,x=xc+r*cos(angle),a=sin(angle),h=mix(lo,hi,.5+.5*a);
        const light=long?.91+.09*a:1;
        if(long)pts.push(x,h,s);else pts.push(x,s,h);
        rgb.push(c.r*light,c.g*light,c.b*light);
        if(!i)continue;
        const u=(i-1)*n+q,v=(i-1)*n+(q+1)%n;
        if(long)idx.push(u,v,v+n,u,v+n,u+n);else idx.push(u,u+n,v+n,u,v+n,v);
      }
    }
    const end=pts.length/3-n;
    for(let j=1;j<n-1;j++)if(long)idx.push(0,j+1,j,end,end+j,end+j+1);
    else idx.push(0,j,j+1,end,end+j+1,end+j);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(idx);g.computeVertexNormals();add(g);
  }
  return {finish,loft,tube,ring,oval};
}
export function horseRig(floor){
  const root=new T.Group();root.name='Horse';
  const frame=bone(root,'Withers & back'),body=bone(frame,'Barrel',0,-1.18,0);
  const seat=bone(body,'Seat',0,1.552,-.065);
  const {finish,loft,tube,ring,oval}=workshop();
  loft([
    [-1.014,.026,1.11,1.23,shade],[-.962,.177,1.015,1.35,shade],[-.83,.292,.936,1.471,coat],
    [-.64,.346,.926,1.533,pearl],[-.48,.322,.912,1.514,pearl],[-.34,.309,.843,1.462,coat],
    [-.16,.358,.793,1.435,coat],[.072,.375,.771,1.449,coat],[.28,.351,.804,1.525,pearl],
    [.46,.30,.833,1.582,pearl],[.66,.283,.864,1.523,coat],[.792,.226,.932,1.393,coat],
    [.89,.121,1.014,1.248,shade],[.919,.03,1.075,1.17,shade]
  ],true,32,4);
  for(const b of [-1,1]){
    oval(coat,b*.201,1.152,.584,.132,.317,.214,-.37);
    oval(0xd5d6d5,b*.177,1.01,.693,.098,.164,.129,.08);
  }
  // Saddle cloth, girth, seat, cantle, pommel and irons.
  oval(wool,0,1.422,-.067,.30,.077,.444);
  oval(hide,0,1.49,-.08,.244,.073,.336);
  oval(strap,0,1.53,-.329,.206,.092,.118,.45);
  oval(edge,0,1.539,.197,.18,.073,.074);
  for(const b of [-1,1]){
    const path=(color,r,pts)=>tube(color,r,pts.map(([x,y,z])=>[b*x,y,z]));
    oval(wool,b*.274,1.314,-.061,.064,.249,.423,0,b*.46);
    path(welt,.011,[[.215,1.468,-.38],[.31,1.349,-.452],[.369,1.17,-.343],[.39,1.117,-.10],[.365,1.13,.19],[.307,1.31,.309]]);
    for(let j=0;j<5;j++)path(0x397079,.004,[[.374,1.18,-.288+j*.086],[.335,1.30,-.388+j*.086]]);
    oval(hide,b*.31,1.327,.06,.062,.242,.205,.24,b*.47);
    path(strap,.027,[[.30,1.35,.227],[.358,1.17,.242],[.334,.994,.229],[.256,.877,.226],[.116,.8,.217],[0,.79,.215]]);
    path(strap,.014,[[.21,1.507,-.044],[.356,1.30,-.018],[.417,1.033,.064]]);
    path(steel,.011,[[.423,1.013,-.027],[.423,1.071,.051],[.423,1.021,.139],[.423,.914,.137],[.423,.905,-.023],[.423,1.013,-.027]]);
    oval(sole,b*.422,.907,.065,.064,.014,.088);
    ring(gold,b*.347,1.339,-.122,.029);
  }
  finish(body);
  const neck=bone(body,'Cervical',0,1.231,.514);
  loft([[-.254,.07,.037,.271,shade],[-.095,.218,-.148,.365,shade],
    [.098,.244,-.257,.423,coat],[.266,.207,-.25,.491,pearl],[.438,.172,-.042,.54,pearl],
    [.619,.137,.104,.592,coat],[.727,.112,.242,.654,pearl],[.816,.085,.407,.621,pearl],[.844,.02,.48,.565,shade]]);
  for(let j=0;j<=21;j++){
    const t=j/21,y=.344+.505*t,z=-.209+.695*t+.029*sin(t*6.28),
          len=.134+.075*sin(3.3*t)+.029*sin(31*t),x=.197-.09*t;
    const tint=[blue,0xaeb5bf,shade,0xdbdbda][j%4];
    loft([[y-len,.003,z-.143,z-.141,blue,x+.021],[y-len*.52,.031,z-.132,z+.002,tint,x],
      [y-.037,.064,z-.075,z+.082,tint,.056],[y+.014,.022,z-.02,z+.034,shade,0]],false,8,2);
  }
  finish(neck);
  const head=bone(neck,'Poll',0,.77,.53);
  loft([[-.512,.044,.269,.365,slate],[-.491,.083,.231,.422,0x7c818c],
    [-.426,.104,.212,.458,0x959aa3],[-.366,.094,.185,.426,0xbec4cd],
    [-.305,.086,.113,.366,coat],[-.234,.107,-.028,.32,coat],[-.16,.143,-.091,.284,pearl],
    [-.054,.146,-.116,.241,pearl],[.048,.124,-.088,.177,pearl],[.105,.068,-.031,.082,coat],
    [.113,.012,.008,.042,shade]],false,24);
  const ears=[];
  for(const b of [-1,1]){
    const x=b*.084;
    oval(coat,b*.097,-.169,.033,.057,.117,.122,.29);
    oval(slate,b*.135,-.089,.158,.022,.041,.052,-.48);
    oval(0x241b18,b*.15,-.091,.17,.017,.03,.037,-.5);
    oval(0x10101b,b*.157,-.092,.175,.012,.024,.024);
    oval(0xfbf8df,b*.168,-.082,.183,.0055,.006,.007);
    oval(0x6b6e78,b*.072,-.412,.396,.035,.049,.039,-.52);
    oval(0x25262e,b*.086,-.416,.413,.023,.036,.027,-.52);
    tube(0x3d3941,.006,[[b*.066,-.398,.26],[b*.09,-.451,.30],[b*.068,-.475,.399],[0,-.473,.444]]);
    tube(strap,.014,[[x,.106,-.025],[b*.143,.008,.027],[b*.162,-.182,.115],[b*.109,-.396,.267]]);
    tube(hide,.014,[[0,-.284,.381],[b*.089,-.313,.324],[b*.11,-.357,.269],[b*.078,-.385,.207],[0,-.393,.177]]);
    tube(strap,.013,[[b*.121,.063,-.005],[b*.145,.016,.127],[b*.113,.009,.177],[0,.015,.215]]);
    ring(gold,b*.108,-.399,.265,.044,.007);
    ring(gold,b*.16,-.186,.115,.017,.005);
  }
  for(let j=-3;j<=3;j++){
    const x=j*.019;
    tube(j%2?shade:blue,.018,[[x,.097,.019],[x-.012,.071,.131],[x+.025,-.023+.008*j,.229]]);
  }
  finish(head);
  for(const b of [-1,1]){
    const ear=bone(head,'Pinna',b*.077,.063,-.006);
    loft([[-.01,.027,-.035,.02,shade],[.066,.043,-.037,.043,coat],[.148,.029,.001,.054,coat],[.198,.004,.046,.051,slate]],false,12);
    oval(0x9c8281,0,.103,.036,.026,.07,.015,.26);finish(ear);ears.push(ear);
  }
  const tail=bone(body,'Dock',0,1.388,-.867);
  for(let j=-5;j<=5;j++){
    const k=j/5,b=.7+.18*cos(j*.73),a=.025*sin(j*2),hue=[0xbfc4cf,blue,shade,0xd0d0cb][(j+5)%4];
    loft([[-b-.24,.003,-.33+a,-.318+a,blue,.124*k],[-b,.034,-.343+a,-.215+a,hue,.089*k],
      [-.46,.041,-.367+a,-.221+a,hue,.084*k],[-.244,.035,-.304,-.177,hue,.054*k],
      [-.068,.037,-.206,-.071,hue,.035*k],[.026,.017,-.131,.007,shade,.01*k]],false,9,3);
  }
  finish(tail);
  const legs=[],reins=[];
  reinTemplate??=new T.Mesh(new T.CylinderGeometry(.008,.008,1,7),new T.MeshStandardMaterial({color:strap}));
  const line=()=>reinTemplate.clone();
  for(const side of [-1,1]){
    const rein=[line(),line()];reins.push(rein);root.add(...rein);
    for(const fore of [true,false]){
      const leg=bone(root,fore?'Forelimb':'Hindlimb');
      function section(name,rows){
        const node=bone(leg,name);
        loft(rows.map(([a,r,d,col])=>[a,r,-d,d,col]),false,12,3);
        return finish(node);
      }
      const upper=section(fore?'Humerus':'Thigh',fore?[
        [-.2,.072,.089,coat],[.14,.122,.169,coat],[.53,.126,.151,coat],[.94,.084,.095,shade],[1.12,.041,.056,shade]
      ]:[
        [-.31,.077,.14,pearl],[-.04,.152,.219,coat],[.29,.167,.231,coat],[.66,.141,.184,coat],
        [1,.103,.128,shade],[1.13,.046,.067,shade]]);
      const lower=section(fore?'Radius':'Gaskin',[
        [-.16,.055,.06,shade],[.06,fore?.087:.112,fore?.096:.145,coat],[.35,fore?.075:.09,fore?.082:.119,coat],
        [.77,.043,.053,shade],[.97,.053,.061,shade],[1.09,.033,.043,blue]]);
      const cannon=section('Cannon',[
        [-.12,.041,.053,shade],[.035,.05,.061,shade],[.21,.038,.047,coat],
        [.73,.032,.04,coat],[.98,.046,.052,shade],[1.14,.018,.026,shade]]);
      const pastern=section('Pastern',[[-.14,.039,.046,shade],[.42,.036,.04,shade],[1.17,.049,.048,blue]]);
      const hoof=bone(leg,'Hoof');
      loft([[0,.066,-.068,.103,sole],[.018,.071,-.075,.11,horn],[.082,.061,-.068,.062,slate],
        [.102,.052,-.06,.043,blue],[.118,.027,-.048,.017,shade]],false,14);
      finish(hoof);
      legs.push({fore,side,upper,lower,cannon,pastern,hoof,locked:false,wx:0,wz:0,
        offset:side===-1?(fore?.25:0):(fore?.75:.5)});
    }
  }
  const tmp=V();
  function link(obj,start,end,center=false){
    tmp.subVectors(end,start);
    obj.scale.y=max(.0001,tmp.length());
    obj.quaternion.setFromUnitVectors(up,tmp.normalize());
    if(center)obj.position.lerpVectors(start,end,.5);else obj.position.copy(start);
  }
  const a=V(),b=V(),joint=V(),fet=V(),ankle=V(),heel=V(),axis=V(1,0,0);
  // Move the scapula or pelvis towards the foot, solve carpus and hock
  // on opposite sides of the axis, then place fetlock, pastern and hoof.
  function solve(l,x,z,y,flex,rot){
    const {fore,side}=l,f=fore?1:-1;
    a.set(side*(fore?.198:.184),fore?.068:.09,fore?.685:-.697).applyQuaternion(frame.quaternion).add(frame.position);
    const reach=clamp(z-(fore?.65:-.705),-.8,.8);
    b.set(side*.211,fore?-.235:-.277,fore?.488:-.446).applyQuaternion(frame.quaternion).add(frame.position);
    b.z+=reach*(fore?.56:.48)+(fore?.153*flex:0);
    b.y-=max(0,abs(reach)-.28)*.23;
    const drop=max(0,.11*sin(rot),-.075*sin(rot));
    heel.set(x,y+drop,z);
    l.hoof.position.copy(heel);l.hoof.rotation.x=rot;
    ankle.set(0,.092,-.01).applyAxisAngle(axis,rot).add(heel);
    fet.set(0,.196,-.074).applyAxisAngle(axis,rot).add(heel);
    fet.z+=clamp(-reach*.115,-.054,.065);
    const dy=fet.y-b.y,dz=fet.z-b.z,dist=max(.01,hypot(dy,dz));
    const l1=fore?.435:.454,l2=fore?.348:.353;
    const along=clamp((l1*l1-l2*l2+dist*dist)/(2*dist),dist*.38,dist*.65);
    const out=sqrt(max(.00036,l1*l1-along*along));
    joint.set(x,b.y+(dy*along+f*dz*out)/dist,b.z+(dz*along-f*dy*out)/dist);
    if(fore&&reach>.08)joint.lerp(tmp.lerpVectors(b,fet,.564),.9*S(reach,.08,.45)*(1-flex));
    if(fore&&flex>0){
      joint.y=mix(joint.y,b.y-.135,flex);joint.z=mix(joint.z,b.z+.337,flex);
    }
    link(l.upper,a,b);link(l.lower,b,joint);link(l.cannon,joint,fet);link(l.pastern,fet,ankle);
  }
  const wrist=V(),bit=V(),bend=V();
  const reset=()=>{for(const l of legs)l.locked=false;};
  function draw(p,m,cyclist){
    const [px,pz]=p.p,yaw=p.yaw,s=sin(yaw),c=cos(yaw),ground=floor(px,pz);
    root.position.set(px,ground,pz);root.rotation.y=yaw;
    const localGround=(x,z)=>floor(px+x*c+z*s,pz-x*s+z*c)-ground;
    const slope=clamp(Math.atan2(localGround(0,.74)-localGround(0,-.74),1.48),-.42,.42);
    const bank=clamp(Math.atan2(localGround(.26,0)-localGround(-.26,0),.52),-.28,.28);
    const t=m.clock,v=m.gait,g=m.cycle*tau,pace=S(v,1.6,3),fast=S(v,4.6,6.4),race=S(v,8.75,11);
    const j=m.leap,action=j?.stand?1:j?S(j.time,0,j.pre*.67)*(1-S(j.time-j.pre-j.flight,.158,.414)):0;
    const drive=m.step*(1-action),pulse=drive*mix(sin(g*2-.5),sin(g+.34),fast);
    const bounce=(.017+.023*pace+.021*fast)*pulse;
    frame.position.set(0,1.18+m.height+bounce-m.compression+.235*m.lift,0);
    frame.rotation.set(-slope+m.tilt+drive*(.014+.041*fast)*cos(g),0,
      bank*.47-.105*m.steer*(.13+.87*pace)+.022*sin(g)*drive*(1-fast),'YXZ');
    neck.rotation.set(.017*sin(t*1.78)+.063*drive*sin(g+.26)+.124*fast+.325*m.extension-.128*m.lift,
      .184*m.steer+.029*sin(.94*t),.024*cos(g)*drive,'YXZ');
    head.rotation.set(.035*sin(t*1.4)+.054*drive*sin(g-.51)-.14*fast-.425*m.extension+.23*m.lift,
      .089*m.steer+.036*sin(.78*t),-.021*sin(1.23*t),'YXZ');
    for(let i=0;i<2;i++)ears[i].rotation.set(.12+.087*sin(t*2+i)-.24*fast,.24*sin(t*2.72+5*i),i?-.24:.24);
    tail.rotation.set(.125+.65*fast+.21*m.extension+.093*drive*sin(g+.6),0,
      .15*sin(3.15*t)+.092*drive*cos(g)-.25*m.steer,'YXZ');
    const weight=.008+.033*pace*drive+.079*m.fold-.02*m.landing;
    const limbs=cyclist.equestrian(m.fold,weight-.017*pulse*pace,m.steer,fast*(1-action),m.landing,m.lift);
    for(let i=0;i<2;i++){
      const side=i?1:-1;
      wrist.copy(limbs[i].hand.position);wrist.y-=.029;wrist.add(seat.position);
      bit.set(.11*side,-.398,.266).applyQuaternion(head.quaternion).add(head.position)
        .applyQuaternion(neck.quaternion).add(neck.position);
      bend.lerpVectors(bit,wrist,.50);bend.y-=.066-.053*m.lift;bend.x=side*.254;
      for(const pt of [bit,wrist,bend])pt.add(body.position).applyQuaternion(frame.quaternion).add(frame.position);
      link(reins[i][0],wrist,bend,true);link(reins[i][1],bend,bit,true);
    }
    for(const l of legs){
      const {fore,side}=l;
      // Cross-fade four-beat walk, diagonal trot, canter and gallop.
      const trotting=fore?(side<0?.5:1):(side<0?0:.5);
      const running=fore?(side<0?.325:.52):(side<0?0:.325-.136*race);
      const phase=(m.cycle+2-mix(mix(l.offset,trotting,pace),running,fast))%1;
      const stance=mix(.626,.384,pace)-.168*fast-.044*race;
      const u=clamp((phase-stance)/(1-stance)),swing=sin(PI*u);
      const dir=m.backing?-1:1,travel=min(1.28,stance*m.stride)*drive;
      let x=side*(fore?.205:.196),z=fore?.654:-.733;
      const offset=phase<stance?.5-phase/stance:S(u)-.5;
      z+=travel*offset*dir;
      let y=(.117+.07*pace+.145*fast)*swing*drive;
      let angle=drive*swing*(.39+.60*fast)*(1-u)*dir;
      // Anchor each planted hoof in campus coordinates.
      if(phase<stance&&drive>.35&&!j&&v>.32){
        if(l.locked){
          const dx=l.wx-px,dz=l.wz-pz,lx=c*dx-s*dz,lz=s*dx+c*dz;
          x+=clamp(lx-x,-.093,.093);z+=clamp(lz-z,-.235,.235);
        }else{l.wx=px+c*x+s*z;l.wz=pz-s*x+c*z;l.locked=true;}
      }else l.locked=false;
      let flex=fore?swing*drive*(.16+.29*fast):0;
      if(j?.stand){
        // No gait, stride travel, heel rotation, or swing on the hind
        // pair. The hoof sole stays at its original terrain contact.
        x=side*(fore?.205:.196);z=fore?.654:-.733;
        y=0;angle=0;flex=0;
        if(fore){
          const lift=m.lift;
          z-=.205*lift;
          y+=.875*lift;
          angle=.76*lift;
          flex=.85*lift;
        }
      }else if(j){
        const lead=side>0?.032:0,elapsed=j.time-j.pre,land=elapsed-j.flight;
        if(fore){
          const lift=m.front,release=S(m.air,.36,.98);
          const u=max(0,land),rebound=S(u,.083,.182)*(1-S(u,.18,.36));
          z+=lift*(-.37+.065*side)+(.336+.167*j.k+.042*side)*release*(1-S(u,.0,.105))
            -(.13+.29*j.k)*S(u,.011,.117)*(1-S(u,.14,.285));
          y+=.56*lift+lead*lift+.19*j.k*rebound;
          y+=m.lift*(.245+lead);
          z+=.198*m.lift;
          angle+=1.12*lift+.47*j.k*rebound;flex=lift+.32*j.k*rebound;
        }else{
          const kick=S(elapsed,-.086,.038)*(1-S(m.air,.24,.78));
          const plant=S(elapsed,-.148,-.083)*(1-S(elapsed,-.083,-.002));
          z+=.31*plant*j.k-.364*kick+.297*m.rear*S(m.air,.25,.82);
          y+=m.rear*(.335+lead);angle+=.70*m.rear+.184*kick*S(elapsed,0,.046);
        }
        y+=m.height;
      }
      const rise=localGround(x,z);
      const free=m.leap?S(m.height,.005,.22):0;
      y=max(rise,y+mix(rise,z*sin(slope),free));
      solve(l,x,z,y,flex,angle);
    }
  }
  return {root,seat,draw,reset,legs,frame,neck,head};
}
