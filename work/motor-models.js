import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {support} from './finish-contact.js';
import {student} from './campus-avatar.js';
import {handlebarHands} from './handlebar-hands.js';
import {nightUniform} from './sun.js';
import {coachShell,forgedWheel,fullFace,groundPool,premiumMaterial} from './motor-finish.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Metres, +Z forward. Bake fixed trim by finish, share it between all players.
const red=0xdf1015,blue=0x096cef,black=0x111620,carbon=0x252b34,chrome=0xd4d9dd,
  gold=0xffbb24,glass=0x193348,white=0xf7faff;
const finishes=new Map(),cache=new Map();
// Analytic sky and horizon highlights, including on phones without a PMREM.
// No second camera, reflection render target or additional texture fetch.
function clearcoat(mat,glass){
  mat.customProgramCacheKey=()=>glass?'windshield':'lacquer';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.motorNight=nightUniform;
    shader.fragmentShader='uniform float motorNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 V=normalize(vViewPosition);
      vec3 R=inverseTransformDirection(reflect(-V,normal),viewMatrix);
      float fresnel=pow(1.-clamp(dot(V,normal),0.,1.),3.);
      float horizon=exp(-abs(R.y-.07)*14.);
      float skyBand=smoothstep(-.08,.35,R.y);
      vec3 sheen=vec3(.46,.67,.98)*skyBand+vec3(.74,.82,1.)*horizon;
      outgoingLight+=sheen*(1.-.88*motorNight)*(${glass?'.125':'.036'}+.25*fresnel);
      outgoingLight+=diffuseColor.rgb*${glass?'.045':'.16'}*(1.-.75*motorNight);
      #include <opaque_fragment>`);
  };
}
function batch(high=false){
  const parts=new Map();
  function add(geo,tint,finish='solid',position=[0,0,0],rotation=[0,0,0]){
    geo.rotateX(rotation[0]);geo.rotateY(rotation[1]);geo.rotateZ(rotation[2]);geo.translate(...position);
    const g=geo.index?geo.toNonIndexed():geo,c=new T.Color(tint);
    const count=g.attributes.position.count,colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)c.toArray(colors,i*3);
    g.setAttribute('color',new T.BufferAttribute(colors,3));g.deleteAttribute('uv');
    if(!parts.has(finish))parts.set(finish,[]);
    parts.get(finish).push(g);
  }
  function box(c,d,p,rot,f){
    const curved=high&&(f==='paint'||f==='glass'||f==='lamp');
    add(curved?new RoundedBoxGeometry(...d,2,.024):new T.BoxGeometry(...d),c,f,p,rot);
  }
  function bar(c,r,a,b,f){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),axis=end.clone().sub(start);
    const geo=new T.CylinderGeometry(r,r,axis.length(),12);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
    add(geo,c,f,start.lerp(end,.5).toArray());
  }
  function disc(c,r,h,p,f,axle=false){
    add(new T.CylinderGeometry(r,r,h,r<.011&&high?7:high?40:28),c,f,p,axle?[0,0,Math.PI/2]:[Math.PI/2,0,0]);
  }
  // Loft polygonal sections along the wheelbase. Each section contains
  // z, half width, underside, belt height, crown height and roof taper.
  function shell(c,rows,f='paint'){
    if(high)return add(coachShell(rows),c,f);
    const g=new T.BufferGeometry(),points=[],ids=[];
    for(const [z,w,y,b,h,t=.76] of rows){
      const arc=[[.90*w,y],[w,b-.06],[.985*w,b],[t*w,h-.017],[.48*t*w,h],[0,h+.005]];
      for(const [x,v] of [...arc,...arc.slice(0,-1).reverse().map(([x,v])=>[-x,v])])points.push(x,v,z);
    }
    const n=11,last=n*(rows.length-1);
    for(let i=0;i<last;i+=n)for(let j=0;j<n;j++){
      const a=i+j,b=i+(j+1)%n;ids.push(a,b,b+n,a,b+n,a+n);
    }
    for(let j=1;j<n-1;j++)ids.push(0,j+1,j,last,last+j,last+j+1);
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(ids);g.computeVertexNormals();add(g,c,f);
  }
  function finish(){
    const group=new T.Group();
    for(const [id,geos] of parts){
      const key=high?'hi-'+id:id;
      if(high&&!finishes.has(key))finishes.set(key,premiumMaterial(id));
      if(!finishes.has(key)){
        const mat=['lamp','brake'].includes(id)?new T.MeshBasicMaterial({vertexColors:true}):
          new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
            roughness:id==='paint'?.23:id==='glass'?.14:.62,metalness:id==='paint'?.23:id==='glass'?.38:.09});
        if(id==='paint'||id==='glass')clearcoat(mat,id==='glass');
        finishes.set(id,mat);
      }
      const obj=new T.Mesh(mergeGeometries(geos),finishes.get(key));
      obj.name=id;obj.castShadow=id!=='lamp'&&id!=='brake';obj.receiveShadow=true;group.add(obj);
    }
    return group;
  }
  return {add,bar,box,disc,shell,finish};
}

