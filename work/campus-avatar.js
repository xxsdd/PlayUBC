import * as T from 'three';
import daypack from './avatar-pack.json';
import haircut from './avatar-hair.json';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

import {studentMaterial,finish} from './student-surfaces.js';
const cloth=studentMaterial();
const down=new T.Vector3(0,-1,0);
const ink=0x18303b,hair=0x332422,skin=0xce8965,lip=0x8d473c;
const coat=0xca5532,trim=0x9c3927,lightCoat=0xeb7641,pants=0x273b50;
const teal=0x206462,cream=0xf2ead6,reflective=0xd9e5db;

// avatar-pack.py quantizes the master glTF attributes in the student's bind pose.
// Decode once at startup and merge by body part, including the material tags.
function gltfPart(data){
  function bytes(text){
    if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text);
    return Uint8Array.from(atob(text),c=>c.charCodeAt(0));
  }
  const v=new DataView(bytes(data.vertices).buffer),ix=new DataView(bytes(data.indices).buffer);
  const count=v.byteLength/10,positions=new Float32Array(count*3),colors=new Float32Array(count*3);
  const normals=new Float32Array(count*3),surfaces=new Float32Array(count*2),indices=new Uint16Array(ix.byteLength/2);
  const palette=data.palette.map(([rgb,id])=>[new T.Color(rgb),id]);
  const n=new T.Vector3();
  for(let i=0;i<count;i++){
    const base=i*10,[c,id]=palette[v.getUint8(base+9)];
    for(let j=0;j<3;j++)positions[3*i+j]=v.getInt16(base+2*j,true)/data.scale;
    n.set(v.getInt8(base+6),v.getInt8(base+7),v.getInt8(base+8)).normalize().toArray(normals,3*i);
    c.toArray(colors,3*i);
    const y=positions[i*3+1],z=positions[i*3+2];
    const shade=id===3?.76+.25*T.MathUtils.smoothstep(y,-.06,.12):
      .79+.21*T.MathUtils.smoothstep(-z,.19,.315)-.16*Math.exp(-((y-.25)**2)/.00017);
    surfaces[i*2]=id;surfaces[i*2+1]=shade;
  }
  for(let i=0;i<indices.length;i++)indices[i]=ix.getUint16(2*i,true);
  const g=new T.BufferGeometry();
  for(const [name,a,k] of [['position',positions,3],['normal',normals,3],['color',colors,3],['surfaceData',surfaces,2]])
    g.setAttribute(name,new T.BufferAttribute(a,k));
  g.setIndex(new T.BufferAttribute(indices,1));
  return g;
}

function sculpt(build){
  const parts=[];
  function add(g,color){
    const c=new T.Color(color),a=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<a.length;i+=3)c.toArray(a,i);
    const count=a.length/3,attrs=new Float32Array(count*2),tag=finish(color);
    const shade=g.getAttribute('occlusion');
    for(let i=0;i<count;i++){
      attrs[i*2]=tag;attrs[i*2+1]=shade?shade.getX(i):1;
    }
    g.deleteAttribute('occlusion');g.setAttribute('surfaceData',new T.BufferAttribute(attrs,2));
    g.deleteAttribute('uv');g.setAttribute('color',new T.BufferAttribute(a,3));
    parts.push(g);
  }
  function oval(col,x,y,z,w,h,d,tilt=0,roll=0){
    const tiny=Math.max(w,h,d)<.018;
    const g=new T.SphereGeometry(1,tiny?10:16,tiny?6:10);
    add(g.scale(w,h,d).rotateX(tilt).rotateZ(roll).translate(x,y,z),col);
  }
  function line(col,r,...points){
    const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    add(new T.TubeGeometry(curve,Math.max(4,points.length*3),r,6,false),col);
  }
  // Horizontal sections: height, half-width, half-depth, centre z and centre x.
  function form(col,sections,exponent=.84,shape=null){
    const pts=[],tri=[],light=[],n=shape?shape.sides||32:20;
    const sweep=a=>Math.sign(a)*Math.abs(a)**exponent;
    for(const [y,w,d,z=0,x=0] of sections){
      for(let i=0;i<n;i++){
        const az=i*2*Math.PI/n;
        const u=sweep(Math.sin(az)),v=sweep(Math.cos(az));
        const [r,fold,ao,depth]=shape?shape(u,v,y,az):[1,0,1,0];
        pts.push(x+w*u*r,y+fold,z+d*v*r+depth);light.push(ao);
      }
    }
    for(let j=1;j<sections.length;j++)for(let i=0;i<n;i++){
      const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
      tri.push(a,b,b+n,a,b+n,a+n);
    }
    const end=(sections.length-1)*n;
    for(let i=1;i<n-1;i++)tri.push(0,i+1,i,end,end+i,end+i+1);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(tri);g.computeVertexNormals();
    g.setAttribute('occlusion',new T.Float32BufferAttribute(light,1));
    add(g,col);
    return g;
  }
  build({oval,line,form,importPart:data=>parts.push(gltfPart(data))});
  const merged=mergeGeometries(parts);
  for(const part of parts)part.dispose();
  return merged;
}

