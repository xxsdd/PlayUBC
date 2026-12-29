import * as T from 'three';
import {fitPhoneTexture} from './phone-textures.js';
import {materialScan} from './scan-materials.js';
import {reliefBatch} from './frontage29.js';
import {exchangeBuilding,buchananBuilding,libraryBuilding,mainMallBuilding} from './simulation.js';
import {photoBuilding} from './thunderbird-buildings.js';
import {surveyedShell} from './survey-shells.js';
import {survey,surveyStyle,bayLayout,bayCount,roofFixtures} from './building-survey.js';
import {world,ground,bounds,openCanopy,inside} from './simulation.js';
import {junctionNight} from './junction-art.js';
import profiles from './building-profiles.json';
import responseURI from './campus-window-response.png';
import {entranceAccess} from './campus-road-detail.js';
import {foundation,doorGrade} from './building-foundations.js';
import {reflectiveGlass} from './glass-reflections.js';
import {roomAtlas,surfaceNoise} from './campus-rooms.js';
import wall0 from './bay-0.jpg';import wall1 from './bay-1.jpg';import wall2 from './bay-2.jpg';
import wall3 from './bay-3.jpg';import wall4 from './bay-4.jpg';import wall5 from './bay-5.jpg';
import em0 from './bay-glow-0.jpg';import em1 from './bay-glow-1.jpg';import em2 from './bay-glow-2.jpg';
import em3 from './bay-glow-3.jpg';import em4 from './bay-glow-4.jpg';import em5 from './bay-glow-5.jpg';
const walls=[wall0,wall1,wall2,wall3,wall4,wall5],lights=[em0,em1,em2,em3,em4,em5];
export function family(name,usage,variant,id,look){
  const p=profiles[id]??{};
  if(/^(Sumac|Cascara) House$/.test(name))return 1;
  if(name==='Gardenia House')return 4;
  if(name.startsWith('Ponderosa Commons'))return 2;
  if(/parkade|parking/i.test(name+' '+usage))return 0;
  const seen=surveyStyle(look);
  if(seen!==undefined)return seen;
  if(/Museum of Anthropology|Greenhouse/i.test(name))return 2;
  if(/Wesbrook Community Centre/i.test(name))return 1;
  if(/Nest|Aquatic|Pharmaceutical|Life Sciences|Gateway|Brock Commons|Glass/i.test(name))return 2;
  if(/Irving K|Chemistry|Memorial|Library|Angus/i.test(name))return 3;
  if(/Housing|residential|apartments|terrace/i.test(usage))return p.structure==='Wood'?[4,1,4][variant%3]:[1,4,1,5][variant%4];
  if(/Farm|Timber|Forestry|Barn/i.test(name))return 4;
  if(p.structure==='Wood')return 4;
  if(/Athletics|Operations|shed|garage/i.test(usage))return 5;
  return [3,1,2,5][variant%4];
}
export function floorCount(b,style){return Math.max(1,Math.min(50,profiles[b[6]]?.floors||survey(b)?.facade?.floors||Math.round(b[1]/(style===0?3.3:3.55))));}
export function hasPitch(b){const p=profiles[b[6]]??{};return p.roof==='gabled'||(!p.roof&&p.form==='Duplex/Townhouse'&&b[1]<15);}
// Each facade already has a constant vertex colour per footprint. Keep its
// brightness in R, and use G/B to select a room type and a cladding variant.
export function bayColor(b,seed){
  const [name,h,usage]=b;
  const role=/parking|parkade/i.test(name+' '+usage)?0:
    /housing|residential|apartments|terrace|house/i.test(usage)?1:
    /academic|research|school/i.test(usage)?2:
    /operations|athletics|garage|shed/i.test(usage)?3:
    /commons|commercial|services/i.test(usage)?4:5;
  const wood=profiles[b[6]]?.structure==='Wood';
  return new T.Color(.86+seed*.14,role/8,wood?.9:h>24?.6:.3);
}
let responseMap;
// The bay and glow images have four bays across and three floors per tile.
// Bounds below are in the original 256-pixel cells of bake-facades.py.
const windows=[[12,51,232,128],[31,37,188,155],[5,7,246,227],[34,32,186,167],[32,44,190,150],[48,53,160,132]];
const courses=[[1,3],[14,32],[2,2],[5,12],[1,22],[3,5]];
const wallShader=`
flat in float wingSeed30;
flat in vec4 wallPaint,opening;
uniform float wallLuma;
uniform float bayNight,bayStyle;
uniform sampler2D windowResponse,bayRooms,bayMineral;
uniform vec2 responseCell,bayCourses;
uniform vec4 atlasRect;
`;

