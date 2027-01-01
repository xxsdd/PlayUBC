import {crossings,crossingPosts,islandGuards,masts} from './boulevard-clearance.js'
import lampSites from './curbside-lamps.js';
import {terracePlanting} from './terrace-planting.js'
import {banks} from './terrace-flora.js'
import {plants as flora,markPlant,plantAt,shrubAt,named} from './plants29.js'
// Public art and stormwater terraces. Original geometry, no photographic textures.
import * as T from 'three';
import {uv,crossing,walkRise,pavilion,outbound,buses,line,gateway,post,xy,inlet,yaw,beds,donorColumns,racks} from './boulevard-plan.js';
import {facade,shrub as hedge} from './boulevard-buildings.js';
const silver='#a2a8a6',stone='#b2ada1',dark='#393d3e',wood='#95623d';
export function streetFurniture(g,addDetail=(_,point,draw)=>draw(g)){
  const h=(x,z)=>g.ground(...xy(x,z));
  const pt=(x,z,Y)=>{const [a,b]=xy(x,z);return [a,Y,b]};
  let seed=1057109490; // Legacy state after reeds, preserving unrelated details.
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Paved gateway median and brushed steel bike hoops.
  for(const [u,v] of racks){
    for(let i=-2;i<=2;i++){
      const x=u+i*.78,y=h(x,v)+.035;
      const q=(z,H)=>pt(x,v+z,y+H);
      for(const s of [-1,1]){
        g.beam(q(.364*s,-.06),q(.364*s,.58),.049,.049,silver,'steel');
        g.box(q(.364*s,.062),[.13,.075,.145],dark,'metal',yaw);
      }
      const cap=t=>q(.364*Math.cos(t),.58+.306*Math.sin(t));
      for(let k=0;k<10;k++)g.beam(cap(k*Math.PI/10),cap((k+1)*Math.PI/10),.051,.051,silver,'steel');
    }
  }
  const land=[[87.54,184.04],[75.61,180.08],[73.58,188.85],[86.08,192.16],[88.98,187.52]];
  const level=g.ground(...gateway.at(4.6))+.209;
  for(let i=0;i<land.length;i++){
    const a=land[i],b=land[(i+1)%land.length];
    const q=(p,d=0)=>pt(...p,level+d);
    g.tri([q(a),q(b),q([81.5,186.5])],'#c7bfb2','pavers');
    g.quad([q(b),q(a),q(a,-.59),q(b,-.59)],stone,'stone');
    g.beam(q(a),q(b),.083,.083,stone,'stone');
  }
  const {block:B}=facade(g,gateway,g.ground(...gateway.at(4.6))+.14);
  B(4.58,.126,0,7.08,.356,.84,'#494944','metal')
  B(4.58,.093,1.1,7.83,.061,.78,'#d7d1c2','stone')
  for(let j=0;j<10;j++){
    const x=1.1+j*.766
    B(x,.14,1.1,.158,.028,.161,dark,'metal')
    B(x,.158,1.1,.105,.014,.105,'#fff4d3','light')
  }
  avenueLawns(g)
  cedarHouse(g)
  trolleyLoop(g)
  plazaBeds(g)
  agriculturalCourt(g)
  frontGardens(g)
  for(const [l,r,n] of beds){
    const w=(r-l)/n
    function terrace(g,j){
      const x=l+j*w,m=x+w/2,z=inlet(m),y=poolY(g.ground,x,w)
      const K=(u,H,v,a,b,c,col,mat='concrete')=>g.box(pt(m+u,z+v,y+H),[a,b,c],col,mat,yaw+.004)
      K(0,-.56,0,w+.012,1.06,7.02,'#4a4635')
      K(-w/2+.046,-.37,0,.092,.74,6.51,'#797667')
      if(j===0||j===n-1){
        const end=j===0?-w/2+.1:w/2-.1
        K(end,-.36,0,.2,.89,6.89,stone)
        K(end,.091,0,.236,.055,6.91,'#c7c1b3','stone')
      }
      for(const s of [-1,1]){
        const v=s*3.33,center=crossing(z+v)
        const cap=(a,b)=>{
          if(b-a<.04)return
          const u=(a+b)/2-m
          K(u,-.49,v,b-a,1.12,.57,'#969489')
          K(u,.095,v,b-a-.01,.058,.59,'#c7c1b3','stone')
          if(j%4===1&&b-a>2)for(let k=-6;k<=6;k++)
            K(u+k*.091,.147,v,.085,.047,.573,['#a6805b','#b59169','#997554'][(k+6)%3],'wood')
        }
        cap(x,Math.min(x+w,center-1.62));cap(Math.max(x,center+1.62),x+w)
        K(0,-.1,2.58*s,w+.019,.23,.97,'#473f2f','matte')
        terracePlanting(g,x,w,j,s,y)
      }
    }
    // Use independent planting seeds per terrace. Cull the planting and
    // seat walls by 32 m stretches rather than by the whole boulevard.
    for(let start=0;start<n;start+=8){
      const u=l+start*w
      addDetail('University Boulevard',xy(u,inlet(u)),batch=>{
        for(let j=start;j<Math.min(start+8,n);j++)terrace(batch,j)
      })
    }
  }
  // Continuous sidewalks parallel to the terraces, one flush, dry crosswalk.
  // Use the local survey grade at each vertex, including the outer edges.
  const atGrade=(x,z,t=.034)=>pt(x,z,h(x,z)+t)
  for(let k=0;k<28;k++){
    const a=83+k*.5,b=a+.5
    const q=(v,s,t=.034)=>atGrade(crossing(v)+s*2.09,v,t)
    g.quad([q(a,-1),q(b,-1),q(b,1),q(a,1)],k>=7&&k<10?'#99968c':'#c3bfb3','concrete')
    if(k%4===1)g.beam(q(a,-1,.039),q(a,1,.039),.013,.009,'#88857c','matte')
    for(let s of [-1,1]){
      if(a<86.5||a>=93.5)continue
      const x=s<0?beds[0][1]:beds[1][0]
      const edge=v=>atGrade(crossing(v)+s*2.12,v,.05)
      g.quad([atGrade(x,a,.051),edge(a),edge(b),atGrade(x,b,.051)],'#514532','matte')
      g.beam(edge(a),edge(b),.084,.059,'#bdb7aa','concrete')
      // Low shrubs soften the two cut ends but never grow out of the path.
      const z=a+.24,span=Math.abs(x-crossing(z))-2.26
      for(let j=.36;j<span;j+=.82){
        const u=crossing(z)+s*(2.26+j)
        hedge(g,u,z,.34+.15*rand(),.27+.49*rand(),13+k+Math.floor(j*5),undefined,banks[k%2?5:2])
      }
    }
  }
  for(let s of [-1,1])for(let x=-399;x< -269;x+=1.4){
    const X=Math.min(x+1.4,-269)
    for(let i=0;i<3;i++){
      const z=(s<0?85.6:93.07)+i*.39,Z=z+.39
      const cap=(u,v)=>Math.abs(u-crossing(v))>2.25
      if(cap(x,z)&&cap(x,Z)&&cap(X,z)&&cap(X,Z))
        g.quad([atGrade(x,z,.033),atGrade(x,Z,.033),atGrade(X,Z,.033),atGrade(X,z,.033)],'#738948','turf')
    }
  }
  const rock=(i,top)=>{
    const a=i*Math.PI/4,z=top?.61:1
    return pt(-393.8+z*1.49*Math.cos(a),90.35+z*.96*Math.sin(a),top?95.86+.28*Math.sin(a*2):94.52)
  }
  for(let i=0;i<8;i++){
    g.quad([rock(i,0),rock(i,1),rock(i+1,1),rock(i+1,0)],i%2?'#887962':'#907e61','stone')
    g.tri([rock(i,1),rock(i+1,1),pt(-394.09,90.3,96.24)],'#a39275','stone')
  }
  const deck=(x,v,t=0)=>pt(x,v,h(x,v)+walkRise(x,v)+t)
  for(let i=0;i<64;i++){
    const v=90+(i-31.5)*.115,a=v-.0535,b=v+.0535
    const l=-269,r=-266.23,c=['#b59879','#ac9075','#bd9f80','#a8866b'][Math.floor(rand()*4)]
    g.quad([deck(l,a),deck(l,b),deck(r,b),deck(r,a)],c,'wood')
    g.quad([deck(l,a),deck(r,a),deck(r,a,-.07),deck(l,a,-.07)],'#574637','wood')
    g.quad([deck(l,a-.004,-.06),deck(l,b+.004,-.06),deck(r,b+.004,-.06),deck(r,a-.004,-.06)],'#40382e','wood')
    for(const x of [l,r])g.quad([deck(x,a),deck(x,b),deck(x,b,-.46),deck(x,a,-.46)],c,'wood')
    if(i===0||i===63){
      const edge=i?b:a
      g.quad([deck(l,edge,-.07),deck(r,edge,-.07),deck(r,edge,-.46),deck(l,edge,-.46)],'#75614e','wood')
    }
  }
  const [X,Z]=post,[l,r,n]=beds.find(([a,b])=>X>=a&&X<b),w=(r-l)/n
  const Y=poolY(g.ground,l+Math.floor((X-l)/w)*w,w)+.092
  g.box(pt(X,Z,Y-.31),[1.56,.67,2.13],'#5e563b','matte',yaw)
  const p=(x,y,z)=>pt(X+x*.94-z*.341,Z+x*.341+z*.94,Y+y)
  function lathe(levels,col,sides=24){
    for(let i=1;i<levels.length;i++)for(let j=0;j<sides;j++){
      const q=([y,r,x=0,z=0,d=r],k)=>p(x+r*Math.cos(2*Math.PI*k/sides),y,z+d*Math.sin(2*Math.PI*k/sides))
      g.quad([q(levels[i-1],j),q(levels[i],j),q(levels[i],j+1),q(levels[i-1],j+1)],col[j%col.length],'wood')
    }
  }
  const cedar=['#b3926d','#bba07a','#b09471','#bc9e74'],black='#242225'
  lathe([[-.08,.39],[.91,.39],[.95,.365]],[black])
  lathe([[.89,.373],[3.49,.338],[5.28,.323],[5.94,.301],[6.38,.368],[6.51,.28],[6.65,.25]],cedar)
  // Keep the carved arms and hands with the main figure even when small trim is culled.
  function stroke(a,b,t,c){
    const unit=v=>v.map(x=>x/Math.hypot(...v))
    const cross=(u,v)=>u.map((_,k)=>u[(k+1)%3]*v[(k+2)%3]-u[(k+2)%3]*v[(k+1)%3])
    const e=unit(b.map((x,i)=>x-a[i])),u=unit(cross(e,Math.abs(e[1])>.92?[1,0,0]:[0,1,0])),v=cross(e,u)
    function rim(center,i){
      const alpha=i*Math.PI/4
      return p(...center.map((x,k)=>x+.55*t*(Math.cos(alpha)*u[k]+Math.sin(alpha)*v[k])))
    }
    for(let i=0;i<8;i++){
      g.quad([rim(a,i),rim(a,i+1),rim(b,i+1),rim(b,i)],c,'wood')
      g.tri([rim(a,i+1),rim(a,i),p(...a)],c,'wood')
      g.tri([rim(b,i),rim(b,i+1),p(...b)],c,'wood')
    }
  }
  for(const s of [-1,1]){
    const edge=(j,k)=>p(.07+j*.022,1.18+j*.224,s*(.37-j*.009+k*.027))
    for(let j=0;j<12;j++){
      const a=j<5?.11*j:.59,b=j<4?.11*(j+1):.59
      g.quad([edge(j,0),p(.07+j*.022-a,1.18+j*.224,.331*s),p(.092+j*.022-b,1.404+j*.224,.331*s),edge(j+1,0)],black,'wood')
    }
    stroke([.02,1.18,s*.373],[.31,2.67,s*.3],.062,'#e0c8a6')
    stroke([-.22,1.47,s*.328],[0,3.66,s*.361],.078,black)
  }
  const coil=(u,t)=>{const a=u*Math.PI*2,R=.34+.154*Math.cos(t);return p(R*Math.cos(a),3.59+u*.304+.16*Math.sin(t),R*Math.sin(a))}
  for(let j=0;j<192;j++)for(let k=0;k<10;k++){
    const q=(a,b)=>coil(a/32,b*Math.PI/5)
    g.quad([q(j,k),q(j+1,k),q(j+1,k+1),q(j,k+1)],(j+(k===1?1:0))%5===0&&(k===1||k===0)?'#b39e7f':black,'wood')
  }
  stroke([.39,5.19,.09],[.46,6.42,0],.143,black)
  for(const s of [-1,1]){
    stroke([.014,6.38,.298*s],[.2,5.85,.396*s],.214,'#987452')
    const f=s>0?6.21:5.98
    stroke([.2,5.85,.396*s],[.425,f,.11*s],.183,'#b28c64')
    for(let j=0;j<4;j++)stroke([.458,f+.053*j,.16*s],[.529,f+.053*j,-.064*s],.046,'#cfaa7f')
  }
  lathe([[6.54,.197,.087],[6.66,.294,.039],[6.89,.358],[7.27,.345],[7.39,.318]],cedar,16)
  lathe([[6.84,.061,.36],[6.928,.088,.369],[7.098,.038,.326]],cedar,10)
  for(const s of [-1,1]){
    stroke([.338,7.11,.02*s],[.265,7.17,.224*s],.044,'#51352a')
    lathe([[6.994,.009,.326,.124*s,.057],[7.037,.03,.329,.124*s,.076],[7.072,.009,.326,.124*s,.045]],[black],10)
  }
  stroke([.35,6.763,-.115],[.35,6.763,.115],.029,'#51352a')
  lathe([[7.24,.389],[7.31,.411]],[black])
  lathe([[7.31,.414],[7.83,.28],[7.89,.22],[7.9,.001]],cedar)
  for(const [x,z] of donorColumns)g.box(pt(x,z,h(x,z)+.205),[.52,.35,.52],silver,'steel',yaw);
}
function poolY(ground,x,w){
  const y=t=>ground(...xy(t,inlet(t)));
  const [a,b,n]=beds.find(([a,b])=>x>=a-.0001&&x<b-.0001)
  const step=Math.round((x-a)/w)
  let level=-Infinity
  for(let j=n-1;j>=step;j--){
    const u=a+j*w
    level=Math.max(level+.032,y(u)+.091,y(u+w)+.091,ground(...xy(u,inlet(u)-2.25))+.075)
  }
  return level
}