function wheel(car){
  const {add,disc,bar,finish}=batch(),r=car?.343:.322,span=car?.264:.154;
  add(new T.TorusGeometry(r-.062,.062,10,32).scale(1,1,span/.124),0x16191e,'solid',[0,0,0],[0,Math.PI/2,0]);
  disc(0x343943,r-.097,span*.44,[0,0,0],'solid',true);
  for(const sign of [-1,1]){
    const x=span*.435*sign;
    add(new T.TorusGeometry(r-.094,.015,6,32),car?chrome:gold,'solid',[x,0,0],[0,Math.PI/2,0]);
    disc(car?gold:chrome,.047,.028,[x,0,0],'solid',true);
    for(let j=0;j<5;j++){
      const a=j*Math.PI*.4;
      for(const t of [-.13,.13])bar(car?chrome:0x89949e,car?.018:.012,
        [x,.04*Math.cos(a),.04*Math.sin(a)],[x,.24*Math.cos(a+t),.24*Math.sin(a+t)]);
    }
  }
  return finish();
}

function berlinetta(high){
  const {add,box,disc,bar,shell,finish}=batch(high);
  const metal=high?'alloy':'solid';
  shell(red,[
    [-2.17,.91,.21,.83,.88],[-2.02,.998,.14,.89,.92],[-1.34,1.002,.13,.88,.96],
    [-.86,.971,.135,.80,.91],[-.53,.921,.13,.76,.81],[.52,.91,.13,.74,.78],
    [.96,.955,.15,.766,.79],[1.36,.97,.15,.77,.78],[1.84,.935,.155,.63,.66],[2.19,.83,.21,.445,.48]
  ]);
  shell(glass,[[-1.64,.76,.83,.91,.95],[-.72,.82,.735,.843,1.263,.73],
    [-.19,.826,.73,.816,1.29,.75],[.152,.832,.71,.8,1.27,.74],[.997,.79,.68,.763,.786,.86]],'glass');
  shell(red,high?[[-.78,.651,1.212,1.278,1.305],[-.32,.661,1.218,1.298,1.325],[.189,.655,1.214,1.273,1.301]]:
    [[-.78,.644,1.224,1.263,1.28],[-.32,.655,1.23,1.28,1.313],[.17,.64,1.225,1.26,1.285]]);
  for(let j=0;j<8;j++)box(carbon,[1.22,.032,.069],[0,1.255-.037*j,-.815-.108*j],[-.31,0,0]);
  // Full width fixed wing and inset black tail panel.
  box(red,[1.97,.072,.278],[0,1.178,-2.011],[-.096,0,0],'paint');
  box(black,[1.77,.333,.041],[0,.661,-2.18]);
  box(carbon,[1.73,.17,.09],[0,.278,-2.16]);
  box(black,[1.79,.055,4.18],[0,.151,-.015]);
  box(black,[1.46,.144,.077],[0,.328,2.18]);
  for(let j=-1;j<=1;j++){
    disc(chrome,.062,.143,[j*.137,.259,-2.223],metal);
    disc(0x06070a,.047,.15,[j*.137,.259,-2.229]);
  }
  if(high){
    for(let j=-4;j<=4;j++){
      box(0x3c4248,[1.732,.007,.012],[0,.664+j*.035,-2.202],undefined,metal);
      box(carbon,[.018,.119,.17],[j*.19,.18,-2.175],[.21,0,0]);
    }
    for(let j=-16;j<=16;j++)box(0x424852,[.006,.30,.008],[j*.051,.664,-2.208],undefined,metal);
    box(black,[1.82,.046,.22],[0,.119,-2.102]);
    box(red,[1.93,.027,.042],[0,1.21,-2.14],undefined,'paint');
    box(0xff3116,[.688,.019,.025],[0,1.17,-2.151],undefined,'brake');
    box(carbon,[.408,.119,.04],[0,.583,-2.226]);
    box(gold,[.086,.092,.014],[0,.695,-2.217],undefined,metal);
    for(const s of [-1,1])for(let i=0;i<4;i++)
      box(chrome,[.018,.055,.006],[s*(.023+.036*i),.583,-2.25],undefined,metal);
  }else{
    box(white,[.39,.116,.025],[0,.587,-2.218]);
    for(let i=-2;i<=2;i++)box(carbon,[.031,.056,.004],[i*.055,.59,-2.233]);
  }
  for(const s of [-1,1]){
    box(red,[.088,.41,.34],[.925*s,.98,-1.98],[-.12,0,0],'paint');
    bar(red,.036,[s*.61,1.242,.14],[s*.79,.759,.982],'paint');
    bar(red,.052,[s*.627,1.235,-.69],[s*.823,.885,-1.65],'paint');
    bar(black,.019,[s*.828,.824,-.434],[s*.623,1.255,-.448]);
    bar(red,.022,[s*.81,.802,.475],[s*1.028,.946,.36]);
    box(red,[.196,.094,.16],[s*1.043,.961,.34],[0,-s*.18,0],'paint');
    box(glass,[.148,.062,.019],[s*1.043,.964,.255],[0,-s*.18,0],'glass');
    for(const x of [.536,.756]){
      disc(0x06080b,.113,.063,[s*x,.679,-2.206]);
      disc(0xff2612,.088,.072,[s*x,.679,-2.214],'lamp');
      disc(0x651411,.051,.078,[s*x,.679,-2.218]);
      disc(0xffb781,.046,.083,[s*x,.679,-2.22],'brake');
    }
    for(let j=0;j<5;j++)box(black,[.027,.212,.039],[s*.995,.725,-1.62-.074*j],[.27,0,0]);
    box(black,[.042,.031,3.9],[s*.94,.493,-.059]);
    box(black,[.055,.26,.462],[s*.927,.552,-.645],[.26,-s*.164,0]);
    box(black,[.038,.115,1.67],[s*.898,.222,.01]);
    box(red,[.13,.064,1.78],[s*.901,.164,.018],undefined,'paint');
    box(gold,[.024,.089,.069],[s*.951,.674,.902]);
    if(high){
      const mount=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-1.07);
      const at=(x,h,z)=>new T.Vector3(s*x,h,z).applyQuaternion(mount).add(new T.Vector3(s*.622,.564,2.021)).toArray();
      box(black,[.42,.29,.081],at(0,0,0),[-1.07,0,0],'glass');
      for(const k of [-1,1]){
        add(new T.TorusGeometry(.067,.011,8,28),chrome,metal,at(k*.092,.014,.047),[-1.07,0,0]);
        add(new T.SphereGeometry(1,22,12).scale(.054,.054,.021),0xe6f7ff,'lamp',at(k*.092,.014,.051),[-1.07,0,0]);
      }
      box(0x99deff,[.34,.016,.012],at(0,-.09,.044),[-1.07,0,0],'lamp');
      box(0xff8200,[.031,.188,.011],at(.183,0,.044),[-1.07,0,0],'lamp');
      box(black,[.146,.029,.315],[s*.385,.748,1.575],[.244,0,0]);
      for(let j=0;j<4;j++)box(0x4a5362,[.136,.023,.022],[s*.385,.795-j*.016,1.484+j*.061],[.51,0,0],metal);
      box(black,[.425,.058,.27],[s*.706,.143,2.072],[0,s*-.15,0]);
      box(0x32353c,[.032,.094,1.75],[s*.954,.148,0],undefined,metal);
      for(let j=0;j<3;j++)box(0x343944,[.032,.146,.027],[s*(.944+.01*j),.559,-.554-.073*j],[.21,0,0],metal);
      for(const x of [.536,.756])
        add(new T.TorusGeometry(.084,.011,8,32),0xff3219,'lamp',[s*x,.679,-2.254]);
    }else{
      box(black,[.407,.079,.27],[s*.622,.559,2.018],[.47,0,0]);
      box(0xfff3d2,[.34,.086,.22],[s*.622,.561,2.022],[.47,0,0],'lamp');
      box(black,[.132,.031,.34],[s*.416,.753,1.57],[.238,0,s*.05]);
    }
    for(const z of [-1.29,1.23]){
      disc(black,.374,.061,[s*(z<0?.974:.942),.345,z],'solid',true);
      const segments=high?28:12;
      for(let i=0;i<segments;i++){
        const a=i*Math.PI/segments,b=a+Math.PI/segments;
        const edge=t=>[s*(z<0?1.008:.984),.34+.383*Math.sin(t),z+.383*Math.cos(t)];
        bar(red,.021,edge(a),edge(b),'paint');
      }
    }
  }
  box(gold,[.065,.018,.089],[0,.544,2.067],[.45,0,0]);
  for(const s of [-1,1]){
    bar(red,.017,[s*.81,.797,.723],[s*.83,.809,-.62],'paint');
    bar(black,.008,[s*.926,.717,-.38],[s*.939,.305,-.49]);
    box(black,[.025,.036,.149],[s*.928,.696,-.313]);
    bar(black,.02,[s*.23,.338,2.219],[s*.23,.347,2.219]);
  }
  for(let i=-2;i<=2;i++)box(carbon,[1.38,.008,.012],[0,.328+i*.025,2.222]);
  for(const side of [-1,1]){
    // Paired wiper blades and the side intake's narrow aluminium vanes.
    bar(black,.013,[side*.55,.835,.913],[side*.16,.879,.846]);
    bar(carbon,.017,[side*.57,.877,.848],[side*.026,.906,.786]);
    for(let j=0;j<4;j++)bar(0x566171,.012,[side*.962,.476+j*.051,-.833],[side*.953,.503+j*.051,-.485],metal);
    box(0xfdb033,[.02,.032,.103],[side*.945,.511,1.728],undefined,'lamp');
    for(let j=0;j<3;j++)bar(chrome,.009,[side*(.29+j*.13),.269,2.238],[side*(.29+j*.13),.388,2.238],metal);
  }
  box(0xff3120,[.42,.029,.041],[0,1.146,-2.15],undefined,'brake');
  return finish();
}