// Piecewise-linear mapping retains the complete old window (including
// mullions and its emissive mask) between the two new jambs. Keep world
// coordinates for dirt, room hashes and relief to avoid stretching them.
const surveyUV=`
  vec4 bayBounds=opening.z>0.?opening:atlasRect;
  vec2 sourceBayUV=vMapUv;
  if(opening.z>0.){
    vec2 uv=vMapUv*vec2(4.,3.);
    vec2 p=fract(uv),q=p-opening.xy;
    vec2 a=min(p/opening.xy,1.)*atlasRect.xy;
    vec2 b=clamp(q/opening.zw,0.,1.)*atlasRect.zw;
    vec2 c=max(q-opening.zw,0.)/(1.-opening.xy-opening.zw)*(1.-atlasRect.xy-atlasRect.zw);
    sourceBayUV=(floor(uv)+a+b+c)/vec2(4.,3.);
  }
`;
const facadeFinish=`
  vec2 cellUV=clamp(fract(sourceBayUV),vec2(.0016,.0021),vec2(.9984,.9979));
  vec3 glazing=textureGrad(windowResponse,(cellUV+responseCell)/vec2(3.,2.),
    dFdx(sourceBayUV)/vec2(3.,2.),dFdy(sourceBayUV)/vec2(3.,2.)).rgb;
  vec2 grid=vMapUv*vec2(4.,3.);
  vec2 paneXY=(fract(grid)-bayBounds.xy)/bayBounds.zw;
  float wallDistance=length(vViewPosition);
  float detail=1.-smoothstep(54.,148.,wallDistance);
  float baySeed=wingSeed30;
  float useCode=min(5.,floor(vColor.g*8.+.5));
  float tenant=roomKey(floor(grid),baySeed*41.).y;
  float glazingArea=smoothstep(.05,.91,glazing.r)*(useCode==0.?.14:1.);
  if(wallPaint.a>0.){
    float value=dot(diffuseColor.rgb,vec3(.213,.715,.072));
    vec3 finish=wallPaint.rgb*clamp(value/wallLuma,.18,1.52);
    diffuseColor.rgb=mix(diffuseColor.rgb,finish,wallPaint.a*(1.-glazingArea));
  }
  vec2 course=grid*bayCourses;
  vec2 pixel=max(fwidth(course),vec2(.00001));
  vec2 revealWidth=fwidth(paneXY);
  vec2 surfaceSlope=vec2(0.);
  vec3 noise=texture2D(bayNoise,grid*.64).rgb-.5;
  float shade=1.;
  // bake-facades.py lays the clay photo at 210 x 185 pixels in a 1024 x
  // 768 bay atlas. Use the identical crop and explicit derivatives so
  // the measured mortar normals meet that pattern across repeat seams.
  bool fired=bayStyle==1.;
  vec2 repeatScale=fired?vec2(1024./210.,768./185.):vec2(8.173,6.035);
  vec2 mineralUv=(fired?fract(sourceBayUV)-vec2(0.,1.):vMapUv+baySeed)*repeatScale;
  vec2 scanUV=fired?sourceBayUV:vMapUv;
  vec2 dxUV=dFdx(scanUV)*repeatScale,dyUV=dFdy(scanUV)*repeatScale;
  if(detail>0.&&!isOrthographic){
    // Separate the seams of brick, ashlar, timber, cast panels and curtain wall.
    bool brick=bayStyle==1.||bayStyle==3.;
    if(brick)course.x+=.5*mod(floor(course.y),2.);
    vec2 local=fract(course)-.5;
    vec2 halfWidth=brick?vec2(.020,.049):bayStyle==4.?vec2(.001,.066):vec2(.005,.010);
    vec2 feather=max(pixel*.56,vec2(.002));
    vec2 seam=(1.-smoothstep(halfWidth-feather,halfWidth+feather,.5-abs(local)))
      *(1.-smoothstep(.22,.91,pixel));
    if(bayStyle==4.)seam.x=0.;
    if(fired)seam=vec2(0.);
    float variation=fract(dot(floor(course),vec2(.3853,.6181))+baySeed)-.5;
    float grain=variation*.13*(1.-smoothstep(.14,.62,pixel.y))+noise.r*.24+noise.g*.10;
    float groove=max(seam.x,seam.y);
    vec3 tint=mix(vec3(.79,.93,1.03),vec3(1.15,.97,.74),baySeed);
    if(vColor.b>.78)tint*=vec3(1.07,.96,.86);
    if(bayStyle==1.)tint=mix(vec3(.63,.72,.80),vec3(1.19,1.07,.84),baySeed);
    vec3 material=diffuseColor.rgb*mix(tint,vec3(1.),wallPaint.a)*(1.+grain-.28*groove);
    float rangeWeight=1.-smoothstep(19.,72.,wallDistance);
    float scanWeight=(bayStyle==4.||bayStyle==2.)?0.:rangeWeight;
    vec2 mineralSlope=vec2(0.);
    if(scanWeight>.001){
      vec4 reliefScan=textureGrad(bayMineral,mineralUv,dxUV,dyUV);
      float surfaceTone=reliefScan.g-(fired?.315:.465);
      // Keep local brightness independent of the masonry palette. The
      // weathered clay photograph is already in the older diffuse atlas.
      material*=1.+clamp(surfaceTone*(fired?1.60:1.92),-.29,.32)*scanWeight;
      mineralSlope=(reliefScan.rb*2.-1.)*(fired?.48:.68)*scanWeight;
      roughnessFactor=mix(roughnessFactor,reliefScan.a,.85*scanWeight);
    }
    // Runoff is correlated vertically across a bay and concentrated below
    // projecting ledges. Keep mullions, glass and blinds on their own BRDF.
    vec2 patinaUV=vec2(grid.x*1.7,grid.y*.081)+baySeed;
    float run=texture2D(bayNoise,patinaUV).g;
    float underSill=exp(-8.*max(0.,bayBounds.y-fract(grid.y)))*step(fract(grid.y),bayBounds.y);
    float dust=clamp(.5+noise.b*1.4,0.,1.);
    float patina=smoothstep(.29,.68,run)*(.08+underSill*.22)*dust;
    // Dark splashback stops just above the footing. Beneath each end
    // of a sill, vertical runnels follow the tint of the underlying wall.
    float splash=1.-smoothstep(.014,.10+run*.052,grid.y);
    float runnel=exp(-18.*abs(abs(paneXY.x-.5)-.50))*underSill;
    patina+=rangeWeight*(.22*splash*(.75+dust*.5)+.24*runnel*(.24+run));
    // Soiling follows the physical head, reveals and drip groove. Only
    // the outer returns darken. The opening still has its own exposure.
    vec2 separation=max(vec2(0.),abs(paneXY-.5)-.50)*bayBounds.zw*vec2(3.85,3.55);
    float returnAO=1.-smoothstep(.005,.115+.04*run,length(separation));
    float apron=underSill*(1.-smoothstep(.0,.06,separation.x));
    float brickDust=bayStyle==1.?.14:bayStyle==4.?.08:.105;
    float wash=smoothstep(.17,.82,run)*smoothstep(.24,.84,fract(tenant*9.382));
    patina+=rangeWeight*(.28*returnAO+.28*apron+wash*brickDust);
    // Shallow contact beneath the projecting sill, door-course flashing and
    // jambs. Do not obscure the glazing or paint repeated strong black seams.
    float jamb29=max(0.,abs(paneXY.x-.5)-.5)*bayBounds.z*3.85;
    float under29=max(0.,bayBounds.y-fract(grid.y))*3.55;
    float lip29=exp(-13.*abs(under29-.113))*(1.-smoothstep(.045,.18,jamb29))
      *step(.05,under29)*(1.-smoothstep(.04,.11,revealWidth.y));
    float wall29=smoothstep(.23,.53,baySeed+run*.4);
    float joint29=exp(-28.*fract(-grid.y))*(1.-smoothstep(.015,.12,revealWidth.y));
    float step29=(bayStyle==3.||bayStyle==4.||bayStyle==5.)?joint29:0.;
    if(bayStyle!=0.&&bayStyle!=2.)
      patina+=rangeWeight*(.29*lip29+.17*step29)*(.74+.26*wall29);
    // Correlated runs of replacement masonry and sun-faded boards.
    // Avoid tinting independent bricks with random per-fragment noise.
    vec2 block30=floor(grid*vec2(.5,1.));
    vec3 age30=roomKey(block30,baySeed*149.);
    float porous=bayStyle==2.?0.:bayStyle==4.?.19:.115;
    material*=1.+(.12*wash-.05+(age30.y-.5)*porous)*rangeWeight;
    material*=mix(vec3(1.),vec3(1.08,1.02,.89),age30.z*rangeWeight*porous*4.);
    material*=vec3(1.)-patina*vec3(.78,.83,.88);
    roughnessFactor=clamp(roughnessFactor+detail*(grain*.45+groove*.14+patina*.24),.32,.985);
    diffuseColor.rgb=mix(diffuseColor.rgb,material,detail*(1.-glazingArea));
    surfaceSlope=detail*(1.-glazingArea)*(sign(local)*seam*.21+noise.rb*.051+mineralSlope);
    vec2 edge=min(paneXY,1.-paneXY);
    vec2 lip=1.-smoothstep(vec2(.008),vec2(.045)+revealWidth*.42,edge);
    shade=1.-detail*.40*max(lip.x,lip.y);
    diffuseColor.rgb*=1.-glazingArea*(1.-shade);
  }
  diffuseColor.rgb*=1.-.64*glazing.b;
  roughnessFactor=mix(roughnessFactor,.128+.086*tenant+.026*noise.y,glazingArea);`;

