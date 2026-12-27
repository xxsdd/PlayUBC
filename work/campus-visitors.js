import * as T from 'three';
import {studentMaterial,SKIN,FABRIC,HAIR,GLASS,TAPE} from './student-surfaces.js';

// Shared bind poses for walkers, riders and readers. One indexed mesh and one
// draw per animated student. Bones are independent so both feet can be planted
// in the same coordinates as the bench, platform or bus floor.
const cloth=studentMaterial(),cache=new Map(),seats=new Map(),threads=new Map();
const jackets=[0xb74c36,0x385875,0x55867c,0xc09343,0x884763,0x213b4d,0xd1c7ae,0x4c5a38];
const skins=[0xc3825d,0xe6ae86,0x90583e,0xf0c096,0xbb7553,0x704532];
const haircuts=[0x34221c,0x251c27,0x74422d,0xbf8d5a,0x282022,0x47302a,0x362421];
const bags=[0x223347,0xad6741,0x37534a,0x724352,0x29313d];
const ink=0x231d20,ivory=0xeee8d9,down=new T.Vector3(0,-1,0);
const dark=(c,k=.6)=>new T.Color(c).multiplyScalar(k);

function shape(id,mode){
  const key=mode+id;
  if(cache.has(key))return cache.get(key);
  const seat=mode==='seat',reader=mode==='read',small=seat||mode==='far';
  const jacket=jackets[id%8],skin=skins[id%6],hair=haircuts[(id*5+1)%7],bag=bags[id%5];
  const denim=[0x253548,0x4a586d,0x38363d,0x605951][(id+Math.floor(id/4))%4];
  const p=[],color=[],tag=[],links=[],tri=[];
  let bone=0;
  // Cross sections (height, width radius, depth radius, fore/aft offset).
  // Rounded shoulders, taper at hems and an occlusion strip beneath each cuff.
  function loft(rgb,type,x,rows,n=small?6:12,round=1,warp=null){
    const base=p.length/3,c=new T.Color(rgb);
    const bend=a=>Math.sign(a)*Math.pow(Math.abs(a),round);
    for(let j=0;j<rows.length;j++){
      const [y,w,d,z=0,shade=1]=rows[j];
      for(let i=0;i<n;i++){
        const a=2*Math.PI*i/n;
        const u=bend(Math.sin(a)),v=bend(Math.cos(a));
        const [r,dy,dz,ao,red]=warp?warp(y,u,v):[1,0,0,1,0];
        p.push(x+w*u*r,y+dy,z+d*v*r+dz);
        color.push(c.r*(1+red),c.g*(1-red),c.b);tag.push(type,shade*ao);
        links.push(bone);
        if(j>0){
          const u=base+(j-1)*n+i,v=base+(j-1)*n+(i+1)%n;
          tri.push(u,v,v+n,u,v+n,u+n);
        }
      }
    }
    const top=base+(rows.length-1)*n;
    for(let i=1;i<n-1;i++)tri.push(base,base+i+1,base+i,top,top+i,top+i+1);
  }
  function oval(rgb,type,x,y,z,w,h,d,n=small?6:9){
    const ends=small?[-1,0,1]:[-.99,-.69,0,.69,.99];
    loft(rgb,type,x,ends.map(t=>{
      const a=small?(t?.39:1):Math.sqrt(1-t*t);
      return [y+t*h,w*a,d*a,z,.96+.15*t];
    }),n);
  }
  function thread(rgb,type,r,...path){
    // Laces, seams and glasses share a finite set of local curves across
    // outfits. Keep just the sampled vertices and indices for each curve.
    const key=r+':'+path;
    let segment=threads.get(key);
    if(!segment){
      const tube=new T.TubeGeometry(new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a))),path.length*2,r,5);
      threads.set(key,segment={src:tube.attributes.position,index:tube.index.array});
      tube.dispose();
    }
    const {src,index}=segment,c=new T.Color(rgb),start=p.length/3;
    for(let i=0;i<src.count;i++){
      p.push(src.getX(i),src.getY(i),src.getZ(i));
      color.push(c.r,c.g,c.b);tag.push(type,1);links.push(bone);
    }
    for(const i of index)tri.push(i+start);
  }
  const width=id%2?.188:.204,trim=dark(jacket,.46);
  loft(denim,FABRIC,0,[[-.087,.129,.101],[-.05,.16,.117],[.065,.154,.113]]);
  const cuts=[[-.022,.165,.118,0,.63],[.024,.182,.13],[.151,.157,.115],[.298,.181,.13],
    [.414,width,.112],[.451,width*.94,.097,0,.84],[.466,width*.77,.083],[.488,.079,.079,0,.62]];
  const ribs=[];
  if(!small)for(let j=1;j<cuts.length;j++){
    const a=cuts[j-1],b=cuts[j];
    // Backfill both rings before interpolation. A missing offset means
    // centreline (0), a missing brightness means unshaded (1).
    const defaults=[0,0,0,0,1];
    for(let i=0;i<3;i++)ribs.push(defaults.map((v,k)=>T.MathUtils.lerp(a[k]??v,b[k]??v,i/3)));
  }
  loft(jacket,FABRIC,0,small?cuts:[...ribs,cuts.at(-1)],small?8:18,.92,small?null:(y,u,v)=>{
    const side=Math.abs(u),seam=Math.exp(-(((side-.72)/.13)**2));
    const fold=.03*side*Math.sin(y*104-u*5+v);
    const puff=id%3===1?.034*Math.sin(83*y+u):0;
    return [1+fold+puff,.006*Math.cos(u*4-v*2+y*17),0,.98+fold*3+puff*2.6-.21*seam-.2*(y>.387),0];
  });
  loft(skin,SKIN,0,[[.435,.062,.066,0,.54],[.592,.05,.052,.012,.66]]);
  const scarf=id%3===1?bags[(id+2)%5]:dark(jacket);
  loft(scarf,FABRIC,0,[[.378,.119,.099,-.083,.72],[.418,.142,.139,-.052],[.464,.121,.135,-.033],[.502,.098,.112,-.023]]);
  if(!small){
    loft(trim,FABRIC,0,[[-.019,.176,.134],[.015,.184,.136]],16);
    thread(dark(jacket,.27),FABRIC,.005,[0,.012,.137],[0,.151,.121],[0,.305,.135],[0,.422,.115]);
    oval(0xe1cfab,GLASS,0,.397,.125,.006,.019,.005);
    if(id%3===2)loft(ivory,FABRIC,0,[[.253,.186,.133],[.281,.189,.139]],18,.9);
    if(id%3===1)loft(scarf,FABRIC,0,[[.431,.13,.128],[.458,.15,.135],[.471,.147,.14],[.489,.132,.129],[.516,.112,.117]],16);
    for(const s of [-1,1]){
      thread(trim,FABRIC,.004,[s*.056,.056,.135],[s*.084,.107,.114],[s*.115,.168,.084]);
      thread(trim,FABRIC,.009,[s*.104,.485,-.013],[s*.104,.47,.07],[s*.067,.447,.105],[0,.424,.113]);
      if(id%3!==1)thread(ivory,FABRIC,.0027,[s*.065,.447,.11],[s*.06,.391,.12],[s*.048,.317,.133]);
    }
  }
  if(!seat&&!reader&&mode!=='table'){
    const bagZ=-.202;
    loft(bag,FABRIC,0,[[.044,.124,.06,bagZ,.64],[.079,.153,.091,bagZ],[.331,.15,.082,bagZ],[.403,.113,.06,bagZ+.021]],8,.62);
    if(!small){
      loft(dark(bag),FABRIC,0,[[.084,.109,.021,-.292],[.11,.127,.034,-.289],[.214,.121,.029,-.286]],8,.63);
      loft(ivory,TAPE,0,[[.186,.104,.006,-.32],[.198,.104,.006,-.32]],6,.66);
      loft(0xc29b6c,FABRIC,0,[[.265,.026,.01,-.29],[.31,.026,.01,-.29]],4,.74);
      for(const s of [-1,1]){
        loft(bag,FABRIC,.125*s,[[.044,.012,.023,0],[.094,.016,.018,.077],[.25,.021,.014,.101],[.41,.026,.015,.102],[.454,.025,.069,.041],[.467,.022,.098,-.02]],8);
        loft(dark(bag),FABRIC,s*.126,[[.31,.023,.017,.111],[.336,.023,.017,.111]],4);
        thread(dark(bag,.35),FABRIC,.004,[s*.15,.13,-.23],[s*.148,.304,-.23],[s*.113,.399,-.206],[0,.409,-.199]);
        thread(0xb69971,GLASS,.004,[s*.112,.087,-.321],[s*.118,.164,-.308],[s*.107,.211,-.309],[0,.22,-.303]);
      }
      thread(bag,FABRIC,.009,[-.038,.39,-.2],[-.034,.442,-.197],[.034,.442,-.197],[.038,.39,-.2]);
    }
  }
  // Face with separate cheek, chin, eyes, brows and nose. Silhouettes and
  // accessories remain recognisable at the bottom of the detail range.
  bone=1;
  const jaw=id%2?.079:.072,hat=id%4===1;
  if(small)loft(skin,SKIN,0,[[-.114,.034,.046,.026,.63],[-.092,.067,.078,.016],[-.045,.091,.092,.006],
    [.008,.098,.098],[.069,.096,.091],[.111,.065,.063]],8);
  else loft(skin,SKIN,0,[[-.114,.026,.035,.033,.67],[-.108,.044,.052,.029,.89],
    [-.089,jaw*.91,.074,.018],[-.073,jaw,.081,.014],[-.061,.085,.088,.01],[-.044,.092,.093,.006],
    [-.035,.095,.095,.005],[-.023,.097,.096,.004],[-.013,.098,.096,.003],[0,.098,.098,.002],
    [.013,.098,.098,.002],[.034,.099,.097,0,.83],[.072,.094,.095,0,.61],[.109,.067,.067]],32,.96,(y,u,v)=>{
    const spot=(a,b,w,h)=>Math.exp(-(((Math.abs(u)-a)/w)**2+((y-b)/h)**2))*Math.max(0,v);
    const eye=spot(.38,-.01,.20,.013),cheek=spot(.57,-.042,.3,.024),lip=spot(0,-.066,.33,.014);
    const nose=spot(0,-.036,.134,.037);
    return [1,0,.007*cheek+.015*nose+.003*lip-.0036*eye,.99-.15*eye-.25*spot(0,-.053,.15,.006),cheek*.13+lip*.16];
  });
  loft(hair,HAIR,0,[[-.07,.074,.054,-.055],[-.014,.101,.078,-.032],[.046,.109,.111,-.005],
    [.089,.104,.106,-.007],[.119,.086,.088,-.01],[.138,.051,.057,-.012],[.144,.021,.026,-.012]],small?8:18,.96,
    hat||small?null:(y,u,v)=>[1,.013*Math.sin(u*5)*v*Math.max(0,1-y*7),0,1,0]);
  if(id%4===0){
    oval(hair,HAIR,0,.072,-.112,.063,.063,.067,10);
    if(id%8===0)loft(hair,HAIR,0,[[-.15,.031,.023,-.177],[-.068,.056,.044,-.157],[.039,.037,.038,-.137]],10);
    if(!small)for(const s of [-1,1])
      thread(hair,HAIR,.005,[s*.052,.067,.082],[s*.087,.023,.058],[s*.087,-.038,.049],[s*.089,-.075,.034]);
  }else if(hat){
    loft(dark(bag),FABRIC,0,[[.028,.119,.119],[.069,.122,.128],[.116,.101,.112],[.154,.069,.078],[.168,.027,.036]],14);
    loft(bag,FABRIC,0,[[.014,.118,.125],[.021,.125,.129],[.054,.126,.13],[.061,.12,.126]],14);
    if(!small)loft(0xd8bc93,FABRIC,.047,[[.021,.013,.005,.121],[.05,.013,.005,.121]],6);
  }else if(id%4===2){
    for(const s of [-1,1]){
      loft(hair,HAIR,s*.084,[[-.147,.024,.053,-.036],[-.109,.04,.088,-.033],[-.012,.032,.08,-.015],[.056,.027,.072,-.007],[.078,.014,.058,-.01]],10);
      if(!small)thread(hair,HAIR,.013,[s*.026,.106,.065],[s*.073,.051,.079],[s*.099,-.014,.055],[s*.098,-.107,.036]);
    }
  }else if(!small){
    for(let j=0;j<6;j++)thread(dark(hair,.8+.073*j),HAIR,.017,[.08-j*.011,.106,.018],
      [.051-j*.016,.118,.061],[.017-j*.017,.082,.1-j*.002],[.044-j*.023,.048-.01*Math.sin(j),.09]);
  }
  if(small){
    // The low-detail rig also appears through the windscreen at close range.
    // Follow the cheek plane so the far eye disappears correctly in profile.
    for(const s of [-1,1]){
      oval(skin,SKIN,s*.094,-.027,0,.015,.024,.019,4);
      loft(ivory,GLASS,s*.036,[[-.021,.011,.003,.085],[-.013,.017,.005,.086],[-.005,.011,.003,.085]],5,1,
        (y,u)=>[1,0,-.006*u*s,1,0]);
      oval(ink,GLASS,s*.036,-.013,.091,.007,.008,.004,5);
      loft(hair,HAIR,s*.037,[[.004,.019,.003,.085],[.009,.019,.003,.085]],4,1,
        (y,u)=>[1,-.002*u*s,-.008*u*s,1,0]);
    }
    oval(skin,SKIN,0,-.035,.098,.011,.017,.015,5);
    loft(0x71362d,SKIN,0,[[-.069,.023,.004,.094],[-.065,.023,.004,.094]],6,1,
      (y,u)=>[1,.005*u*u,-.007*u*u,1,0]);
  }else{
    for(const s of [-1,1]){
      oval(skin,SKIN,s*.094,-.027,0,.014,.023,.021);
      oval(dark(skin,.7),SKIN,s*.101,-.028,.011,.007,.011,.009);
      oval(ivory,GLASS,s*.036,-.013,.091,.017,.007,.007);
      oval(0x4e3425,GLASS,s*.036,-.012,.097,.007,.0068,.003);
      oval(ink,GLASS,s*.036,-.012,.1,.004,.005,.0016);
      oval(0xfffaf1,GLASS,s*.036-.002,-.009,.102,.0014,.0014,.001);
      thread(hair,HAIR,.003,[s*.019,.007,.1],[s*.038,.013,.095],[s*.053,.012,.087],[s*.064,.008,.078]);
      thread(ink,HAIR,.0017,[s*.021,-.012,.097],[s*.035,-.006,.096],[s*.047,-.007,.092],[s*.055,-.011,.084]);
      if(id%5===2){
        thread(0x28232e,GLASS,.0023,[s*.012,-.008,.113],[s*.021,.004,.111],[s*.061,.003,.105],
          [s*.073,-.012,.101],[s*.061,-.032,.105],[s*.022,-.033,.111],[s*.012,-.008,.113]);
        thread(0x28232e,GLASS,.0023,[s*.072,-.008,.103],[s*.098,-.006,.074],[s*.107,-.005,.008]);
        thread(0x28232e,GLASS,.0023,[s*.014,-.008,.112],[0,-.006,.115]);
      }
    }
    oval(skin,SKIN,0,-.039,.108,.01,.011,.011);
    thread(dark(skin,.74),SKIN,.003,[-.016,-.069,.096],[0,-.073,.1],[.016,-.069,.096]);
    thread(0x763d36,SKIN,.0021,[-.024,-.064,.095],[-.009,-.068,.102],[.01,-.068,.102],[.024,-.064,.095]);
  }
  for(let j=0;j<2;j++){
    bone=2+j*5;
    loft(denim,FABRIC,0,[[-.458,.053,.064],[-.428,.066,.072],[-.323,.072,.082],[-.112,.089,.097],[.025,.084,.086,0,.72]]);
    bone++;
    loft(denim,FABRIC,0,[[-.433,.052,.059,0,.66],[-.399,.061,.061],[-.236,.061,.069,-.015],[-.126,.071,.08,-.008],[.024,.062,.065]]);
    if(!small)loft(dark(denim),FABRIC,0,[[-.407,.056,.062],[-.384,.063,.063],[-.375,.062,.066]]);
    bone++;
    loft(dark(jacket,.45),FABRIC,0,[[-.067,.061,.132,.046],[-.036,.065,.137,.046],[.017,.052,.078],[.035,.048,.056]],8,.68);
    loft(ivory,0,0,[[-.087,.059,.133,.045, .63],[-.062,.067,.143,.046]],8,.66);
    if(!small){
      for(let k=0;k<3;k++)thread(ivory,FABRIC,.0035,[-.029,-.001-.01*k,.07+.024*k],[0,.011-.01*k,.072+.024*k],[.029,-.001-.01*k,.07+.024*k]);
      for(const side of [-1,1])thread(bag,FABRIC,.006,[side*.052,-.034,-.047],[side*.064,-.048,.024],[side*.059,-.031,.072]);
    }
    bone++;
    loft(jacket,FABRIC,0,[[-.327,.042,.046],[-.303,.059,.059],[-.27,.063,.064],[-.22,.062,.068],
      [-.133,.072,.073],[-.053,.077,.082],[.008,.074,.073],[.039,.052,.056],[.056,.028,.029]]);
    if(!small&&id%3===2)loft(ivory,FABRIC,0,[[-.163,.073,.078],[-.137,.076,.079]]);
    bone++;
    loft(jacket,FABRIC,0,[[-.251,.043,.044,0,.64],[-.221,.056,.052],[-.196,.049,.052],
      [-.12,.063,.062],[-.079,.066,.069],[-.034,.06,.064],[.006,.062,.062],[.038,.052,.048]]);
    if(!small){
      loft(trim,FABRIC,0,[[-.257,.044,.046],[-.225,.055,.052]]);
      oval(skin,SKIN,(1-j*2)*.023,-.298,.041,.018,.033,.012);
      for(let i=0;i<4;i++)oval(skin,SKIN,0,-.343+.005*Math.abs(2-i),-.016+i*.018,.024,.025,.011);
    }
    oval(skin,SKIN,0,-.294,.011,.032,.054,.039);
  }
  if(reader){
    bone=0;
    loft(bag,FABRIC,0,[[.183,.175,.093,.317],[.194,.175,.093,.317]],8,.23);
    for(const s of [-1,1]){
      loft(ivory,0,.086*s,[[.194,.085,.089,.317],[.213,.081,.087,.317]],8,.28);
      for(let line=0;line<6;line++){
        const z=.266+line*.021;
        loft(0x888378,0,.087*s,[[.213,.062,.002,z],[.214,line===0?.035:.062,.002,z]],6,.27);
      }
    }
  }else if(mode==='queue'){
    bone=12;
    loft(ivory,0,0,[[-.064,.034,.034],[.056,.046,.046]]);
    loft(0xb47a4f,FABRIC,0,[[-.036,.038,.038],[.024,.044,.044]]);
    loft(ink,0,0,[[.055,.05,.05],[.064,.05,.05],[.068,.043,.043],[.076,.043,.043]]);
  }
  const g=new T.BufferGeometry();
  for(const [name,values,size] of [['position',p,3],['color',color,3],['surfaceData',tag,2]]){
    g.setAttribute(name,new T.Float32BufferAttribute(values,size));
  }
  // One of 13 bones drives each vertex with weight 1, exactly representable
  // by a normalized byte. Preserve the standard four-slot skinning layout.
  const ids=new T.Uint8BufferAttribute(links.length*4,4);
  const weights=new T.Uint8BufferAttribute(links.length*4,4,true);
  for(let i=0;i<links.length;i++){ids.array[4*i]=links[i];weights.array[4*i]=255;}
  g.setAttribute('skinIndex',ids);
  g.setAttribute('skinWeight',weights);
  g.setIndex(tri);g.computeVertexNormals();cache.set(key,g);
  return g;
}