function glyphs(){
  const U=new T.Shape();
  U.moveTo(0,2.55);U.lineTo(.59,2.55);U.lineTo(.59,1.04);
  U.bezierCurveTo(.59,.32,1.69,.32,1.69,1.04);
  U.lineTo(1.69,2.55);U.lineTo(2.28,2.55);U.lineTo(2.28,1.04);
  U.bezierCurveTo(2.28,-.33,0,-.33,0,1.04);U.closePath();
  const B=new T.Shape();
  B.moveTo(0,0);B.lineTo(1.17,0);B.bezierCurveTo(2.33,0,2.41,1.03,1.71,1.32);
  B.bezierCurveTo(2.28,1.65,2.08,2.55,1.15,2.55);B.lineTo(0,2.55);B.closePath();
  for(const y of [.48,1.54]){
    const h=new T.Path();h.moveTo(.59,y);h.lineTo(.59,y+.53);h.lineTo(1.09,y+.53);
    h.bezierCurveTo(y<1?1.7:1.56,y+.53,y<1?1.7:1.56,y,1.09,y);h.closePath();B.holes.push(h);
  }
  const C=new T.Shape();
  C.absarc(1.3,1.28,1.28,.71,Math.PI*2-.71,false);
  C.absarc(1.3,1.28,.722,Math.PI*2-.71,.71,true);C.closePath();
  return [U,B,C];
}
export function installBoulevard(scene,ground){
  const base=ground(...gateway.at(4.6))+.447;
  const steel=new T.MeshStandardMaterial({color:0xe4e7e8,metalness:.21,roughness:.33,emissive:0x303436});
  const side=new T.MeshStandardMaterial({color:0x8e999d,metalness:.5,roughness:.38});
  glyphs().forEach((shape,i)=>{
    const geo=new T.ExtrudeGeometry(shape,{depth:.634,bevelSize:.036,bevelThickness:.047,bevelSegments:3,curveSegments:22});
    geo.computeBoundingBox();geo.translate(-geo.boundingBox.max.x/2,0,-.317);
    const mesh=new T.Mesh(geo,[steel,side]),[x,z]=gateway.at(2.07+2.53*i);
    mesh.position.set(x,base,z);mesh.rotation.y=gateway.angle;mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='Gateway '+'UBC'[i];scene.add(mesh);
  });
  // Local ripple shading avoids a second scene render for each terrace.
  const motion={timeSec:{value:0},darkness:{value:0}};
  const water=new T.ShaderMaterial({uniforms:motion,side:T.DoubleSide,
    vertexShader:`
      uniform float timeSec;
      varying vec3 wp;
      varying vec2 basinUV;
      void main(){
        wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;basinUV=uv;
        wp.y+=.009*sin(wp.x*4.+timeSec*2.7)+.005*sin(wp.z*5.-timeSec*2.);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      uniform float timeSec,darkness;
      varying vec3 wp;
      varying vec2 basinUV;
      float salt(vec2 x){
        vec3 a=fract(x.xyx*vec3(.1071,.1231,.1391));
        a+=dot(a,a.zxy+31.23);
        return fract((a.x+a.z)*a.y);
      }
      float noise2d(vec2 x){
        vec2 s=floor(x),t=fract(x);
        t=t*t*(3.-2.*t);
        return mix(mix(salt(s),salt(s+vec2(1,0)),t.x),
          mix(salt(s+vec2(0,1)),salt(s+1.),t.x),t.y);
      }
      void main(){
        vec2 p=basinUV*vec2(4.06,4.32);
        float u=dot(wp.xz,vec2(.882948,-.469472));
        vec2 drift=vec2(timeSec*.82,-timeSec*.56)+u*vec2(.13,.37);
        float a=noise2d(p*vec2(7.,3.6)+drift)-.5;
        float b=noise2d(p*vec2(19.,9.)-drift*1.67+a)-.5;
        float c=noise2d(p*vec2(36.,21.)+drift*3.+b)-.5;
        float crest=.41*a+.44*b+.28*c;
        float margin=2.16-abs(p.y-2.16);
        float edge=smoothstep(.03,.91,margin+.26*a);
        float angle=clamp(abs(normalize(cameraPosition-wp).y)+.47*crest,0.,1.);
        float shine=.09+.52*pow(1.-angle,3.);
        float reflection=smoothstep(.0,.55,margin-.28+.48*b+.31*a);
        vec3 sky=mix(vec3(.038,.071,.042),vec3(.24,.36,.46),reflection);
        vec3 bed=vec3(.036,.055,.042)*(.63+edge*.53+a*.43+b*.32);
        vec3 colour=mix(bed,sky,shine);
        colour+=vec3(.49,.61,.65)*smoothstep(.29,.49,crest);
        float churn=exp(-7.8*abs(p.x-.22+.12*a));
        colour=mix(colour,vec3(.35,.39,.31),churn*(.44+b*.34+c*.6));
        // Three lamp bays on the south bank. The narrow reflected streak
        // follows the eye and breaks into warm flecks on the water.
        vec2 eye=vec2(dot(cameraPosition.xz,vec2(.882948,-.469472)),dot(cameraPosition.xz,vec2(.469472,.882948)));
        float reach=97.-dot(wp.xz,vec2(.469472,.882948));
        float lamp=u+(u-eye.x)*reach/max(.5,97.-reach-eye.y)+1.4*crest;
        float delta=lamp-clamp(round((lamp+355.)/30.),-1.,1.)*30.+355.;
        float light=smoothstep(0.,2.,97.-reach-eye.y)*max(0.,.52+b)/(1.+4.*delta*delta);
        gl_FragColor=vec4(mix(colour,colour*.104+light*vec3(.42,.24,.096),darkness),1.);
        #include <colorspace_fragment>
      }`});
  const foam=new T.MeshBasicMaterial({color:0xb6d6d2,transparent:true,opacity:.68});
  // The stepped terraces share a single surface and a single spillway mesh.
  const count=beds.reduce((sum,[,,n])=>sum+n,0),object=new T.Object3D();
  const waves=new T.InstancedMesh(new T.PlaneGeometry(1,1,12,11).rotateX(-Math.PI/2),water,count);
  const lips=new T.InstancedMesh(new T.BoxGeometry(1,1,1),foam,count-beds.length);
  scene.add(waves,lips);waves.count=lips.count=0;
  for(const [a,b,n] of beds){
    const w=(b-a)/n;
    for(let j=0;j<n;j++){
      const x=a+j*w,y=poolY(ground,x,w),[u,v]=xy(x+w/2,inlet(x+w/2));
      object.rotation.y=yaw+.004;object.scale.set(w+.012,1,4.39);
      object.position.set(u,y+.026,v);object.updateMatrix();waves.setMatrixAt(waves.count++,object.matrix);
      if(j+1<n){
        const drop=Math.max(.035,y-poolY(ground,x+w,w));
        const [a,b]=xy(x+w+.018,inlet(x+w));
        object.scale.set(.076,drop+.042,4.37);object.position.set(a,y+.02-drop/2,b);
        object.updateMatrix();lips.setMatrixAt(lips.count++,object.matrix);
      }
    }
  }
  // Translucent triangular acrylic columns, with engraved linework.
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=1024;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#f6fafa';ctx.fillRect(0,0,128,1024);
  ctx.fillStyle='#aabec2';
  for(let i=0;i<108;i++)for(let j=0;j<5;j++)ctx.fillRect(11+21*j,62+i*8,11+(i*53+j*37)%9,1.85);
  const etch=new T.CanvasTexture(canvas);etch.colorSpace=T.SRGBColorSpace;
  const prism=new T.CylinderGeometry(.316,.316,3.32,3);
  const mat=new T.MeshStandardMaterial({color:0xf4faf8,transparent:true,opacity:.91,map:etch,roughness:.29,side:T.DoubleSide});
  mat.forceSinglePass=true;
  // Keep the acrylic neutral. Only the light inside the shell pulses.
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','totalEmissiveRadiance=vColor.rgb;');
  };
  const columns=new T.InstancedMesh(prism,mat,donorColumns.length);
  const strips=new T.InstancedMesh(new T.BoxGeometry(.043,3.31,.043),new T.MeshBasicMaterial(),donorColumns.length);
  scene.add(columns,strips);
  const lamps=donorColumns.map(([a,b],i)=>{
    const [x,z]=xy(a,b),y=ground(x,z);
    object.position.set(x,y+2.015,z);object.scale.setScalar(1);object.rotation.y=i*1.31;object.updateMatrix();
    columns.setMatrixAt(i,object.matrix);
    object.rotation.y=0;object.updateMatrix();strips.setMatrixAt(i,object.matrix);
    return {x,z,i};
  });
  const teal=new T.Color('#3ccce6'),pink=new T.Color('#fa388d'),ivory=new T.Color('#f5fafb');
  const glow=new T.Color(),core=new T.Color();
  let pulse=null,lastPhase=-1;
  return (eye,map,night,time)=>{
    if(map)return;
    motion.timeSec.value=time;motion.darkness.value=night;
    const distance=Math.hypot(eye.x-lamps[10].x,eye.z-lamps[10].z),near=distance<125;
    // The etched acrylic strips disappear into the skyline long before this.
    columns.visible=strips.visible=distance<380;
    if(near&&(!pulse||time-pulse.t>2.6)&&lamps.some(l=>Math.hypot(l.x-eye.x,l.z-eye.z)<3.1))
      pulse={x:eye.x,z:eye.z,t:time};
    if(pulse||lastPhase!==night){
      if(pulse&&(!near||time-pulse.t>8))pulse=null;
      for(const {x,z,i} of lamps){
        const d=pulse?Math.hypot(x-pulse.x,z-pulse.z)-6.2*(time-pulse.t):1e3;
        glow.copy(teal).lerp(pink,Math.exp(-d*d*.135));
        strips.setColorAt(i,core.copy(ivory).lerp(glow,night));
        columns.setColorAt(i,glow.multiplyScalar(.058+night*1.29));
      }
      columns.instanceColor.needsUpdate=strips.instanceColor.needsUpdate=true;
      lastPhase=night;
    }
    foam.opacity=(.47+.095*Math.sin(time*5))*(1-.9*night);
  };
}