const interiorFinish=`
  vec3 luminosity=totalEmissiveRadiance*.84+vec3(.76,.42,.19)*glazing.g*.55;
  float bayBlind=0.;
  if(detail>.001&&glazing.r>.045&&!isOrthographic){
    vec3 bayRay=inverseTransformDirection(-normalize(vViewPosition),viewMatrix);
    float incidence=max(.29,abs(dot(bayRay,facadeNormal)));
    vec2 sight=vec2(dot(bayRay,facadeAcross),bayRay.y)/incidence;
    float lod=clamp(log2(1.+wallDistance*.061/incidence),0.,4.);
    float offset=floor(baySeed*8.)+floor(grid.y)*3.;
    float joined=useCode==1.?1.:bayStyle==2.?3.:2.;
    vec3 room=windowRoom(bayRooms,vec2(grid.x,fract(grid.y)),sight/vec2(3.85,3.55),
                         joined,offset,useCode,lod,3.36,3.85).rgb;
    vec3 suite=roomKey(vec2(floor(grid.x/joined),floor(grid.y)),baySeed*29.);
    vec3 sash=roomKey(floor(grid),baySeed*71.);
    vec2 inset=paneXY+sight*vec2(.036,.039)/bayBounds.zw;
    float activeShade=step(.5,useCode)*smoothstep(.46,.59,sash.x*.65+suite.y*.35);
    float near30=1.-smoothstep(.042,.13,max(revealWidth.x,revealWidth.y));
    float occupied=useCode==0.?.85:smoothstep(.26,.43,suite.x);
    // Daylight filtered by blinds and different finishes on adjacent floors.
    vec3 lining=mix(vec3(.74,.86,1.),vec3(1.09,.919,.725),suite.z);
    room*=mix(vec3(1.),lining*(.68+.61*suite.y),near30);
    bayBlind=screenCloth(room,inset,revealWidth,sash,activeShade*near30,bayNight);
    vec3 temp=useCode==1.?vec3(1.,.61,.31):useCode==2.?vec3(.82,.89,.92):vec3(1.,.74,.48);
    temp=mix(temp,vec3(.82,.91,1.),.36*fract(tenant*23.1));
    vec3 lit=room*room*temp*mix(.019,1.03,occupied)*shade;
    luminosity=mix(luminosity,lit,detail*smoothstep(.05,.65,glazing.r));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.011,.021,.031)+room*room*vec3(.381,.413,.412),
      glazingArea*detail*.82*shade);
  }
  totalEmissiveRadiance=bayNight*luminosity;`;