function superbike(high){
  const {add,box,bar,disc,shell,finish}=batch(high);
  const metal=high?'alloy':'solid';
  shell(blue,[[-.98,.11,.947,.991,1.04],[-.61,.212,.766,.87,.972],[-.33,.19,.627,.82,.844],
    [.11,.245,.208,.943,1.058],[.392,.261,.198,.961,1.064],[.525,.191,.346,.912,.947]]);
  shell(black,[[-.74,.16,.835,.912,.986],[-.34,.18,.812,.904,.935],[-.04,.157,.831,.89,.919]],'solid');
  shell(blue,[[.29,.247,.75,1,1.07],[.56,.292,.732,1.011,1.146],[.97,.142,.867,.93,1]]);
  shell(glass,[[.345,.19,1.065,1.234,1.277],[.57,.194,1.071,1.156,1.193],[.79,.126,.957,1,1.071]],'glass');
  if(high){
    shell(blue,[[-1.022,.075,.98,1.03,1.055],[-.833,.195,.92,1.004,1.044],[-.612,.213,.80,.924,.975]]);
    shell(black,[[-.98,.114,.914,.949,.965],[-.73,.18,.80,.85,.89],[-.52,.141,.734,.784,.82]],'solid');
    for(const s of [-1,1]){
      bar(0xff2011,.016,[s*.009,.994,-1.035],[s*.099,1.012,-1.014],'lamp');
      bar(0xff2011,.016,[s*.099,1.012,-1.014],[s*.175,1.026,-.922],'lamp');
      bar(white,.013,[s*.163,1.031,-.899],[s*.214,.947,-.631],'paint');
      bar(chrome,.016,[s*.108,.29,-.672],[s*.175,.561,-.237],metal);
      bar(blue,.028,[s*.164,.716,-.487],[s*.17,.394,-.086],'paint');
    }
    for(const [z,a,l,r,c] of [[.73,.48,1.94,.383,blue],[-.73,.75,1.31,.371,carbon]]){
      const g=new T.TorusGeometry(r-.04,.04,12,36,l).scale(1,1,2.68).rotateZ(a);
      add(g,c,'paint',[0,.322,z],[0,Math.PI/2,0]);
    }
    add(new T.SphereGeometry(1,32,18).scale(.252,.166,.286),blue,'paint',[0,.996,.129]);
    for(let i=0;i<8;i++)disc(i%2?gold:black,.057,.026,[0,.538+i*.03,-.327+i*.021]);
  }else box(0xff2310,[.201,.053,.031],[0,.986,-.985],undefined,'lamp');
  box(0xff8667,[.15,.026,.014],[0,.986,high?-1.037:-1.006],undefined,'brake');
  bar(carbon,.031,[0,.86,-.76],[0,.61,-1.011]);
  box(chrome,[.19,.124,.022],[0,.6,-1.016],[-.32,0,0]);
  disc(carbon,.094,.055,[0,1.146,.328]);
  disc(0x07111d,.079,.058,[0,1.146,.327]);
  for(let j=-4;j<=4;j++){
    const a=j*.46;
    bar(0xbbfaff,.003,[.06*Math.sin(a),1.146+.06*Math.cos(a),.294],[.072*Math.sin(a),1.146+.072*Math.cos(a),.294],'lamp');
  }
  for(const s of [-1,1]){
    const at=(x,y,z)=>[s*x,y,z];
    bar(carbon,.05,at(.12,.327,-.73),at(.15,.452,-.014));
    bar(chrome,.043,at(.12,.33,.73),at(.12,.99,.483),metal);
    bar(gold,.049,at(.12,.592,.632),at(.12,1.033,.469),metal);
    bar(black,.028,at(.1,1.097,.403),at(.364,1.125,.256));
    bar(black,.016,at(.189,1.035,.62),at(.32,1.238,.57));
    box(glass,[.139,.083,.062],at(.337,1.234,.57),[.2,s*.22,0],'glass');
    bar(blue,.034,at(.157,.511,-.005),at(.192,.854,-.58),'paint');
    bar(chrome,.023,at(.17,.33,-.157),at(.278,.33,-.157));
    disc(carbon,.165,.091,at(.205,.505,0),'solid',true);
    disc(chrome,.094,.097,at(.207,.505,0),metal,true);
    if(high){
      for(let i=0;i<8;i++)disc(gold,.012,.015,at(.258,.505+.123*Math.sin(i*.785),.123*Math.cos(i*.785)),metal,true);
      bar(blue,.042,at(.179,.258,.02),at(.252,.347,.399),'paint');
      bar(white,.024,at(.216,.303,.004),at(.26,.399,.387),'paint');
      bar(white,.052,at(.213,.575,-.074),at(.265,.769,.38),'paint');
      bar(0x17bdff,.019,at(.213,.644,-.043),at(.27,.83,.394),'paint');
      bar(white,.026,at(.283,.939,.47),at(.208,1.012,.865),'paint');
      box(carbon,[.223,.03,.175],at(.303,.847,.68),[.145,-s*.39,s*.17]);
      box(blue,[.033,.081,.174],at(.407,.891,.717),[.145,-s*.39,s*.17],'paint');
      bar(black,.053,at(.032,.918,.957),at(.204,1.009,.875),'solid');
      bar(0xa9e5ff,.013,at(.037,.938,1.012),at(.226,1.033,.918),'lamp');
      bar(0xd8efff,.009,at(.037,.936,1.012),at(.078,.898,.996),'lamp');
      add(new T.SphereGeometry(.024,18,12),white,'lamp',at(.14,.955,.965));
    }else{
      box(white,[.026,.148,.433],at(.244,.724,.239),[-.32,0,0]);
      bar(0xccefff,.029,at(.037,.917,.98),at(.201,1.018,.882),'lamp');
    }
    for(let j=0;j<3;j++)box(black,[.032,.042,.23],at(.251,.826+j*.053,.29),[-.32,0,0]);
  }
  bar(chrome,.071,[-.233,.227,-.02],[-.233,.493,-.808],metal);
  if(high){
    bar(carbon,.076,[-.233,.343,-.36],[-.233,.472,-.745],'paint');
    for(const z of [-.39,-.70])bar(chrome,.078,[-.233,.22-z*.338,z],[-.233,.227-z*.338,z-.02],metal);
    disc(0x7089ff,.072,.033,[-.233,.493,-.812],metal);
    disc(black,.054,.033,[-.233,.495,-.828]);
  }
  disc(black,.056,.033,[-.233,.49,-.812]);
  return finish();
}