function head(helmet){
  const mesh=sculpt(({form,oval,line,importPart})=>{
    // Build the cheekbones, philtrum, jaw and bridge into one continuous surface.
    const sections=[[-.137,.028,.036,.037],[-.129,.053,.059,.029],[-.114,.076,.076,.023],
      [-.099,.087,.087,.016],[-.079,.095,.098,.009],[-.064,.102,.101,.007],
      [-.049,.107,.103,.006],[-.039,.111,.102,.007],[-.023,.115,.105,.005],
      [-.012,.116,.106,.004],[0,.117,.108,.003],[.013,.116,.111,.001],
      [.027,.116,.112,0],[.054,.115,.112,-.002],[.093,.106,.105,-.005],[.137,.063,.071]];
    const shape=(u,v,y)=>{
      const x=Math.abs(u)*.115;
      const spot=(a,b,w,h)=>Math.exp(-(((x-a)/w)**2+((y-b)/h)**2))*Math.max(0,v);
      const cheek=spot(.069,-.046,.030,.025),orbit=spot(.044,-.008,.025,.012),bridge=spot(0,-.029,.015,.038);
      const brow=spot(.048,.014,.037,.012),lip=spot(0,-.077,.039,.014);
      const shade=.98+.093*cheek-.21*orbit-.16*spot(0,-.055,.015,.008)-.09*spot(0,-.09,.045,.008)
        -.30*spot(.015,.047,.17,.029)-.15*spot(.092,.037,.031,.047);
      return [1,0,shade,.006*cheek+.004*brow+.012*bridge-.004*orbit+.002*lip];
    };
    shape.sides=80;
    // Warm cheek and ear capillaries, cooler chin, faint soft beard shadow.
    const sculpted=form(skin,sections,.94,shape),p=sculpted.attributes.position,c=sculpted.attributes.color;
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i)),y=p.getY(i),front=T.MathUtils.smoothstep(p.getZ(i),.02,.09);
      const sun=Math.exp(-(((x-.069)/.028)**2+((y+.047)/.022)**2))*front;
      const stubble=(1-T.MathUtils.smoothstep(y,-.118,-.069))*(.55+.45*front);
      c.setXYZ(i,c.getX(i)*(1+.13*sun-.26*stubble),
        c.getY(i)*(1-.20*sun-.12*stubble),c.getZ(i)*(1-.13*sun-.035*stubble));
    }
    for(const side of [-1,1]){
      oval(skin,side*.111,-.026,-.001,.020,.033,.017);
      oval(0xb16a50,side*.121,-.024,.011,.008,.019,.006);
      line(0xcc8861,.003,[side*.125,-.042,.004],[side*.129,-.021,.009],[side*.124,-.003,.008],[side*.117,-.007,.009]);
      oval(0xffedd9,side*.044,-.010,.1027,.021,.009,.006,0,side*.065);
      oval(0x362320,side*.043,-.009,.1074,.009,.0093,.003);
      oval(0x603b27,side*.043,-.009,.1087,.0076,.008,.003);
      oval(0x221b19,side*.043,-.009,.1104,.0046,.005,.002);
      oval(0xfff7ec,side*.043-.003,-.005,.1125,.0018,.0018,.001);
      line(hair,.0039,[side*.022,.013,.111],[side*.043,.018,.11],[side*.060,.017,.103],[side*.073,.011,.095]);
      line(0x4c2b21,.0023,[side*.023,-.008,.109],[side*.042,.000,.11],[side*.059,-.003,.104],[side*.067,-.006,.099]);
      line(0xb16a50,.0016,[side*.025,-.015,.107],[side*.041,-.021,.107],[side*.061,-.016,.098]);
      line(0xb16a50,.0014,[side*.026,.001,.107],[side*.045,.006,.107],[side*.057,.004,.103],[side*.067,-.001,.099]);
      line(0x402920,.0018,[side*.024,.017,.111],[side*.047,.021,.111],[side*.067,.0163,.1],[side*.079,.010,.089]);
      for(let j=0;j<8;j++){
        const x=.026+.0048*j;
        line(0x56362c,.00075,[side*x,.013,.112-j*.0012],[side*(x+.003),.017,.113-j*.0012],[side*(x+.005),.019,.112-j*.0012]);
      }
      oval(skin,side*.009,-.045,.112,.008,.006,.007);
      oval(0x8d473c,side*.008,-.049,.117,.0029,.0015,.0018);
    }
    oval(0xd68e65,0,-.039,.115,.011,.013,.013);
    oval(skin,0,-.027,.112,.009,.021,.010,.24);
    line(0xb16a50,.0018,[-.014,-.085,.105],[0,-.087,.106],[.014,-.085,.105]);
    line(0xba6b59,.0044,[-.024,-.075,.107],[0,-.080,.108],[.024,-.075,.107]);
    line(lip,.0026,[-.029,-.070,.106],[-.015,-.074,.111],[0,-.075,.112],[.015,-.074,.111],[.029,-.069,.106]);
    if(!helmet){
      importPart(haircut);
    }else{
      oval(hair,0,.033,-.051,.124,.13,.097);
      oval(hair,0,-.04,-.078,.095,.064,.046);
      for(const side of [-1,1])oval(hair,side*.102,.044,-.006,.026,.077,.073,-.16);
      for(const side of [-1,1]){
        const x=side*.118;
        line(ink,.007,[x,.027,-.062],[x,-.079,.008],[side*.059,-.131,.062],[0,-.139,.069]);
        line(ink,.006,[x,.043,.046],[x,-.078,.008]);
      }
      form(ink,[[.013,.142,.155,-.018],[.052,.156,.169,-.015],[.088,.149,.147,-.017]]);
      form(0x168887,[[.04,.159,.171,-.017],[.089,.156,.166,-.016],[.151,.129,.135,-.009],[.182,.071,.091],[.19,.027,.034]]);
      oval(0x105451,0,.041,.125,.139,.018,.071,.075);
      for(const s of [-1,1]){
        oval(ink,s*.059,.177,.014,.015,.009,.074,-.07,-s*.27);
        oval(ink,s*.105,.152,-.025,.012,.009,.045,.24,-s*.64);
        line(reflective,.005,[s*.148,.067,.061],[s*.158,.071,-.021],[s*.144,.074,-.098],[s*.107,.071,-.148],[s*.065,.068,-.175]);
        line(ink,.005,[s*.155,.107,-.015],[s*.148,.102,-.082],[s*.121,.101,-.12]);
        line(0x105451,.008,[s*.036,.161,.088],[s*.043,.146,.126],[s*.053,.125,.14]);
      }
      // Rear dial and strap channels on the shell.
      for(const s of [-1,1]){
        line(0x105451,.008,[s*.023,.179,-.048],[s*.032,.156,-.13],[s*.043,.107,-.17]);
        line(ink,.005,[s*.074,.143,-.122],[s*.081,.128,-.134],[s*.087,.094,-.155]);
        oval(0x105451,s*.092,.053,-.143,.022,.016,.014);
        line(0x9c3927,.003,[s*.114,-.075,.012],[s*.12,-.068,.014]);
      }
      oval(ink,0,.002,-.148,.034,.021,.014);
      oval(reflective,0,.004,-.16,.016,.006,.002);
      oval(ink,0,.054,-.188,.064,.022,.008);oval(0xf47650,0,.055,-.195,.043,.009,.006);
    }
  });
  // Seven-and-a-half heads on the standing rig. The chin meets the neck
  // with clearance for looking up from the bars.
  return mesh.scale(.804,.842,.872);
}

