import {bindBed} from './beds28.js'
import {snowLevel,wetLevel} from './campus-weather.js';
import {gardenTile,tileUV} from './rose-tiles.js';
import {avenueSites} from './boulevard-buildings.js';
import {roomLayout,roomsGLSL,porchWash,wallGradeUV} from './west-finish.js';
import {boxwoodMaterial,leafUV} from './rose-leaves.js';
import {mapleMaterial} from './garden-leaves.js';
import {stageTrim} from './atlas-stream.js';
import {compactMobileAttributes,mobileBoxFaces} from './mobile-attributes.js';
import {signAtlas} from './sign-atlas.js';
import {cladMaterial,measureEdges} from './cladding27.js';
// Static, face-indexed geometry, grouped by material family rather than by
// component. World-space metres keep the aggregate continuous across panels.
import * as T from 'three';
import {pavementShader} from './south-ground.js';
import {stoneWear,weatherPlaza} from './pavement-weather.js';
import {reflectHall} from './museum-pond.js';
import firTiles from './commons-tree.bin';
let pattern;
function firPattern(){
  if(!pattern){
    pattern=new T.DataTexture(firTiles,160,600,T.RedFormat,T.UnsignedByteType);
    pattern.needsUpdate=true;
  }
  return pattern;
}
import {surfaceNoise,roomAtlas} from './campus-rooms.js';
import {reflectiveGlass} from './glass-reflections.js';
import {surveyMaps} from './surface23.js';
import {facadeUV,facadeRelief,facadeLustre} from './facade-finish.js';
import {ground} from './simulation.js';
import {foundation} from './building-foundations.js';
const types=['stone','concrete','brick','metal','steel','wood','matte','turf','pavers','busway','glass','darkglass','warmglass','poolglass','light','sign','skyglass','plaza','court','pond','maple','boxwood','gardenTile','courtTile'];
const porchLights={
  VBL10331:[[-235.46,-286.07,89.41,4.8],[-189.94,-239.38,89.3,4.6],[-186.7,-211.8,89.6,4.5]],
  VBL10101:[[-561,-283,91,6.8],[-557,-283,91,6.8],[-552.4,-283,91,6.8],[-542.2,-286.2,89.85,5.4]],
  VBL10042:Array.from({length:7},(_,i)=>[-527.3+i*6.6,-283.78,90.8,6.6]),
  VBL10230:[[-802.75,-303.39,79.8,2.8],[-780.75,-322.2,80.1,2.9],[-838.77,-272.65,78.7,2.5]],
  'Library masonry':[[-321.75,-136.45,91.51,5.8],[-321.75,-143.7,91.51,5.6],[-310.2,-117.2,91.7,5.4],[-302.5,-117.2,91.7,5.4],[-316.5,-117.2,91.7,5.25],
   [-337.16,-175.36,92.05,4.29],[-337.16,-170.08,92.05,4.29],
   [-335.18,-179.17,87.63,3.25],[-335.18,-162.27,87.63,3.25],
   [-332.64,-176.005,92.704,2.55],[-332.64,-169.429,92.704,2.55],
    [-484.38,-174.61,94.03,3.74],[-484.38,-170.36,94.03,3.74]],
};
const night={value:0};
export function exchangeNight(dark){night.value=dark;}
const entrances=new Set([
  'VBL10192','VBL10203','VBL10123','VBL10285','VBL10416','VBL10364','VBL10186',
  'VBL10413','VBL10406','VBL10401','VBL10400','VBL10410','VBL10019','VBL10402',
  'VBL10057','VBL10056','VBL10053','VBL10050','VBL10049','VBL10033','VBL10030','VBL10026','VBL10023','way/98678000','way/571468962',
  'VBL10195','VBL10006','VBL10005','VBL10433','VBL10337','VBL10222',
  'VBL10055','VBL10014','VBL10035','VBL10432','way/671020877','way/1130828876','way/1130828891','VBL10306','VBL10274','way/671959052','way/1011390976','way/328507949','way/328507950','way/328507951','way/328507952',
  'VBL10431','VBL10009','VBL10246','VBL10108','VBL10145','VBL10428','VBL10059','VBL10032','VBL10031','VBL10022','VBL10094','VBL10043','VBL10201','VBL10421','VBL10100',
  'VBL10212','VBL10082','VBL10426','VBL10229','VBL10441','VBL10175','VBL10383','VBL10378','VBL10162','VBL10110','VBL10424','VBL10013','VBL10292','VBL10393','VBL10394','VBL10395','VBL10262']);
const streetSite=site=>entrances.has(site)||Object.hasOwn(avenueSites,site)||site==='University Boulevard'||site==='Main Mall frontages';
const warmSites=new Set(['VBL10009','VBL10067','VBL10085','VBL10087','VBL10073','VBL10099','VBL10282','VBL10235','VBL10104','VBL10119','VBL10227','VBL10256','VBL10065','VBL10407','VBL10163','VBL10047','VBL10248']);
const customClear=new Set(['Library masonry','VBL10256','VBL10071','VBL10282','VBL10235']);
const customWalls=new Set(['VBL10066','VBL10062','South Promenade','Engineering','VBL10315','VBL10338','VBL10051','VBL10065','VBL10071','VBL10354','VBL10407','VBL10086','VBL10067','VBL10284',...Object.keys(porchLights)]);