function leafMound(g,u,v,y,r,height,rand){
  const tip=(a,d,h)=>{const [x,z]=xy(u+d*Math.cos(a),v+d*Math.sin(a));return [x,y+h,z]}
  const q=tip(0,0,height)
  markPlant(g,flora.ivy,tip(0,0,0))
  const tone=['#47632d','#587034','#57742c','#6d8134','#637934']
  for(let i=0;i<7;i++){
    const a=i*2*Math.PI/7,b=(i+1)*2*Math.PI/7
    const low=t=>tip(t,r,-.08),mid=t=>tip(t,r*.75,height*.7)
    g.quad([low(a),mid(a),mid(b),low(b)],tone[~~(rand()*3)],'matte')
    g.tri([mid(a),q,mid(b)],tone[~~(rand()*5)],'matte')
  }
  g.cycle?.()
}
function cedarHouse(g){
  const r=line([pavilion,90],[pavilion+1,90]),Y=g.ground(...r.at(0))+.14
  const {block:B,bar}=facade(g,r,Y)
  const colors=['#b4713a','#c68748','#d29c60','#b87942','#a96b38','#ce9353']
  B(0,-.135,0,8.22,.39,4.3,'#8c7560','wood')
  for(let k=0;k<52;k++)B(-4.027+k*.158,.083,0,.149,.064,4.2,'#af794e','wood')
  for(let j=0;j<23;j++){
    const d=2.12+j*.157
    const grade=g.ground(...r.at(-1.22,5.63))+.073-Y
    B(-1.22,.093+(grade-.093)*j/22,d,1.65,.082,.149,colors[(3*j+1)%5],'wood')
  }
  // Open staggered courses, with an off-axis entry and pinned corners.
  for(let k=0;k<19;k++){
    const h=.21+k*.161
    for(const s of [-1,1]){
      for(let i=0;i<20;i++){
        const x=-3.863+i*.4+(k%2)*.14
        if(s===1&&x> -2.18&&x<-.22&&k<14)continue
        const z=s*(2.02+.104*Math.sin(x*.89+k*.085))
        B(x,h,z,k%2?.54:.237,.153,k%2?.244:.68,colors[(i*7+k*17+i*k)%6],'wood')
      }
      for(let i=0;i<9;i++){
        const z=-1.63+i*.392+(k%2)*.18
        B(s*(3.96+.102*Math.cos(z*1.62+.119*k)),h,z,k%2?.63:.29,.154,k%2?.243:.56,colors[(k*7+i*3)%5],'wood')
      }
    }
  }
  B(-1.21,2.406,2.03,2.32,.186,.44,'#91562d','wood')
  for(const x of [-2.14,-.28])B(x,1.2,2.04,.112,2.31,.34,'#955b35','wood')
  for(let i=0;i<10;i++)B(-3.9+.86*i,3.25,0,.084,.188,4.75,colors[i%5],'wood')
  B(0,3.382,0,8.94,.051,4.96,'#9a9d99','steel')
  for(let i=0;i<55;i++)B(-4.43+.164*i,3.43,0,.069,.072,4.99,'#d9d9cf','steel')
  for(const x of [-.6,2.85])B(x,.3,-1.42,.138,.51,.51,'#764226','wood')
  for(let j=-2;j<=2;j++){
    B(1.16,.564,-1.42+j*.114,4.13,.073,.104,colors[j+2],'wood')
    B(3.46,.564,j*.114+.12,.562,.073,.11,colors[j+2],'wood')
  }
  B(3.46,.295,0,.51,.49,2.64,'#a16d3e','wood')
}
function plazaBeds(g){
  let seed=98
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  // Raised timber edge and two south beds border the walk.
  for(let i=0;i<49;i++){
    const z=99.25+i*.241
    const {block:B}=facade(g,line([-229,z],[-228,z]),g.ground(...xy(-229,z)))
    B(0,.147,0,2.06,.38,.243,'#a0988e','concrete')
    B(0,.395,0,2.14,.128,.229,'#a37e5f','wood')
  }
  for(const [x,z,w] of [[-216,111.6,13],[-198,114.6,11],[-187,101,4]]){
    const r=line([x,z],[x+1,z])
    for(let i=0;i<w;i++){
      const a=i-w/2,y=g.ground(...r.at(a))
      const {block:B}=facade(g,r,y)
      B(a,.12,0,1.01,.29,1.55,'#a79f90','stone')
      leafMound(g,x+a,z,y+.29,.68,.45,rand)
      B(a,.4,.78,1.01,.27,.52,'#bcb8ac','stone')
      for(let k=0;k<4;k++)B(a,.554,.571+k*.137,1.01,.069,.121,'#af794f','wood')
    }
  }
}