const ankle=new T.Vector3(),hip=new T.Vector3(),knee=new T.Vector3(),delta=new T.Vector3(),neck=new T.Vector3();
function link(b,a,c){
  b.position.copy(a);
  b.quaternion.setFromUnitVectors(down,delta.subVectors(c,a).normalize());
}
// These independent joints have identity inverse bind matrices. Keep them
// local so neither the camera nor the shadow pass traverses a bone subtree.
class VisitorSkeleton extends T.Skeleton{
  update(){
    for(let i=0;i<this.bones.length;i++)this.bones[i].matrixWorld.toArray(this.boneMatrices,16*i);
    if(this.boneTexture)this.boneTexture.needsUpdate=true;
  }
}
export function visitor(seed,mode='walk'){
  const id=Math.abs(seed|0)%16;
  const group=new T.SkinnedMesh(shape(id,mode),cloth);
  const coffee=mode==='queue';
  const bones=Array.from({length:coffee?13:12},()=>new T.Bone());
  group.bindMode=T.DetachedBindMode;
  group.bind(new VisitorSkeleton(bones),new T.Matrix4());
  group.boundingSphere=new T.Sphere(new T.Vector3(0,.87,0),1.18);
  group.castShadow=group.receiveShadow=true;
  const torso=bones[0],head=bones[1],reader=mode==='read',table=mode==='table';
  function step(t,walk=0,seat=0,look=0,phase=t*5.35+id){
    const wave=Math.sin(phase),sway=wave*walk,transfer=Math.cos(phase),breath=Math.sin(t*1.65+id*2.37);
    // Opposite guests alternate a small hand gesture and a listening nod.
    const turn=table?Math.sin(t*1.07+id*Math.PI):0;
    const nod=Math.min(0,turn)*Math.sin(t*5.3)*.09;
    const sip=coffee?T.MathUtils.smoothstep(Math.sin(t*.62+id*2.74),.52,.96):0;
    const pelvis=.93-.019*walk-.043*sway*sway;
    const y=pelvis+seat*(.537-pelvis);
    torso.position.set(-.019*transfer*walk+.005*breath,y,0);
    torso.rotation.set(.018+.058*walk+.005*breath+(reader?.13:0),sway*.112,.021*sway);
    neck.set(0,.625,.015).applyQuaternion(torso.quaternion).add(torso.position);
    head.position.copy(neck);
    head.rotation.set((reader?.49:0)+.027*breath+.071*sip+nod,(look+.085*Math.sin(t*.87+id)+.048*sway)*(1-sip),.025*breath);
    // Linear stance phase cancels the path velocity at the planted shoe.
    // The cubic return matches that velocity at lift-off and touchdown.
    const progress=Math.asin(wave)*2/Math.PI;
    for(let j=0;j<2;j++){
      const s=j*2-1,k=2+j*5;
      hip.set(torso.position.x+s*.091,y,0);
      const lift=Math.max(0,transfer*s)**2*walk;
      const stride=progress*(transfer*s>0?2-progress*progress:1);
      ankle.set(s*.094,.087+.115*lift,s*stride*walk*.304+seat*.419);
      const dy=ankle.y-y,dz=ankle.z,span=Math.hypot(dy,dz);
      const bend=Math.sqrt(Math.max(0,.422**2-.25*span**2))/span;
      knee.lerpVectors(hip,ankle,.5);knee.y+=dz*bend;knee.z-=dy*bend;
      link(bones[k],hip,knee);link(bones[k+1],knee,ankle);
      bones[k+2].position.copy(ankle);bones[k+2].rotation.x=-.32*lift*s*sway;
      const upper=bones[k+3],fore=bones[k+4];
      upper.position.set(s*(id%2?.177:.188),.407,0).applyQuaternion(torso.quaternion).add(torso.position);
      const holding=coffee&&j===1;
      if(holding)upper.rotation.set(-.104-.73*sip,0,.109-.21*sip);
      else upper.rotation.set(.134+.46*s*sway-.29*seat,.05*s,.123*s);
      fore.position.set(0,-.301,0).applyQuaternion(upper.quaternion).add(upper.position);
      if(holding){
        fore.rotation.set(-1.74-1.55*sip,0,-.093-.231*sip);
        const cup=bones[12];
        cup.position.set(0,-.303,.012).applyQuaternion(fore.quaternion).add(fore.position);
        cup.position.x-=.052;
        cup.rotation.x=-.48*sip;
      }else{
        const gesture=j?Math.max(0,turn)*(.67+.14*Math.sin(t*6)):0;
        fore.rotation.set(-.32+.51*s*sway-seat*(reader?1.36:1.09)-gesture,-.16*s,-.048*s);
      }
    }
    for(const b of bones)b.updateMatrixWorld();
  }
  step(0);
  return {group,step};
}

export function seatedVisitor(seed){
  const id=Math.abs(seed|0)%8;
  if(!seats.has(id)){
    const {group,step}=visitor(id,'seat');step(0,0,1);
    group.updateMatrixWorld(true);
    const g=group.geometry.clone(),{position,normal,skinIndex}=g.attributes,v=new T.Vector3();
    for(let i=0;i<position.count;i++){
      const matrix=group.skeleton.bones[skinIndex.getX(i)].matrix;
      v.fromBufferAttribute(position,i).applyMatrix4(matrix);position.setXYZ(i,v.x,v.y,v.z);
      v.fromBufferAttribute(normal,i).transformDirection(matrix);normal.setXYZ(i,v.x,v.y,v.z);
    }
    g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');
    group.skeleton.dispose();seats.set(id,g);
  }
  const person=new T.Mesh(seats.get(id),cloth);person.receiveShadow=true;
  return person;
}