function copy(key,build){
  if(!cache.has(key))cache.set(key,build());
  return cache.get(key).clone();
}
function silhouette(car){
  const {box,disc,bar,shell,finish}=batch();
  if(car){
    shell(red,[[-2.16,.95,.16,.82,.89],[.62,.92,.14,.75,.81],[2.17,.84,.18,.42,.51]],'solid');
    shell(glass,[[-1.66,.76,.81,.92,.96],[-.61,.83,.74,.84,1.29],[.16,.84,.74,.8,1.28],[1,.8,.71,.77,.8]],'solid');
    box(red,[1.94,.087,.27],[0,1.18,-2]);
    for(const s of [-1,1]){
      box(red,[.105,.4,.28],[.9*s,.98,-2]);
      for(const z of [-1.29,1.23])disc(black,.345,.28,[s*.89,.345,z],'solid',true);
      box(white,[.32,.112,.08],[s*.58,.451,2.13]);
    }
  }else{
    for(const z of [-.73,.73])disc(black,.32,.15,[0,.32,z],'solid',true);
    bar(carbon,.09,[0,.32,-.73],[0,.5,.13]);bar(carbon,.066,[0,.32,.73],[0,1,.45]);
    shell(blue,[[-1,.13,.86,.96,1],[-.12,.24,.24,.87,.92],[.47,.26,.26,.98,1.08],[.91,.19,.8,.9,.97]],'solid');
    bar(0x963322,.213,[0,1.03,-.23],[0,1.49,.01]);
    bar(0x173245,.16,[0,1.56,.06],[0,1.66,.12]);
    for(const s of [-1,1])bar(black,.09,[s*.16,.98,-.21],[s*.22,.43,.02]);
  }
  return finish();
}
export function motorModel(mode,local=false,far=false,high=false){
  const car=mode==='ferrari',root=new T.Group(),frame=new T.Group(),tires=[];
  if(far)return {root:copy(mode+'-far',()=>silhouette(car))};
  const key=high?mode+'-high':mode;
  const body=copy(key,()=>car?berlinetta(high):superbike(high)),brake=body.getObjectByName('brake');
  root.add(frame);frame.add(body);
  const pool=high?groundPool(car):null;
  if(pool)root.add(pool);
  for(const z of (car?[-1.29,1.23]:[-.73,.73]))for(const x of (car?[-.895,.895]:[0])){
    const rim=copy(key+'wheel',()=>high?forgedWheel(batch(true),car):wheel(car)),pivot=new T.Group();
    pivot.position.set(x,car?.343:.322,z);pivot.add(rim);frame.add(pivot);tires.push({rim,pivot});
    if(high){
      const caliper=copy('caliper-'+mode,()=>{
        const b=batch(true);
        b.box(car?gold:0xdb250e,[.035,.166,.077],[car?.112:.063,0,-.138],undefined,'paint');
        return b.finish();
      });
      if(x<0)caliper.scale.x=-1;
      pivot.add(caliper);
    }
  }
  const rider=car?null:student(true),hands=local&&!car?handlebarHands():null;
  if(rider){rider.motorcycle();frame.add(rider.group)}
  if(rider&&high){
    const head=rider.group.getObjectByName('helmet'),helmet=copy('racing-helmet',()=>fullFace(batch(true)));
    helmet.position.copy(head.position);helmet.quaternion.copy(head.quaternion);
    head.visible=false;rider.group.add(helmet);
  }
  if(hands)frame.add(hands);
  let needle;
  if(hands){
    const gauge=batch();
    gauge.box(0xff3521,[.007,.064,.006],[0,.032,0],undefined,'lamp');
    needle=gauge.finish();needle.position.set(0,1.146,.29);frame.add(needle);
  }
  let lean=0;
  return {root,mode,frame,tires,copyPose(other){
    lean=other.frame.rotation.z;
    for(let i=0;i<tires.length;i++)tires[i].rim.rotation.x=other.tires[i].rim.rotation.x;
  },animate(travel,steer,speed,braking,first,dt){
    lean=T.MathUtils.damp(lean,car?0:-steer*Math.min(.45,Math.abs(speed)*.052),8,dt);
    frame.rotation.z=lean;
    brake.visible=braking;
    if(pool)pool.material.uniforms.stop.value=braking?1:0;
    if(rider)rider.group.visible=!first;
    if(hands)hands.visible=first;
    if(needle)needle.rotation.z=-1.97+Math.abs(speed)*.123;
    for(const {rim,pivot} of tires){
      rim.rotation.x=(rim.rotation.x+travel/(car?.343:.322))%(2*Math.PI);
      if(pivot.position.z>0)pivot.rotation.y=steer*.41/(1+.013*speed*speed);
    }
  }};
}
export function motorGarage(scene,quality){
  const pool=new Map();
  let active;
  function getModel(mode){
    const high=quality.active==='high'||quality.active==='ultra',key=high?mode+'-high':mode;
    if(!pool.has(key)){
      const model=motorModel(mode,true,false,high);
      model.root.traverse(o=>{
        if(o.material?.isShaderMaterial||o.material?.isMeshBasicMaterial)o.userData.primeShader=true;
      });
      model.root.visible=false;
      pool.set(key,model);scene.add(model.root);
    }
    return pool.get(key);
  }
  // Register the two local models before the desktop material warm-up.
  // The lightweight build keeps its lazy allocation.
  if(!globalThis.__ubcMobile&&quality.options.length>1){
    getModel('moto');getModel('ferrari');
  }
  return (p,map,third,dt)=>{
    for(const model of pool.values())model.root.visible=false;
    if(map||(p.mode!=='moto'&&p.mode!=='ferrari')){active=null;return}
    const car=p.mode==='ferrari',mode=p.mode;
    const model=getModel(mode),[x,z]=p.p;
    if(active&&active!==model&&active.mode===mode)model.copyPose(active);
    active=model;
    const d=car?1.25:.73,u=d*Math.sin(p.yaw),v=d*Math.cos(p.yaw);
    const front=support(x+u,z+v),back=support(x-u,z-v);
    model.root.visible=true;
    model.root.position.set(x,Math.max((back+front)/2,support(x,z)-.045)+.018,z);
    model.root.rotation.set(Math.atan2(back-front,2*d),p.yaw,0,'YXZ');
    model.animate(p.speed*dt,p.steer||0,p.speed,p.braking,!third,dt);
  };
}