// Twin overhead contact wires follow the surveyed one-way carriageways.
// All stop furniture shares chainage with the two parked trolleybuses.
function trolleyLoop(g){
  const r=outbound
  const night='#252c31',silver='#b5b9b9',yellow='#eabd45',blue='#123e78'
  const ground=(t,d=1.55)=>g.ground(...r.at(t,d))
  const {P,block:B,bar,sign}=facade(g,r,0)
  const wireY=t=>ground(t)+6.17
  const contact=(t,s)=>P(t,wireY(t),1.55+s*.343)
  const wire=(a,b,w=.025)=>g.beam(a,b,w,w,'#323333','metal')
  const knots=[0,...buses.map(([t])=>t-6.1)]
  for(let x=8;x<r.L;x+=13)knots.push(x)
  knots.push(r.L);knots.sort((a,b)=>a-b)
  const pairs=Array.from({length:9},()=>[])
  const turn=[[-177.4,123.6],[-179.8,121.8],[-181.7,119.3],[-182.9,115.6],[-183,111.8],[-181.3,107.5],[-179.3,105.5],[-176.1,104],[-172.6,103.9],[-163.7,106.6],[-142.9,113],[-126.7,119.9],[-65.9,138.4],[-27.3,149.4],[28.3,164.1],[85,179.3]]
  for(const s of [-1,1]){
    for(let j=1;j<knots.length;j++)wire(contact(knots[j-1],s),contact(knots[j],s))
    let last=contact(0,s)
    for(let j=1;j<turn.length;j++){
      const f=line(turn[j-1],turn[j])
      const n=Math.ceil(f.L/12)
      for(let i=1;i<=n;i++){
        const [x,z]=f.at(f.L*i/n,-1.55-s*.343)
        const point=[x,g.ground(x,z)+6.17,z]
        wire(last,point)
        if(j<9)pairs[j].push(point)
        last=point
      }
    }
  }
  // The boulevard lamps double as suspension posts for the trolley wires.
  const anchors=lampSites.filter(p=>p[4]===3)
  const [x0,z0]=r.at(0),[x1,z1]=r.at(1)
  for(let i=0;i<anchors.length;i+=2){
    const [ax,az]=anchors[i],[bx,bz]=anchors[i+1]
    const t=((ax+bx)*.5-x0)*(x1-x0)+((az+bz)*.5-z0)*(z1-z0)
    if(t<0||t>r.L)continue
    const y=wireY(t),a=[ax,y+.22,az],b=[bx,y+.22,bz]
    wire(a,b)
    for(const side of [-1,1]){
      const point=contact(t,side),dx=bx-ax,dz=bz-az
      const u=((point[0]-ax)*dx+(point[2]-az)*dz)/(dx*dx+dz*dz)
      wire(point,[ax+dx*u,y+.22,az+dz*u],.053)
      B(t,y+.06,1.55+side*.343,.22,.073,.092,night)
    }
  }
  // Each curved span is suspended from a single grass-island mast to
  // a peripheral mast. The contact pair is continuous through the turn.
  const tops=masts.map(([t,d])=>{
    const y=ground(t,d)
    B(t,y+3.78,d,.196,7.6,.196,'#384044')
    B(t,y+.059,d,.43,.124,.43,'#666a67')
    B(t,y+.28,d,.26,.39,.26,night)
    B(t,y+7.57,d,.215,.08,.215,night)
    return P(t,y+7.2,d)
  })
  for(const [t,d] of islandGuards){
    const y=ground(t,d)
    B(t,y+.46,d,.115,.94,.115,yellow)
    B(t,y+.787,d,.119,.112,.119,blue)
    B(t,y+.915,d,.126,.037,.126,'#ffe270')
  }
  for(let j=1;j<=8;j++){
    const [a,b]=pairs[j]
    const cross=[(a[0]+b[0])/2,Math.max(a[1],b[1])+.45,(a[2]+b[2])/2]
    wire(tops[0],cross,.023)
    wire(cross,tops[Math.ceil(j/2)],.023)
    for(const p of [a,b]){
      wire(cross,p,.02)
      g.box([p[0],p[1]+.04,p[2]],[.107,.08,.107],night,'metal')
    }
  }
  // Leave a continuous opening in the low median rail at every walk.
  const rail=(t,d)=>[t,ground(t,d)+.62,d]
  const edges=[8,...crossings.flatMap(([t])=>[t-2.14,t+2.14]),250]
  for(let i=0;i<edges.length;i+=2){
    const start=edges[i],end=edges[i+1],n=Math.ceil((end-start)/2)
    const point=j=>rail(start+(end-start)*j/n,-6.26)
    for(let j=0;j<=n;j++){
      const [x,y,z]=point(j)
      B(x,y-.31,z,.054,.66,.054,night)
      if(j<n)bar(point(j),point(j+1),.056,night)
    }
  }
  // Paint thin quads draped over the grade, with a margin at both kerbs.
  for(const [t,a,b,c,d] of crossings){
    for(const [lo,hi] of [[a,b],[c,d]]){
      const span=hi-lo-.54,n=Math.round(span/.77),step=span/(n-.5)
      const paint=(x,z)=>P(x,ground(x,z)+.024,z)
      for(let i=0;i<n;i++){
        const z=lo+.27+i*step,Z=z+step*.5
        for(let j=-2;j<2;j++){
          const l=t+j*.72,h=l+.72
          g.quad([paint(l,z),paint(l,Z),paint(h,Z),paint(h,z)],'#eae7da','matte')
        }
      }
    }
  }
  for(const [t,d] of crossingPosts){
    const y=ground(t,d)
    B(t,y+.46,d,.137,.94,.137,night)
    B(t,y+.81,d,.147,.113,.149,'#f9ede0')
  }
  for(const [t,route,name] of buses){
    // Smoked fascia, thin cedar soffit and two pairs of black posts.
    const y=ground(t,5.43)
    B(t,y+3.11,5.23,13.97,.196,3.03,'#955c35','wood')
    for(let j=0;j<22;j++)B(t,y+3.004,3.86+j*.132,13.93,.035,.104,'#be8959','wood')
    for(const d of [3.72,6.74]){
      B(t,y+3.326,d,14.03,.532,.068,'#624d37','poolglass')
      B(t,y+3.598,d,14.04,.058,.081,night)
    }
    for(const x of [-5.88,-2.02,2.02,5.88]){
      B(t+x,y+1.54,6.21,.112,3.11,.112,night)
      bar([t+x,y+2.39,6.23],[t+x,y+3.04,4.11],.091,night)
    }
    for(const x of [-2,2]){
      B(t+x,y+.53,5.75,3.26,.11,.48,'#886041','wood')
      for(const s of [-1,1])B(t+x+s*1.37,y+.28,5.73,.17,.5,.42,night)
    }
    B(t-4.16,y+1.54,6.19,1.39,1.84,.18,night)
    B(t-4.16,y+1.54,6.05,1.29,1.7,.093,'#eceada')
    for(let j=0;j<12;j++)B(t-4.16,y+2.16-.125*j,5.996,1.12,.041,.021,j%3?night:blue)
    const signY=ground(t+5.08,5.04)
    B(t+5.08,signY+1.72,5.04,.071,3.49,.071,night)
    for(const s of [-1,1]){
      const a=r.angle+s*Math.PI/2
      g.sign('T',P(t+5.08+s*.051,signY+3.11,5.04),.52,.52,a,'#fff',blue)
      g.sign('Bay '+({9:9,14:10,4:11}[route])+'  /  '+route,P(t+5.08+s*.051,signY+2.68,5.04),1.08,.32,a,night,'#fff')
    }

  }
}

