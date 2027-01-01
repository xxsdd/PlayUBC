import {rainLevel} from './campus-weather.js';
import {insetWing} from './irving19.js'
import {applySurvey} from './surface23.js';
import {ripples,installJets} from './piper-water.js';
import * as T from 'three';
import model from './mainmall-model.bin';
import site from './mainmall-site.json';
import {ground} from './simulation.js';
import {reflectiveGlass} from './glass-reflections.js';
import {edgeKind,cladMaterial,measureEdges} from './cladding27.js';
import {reflectSauder} from './south-pool.js';

// All districts use the same seed and UV scale. Share the pixels and GPU
// upload, but leave the curved fountain free to change its own UV transform.
const swatches=new Map();
function swatch(name){
  if(swatches.has(name))return swatches.get(name);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512;
  const ctx=canvas.getContext('2d');let seed=2507;
  const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  if(name==='botanic'){
    ctx.fillStyle='#3f525e';ctx.fillRect(0,0,256,512);
    for(let j=0;j<65;j++){
      const x=rand()*290-18,y=rand()*620-30,lean=(rand()-.5)*.95;
      ctx.save();ctx.translate(x,y);ctx.rotate(lean);
      ctx.strokeStyle=['#acb6ae','#718887','#d7d5bf','#8b9d9d'][j%4];
      ctx.lineWidth=2.3;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(12,-47,0,-92);ctx.stroke();
      for(let k=1;k<9;k++)for(const sign of [-1,1]){
        const w=sign*Math.sin(k/10*Math.PI)*(17+j%12),f=-9*k;ctx.fillStyle=ctx.strokeStyle;
        ctx.beginPath();ctx.moveTo(4,f);ctx.quadraticCurveTo(w+5,f-2,w+4,f-15);ctx.quadraticCurveTo(w*.35,f-13,4,f);ctx.fill();
      }ctx.restore();
    }
  }else if(name==='screen'){
    ctx.drawImage(swatch('stone').image,0,0);
    ctx.fillStyle='#7a8483';
    for(let y=0;y<512;y+=7)for(let x=0;x<256;x+=7)ctx.fillRect(x+(y%2)*3,y,2,2);
  }else{
    ctx.fillStyle='#eae9e6';ctx.fillRect(0,0,256,512);
    for(let i=0;i<37000;i++){let g=Math.floor(50+rand()*151);ctx.fillStyle='rgba('+g+','+g+','+g+','+(.04+rand()*.14)+')';ctx.fillRect(rand()*256,rand()*512,rand()*2+.5,rand()*1.5+.5);}
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=8;
  swatches.set(name,tex);return tex;
}
export function plaque(root,rows,p,w,h,{background,ink='white',font='Arial',aligned='center'}={}){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=256;const d=cv.getContext('2d');
  if(background){d.fillStyle=background;d.fillRect(0,0,cv.width,cv.height);}
  d.fillStyle=ink;d.textAlign=aligned;d.textBaseline='middle';rows.forEach(([txt,y,size])=>{d.font=size+'px '+font;d.fillText(txt,aligned==='left'?40:512,y,950);});
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));mesh.rotation.y=Math.PI/2;mesh.position.set(...p);root.add(mesh);
}
function basin(root,y){
  const uniforms={rainRate:rainLevel,phase:{value:0},dark:{value:0}};
  const water=new T.Mesh(new T.CircleGeometry(8.51,128),new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`varying vec2 p; varying vec3 plazaPoint;
      void main(){p=position.xy;plazaPoint=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:ripples}));
  water.rotation.x=-Math.PI/2;water.position.y=y+.25;root.add(water);
  reflectSauder(water);
  installJets(root,uniforms,y);
  return uniforms;
}
// Site material recipes. Metres per repeat, albedo detail, normal amplitude,
// roughness mix, across-grain ratio. Keep existing emissive/glazing shaders.
const finishes={
  chalk:['plaster',2.7,.48,.34,.48],sand:['limestone',3.4,.42,.32,.42],
  limestone:['limestone',3.3,.58,.52,.6],concrete:['foundation',3.7,.63,.46,.55],
  board:['panel',4.65,.76,.53,.44],granite:['granite',1.72,.82,.58,.43],
  coping:['aggregate',1.73,.41,.38,.41],wet:['basalt',1.48,.52,.45,.08],
  paving:['terrace',1.39,.44,.46,.43],wood:['bench',2.2,.69,.52,.57,1.85],
  fieldstone:['stone',4.12,.22,.41,.51],tread:['steps',2.02,.90,.68,.65],
  darkwood:['walnut',2.28,.84,.51,.67],oak:['oak',2.05,.95,.47,.57],
  soffit:['soffit',2.46,.76,.44,.56],slate:['slate',3.54,.62,.53,.47],
  ashlar:['ashlar',4.05,.62,.53,.62],ceramic:['panel',4.15,.33,.25,.24],
  roof:['roof',3.9,.59,.46,.46],slab:['aggregate',2.6,.64,.52,.55],
  silver:['metal',3.4,.12,.09,.08],bronze:['metal',1.78,.22,.14,.19],
  steel:['metal',2.2,.18,.12,.14],zinc:['metal',2.3,.21,.08,.14]
};
function finishSite(mat,name,kind){
  const recipe=name==='Martha Piper Plaza'&&kind==='concrete'?['aggregate',1.66,.48,.45,.53]:
    name.startsWith('Biological Sciences')&&kind==='wood'?['deck',2.14,.8,.62,.56]:
    name.startsWith('Chemistry Building')&&kind==='roof'?['roof',3.92,.73,.54,.52]:
    kind==='roof'&&!name.startsWith('Irving')?['precast',5.4,.49,.27,.41]:finishes[kind];
  if(!recipe)return mat;
  const [id,scale,mix,normal,rough,grain]=recipe;
  return applySurvey(mat,id,{scale,mix,normal,rough,grain});
}
// Keep other surveyed wings and all their original buffer offsets.
const replacedShells=new Set([
  'Biological Sciences - north',
  'Buchanan A','Buchanan B','Buchanan D',
  'Scarfe - 0','Scarfe - 1','Scarfe - 2','Scarfe - 3','Scarfe - 4','Scarfe - 5','Scarfe - east entry',
  'Henry Angus Building -115',
  'Chemistry Building - B, C, D, E -160',
  'Chemistry Building - B, C, D, E -35',
  'David Lam Management Research Centre -115'
]);
export function loadSiteModel(root,model,lit,chooseMaterial,scanSite=false){
  const raw=model.buffer,start=model.byteOffset,header=new DataView(raw,start).getUint32(0,true);
  const manifest=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,start+4,header)));
  let offset=start+4+header;const materials=new Map();
  for(const [name,kind,color,count,indices] of manifest){
    if(replacedShells.has(name)){
      offset+=count*3*Float32Array.BYTES_PER_ELEMENT+indices*Uint32Array.BYTES_PER_ELEMENT;
      continue;
    }
    const materialKey=scanSite&&['concrete','roof','wood'].includes(kind)?kind+'-'+name.split(' ')[0]:kind;
    let mat=materials.get(materialKey);
    if(!mat){
      const polished=['glass','glassBlue','paneWarm','botanic','silver','wet'].includes(kind);
      mat=chooseMaterial?.(kind,color,lit)??new T.MeshStandardMaterial({color:'#'+color,side:T.DoubleSide,roughness:polished?.33:.91,metalness:kind==='silver'?.33:.04,flatShading:true});
      if(['paneWarm','glassBlue','botanic'].includes(kind)){
        mat.emissive.set(kind==='botanic'?'#f4ad57':kind==='paneWarm'?'#ffd29a':'#8099a5');mat.emissiveIntensity=0;
        lit.push([mat,kind==='glassBlue'?.11:kind==='botanic'?.50:.66]);
      }
      const pattern=mat.map?null:kind==='botanic'?'botanic':kind==='screen'?'screen':['concrete','limestone','granite','paving','board','sand','coping'].includes(kind)?'stone':null;
      if(pattern){mat.map=swatch(pattern);
        if(kind==='botanic'){mat.color.set('white');mat.emissiveMap=mat.map;}}
      if(kind==='botanic')reflectiveGlass(mat,'.52');
      else if(mat.userData.libraryGlass||['glass','glassBlue','paneWarm','foyerGlass'].includes(kind))reflectiveGlass(mat);
      if(scanSite)finishSite(mat,name,kind);
      cladMaterial(mat,edgeKind(kind));
      materials.set(materialKey,mat);
    }
    let pos=new Float32Array(raw,offset,count*3);offset+=count*12;
    let ix=new Uint32Array(raw,offset,indices);offset+=indices*4;
    if(name.startsWith('Irving K. Barber Learning Centre')){
      // Cut back the packaged shell at the return walls. Leave the original
      // vertex buffer intact for a fresh load and retain the vaulted entrance.
      if(kind==='tread')continue
      const keep=[]
      for(let i=0;i<ix.length;i+=3){
        let old=true,portal=kind==='fieldstone'||kind==='reveal'
        for(let j=i;j<i+3;j++){
          const k=3*ix[j],d=118.27-pos[k],x=Math.abs(pos[k+2]+263.4)
          old=old&&d> -16.55&&x<16.65
          portal=portal&&x<7.49&&pos[k+1]<96.665&&d> -4.4
        }
        if(!old||portal||Math.min(pos[3*ix[i]],pos[3*ix[i+1]],pos[3*ix[i+2]])>=125.5)
          keep.push(ix[i],ix[i+1],ix[i+2])
      }
      if(!keep.length)continue
      ix=new Uint32Array(keep)
      // Transform the perimeter into the same survey frame as the new walls.
      const angle=28*Math.PI/180,a=angle-root.rotation.y,C=Math.cos(a),S=Math.sin(a)
      const u=root.position.x*Math.cos(angle)-root.position.z*Math.sin(angle),v=root.position.x*Math.sin(angle)+root.position.z*Math.cos(angle)
      pos=pos.slice()
      for(let k=0;k<pos.length;k+=3){
        let x=pos[k],z=pos[k+2]
        if(x>125.49&&x<126.28&&Math.abs(z+263.4)<16.52)x+=6.23
        if(kind==='slate'&&x<133.49)x=133.49
        if(x>172.86)x=172.86+.071*(x-172.86)
        const [p,q]=insetWing(u+C*x-S*z,v+S*x+C*z)
        pos[k]=C*(p-u)+S*(q-v);pos[k+2]=C*(q-v)-S*(p-u)
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setIndex(new T.BufferAttribute(ix,1));geo.computeVertexNormals();
    if(edgeKind(kind))measureEdges(geo);
    if(mat.map){
      const uv=new Float32Array(count*2),norm=geo.attributes.normal.array;
      for(let i=0;i<count;i++){
        const j=i*3,x=pos[j],y=pos[j+1],z=pos[j+2];
        const horizontal=Math.abs(norm[j+1])>.65,across=Math.abs(norm[j])>Math.abs(norm[j+2]);
        uv[i*2]=(horizontal?x:across?z:x)/(kind==='botanic'?2.7:kind==='fieldstone'?4.7:2.15);
        uv[i*2+1]=(horizontal?z:y)/(kind==='botanic'?4.3:kind==='fieldstone'?3.85:4.0);
      }
      geo.setAttribute('uv',new T.BufferAttribute(uv,2));
    }
    // The horizontal mixed stone paving must not cast its own shadow.
    // It is separated from the underlying survey surface by a few cm.
    const plazaPaver=name==='Martha Piper Plaza'&&['granite','paving','concrete'].includes(kind);
    if(plazaPaver){
      const base=mat;
      mat=base.clone();
      // Material.clone omits shader customization and the shader cache key.
      mat.onBeforeCompile=base.onBeforeCompile;mat.customProgramCacheKey=base.customProgramCacheKey;
      // Same four footprints as the slatted seats in model-mainmall.py.
      // Shade the paving itself so contact follows the grade and the two feet
      // remain attached even when the bench is outside the shadow frustum.
      const finish=mat.onBeforeCompile,prior=mat.customProgramCacheKey();
      mat.customProgramCacheKey=()=>prior+'|piper-joints25';
      mat.onBeforeCompile=function(shader,renderer){
        finish.call(this,shader,renderer);
        shader.vertexShader='varying vec2 seatPlane;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nseatPlane=position.xz;');
        shader.fragmentShader='varying vec2 seatPlane;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec2 edgeSeat=abs(vec2(abs(seatPlane.x)-15.,abs(seatPlane.y-1.)-9.));
          float footprint=length(max(edgeSeat-vec2(.25,.98),vec2(0.)));
          float legs=length(max(vec2(edgeSeat.x,abs(edgeSeat.y-.81))-vec2(.255,.052),vec2(0.)));
          outgoingLight*=1.-.33*exp(-9.*footprint*footprint)-.46*exp(-85.*legs*legs);
          // The measured running bond in model-mainmall.py has 30 mm
          // joints. Vary sediment by block, never by screen-space noise.
          vec2 piperGrid=seatPlane+vec2(21.45,19.42);
          piperGrid.x=piperGrid.x/1.85-mod(floor(piperGrid.y),2.)*.5;
          vec2 piperCell=fract(piperGrid)*vec2(1.85,1.);
          vec2 piperEdge=min(piperCell,vec2(1.82,.97)-piperCell);
          float piperSeed=fract(52.982*fract(dot(floor(piperGrid),vec2(.06711,.005831))));
          float piperDist=min(piperEdge.x,piperEdge.y);
          float piperFilter=1.-smoothstep(.021,.107,length(fwidth(seatPlane)));
          float piperShade=(1.-smoothstep(0.,.048+.026*piperSeed,piperDist))*piperFilter;
          float piperSplash=sin(seatPlane.x*6.8+sin(seatPlane.y*7.))*sin(seatPlane.y*5.2+seatPlane.x);
          float piperDamp=1.-smoothstep(9.10,9.60+.19*piperSplash+.22*piperSeed,length(seatPlane));
          outgoingLight*=1.-piperShade*(.14+.19*piperSeed);
          outgoingLight*=mix(vec3(1.),vec3(.69,.72,.75),piperDamp);
          #include <opaque_fragment>
        `);
      };
      mat.polygonOffset=true;mat.polygonOffsetFactor=-1;mat.polygonOffsetUnits=-1;
    }
    const mesh=new T.Mesh(geo,mat);mesh.name=name+' / '+kind;mesh.castShadow=kind!=='paving'&&!plazaPaver;mesh.userData.noAutoCast=plazaPaver;mesh.receiveShadow=true;root.add(mesh);
    mesh.userData.surveyShell=true;
  }
}
export function mainMallScene(scene){
  const [c,s]=site.axis,[ox,oz]=site.origin,root=new T.Group();
  root.position.set(ox,0,oz);root.rotation.y=Math.atan2(s,c);root.name='Main Mall reconstructed exteriors';scene.add(root);
  const at=(u,v)=>ground(ox+c*u+s*v,oz-s*u+c*v);
  const lit=[];loadSiteModel(root,model,lit,null,true);
  const y=at(0,0),uniforms=basin(root,y);
  // Cast metal lettering follows the inside of the pool, with a separate engraved plaza name on the south rim.
  const inscription='THE UNIVERSITY OF BRITISH COLUMBIA';
  const letters=document.createElement('canvas');letters.width=1024;letters.height=64;const lc=letters.getContext('2d');
  lc.fillStyle='#505651';lc.font='38px Arial';lc.textAlign='center';lc.textBaseline='middle';
  [...inscription].forEach((ch,i)=>lc.fillText(ch,(i+.5)*1024/inscription.length,32,29));
  const letterTex=new T.CanvasTexture(letters);letterTex.colorSpace=T.SRGBColorSpace;letterTex.repeat.x=-1;letterTex.offset.x=1;
  const curved=new T.Mesh(new T.CylinderGeometry(8.475,8.475,.19,96,1,true,.73,1.8),new T.MeshStandardMaterial({map:letterTex,transparent:true,alphaTest:.18,side:T.BackSide,roughness:.53}));
  curved.position.y=y+.337;root.add(curved);
  // Seat the inscription on the curved stone face. The face overlaps the
  // old lip by a few mm, and the recessed plinth meets the sloping paving.
  const face=new T.Mesh(new T.CylinderGeometry(9.054,9.054,.304,192,1,true),
    new T.MeshStandardMaterial({color:0xcfc8b9,roughness:.71,map:swatch('stone').clone()}));
  face.material.map.repeat.set(21,.23);
  applySurvey(face.material,'granite',{scale:Math.PI*18.108/28,uv:[Math.PI*18.108,.304],mix:.69,normal:.53,rough:.36});
  // Runoff follows the 88 capstone joints. Fade detail inside the
  // footprint of a pixel. The lettering remains a separate surface.
  const stone=face.material,baseShader=stone.onBeforeCompile,key=stone.customProgramCacheKey();
  stone.customProgramCacheKey=()=>key+'|piper-runoff25';
  stone.onBeforeCompile=function(shader,renderer){
    baseShader.call(this,shader,renderer);
    shader.vertexShader='varying vec2 capUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncapUV=uv;');
    shader.fragmentShader='varying vec2 capUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float joint=capUV.x*88.;
      float jointId=mod(floor(joint+.5),88.);
      float reach=fract(.319*jointId+.118*jointId*jointId);
      float distanceToJoint=abs(fract(joint+.5)-.5);
      float fromLip=1.-capUV.y;
      float traceWidth=.018+.044*reach+.01*sin(capUV.y*14.+jointId);
      float trace25=(1.-smoothstep(.0,traceWidth,distanceToJoint))*(1.-smoothstep(.08,.29+.78*reach,fromLip));
      float grain=1.-smoothstep(.038,.17,fwidth(joint));
      float seatStain=(1.-smoothstep(.02,.29+.07*sin(joint*8.),capUV.y));
      outgoingLight*=1.-.31*trace25*grain-.21*seatStain-.17*(1.-smoothstep(.0,.12,fromLip));
      #include <opaque_fragment>
    `);
  };
  face.position.y=y+.226;face.receiveShadow=true;root.add(face);
  const line=new T.Mesh(new T.CylinderGeometry(9.065,9.064,.029,192,1,true),
    new T.MeshStandardMaterial({color:0x554d47,roughness:.88}));
  line.position.y=y+.35;line.receiveShadow=true;root.add(line);
  const mark=document.createElement('canvas');mark.width=2048;mark.height=128;
  const painter=mark.getContext('2d');painter.fillStyle='#201f1d';
  painter.font='500 57px Arial';painter.textAlign='center';painter.textBaseline='middle';
  const place='MARTHA PIPER PLAZA';
  [...place].forEach((letter,i)=>painter.fillText(letter,(i+.5)*mark.width/place.length,69));
  const ink=new T.CanvasTexture(mark);ink.colorSpace=T.SRGBColorSpace;ink.anisotropy=8;
  const sign=new T.Mesh(new T.CylinderGeometry(9.065,9.065,.190,72,1,true,-.20,.40),
    new T.MeshStandardMaterial({map:ink,roughness:.59,transparent:true,depthWrite:false}));
  sign.position.y=y+.282;sign.receiveShadow=true;root.add(sign);
  // Radial ambient contact for the lip and a weak warm bounce from the basin.
  const skirt=new T.Mesh(new T.RingGeometry(9.038,9.46,152),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying float falloff;void main(){falloff=1.-smoothstep(9.043,9.46,length(position.xy));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float falloff;void main(){gl_FragColor=vec4(.012,.013,.015,.53*falloff*falloff);}`}));
  const sp=skirt.geometry.attributes.position;
  for(let i=0;i<sp.count;i++)sp.setZ(i,at(sp.getX(i),-sp.getY(i))+.077);
  skirt.rotation.x=-Math.PI/2;skirt.userData.noAutoCast=true;root.add(skirt);
  lit.push([face.material,.078]);
  face.material.emissive.setHex(0xffb364);

  root.children.at(-1).rotation.y=0;
  // Downlighting sweeps the fins and their planting. Keep illumination local to these fixtures.
  const glow=document.createElement('canvas');glow.width=glow.height=128;const ctx=glow.getContext('2d');
  const grad=ctx.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba(255,204,126,.81)');grad.addColorStop(.37,'rgba(252,184,102,.39)');grad.addColorStop(1,'rgba(255,197,120,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  const glowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(glow),transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  for(const v of [61.6,98.1,134.7]){
    const wallWash=new T.Mesh(new T.PlaneGeometry(9,16),glowMat);
    wallWash.rotation.y=-Math.PI/2;wallWash.position.set(26.60,at(27,v)+6.3,v);root.add(wallWash);
  }
  for(const [u,v,w,l] of [[22,61.6,8,11],[22,98.1,8,11],[22,134.7,8,11],[-24,84,8,10]]){
    const patch=new T.PlaneGeometry(w,l,10,14),p=patch.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,at(u+p.getX(i),v-p.getY(i))+.092);
    const mesh=new T.Mesh(patch,glowMat);mesh.rotation.x=-Math.PI/2;mesh.position.set(u,0,v);root.add(mesh);
  }
  return (camera,map,dark,seconds)=>{
    root.visible=!map&&Math.hypot(camera.x-ox,camera.z-oz)<750;
    uniforms.phase.value=seconds;uniforms.dark.value=dark;glowMat.opacity=dark;
    for(const [m,k] of lit)m.emissiveIntensity=k*dark;
  };
}