export function bayMaterial(i){
  const loader=new T.TextureLoader();
  function load(uri){
    const t=loader.load(uri,tex=>fitPhoneTexture(tex,512));
    t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=6;
    return t;
  }
  const mat=new T.MeshStandardMaterial({map:load(walls[i]),emissive:0xffffff,emissiveMap:load(lights[i]),roughness:i===2?.44:.86,side:T.DoubleSide});
  mat.defines.CAMPUS_BAYS=1;
  mat.userData.bayLight=junctionNight;
  responseMap??=loader.load(responseURI);
  const [left,top,w,h]=windows[i];
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{bayNight:junctionNight,windowResponse:{value:responseMap},
      bayRooms:{value:roomAtlas()},bayMineral:{value:materialScan(i===1?'brick':'paving')},bayNoise:{value:surfaceNoise()},bayStyle:{value:i},
      atlasRect:{value:new T.Vector4(left,256-top-h,w,h).multiplyScalar(1/256)},
      wallLuma:{value:[.328,.110,.212,.359,.273,.367][i]},
      bayCourses:{value:new T.Vector2(...courses[i])},
      responseCell:{value:new T.Vector2(i%3,1-Math.floor(i/3))}});
    // Hash a flat, per-face value. Small perspective interpolation errors
    // in vColor otherwise turn into high-frequency noise across a window.
    s.vertexShader='attribute vec4 paint,aperture; flat out vec4 wallPaint,opening; flat out float wingSeed30;\n'+s.vertexShader.replace('#include <color_vertex>',
      '#include <color_vertex>\nwingSeed30=fract(vColor.r*29.37);wallPaint=vec4(pow(paint.rgb,vec3(2.2)),paint.a);opening=aperture*(255./256.);');
    s.fragmentShader=wallShader+s.fragmentShader
      .replace('#include <map_fragment>',surveyUV+T.ShaderChunk.map_fragment.replaceAll('vMapUv','sourceBayUV'))
      .replace('#include <color_fragment>','diffuseColor.rgb*=vColor.r;')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+facadeFinish)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 facadeNormal=inverseTransformDirection(normal,viewMatrix);
        vec3 facadeAcross=vec3(-facadeNormal.z,0.,facadeNormal.x)*faceDirection;
        vec3 relief=facadeAcross*surfaceSlope.x+vec3(0.,surfaceSlope.y,0.);
        normal=normalize(normal+mat3(viewMatrix)*relief);`)
      .replace('#include <emissivemap_fragment>',T.ShaderChunk.emissivemap_fragment.replaceAll('vEmissiveMapUv','sourceBayUV')+interiorFinish);
  };
  return reflectiveGlass(mat,'glazingArea');
}

// Permanent footprints carry the city silhouette. Only instantiate architectural relief near the viewer.
export function detailedFrontages(scene){
  const cells=new Map(),batch=[],unit=new T.BoxGeometry(),dummy=new T.Object3D();
  const relief=reliefBatch(scene);
  const frames=new T.InstancedMesh(unit,new T.MeshStandardMaterial({roughness:.41,metalness:.43}),6400);
  const defaultTrim=new T.Color('#51585b');
  frames.setColorAt(0,defaultTrim);
  frames.instanceColor.setUsage(T.DynamicDrawUsage);
  frames.name='Campus / recessed casement trim';
  frames.count=0;frames.frustumCulled=false;frames.castShadow=true;frames.receiveShadow=true;
  frames.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(frames);
  const palette=['#b3ada0','#666f6d','#41606b','#837968','#a48c69','#c3c6ba'];
  for(const color of palette){
    const mat=new T.MeshStandardMaterial({color,roughness:color===palette[2]?.30:.79,metalness:color===palette[2]?.17:.06});
    if(color===palette[2])reflectiveGlass(mat);
    const mesh=new T.InstancedMesh(unit,mat,6200);mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=true;scene.add(mesh);batch.push(mesh);
  }
  for(const [i,b] of world.buildings.entries()){
    if(surveyedShell(b)||['VBL10072','VBL10001','VBL10181','VBL10060','VBL10044','VBL10377'].includes(b[6]))continue;
    if(exchangeBuilding(b)||buchananBuilding(b)||libraryBuilding(b)||mainMallBuilding(b)||openCanopy(b)||b[1]<2.7||b[0]==='Ladner Clock Tower'||photoBuilding(b))continue;
    const [name,h,usage,rings]=b,r=rings[0],bb=bounds(r),cx=(bb[0]+bb[2])/2,cz=(bb[1]+bb[3])/2;
    const record=survey(b),look=record?.facade;
    const {base}=foundation(b),style=family(name,usage,i,b[6],look),yRoof=base+h;
    const layout=bayLayout(look,style),trimTint=look?.trim?defaultTrim.clone().lerp(new T.Color(look.trim),look.secondary?.42:.9):defaultTrim;
    const floors=floorCount(b,style),floor=h/floors;
    const area=r.reduce((sum,[x,z],j)=>{const p=r[(j+1)%r.length];return sum+x*p[1]-z*p[0];},0);
    const sides=[];
    for(let j=0;j<r.length;j++){
      const [x,z]=r[j],end=r[(j+1)%r.length],dx=end[0]-x,dz=end[1]-z,len=Math.hypot(dx,dz);if(len<2.2)continue;
      const fx=dx/len,fz=dz/len,sign=Math.sign(area)||1,nx=sign*fz,nz=-sign*fx,mx=x+dx/2,mz=z+dz/2;
      const id=Math.floor(mx/80)+','+Math.floor(mz/80);
      if(!cells.has(id))cells.set(id,[]);const records=cells.get(id);
      const orientation=-Math.atan2(fz,fx);
      const place=(along,y,offset,w,height,depth,material)=>{
        const xx=mx+fx*along+nx*offset,zz=mz+fz*along+nz*offset;
        records.push([xx,y,zz,orientation,w,height,depth,material]);
      };
      if(!record?.ridge)place(0,yRoof+.10,.02,len+.10,.24,.45,1);
      if(len<5)continue;
      const bays=bayCount(len,layout),pitch=len/bays;
      if(bays>75)continue;
      const [left,top,opening,rise]=layout?layout.slice(1):windows[style];
      // Same cell bounds as the original facade atlas. Store just one
      // record per side and expand the closest bays when the camera moves.
      const trim=style!==0&&floor>2.25?
        {fx,fz,nx,nz,bays,floors,floor,style,trimTint,shift:(left+opening*.5)/256,
         width:pitch*opening/256,height:floor*rise/256,bottom:floor*(256-top-rise)/256}:null;
      if(trim)records.push([mx,base,mz,orientation,len,h,pitch,-1,trim]);
      for(let f=0;f<floors;f++){
        if(style===0||style===2){place(0,base+f*floor+.12,.085,len,.17,.21,style===0?0:1);}
        else for(let q=0;q<bays;q++){
          const at=(q+.5)*pitch-len/2;
          place(at+((left+opening*.5)/256-.5)*pitch,base+(f+(256-top-rise)/256)*floor-.064,.085,pitch*(opening+16)/256,.088,.24,0);
          if(/^(Gardenia|Sumac|Cascara) House$/.test(name)){
            const deck=base+f*floor;
            if(q===0)place(0,deck+.1,.08,len,.19,.21,5);
            if(f>0&&q%3===1){
              const span=Math.min(pitch*.92,3.46);
              place(at,deck+.03,.76,span,.19,1.52,0);
              for(const dy of [.21,1.13])place(at,deck+dy,1.48,span,.079,.079,5);
              for(let k=0;k<=12;k++)place(at+span*(k/12-.5),deck+.653,1.48,.037,.91,.037,1);
              for(const dir of [-1,1]){
                place(at+dir*span*.5,deck+.6,1.48,.107,1.18,.11,5);
                place(at+dir*span*.5,deck+1.13,.74,.08,.08,1.48,5);
              }
              if((q+f)%2===0){
                place(at-.54,deck+.29,1.18,1.1,.29,.34,4);
                place(at-.54,deck+.51,1.18,1.04,.18,.30,1);
              }
            }
          }else if((look?.balcony??style===1)&&f>0&&q%4===1&&len>13&&f%3!==2){
            place(at,base+f*floor+.07,.48,2.45,.16,.96,0);place(at,base+f*floor+.87,.89,2.45,.075,.085,1);
            for(const s of [-1,1])place(at+s*1.14,base+f*floor+.49,.89,.075,.77,.07,1);
          }
        }
      }
      if(style===2||style===4)for(let q=1;q<bays;q++){place(q*pitch-len/2,base+h/2,.11,.12,h,.31,style===4?4:1);}
      if(len>=8){
        if(name==='Museum of Anthropology'&&h>9&&len>21){
          place(0,yRoof-.46,.56,len+.8,.75,1.48,0);
          for(let q=-len/2+1.25;q<len/2;q+=6.5)place(q,base+h/2,.48,.53,h+.32,1.19,0);
        }else if(name==='Wesbrook Community Centre'&&len>16){
          place(0,base+3.9,1.08,len*.90,.39,2.35,4);
        }else if(name==='Irving K. Barber Learning Centre'&&nx<-.65&&len>10){
          for(let q=-len/2+1.2;q<len/2;q+=5.5){
            place(q,base+h*.46,.33,.67,h*.92,.83,0);place(q,yRoof-.75,.23,.97,.49,.97,5);
          }
        }else if(name==='AMS Student Nest'&&len>16){
          place(0,yRoof-.32,.79,len+.8,.43,1.72,4);
        }
      }
      if(name.startsWith('Ponderosa Commons')){
        // Glazed podium, narrow coloured reveals and offset rainscreen
        // panels, based on the UBC Properties Trust exterior photographs.
        const podium=3*floor;
        place(0,base+podium,.20,len,.31,.47,1);
        place(0,base-.06,.14,len,.20,.32,1);
        for(let q=0;q<bays;q++){
          const start=q*pitch-len/2;
          place(start+.12,base+podium*.5,.19,.085,podium,.14,1);
          if(q%4===2)place(start+.37,base+podium*.5,.21,.25,podium-.22,.11,4);
          for(let f=3;f<floors;f++){
            const mid=base+(f+.5)*floor;
            const phase=(q*31+Math.floor(f*.5)*7+j*3)%9;
            const w=pitch*(phase<3?.41:phase<6?.6:.48);
            const offset=phase%2?w/2:pitch-w/2;
            place(start+offset,mid,.227,w,floor-.04,.17,phase<2?1:phase<6?5:0);
            place(start+offset+(phase%2?1:-1)*w*.48,mid,.323,.057,floor-.05,.05,1);
          }
        }
      }
      sides.push({place,len,x:mx,z:mz,nx,nz,trim});
    }
    for(const side of sides)side.access=entranceAccess(side.x,side.z,side.nx,side.nz)-Math.min(30,side.len)*.14+(side.len<6?80:0);
    sides.sort((a,b)=>a.access-b.access||b.len-a.len);
    const front=sides[0];
    if(front&&front.len>5){
      if(front.trim)front.trim.front=true;
      const y=doorGrade(front.x,front.z,front.nx,front.nz);
      let bottom=y;
      for(const u of [-1.37,0,1.37])for(const offset of [0,.71]){
        bottom=Math.min(bottom,ground(front.x+offset*front.nx-u*front.nz,front.z+offset*front.nz+u*front.nx)-.17);
      }
      front.place(0,(y+bottom)/2,.34,2.74,y-bottom,.76,0);
      front.place(0,y+1.17,.16,2.45,2.34,.27,1);
      for(const s of [-1,1]){front.place(s*.57,y+1.22,.31,1.03,1.95,.06,2);front.place(s*.15,y+1.01,.365,.043,.41,.064,5);}
      front.place(0,y+2.65,.78,Math.min(front.len*.68,5.5),.17,1.62,style===4?4:1);
    }
    if(record?.equipment){
      roofFixtures(record,yRoof,(x,...args)=>{
        const id=Math.floor(x/80)+','+Math.floor(args[1]/80);
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push([x,...args]);
      });
    }else if(!record?.ridge&&style!==4&&h>=10&&inside([cx,cz],r)&&!rings.slice(1).some(hole=>inside([cx,cz],hole))){
      const key=Math.floor(cx/80)+','+Math.floor(cz/80);if(!cells.has(key))cells.set(key,[]);
      const units=cells.get(key),w=Math.min(6,(bb[2]-bb[0])*.21),depth=Math.min(3,(bb[3]-bb[1])*.17);
      units.push([cx,yRoof+.56,cz,0,w,1.12,depth,1],[cx,yRoof+1.17,cz,0,w+.20,.12,depth+.20,0]);
    }
  }
  let lx=Infinity,lz=Infinity,visible=true;
  return (eye,map)=>{
    if(visible===map){visible=!map;frames.visible=visible;relief.show(visible);batch.forEach(m=>m.visible=visible);}
    if(map||Math.hypot(eye.x-lx,eye.z-lz)<9)return;lx=eye.x;lz=eye.z;batch.forEach(m=>m.count=0);
    const gx=Math.floor(lx/80),gz=Math.floor(lz/80),near=[];
    for(let x=gx-2;x<=gx+2;x++)for(let z=gz-2;z<=gz+2;z++)for(const row of cells.get(x+','+z)??[]){
      const d=(lx-row[0])**2+(lz-row[2])**2;if(d<142**2)near.push([d,row]);
    }
    frames.count=0;relief.begin();
    near.sort((a,b)=>a[0]-b[0]);for(const [,row] of near){
      if(row[7]===-1){
        const [x,y,z,a,len,,pitch,,side]=row;
        const {fx,fz,nx,nz,bays,floors,floor,style,shift,width,height,bottom}=side;
        const plane=(lx-x)*nx+(lz-z)*nz;
        if(plane>=-6&&plane<85)relief.fill(x,y,z,a,len,side,eye,plane);
        if(plane< -10||plane>65)continue;
        const bar=(u,v,offset,w,h,d)=>{
          dummy.position.set(x+u*fx+offset*nx,y+v,z+u*fz+offset*nz);
          dummy.scale.set(w,h,d);dummy.rotation.y=a;dummy.updateMatrix();
          frames.setColorAt(frames.count,side.trimTint);
          frames.setMatrixAt(frames.count++,dummy.matrix);
        };
        for(let j=0;j<bays;j++){
          const u=(j+shift)*pitch-len*.5,r2=(x+fx*u-lx)**2+(z+fz*u-lz)**2;
          if(r2>65**2)continue;
          for(let f=0;f<Math.min(7,floors);f++){
            const v=bottom+f*floor;
            if(r2+v*v>65**2||frames.count+6>frames.instanceMatrix.count)break;
            for(const sign of [-1,1])bar(u+sign*(width*.5+.025),v+height*.5,.048,.058,height,.115);
            bar(u,v+height+.039,.056,width+.116,.085,.145);
            if(r2+v*v>45**2)continue;
            const div=style===3?3:2;
            for(let m=1;m<div;m++)bar(u+width*(m/div-.5),v+height*.5,.024,.043,height,.064);
            bar(u,v+.712*height,.026,width,.046,.069);
          }
        }
        continue;
      }
      const [x,y,z,a,w,h,d,k]=row,m=batch[k];if(m.count>=m.instanceMatrix.count)continue;
      dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=a;dummy.updateMatrix();m.setMatrixAt(m.count++,dummy.matrix);
    }
    relief.end();
    for(const m of batch){
      m.instanceMatrix.clearUpdateRanges();
      if(m.count){m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true;}
    }
    frames.instanceMatrix.clearUpdateRanges();
    frames.instanceColor.clearUpdateRanges();
    if(frames.count){frames.instanceColor.addUpdateRange(0,frames.count*3);frames.instanceColor.needsUpdate=true;}
    if(frames.count)frames.instanceMatrix.addUpdateRange(0,frames.count*16);
    frames.instanceMatrix.needsUpdate=true;
  };
}