// Surface patches follow terrain triangles at small intervals to retain the
// level changes between both walks and avoid burying the ends of the paths.
function avenueLawns(g){
  function patch(a,b,c,d,color,material='turf',offset=.079){
    function p(x,z){
      const [X,Z]=xy(x,z)
      return [X,g.ground(X,Z)+offset,Z]
    }
    for(let x=a;x<b;x+=1.62)for(let z=c;z<d;z+=1.83){
      const X=Math.min(b,x+1.62),Z=Math.min(d,z+1.83)
      g.quad([p(x,z),p(x,Z),p(X,Z),p(X,z)],color,material)
    }
  }
  patch(-423.8,-398.95,84.48,95.52,'#668044')
  patch(-431,-398.97,95.52,97.46,'#c8c5b4','pavers',.096)
  for(const [x,X] of [[-422,-407.9],[-394,-358],[-348,-314],[-307,-277]]){
    patch(x,X,61.8,75.38,'#768a46')
    patch(x,X,60,61.81,'#bdb7a4','pavers')
  }
  patch(-407.9,-394,60,75.36,'#bfbbaa','pavers')
  patch(-357,-349,61.8,75.38,'#c5bfae','pavers')
  patch(-314,-307,61.8,75.38,'#bcb8ac','pavers')
  // Retaining wall and ivy opposite the loop on the Wesbrook side.
  const r=line([-145,154.07],[-198.4,139.4])
  let seed=4
  const rand=()=>((seed=Math.imul(seed,1103515245)+12345>>>0)/4294967296)
  for(let i=1;i<52;i++){
    if(i>14&&i<20)continue
    const y=g.ground(...r.at(i,6.1))
    const {block:B}=facade(g,r,y)
    B(i,.31,6.1,1.04,.97,.31,'#969788','concrete')
    B(i,.32,3.43,1.05,.89,5.17,'#45502b','turf')
    for(let k=0;k<5;k++){
      const [u,v]=uv(r.at(i+rand()-.5,5.56-k*1.06))
      leafMound(g,u,v,y+.739,.77+rand()*.27,.34+rand()*.51,rand)
    }
  }
  for(let i=0;i<4;i++){
    const {block:B}=facade(g,r,g.ground(...r.at(17,6.2)))
    B(17,.32-i*.08,4.67+i*.422,4.85,.76-i*.16,.435,'#bcb8ad','concrete')
  }
  // Short, folded patio shades at Browns; the central approach stays open.
  const patio=line([-129.45,106.68],[-69.1,124.04])
  for(const t of [3.1,14.5]){
    const {P,block:B}=facade(g,patio,g.ground(...patio.at(t,2.74)))
    B(t,1.28,2.74,.062,2.56,.062,'#373634')
    for(let i=0;i<8;i++){
      const point=j=>P(t+Math.cos(j*Math.PI/4)*1.46,2.24,2.74+Math.sin(j*Math.PI/4)*1.46)
      g.tri([point(i),P(t,2.77,2.74),point(i+1)],i%2?'#373634':'#282827','matte')
    }
  }
}