function jacket(){
  return sculpt(({form,oval,line,importPart})=>{
    const fabric=[[.005,.18,.137],[.035,.184,.135],[.052,.182,.128],[.065,.174,.127],[.082,.179,.126],
      [.105,.173,.12],[.134,.169,.119],[.157,.170,.120],[.174,.164,.115],[.212,.163,.114],
      [.247,.169,.117],[.285,.184,.125],[.307,.185,.125],[.337,.193,.129],[.37,.201,.131],[.391,.198,.127],
      [.403,.192,.121],[.43,.207,.119],[.455,.210,.111,-.006],[.487,.145,.089]];
    const shell=form(coat,fabric,.87,(u,v,y,a)=>{
      const side=Math.abs(u),press=Math.exp(-(((side-.72)/.17)**2+((y-.34)/.14)**2));
      const ripple=Math.sin(a*6+y*42)*Math.sin(a*3-y*9);
      const crease=(y<.034||y>.43)?0:Math.sin(y*79+side*5)*side;
      const ao=1-.28*press-.15*side**3-.15*(y<.078?1:0)-.33*(y>.39?1:0)+.09*crease;
      return [1+.018*ripple+.025*crease,.006*Math.sin(a*4+y*13),ao,0];
    });
    // Pigment darkens under the straps and around the reinforced side panels.
    const p=shell.attributes.position,c=shell.attributes.color;
    for(let i=0;i<c.count;i++){
      const x=Math.abs(p.getX(i)),y=p.getY(i),z=Math.abs(p.getZ(i));
      const crease=T.MathUtils.smoothstep(x,.095,.142)*(1-T.MathUtils.smoothstep(z,.03,.111));
      const wash=Math.exp(-(((x-.07)/.068)**2+((y-.29)/.115)**2));
      c.setXYZ(i,c.getX(i)*(1-.46*crease+.08*wash),
        c.getY(i)*(1-.60*crease+.21*wash),c.getZ(i)*(1-.5*crease+.28*wash));
    }
    form(trim,[[-.014,.18,.137],[.012,.184,.139],[.033,.184,.135]]);
    form(0x9b422c,[[.011,.183,.14],[.018,.185,.139]]);
    form(skin,[[.45,.068,.069],[.612,.060,.06,.004]]);
    form(ink,[[.423,.053,.035,.088],[.449,.067,.042,.073],
      [.479,.089,.082,.023],[.516,.083,.08],[.529,.074,.07]]);
    // Tailored hood with three folds. The back rises gently at the centre
    // and falls away from the nape when the cyclist bends forward.
    form(trim,[[.347,.136,.063,-.126],[.395,.183,.097,-.102],
      [.44,.164,.093,-.107],[.499,.137,.08,-.094]],.8);
    form(coat,[[.387,.143,.069,-.154],[.408,.174,.077,-.151],
      [.433,.177,.081,-.149],[.467,.164,.09,-.136],[.508,.145,.092,-.118],
      [.527,.117,.088,-.094],[.534,.094,.06,-.075]],.86,
      (u,v,y,a)=>[1+.027*Math.sin(a*5+y*64),.014*Math.cos(a*2)+.007*Math.sin(a*3+y*22),.78+.19*Math.sin((y-.404)*26),0]);
    line(0x9b422c,.003,[0,.392,-.228],[0,.438,-.234],[0,.509,-.201],[0,.549,-.115]);
    for(const s of [-1,1]){
      line(trim,.006,[s*.113,.389,-.199],[s*.156,.424,-.191],[s*.132,.496,-.185],[s*.096,.519,-.146]);
      line(lightCoat,.0045,[s*.093,.518,-.162],[s*.064,.532,-.189],[0,.545,-.179]);
      line(ink,.008,[s*.079,.527,-.069],[s*.055,.532,.042],[s*.044,.488,.09],[0,.453,.12]);
      line(0x9b422c,.013,[s*.127,.495,-.109],[s*.114,.491,.017],[s*.067,.475,.09],[0,.428,.124]);
      line(coat,.009,[s*.116,.486,-.109],[s*.105,.479,.023],[s*.06,.458,.097],[0,.423,.129]);
      line(lightCoat,.0025,[s*.108,.501,-.015],[s*.08,.483,.073],[s*.046,.447,.112]);
    }
    line(0x653733,.005,[0,-.01,.142],[0,.082,.129],[0,.197,.117],[0,.36,.134],[0,.438,.128]);
    line(0x9b422c,.006,[-.009,.024,.138],[-.009,.212,.117],[-.009,.36,.134],[-.009,.437,.128]);
    oval(0xf2bc73,0,.408,.134,.008,.021,.004);
    line(0x394344,.0035,[0,.401,.138],[0,.376,.141],[.007,.366,.14]);
    for(let j=0;j<24;j++){
      const y=.055+j*.013;
      oval(0xd7ad78,0,y,.119+.021*Math.min(1,Math.abs(y-.2)*6.5),.003,.0015,.002);
    }
    for(const s of [-1,1]){
      line(0x9b422c,.004,[s*.075,.446,.094],[s*.112,.427,.102],[s*.136,.417,.094],[s*.166,.38,.081]);
      line(0x244344,.0029,[s*.051,.054,.132],[s*.089,.109,.113],[s*.122,.164,.09]);
    }
    for(const s of [-1,1]){
      line(trim,.006,[s*.052,.045,.123],[s*.101,.13,.105],[s*.123,.17,.084]);
      line(ink,.004,[s*.068,.465,.106],[s*.058,.419,.129],[s*.068,.351,.134]);
      line(cream,.0019,[s*.066,.464,.11],[s*.056,.42,.132],[s*.066,.351,.137]);
      oval(ink,s*.067,.337,.135,.005,.015,.005);
      line(ink,.025,[s*.149,.133,-.095],[s*.174,.25,.041],[s*.153,.403,.099],[s*.142,.474,.047],[s*.135,.465,-.052],[s*.135,.387,-.147]);
      line(teal,.019,[s*.166,.288,.079],[s*.15,.399,.112],[s*.14,.463,.072],[s*.136,.482,-.031]);
      line(0x43857e,.003,[s*.153,.295,.089],[s*.137,.396,.123],[s*.128,.463,.078]);
      line(reflective,.004,[s*.161,.304,.097],[s*.156,.339,.113],[s*.151,.366,.124]);
      oval(ink,s*.162,.28,.089,.025,.016,.008);
      line(0x8db2af,.002,[s*.151,.28,.098],[s*.173,.28,.098]);
      // Lower welt and zipper pull.
      line(0x9b422c,.003,[s*.05,.045,.134],[s*.095,.115,.115],[s*.137,.169,.087]);
      line(0xf2bc73,.0023,[s*.13,.161,.094],[s*.123,.15,.106],[s*.12,.144,.113]);
      oval(ink,s*.117,.138,.116,.005,.011,.004,.22,-s*.49);
      // Chest seam and reinforced shoulders.
      line(trim,.003,[s*.038,.373,.134],[s*.109,.382,.108],[s*.168,.413,.082]);
      line(lightCoat,.0015,[s*.036,.368,.134],[s*.108,.378,.109],[s*.168,.406,.082]);
    }
    line(cream,.0038,[-.116,.306,.108],[-.097,.331,.119],[-.09,.323,.123],[-.082,.329,.124],[-.072,.313,.13]);
    line(cream,.002,[-.114,.3,.11],[-.098,.302,.119],[-.076,.305,.128]);
    importPart(daypack);
  });
}

