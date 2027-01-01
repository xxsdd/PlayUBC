import {cycle} from './phenology28.js'
import * as T from 'three';
import {textureSize} from './phone-textures.js';
import {surveyMaps,trackSurvey} from './surface23.js';
import {lightingBudget} from './lighting-budget.js';
import {foliageClock} from './campus-canopy.js';
import {world,ground,inside,bounds} from './simulation.js';
import lawnImage from './lawn-albedo.jpg';
import reliefImage from './lawn-normal.jpg';
import maskImage from './turf-mask.png';
import pavingMask from './paving-mask.png';
import pavingPhoto from './paving-albedo.jpg';
import streetPhoto from './street-albedo.jpg';
import bladePhoto from './turf-blades.jpg';
import junctionMaskImage from './thunderbird-surface-mask.png';
import junction from './junction.json';
import {aggregateTexture} from './thunderbird-pavement.js';
import {studyPavement} from './parkade-surface.js';
import {groveUniforms} from './parkade-grove.js';
import {campusGroundShader,corridorGrassAt,plantingMask} from './campus-grounds.js';
import {northFlags,MULCH} from './north-mask.js';
import library from './library-site.json';
import exchange from './exchange-edges.json';
import {siteClass} from './site-surfaces.js';
import headers from './quad-edging.json';