// Furniture set beside the existing paths around the diagonal lawn.
function agriculturalCourt(g){
  const r=line([-541.42,-98],[-541.42,-118])
  for(const z of [3.3,6.36,9.42,12.48,15.54]){
    const {block:B,bar}=facade(g,r,g.ground(...r.at(z)))
    for(let i=0;i<5;i++){
      B(z,.473,(i-2)*.108,2.27,.053,.095,'#8c714f','wood')
      B(z,.584+i*.103,.222+.017*i,2.27,.075,.062,'#936e4d','wood')
    }
    for(const x of [z-.86,z+.86]){
      bar([x,-.06,-.187],[x,.465,-.187],.061,dark)
      bar([x,-.08,.156],[x,1.02,.295],.059,dark)
      bar([x,.43,-.27],[x,.43,.27],.064,dark)
      bar([x,.72,-.18],[x,.72,.26],.043,dark)
      bar([x,.44,-.18],[x,.72,-.18],.043,dark)
    }
  }
  for(const [x,z] of [[-541.4,-96.4],[-541.4,-117.1],[-562.95,-101],[-573.25,-95.7]]){
    const {block:B}=facade(g,line([x,z],[x+1,z]),g.ground(...xy(x,z)))
    B(0,1.78,0,.104,3.64,.104,dark)
    B(0,.125,0,.27,.37,.27,dark)
    B(0,3.64,0,.45,.094,.45,dark)
    B(0,3.88,0,.379,.41,.379,'#efe8d8','light')
    B(0,4.12,0,.48,.094,.48,dark)
    B(0,4.21,0,.29,.089,.29,dark)
  }
}
function frontGardens(g){
  let seed=6624
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  function shrub(x,z,r,H,h=0){
    hedge(g,x,z,r,H,Math.floor(rand()*5),g.ground(...xy(x,z))+h)
  }
  for(const [start,end] of [[-55,-32],[-24,-1]]){
    for(let v=start;v<end;v+=1.24){
      shrub(-412.6-rand()*.68,v,1.06+rand()*.43,1.16+rand()*1.84)
      shrub(-414.3-rand()*.51,v+.48,.69+rand()*.49,.51+rand()*.72)
    }
  }
  for(const [a,b] of [[-362,-336],[-313,-284]])for(let u=a;u<b;u+=1.52){
    shrub(u,-75.47-rand()*.39,1.22+rand()*.34,1.4+rand()*1.17)
    shrub(u+.43,-77.08,.91+rand()*.18,.78+rand()*.46)
  }
  for(let u=-406;u<-375;u+=1.18)shrub(u,-87.05,.87+rand()*.43,.64+rand()*.72)
  for(let x=-419;x<-405;x+=1.76)shrub(x,35.43,1.23+rand()*.42,.96+rand()*.43)
  for(const x of [-549.23,-563.13])for(let i=-2;i<=2;i++)
    shrub(x+i*.94,-77.63,.83,.56+rand()*.23,1.96)
  for(let x=-579;x<-568;x+=1.09)shrub(x,-79.49,.9,.74+rand()*.39)
  const u=-570.2,v=-84.9
  const {block:B}=facade(g,line([u,v],[u+1,v]),g.ground(...xy(u,v)))
  B(0,.43,0,.26,.92,.26,'#c63527')
  B(0,.86,0,.38,.164,.38,'#ffd151')
  B(0,1,0,.17,.16,.17,'#e9ae36')
  B(0,.6,0,.51,.134,.16,'#ca4627')
}