const garments=new Map();
function piece(name,build){
  if(!garments.has(name))garments.set(name,build());
  const mesh=new T.Mesh(garments.get(name),cloth);
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;return mesh;
}
function segment(name,r1,r2,color,cuff){
  return piece(name,()=>sculpt(({form,oval})=>{
    const steps=[[-1.02,r2*.81,r2*.85],[-.95,r2,r2],[-.62,r1*.55+r2*.45,r1*.6+r2*.4],[-.24,r1,r1],[-.03,r1*.97,r1*.96],[.058,r1*.70,r1*.72]];
    // Folds cluster around elbows, knees and the ribbed cuffs. Metric depth
    // is independent of the animated length of each limb.
    const sleeve=name==='sleeve'||name==='forearm',lower=name==='calf'||name==='forearm';
    const rings=[];
    for(let j=0;j<=30;j++){
      const y=-1.02+j*1.078/30;
      const i=Math.max(1,steps.findIndex(x=>x[0]>=y-1e-6)),a=steps[i-1],b=steps[i];
      const k=(y-a[0])/(b[0]-a[0]);
      rings.push([y,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]);
    }
    const fabric=form(color,rings,.91,(u,v,y,a)=>{
      const joint=lower?Math.exp(-(((y+.20)/.19)**2)):Math.exp(-(((y+.8)/.15)**2));
      const hem=lower?Math.exp(-(((y+.84)/.115)**2)):0;
      const fold=Math.sin(y*36+u*3+Math.sin(a*2))*joint+Math.sin(y*49+v*2)*hem;
      const seam=Math.pow(Math.max(0,-v),36);
      const r=1+fold*(sleeve?.080:.056)+.019*Math.sin(a*6+2*y)-.017*seam;
      return [r,.010*Math.cos(a*3)*joint,1+.14*fold-.12*joint-.08*hem-.15*seam,0];
    });
    const p=fabric.attributes.position,c=fabric.attributes.color;
    const panel=new T.Color(sleeve?trim:ink).toArray();
    for(let j=0;j<c.count;j++){
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      const side=T.MathUtils.smoothstep(-z,0,.072);
      const fold=Math.exp(-(((y+(lower?.19:.78))/.3)**2));
      const seam=T.MathUtils.smoothstep(Math.abs(x),r1*.76,r1*.94);
      const q=side*fold*.64+seam*.18;
      for(let k=0;k<3;k++)c.array[j*3+k]=T.MathUtils.lerp(c.array[j*3+k],panel[k],q);
    }
    oval(color,0,0,0,r1,.14,r1);
    if(name==='sleeve'){
      // Reflective tape on the biceps, binding stitched above and below.
      form(trim,[[-.465,.073,.074],[-.40,.074,.075],[-.267,.077,.077]],.89);
      form(0x9b422c,[[-.448,.074,.075],[-.431,.075,.076]],.89);
      form(reflective,[[-.38,.076,.077],[-.343,.0765,.077]],.89);
      form(lightCoat,[[-.321,.077,.078],[-.312,.077,.078]],.89);
    }
    if(name==='forearm'){
      form(trim,[[-.949,.05,.051],[-.85,.054,.055],[-.79,.055,.055]],.87);
      form(0x9b422c,[[-.872,.055,.055],[-.832,.055,.055]],.89);
      form(0xc98b52,[[-.857,.0555,.056],[-.838,.0555,.056]],.89);
    }
    if(name==='calf'){
      form(0x18303b,[[-.985,.052,.054],[-.948,.056,.056],[-.889,.056,.057]]);
      form(0x8db2af,[[-.938,.057,.057],[-.924,.057,.057]]);
    }
    if(cuff)form(cuff,[[-1.018,r2*1.03,r2*1.04],[-.94,r2*1.12,r2*1.14],[-.90,r2*1.20,r2*1.19]]);
  }));
}
function trainer(){
  return piece('trainer',()=>sculpt(({form,oval,line})=>{
    form(ink,[[-.094,.052,.122,.052],[-.088,.061,.139,.051],[-.081,.064,.143,.05]],.62);
    form(cream,[[-.082,.063,.141,.051],[-.069,.066,.144,.051],[-.057,.065,.143,.05]],.62);
    form(0xe2d3b5,[[-.057,.064,.137,.05],[-.027,.063,.128,.046],[.014,.052,.079,-.001],[.025,.044,.055,-.005]],.64);
    for(const s of [-1,1])line(teal,.009,[s*.058,-.026,-.047],[s*.061,-.042,.023],[s*.057,-.024,.068]);
    form(0x174f51,[[-.015,.027,.043,.086],[.003,.028,.039,.081],
      [.017,.025,.029,.059],[.025,.021,.013,.045]],.64);
    for(let j=0;j<4;j++){
      const z=.052+j*.023,y=.02-j*.0075;
      for(const s of [-1,1])oval(0x876950,s*.031,y-.001,z,.0044,.003,.0044);
      line(0x9d7654,.0025,[-.032,y,z],[-.013,y+.006,z+.008],[.008,y+.009,z+.009],[.031,y,z]);
      line(cream,.0022,[-.031,y,z],[.001,y+.01,z+.009],[.031,y,z]);
    }
    oval(0xc47c4a,0,-.015,-.081,.033,.03,.009);
    line(ink,.005,[0,.014,-.079],[0,.03,-.079],[0,.038,-.077],[0,.029,-.066]);
    for(const s of [-1,1]){
      line(teal,.008,[s*.055,-.049,-.042],[s*.045,-.043,-.071],[0,-.04,-.088]);
      line(cream,.002,[s*.051,-.049,-.053],[s*.045,-.046,-.075],[s*.012,-.046,-.088]);
      line(0xc47c4a,.004,[s*.06,-.027,.002],[s*.061,-.034,.036],[s*.057,-.018,.065]);
      line(0xa18d76,.002,[s*.05,-.034,.116],[s*.042,-.041,.142],[s*.025,-.05,.169]);
    }
  }));
}