let layers,maskPixels,junctionPixels;
// Keep the old masks and the existing hue calibration. Both turf cuts now
// use measured diffuse / AO, and independent leaf relief at the exact
// scale of the matching albedo. Swap all channels atomically after decode.
let lawnSurvey;
function groundPhotoLayers(src){
  if(lawnSurvey!==undefined)return lawnSurvey;
  const grass=surveyMaps('grass'),meadow=surveyMaps('meadow');
  if(!grass||!meadow)return lawnSurvey=null;
  const state={turfPhoto:{value:src.grass},turfRelief:{value:src.normal},
    turfBlades:{value:src.blades},bladeRelief:{value:src.normal},
    leafyGain:{value:new T.Vector3()},lawnReady:{value:0}};
  const target=[.268,.359,.158];
  state.leafyGain.value.fromArray(meadow.mean.map((v,i)=>target[i]/Math.max(.08,v)));
  trackSurvey(Promise.all([grass.ready,meadow.ready]).then(res=>{
    if(!res.every(Boolean))return false;
    state.turfPhoto.value=grass.color;
    state.turfRelief.value=grass.relief;
    state.turfBlades.value=meadow.color;
    state.bladeRelief.value=meadow.relief;
    state.lawnReady.value=1;
    return true;
  }));
  return lawnSurvey=state;
}
const t=world.terrain,sx=(t.nx-1)*t.step,sz=(t.nz-1)*t.step;
function textures(){
  if(layers)return layers;
  const loader=new T.TextureLoader();
  function repeat(uri){const tex=loader.load(uri);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=6;return tex;}
  const grass=repeat(lawnImage);grass.colorSpace=T.SRGBColorSpace;
  const readMask=tex=>{
    const [w,h]=textureSize(tex.image,1024);
    const c=document.createElement('canvas');c.width=w;c.height=h;
    // Scratch data only. A GPU readback can wait on the whole campus upload.
    // Keep the original browser resampler on phones using a full-size pack.
    const native=w===tex.image.width&&h===tex.image.height;
    const d=c.getContext('2d',{willReadFrequently:native});
    try{
      d.drawImage(tex.image,0,0,w,h);
      return {w,h,data:d.getImageData(0,0,w,h).data};
    }
    finally{c.width=c.height=1}
  };
  // Identical map extents and resolutions. Share a single RG8 texture so
  // both shadow types fit on WebGL2 devices with 16 fragment texture units.
  const mask=new T.DataTexture(null,1,1,T.RGFormat);
  mask.flipY=true;mask.generateMipmaps=true;
  mask.minFilter=T.LinearMipmapLinearFilter;mask.magFilter=T.LinearFilter;
  Promise.all([loader.loadAsync(maskImage),loader.loadAsync(pavingMask)]).then(([grassMap,pavingMap])=>{
    const {w,h,data}=readMask(grassMap),paved=readMask(pavingMap);
    if(w!==paved.w||h!==paved.h)throw Error('Incompatible pavement mask');
    const pair=new Uint8Array(w*h*2);
    for(let j=0;j<w*h;j++){pair[j*2]=data[j*4];pair[j*2+1]=paved.data[j*4]}
    // Reuse the red channel of the persistent RG upload for CPU sampling.
    maskPixels={w,h,data:pair};
    mask.image={width:w,height:h,data:pair};mask.needsUpdate=true;
  }).catch(error=>console.warn('Campus surface masks unavailable',error));
  const localMask=loader.load(junctionMaskImage,tex=>{junctionPixels=readMask(tex);});
  return layers={grass,normal:repeat(reliefImage),blades:repeat(bladePhoto),mask,localMask,paving:repeat(pavingPhoto),street:repeat(streetPhoto)};
}
export function turfMaterial(mat,intersection=false){
  mat.userData.groundReceiver=true;
  const {grass,normal,blades,mask,localMask,paving,street}=textures(),previous=mat.onBeforeCompile.bind(mat);
  const key=mat.customProgramCacheKey();mat.customProgramCacheKey=()=>key+(intersection?'local-thunderbird':'campus-terrain');
  mat.onBeforeCompile=(shader,renderer)=>{
    previous(shader,renderer);
    const scans=groundPhotoLayers(layers);
    Object.assign(shader.uniforms,{turfPhoto:{value:grass},turfRelief:{value:normal},turfBlades:{value:blades},turfMask:{value:mask},pavingTex:{value:paving},streetTex:{value:street},
      turfBounds:{value:new T.Vector4(t.x,t.z,sx,sz)}});
    if(scans)Object.assign(shader.uniforms,scans);
    shader.vertexShader='varying vec2 turfXZ;\n'+shader.vertexShader.replace('#include <project_vertex>','turfXZ=(modelMatrix*vec4(transformed,1.)).xz;\n#include <project_vertex>');
    if(intersection)Object.assign(shader.uniforms,{localMask:{value:localMask},roadChips:{value:aggregateTexture()}});
    shader.fragmentShader=(intersection?'uniform sampler2D localMask,roadChips;\n':'')+'varying vec2 turfXZ;uniform sampler2D turfPhoto,turfRelief,turfBlades,turfMask,pavingTex,streetTex;uniform vec4 turfBounds;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 turfUV=(turfXZ-turfBounds.xy)/turfBounds.zw;
      float green=smoothstep(.005,.055,(diffuseColor.g-diffuseColor.r)/max(.025,diffuseColor.g));
      vec2 surfacePair=texture2D(turfMask,vec2(turfUV.x,1.-turfUV.y)).rg;
      float turfWeight=surfacePair.r*green*(1.-smoothstep(38.,130.,length(turfXZ-cameraPosition.xz)));
      ${intersection?'vec3 localCover=texture2D(localMask,vMapUv).rgb;turfWeight=localCover.b*(1.-smoothstep(45.,145.,length(turfXZ-cameraPosition.xz)));':''}
      vec2 lawnUV=turfXZ*.48,turned=mat2(.82,.57,-.57,.82)*turfXZ*.29;
      vec3 photo=mix(texture2D(turfPhoto,lawnUV).rgb,texture2D(turfPhoto,turned).rgb,.28);
      float grain=clamp(dot(photo,vec3(.24,.58,.18))*6.8,.36,1.58);
      float turfTint=.95+.07*sin(turfXZ.x*.48+sin(turfXZ.y*.34))+.045*cos(turfXZ.y*.17);
      // Cross the two photographs at an oblique angle. Neither cut of
      // grass, nor their combination, repeats on a visible campus grid.
      vec2 bladeUV=mat2(.894,.448,-.448,.894)*turfXZ*.616;
      vec3 tufts=texture2D(turfBlades,bladeUV).rgb;
      float leafContrast=clamp(1.+(tufts.g-.36)*3.25,.57,1.58);
      vec3 leafColour=mix(vec3(1.),clamp(tufts/vec3(.268,.359,.158),.66,1.36),.32);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*grain*turfTint*leafContrast*leafColour*vec3(.96,1.055,.88),turfWeight);
      float paved=surfacePair.g;
      ${intersection?'paved=localCover.r+.45*localCover.g;':''}
      float road=smoothstep(.65,.89,paved),closeRange=1.-smoothstep(27.,100.,length(turfXZ-cameraPosition.xz));
      vec2 pavedUV=mat2(.88,.475,-.475,.88)*turfXZ;
      float stone=dot(texture2D(pavingTex,pavedUV*.32).rgb,vec3(.26,.54,.20)),aggregate=texture2D(streetTex,turfXZ*.51).g;
      float detail=mix(clamp(.35+1.22*stone,.48,1.26),clamp(.55+.98*aggregate,.60,1.25),road);
      diffuseColor.rgb*=mix(1.,detail,smoothstep(.15,.4,paved)*closeRange);
      ${intersection?'float chips=texture2D(roadChips,turfXZ/.89).r-.495;diffuseColor.rgb*=1.+chips*(1.25*localCover.r+.63*localCover.g)*closeRange;':''}
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 slope=texture2D(turfRelief,lawnUV).rg*2.-1.;
      normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,-slope.y)*(.25*turfWeight));`);
    if(intersection)studyPavement(shader);else campusGroundShader(shader);
    if(!intersection){
      // Resolve the organic layer before lighting, including survey holes
      // where the dark bed occupies spare alpha rather than an RGB class.
      // Neither pass adds another sampler to the terrain program.
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
        float librarySoil=northZone*(1.-smoothstep(.13,.78,survey.a))
                         *(1.-min(1.,dot(cover,vec3(1.))));
        float districtSoil=localPlan.a*max(0.,1.-dot(localPlan.rgb,vec3(1.)))*district;
        float soilPatch=max(librarySoil,districtSoil)*closeRange;
        if(soilPatch>.002){
          vec2 soilUV=mat2(.78,.626,-.626,.78)*turfXZ;
          vec3 litterCut=texture2D(turfBlades,soilUV*vec2(.73,1.87)).rgb;
          float chips=clamp((litterCut.g-.335)*3.35,-.46,.76);
          float humus=smoothstep(.078,.21,noiseLarge+.052*chips);
          vec3 soil=mix(vec3(.066,.045,.023),vec3(.149,.105,.054),humus);
          float chipEdge=smoothstep(.39,.67,chips)*smoothstep(.36,.52,stain);
          soil*=1.+chips+.24*localGrain;
          soil+=chipEdge*vec3(.144,.087,.033);
          float patches=smoothstep(.04,.19,photo.g)*smoothstep(.15,.29,noiseLarge);
          soil=mix(soil,vec3(.068,.114,.035)*(.93+chips),patches*.78);
          float courtyard=1.-smoothstep(49.,82.,min(length(turfXZ-vec2(-95.,991.)),length(turfXZ-vec2(-577.,356.))));
          float clumps=.46+.19*sin(turfXZ.x*.88+turfXZ.y*.32)+.13*cos(turfXZ.y*1.52)+.19*chips;
          vec3 lowLeaves=vec3(.103,.173,.056)*(.84+.36*chips+.20*grain);
          soil=mix(soil,lowLeaves,courtyard*smoothstep(.04,.75,clumps));
          diffuseColor.rgb=mix(diffuseColor.rgb,soil,.82*soilPatch);
        }
        // Restore one material and one normal field to each side of the channel.
        if(along20||turf20){
          pathSlope=vec2(0.);scanSlope=vec2(0.);turfWeight=0.;
          if(garden20||turf20){
            diffuseColor.rgb=vec3(.108,.175,.049)*meadow*mix(1.,grain*leafContrast,closeRange*.57);
            turfWeight=.77;
          }else{
            vec2 p20=south.y>90.?south/vec2(.42,.21):south/vec2(1.9,1.75);
            p20.x+=mod(floor(p20.y),2.)*.5;
            vec2 fw20=fwidth(p20);
            vec2 g20=1.-smoothstep(vec2(.005),vec2(.013)+fw20,abs(fract(p20+.5)-.5));
            float tile20=fract(sin(dot(floor(p20),vec2(4.927,5.337)))*183.765);
            float detail20=(1.-smoothstep(.1,.47,max(fw20.x,fw20.y)))*closeRange;
            diffuseColor.rgb=(south.y>90.?vec3(.318,.292,.269):vec3(.428,.409,.365))
                *(1.+.26*sand*closeRange+detail20*(.095*(tile20-.5)-.17*max(g20.x,g20.y)));
          }
        }
        // Brown, sparse grass at the sod margin. The hard side keeps its
        // original material, even under overhanging oak crowns.
        float sodEdge=max(cover.r*(1.-cover.r)*northZone,
                           district*localPlan.a*localPlan.g*max(0.,1.-wider.g));
        float trampled=clamp(3.8*sodEdge,0.,1.)*smoothstep(.097,.23,noiseLarge);
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.02,.715,.78),trampled*closeRange);
        #include <color_fragment>`);
    }
    // Feather a second cut of grass across the near field after local survey
    // overlays. Protect roads, planting beds and the colour of the path edges.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float bladeField=smoothstep(.012,.052,diffuseColor.g-diffuseColor.r)
                      *(1.-smoothstep(14.,73.,length(turfXZ-cameraPosition.xz)));
      // A low layer of cut grass below the instance crowns. Follow the view ray
      // through the top 12 mm only. Limit the lateral shift at grazing angles
      // and keep surveyed paths, tree beds and the map completely untouched.
      float green28=${intersection?'localCover.b':'max(cover.r,max(localPlan.g*district*localPlan.a,turfWeight))*(1.-mineralArea)*(1.-soilPatch)'};
      float sod28=isOrthographic?0.:smoothstep(.52,.96,green28);
      float local28=sod28*(1.-smoothstep(5.,24.,length(turfXZ-cameraPosition.xz)));
      vec2 dx28=dFdx(bladeUV),dy28=dFdy(bladeUV);
      if(local28>.001){
        vec3 ray28=vViewPosition*mat3(viewMatrix);
        vec2 travel28=ray28.xz/max(.25*length(ray28)+abs(ray28.y),.001);
        vec2 lift28=mat2(.894,.448,-.448,.894)*travel28*.0074;
        vec3 pile28=textureGrad(turfBlades,bladeUV+lift28,dx28,dy28).rgb;
        float level28=smoothstep(.074,.364,dot(pile28,vec3(.30,.61,.09)));
        float clump28=.5+.20*cos(turfXZ.x*.91+turfXZ.y*1.44)
                      +.17*sin(turfXZ.y*.81-turfXZ.x*1.78)+.12*cos(turfXZ.x*3.67+turfXZ.y*2.84);
        float shadow28=smoothstep(.27,.85,clump28);
        float cut28=clamp(.85+.40*level28-.13*shadow28,.73,1.18);
        // Translucent young tips break up the darker root clumps. Use incident
        // light rather than emission so the same layer works at night.
        outgoingLight*=mix(1.,cut28,local28);
        outgoingLight+=reflectedLight.directDiffuse*vec3(.12,.13,.042)*level28*local28;
      }
      if(bladeField>.001){
        vec2 crossUV=mat2(.819,.574,-.574,.819)*turfXZ;
        float bunch=texture2D(turfBlades,crossUV*.43).g;
        float clump=smoothstep(.15,.62,bunch);
        float wear=smoothstep(.08,.27,texture2D(turfPhoto,crossUV*.074).g);
        vec3 cut=mix(vec3(1.19,.886,.86),vec3(.89,1.047,1.14),wear);
        // Rotated, incommensurate scales keep broad lawns from reading
        // as a single green tile. Compress the lime highlights in sunlight.
        vec3 undercut=texture2D(turfPhoto,crossUV*.128).rgb;
        float life=clamp(.85+(undercut.g-.125)*1.93+.22*(clump-.5),.62,1.27);
        float band=sin(.94*crossUV.x+.12*sin(crossUV.y*.16));
        cut*=vec3(1.045,.857,1.20)*(.973+.044*band);
        float straw=smoothstep(.12,.27,undercut.r+.048*clump);
        cut=mix(cut,vec3(1.26,.894,.878),.34*straw);
        outgoingLight*=mix(vec3(1.),cut*(.89+clump*.26)*life,bladeField*.83);
      }
      #include <opaque_fragment>`);
    if(scans){
      // sRGB maps arrive in linear light. Convert this particular relative
      // colour mask back to its calibrated range before the wear, stain
      // and leaf tests. Plain old texture data remains valid while loading.
      shader.fragmentShader=`
        uniform vec3 leafyGain;
        uniform float lawnReady;
        uniform sampler2D turfBlades;
        vec4 meadow23(vec2 tc){
          vec3 field=texture2D(turfBlades,tc).rgb;
          vec3 encoded=1.055*pow(max(vec3(.00313),field),vec3(1./2.4))-.055;
          vec3 foliage=encoded*leafyGain;
          // Keep dried tips and dark blades visible under diffuse daylight.
          vec3 centre=vec3(.268,.359,.158);
          foliage=clamp((foliage-centre)*1.39+centre,vec3(.015),vec3(.78));
          return vec4(mix(field,foliage,lawnReady),1.);
        }
      `+shader.fragmentShader.replace(',turfBlades,turfMask',',turfMask')
        .replaceAll('texture2D(turfBlades,','meadow23(');
      if(shader.uniforms.mineralAtlas){
        // The array replaces two 2D samplers, leaving one for leaf relief.
        // Respect the actual soil/paving masks, including the library
        // corrections where turfWeight alone used to miss most lawns.
        shader.fragmentShader='uniform sampler2D bladeRelief;\n'+shader.fragmentShader
          .replace('vec2 slope=texture2D(turfRelief,lawnUV).rg*2.-1.;',`
            vec2 slope=texture2D(turfRelief,lawnUV).rg*2.-1.;
            vec2 leafXY=texture2D(bladeRelief,bladeUV).rg*2.-1.;
            vec2 grassXY=mat2(.894,-.448,.448,.894)*leafXY;
            float freshSod=clamp(max(cover.r,max(localPlan.g*district*localPlan.a,turfWeight)),0.,1.);
            float bladeLight=(1.-mineralArea)*closeRange*lawnReady*max(freshSod,.43*soilPatch);
            normal=normalize(normal+mat3(viewMatrix)*vec3(grassXY.x,0.,grassXY.y)*(.40*bladeLight));
            slope*=1.-.50*mineralArea*lawnReady;`)
          .replace('(.25*turfWeight)','(.25*max(turfWeight,bladeLight))');
      }else delete shader.uniforms.bladeRelief;
    }
  };
  return mat;
}
const [baseX,baseZ]=library.origin,[along,across]=library.axis;
// Match the same six-pixel/metre site tile and five-pixel/metre library
// plan as the ground material. Reject hard edges and mixed texels.
function plantedAt(x,z){
  const dx=x-baseX,dz=z-baseZ,u=along*dx-across*dz,v=across*dx+along*dz;
  if(u> -76&&u<150&&v> -350&&v<16){
    const mask=plantingMask();
    if(!mask)return false;
    const p=Math.floor((u+86)*5),q=Math.floor((v+525)*5);
    return !!(northFlags(mask,p,q)&MULCH);
  }
  return siteClass(x,z)===3;
}
// A single streaming step can ask about the same road thousands of times.
// Bin segments with their full shoulder so distant lanes never need a
// projection, while retaining the exact distance test at the pavement edge.
const shoulder=3.26,exchangeGrid=plantingGrid();
for(const road of exchange.roads)for(let i=1;i<road.length;i++){
  const [x,z]=road[i-1],[X,Z]=road[i],dx=X-x,dz=Z-z;
  exchangeGrid.insert(x,z,X,Z,shoulder,{x,z,dx,dz,length2:dx*dx+dz*dz||1});
}
function grassAt(x,z){
  const corridor=corridorGrassAt(x,z);
  if(corridor!==undefined)return corridor;
  const [jx,jz]=junction.center,r=junction.radius;
  if(junctionPixels&&Math.max(Math.abs(x-jx),Math.abs(z-jz))<r-1){
    const {w,h,data}=junctionPixels,px=Math.round((x-jx+r)/(2*r)*(w-1)),pz=Math.round((z-jz+r)/(2*r)*(h-1));
    return data[(pz*w+px)*4+2]>195;
  }
  if(!maskPixels)return false;
  if(x>=-80&&x<=120&&z>=-120&&z<=80){
    const segments=exchangeGrid.at(x,z);
    if(segments)for(const a of segments){
      const u=x-a.x,v=z-a.z,t=Math.max(0,Math.min(1,(u*a.dx+v*a.dz)/a.length2));
      if((u-a.dx*t)**2+(v-a.dz*t)**2<shoulder**2)return false;
    }
  }
  const survey=siteClass(x,z);
  if(survey)return survey===1;
  const {w,h,data}=maskPixels,ix=Math.round((x-t.x)/sx*(w-1)),iz=Math.round((z-t.z)/sz*(h-1));
  return ix>=0&&iz>=0&&ix<w&&iz<h&&data[(ix+iz*w)*2]>190;
}
function hash(x,z,s){const n=Math.imul(x,374761393)+Math.imul(z,668265263)+s;return ((Math.imul(n^(n>>>13),1274126177)>>>0)/4294967296);}

