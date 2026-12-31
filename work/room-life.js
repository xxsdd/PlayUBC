import * as T from 'three';
import {visitor} from './campus-visitors.js';

// Chair top centres from the room meshes. The fourth coordinate is the
// nearest desk edge in world Z. Correct for the individual chair yaw below.
const pi=Math.PI;
const seats={
  'ikb-chapman':[
    [-2.575,12.747,pi,12.51,2,'type'],[-5.213,11.062,0,11.29,6,'type'],
    [-3.804,8.125,pi,7.86,4,'type'],[2.571,3.448,pi,3.21,1,'type'],
    [5.276,1.674,0,1.99,0,'sip']],
  'fsc-atrium':[
    [2.757,11.129,pi,10.77,3,'type'],[-2.781,11.013,pi,10.77,7],
    [-4.16,5.077,0,5.31,5],[-2.861,2.249,pi,1.95,2,'type'],
    [4.113,5.001,0,5.31,0,'type']],
  'esc-commons':[
    [-3.599,4.764,pi,4.41,4,'sip'],[-5.021,2.944,0,3.19,3],
    [3.462,.508,pi,.18,2],[-3.618,.418,pi,.18,7,'type']],
  'macleod-hall':[
    [-7.65,9.082,pi,8.8,4,'type'],[-9.049,7.22,0,7.58,0,'type'],
    [-9.025,4.362,pi,4.07,7,'type'],[2.202,-7.294,pi,-7.6,2,'type']],
  'cirs-lobby':[
    [-4.062,4.024,pi,3.77,6,'type'],[-5.404,2.223,0,2.55,4],
    [-3.985,-1.169,pi,-1.44,1]],
  'lsc-concourse':[
    [-6.664,-5.067,pi,-5.39,4,'type'],[6.559,-5.127,pi,-5.39,5],[7.957,-6.84,0,-6.61,1]],
  'brock-south':[
    [7.592,4.682,pi,4.41,5,'type'],[8.943,2.946,0,3.19,7],[10.316,.565,pi,.31,3,'type']],
  'asian-library':[
    [2.97,2.199,3.21028,1.86,6,'type'],[5.53,.335,-.07542,.7,1],
    [4.25,-3.618,-.08342,-3.27,4],[5.53,-5.811,3.17495,-6.17,3]],
  'woodward-library':[
    [3.377,2.81,3.20022,2.5,2],[4.591,1.028,.11627,1.34,5],
    [3.377,-2.574,3.04298,-2.89,7],[5.805,-4.408,.10367,-4.05,0]],
  'allard-law':[
    [5.357,17.497,3.14251,17.15,1,'type'],[6.54,14.024,3.12027,13.7,4],
    [7.723,8.581,-.1355,8.9,0],[-5.68,-7.967,-.0803,-7.63,6]],
  'david-lam':[
    [2.957,4.987,3.06253,4.655,4,'type'],[4.202,.704,.06542,1.031,0],
    [8.477,4.987,3.07275,4.655,7]],
  'koerner-library':[
    [-4.913,3.372,3.09328,3,5,'type'],[-6.237,3.261,3.27199,3,3,'type'],
    [-7.563,.362,3.10442,-.01,4,'type']]
};
const padded=new Set(['asian-library','woodward-library','allard-law','david-lam','koerner-library']);
const down=new T.Vector3(0,-1,0);
function student([x,z,yaw,edge,seed,action],id){
  const coffee=action==='sip',typing=action==='type';
  const height=padded.has(id)?.5005:.4825;
  const koerner=id==='koerner-library';
  const desk=koerner?.77:padded.has(id)?.7715:.795;
  const gap=(edge-z)/Math.cos(yaw);
  const {group,rig:{bones,body:fit,leg,grip,packed}}=visitor(seed,coffee?'sip':'table');
  const [body,head]=bones;
  group.position.set(x,0,z);
  group.rotation.y=yaw;
  // The shadow map contains only the static room. A moving hand should
  // not leave a permanently baked silhouette on the desk.
  group.castShadow=false;
  const hand=new T.Vector3(),axis=new T.Vector3(),bend=new T.Vector3();
  const workstation=koerner||id==='macleod-hall'||
    (id==='ikb-chapman'&&x<0)||(id==='brock-south'&&z<1);
  const forward=koerner?(packed?.03:.061):.012;
  const lean=koerner?.172:typing?.085:.136;
  // The computer labs have a separate keyboard close to the leading edge.
  // Koerner's input devices are 14 cm further back than Chapman's.
  const keyDepth=(koerner?.294:workstation?.155:.221)-(packed?.037:0);
  const keyHeight=workstation?.078:.073;
  // The packed hand curls below the wrist. Leave room for the fingertips
  // on top of the key caps, including the downward stroke.
  const fingerDrop=fit.shoulder.x>.175?.113:.099;
  const handHeight=desk+(packed?fingerDrop+(typing?.023:.009):
    typing?keyHeight:id==='esc-commons'?.099:.088);
  const phase=seed*2.51+z*.561;
  function aim(bone,to,length){
    axis.subVectors(to,bone.position);
    bone.scale.y=axis.length()/length;
    bone.quaternion.setFromUnitVectors(down,axis.normalize());
  }
  // Equal-length two-link IK. Bend the elbow outwards so the forearm
  // clears the desk edge while the hand follows the keys or cup.
  function reach(arm,fore,side,holding){
    axis.subVectors(hand,arm.position);
    const reach2=axis.lengthSq();
    bend.set(side*1.65,-1,-.32);
    bend.addScaledVector(axis,-axis.dot(bend)/reach2).normalize();
    fore.position.lerpVectors(arm.position,hand,.5)
      .addScaledVector(bend,Math.sqrt(Math.max(0,.301**2-reach2*.25)));
    // Clamp to the table plane before articulating the bones. The sleeve
    // is 13 cm wide and the loose fabric must also clear the leading edge.
    fore.position.y=Math.max(fore.position.y,desk+.093);
    fore.position.x=side*Math.min(.344,side*fore.position.x);
    aim(arm,fore.position,.301);
    aim(fore,hand,holding&&packed?.25:.301);
    if(!holding){
      // Roll relative to the horizontal keyboard, not the shoulder yaw.
      fore.rotation.set(-pi/2-Math.asin(axis.y),Math.atan2(axis.x,axis.z),0,'YXZ');
      fore.rotateY(-side*pi/2);
    }
  }
  return {group,pose(t){
    const time=t+phase,breath=Math.sin(time*1.84);
    const sip=coffee?T.MathUtils.smoothstep(Math.sin(time*.65),.52,.972):0;
    const glance=T.MathUtils.smoothstep(Math.sin(.54*time+seed),.79,1)*(1-sip);
    body.position.set(.004*breath,height+.087,forward);
    body.rotation.x=lean+.009*breath-.065*glance;
    head.position.copy(fit.neck).applyQuaternion(body.quaternion).add(body.position);
    head.rotation.set((typing?.269:coffee?.17:.6)+.019*breath-.151*glance-.13*sip,
      (.047*Math.sin(1.67*time)+glance*(seed%2?.34:-.33))*(1-sip),.027*breath);
    for(let j=0;j<2;j++){
      const k=2+j*5,side=j*2-1;
      const hip=bones[k],knee=bones[k+1],foot=bones[k+2],arm=bones[k+3],fore=bones[k+4];
      hip.position.copy(body.position);hip.position.x+=side*fit.socket;
      knee.position.set(side*.11,koerner?(packed?.453:.487):.523,body.position.z+.403);
      foot.position.set(side*.12,.087,knee.position.z+.062*side);
      aim(hip,knee.position,leg);aim(knee,foot.position,leg);
      arm.position.copy(fit.shoulder).setX(side*fit.shoulder.x).applyQuaternion(body.quaternion).add(body.position);
      if(coffee&&j){
        const cup=bones[12];
        hand.set(.011,-.128,packed?.187:.164).add(head.position);
        cup.position.set(.125,desk+.090,gap+.091).lerp(hand,sip);
        cup.rotation.set(-.49*sip,0,0);
        // The packed sleeve ends at the wrist, 25 cm along the hand bind.
        if(grip)hand.copy(grip).applyQuaternion(cup.quaternion).add(cup.position);
        else hand.copy(cup.position).setX(cup.position.x+.061+.028*sip);
      }else{
        const motion=Math.sin(time*(typing?10.2:1.9)+side*1.8);
        hand.set(side*(typing?.105:.143)+.015*motion,
          handHeight+(typing?.005:.004)*motion,gap+(typing?keyDepth:.173)+.012*breath);
      }
      reach(arm,fore,side,coffee&&j===1);
    }
    for(const bone of bones)bone.updateMatrixWorld();
  }};
}

export function roomLife(info){
  const places=Object.hasOwn(seats,info.id)&&seats[info.id];
  if(!places)return null;
  const group=new T.Group(),actors=[];
  for(const seat of places){
    const [x,z]=seat;
    if(!info.solids.some(([l,b,r,t])=>x>l&&x<r&&z>b&&z<t))continue;
    const actor=student(seat,info.id);
    actors.push(actor);group.add(actor.group);
  }
  if(!actors.length)return null;
  function step(t){for(const actor of actors)actor.pose(t)}
  step(0);
  return {group,step,dispose(){
    // Clothing and source geometry belong to the campus visitor pool.
    // Each visitor owns only its skeleton and optional GPU bone texture.
    for(const actor of actors)actor.group.skeleton.dispose();
    actors.length=0;group.clear();group.removeFromParent();
  }};
}