const axis=new T.Vector3();
const reach=new T.Vector3(),bend=new T.Vector3();
function solveElbow(side,shoulder,wrist,elbow,casting){
  // Keep a constant sleeve length, including when a runner pumps their arms.
  const upper=.276,lower=.237;
  reach.subVectors(wrist,shoulder);
  const d=Math.min(upper+lower-.001,reach.length());
  reach.normalize();wrist.copy(shoulder).addScaledVector(reach,d);
  const along=(upper*upper-lower*lower+d*d)/(2*d);
  if(casting)bend.set(-.48,-1,-.32);
  else bend.set(side*.23,-.40,-1);
  bend.addScaledVector(reach,-bend.dot(reach)).normalize();
  elbow.copy(shoulder).addScaledVector(reach,along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
}
function link(mesh,a,b){
  axis.subVectors(b,a);mesh.position.copy(a);mesh.scale.y=axis.length();
  mesh.quaternion.setFromUnitVectors(down,axis.normalize());
}
export const crankRadius=.159;
// Low cost rig for the existing distant students and waiting passengers.
export function pedestrian(color=0xae654a){
  const group=new T.Group(),limbs=[];
  const body=piece('campus coat '+color,()=>sculpt(({form,oval})=>{
    form(color,[[.82,.15,.105],[.91,.177,.116],[1.12,.159,.119],[1.32,.20,.11],[1.39,.113,.081]]);
    oval(skin,0,1.41,0,.063,.114,.065);
    oval(skin,0,1.542,.012,.114,.135,.115);
    oval(hair,0,1.619,-.017,.124,.095,.135);
    oval(hair,0,1.556,-.058,.117,.092,.074);
    for(const s of [-1,1])oval(hair,s*.042,1.55,.116,.009,.011,.006);
    form(ink,[[.91,.148,.062,-.142],[1.11,.164,.088,-.16],[1.31,.133,.064,-.147]],.65);
  }));
  group.add(body);
  for(const side of [-1,1]){
    const leg=piece('campus trousers',()=>sculpt(({form,oval})=>{
      form(pants,[[-.791,.053,.068],[-.4,.063,.071,.027],[0,.083,.091]]);
      oval(ink,0,-.80,.038,.064,.06,.126);
    }));
    const arm=piece('campus sleeve '+color,()=>sculpt(({form,oval})=>{
      form(color,[[-.457,.045,.048,.029],[-.3,.061,.062,-.04],[0,.069,.068],[.036,.045,.044]]);
      oval(skin,0,-.483,.043,.041,.069,.045);
    }));
    leg.position.set(side*.092,.86,0);arm.position.set(side*.204,1.318,0);
    group.add(leg,arm);limbs.push({leg,arm,side});
  }
  return {group,step(t){
    for(const {leg,arm,side} of limbs){
      leg.rotation.x=side*.33*Math.sin(t);
      arm.rotation.x=-leg.rotation.x*.82;
    }
  }};
}

// The hand origin is also the projectile socket. Keep the palm on it and
// spread the fingers above the emission point, with the thumb toward the body.
let openPalm;
function castHand(){
  return openPalm??=sculpt(({oval})=>{
    oval(skin,0,-.014,-.014,.044,.051,.024);
    for(let i=-1.5;i<2;i++)oval(skin,i*.027,.054-.006*i*i,-.01,.011,.046-.004*i*i,.011,.1,-.21*i);
    oval(skin,-.047,-.004,-.013,.014,.038,.014,.24,.76);
  });
}

export function student(cycling=false){
  const group=new T.Group(),torso=piece('field jacket',jacket),face=piece(cycling?'helmet':'hair',()=>head(cycling));
  const hips=piece('waist',()=>sculpt(({oval})=>oval(pants,0,0,0,.171,.107,.116)));
  group.add(torso,face,hips);
  const limbs=[-1,1].map(side=>{
    const upper=segment('sleeve',.074,.058,coat);
    const fore=segment('forearm',.061,.043,coat,trim);
    const hand=piece('hand',()=>sculpt(({oval})=>{
      oval(skin,0,-.018,.012,.037,.050,.041,.22);
      for(let i=0;i<4;i++)oval(skin,-.007,-.053+.004*Math.abs(2-i),-.014+i*.018,.026,.035,.013,.21);
      oval(0xcc8861,-.019,-.022,.047,.017,.035,.018,.35,-.33);
    }));
    hand.scale.x=side;
    const thigh=segment('thigh',.084,.066,pants);
    const shin=segment('calf',.068,.049,0x2b4257,ink);
    const shoe=trainer();group.add(upper,fore,hand,thigh,shin,shoe);
    return {side,upper,fore,hand,thigh,shin,shoe};
  });
  const shoulder=new T.Vector3(),elbow=new T.Vector3(),wrist=new T.Vector3(),hip=new T.Vector3(),knee=new T.Vector3(),foot=new T.Vector3();
  const mix=T.MathUtils.lerp;
  let phase=0,lastBob=null,weight=0,run=0,clock=0;
  const grounded=new T.Vector3(),grip=new T.Vector3(),sole=new T.Vector3(),pedalPos=new T.Vector3();
  // Blend targets, not bone matrices. The knees and elbows stay articulated
  // while the pelvis travels over the saddle or comes down onto the trail.
  function pose(pedal,seat,effort=0,steering=0,transfer=0,motor=false,combat=null){
    const sway=Math.sin(phase),passing=Math.cos(phase),stroke=Math.sin(pedal);
    const stride=sway*(1-.1*run)+.1*run*Math.asin(sway*.97)/Math.asin(.97);
    const bounce=weight*stride*stride;
    const breath=.5-.5*Math.cos(clock*2.09);
    const upright=.98-weight*(.009+.019*run)-(.052+.023*run)*bounce;
    const bloom=combat?.burst||0,jet=combat?.flame||0,plant=combat?1-weight:0;
    const ready=combat?1-bloom:0,shot=combat?.cast||0,hit=combat?.hit||0;
    const drive=Math.max(shot,jet),kick=4*shot*(1-shot),aim=(combat?.pitch||0)*.76;
    const pelvis=mix(upright,1.057+.005*effort*stroke*stroke,seat)+.025*transfer-.079*plant-.018*ready*weight;
    const age=combat?.age||0;
    const sweep=bloom?T.MathUtils.smoothstep(age,.06,.35):0;
    const lean=mix(.025+.006*breath+weight*(.063+.112*run),.49+effort*.039,seat)
      +ready*(.087-.079*weight)+.099*drive-.083*kick-.143*hit+bloom*(.19-.27*sweep);
    const yaw=mix(.108*sway*weight,.024*stroke+steering*.035,seat)
      +.255*ready+.205*drive-.134*kick-.172*hit+bloom*(.48*sweep-.24);
    const offsetX=mix(-.020*passing*weight+.004*breath,.013*stroke,seat)-.077*transfer;
    hips.position.set(offsetX,pelvis,-.226*seat);
    hips.rotation.y=-yaw*.52;
    torso.position.copy(hips.position);
    torso.rotation.set(lean,yaw,mix(.029*passing*weight,.028*stroke,seat)+.043*drive+.08*hit,'YXZ');
    face.position.set(0,.659,.018).applyQuaternion(torso.quaternion).add(hips.position);
    face.rotation.set(mix(.007+.011*breath-.023*bounce,.078+.015*stroke,seat)-.57*aim-.08*hit,
      yaw*(.29-.24*ready)+steering*.13*seat+.041*Math.sin(clock*.94)*(1-weight)*(1-seat),
      .012*passing*weight*(1-seat)+.32*seat*steering,'YXZ');
    for(const {side,upper,fore,hand,thigh,shin,shoe} of limbs){
      const forward=stride*side*weight;
      const lift=Math.max(0,side*passing)*weight;
      const armPump=run*weight;
      shoulder.set(side*.191,.425,0).applyQuaternion(torso.quaternion).add(hips.position);
      grounded.set(offsetX+side*(.23+.014*armPump),pelvis-.058+.054*Math.abs(forward)+.146*armPump,
        .065-.239*forward+.152*armPump);
      grip.set(side*.29,1.14,.251);
      wrist.lerpVectors(grounded,grip,seat);
      wrist.y+=.063*transfer;
      const casting=combat&&side<0;
      if(combat){
        // -X is anatomical right. Plant the off foot and let the free arm
        // sweep back while the lead palm drives out and recoils.
        if(casting){
          const reach=.294+.199*drive-.071*kick;
          wrist.set(-.267-.045*kick,shoulder.y-.142+.18*drive+.062*kick+reach*Math.sin(aim),
            shoulder.z+reach*Math.cos(aim));
        }else{
          const guard=combat.guard;
          wrist.set(.27+.126*drive-.15*guard,shoulder.y-.229-.109*drive+guard*(.28+.33*Math.sin(aim)),
            shoulder.z+.177-.289*drive+.32*guard);
        }
        if(bloom){
          // Gather at the sternum, then lead the outward arc with one palm.
          const arc=T.MathUtils.smoothstep(age+side*.04,.06,.49);
          wrist.x=mix(wrist.x,side*(.065+.525*arc),bloom);
          wrist.y=mix(wrist.y,shoulder.y-.12+.29*Math.sin(arc*Math.PI)+side*.21*arc,bloom);
          wrist.z=mix(wrist.z,shoulder.z+.31-.18*arc,bloom);
        }
      }
      solveElbow(side,shoulder,wrist,elbow,casting);
      link(upper,shoulder,elbow);link(fore,elbow,wrist);hand.position.copy(wrist);
      if(side<0)hand.geometry=casting?castHand():garments.get('hand');
      if(casting){
        hand.position.addScaledVector(axis,.025);
        hand.position.y+=.025;
        hand.rotation.set(-aim-.46*(1-drive),.13,.28-.2*drive+.21*kick);
      }else hand.rotation.set(mix(forward*.23-armPump*.52,-.55,seat),.16*side*(1-seat),-.074*side*(1-seat));
      hip.set(side*.094,0,0).applyQuaternion(hips.quaternion).add(hips.position);
      // During a dismount one leg reaches down while the other arcs away
      // from the crank. Use the reverse path for a mount. Keep a small bend
      // when the grounded leg would reach full extension.
      const footBlend=seat+side*.175*transfer;
      const a=pedal+(side>0?Math.PI:0);
      pedalPos.set(side*.139,.415+Math.sin(a)*crankRadius,-.088+Math.cos(a)*crankRadius);
      if(motor)pedalPos.set(side*.238,.43,-.11);
      sole.set(side*(.102-.017*weight),.094+lift*(.118+.131*run),forward*(.316+.067*run));
      sole.x+=side*.137*plant;sole.z+=side*.174*plant;
      foot.lerpVectors(sole,pedalPos,footBlend);
      foot.x+=side*transfer*(side>0?.138:.071);
      foot.z-=transfer*(side>0?.226:.058);
      foot.y+=transfer*(side>0?.176:.037);
      const dy=foot.y-hip.y,dz=foot.z-hip.z;
      const length=Math.max(1e-6,Math.hypot(dy,dz)),span=hip.distanceTo(foot);
      const offset=Math.sqrt(Math.max(0,.451**2-span**2*.25))/length;
      knee.lerpVectors(hip,foot,.5);knee.y+=dz*offset;knee.z-=dy*offset;
      if(motor)knee.x=side*.318;
      link(thigh,hip,knee);link(shin,knee,foot);shoe.position.copy(foot);
      // Running toe-off, with the supporting sole flat on the ground.
      shoe.rotation.set(-lift*side*sway*(.48+.38*run)*(1-seat)+transfer*.19,plant*(side<0?-.35:.08)||0,0);
    }
  }
  function step(bob,motion=0,running=false,dt=0,combat=null){
    // Keep deterministic absolute phase for static studies. During play,
    // rescale distance-driven cadence independently of the camera bob,
    // and ease changes in stride when Shift is pressed or released.
    if(cycling){pose(bob,1);return;}
    const elapsed=T.MathUtils.clamp(dt,0,.1);
    clock+=elapsed;
    weight=motion;
    run=elapsed?T.MathUtils.damp(run,Number(running),13,elapsed):Number(running);
    if(lastBob===null||!elapsed)phase=bob;
    else{
      const delta=bob-lastBob;
      if(delta<0||delta>2)phase=bob;
      else phase+=delta*mix(1.50,.85,run);
    }
    lastBob=bob;
    pose(0,0,0,0,0,false,combat);
  }
  function transfer(pedal,seat,effort,steering){
    pose(pedal,seat,effort,steering,4*seat*(1-seat));
  }
  step(0);
  // Same articulated student as the bike, parented to the saddle.
  function equestrian(fold,rise,steer,pace,landing,lift=0){
    const lean=.105+.20*pace+.64*fold+.13*landing+.24*lift;
    hips.position.set(0,.101+rise,-.013-.058*fold);
    hips.rotation.set(0,0,0);
    torso.position.copy(hips.position);torso.rotation.set(lean,.06*steer,0,'YXZ');
    face.position.set(0,.659,.018).applyQuaternion(torso.quaternion).add(hips.position);
    face.rotation.set(.03+.13*fold,.22*steer,0,'YXZ');
    for(const {side,upper,fore,hand,thigh,shin,shoe} of limbs){
      shoulder.set(side*.191,.425,0).applyQuaternion(torso.quaternion).add(hips.position);
      wrist.set(side*.157+.021*steer,.275+.072*fold+.114*lift,.408+.164*fold-.165*lift);
      solveElbow(side,shoulder,wrist,elbow,false);
      link(upper,shoulder,elbow);link(fore,elbow,wrist);hand.position.copy(wrist);
      hand.rotation.set(-.47,0,-side*.1);
      hip.set(side*.104,hips.position.y,hips.position.z);
      knee.set(side*.353,-.154+rise*.44,.273-.028*fold);
      foot.set(side*.412,-.557,.018);
      link(thigh,hip,knee);link(shin,knee,foot);shoe.position.copy(foot);
      shoe.rotation.set(-.06,.11*side,0);
    }
    return limbs;
  }
  return {group,step,transfer,equestrian,motorcycle:()=>pose(0,1,.6,0,0,true)};
}
