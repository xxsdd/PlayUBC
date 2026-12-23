// Public art and stormwater terraces. Original geometry, no photographic textures.
import * as T from 'three';
import {uv,pavilion,outbound,buses,line,gateway,post,xy,inlet,yaw,beds,donorColumns,racks} from './boulevard-plan.js';
import {facade} from './boulevard-buildings.js';
const silver='#a2a8a6',stone='#b2ada1',dark='#393d3e',wood='#95623d';
export function streetFurniture(g){
  const h=(x,z)=>g.ground(...xy(x,z));
  const pt=(x,z,Y)=>{const [a,b]=xy(x,z);return [a,Y,b]};
  let seed=2730;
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
  // Low concrete check dams, submerged sill, seat walls and two planted shelves.
  // Maintain crossings between groups of terraces.
  for(const [l,r,n] of beds){
    const w=(r-l)/n;
    for(let j=0;j<n;j++){
      const x=l+j*w,m=x+w/2,z=inlet(m),y=poolY(g.ground,x,w);
      const K=(u,H,v,a,b,c,col,mat='concrete')=>g.box(pt(m+u,z+v,y+H),[a,b,c],col,mat,yaw+.004);
      K(0,-.54,0,w,1.04,6.96,'#465755');
      K(-w*.5+.077,-.24,0,.155,.52,6.98,'#837e70','stone')
      K(w*.5-.055,-.25,0,.11,.508,4.32,'#4f625a','concrete')
      for(let k=0;k<8;k++){
        const q=rand()>.5?1:-1
        for(let i=0;i<12;i++){
          const u=(rand()-.5)*(w-.24),v=q*(.87+rand()*1.26)
          const a=rand()*6.283,H=.16+rand()*.56
          const x=m+u,d=z+v
          g.tri([pt(x-.041,d,y+.025),pt(x+.041,d,y+.025),pt(x+.18*Math.cos(a),d+.16*Math.sin(a),y+H)],i%2?'#708444':'#536c32','matte')
        }
      }
      if(j===n-1)K(w*.5-.07,-.12,0,.14,.54,6.98,stone,'stone');
      for(const s of [-1,1]){
        K(0,-.44,s*3.34,w,1.1,.52,stone);
        K(0,.123,s*3.34,w-.02,.077,.59,'#b9b4aa','stone');
        K(0,.006,s*2.58,w-.24,.14,.96,'#50483c','matte');
        if((j+s+l)%2===0)for(let q=-2;q<=2;q++)K(0,.205,s*3.34+q*.104,Math.min(2.15,w-.35),.085,.094,'#b2997d','wood')
        for(let i=0;i<9;i++){
          const v=s*(2.38+.33*rand()),u=(rand()-.5)*(w-.82)
          leafMound(g,m+u,z+v,y+.077,.34+rand()*.35,.24+rand()*.35,rand)
        }
        for(let q=0;q<31;q++){
          const u=m+(rand()-.5)*(w-.42),v=inlet(u)+s*(1.21+rand()*1.6);
          const height=.51+rand()*.85;
          for(let k=0;k<9;k++){
            const a=rand()*6.28,H=height*(.4+rand()*.64),A=Math.cos(a),D=Math.sin(a);
            const root=pt(u,v,y+.057),tip=pt(u+A*.34,v+D*.34,y+H*.83);
            const tint=['#637531','#91a342','#99a95e','#beae5e','#536836'][q%5];
            const mid=pt(u+A*.109,v+D*.109,y+H*.67),off=[.022*D,0,-.022*A];
            const a1=mid.map((v,i)=>v+off[i]),a2=mid.map((v,i)=>v-off[i]);
            g.tri([root,a1,a2],tint,'matte');g.tri([a2,a1,tip],tint,'matte');
            if(k===0&&q%3===0){
              const base=pt(u+.07*A,v+D*.07,y+H);
              g.beam(root,base,.019,.019,'#737137','matte');
              g.beam(base,pt(u+.08*A,v+D*.08,y+H+.16),.038,.038,'#73472a','wood');
            }
          }
        }
      }
    }
  }
  // Timber platform in the break between the two sections.
  for(let i=0;i<40;i++){
    const u=-357.86+i*.31;
    for(let j=-4;j<4;j++){
      const t=(x,d)=>pt(x,90+d,h(x,90+d)+.145);
      g.quad([t(u,j),t(u+.298,j),t(u+.298,j+1),t(u,j+1)],i%3?'#9f714e':'#ab7951','wood');
    }
  }
  const tip=h(-269,90)+.17
  for(let j=0;j<4;j++){
    const x=-274.96+j*2.41
    const D=j===3?5.77:7
    const {block:F}=facade(g,line([x,90],[x+1,90]),h(x,90)+.125)
    F(1.2,-.213,0,2.417,.57,D,'#d4ccbc','concrete')
    if(j===3)for(let i=0;i<22;i++)F(1.239,.091,-2.74+i*.26,2.31,.045,.23,'#ab8e74','wood')
  }
  // East-facing cedar post. The broad silhouette, relief and two winding
  // forms are an interpretation. The artist's original carving is not scanned.
  const [X,Z]=post,Y=Math.max(h(X,Z)+.106,poolY(g.ground,-333.6,3.8)+.05);
  g.box(pt(X,Z,Y-.37),[3.05,.91,2.38],'#635948','matte',yaw);
  for(let i=0;i<30;i++){
    const a=rand()*6.28;leafMound(g,X+1.17*Math.cos(a),Z+.88*Math.sin(a),Y+.08,.32+rand()*.26,.37+rand()*.51,rand)
  }
  const p=(x,y,z)=>pt(X+x,Z+z,Y+y);
  function lathe(levels,col,sides=24){
    for(let i=1;i<levels.length;i++)for(let j=0;j<sides;j++){
      const q=([y,r,x=0,z=0,d=r],k)=>p(x+r*Math.cos(2*Math.PI*k/sides),y,z+d*Math.sin(2*Math.PI*k/sides));
      g.quad([q(levels[i-1],j),q(levels[i-1],j+1),q(levels[i],j+1),q(levels[i],j)],col[j%col.length],'wood');
    }
  }
  const heart=['#be996e','#a58764','#caa87c','#b29270'],edge=['#6f4026','#78442a'];
  lathe([[0,1.04],[.29,1.04],[.32,.92],[.32,.02]],[stone]);
  lathe([[.32,.65],[.48,.68],[.57,.61],[3.4,.58],[4,.55],[4.75,.66],[5.09,.65],[5.32,.45],[5.51,.47],[5.68,.59],[6.35,.57],[6.48,.63]],heart);
  lathe([[6.36,.62],[6.42,.68],[6.52,.66],[6.96,.53],[7.03,.34],[7.05,.01]],heart)
  lathe([[.32,.69],[3.99,.676],[4.11,.53]],['#a58664','#b19571','#ab8b68'])
  for(let j=0;j<6;j++)for(let k=0;k<12;k++){
    const a=(k+(j%2)*.43)*Math.PI/6
    
    lathe([[0,.044],[.09,.13],[.23,.123],[.34,.031]].map(([h,r])=>[3.08+j*.321+h,r,.655*Math.cos(a),.655*Math.sin(a)]),['#292829','#1e2223','#382e28'],7)
  }
  lathe([[.31,.72],[1.06,.71]],['#2d2727'])
  lathe([[3.05,.68],[5.03,.676]],['#29272a'])
  for(const side of [-1,1]){
    const edge=side*.56
    for(let i=0;i<2;i++){
      const x=.09+i*.12
      g.beam(p(x,1.17,edge),p(.44+x*.36,2.97,side*.42),.15,.094,i?'#42322b':'#201e20','wood')
    }
  }
  lathe([[5.65,.05,.57],[5.77,.165,.605],[6.12,.052,.546]],heart,12);
  for(const side of [-1,1]){
    const d=side;
    lathe([[5.96,.025,.535,d*.249,.104],[6.037,.057,.535,d*.249,.16],[6.128,.025,.535,d*.249,.1]],edge,12);
    for(const [a,b] of [[[0,5.09,.56],[.23,4.45,.61]],[[.23,4.45,.61],[.65,4.28,.23]]])
      g.beam(p(a[0],a[1],a[2]*d),p(b[0],b[1],b[2]*d),.32,.32,'#a66439','wood');
    g.beam(p(.594,.36,.51*d),p(.67,2.39,.02*d),.145,.137,'#ad744d','wood')
  }
  g.beam(p(.72,3.45,.23),p(.72,5.42,.23),.088,.088,'#553626','wood');
  g.box(p(1.06,.69,1.28),[.11,.78,1.21],dark,'metal',yaw);
  for(const [word,ht] of [['MUSQUEAM POST',.66],['Brent Sparrow Jr.',.43]])
    g.sign(word,p(1.13,ht+.27,1.28),1.13,.188,yaw+Math.PI/2,'#efece2','#203448');
  for(const [x,z] of donorColumns)g.box(pt(x,z,h(x,z)+.205),[.52,.35,.52],silver,'steel',yaw);
}
function poolY(ground,x,w){
  const y=t=>ground(...xy(t,inlet(t)));
  const [a,b,n]=beds.find(([a,b])=>x>=a-.0001&&x<b-.0001)
  const drop=Math.max(.116,(y(a)-y(b))/n)
  const step=Math.round((x-a)/w)
  let start=y(a)
  for(let j=1;j<=n;j++)start=Math.max(start,y(a+j*w)+j*drop)
  return start+.16-step*drop;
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
      varying vec3 wp;
      varying vec2 basinUV;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;basinUV=uv;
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
        vec2 p=basinUV*vec2(4.75,4.32);
        vec2 drift=vec2(timeSec*.82,-timeSec*.56);
        float a=noise2d(p*vec2(7.,3.6)+drift)-.5;
        float b=noise2d(p*vec2(19.,9.)-drift*1.67+a)-.5;
        float c=noise2d(p*vec2(36.,21.)+drift*3.+b)-.5;
        float crest=.41*a+.44*b+.28*c;
        float margin=2.16-abs(p.y-2.16);
        float edge=smoothstep(.03,.91,margin+.26*a);
        float angle=clamp(abs(normalize(cameraPosition-wp).y)+.47*crest,0.,1.);
        float shine=.11+.78*pow(1.-angle,3.);
        float reflection=smoothstep(.0,.55,margin-.28+.48*b+.31*a);
        vec3 sky=mix(vec3(.043,.081,.054),vec3(.43,.64,.88),reflection);
        vec3 bed=vec3(.041,.103,.096)*(.63+edge*.53+a*.43+b*.32);
        vec3 colour=mix(bed,sky,shine);
        colour+=vec3(.49,.61,.65)*smoothstep(.29,.49,crest);
        float churn=exp(-7.8*abs(p.x-.22+.12*a));
        colour=mix(colour,vec3(.78,.84,.83),churn*(.44+b*.34+c*.6));
        gl_FragColor=vec4(colour*mix(1.,.083,darkness),1.);
        #include <colorspace_fragment>
      }`});
  const foam=new T.MeshBasicMaterial({color:0xb6d6d2,transparent:true,opacity:.68});
  const waves=[];
  for(const [a,b,n] of beds){
    const w=(b-a)/n;
    for(let j=0;j<n;j++){
      const x=a+j*w,y=poolY(ground,x,w),[u,v]=xy(x+w/2,inlet(x+w/2));
      const surf=new T.PlaneGeometry(w,4.32,18,17);
      surf.rotateX(-Math.PI/2);surf.rotateY(yaw+.004);
      const m=new T.Mesh(surf,water);m.position.set(u,y+.026,v);
      scene.add(m);waves.push(m);
      if(j+1<n){
        const drop=Math.max(.035,y-poolY(ground,x+w,w));
        const lip=new T.Mesh(new T.BoxGeometry(.076,drop+.042,3.82),foam);
        const [a,b]=xy(x+w+.018,inlet(x+w));lip.rotation.y=yaw;lip.position.set(a,y+.02-drop/2,b);scene.add(lip);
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
  const lamps=donorColumns.map(([a,b],i)=>{
    const [x,z]=xy(a,b),y=ground(x,z);
    const mat=new T.MeshStandardMaterial({color:0xf4faf8,transparent:true,opacity:.91,map:etch,roughness:.29,side:T.DoubleSide});
    mat.forceSinglePass=true;
    const lamp=new T.Mesh(prism,mat);lamp.rotation.y=i*1.31;lamp.position.set(x,y+2.015,z);scene.add(lamp);
    const strip=new T.Mesh(new T.BoxGeometry(.043,3.31,.043),new T.MeshBasicMaterial({color:0xffffff}));
    strip.position.copy(lamp.position);scene.add(strip);
    return {mat,x,z,strip};
  });
  const teal=new T.Color('#3ccce6'),pink=new T.Color('#fa388d'),ivory=new T.Color('#f5fafb');
  let pulse=null;
  return (eye,map,night,time)=>{
    if(map)return;
    motion.timeSec.value=time;motion.darkness.value=night;
    const near=Math.hypot(eye.x-lamps[10].x,eye.z-lamps[10].z)<125;
    if(near&&(!pulse||time-pulse.t>2.6)&&lamps.some(l=>Math.hypot(l.x-eye.x,l.z-eye.z)<3.1))
      pulse={x:eye.x,z:eye.z,t:time};
    if(near)for(const {mat,x,z,strip} of lamps){
      const d=pulse?Math.hypot(x-pulse.x,z-pulse.z)-6.2*(time-pulse.t):1e3;
      const magenta=Math.exp(-d*d*.135);
      mat.emissive.copy(teal).lerp(pink,magenta);
      mat.emissiveIntensity=.058+night*1.29;
      strip.material.color.copy(ivory).lerp(mat.emissive,night);
    }
    for(const m of waves){
      if(Math.hypot(m.position.x-eye.x,m.position.z-eye.z)>55)continue;
      const p=m.geometry.attributes.position;
      for(let i=0;i<p.count;i++)p.setY(i,.013*Math.sin(p.getX(i)*6+time*2.7)+.008*Math.sin(p.getZ(i)*8-time*2));
      p.needsUpdate=true;
    }
    foam.opacity=(.47+.095*Math.sin(time*5))*(1-.9*night);
  };
}

function leafMound(g,u,v,y,r,height,rand){
  const tip=(a,d,h)=>{const [x,z]=xy(u+d*Math.cos(a),v+d*Math.sin(a));return [x,y+h,z]}
  const q=tip(0,0,height)
  const tone=['#47632d','#587034','#57742c','#6d8134','#637934']
  for(let i=0;i<7;i++){
    const a=i*2*Math.PI/7,b=(i+1)*2*Math.PI/7
    const low=t=>tip(t,r,-.08),mid=t=>tip(t,r*.75,height*.7)
    g.quad([low(a),mid(a),mid(b),low(b)],tone[~~(rand()*3)],'matte')
    g.tri([mid(a),q,mid(b)],tone[~~(rand()*5)],'matte')
  }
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
        if(j<9)wire(point,[x,g.ground(x,z)+6.43,z],.047)
        last=point
      }
    }
  }
  for(let t=8;t<r.L;t+=26){
    const y=wireY(t)
    for(const d of [4.13,-18.66]){
      const base=ground(t,d)
      B(t,base+3.96,d,.163,8.03,.163,night)
      B(t,base+.22,d,.31,.47,.31,night)
      B(t,base+5.32,d+(d>0?-1:1),.085,.096,2.07,silver)
      B(t,base+5.232,d+(d>0?-2:2),.51,.099,.62,night)
      B(t,base+5.16,d+(d>0?-2:2),.43,.046,.56,'#fff2cc','light')
      B(t+.47,base+4.19,d,.856,1.54,.059,'#173761')
      for(const side of [-1,1])g.sign('UBC',P(t+.47,base+4.13,d+.038*side),.68,.41,r.angle+(side<0?Math.PI:0),'#e4ecef','#173761')
    }
    wire(P(t,y+.22,4.13),P(t,y+.22,-18.66))
    for(const side of [-1,1]){
      wire(contact(t,side),P(t,y+.22,1.55+side*.343),.053)
      B(t,y+.06,1.55+side*.343,.22,.073,.092,night)
    }
  }
  const rail=(t,d)=>[t,ground(t,d)+.62,d]
  for(let i=0;i<4;i++){
    const [x,z]=turn[2*i+1],a=Math.atan2(z-114,x+173)
    const u=x+4.64*Math.cos(a),v=z+4.64*Math.sin(a),h=g.ground(...xy(u,v))
    const [X,Z]=xy(u,v)
    g.box([X,h+3.68,Z],[.17,7.38,.17],night,'metal')
    const [U,V]=xy(x-4.7*Math.cos(a),z-4.7*Math.sin(a))
    wire([X,h+6.62,Z],[U,h+6.19,V],.035)
    g.box([U,h+3.16,V],[.105,6.48,.105],night,'metal')
  }
  for(let t=8;t<250;t+=2){
    if([42,88,133,185,224].some(x=>Math.abs(t-x)<4.1))continue
    const d=-6.26
    B(t,ground(t,d)+.33,d,.054,.64,.054,night)
    bar(rail(t,d),rail(t+2,d),.056,night)
  }
  for(const t of [42,88,133,185,224]){
    for(const d of [0,t<82?-18:-14.7]){
      for(let i=-4;i<=4;i++){
        const z=d+.777*i,h=ground(t,z)+.139
        B(t,h,z,2.91,.035,.398,'#eae7da','matte')
      }
      for(const dx of [-1.49,1.49]){
        const y=ground(t+dx,d+3.88)
        B(t+dx,y+.525,d+3.88,.137,.94,.137,night)
        B(t+dx,y+.89,d+3.88,.147,.113,.149,'#f9ede0')
      }
    }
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
    B(t+5.08,y+1.73,3.94,.071,3.47,.071,night)
    for(const s of [-1,1]){
      const a=r.angle+s*Math.PI/2
      g.sign('T',P(t+5.08+s*.051,y+3.11,3.94),.52,.52,a,'#fff',blue)
      g.sign(String(route),P(t+5.08+s*.051,y+2.68,3.94),.52,.32,a,night,'#fff')
    }
    const level=(ground(t+4)+ground(t-4))/2+.127
    const {block:D,panel:Q,bar:L,sign:label,P:pt}=facade(g,r,level)
    const z=1.55
    const side=(x,h,d,w,H,b,col,mat='metal')=>D(t+x,h,z+d,w,H,b,col,mat)
    const front=(h,d,w,H,col,mat='metal',x=6)=>side(x,h,d,.07,H,w,col,mat)
    side(0,1.41,0,11.93,2.19,2.47,night)
    side(0,2.86,0,11.77,.52,2.53,silver)
    side(-.51,3.21,0,9.32,.28,2.07,'#adafad')
    side(2.6,3.37,0,2.63,.16,1.8,'#e3e3db')
    side(-1.15,3.452,0,1.72,.25,1.53,'#53585b')
    for(const s of [-1,1]){
      side(0,.784,s*1.243,11.92,.968,.051,'#9aabb6')
      side(0,1.206,s*1.284,11.94,.088,.039,yellow)
      side(4.19,.718,s*1.29,3.54,.856,.055,blue)
      side(0,2.672,s*1.276,11.94,.242,.065,night)
      for(let i=0;i<10;i++){
        const x=5.32-i*1.176,door=s>0&&(i===0||i===5)
        side(x,door?1.415:1.927,s*1.304,1.121,door?2.26:1.22,.049,night)
        side(x,door?1.478:1.946,s*1.338,1.012,door?1.99:1.076,.022,'#394f5b','darkglass')
        if(door)side(x,1.421,s*1.366,.065,2.15,.047,night)
        else side(x,2.28,s*1.366,1.04,.039,.041,night)
      }
      for(const X of [-3.87,3.53]){
        const h=ground(t+X,z+s*1.2)-level+.59
        const rim=(i,r,d)=>pt(t+X+Math.cos(i*Math.PI/10)*r,h+Math.sin(i*Math.PI/10)*r,z+d*s)
        for(let i=0;i<20;i++){
          g.quad([rim(i,.508,1.399),rim(i+1,.508,1.399),rim(i+1,.508,1.05),rim(i,.508,1.05)],'#171a1b','matte')
          for(const [u,v,c] of [[.508,.317,'#1e2021'],[.317,.245,silver],[.245,.14,'#485157'],[.14,.003,'#919998']])
            g.quad([rim(i,u,1.4),rim(i+1,u,1.4),rim(i+1,v,1.4),rim(i,v,1.4)],c,'metal')
        }
      }
      wire(pt(t-1,3.57,z+s*.343),contact(t-6.1,s),.091)
      g.beam(pt(t-1,3.584,z+s*.343),contact(t-6.1,s),.092,.092,'#dca538','metal')
      side(5.7,2.17,s*1.521,.25,.42,.122,night)
      side(5.7,2.31,s*1.374,.077,.069,.39,night)
      front(.826,s*.878,.354,.178,'#fff2c0','light',6.07)
      front(.81,s*1.07,.14,.175,'#c4392a','light',-6.03)
    }
    front(1.92,0,2.52,2.17,'#172129')
    front(1.898,0,2.364,1.458,'#314a53','glass',6.047)
    front(1.925,0,.05,1.47,night,'metal',6.092)
    front(.809,0,2.52,.537,blue)
    front(1.046,0,2.53,.076,yellow,'metal',6.06)
    front(.474,0,2.57,.201,night,'metal',6.09)
    for(const s of [-1,1]){
      L([t+6.11,1.21,z+s*1.04],[t+6.11,1.46,z+s*.15],.041,night)
      L([t+6.16,.48,z+s*.42],[t+6.25,1.03,z+s*.65],.05,silver)
    }
    for(const h of [.56,.68,.99])front(h,0,1.44,.041,silver,'steel',6.23)
    for(const x of [-6.054,6.108])
      g.sign(x>0?route+'   '+name:String(route),pt(t+x,2.803,z),x>0?2.11:.63,.331,r.angle+Math.sign(x)*Math.PI/2,'#ffad43','#101412')
    label(route+'    '+name,t+2.77,2.673,z+1.324,2.5,.227,'#151612','#ffa942')
    label('TransLink',t-1.42,.82,z+1.283,1.94,.384,'#90a3af','#123358')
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
