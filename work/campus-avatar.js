import * as T from 'three';
import daypack from './avatar-pack.json';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

import {studentMaterial,finish} from './student-surfaces.js';
import {anatomy,bindings,dressed,skinned,surface,peopleReady} from './campus-people.js';
import {plainStudent} from './student-plain.js';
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

function helmetShell(){
  const mesh=sculpt(({form,oval,line})=>{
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
  });
  return mesh.scale(.804,.842,.872);
}

function daypackGeometry(look){
  const back=surface(look,.06,.28,false)+.108;
  const g=sculpt(({line,importPart})=>{
    for(const s of [-1,1]){
      const strap=lift=>[[.142,.12],[.136,.2],[.126,.28],[.116,.36],[.107,.42]]
        .map(([x,y])=>[s*x,y,surface(look,s*x,y)+lift-back]);
      const over=[[s*.105,.475,-.005-back],[s*.108,.44,-.10-back],[s*.112,.38,-.135]];
      line(ink,.013,[s*.15,.09,-.1],[s*.165,.1,-.01-back],...strap(.002),...over);
      line(teal,.0105,...strap(.009).slice(1),...over.map(([x,y,z])=>[x,y+.006,z]));
      line(reflective,.003,...strap(.0185).slice(2,4));
    }
    importPart(daypack);
  });
  return g.translate(0,0,back);
}

const garments=new Map();
function piece(name,build){
  if(!garments.has(name))garments.set(name,build());
  const mesh=new T.Mesh(garments.get(name),cloth);
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;return mesh;
}
const axis=new T.Vector3(),turn=new T.Quaternion(),tilt=new T.Euler();
const openPalm=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(0,-1,0),new T.Vector3(1,0,0)));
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

// Everyday outfits for players. The first one is the local player.
const outfits=[
  {look:'ma',top:0xca5532,trousers:0x4a6483,hair:0x2b211d},
  {look:'fc',top:0x2f6f73,trousers:0x3c4d66,hair:0x6b4128},
  {look:'mb',top:0xd0a13f,trousers:0x33383f,hair:0x1b1716},
  {look:'fa',top:0x6f7fa8,trousers:0x2d3a4e,hair:0x211a1a},
  {look:'mc',top:0x3f5b45,trousers:0x5a5148,hair:0x7a5230},
  {look:'fb',top:0x9c4256,trousers:0x43566e,hair:0x1d1717}
];
export const outfitCount=outfits.length;
const wardrobe=new Map();
function wear(index,capped){
  const key=index+(capped?'c':'');
  if(!wardrobe.has(key)){
    const {look,...colours}=outfits[index],bind=bindings(look,null,true);
    wardrobe.set(key,{bind,geometry:dressed(look,{...colours,capped})});
  }
  return wardrobe.get(key);
}

export function student(cycling=false,outfit=0){
  if(!peopleReady())return plainStudent(cycling);
  outfit=Math.abs(outfit|0)%outfits.length;
  // Each joint is a plain object posed below. One skinned body follows them,
  // and the pack and helmet ride on the torso and the head.
  const group=new T.Group(),part=name=>{const o=new T.Object3D();o.name=name;return o};
  const torso=part('torso'),hips=part('hips');
  const face=cycling?piece('helmet',helmetShell):part('hair');
  const {look}=outfits[outfit],body=anatomy(look),{bind,geometry}=wear(outfit,cycling);
  torso.add(piece('day pack '+look,()=>daypackGeometry(look)));
  group.add(torso,face,hips);
  const limbs=[-1,1].map(side=>{
    const [upper,fore,hand,thigh,shin,shoe]=['sleeve','forearm','hand','thigh','calf','trainer'].map(part);
    group.add(upper,fore,hand,thigh,shin,shoe);
    return {side,upper,fore,hand,thigh,shin,shoe};
  });
  const joints=[hips,torso,face];
  for(const l of [limbs[1],limbs[0]])joints.push(l.thigh,l.shin,l.shoe,l.upper,l.fore,l.hand);
  const figure=skinned(geometry,joints,bind);figure.name='student body';group.add(figure);
  const settle=()=>{for(const joint of joints)joint.updateMatrix()};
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
    face.position.copy(body.neck).applyQuaternion(torso.quaternion).add(hips.position);
    face.rotation.set(mix(.007+.011*breath-.023*bounce,.078+.015*stroke,seat)-.57*aim-.08*hit,
      yaw*(.29-.24*ready)+steering*.13*seat+.041*Math.sin(clock*.94)*(1-weight)*(1-seat),
      .012*passing*weight*(1-seat)+.32*seat*steering,'YXZ');
    for(const {side,upper,fore,hand,thigh,shin,shoe} of limbs){
      const forward=stride*side*weight;
      const lift=Math.max(0,side*passing)*weight;
      const armPump=run*weight;
      shoulder.copy(body.shoulder).setX(side*body.shoulder.x).applyQuaternion(torso.quaternion).add(hips.position);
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
      if(casting){
        // Open palm: fingers up, facing the target.
        hand.position.addScaledVector(axis,.025);
        hand.quaternion.copy(openPalm).premultiply(turn.setFromEuler(tilt.set(-aim-.46*(1-drive),.13,.28-.2*drive+.21*kick)));
      }else{
        // The hand follows the forearm, with a small lag while walking and a
        // straighter wrist on the bars.
        tilt.set(mix(forward*.12-armPump*.2,.22,seat),0,0);
        hand.quaternion.copy(fore.quaternion).multiply(turn.setFromEuler(tilt));
      }
      hip.set(side*body.socket,0,0).applyQuaternion(hips.quaternion).add(hips.position);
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
    settle();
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
    face.position.copy(body.neck).applyQuaternion(torso.quaternion).add(hips.position);
    face.rotation.set(.03+.13*fold,.22*steer,0,'YXZ');
    for(const {side,upper,fore,hand,thigh,shin,shoe} of limbs){
      shoulder.copy(body.shoulder).setX(side*body.shoulder.x).applyQuaternion(torso.quaternion).add(hips.position);
      wrist.set(side*.157+.021*steer,.275+.072*fold+.114*lift,.408+.164*fold-.165*lift);
      solveElbow(side,shoulder,wrist,elbow,false);
      link(upper,shoulder,elbow);link(fore,elbow,wrist);hand.position.copy(wrist);
      hand.quaternion.copy(fore.quaternion);
      hip.set(side*.104,hips.position.y,hips.position.z);
      knee.set(side*.353,-.154+rise*.44,.273-.028*fold);
      foot.set(side*.412,-.557,.018);
      link(thigh,hip,knee);link(shin,knee,foot);shoe.position.copy(foot);
      shoe.rotation.set(-.06,.11*side,0);
    }
    settle();
    return limbs;
  }
  return {group,step,transfer,equestrian,motorcycle:()=>pose(0,1,.6,0,0,true)};
}