// This renderer batches walls by building, not by finish. Keep that batching
// and attach only the scans needed for the finish IDs present in each batch.
// At most three pairs are bound, with one albedo/relief lookup per fragment.
function wallScans(skins,site){
  const scans=[];
  const street=streetSite(site);
  function add(id,min,max,scale,tone,relief,rough){
    const maps=surveyMaps(id);
    if(!maps)return;
    const avg=new T.Color().fromArray(maps.mean).convertSRGBToLinear();
    const gain=new T.Vector3(...avg.toArray().map(channel=>1/Math.max(.006,channel)));
    const ready={value:0};
    maps.ready.then(success=>{ready.value=success?1:0;});
    scans.push({id,min,max,scale,tone,relief,rough,maps,gain,ready});
  }
  if(skins.has(0)||skins.has(1)){
    if(site==='VBL10338')add('rock',-.5,.5,1.32,.92,.87,.55);
    else if(site==='Library masonry')add('rock',-.5,1.5,2.68,.79,.72,.54);
    else if(street&&['VBL10328','VBL10411','VBL10359'].includes(site))add('limestone',-.5,1.5,2.4,.56,.48,.53);
    else if(street&&['VBL10131','VBL10284','VBL10252'].includes(site))add('foundation',-.5,1.5,3.44,.8,.64,.58);
    else if(street&&['VBL10083','VBL10304','VBL10228'].includes(site))add('plaster',-.5,1.5,2.26,.74,.48,.53);
    else add('precast',-.5,1.5,3.14,.79,.49,.42);
  }
  // Six bricks across, sixteen courses vertically, approximately 96 mm pitch.
  if(skins.has(2)&&site!=='VBL10066'&&site!=='VBL10262')add('brick',1.5,2.5,1.54,.55,.64,.69);
  if(street&&skins.has(5)){
    const dark=['VBL10386','VBL10283','VBL10139'].includes(site);
    add(dark?'walnut':'oak',4.5,5.5,2.28,.84,.52,.51);
  }
  if(scans.length<3&&(skins.has(3)||skins.has(4)))add('metal',2.5,4.5,1.39,.25,.31,.32);
  return scans;
}
function bindWalls(shader,scans,slots,site){
  if(!scans.length)return '';
  const prepare=facadeUV(shader,scans,site);
  let dispatch='';
  // Generic walls share three slots. Inactive slots alias an existing
  // texture and an empty interval. Bespoke shaders only bind used slots.
  for(let i=0;i<slots;i++){
    const {min,max,scale,tone,relief,rough,maps,gain,ready}=scans[i]??scans[0];
    const unit='wall23_'+i;
    shader.uniforms[unit+'Color']={value:maps.color};
    shader.uniforms[unit+'Detail']={value:maps.relief};
    shader.uniforms[unit+'Gain']={value:gain};
    shader.uniforms[unit+'Ready']=ready;
    shader.uniforms[unit+'Range']={value:new T.Vector2(min,scans[i]?max:min)};
    shader.uniforms[unit+'Mix']={value:new T.Vector4(1/scale,tone,relief,rough)};
    shader.fragmentShader=`uniform sampler2D ${unit}Color, ${unit}Detail;
      uniform vec3 ${unit}Gain;
      uniform float ${unit}Ready;
      uniform vec2 ${unit}Range;
      uniform vec4 ${unit}Mix;
      `+shader.fragmentShader;
    dispatch+=`
      if(skin>${unit}Range.x&&skin<${unit}Range.y&&!rolledMetal){
        vec4 response=${unit}Mix;
        vec2 uv=coordinates*response.x, dx=du*response.x, dy=dv*response.x;
        vec3 pigment=textureGrad(${unit}Color,uv,dx,dy).rgb*${unit}Gain;
        vec3 info=textureGrad(${unit}Detail,uv,dx,dy).rgb;
        float weight=${unit}Ready*visibility;
        // Preserve the recorded colours, including white masonry and
        // anodised blue steel. The photograph supplies surface variation.
        float value=dot(pigment,vec3(.216,.715,.069));
        pigment=mix(vec3(value),pigment,.27);
        diffuseColor.rgb*=mix(vec3(1.),clamp(pigment,vec3(.24),vec3(2.10)),response.y*weight);
        vec2 slope=(info.rg*2.-1.)*(response.z*weight);
        ${facadeRelief}
        normal=normalize(normal+mat3(viewMatrix)*(slope.x*tx+slope.y*ty));
        roughnessFactor=mix(roughnessFactor,clamp(info.b,.19,.965),response.w*weight);
      }`;
  }
  return `
    {
      // Static positions in metres. Project on the true face tangent for
      // diagonal, splayed or curved returns. Keep a separate frame on caps.
      vec3 wn=inverseTransformDirection(normal,viewMatrix);
      vec3 tx=normalize(cross(abs(wn.y)<.79?vec3(0.,1.,0.):vec3(0.,0.,1.),wn));
      vec3 ty=cross(wn,tx);
      vec2 coordinates=vec2(dot(stageP,tx),dot(stageP,ty));
      vec2 du=dFdx(coordinates),dv=dFdy(coordinates);
      float visibility=1.-smoothstep(66.,155.,length(vViewPosition));
      if(visibility>.0&&skin<5.5){
        ${prepare}
        ${dispatch}
        ${facadeLustre}
      }
    }`;
}
// Seeded leaf atlases are identical at every site.
let boxwood,maple,mapleDepth;
function finish(key,labels,site,skins,fixtures){
  const street=streetSite(site);
  if(key==='gardenTile'||key==='courtTile')return gardenTile(key==='courtTile');
  if(key==='boxwood')return boxwood??=boxwoodMaterial();
  if(key==='maple')return maple??=mapleMaterial();
  const scans=key==='wall'&&!globalThis.__ubcMobile?wallScans(skins,site):[];
  const slots=customWalls.has(site)?scans.length:3;
  const brickScan=scans.some(scan=>scan.id==='brick');
  const lamps=key==='light',clear=key==='clear',pond=key==='pond',pane=key==='window',logo=key==='sign';
  const m=new T.MeshStandardMaterial({
    vertexColors:true,roughness:pane?.23:clear?.19:lamps?.37:.83,side:logo?T.FrontSide:T.DoubleSide,
    // The carriage is viewed through a display case with both faces in view.
    // Use the material uniform so this can still share the campus glass shader.
    transparent:clear,depthWrite:!clear,opacity:clear?(site==='VBL10051'?.095:.29):1,
    ...(logo?{map:labels,...(site==='VBL10065'?{alphaTest:.27}:{})}:{}),
  });
  if(clear)m.forceSinglePass=true;
  // Only the layout matters for shader reuse. Fixture positions and room
  // choices remain per-building uniforms and attributes.
  const warm=warmSites.has(site);
  const family=lamps||logo?'shared':
    clear&&!customClear.has(site)?'clear'+warm:
    pane&&!street&&site!=='VBL10227'&&site!=='Library masonry'?'glass':
    key==='wall'&&!customWalls.has(site)?[street,warm,skins.has(8)].join('/'):
    street&&key!=='wall'?'avenue':site;
  m.customProgramCacheKey=()=>'exchange5-'+family+key+(scans.length?(brickScan?'brick':'scans')+slots:'');
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{terminalNight:night,detailBits:{value:surfaceNoise()}});
    if(pane)shader.uniforms.insideAtlas={value:roomAtlas()};
    const vary='varying vec2 faceST; varying vec3 stageP; varying float skin;\n';
    const useUV=key!=='wall'||street||!globalThis.__ubcMobile;
    shader.vertexShader=vary+'attribute float finishType;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      stageP=position;faceST=${useUV?'uv':'vec2(0.)'};skin=finishType;
    `);
    shader.fragmentShader=vary+`
      uniform float terminalNight;
      uniform sampler2D detailBits;
      uniform sampler2D insideAtlas;
      float groove(float x,float r){
        float aa=max(.0002,fwidth(x));
        return (1.-smoothstep(r-aa*.49,r+aa*.49,abs(fract(x+.5)-.5)))*(1.-smoothstep(.22,.64,aa));
      }
    `+shader.fragmentShader;
    let code;
    if(pane&&street){
      shader.vertexShader='attribute vec2 roomData; varying vec2 westRoom;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwestRoom=roomData;');
      shader.fragmentShader='varying vec2 westRoom;\n'+shader.fragmentShader;
    }
    if(pond)code=`
      vec2 r=stageP.xz*vec2(.31,.59);
      vec2 wind=texture2D(detailBits,r).rg-.5;
      float water=sin(13.*r.y+2.5*wind.x+r.x*.9);
      float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
      roughnessFactor=.24;
      diffuseColor.rgb*=.83+.19*water+.18*wind.x;
      totalEmissiveRadiance+=vec3(.033,.073,.088)*(.6+rim)*(1.-.85*terminalNight);
    `;
    else if(pane&&street)code=roomsGLSL;
    else if(pane)code=`
      vec3 ray=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 U=normalize(vec3(N.z+.0001,0.,-N.x));
      float inc=max(.38,abs(dot(ray,N)));
      float cell=fract(dot(floor(stageP*vec3(.32,.27,.29)),vec3(.687,.417,.137)));
      vec2 vis=clamp(faceST-vec2(dot(ray,U),ray.y)*.28/inc,.01,.99);
      float variant=${site==='Library masonry'?'2.':'floor(8.*fract(stageP.y*.001+cell))'};
      vec3 back=texture2D(insideAtlas,vec2((variant+.03+.94*vis.x)*.125,(${site==='Library masonry'?'7.03':'10.03'}+.94*vis.y)/12.)).rgb;
      vec2 near=clamp(faceST-vec2(dot(ray,U),ray.y)*.08/inc,.01,.99);
      vec4 front=texture2D(insideAtlas,vec2((variant+.03+.94*near.x)*.125,(${site==='Library masonry'?'1.03':'4.03'}+.94*near.y)/12.));
      vec3 room=mix(back,front.rgb,front.a);
      float blind=step(.87,faceST.y)*.16;
      vec2 rim=min(faceST,1.-faceST);
      float reveal=1.-.32*(1.-smoothstep(.0,.06,min(rim.x,rim.y)));
      float lit=step(11.5,skin);
      diffuseColor.rgb*=reveal*(skin>10.5&&skin<11.5?.21:.46);
      totalEmissiveRadiance+=reveal*(room+blind)*(.072*(1.-terminalNight)+lit*terminalNight*vec3(1.42,1.01,.68));
    `;
    else if(clear)code=`
      float f=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);
      diffuseColor.a=clamp((skin>15.5?.41:.21)*(opacity/.29)+f*.52,0.,.84);
      totalEmissiveRadiance+=terminalNight*vec3(.092,.104,.106);
    `;
    else if(lamps||logo)code='totalEmissiveRadiance+=diffuseColor.rgb*('+ (logo?'.23+.36':'.65+1.7')+'*terminalNight);';
    else code=`
      vec3 N=abs(inverseTransformDirection(normal,viewMatrix));
      vec2 local=vec2(dot(stageP.xz,vec2(.882948,-.469472)),dot(stageP.xz,vec2(.469472,.882948)));
      vec2 p=N.y>.70?local:vec2(N.x>N.z?local.y:local.x,stageP.y);
      float grain=texture2D(detailBits,p*.58).r-.5;
      vec3 fleck=texture2D(detailBits,p*.12).rgb-.5;
      vec3 mottling=texture2D(detailBits,p*.027).rgb-.5;
      float range=1.-smoothstep(48.,130.,length(vViewPosition));
      float shade=1.;
      if(skin<1.5){
        vec2 board=p/vec2(2.44,1.22);
        float seam=max(groove(board.x,.0035),groove(board.y,.006));
        float streak=texture2D(detailBits,vec2(.18,.02)*p).g-.5;
        shade+=.26*grain+.16*fleck.r+.13*mottling.r+.08*streak-.26*seam;
        if(skin>.5){
          vec2 tie=(fract(board*2.)-.5)*vec2(1.22,.61);
          shade-=.38*(1.-smoothstep(.012,.023,length(tie)))*(1.-smoothstep(.005,.03,fwidth(p.x)));
        }
      }else if(skin<2.5){
        ${brickScan?'shade+=.13*mottling.r+.092*fleck.g;':`
        vec2 bond=p/vec2(.31,.105);
        bond.x+=mod(floor(bond.y),2.)*.5;
        float grout=max(groove(bond.y,.042),groove(bond.x,.015));
        float brick=textureLod(detailBits,floor(bond)/256.,0.).b-.5;
        shade+=(.22*brick+.43*grout)*(1.-smoothstep(.30,.79,fwidth(bond.y)))+.21*grain;
        `}
      }else if(skin<4.5){
        roughnessFactor=skin<3.5?.52:.42;metalnessFactor=.28;
        shade+=.07*fleck.g+.046*grain;
      }else if(skin<5.5){
        shade+=.35*(texture2D(detailBits,vec2(.04,.75)*p).g-.5)+.21*grain${street?'':'-.15*groove(p.y/.058,.024)'};
        roughnessFactor=.57;
      }else if(skin>6.5&&skin<7.5){
        shade+=.34*grain+.22*fleck.r+.10*mottling.r+.035*sin(local.x*1.2);
      }else if(skin>7.5&&skin<8.5){
        vec2 brick=p/vec2(.32,.16);
        brick.x+=mod(floor(brick.y),2.)*.5;
        float grout=max(groove(brick.y,.017),groove(brick.x,.009));
        shade+=.32*grain+.13*fleck.r-.42*grout+(.21*textureLod(detailBits,floor(brick)/256.,0.).r-.105)*(1.-smoothstep(.24,.72,fwidth(brick.y)));
        shade-=.28*groove(local.y/3.36,.0035);
      }else if(skin>8.5){
        shade+=.31*grain+.18*fleck.b+.10*mottling.r-.41*max(groove(local.y/3.6,.0017),groove(local.x/4.25,.0017));
      }
      diffuseColor.rgb*=mix(1.,max(.35,shade),range);
    `;

    // Alternating projecting headers on the white QMI corner. Their short
    // edge shadows fade before the repeat falls below a pixel on screen.
    if(site==='VBL10066'&&key==='wall')code+=`
      if(abs(skin-6.)<.1 || abs(skin-2.)<.1){
        vec2 course=p/vec2(.255,.098);
        course.x+=mod(floor(course.y),2.)*.5;
        vec2 uvBrick=fract(course);
        float grit=textureLod(detailBits,(floor(course)+.5)/256.,0.).r;
        float fine=1.-smoothstep(.26,.875,fwidth(course.y));
        float slot=step(.979,grit);
        float ties=mod(floor(course.y),10.)==1.&&mod(floor(course.x)+floor(course.y*.10)*3.,9.)==2.?1.:0.;
        float edge=max(groove(course.y,.047),groove(course.x,.017));
        float face=1.+.109*(grit-.5)-.167*edge;
        if(skin>5.5){
          float header=mod(floor(course.x)+floor(course.y*.5),2.);
          face+=header*(.083+.14*step(.76,uvBrick.y)-.36*step(uvBrick.y,.22)-.238*step(.855,uvBrick.x));
        }
        diffuseColor.rgb*=mix(1.,max(.16,face-.49*slot),fine)+.032*grain;
        diffuseColor.rgb*=1.-.79*ties*(1.-smoothstep(.81,1.52,fwidth(course.y)));
        totalEmissiveRadiance+=diffuseColor.rgb*.067*(1.-terminalNight);
        roughnessFactor=.89;
      }
    `;
    // Fine blue-grey running bond on the tall end wall of CHBE.
    if(site==='VBL10062'&&key==='wall')code+=`
      if(abs(skin-2.)<.1){
        vec2 course=p/vec2(.297,.102);
        course.x+=.5*mod(floor(course.y),2.);
        float joint=max(groove(course.y,.045),groove(course.x,.016));
        float tone=textureLod(detailBits,(floor(course)+.5)/256.,0.).r-.5;
        float fine=1.-smoothstep(.35,.83,fwidth(course.y));
        diffuseColor.rgb*=vec3(.967,.99,1.045)*(1.+(.32*tone+.265*joint)*fine);
        roughnessFactor=.82;
      }
    `;
    // Belkin's narrow, pale brick courses fade out at a distance.
    if(site==='VBL10315'&&key==='wall')code+=`
      if(abs(skin-6.)<.1){
        vec2 course=p/vec2(.236,.078);
        course.x+=.5*mod(floor(course.y),2.);
        float joint=max(groove(course.y,.042),groove(course.x,.016));
        float blockTone=textureLod(detailBits,floor(course)/256.,0.).r-.5;
        float fine=1.-smoothstep(.38,.85,fwidth(course.y));
        diffuseColor.rgb*=1.+(.055*blockTone-.104*joint)*fine+.074*grain+.049*fleck.r;
        totalEmissiveRadiance+=diffuseColor.rgb*(.081-.079*terminalNight);
        roughnessFactor=.86;
      }
    `;
    // The Choi garden uses natural boulders, not concrete panel joints.
    if(site==='VBL10338'&&key==='wall')code+=`
      if(skin<.5){
        float grainStone=texture2D(detailBits,p*1.9).g-.5;
        diffuseColor.rgb/=mix(1.,max(.35,shade),range);
        diffuseColor.rgb*=1.09+.65*grainStone+.44*grain+.32*fleck.r;
      }
      if(abs(skin-6.)<.1&&diffuseColor.r>.72){
        totalEmissiveRadiance+=diffuseColor.rgb*(.29-.23*terminalNight);
        roughnessFactor=.46;
      }
    `;
    code+=bindWalls(shader,scans,slots,site);
    if(street&&key==='wall'){
      code+=`
        // UV.y below zero marks a tread/riser joint. Give each joint a
        // tight penumbra without shadow decals or additional light passes.
        float joint=max(-faceST.y,0.);
        float soffit=step(.78,-inverseTransformDirection(nonPerturbedNormal,viewMatrix).y);
        diffuseColor.rgb*=1.-range*(.45*joint*joint*joint*joint+.24*soffit);
      `+porchWash(shader,fixtures);
      if(site==='VBL10284')code+=`
        float level=stageP.y-(local.x< -704.6?82.23:83.68);
        float ceiling=exp(-1.6*abs(mod(level,3.13)-2.48));
        float inside=smoothstep(-740.,-737.,local.x)*(1.-smoothstep(-673.,-670.,local.x));
        totalEmissiveRadiance+=terminalNight*diffuseColor.rgb*vec3(.49,.43,.35)*inside*ceiling;`;
      if(!globalThis.__ubcMobile)code+=`
        // Broader washes below parapets and at vertical returns complement
        // the short bevel pass. Leave trim and horizontal paving alone.
        if(skin<2.5&&N.y<.25&&range>0.){
          vec2 span=edges27.xy+edges27.zw;
          float face=range*smoothstep(1.1,2.8,min(span.x,span.y));
          vec2 runoff=texture2D(detailBits,p*vec2(.067,.003)).gb;
          float stain=smoothstep(.39,.87,runoff.y+.31*fleck.g+.37*(runoff.x-.5));
          float eave=1.-smoothstep(.025,.32+1.31*stain,edges27.w);
          float corner=1.-smoothstep(0.,.23+.29*stain,min(edges27.x,edges27.z));
          float grade=1.-smoothstep(.04,.47+.52*stain,stageP.y-faceST.x+.09*fleck.r);
          float patina=.19*corner+eave*(.21+.19*stain)+.053*stain;
          diffuseColor.rgb*=1.+face*(.13*mottling.b-patina*vec3(.91,.97,1.)-grade*vec3(.34,.31,.37));
          roughnessFactor=min(.99,roughnessFactor+face*(.056*stain+.062*eave+.05*grade));
        }
        if(skin>4.5&&skin<5.5){
          float plank=p.y/.16;
          float grainBand=textureLod(detailBits,vec2(.25,floor(plank)/256.),0.).g;
          diffuseColor.rgb*=1.+range*((grainBand-.5)*.2-.22*groove(plank,.014));
        }
        if(skin>2.5&&skin<4.5){
          float broad=smoothstep(.44,1.2,min(edges27.x+edges27.z,edges27.y+edges27.w));
          float streak=texture2D(detailBits,p*vec2(.27,.018)).g-.5;
          diffuseColor.rgb*=1.+broad*range*(.19*streak+.085*mottling.r-.13*groove(p.x/.61,.004));
          roughnessFactor+=broad*(.13+.12*streak);
        }
      `;
    }
    // Baked falloffs for the natatorium luminaires. Their diffuse spill is
    // restricted to the inside of the folded shell, including the soffit.
    if(site==='VBL10227'&&pane)
      code+='if(skin>11.5)totalEmissiveRadiance+=vec3(.52,.29,.072)*(1.-terminalNight)*(.31+.71*room.r);';
    if(site==='Engineering'&&key==='wall')code+=`
      if(abs(skin-6.)<.25){
        float sand=texture2D(detailBits,p*2.4).g-.5;
        diffuseColor.rgb*=.95+.61*sand+.29*grain+.14*mottling.g;
        totalEmissiveRadiance+=diffuseColor.rgb*.083;
      }
    `;
    if(site==='VBL10051'&&key==='wall')code+=`
      vec2 d=stageP.xz+vec2(476.175,13.675);
      vec2 uv=vec2(dot(d,vec2(.6986,.7157)),dot(d,vec2(-.7157,.6986)));
      float lift=(1.-smoothstep(2.7,6.7,length((uv-vec2(1.3,0.))*vec2(.77,1.))))*terminalNight;
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.24,1.19,.99)*lift;
    `;
    if(site==='VBL10065'&&key==='wall')code+=`
      float glow=1.-smoothstep(118.,137.,local.y);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.94,.74,.37)*glow*(.09+.61*terminalNight);
    `;
    if(site==='VBL10256'&&clear)code+=`
      float h=smoothstep(90.3,103.,stageP.y);
      diffuseColor.a+=.23*(1.-terminalNight);
      totalEmissiveRadiance+=vec3(.18,.32,.54)*h*(1.-terminalNight);
      totalEmissiveRadiance+=vec3(.3,.16,.031)*terminalNight;
    `;
    if(site==='VBL10071'&&key==='wall')code+=`
      float hall=smoothstep(-69.,-63.,local.x)*(1.-smoothstep(-21.,-15.,local.y));
      float wash=.42+.58*smoothstep(91.,98.,stageP.y);
      vec3 lamp=mix(vec3(.60,.95,1.04),vec3(1.,.74,.44),wash);
      float uplight=1.-smoothstep(94.,102.,stageP.y);
      float soffit=1.-smoothstep(-.98,-.02,inverseTransformDirection(normal,viewMatrix).y);
      totalEmissiveRadiance+=diffuseColor.rgb*lamp*hall*(.075+terminalNight*1.58)*
        (.24+.76*max(uplight,soffit));
    `;
    if(site==='VBL10071'&&clear)code+=`
      float wash=smoothstep(91.,98.,stageP.y);
      totalEmissiveRadiance+=terminalNight*mix(vec3(.14,.47,.49),vec3(.94,.56,.28),wash);
    `;
    if(site==='VBL10354'&&key==='wall')code+=`
      if(skin>7.5){
        // Below the canopy the glass softens the shadow. The pools of
        // light repeat at the actual longitudinal bay spacing.
        vec2 a=vec2(mod(local.x-76.25+3.325,6.65)-3.325,local.y-33.1);
        vec2 b=vec2(mod(local.x+38.+3.375,6.75)-3.375,local.y+4.95);
        vec2 c=vec2(mod(local.y+7.6+3.25,6.5)-3.25,local.x-28.1);
        float da=length(a)+max(0.,max(-30.-local.x,local.x-76.25));
        float db=length(b)+max(0.,max(-38.-local.x,local.x-16.));
        float dc=length(c)+max(0.,local.y+7.6);
        float post=min(da,min(db,dc));
        float columnShade=1.-smoothstep(1.,6.4,post);
        float pool=1.-smoothstep(.7,6.8,min(length(vec2(a.x,abs(a.y)-2.6)),
          min(length(b-vec2(0.,3.)),length(c-vec2(0.,3.)))));
        float spill=1.-smoothstep(0.,12.,abs(local.y-15.));
        diffuseColor.rgb*=1.-.32*columnShade-.57*(1.-smoothstep(.18,1.48,post));
        totalEmissiveRadiance+=terminalNight*diffuseColor.rgb*vec3(1.,.63,.32)*
          (.18+.53*pool+.25*columnShade+.13*spill);
      }
    `;
    if(site==='VBL10407'&&key==='wall'){
      shader.uniforms.firPattern={value:firPattern()};
      shader.fragmentShader='uniform sampler2D firPattern;\n'+shader.fragmentShader;
      code+=`
        if(skin>16.5){
          // Shade by the centre of each paver. This artwork remains in place
          // while the scene's directional shadows rotate through the day.
          vec2 grid=vec2((local.x+236.)/.208,(57.5-local.y)*6.);
          float odd=mod(floor(grid.y),2.);
          grid.x+=.5*odd;
          vec2 ij=floor(grid);
          vec2 at=(ij+vec2(.5-.5*odd+80.,.5))/vec2(160.,600.);
          float ink=(at.x<0.||at.y<0.||at.x>=1.||at.y>=1.)?0.:texture2D(firPattern,at).r*255.;
          float stone=textureLod(detailBits,(ij+.5)/256.,0.).g-.5;
          float gaps=max(groove(grid.x,.011),groove(grid.y,.015));
          float band=smoothstep(-246.4,-246.,local.x)*(1.-smoothstep(-235.,-234.5,local.x));
          float edges=1.-.12*groove(local.y/5.,.0019)-.08*groove(local.x/6.25,.0014);
          // Three cool greys. Small, stable variations are keyed to the actual block,
          // so the outline survives camera motion and the grooves fade at distance.
          float base=ink>1.5?.109:ink>.5?.391:1.;
          vec2 r=abs(fract(grid)-.5);
          float bevel=(1.-smoothstep(.018,.065,.5-max(r.x,r.y)))*(1.-smoothstep(.04,.34,fwidth(grid.y)));
          float pore=texture2D(detailBits,local*.876).r-.5;
          base*=1.+range*(.14*pore+.054*bevel);
          if(skin>17.5){
            base=.82+.30*groove((abs(local.x+258.)-5.54)*.125,.006)
              +.32*groove((abs(local.y-1.4)-12.)*.036,.002);
          }
          float edge=1.-exp(-max(0.,(-local.x-189.))*.12);
          float arcade=step(-37.,local.y)*step(local.y,56.)*(1.-edge);
          float sheltered=smoothstep(-154.,-148.,local.x)*(1.-smoothstep(-139.,-135.,local.x));
          float soffit=sheltered*(1.-smoothstep(.4,6.7,abs(mod(local.y+3.9,8.)-4.)));
          float bleed=exp(-.058*abs(63.-local.y));
          float under=(1.-smoothstep(0.,4.,max(abs(local.x+148.6)-11.5,abs(local.y-73.5)-12.)));
          float pool=exp(-.057*dot(local-vec2(-148.6,82.),local-vec2(-148.6,82.)));
          diffuseColor.rgb=mix(vec3(.61,.573,.516),vec3(.461,.501,.54),1.-step(ink,.45))*max(.088,base-.032*band)*
             (edges+range*(stone*.23+grain*.43+fleck.g*.16-gaps*.49))*(1.-.34*arcade-.34*under);
          vec2 point=vec2(local.x+255.3,mod(local.y+17.,30.5)-15.25);
          float hardEdge=1.-smoothstep(.65,1.31,length(point));
          diffuseColor.rgb*=1.-.23*hardEdge;
          float pathGlow=exp(-abs(local.x+264.)*1.88)*(1.-smoothstep(10.,14.,abs(abs(local.y-5.)-30.)));
          totalEmissiveRadiance+=terminalNight*vec3(1.,.62,.26)*pathGlow*.33;
          float light=1.-smoothstep(2.,16.,length(point));
          totalEmissiveRadiance+=terminalNight*diffuseColor.rgb*
             (vec3(1.,.67,.37)*(.055+.46*light+.32*bleed+.35*arcade+.35*soffit)+
              vec3(.90,.88,.81)*(.58*under+.27*pool));
        }else if(local.x> -162.&&local.x< -136.&&local.y>45.&&local.y<86.){
          float falloff=length(vec3(local-vec2(-148.62,83.),stageP.y-88.62));
          totalEmissiveRadiance+=terminalNight*vec3(.63,.73,.95)*(1.-smoothstep(0.,2.15,falloff));
          float rise=1.-smoothstep(93.8,96.,stageP.y);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.93,.80)*rise*(.046+1.09*terminalNight);
        }
      `;
    }
    if(site==='VBL10051'&&key==='wall')code+=`
      float coachSpill=1.-smoothstep(3.2,7.,length(stageP.xz-vec2(-476.175,-13.675)));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.89,1.,.81)*coachSpill*terminalNight*.82;
    `;
    if(site==='VBL10282'&&clear)code+=`
      diffuseColor.a*=1.41;
      totalEmissiveRadiance+=vec3(.92,.38,.045)*terminalNight;
    `;
    if(site==='VBL10235'&&clear)code+=`
      diffuseColor.a=clamp(diffuseColor.a*1.68,0.,.71);
    `;
    // Local bounce on the closest soffit, pillars and porch paving. Bind
    // the same world-space fixtures to the measured terrain as the mesh.
    if(key==='wall'&&porchLights[site]){
      const lamps=porchLights[site].map(([x,z,h,r])=>'vec4('+[x,h,z,1/(r*r)].map(v=>v.toFixed(6)).join(',')+')');
      code+='float wash=0.;\n'+lamps.map(l=>' {vec4 fixture='+l+';vec3 q=vec3(local.x,stageP.y,local.y)-fixture.xyz;float c=max(0.,1.-dot(q,q)*fixture.w);wash+=c*c;}').join('\n')+
        'totalEmissiveRadiance+=terminalNight*diffuseColor.rgb*vec3(.88,.57,.282)*min(1.24,wash);';
    }
    if(site==='Library masonry'&&key==='wall')code+=`
      // Work in local survey metres, keeping small recessed joints at the
      // same phase across the stone stacks, parapet and iron lamp housings.
      if(local.x> -349. && local.x< -313.4 && abs(local.y+172.72)<16.8){
        vec3 gate=vec3(local.x+331.803,stageP.y-88.795,local.y+172.717);
        float wing=smoothstep(6.86,7.85,abs(gate.z));
        if(skin<.5&&N.y<.7){
          vec2 cell=vec2((N.z>N.x?gate.x:gate.z)/.94,gate.y/.285);
          cell.x+=.5*mod(floor(cell.y),2.);
          float crack=max(groove(cell.x,.009),groove(cell.y,.012));
          float grit=texture2D(detailBits,p*.592).b-.5;
          float streak=texture2D(detailBits,p*vec2(.091,.006)).g-.5;
          float course=textureLod(detailBits,(floor(cell)+.5)/256.,0.).r;
          float soot=1.-smoothstep(.2,1.9,gate.y+.39*streak);
          float iron=exp(-.91*abs(abs(gate.z)-3.29))*(1.-smoothstep(3.,4.2,gate.y));
          diffuseColor.rgb*=.823+.269*course+.411*grit+.127*streak-.273*crack-.21*soot-.21*iron;
        }
        // West-facing stone is in shade under the main campus sun. Add
        // reflected daylight from the broad forecourt, less inside reveals.
        if(skin<1.5 && N.y<.65){
          float plazaLight=.33+.67*smoothstep(-2.46,.96,gate.y);
          float backWall=step(2.41,gate.x)*(.4+.6*smoothstep(12.6,19.,gate.y));
          float bounce=max(.28,mix(1.,.62,backWall))*(N.z>N.x?.46:1.);
          float wingEdge=1.-smoothstep(2.62,3.51,abs(abs(gate.z)-10.44));
          float shadeBay=(1.-smoothstep(-1.43,-.67,gate.x))+.35*(1.-wingEdge);
          if(abs(gate.x+.86)<.29&&abs(gate.z)>4.6&&gate.y<11.22)bounce*=.57+.38*shadeBay;
          totalEmissiveRadiance+=(1.-terminalNight)*bounce*plazaLight*vec3(.176,.172,.165)*diffuseColor.rgb;
        }
        float aperture=1.-smoothstep(.5,2.,abs(gate.z));
        float port=aperture*(1.-smoothstep(1.88,3.3,gate.y))*smoothstep(-.2,1.4,gate.x);
        float flood=smoothstep(-4.,1.,gate.y)*(1.-smoothstep(1.2,14.9,gate.y))*(.51+.49*wing)+.44*smoothstep(8.,17.,gate.y);
        totalEmissiveRadiance+=terminalNight*diffuseColor.rgb*(vec3(.22,.26,.32)*flood+vec3(.83,.42,.163)*port);
      }else if(stageP.y>89.294 && stageP.y<92.88 && local.x> -321.35 && local.x< -295.46 &&
        local.y> -152.23 && local.y< -117.61 && (local.x< -313.55 || local.y> -128.04)){
        // The southwest reading room has its own shelves and windows.
        // Bake the bounce into this batch so it needs no extra shadow maps.
        bool west=local.y< -128.04;
        float column=west?local.y:local.x;
        float h=stageP.y-89.29;
        float shelf=west?abs(local.x+314.53):abs(local.y+127.46);
        if(shelf<.35 && abs(skin-6.)<.1 && h<2.73){
          float row=(h-.16)/.362;
          float t=column*(17.+mod(floor(row),4.))+.37*floor(row);
          float grain=fract(52.982*fract(.06711*floor(t)+.00583*floor(row)));
          float rim=min(fract(t),1.-fract(t));
          float resolve=1.-smoothstep(.2,.94,fwidth(t));
          vec3 cloth=mix(diffuseColor.rgb,diffuseColor.brg,step(.55,grain)*.58)*(.53+grain*.77);
          float label=step(.13,grain)*(1.-smoothstep(.041,.067,abs(fract(row)-.18-.047*grain)));
          float band=1.-smoothstep(.013,.032,abs(fract(row)-.472-.13*grain));
          cloth=mix(cloth,vec3(.83,.71,.49),.76*label+.5*band*step(.41,grain));
          cloth*=.54+.56*smoothstep(.018,.17,rim);
          diffuseColor.rgb=mix(diffuseColor.rgb,cloth,resolve);
          if(N.y>.7)diffuseColor.rgb=vec3(.65,.56,.42);
        }
        float desk=west?abs(local.x+318.12):abs(local.y+122.04);
        float span=west?min(min(abs(column+148.6),abs(column+140.08)),min(abs(column+132.62),abs(column+125.05))):
          min(abs(column+313.48),min(abs(column+306.42),abs(column+298.57)));
        float pool=(1.-smoothstep(.12,2.7,desk))*(1.-smoothstep(1.4,3.6,span));
        float stacks=(1.-smoothstep(.2,1.65,shelf))*(.28+.72*smoothstep(.0,3.04,h));
        float falloff=.29+.42*stacks+pool*(.19+.32*(1.-smoothstep(.13,.96,abs(h-.8))));
        if(h<.05)falloff*=1.-.61*pool*(1.-smoothstep(1.46,1.86,span));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.876,.70)*falloff*(1.+.36*terminalNight);
      }else if(local.x< -478.&&stageP.y<95.){
        float pool=exp(-.174*abs(stageP.y-93.8))*(1.-smoothstep(2.7,26.6,abs(local.y+172.48)));
        totalEmissiveRadiance+=vec3(.109,.092,.076)*terminalNight*pool*diffuseColor.rgb;
      }
    `;
    if(site==='Library masonry'&&pane)code+=`
      // A little extra light from the public entry and the reading rooms.
      vec2 xz=vec2(dot(stageP.xz,vec2(.882948,-.469472)),dot(stageP.xz,vec2(.469472,.882948)));
      float entry=1.-smoothstep(2.9,4.13,abs(xz.y+172.48));
      if(xz.x > -278.){
        // East Mall reflections run continuously across adjacent panes.
        float sky=smoothstep(.0,.53,-ray.y);
        float ripples=texture2D(detailBits,vec2(xz.y*.010,stageP.y*.021)).r;
        float band=smoothstep(.0,.16,abs(fract((stageP.y-87.25)/4.21)-.5));
        diffuseColor.rgb*=2.16;
        totalEmissiveRadiance=mix(vec3(.025,.072,.105),vec3(.15,.235,.315),sky*.81+.19*ripples)*(1.-terminalNight)
          +terminalNight*(vec3(.02,.046,.08)+room*vec3(.54,.37,.18)*band*(.18+.32*entry+.95*lit));
      }else if(xz.x> -340.&&xz.x< -320.&&abs(xz.y+172.716)<16.3&&stageP.y>98.54){
        float lightLevel=abs(xz.y+172.716)<2.1?1.:.57;
        vec3 interior=lightLevel*vec3(1.26,.746,.262)*(.76+.31*room.r);
        totalEmissiveRadiance=mix(totalEmissiveRadiance,interior,terminalNight);
      }else totalEmissiveRadiance+=terminalNight*entry*room*vec3(.88,.491,.173);
    `;
    if(site==='Library masonry'&&clear)code+=`
      diffuseColor.a=clamp(diffuseColor.a*1.31,.20,.84);
      totalEmissiveRadiance+=vec3(.009,.023,.053)*(1.-terminalNight);
      vec2 xz=vec2(dot(stageP.xz,vec2(.882948,-.469472)),dot(stageP.xz,vec2(.469472,.882948)));
      if(stageP.y>89.29 && stageP.y<92.54 && xz.x> -322.4 && xz.x< -295.4 && xz.y> -152.3 && xz.y< -116.55){
        diffuseColor.a=.103+.436*f;
        totalEmissiveRadiance*=.45;
      }else if(stageP.y>89.32&&stageP.y<90.4){diffuseColor.a=mix(.195,.15,terminalNight);totalEmissiveRadiance*=.045;}
    `;
    if(site==='South Promenade'&&key==='wall')code+=pavementShader(shader);
    if(key==='wall'&&(skins.has(8)||site==='South Promenade')){
      shader.fragmentShader=stoneWear+shader.fragmentShader;
      code+=weatherPlaza(site==='South Promenade');
    }
    if(site==='VBL10086'&&key==='wall')code+=`
      if(local.x> -418.5&&local.x< -402.&&local.y>280.&&local.y<336.){
        vec2 shaft=vec2(local.x+404.87,mod(local.y-284.66+3.253,6.506)-3.253);
        float toe=exp(-.28*dot(shaft,shaft))*(1.-smoothstep(96.7,97.3,stageP.y));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.86,.71,.47)*terminalNight*toe;
        float spill=exp(-.16*abs(stageP.y-97.))*(1.-smoothstep(12.,22.,abs(local.y-300.)));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.36,.33,.22)*terminalNight*spill;
        if(skin>5.5&&skin<6.5&&stageP.y>94.8&&stageP.y<100.&&local.x> -416.&&local.x< -407.&&local.y>284.&&local.y<314.)
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.81,.54)*(.12+1.19*terminalNight);
      }`;
    if(site==='VBL10067'&&key==='wall')code+=`
      float porch=1.-smoothstep(0.,4.,max(abs(local.x+480.5)-3.5,abs(local.y-16.)-26.));
      float bounce=exp(-.56*abs(stageP.y-95.6));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.84,.47)*porch*bounce*(.13+1.39*terminalNight);`;
    if(warm){
      if(key==='wall')code+=`
        if(skin>4.5&&skin<5.5)
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.76,.51)*(.16+terminalNight*.92);
      `;
      if(clear)code+=`
        totalEmissiveRadiance+=terminalNight*vec3(.27,.143,.06);
        diffuseColor.a*=.84;
      `;
    }
    if(key==='wall'){
      Object.assign(shader.uniforms,{snowLevel,wetLevel});
      shader.fragmentShader='uniform float snowLevel,wetLevel;\n'+shader.fragmentShader;
      code+=`
      if(snowLevel+wetLevel>.002){
        float facingUp=smoothstep(.78,.98,abs(inverseTransformDirection(normal,viewMatrix).y));
        float wetSurface=facingUp*wetLevel;
        diffuseColor.rgb*=1.-.26*wetSurface;
        roughnessFactor=mix(roughnessFactor,.28,.79*wetSurface);
        float coating=snowLevel*facingUp;
        if(coating>.001){
          float patch26=textureLod(detailBits,stageP.xz*.044,0.).g;
          float powder=clamp(coating*(.68+.59*patch26),0.,.95);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.87,.93),powder);
          roughnessFactor=mix(roughnessFactor,.91,powder);
        }
      }`;
    }
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',code+'\n#include <lights_physical_fragment>');
  };
  if(pane&&['VBL10082','VBL10066','VBL10107','VBL10330'].includes(site)){
    m.defines.EAST_RESEARCH=1;
    const distinct=m.customProgramCacheKey()+'-east-research';
    m.customProgramCacheKey=()=>distinct;
  }
  if(pane||clear||pond)reflectiveGlass(m,pond?'1.16':clear?'.93':entrances.has(site)?'.76':'1.09');
  // Street window shaders also use these edge measurements to divide
  // rooms. Only opaque walls can drop the four-component bevel attribute.
  return cladMaterial(m,pane?'window':key==='wall'&&!globalThis.__ubcMobile?'mixed':null);
}

// Builders append many small quads. Keep temporary streams in typed arrays
// so growth does not box every coordinate or promote large JS arrays to doubles.
const vertexStreams=[['p',3],['c',3],['uv',2],['type',1]];
function reserveVertices(batch,required){
  if(batch.type.length>=required)return;
  const capacity=Math.max(64,batch.type.length*2,required);
  for(const [key,size] of vertexStreams){
    if(!batch[key])continue;
    const next=new Float32Array(capacity*size);
    next.set(batch[key]);batch[key]=next;
  }
}

// Each face owns a contiguous run of vertices. Most are quads, so only
// record the exceptions and emit one exact-size index stream on install.
function faceIndices(batch){
  const {count,indexCount,exceptions}=batch;
  // WebGL2 reserves the all-ones index for primitive restart.
  const Index=count>65535?Uint32Array:Uint16Array;
  const data=new Index(indexCount);
  for(let n=0,i=0,t=0;i<indexCount;){
    data[i++]=n;data[i++]=n+1;data[i++]=n+2;
    if(n===exceptions[t]){
      n+=exceptions[t+1];t+=2;
    }else{
      data[i++]=n;data[i++]=n+2;data[i++]=n+3;
      n+=4;
    }
  }
  return new T.BufferAttribute(data,1);
}

// Exchange batches have indexed, non-morphing Float32 positions. Accumulate
// each triangle in index order, rounding after each add just like Three.js.
// Combine the bounds scan with normalization to avoid extra vertex walks.
function finishShape(geometry){
  const p=geometry.attributes.position.array,idx=geometry.index.array;
  const n=new Float32Array(p.length);
  for(let k=0;k<idx.length;k+=3){
    const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2];
    const cx=p[c]-p[b],cy=p[c+1]-p[b+1],cz=p[c+2]-p[b+2];
    const ax=p[a]-p[b],ay=p[a+1]-p[b+1],az=p[a+2]-p[b+2];
    const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax;
    n[a]+=x;n[a+1]+=y;n[a+2]+=z;
    n[b]+=x;n[b+1]+=y;n[b+2]+=z;
    n[c]+=x;n[c+1]+=y;n[c+2]+=z;
  }
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(let i=0;i<p.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2];
    const inv=1/(Math.sqrt(x*x+y*y+z*z)||1);
    n[i]=x*inv;n[i+1]=y*inv;n[i+2]=z*inv;
    x0=Math.min(x0,p[i]);y0=Math.min(y0,p[i+1]);z0=Math.min(z0,p[i+2]);
    x1=Math.max(x1,p[i]);y1=Math.max(y1,p[i+1]);z1=Math.max(z1,p[i+2]);
  }
  const normals=new T.BufferAttribute(n,3);
  normals.needsUpdate=true;
  geometry.setAttribute('normal',normals);
  const center=new T.Vector3();
  if(p.length)center.set((x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5);
  let maxSq=0;
  for(let i=0;i<p.length;i+=3){
    const x=center.x-p[i],y=center.y-p[i+1],z=center.z-p[i+2];
    maxSq=Math.max(maxSq,x*x+y*y+z*z);
  }
  geometry.boundingSphere=new T.Sphere(center,Math.sqrt(maxSq));
  if(p.length)geometry.boundingBox=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1));
}

export function exchangeBuilder(scene,building){
  const batches=new Map(),colors=new Map(),signs=[],skins=new Set();
  const street=streetSite(building[6]),fixtures=[];
  let tag=null;
  const handheld=!!globalThis.__ubcMobile;
  let hidden=false;
  function face(points,col,finish='stone',st=null){
    const type=types.indexOf(finish);
    if(type===-1)throw Error('Missing surface '+finish);
    if(!handheld&&street&&type<=2&&!st)st=wallGradeUV(points,ground);
    if(finish==='boxwood')st=leafUV(points);
    if(finish==='gardenTile'||finish==='courtTile')st=tileUV(points,finish==='courtTile');
    const key=finish==='gardenTile'||finish==='courtTile'||finish==='boxwood'?finish:type===20?'maple':type===19?'pond':type<10||type>=17?'wall':type<13?'window':type===14?'light':type===15?'sign':'clear';
    if(key==='wall')skins.add(type);
    const id=key+(hidden?'-small':'')+(tag?'-phenology':'');
    let b=batches.get(id);
    if(!b){
      // Opaque walls use a world-space projection. Only street steps
      // still use authored UVs for their tread/riser joints on phones.
      const uv=handheld&&key==='wall'&&!street?null:[];
      b={key,hidden,count:0,p:[],c:[],uv,type:[],indexCount:0,exceptions:[],rooms:[]};
      batches.set(id,b);
    }
    const n=b.count;
    b.count+=points.length;
    if(tag){
      const ranges=b.ranges??=[],prior=ranges.at(-1)
      if(prior?.tag===tag)prior.end=b.count
      else ranges.push({start:n,end:b.count,tag})
    }
    reserveVertices(b,b.count);
    const room=street&&key==='window'&&roomLayout(points,building[6],finish);
    let rgb=colors.get(col);
    if(!rgb){rgb=new T.Color(col);colors.set(col,rgb)}
    for(let j=0;j<points.length;j++){
      const p=points[j],i=n+j,q=3*i;
      b.p[q]=p[0];b.p[q+1]=p[1];b.p[q+2]=p[2];
      b.c[q]=rgb.r;b.c[q+1]=rgb.g;b.c[q+2]=rgb.b;
      if(room)b.rooms.push(...room);
      b.type[i]=type;
      if(b.uv){
        b.uv[2*i]=st?.[2*j]??+(j===1||j===2);
        b.uv[2*i+1]=st?.[2*j+1]??+(j>1);
      }
    }
    b.indexCount+=points.length===4?6:3;
    if(points.length!==4)b.exceptions.push(n,points.length);
  }
  function block(center,x,y,z,col,kind,faceMask=7){
    if(!faceMask)return;
    const corners=[];
    for(let i=0;i<8;i++){
      const u=i&1?.5:-.5,v=i&2?.5:-.5,w=i&4?.5:-.5;
      corners.push([center[0]+x[0]*u+y[0]*v+z[0]*w,
        center[1]+x[1]*u+y[1]*v+z[1]*w,center[2]+x[2]*u+y[2]*v+z[2]*w]);
    }
    const [a,b,c,d,e,f,g,h]=corners;
    if(faceMask&4){face([e,f,h,g],col,kind);face([b,a,c,d],col,kind)}
    if(faceMask&1){face([f,b,d,h],col,kind);face([a,e,g,c],col,kind)}
    if(faceMask&2){face([g,h,d,c],col,kind);face([a,b,f,e],col,kind)}
  }
  function box(p,[w,h,d],col,kind='stone',yaw=0){
    if(street&&kind==='light'&&fixtures.length<12&&building[6]!=='VBL10284'&&w>.35&&w<4)
      fixtures.push([...p,1/((w>1?5.1:4.35)**2)]);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    hidden=Math.max(w,h,d)<1.7||Math.max(w*h,w*d,d*h)<.20;
    block(p,[w*c,0,-w*s],[0,h,0],[d*s,0,d*c],col,kind,handheld?mobileBoxFaces(w,h,d,kind):7);hidden=false;
  }
  function beam(a,b,w,d,col,kind='steel'){
    const y=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    if(y.lengthSq()<1e-10)return;
    const x=new T.Vector3(-y.z,0,y.x);if(x.lengthSq()<1e-10)x.set(1,0,0);
    x.normalize().multiplyScalar(w);
    const z=new T.Vector3().crossVectors(x,y).normalize().multiplyScalar(d);
    hidden=y.length()*Math.max(w,d)<.4;
    block(a.map((t,i)=>(t+b[i])*.5),x.toArray(),y.toArray(),z.toArray(),col,kind,handheld?mobileBoxFaces(w,y.length(),d,kind):7);hidden=false;
  }
  function sign(text,p,width,height,yaw,fg='#fff',bg='#152c4c'){
    signs.push({text,p,width,height,yaw,fg,bg});
  }
  function install(){
    let labels;
    if(signs.length){
      const canvas=document.createElement('canvas');
      const atlas=signAtlas(signs.length,globalThis.__ubcMobile);
      canvas.width=atlas.width;canvas.height=atlas.height;
      const ctx=canvas.getContext('2d');
      ctx.scale(atlas.scale,atlas.scale);
      ctx.textBaseline='middle';ctx.textAlign='center';
      signs.forEach(({text,p,width,height,yaw,fg,bg},j)=>{
        const {x,y,u,v,U,V}=atlas.tile(j);
        ctx.fillStyle=bg;ctx.fillRect(x,y,512,112);ctx.fillStyle=fg;
        ctx.font='bold '+Math.min(86,688/Math.max(1,width/height))+'px Arial';
        ctx.fillText(text,x+256,y+58,478);
        const pt=(u,v)=>[p[0]+u*width*Math.cos(yaw),p[1]+v*height,p[2]-u*width*Math.sin(yaw)];
        face([pt(-.5,-.5),pt(.5,-.5),pt(.5,.5),pt(-.5,.5)],'#fff','sign',[u,v,U,v,U,V,u,V]);
      });
      labels=new T.CanvasTexture(canvas);labels.colorSpace=T.SRGBColorSpace;labels.anisotropy=4;
    }
    // Folding a few transoms, handles or lamp housings into an existing
    // opaque batch costs less than another colour and shadow submission.
    // Keep larger trim populations independently streamable.
    if(street)for(const key of ['wall','window','light']){
      const main=batches.get(key),trim=batches.get(key+'-small');
      if(!main||!trim||trim.indexCount>300*3)continue;
      const offset=main.count;
      main.count+=trim.count;
      reserveVertices(main,main.count);
      for(const [key,size] of vertexStreams){
        if(!main[key])continue;
        main[key].set(trim[key].subarray(0,trim.count*size),offset*size);
      }
      main.rooms.push(...trim.rooms);
      main.indexCount+=trim.indexCount;
      for(let i=0;i<trim.exceptions.length;i+=2)main.exceptions.push(offset+trim.exceptions[i],trim.exceptions[i+1]);
      batches.delete(key+'-small');
    }
    const meshes=[],shared=new Map();
    for(const [id,b] of batches){
      const geometry=new T.BufferGeometry();
      // The mobile packer reads these temporary streams immediately. Avoid
      // a second full-size Float32 copy before compacting each attribute.
      const attr=(k,a,sz)=>{
        const view=a.subarray(0,b.count*sz);
        // Position and fractional UVs (atlas labels, leaves and paving)
        // remain full precision. Don't retain capacity beyond their end.
        const temporary=handheld&&k!=='position'&&(k!=='uv'||b.key==='wall'||b.key==='window');
        geometry.setAttribute(k,temporary||view.length===a.length?new T.BufferAttribute(view,sz):new T.Float32BufferAttribute(view,sz));
      };
      attr('position',b.p,3);attr('color',b.c,3);
      if(b.uv)attr('uv',b.uv,2);
      attr('finishType',b.type,1);
      if(b.rooms.length)geometry.setAttribute('roomData',new T.Float32BufferAttribute(b.rooms,2));
      geometry.setIndex(faceIndices(b));finishShape(geometry);
      if(b.key==='window'||(!handheld&&b.key==='wall'))measureEdges(geometry);
      if(handheld)compactMobileAttributes(geometry,b.key);
      batches.delete(id);
      if(!shared.has(b.key))shared.set(b.key,finish(b.key,labels,building[6],skins,fixtures));
      if(b.ranges)bindBed(geometry,b.ranges);
      const mesh=new T.Mesh(geometry,shared.get(b.key));
      // Facade vertices are baked in campus coordinates.
      mesh.matrixAutoUpdate=false;mesh.userData.campusStatic=true;
      mesh.name=building[6]+'/'+id;mesh.receiveShadow=true;
      mesh.userData.sharedFoliage=b.key==='maple'||b.key==='boxwood';
      mesh.castShadow=building[6]!=='South Promenade'&&(b.key==='wall'||b.key==='window'||b.key==='maple'||b.key==='boxwood');
      if(b.key==='maple')mesh.customDepthMaterial=mapleDepth??=new T.MeshDepthMaterial({
        depthPacking:T.RGBADepthPacking,map:mesh.material.map,alphaTest:.5,side:T.DoubleSide
      });
      mesh.userData.noAutoCast=!mesh.castShadow;
      meshes.push([mesh,b.hidden]);scene.add(mesh);if(b.hidden)stageTrim(mesh);
    }
    for(const [mesh] of meshes)if(mesh.name.endsWith('/pond'))reflectHall(mesh,meshes,night);
    // Stream small print and glass canopies with the trim. Keep full-height
    // curtain walls, shells and lit window panels visible on the skyline.
    for(const [mesh,small] of meshes){
      if(small)continue;
      if(mesh.name.endsWith('/sign'))stageTrim(mesh);
      if(mesh.name.endsWith('/clear')){
        const {min,max}=mesh.geometry.boundingBox;
        if(max.y-min.y<4)stageTrim(mesh);
      }
    }
  }
  return {cycle:(...args)=>{tag=args.length?args:null},box,quad:face,tri:face,beam,sign,install,ground,base:foundation(building).base};
}