function plantingGrid(){
  const grid=new Map(),key=(x,z)=>Math.floor(x/12)*1024+Math.floor(z/12);
  function insert(x,z,X,Z,r,shape){
    for(let i=Math.floor((Math.min(x,X)-r)/12);i<=Math.floor((Math.max(x,X)+r)/12);i++)
      for(let j=Math.floor((Math.min(z,Z)-r)/12);j<=Math.floor((Math.max(z,Z)+r)/12);j++){
        const id=i*1024+j;
        if(!grid.has(id))grid.set(id,[]);
        grid.get(id).push(shape);
      }
  }
  return {insert,at:(x,z)=>grid.get(key(x,z))};
}
// Raster masks describe the ground, including lawns hidden beneath roofs.
// Index building plans and the raised granite runs once. Use actual paved
// polygons where available; the centreline brush only fills survey gaps.
function plantingClearance(){
  const {insert,at}=plantingGrid(),point=[0,0];
  for(const b of world.buildings){
    const plan=b[3],[x,z,X,Z]=bounds(plan[0]);
    insert(x,z,X,Z,.24,{plan,x,z,X,Z});
  }
  function line(run,r,road){
    for(let i=1;i<run.length;i++){
      const [x,z]=run[i-1],[X,Z]=run[i],dx=X-x,dz=Z-z;
      insert(x,z,X,Z,r,{x,z,dx,dz,inv:1/Math.max(.00001,dx*dx+dz*dz),r2:r*r,road});
    }
  }
  for(const [,w,run] of world.roads)line(run,.5*w+.21,true);
  for(const run of headers.cm)line(run.map(([u,v])=>[baseX+(along*u+across*v)*.01,baseZ+(-across*u+along*v)*.01]),.305,false);
  return (x,z)=>{
    const group=at(x,z);
    if(!group)return true;
    let known;
    for(const obj of group){
      const dx=x-obj.x,dz=z-obj.z;
      if(obj.plan){
        if(dx<-.2||dz<-.2||x>obj.X+.2||z>obj.Z+.2)continue;
        const ring=obj.plan[0];
        point[0]=x;point[1]=z;
        if(inside(point,ring)){
          let i=1;
          while(i<obj.plan.length&&!inside(point,obj.plan[i]))i++;
          if(i===obj.plan.length)return false;
        }
        for(let i=0,j=ring.length-1;i<ring.length;j=i++){
          const a=ring[j],b=ring[i],u=b[0]-a[0],v=b[1]-a[1],p=x-a[0],q=z-a[1];
          const t=Math.min(1,Math.max(0,(u*p+v*q)/(u*u+v*v||1)));
          if((p-u*t)**2+(q-v*t)**2<.04)return false;
        }
        continue;
      }
      const t=Math.min(1,Math.max(0,(dx*obj.dx+dz*obj.dz)*obj.inv));
      if((dx-obj.dx*t)**2+(dz-obj.dz*t)**2>=obj.r2)continue;
      if(!obj.road)return false;
      if(known===undefined)known=corridorGrassAt(x,z)!==undefined||siteClass(x,z)!==0;
      if(!known)return false;
    }
    return true;
  };
}
// Each clump or fallen leaf is one GPU instance. Curvature, taper and
// self-shading are stored once, independent of the number of planting sites.
function groundDetail(litter,limit,meadow=false){
  const positions=[],normals=[],colours=[],triangles=[];
  function vert(x,y,z,nx,ny,nz,c){
    positions.push(x,y,z);normals.push(nx,ny,nz);colours.push(c,c,c);
  }
  if(litter){
    // Two gently curled lobes joined along a warm, raised midrib.
    for(const [x,y,z,c] of [[0,0,-.072,.48],[-.024,.004,-.015,.73],[0,.011,-.018,1.15],
       [.026,.003,-.013,.94],[-.019,.006,.024,.97],[0,.009,.024,1.28],[.020,.002,.023,.82],[0,.005,.066,1.03]]){
      vert(x,y,z,0,1,0,c);
    }
    triangles.push(0,1,2,0,2,3,1,4,2,4,5,2,2,5,3,5,6,3,4,7,5,5,7,6);
  }else{
    // Keep the middle distance inexpensive. In close clumps split the old
    // 70 triangles into a folded crown and a broad fringe of finer cut grass.
    for(let blade=0;blade<(meadow?16:25);blade++){
      const fringe=!meadow&&blade>=14;
      const a=blade*2.39996+.53*hash(blade,61,728),dx=Math.cos(a),dz=Math.sin(a);
      const r=(fringe?.064:.006)+(meadow?.103:fringe?.052:.064)*Math.sqrt(hash(blade,36,889));
      const len=(.055+.062*hash(blade,51,407))*(meadow?.71:fringe?.56:.94);
      const width=(.0037+.0039*hash(blade,14,909))*(meadow?1.28:fringe?.68:.87);
      const bend=(.016+.058*hash(blade,98,701))*(fringe?.40:1),tone=.76+.43*hash(blade,39,222);
      const curling=blade%4===0,twist=1.39*(hash(blade,11,455)-.5);
      const first=positions.length/3;
      const rows=meadow||fringe?1:2;
      for(let k=0;k<=rows;k++){
        const t=k/rows,tip=k===rows,offset=r+bend*t*t;
        const lift=curling&&!meadow?t*(1.75-1.22*t):t*(1.22-.24*t);
        const tilt=a+twist*t,tx=Math.cos(tilt),tz=Math.sin(tilt);
        for(const hand of tip?[0]:[-1,1]){
          const lateral=width*hand*(1-t*t*.84);
          const edge=.83-.62*t;
          vert(dx*offset-tz*lateral,lift*len,dz*offset+tx*lateral,tx*edge+tz*.19*hand,.67+.30*t,tz*edge-tx*.19*hand,tone*(.43+.99*t)*(1+.105*hand));
          // Warm cut ends, shaded green at the roots.
          colours[colours.length-3]*=1+(blade%7===0?.53:.19)*t;
          colours[colours.length-1]*=1-.19*t;
          if(blade%7===0)colours[colours.length-2]*=1-.066*t;
        }
        if(!tip){
          const i=first+k*2;
          triangles.push(i,i+1,i+2);
          if(k+1<rows)triangles.push(i+1,i+3,i+2);
        }
      }
    }
  }
  const geom=new T.BufferGeometry();geom.setIndex(triangles);
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geom.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  const edge=new T.InstancedBufferAttribute(new Float32Array(limit),1).setUsage(T.DynamicDrawUsage);
  geom.setAttribute('patchEdge',edge);
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.customProgramCacheKey=()=>litter?'mall-litter-v1':'campus-grass-v3';
  material.onBeforeCompile=shader=>{
    shader.uniforms.foliageSeconds=foliageClock;
    shader.vertexShader='uniform float foliageSeconds; attribute float patchEdge;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 bladeSite=instanceMatrix[3].xz;
      float rangeToPatch=length(cameraPosition.xz-bladeSite);
      float reach=1.-smoothstep(patchEdge*.61,patchEdge,rangeToPatch);
      ${litter?'':`
        float wave=sin(foliageSeconds*1.19-dot(bladeSite,vec2(.117,.063)));
        float ripple=sin(foliageSeconds*2.65-dot(bladeSite,vec2(.83,.37)));
        vec2 localEast=normalize(instanceMatrix[0].xz);
        transformed.xz+=vec2(localEast.x,-localEast.y)*position.y*position.y*(wave*1.84+ripple*.82);
      `}
      transformed*=reach;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;');
    if(!litter){
      const grassLight=T.ShaderChunk.lights_lambert_pars_fragment.replace(
        'vec3 irradiance = dotNL * directLight.color;',`
        float sunThrough=max(-dot(geometryViewDir,directLight.direction),0.);
        float thin=smoothstep(.064,.255,material.diffuseColor.g);
        float below=max(-dot(geometryNormal,directLight.direction),0.);
        vec3 transmit=vec3(1.16,1.,.48)*thin*(.42*below+.44*sunThrough*sunThrough);
        vec3 irradiance=(vec3(.12+.88*dotNL)+transmit)*directLight.color;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',grassLight);
    }
  };
  const mesh=new T.InstancedMesh(geom,material,limit);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage);
  mesh.count=0;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.userData.noAutoCast=true;
  mesh.name=litter?'Ground leaf litter':meadow?'Short sward':'Meadow tufts';
  mesh.userData.groundDetail=true;
  return mesh;
}
// A single tangent basis per streamed metre. Rotate the local X/Z plane
// onto the DEM slope, preserving orthogonal axes for Lambert's normal matrix.
// Each clump still samples its own centre height, including on bank meshes.
function lawnBasis(x,z){
  const a=(ground(x-.38,z)-ground(x+.38,z))/.76;
  const b=(ground(x,z-.38)-ground(x,z+.38))/.76;
  const ny=1/Math.sqrt(1+a*a+b*b),nx=a*ny,nz=b*ny;
  return {nx,ny,nz,xx:1-nx*nx/(1+ny),xz:-nx*nz/(1+ny),zz:1-nz*nz/(1+ny)};
}
function alignBlades(b,o,basis,c,s,h){
  const {nx,ny,nz,xx,xz,zz}=basis;
  b[o   ]=c*xx-s*xz;b[o+1]=s*nz-c*nx;b[o+2]=c*xz-s*zz;
  b[o+4]=h*nx;     b[o+5]=h*ny;     b[o+6]=h*nz;
  b[o+8]=s*xx+c*xz;b[o+9]=-s*nx-c*nz;b[o+10]=s*xz+c*zz;
}
function flushPatches(mesh){
  mesh.visible=mesh.count>0;
  if(!mesh.visible)return;
  for(const attribute of [mesh.instanceMatrix,mesh.instanceColor,mesh.geometry.attributes.patchEdge]){
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0,mesh.count*attribute.itemSize);
    attribute.needsUpdate=true;
  }
}
export function nearbyBlades(scene,plants){
  let rich=false;
  const large=!globalThis.__ubcMobile;
  const tufts=groundDetail(false,large?12400:1600),leaves=groundDetail(true,large?1550:384);
  const sward=groundDetail(false,large?14900:2200,true);
  const clearance=plantingClearance(),patches=new Map(),pool=[];
  scene.add(sward,tufts,leaves);
  for(const m of [sward,tufts,leaves])plants?.add([m],[m.instanceColor,m.geometry.attributes.patchEdge]);
  const matrix=new T.Object3D(),colour=new T.Color(),up=new T.Vector3(0,1,0),normal=new T.Vector3();
  function add(mesh,end){
    if(mesh.count>=mesh.instanceMatrix.count)return;
    matrix.updateMatrix();
    mesh.setMatrixAt(mesh.count,matrix.matrix);mesh.setColorAt(mesh.count,colour);
    mesh.geometry.attributes.patchEdge.setX(mesh.count++,end);
  }
  const cells=new Map();
  for(const [i,[x,z,,evergreen]] of world.trees.entries()){
    const cell=Math.floor(x/24)*1024+Math.floor(z/24);
    if(!cells.has(cell))cells.set(cell,[]);
    cells.get(cell).push([i,x,z,evergreen]);
  }
  function litter(cx,cz,economy){
    const dormant=groveUniforms.groveSeason.value===0;
    const ix=Math.floor(cx/24),iz=Math.floor(cz/24);
    const end=economy?7:15;
    for(let x=ix-1;x<=ix+1;x++)for(let z=iz-1;z<=iz+1;z++){
      for(const [id,tx,tz,evergreen] of cells.get(x*1024+z)??[]){
        if((tx-cx)**2+(tz-cz)**2>(end+7)**2)continue;
        const bed=plantedAt(tx,tz);
        const number=bed?(evergreen?40:dormant?92:61):evergreen?0:dormant?29:11;
        const count=economy&&bed?Math.ceil(number*.45):rich?Math.ceil(number*(bed?2.2:1.68)):number;
        for(let i=0;i<count;i++){
          const phase=hash(id,i,488)*6.283,dist=.45+(bed?4:3)*hash(i,id,171)**1.65;
          const px=tx+dist*Math.cos(phase),pz=tz+dist*Math.sin(phase);
          if((px-cx)**2+(pz-cz)**2>(end+3)**2)continue;
          if(bed?!plantedAt(px,pz):!grassAt(px,pz))continue;
          const y=ground(px,pz);
          normal.set(ground(px-.06,pz)-ground(px+.06,pz),.12,ground(px,pz-.06)-ground(px,pz+.06)).normalize();
          if(normal.y<.88)continue;
          matrix.position.set(px,y+.009,pz);
          matrix.quaternion.setFromUnitVectors(up,normal);
          matrix.rotateY(phase*3);
          matrix.scale.setScalar(.52+.83*hash(id,i,2838));
          const amber=hash(i,id,6504);
          if(bed&&(evergreen||i%3===1)){
            // Narrow copper-brown strips of shed bark among broad leaves.
            matrix.scale.x*=.26;matrix.scale.z*=1.22;
            colour.setRGB(.105+.147*amber,.064+.067*amber,.027+.025*amber);
          }else if(!dormant&&i%5===0)colour.setRGB(.082+.097*amber,.106+.065*amber,.039+.022*amber);
          else colour.setRGB(.194+.24*amber,.084+.12*amber,.031+.015*amber);
          add(leaves,end);
        }
      }
    }
  }
  let oldX=Infinity,oldZ=Infinity,oldBudget=null,loadedJunction=null,oldSeason=null,oldPlan,expanding=0;
  // A metre cell is evaluated only on entering the streaming ring or
  // crossing into a denser band. Reusing the survivors avoids re-testing
  // every blade against all boundary masks on each bicycle movement.
  function grow(patch,gx,gz,count,meadowRoots,season){
    for(let root=patch.generated;root<count;root++){
      const short=root<meadowRoots,n=root+1;
      const x=gx-.5+hash(gx,gz,Math.imul(n,1579119695));
      const z=gz-.5+hash(gz,gx,Math.imul(n,1812433253));
      const garden=(x+95)**2+(z-991)**2<66**2||(x+577)**2+(z-356)**2<77**2;
      const bed=(garden||!short&&root<meadowRoots+(rich?6:3))&&plantedAt(x,z);
      const suitable=bed?plantedAt:grassAt;
      const radius=short?.21:.18;
      if(!suitable(x,z)||!clearance(x,z)||!suitable(x+radius,z)||!suitable(x-radius,z)||
         !suitable(x,z+radius)||!suitable(x,z-radius))continue;
      const colony=.5+.20*Math.cos(x*.91+z*1.44)+.17*Math.sin(z*.81-x*1.78)+.12*Math.cos(x*3.67+z*2.84);
      if(bed&&colony<(garden?.13:.35))continue;
      const tint=(.76+hash(gx,gz,n*9731)*.48)*(.88+.22*colony);
      const ox=x-junction.center[0],oz=z-junction.center[1],u=.874*ox-.486*oz,v=.486*ox+.874*oz;
      const inStudy=Math.max(Math.abs(ox),Math.abs(oz))<junction.radius;
      const dormant=cycle.leaf<.15&&(!inStudy||Math.abs(u)<14&&v>14&&v<107);
      const station=x>=-80&&x<=120&&z>=-120&&z<=80;
      // Only two local terrain overlays raise the lawn receiver. The south
      // avenue itself shares the ground mesh, so never lift roots there.
      const y=ground(x,z)+(bed?-.007:station?.027:dormant&&inStudy?.032:inStudy?.018:-.009);
      const angle=6.28*hash(gx,gz,n*23857),c=Math.cos(angle),s=Math.sin(angle);
      // Probe a rotating chord around each tall clump. The random heading
      // gives a ragged, shorter cut on the grass side of the stone edging.
      const margin=!short&&!bed&&!station&&(!suitable(x+.59*c,z+.59*s)||!suitable(x-.59*c,z-.59*s));
      const span=bed?.79+.34*colony:margin?.83:.92+.15*colony;
      const h=(.68+.53*hash(gz,gx,n*11807))*(.67+.68*colony)*(.77+.23*cycle.leaf-.15*cycle.dry)*(bed?1.49:margin?.55:1);
      if(bed)colour.setRGB(.119+.052*colony,.172+.053*colony,.052+.015*colony);
      else if(dormant)colour.setRGB(.118,.155,.063);
      else if(cycle.dry>.05)colour.setRGB(.115+.131*cycle.dry,.197-.035*cycle.dry,.062);
      else if(margin)colour.setRGB(.177,.184,.062);
      else colour.setRGB(.155-.045*colony,.188+.039*colony,.049+.015*colony);
      patch.basis??=lawnBasis(gx,gz);
      patch.rows.push(root,x,y,z,span*c,span*s,h,colour.r*tint,colour.g*tint,colour.b*tint);
    }
    patch.generated=Math.max(patch.generated,count);
  }
  return (cam,map)=>{
    sward.visible=!map&&sward.count>0;tufts.visible=!map&&tufts.count>0;leaves.visible=!map&&leaves.count>0;
    if(map||!maskPixels)return;
    const cx=Math.round(cam.x/3)*3,cz=Math.round(cam.z/3)*3,economy=lightingBudget.economy;
    const detailed=large&&!economy&&(lightingBudget.quality==='high'||lightingBudget.quality==='ultra');
    if(rich!==detailed){rich=detailed;patches.clear();oldX=Infinity}
    const season=Math.round(cycle.leaf*32)/32+Math.round(cycle.dry*8)*2;
    if(!expanding&&cx===oldX&&cz===oldZ&&oldBudget===economy&&loadedJunction===junctionPixels&&oldSeason===season&&oldPlan===plantingMask())return;
    if(oldX!==Infinity&&(cx-oldX)**2+(cz-oldZ)**2>45**2)expanding=6;
    if(oldBudget!==economy||loadedJunction!==junctionPixels||oldSeason!==season||oldPlan!==plantingMask())patches.clear();
    oldPlan=plantingMask();
    oldX=cx;oldZ=cz;oldBudget=economy;loadedJunction=junctionPixels;oldSeason=season;
    tufts.count=leaves.count=sward.count=0;
    // Add a padding ring outside each shader fade radius, so rolling the
    // grid forward cannot pop in a full-size tuft in the middle of the view.
    const range=!large?12:economy?18:rich?29:27;
    const mid=!large?9:economy?12:rich?18:17,near=!large?6:economy?8:rich?11:10;
    const farRoots=economy?1:rich?3:2,midRoots=!large?2:economy?3:rich?8:5,nearRoots=!large?3:economy?7:rich?30:16;
    if(patches.size>(large?4800:1300))for(const p of patches.values())if(Math.abs(p.x-cx)>range+2||Math.abs(p.z-cz)>range+2){
      patches.delete(p.x*16384+p.z);
      p.generated=p.rows.length=0;p.basis=null;pool.push(p);
    }
    // Keep the ground receiver intact. After a long jump, populate nearby
    // blades first, then fill the outer rings while reusing previous roots.
    const radius=expanding?Math.min(expanding,range):range;
    expanding=radius<range?radius+6:0;
    for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
      const d2=i*i+j*j;
      if(d2>radius*radius)continue;
      const gx=cx+i,gz=cz+j;
      const roots=d2<near*near?midRoots+nearRoots:d2<mid*mid?midRoots:farRoots;
      const id=gx*16384+gz;
      let patch=patches.get(id);
      if(!patch){patch=pool.pop()??{rows:[],generated:0};patch.x=gx;patch.z=gz;patches.set(id,patch);}
      if(roots>patch.generated)grow(patch,gx,gz,roots,midRoots,season);
      const a=patch.rows;
      for(let p=0;p<a.length&&a[p]<roots;p+=10){
        const n=a[p],m=n<midRoots?sward:tufts;
        if(m.count>=m.instanceMatrix.count)continue;
        const k=m.count++,b=m.instanceMatrix.array,o=k*16;
        alignBlades(b,o,patch.basis,a[p+4],a[p+5],a[p+6]);
        b[o+12]=a[p+1];b[o+13]=a[p+2];b[o+14]=a[p+3];
        m.instanceColor.setXYZ(k,a[p+7],a[p+8],a[p+9]);
        m.geometry.attributes.patchEdge.setX(k,(n<farRoots?range:n<midRoots?mid:near)-3);
      }
    }
    if(!expanding)litter(cx,cz,economy);
    flushPatches(sward);flushPatches(tufts);flushPatches(leaves);
  };
}
