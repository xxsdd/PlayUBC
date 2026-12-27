import * as T from 'three';
import model from './buchanan-model.bin';
import eastModel from './east-model.bin';
import {eastPlanting} from './east-planting.js';
import {courtyardCanopies} from './east-canopy.js';
import site from './buchanan-site.json';
import {loadSiteModel,plaque} from './mainmall-scene.js';
import tower from './tower-site.json';
import {ground} from './simulation.js';
import aggregateURI from './thunderbird-aggregate.jpg';
import needlesURI from './fir-silhouette.png';

// The standard conifer renders individual boughs. Add a dense inner crown
// at the surveyed trunks behind the stage so gaps between boughs retain depth.
function evergreenCores(root){
  const atlas=new T.TextureLoader().load(needlesURI);atlas.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshLambertMaterial({map:atlas,alphaTest:.28,side:T.DoubleSide,color:0xc9d8bb});
  const planes=new T.PlaneGeometry(1,1);planes.translate(0,.5,0);
  const uv=planes.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*.5);
  const mesh=new T.InstancedMesh(planes,mat,site.grove.length*5),item=new T.Object3D();
  const [c,s]=site.axis,[ox,oz]=site.origin;
  site.grove.forEach(([u,v,height,width],j)=>{
    const y=ground(ox+c*u+s*v,oz-s*u+c*v);
    for(let k=0;k<5;k++){
      item.position.set(u,y-.05,v);item.rotation.y=k*Math.PI/5+j*.79;
      item.scale.set(width*(1.03+.10*Math.cos(k*7+j)),height*(.96+.024*Math.cos(k+j)),1);
      item.updateMatrix();mesh.setMatrixAt(j*5+k,item.matrix);
    }
  });
  mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
}

function masonry(kind,color,grain){
  const brick=kind==='porcelain';
  const plaza=kind.startsWith('plaza'),formwork=['cast','returnStone','sill'].includes(kind);
  const mat=new T.MeshStandardMaterial({color:'#'+color,roughness:.94,map:grain,side:T.DoubleSide});
  // Keep the slabs readable in grazing light while the subpixel grit fades naturally.
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 artsPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nartsPoint=position;');
    shader.fragmentShader='varying vec3 artsPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 coord=vMapUv;
      float coarse=texture2D(map,coord*.48).r, fine=texture2D(map,coord*4.6).r;
      diffuseColor.rgb*=.84+.20*fine+.11*coarse;
      ${plaza?`vec2 slab=(artsPoint.xz-vec2(124.,-415.98))/vec2(2.35,1.83);
        vec2 dist=min(fract(slab),1.-fract(slab))*vec2(2.35,1.83);
        float groove=1.-smoothstep(.009,.022+fwidth(artsPoint.x)*.42,min(dist.x,dist.y));
        float grit=texture2D(map,artsPoint.xz*.94).r;
        diffuseColor.rgb*=.96+.16*(grit-.44)-.17*groove;`:''}
      ${formwork?`float board=fract(artsPoint.y/1.16);
        float line=1.-smoothstep(.003,.013+fwidth(artsPoint.y)*.58,min(board,1.-board));
        float stain=texture2D(map,vec2((artsPoint.x+artsPoint.z)*.21,artsPoint.y*.038)).r;
        diffuseColor.rgb*=.94+.15*stain-.11*line;`:''}
      ${brick?`vec2 side=abs(dFdx(artsPoint.x))+abs(dFdy(artsPoint.x))>abs(dFdx(artsPoint.z))+abs(dFdy(artsPoint.z))?artsPoint.xy:artsPoint.zy;
        vec2 courses=side/vec2(.36,.096);courses.x+=.5*mod(floor(courses.y),2.);
        vec2 dist=abs(fract(courses+.5)-.5),aa=max(vec2(.0001),fwidth(courses));
        vec2 mortar=1.-smoothstep(vec2(.015),vec2(.028)+aa*.6,dist);
        diffuseColor.rgb*=1.-.24*max(mortar.x,mortar.y)*(1.-smoothstep(.07,.42,aa.y));`:''}
      float relief=.0018*fine+.0028*coarse-${plaza?'.006*groove':formwork?'.003*line':brick?'.004*max(mortar.x,mortar.y)':'0.'};
      float nearField=1.-smoothstep(.02,.105,length(fwidth(artsPoint)));`)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+nearField*(.12-.40*coarse-.12*fine),.61,.98);`)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 tx=dFdx(-vViewPosition),ty=dFdy(-vViewPosition);
        vec3 gx=cross(ty,normal),gy=cross(normal,tx);
        float det=dot(tx,gx);
        vec3 slope=(gx*dFdx(relief)+gy*dFdy(relief))*sign(det)/max(abs(det),1.e-9);
        normal=normalize(normal-nearField*slope*min(1.,.32/max(length(slope),.001)));`);
  };
  mat.customProgramCacheKey=()=>brick?'buchanan-brick':plaza?'tower-plaza':formwork?'tower-formwork':'buchanan-mineral';
  return mat;
}

export function buchananScene(scene){
  const root=new T.Group(),lights=[];
  const [ox,oz]=site.origin,[c,s]=site.axis;
  const cx=ox+c*85-s*430,cz=oz-s*85-c*430;
  root.name='Buchanan courtyards';root.position.set(ox,0,oz);root.rotation.y=Math.atan2(s,c);
  const grain=new T.TextureLoader().load(aggregateURI);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=8;
  const materialFor=(kind,color)=>{
    if(kind==='glassBlue'||kind==='paneWarm'){
      const panel=new T.MeshStandardMaterial({color:kind==='paneWarm'?0x50636a:0x3b5059,
        roughness:.36,metalness:.16,side:T.DoubleSide});
      panel.userData.libraryGlass=true;
      panel.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 classroom;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n classroom=position;');
        shader.fragmentShader='varying vec3 classroom;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          float bay=floor((classroom.x+classroom.z)*.47);
          float variation=fract(sin(bay*14.13+floor(classroom.y/3.74)*33.814)*4326.8);
          float curtain=smoothstep(.42,.66,variation)*smoothstep(.51,.61,fract(classroom.y/3.74));
          float sashes=.5+.5*cos(classroom.y*25.);
          diffuseColor.rgb*=.76+.39*variation;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.248,.239)*(.81+.19*sashes),curtain*.71);
          #include <color_fragment>`);
      };
      return panel;
    }
    if(['porcelain','paving','paverCool','paverWarm','limestone','fold','shadow','slab','ash','mineral','cast','returnStone','sill','plazaStone','plazaRose','plazaAsh'].includes(kind))return masonry(kind,color,grain);
    if(kind==='foyerGlass'){
      const glass=new T.MeshStandardMaterial({color:0x526360,roughness:.39,metalness:.14,emissive:0xd2ac77,side:T.DoubleSide});
      lights.push([glass,.24]);return glass;
    }
    if(kind!=='luminaire')return null;
    const fixture=new T.MeshStandardMaterial({color:'#'+color,emissive:0xffedc1,emissiveIntensity:0,side:T.DoubleSide});
    lights.push([fixture,1.25]);return fixture;
  };
  loadSiteModel(root,model,lights,materialFor);
  const [eu,ev]=tower.eastDoor;
  const entryHeight=ground(ox+c*eu+s*ev,oz-s*eu+c*ev);
  plaque(root,[['Buchanan Tower',87,104],['1873 East Mall',183,66]],[eu+.21,entryHeight+1.71,ev+2.99],.90,.44,{aligned:'left'});
  const dusk={value:0};
  loadSiteModel(root,eastModel,lights,(kind,color)=>{
    if(['wood','timber','weathered'].includes(kind)){
      const mat=masonry(kind,color,grain);
      const grainShader=mat.onBeforeCompile;
      mat.onBeforeCompile=shader=>{
        grainShader(shader);
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
          vec2 radial=normalize((artsPoint.xz-vec2(162.,-444.7))/vec2(29.25,26.55));
          float fiber=dot(artsPoint.xz,vec2(-radial.y,radial.x));
          float striation=sin(320.*fiber+4.*sin(artsPoint.z*1.17))*exp(-16.*fwidth(fiber));
          diffuseColor.rgb*=.96+.089*striation;
          #include <color_fragment>`);
      };
      mat.customProgramCacheKey=()=>'east-ipe';return mat;
    }
    if(['paving','slab','ash','mineral'].includes(kind)){
      const mat=masonry(kind,color,grain),addGrain=mat.onBeforeCompile;
      mat.onBeforeCompile=shader=>{
        addGrain(shader);shader.uniforms.eastDusk=dusk;
        shader.fragmentShader='uniform float eastDusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec2 relative=artsPoint.xz-vec2(162.,-444.7);
          float distanceToLip=(length(relative/vec2(29.25,26.55))-1.)*27.;
          float segment=smoothstep(.5,1.5,-relative.x)*smoothstep(1.5,3.,-relative.y);
          outgoingLight+=eastDusk*segment*exp(-3.4*abs(distanceToLip-.39))*vec3(.40,.239,.102);
          #include <opaque_fragment>`);
      };
      mat.customProgramCacheKey=()=>'east-seat-spill';return mat;
    }
    return materialFor(kind,color);
  });
  const garden=new T.Group(),groundCover=new T.Group();
  // A single instanced draw submits the entire stream bed, even when
  // looking across campus. Keep its tall canopy separate from the pebbles.
  eastPlanting(groundCover);
  garden.add(groundCover);
  courtyardCanopies(garden);
  evergreenCores(garden);
  root.add(garden);
  const center=new T.Vector3(),extent=new T.Box3().setFromObject(garden);
  extent.getCenter(center);
  root.updateMatrix();
  center.applyMatrix4(root.matrix);
  const radius=extent.getSize(new T.Vector3()).length()/2;
  scene.add(root);
  return (eye,map,night)=>{
    dusk.value=night;
    root.visible=!map&&Math.hypot(eye.x-cx,eye.z-cz)<800;
    const distance=Math.hypot(eye.x-center.x,eye.z-center.z)-radius;
    if(globalThis.__ubcMobile)garden.visible=distance<(garden.visible?115:95);
    groundCover.visible=distance<(groundCover.visible?162:145);
    if(root.visible)for(const [mat,intensity] of lights)mat.emissiveIntensity=night*intensity;
  };
}
