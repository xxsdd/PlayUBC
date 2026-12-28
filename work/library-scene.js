import tower from './tower-site.json';
import east from './east-site.json';
import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import site from './library-site.json';
import model from './library-model.bin';
import granite from './library-granite.jpg';
import relief from './library-relief.jpg';
import {loadSiteModel,plaque} from './mainmall-scene.js';
import {ground} from './simulation.js';
import {fitNorthPaving} from './north-paving.js';
import {gardenBeds} from './library-planting.js';
import {surfaceNoise} from './campus-rooms.js';
import {readingRooms,gardenElevations} from './north-glass.js';
import {reflectiveGlass} from './glass-reflections.js';

const [c,s]=site.axis,[ox,oz]=site.origin;
const inWorld=(u,v)=>[ox+c*u+s*v,oz-s*u+c*v];
const at=(u,v)=>ground(...inWorld(u,v));
function siteMaterials(dark){
  const loader=new T.TextureLoader(),stone=loader.load(granite),rough=loader.load(relief);
  const dialogueSill=(at(53,-257)+.15+.18).toFixed(4);
  stone.colorSpace=T.SRGBColorSpace;
  stone.repeat.set(1.55,1.77);
  rough.repeat.copy(stone.repeat);
  const limestone=(kind,base)=>{
    const step=kind==='tread';
    const mat=new T.MeshStandardMaterial({...base,...(step?{}:{map:stone,bumpMap:rough,bumpScale:.089}),roughness:.92});
    mat.customProgramCacheKey=()=>kind+'-granite-renewal-v4';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.wearBits={value:surfaceNoise()};
      shader.uniforms.libraryNight=dark;
      const vary='varying vec3 ikbStone;\n';
      shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nikbStone=position;');
      shader.fragmentShader=vary+'uniform sampler2D wearBits;uniform float libraryNight;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        {
          vec3 q=ikbStone-vec3(116.39,88.795,-263.4);
          // Grey granite returns. Vary the individual block lengths and
          // fade the mortar lines beyond street-level viewing distances.
          if(abs(q.z)>15.44&&abs(q.z)<16.72&&q.x> -1.42&&q.x<16.79){
            vec2 courses=vec2(q.x/.837,q.y/.336);
            float row=floor(courses.y);
            courses.x+=.487*mod(row,2.)+.141*sin(row*4.713);
            vec2 a=min(fract(courses),1.-fract(courses));
            vec2 pixel=max(fwidth(courses),vec2(.0001));
            vec2 edge=1.-smoothstep(vec2(.003,.009),vec2(.012,.024)+.52*pixel,a);
            float mortar=max(edge.x,edge.y)*(1.-smoothstep(.1,.5,pixel.y));
            float fog=texture2D(wearBits,q.xy*vec2(.12,.052)).g-.5;
            float block=textureLod(wearBits,(floor(courses)+.5)/256.,0.).b-.5;
            diffuseColor.rgb*=vec3(.909,.934,.987)*(.957+.32*block+.24*fog-.346*mortar);
          }
          if(abs(q.z)<16.55&&q.x<7.&&q.x> -7.){
            // Weathering in facade metres follows the coping, joints and sills.
            ${step?`
            vec3 mineral=texture2D(wearBits,q.zx*vec2(.773,.528)).rgb-.5;
            float veins=texture2D(wearBits,q.zx*vec2(.0098,.0071)).r;
            float granular=texture2D(wearBits,q.zx*2.531).r-.5;
            float bloom=texture2D(wearBits,q.zx*.0024).b;
            float runoff=smoothstep(.40,.77,.47*veins+.53*bloom+.19*mineral.r+.08*mineral.g);
            float wear=1.-smoothstep(1.45,3.23,abs(q.z));
            float riser=1.-smoothstep(.03,.147,abs(fract((q.x+6.24)/.416+.5)-.5));
            float damp=clamp(runoff*(1.-.45*wear)+.36*riser+.13*mineral.b,0.,1.);
            diffuseColor.rgb*=mix(vec3(.94,.97,.96),vec3(.62,.61,.48),damp)*(.86+.35*granular+.21*mineral.r+.09*wear);
            // Contact on the landing follows the projecting reading bays,
            // recessed door line and the actual post feet on the stair.
            float width=abs(q.z);
            float wallX=width>7.4?-.865:width>1.52?.075:1.56;
            float contact=1.-smoothstep(.025,.60,abs(q.x-wallX));
            float footZ=abs(width-1.59);
            float upper=width>6.?8.:9.;
            float post=(q.x+6.03)/.416;
            float footX=min(abs(post),min(abs(post-4.),abs(post-upper)))*.416;
            float shade=1.-smoothstep(.067,.286,length(vec2(footX,footZ)));
            diffuseColor.rgb*=1.-.32*contact-.38*shade;
            // The steps have alternating stone joints. The dipped toe
            // and the metal socket collect water, the walking line dries.
            float course=clamp(floor((q.x+6.243)/.416),0.,9.);
            float offset=mix(.39,-.534,mod(course,2.));
            float joint=abs(mod(q.z-offset+.874,1.748)-.874);
            float jointEdge=1.-smoothstep(.005,.11,joint);
            float treadTop=.30-(9.-course)*.158;
            float face=smoothstep(.02,.12,treadTop-q.y);
            float lowerEdge=1.-smoothstep(.018,.086,abs(treadTop-.158-q.y));
            vec3 dirt=texture2D(wearBits,q.zx*vec2(.013,.005)+.323).rgb;
            float dampPatch=smoothstep(.47,.73,.44*dirt.r+.33*veins+.23*bloom+.16*mineral.b);
            float dirtTrap=max(shade,max(.63*jointEdge,max(.45*contact,lowerEdge)));
            float darkening=dampPatch*(.15*face+.46*dirtTrap)*(1.-.31*wear);
            float green=smoothstep(.24,.53,darkening+.14*mineral.g);
            diffuseColor.rgb*=(1.-darkening)*mix(vec3(1.),vec3(.74,.89,.52),green);
            roughnessFactor=clamp(.83-.24*wear-.13*damp+.09*granular-.18*darkening,.3,.96);
            `:`
            vec2 p=vec2(q.z+q.x*.33,q.y);
            vec3 grain=texture2D(wearBits,p*.814).rgb-.5;
            float stain=texture2D(wearBits,p*vec2(.021,.0031)).r;
            float sheet=texture2D(wearBits,p*vec2(.053,.04)).g;
            float moss=1.-smoothstep(.31,1.77,q.y+.22*grain.g);
            float drip=1.-smoothstep(.08,1.25,abs(q.y-(abs(q.z)>7.4?12.7:7.6)));
            float age=smoothstep(.46,.8,stain+.19*grain.y+.10*sheet)*(.24+.46*drip+.27*moss);
            float band=1.-smoothstep(.46,1.44,abs(q.y-6.4));
            float recess=.17*smoothstep(.3,3.8,q.x);
            // Dirt settles under the horizontal drip courses and in the
            // recesses. The smooth dressed stone is brightest on its nose.
            float lower=mod(q.y-1.77,5.5);
            float occlusion=(1.-smoothstep(.0,.46,5.5-lower))*step(7.4,abs(q.z))*step(q.y,7.26);
            float coping=1.-smoothstep(.0,.83,abs(q.y-14.59));
            float inner=1.-smoothstep(.02,1.21,abs(abs(q.z)-7.38));
            float corner=inner*smoothstep(-.89,.31,q.x)*(1.-smoothstep(12.2,15.2,q.y));
            float eave=15.38+2.71*(1.-abs(q.z)/7.8)-q.y;
            float gable=smoothstep(4.5,5.36,q.x)*(1.-smoothstep(.01,.71,abs(eave)));
            float shadow=1.-.31*corner-.24*gable;
            float oxide=texture2D(wearBits,p*vec2(.17,.008)).g-.5;
            float rib=1.-smoothstep(.036,.12,abs(fract(.782*p.x)-.5));
            float pale=.64+.36*smoothstep(.11,.45,grain.r+.47+stain*.18);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.45,.412),.25*pale)
              *mix(vec3(1.025,1.0,.96),vec3(.52,.49,.43),age)
              *max(.32,1.032-.22*moss+.35*grain.r-.06*band-recess-.34*occlusion-.24*coping-.041*rib+.087*oxide)*shadow;
            // Align runoff with the seven bronze vents, window dividers
            // and end of each projecting cap. Vertical streaks die away
            // as they leave the joint instead of repeating up the wall.
            float stackX=q.z+(q.z<0.?11.6:-11.7);
            float off=stackX+.044*grain.g+.038*oxide;
            float vent=abs(mod(off+.492,.984)-.492);
            float ventTrail=(1.-smoothstep(.014,.129,vent))*(1.-smoothstep(3.,3.23,abs(off)))*
              (1.-smoothstep(.03,.68,abs(q.y-6.42)))*step(q.y,6.48);
            float divider=abs(mod(off+.045,1.61)-.805);
            float sill=(1.-smoothstep(.012,.149,divider))*(1.-smoothstep(.03,.94,abs(q.y-7.27)));
            float endCap=(1.-smoothstep(.034,.188,abs(abs(off)-4.04)))*
              (1.-smoothstep(.17,2.19,abs(q.y-12.96)));
            float marks=clamp(ventTrail+sill+endCap,0.,1.)*smoothstep(.39,.72,stain+.24*sheet+.34*oxide);
            marks*=1.-smoothstep(4.19,4.29,abs(stackX));
            float toeStain=moss*smoothstep(.48,.85,stain+.12*sheet+.34*grain.b);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.65,.63,.55),marks)*mix(vec3(1.),vec3(.69,.79,.56),toeStain);
            roughnessFactor=clamp(roughnessFactor-.11*marks+.057*toeStain,.42,1.);
            `}
          }
        }
      `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        {
          // Indirect warm light escaping around the two reading bays,
          // plus the low, cooler architectural wash above the narthex.
          vec3 q=ikbStone-vec3(116.39,88.795,-263.4);
          // Grey granite returns. Vary the individual block lengths and
          // fade the mortar lines beyond street-level viewing distances.
          if(abs(q.z)>15.44&&abs(q.z)<16.72&&q.x> -1.42&&q.x<16.79){
            vec2 courses=vec2(q.x/.837,q.y/.336);
            float row=floor(courses.y);
            courses.x+=.487*mod(row,2.)+.141*sin(row*4.713);
            vec2 a=min(fract(courses),1.-fract(courses));
            vec2 pixel=max(fwidth(courses),vec2(.0001));
            vec2 edge=1.-smoothstep(vec2(.003,.009),vec2(.012,.024)+.52*pixel,a);
            float mortar=max(edge.x,edge.y)*(1.-smoothstep(.1,.5,pixel.y));
            float fog=texture2D(wearBits,q.xy*vec2(.12,.052)).g-.5;
            float block=textureLod(wearBits,(floor(courses)+.5)/256.,0.).b-.5;
            diffuseColor.rgb*=vec3(.909,.934,.987)*(.957+.32*block+.24*fog-.346*mortar);
          }
          if(abs(q.z)<16.55&&q.x<7.&&q.x> -7.){
            float bay=1.-smoothstep(3.,5.1,abs(abs(q.z)-11.65));
            float windows=exp(-1.08*abs(q.y-2.1))+.7*exp(-.84*abs(q.y-7.57));
            float portico=(1.-smoothstep(.88,3.87,length(vec2(q.z*.84,q.x-1.5))))*
              (1.-smoothstep(.85,4.15,q.y));
            // The windows above the arch are set back by 5.4 m. Keep the
            // warm return on that wall, not across the projecting towers.
            vec2 rel=vec2(abs(q.z),q.y);
            vec2 mainWindow=vec2(max(.0,rel.x-2.625),max(.0,abs(rel.y-9.9)-3.3));
            vec2 outerWindow=max(abs(rel-vec2(4.9,9.18))-vec2(.88,2.58),vec2(0.));
            float returnLight=smoothstep(4.8,5.39,q.x)*(1.-smoothstep(5.5,6.,q.x))
              *exp(-2.07*min(length(mainWindow),length(outerWindow)));
            float wash=(.49+.43*bay)*(1.-smoothstep(3.,15.,q.y))*(1.-smoothstep(-1.1,5.,abs(q.x)));
            totalEmissiveRadiance+=libraryNight*diffuseColor.rgb*
              (vec3(.158,.195,.262)*wash+vec3(.43,.301,.126)*bay*windows+vec3(.47,.24,.094)*portico
              +vec3(.194,.118,.046)*returnLight);
          }
        }
      `);
    };
    return mat;
  };
  for(const map of [stone,rough]){map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;}
  return (kind,color,lit)=>{
    const base={color:'#'+color,side:T.DoubleSide,roughness:.78};
    if(kind==='fieldstone'||kind==='tread')return limestone(kind,base);
    if(!['glass','glassBlue','reading','lamplit','teal','aqua','lime','sage','honey','screenGlass'].includes(kind))return null;
    const fin=['teal','aqua','lime','sage','honey'].includes(kind);
    const mat=new T.MeshStandardMaterial({...base,roughness:fin?.26:.21,metalness:.07,
      emissive:fin?'#cce6d9':'#ffdaa4',emissiveIntensity:0});
    mat.userData.libraryGlass=true;
    mat.defines.NORTH_WINDOWS=1;
    if(kind==='screenGlass')mat.defines.KOERNER_SCREEN=1;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.northRoom={value:readingRooms()};
      shader.uniforms.northFin={value:fin?1:0};
      shader.vertexShader='varying vec3 libPos;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n libPos=position;');
      shader.fragmentShader='varying vec3 libPos;uniform sampler2D northRoom;uniform float northFin;\n'+shader.fragmentShader
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      // Coordinates on each storey stay fixed as the camera turns. Koerner's
      // barrel, Sauder's projecting fins and Barber's stone gables are distinct.
      vec3 incoming=inverseTransformDirection(-normalize(vViewPosition),viewMatrix);
      vec3 northNormal=inverseTransformDirection(normal,viewMatrix);
      vec2 eastDir=vec2(${c},${-s}),southDir=vec2(${s},${c});
      bool across=abs(dot(northNormal.xz,eastDir))>.70;
      bool koerner=libPos.x< -35.&&libPos.z< -227.;
      bool barber=libPos.x>110.;
      bool westFront=barber&&libPos.x<123.&&abs(libPos.z+263.4)<16.5;
      bool stacks=westFront&&abs(libPos.z+263.4)>7.;
      float leadedReflection=1.;
      bool sauder=libPos.z> -116.&&libPos.x< -20.;
      bool dialogue=libPos.x>38.&&libPos.x<71.&&libPos.z> -257.&&libPos.z< -239.;
      float finMask=koerner?0.:northFin;
      float a=across?libPos.z:libPos.x;
      float stepHeight=koerner?4.2:barber?4.6125:sauder?3.65:4.1;
      float localBase=koerner?94.58:barber?89.245:sauder?97.09:92.60;
      if(westFront){stepHeight=5.5;localBase=90.52;}
      if(koerner&&libPos.y<94.58){stepHeight=3.55;localBase=91.03;}
      if(sauder&&libPos.y<97.09){stepHeight=3.74;localBase=93.35;}
      // The timber garden facade has two reading levels behind one tall pane.
      if(dialogue){stepHeight=2.82;localBase=${dialogueSill};}
      float floorY=(libPos.y-localBase)/stepHeight;
      float storey=fract(floorY);
      float bayWidth=sauder?3.12:koerner?4.:dialogue?3.46:3.55;
      float bay=(a+(sauder?114.58:koerner?294.:dialogue?-39.86:0.))/bayWidth;
      // Four pairs of casements in each reading room. Keep changes in
      // blinds and light behind the stone uprights, not mid-pane.
      if(stacks){
        bayWidth=3.22;
        bay=(libPos.z+(libPos.z< -263.4?278.265:254.965))/bayWidth;
      }
      #ifdef KOERNER_SCREEN
        bayWidth=4.032;
        bay=(abs(libPos.z+263.1)-7.212)/bayWidth;
        floorY=(libPos.y-94.76)/4.201;
        storey=fract(floorY);
        stepHeight=4.201;
      #endif
      float bank=step(-263.1,libPos.z);
      float zone=floor(bay);
      #ifdef KOERNER_SCREEN
        zone+=bank*13.;
      #endif
      if(stacks)zone+=bank*7.;
      // Stable IDs for separate switching zones and independent blinds.
      // No temporal randomness when the player moves or the sun sets.
      vec3 seed=fract(vec3(zone,floor(floorY),zone)*vec3(.1031,.12343,.0973)+vec3(.271,.333,.391));
      seed+=dot(seed,seed.yzx+33.33);
      float variation=fract((seed.x+seed.y)*seed.z);
      float blindSeed=fract((seed.y+seed.z)*seed.x);
      float duskLight=smoothstep(.02+.22*blindSeed,.86+.13*variation,pane_dark);
      vec2 slope=vec2(dot(incoming.xz,across?southDir:eastDir)/bayWidth,incoming.y/stepHeight)
        /max(.28,abs(dot(incoming,northNormal)));
      #ifdef KOERNER_SCREEN
        slope.x*=sign(libPos.z+263.1);
      #endif
      // Change the stack layout by floor without interrupting the
      // continuous view through adjacent panes of the same reading room.
      float shelfShift=floor(floorY)*3.+(koerner?bank*2.:0.);
      vec2 front=vec2(bay,storey)+slope*.96;
      float incidence=max(.28,abs(dot(incoming,northNormal)));
      float roomLod=clamp(log2(1.+length(vViewPosition)*.051/incidence),0.,4.);
      vec4 roomHit=windowRoom(northRoom,vec2(bay,storey),slope,koerner?3.:2.,
                              shelfShift,0.,roomLod,koerner?4.24:3.38,bayWidth);
      vec3 room=roomHit.rgb;
      vec3 suite30=roomKey(vec2(floor(bay/(koerner?3.:2.)),floor(floorY)),bank+4.);
      vec3 shadeKey=roomKey(vec2(zone,floor(floorY)),bank+19.);
      float dist30=1.-smoothstep(58.,123.,length(vViewPosition));
      vec2 span30=fwidth(vec2(bay,floorY));
      vec2 cloth30=vec2(fract(bay),storey)+.152*slope;
      float shadeOn=smoothstep(.49,.64,.71*shadeKey.x+.29*suite30.z)*dist30;
      if(westFront&&!stacks)shadeOn=0.;
      room*=mix(vec3(1.),mix(vec3(.745,.861,.94),vec3(1.19,1.06,.84),suite30.y),dist30);
      float blinds=screenCloth(room,cloth30,span30,shadeKey,shadeOn,pane_dark);
      float edgeShade=.72+.28*smoothstep(.0,.095,min(storey,1.-storey));
      float roomLight=mix(.095,.84+.23*blindSeed,smoothstep(.14,.52,variation));
      vec3 lampTint=mix(vec3(1.02,.878,.72),vec3(.94,1.04,1.23),fract(variation*4.7));
      diffuseColor.rgb*=mix((.28+.86*room)*edgeShade,vec3(.91),finMask);
      if(koerner){
        float row=fract(1.36*bay+incoming.x*.65);
        float streaks=(1.-smoothstep(.014,.038,abs(row-.47)))*(1.-smoothstep(.025,.06,fwidth(row)));
        float stripLight=streaks*smoothstep(.58,.78,front.y)*(1.-smoothstep(.945,.988,front.y));
        diffuseColor.rgb*=vec3(.63,.79,.98)*(.83+.22*variation);
        totalEmissiveRadiance+=stripLight*vec3(.74,.80,.81)*(.51+.44*roomLight);
      }
      if(westFront){
        diffuseColor.rgb*=vec3(.64,.59,.51);
        if(stacks){
          float reveal=1.-smoothstep(.081,.19,min(fract(bay*2.),1.-fract(bay*2.)));
          diffuseColor.rgb*=1.-.38*reveal;
        }
      }
      vec3 lamp=room*room*vec3(1.15,.99,.81)*lampTint*roomLight*edgeShade;
      if(koerner)lamp*=vec3(1.45,1.29,1.1);
      if(barber)lamp*=vec3(1.78,1.52,1.20);
      totalEmissiveRadiance*=mix(lamp,vec3(.19),finMask);
      if(koerner && libPos.y>94.59 && across){
        // An atrium spanning all floors sits behind the central barrel.
        // The return hoops are imaged at increasing distances inside the
        // vault. Their parallax is defined in library coordinates.
        #ifndef KOERNER_SCREEN
        if(abs(libPos.z+263.1)<7.25 && libPos.x> -38.4){
          float ribs=0.;
          float sideLight=0.;
          for(int j=0;j<min(10,textureSize(pane_heights,0).x);j++){
            float dist=1.2+float(j)*1.97;
            vec2 hit=vec2(libPos.z+263.1,libPos.y-108.28)+slope*vec2(bayWidth,stepHeight)*dist;
            vec2 curve=vec2(hit.x,max(0.,hit.y))/vec2(6.76,3.49);
            float radial=length(curve);
            float thickness=.024+fwidth(radial)*.55;
            float bar=1.-smoothstep(.013,thickness,abs(radial-1.));
            ribs=max(ribs,bar/(1.+.13*float(j)));
            sideLight=max(sideLight,(1.-smoothstep(.017,.048,abs(radial-.939)))*
              (1.-smoothstep(.9,2.5,abs(hit.y+2.92))));
          }
          diffuseColor.rgb=mix(vec3(.016,.053,.133),vec3(.074,.174,.328),smoothstep(105.,109.8,libPos.y));
          diffuseColor.rgb*=1.-.89*ribs;
          totalEmissiveRadiance=mix(vec3(.015,.024,.045),vec3(.27,.22,.14),pane_dark)
            *((.14+.58*room)*edgeShade+.21)*(1.-.86*ribs)+vec3(.85,.74,.56)*sideLight*(.43+.57*pane_dark)
            +vec3(.038,.118,.197)*(1.-pane_dark)*smoothstep(104.2,107.2,libPos.y)*(1.-ribs);
        }
        #else
        // Intersect the view ray with the ceiling. Strip lights and air
        // grilles have a fixed length and vanishing point at oblique angles.
        float toCeil=(.946-storey)/max(slope.y,.00001);
        vec2 ceilUv=vec2((bay+slope.x*toCeil)*bayWidth,toCeil);
        float ceilingHit=smoothstep(.03,.23,toCeil)*step(.0001,slope.y)
          *(1.-smoothstep(roomHit.w-.02,roomHit.w+.06,toCeil));
        vec2 pixel=min(vec2(.16),fwidth(ceilUv));
        float track=abs(fract(ceilUv.x/1.008)-.5);
        float tube=1.-smoothstep(.022,.048+pixel.x*.46,track);
        tube*=min(1.,.086/max(.001,pixel.x));
        tube*=1.-smoothstep(.42,.59,abs(mod(ceilUv.y,2.8)-1.46));
        vec2 cell=abs(fract(ceilUv/vec2(1.008,1.4))-.5);
        float grid=smoothstep(.465,.497,max(cell.x,cell.y))*(1.-smoothstep(.025,.09,max(pixel.x,pixel.y)));
        vec2 panel=abs(vec2(fract(bay*2.),storey)-vec2(.5,.761));
        float vent=(1.-smoothstep(.081,.092,panel.x))*(1.-smoothstep(.025,.031,panel.y));
        float grille=vent*smoothstep(.016,.026,max(.27*panel.x,panel.y));
        float aperture=smoothstep(.06,.134,storey)*(1.-smoothstep(.852,.959,storey));
        float workLight=.091+.93*smoothstep(.13,.64,.37*variation+.63*suite30.x);
        float shade=1.-.88*blinds;
        float jamb=min(fract(bay),1.-fract(bay));
        float falloff=.71+.29*smoothstep(.0,.156,jamb);
        float cove=.82+.21*smoothstep(.09,.77,storey);
        vec3 stack=room*room*vec3(1.,.86,.68)*.42;
        stack=mix(stack,vec3(.175,.181,.183)*(.99-.27*grid),ceilingHit*(1.-blinds));
        vec3 cool=vec3(.024,.051,.12)*(.73+.36*variation);
        vec3 ceilingStrip=mix(vec3(.17,.219,.26),vec3(1.31,1.12,.89)*lampTint,duskLight);
        vec3 interior=mix(cool*.15+stack*vec3(.61,.68,.73),stack*vec3(1.85,1.39,.99)*
          lampTint*workLight*cove,duskLight);
        diffuseColor.rgb=cool*(.44+.33*aperture);
        totalEmissiveRadiance=(interior*falloff+ceilingStrip*tube*ceilingHit*shade*workLight)*aperture
           +vec3(.051,.078,.117)*grille*(1.-.79*duskLight);
        #endif
      }else if(westFront){
        vec2 panePt=vec2(libPos.z+263.4,libPos.y-88.795);
        bool lancet=abs(panePt.x)<7.;
        // Small diamond panes above the old stacks, thin lead cames.
        vec2 lozenge=vec2(panePt.x*4.7+panePt.y*2.43,panePt.x*4.7-panePt.y*2.43);
        vec2 aa=max(fwidth(lozenge)*.55,vec2(.014));
        vec2 lead=1.-smoothstep(vec2(.035)-aa,vec2(.035)+aa,abs(fract(lozenge+.5)-.5));
        float glint=fract(sin(dot(floor(lozenge),vec2(5.137,1.628)))*5717.75);
        float lattice=(1.-.75*max(lead.x,lead.y))*(.85+glint*.31);
        lattice=mix(lattice,.94,smoothstep(.085,.46,max(aa.x,aa.y)));
        if(lancet){
          leadedReflection=lattice;
          float distanceX=abs(panePt.x);
          float sideWindow=step(3.,distanceX);
          float apertureX=mix(distanceX/2.625,abs(distanceX-4.9)/.88,sideWindow);
          float peak=mix(13.75,11.98,sideWindow);
          float reveal=1.-.43*smoothstep(.72,1.,apertureX)-.22*smoothstep(peak-1.33,peak,panePt.y);
          float returnGlow=.72+.25*exp(-.28*abs(panePt.y-10.05));
          totalEmissiveRadiance=mix(vec3(.022,.041,.063),vec3(1.32,.74,.238),
            smoothstep(.02,.92,pane_dark))*lattice*reveal*returnGlow*(1.-.26*sideWindow);
          diffuseColor.rgb*=vec3(.61,.53,.37)*lattice;
        }else{
          float gallery=smoothstep(7.1,7.6,panePt.y);
          totalEmissiveRadiance*=mix(1.27,.54,gallery)*(.84+.32*lattice);
          totalEmissiveRadiance+=mix(vec3(.008,.016,.023),vec3(.058,.071,.092),gallery)*(1.-pane_dark)*lattice;
        }
      }else if(barber){
        totalEmissiveRadiance*=vec3(1.15,1.27,1.38);
      }`)
      .replace('#include <tonemapping_fragment>',`
        // The historic deep reveals and leaded panes lose a share of
        // the sky reflection. The reading light behind the glass remains.
        if(westFront){
          float fromRoom=smoothstep(.025,.35,length(totalEmissiveRadiance));
          gl_FragColor.rgb*=mix(vec3(.54,.535,.49),vec3(1.),fromRoom);
        }
        #include <tonemapping_fragment>`);
    };
    // loadSiteModel already registers the glassBlue clerestory for night light.
    if(kind!=='glassBlue')lit.push([mat,kind==='lamplit'?.91:kind==='reading'?.66:kind==='teal'?.51:.16]);
    return mat;
  };
}
// One indexed shell for the two folded screens over Koerner's reading rooms.
// Its joints share the datum of the outriggers and fins in rings-library.js.
function koernerScreen(root,material,base){
  const positions=[],indices=[];
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const x=-38.1+(i===0?-.125:i===1?-1.019:-1.507)+.02;
    for(let j=0;j<3;j++)for(let k=0;k<2;k++){
      const mid=-263.1+side*(7.212+i*4.032+k*2.008+1.004);
      const y=base+3.733+j*4.201+2.02,n=positions.length/3;
      const z0=mid-.994,z1=mid+.994,y0=y-1.9975,y1=y+1.9975;
      positions.push(x,y0,z0,x,y1,z0,x,y1,z1,x,y0,z1);
      indices.push(n,n+1,n+2,n,n+2,n+3);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
  const glass=new T.Mesh(geo,reflectiveGlass(material));
  glass.name='Koerner / folded reading-room screen';
  glass.castShadow=glass.receiveShadow=true;
  root.add(glass);
}
function gardenWater(group){
  const dark={value:0},time={value:0};
  site.pools.forEach((ring,i)=>{
    const shape=new T.Shape(ring.map(([u,v])=>new T.Vector2(u,-v)));
    const geom=new T.ShapeGeometry(shape);const y=Math.max(...ring.map(p=>at(...p)))+.13;
    let mesh;
    if(i===1){
      const base=Reflector.ReflectorShader;
      const shader={...base,uniforms:{...T.UniformsUtils.clone(base.uniforms),clock:time,dark},
        vertexShader:'varying vec2 poolPoint;\n'+base.vertexShader.replace('vUv = textureMatrix','poolPoint=position.xy;vUv = textureMatrix'),
        fragmentShader:'varying vec2 poolPoint;uniform float clock,dark;\n'+base.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`vec4 lookup=vUv;
        vec2 ripple=vec2(sin(poolPoint.x*5.+poolPoint.y*3.+clock*.8),cos(poolPoint.y*7.+poolPoint.x*2.-clock*1.1));
        lookup.xy+=ripple*.00155*vUv.w;vec4 base=texture2DProj(tDiffuse,lookup);`).replace('blendOverlay( base.rgb, color )','mix(base.rgb,vec3(.032,.068,.060),.27)')};
      mesh=new Reflector(geom,{textureWidth:512,textureHeight:384,clipBias:.002,multisample:0,shader});
      mesh.material.uniforms.clock=time;mesh.material.uniforms.dark=dark;
      // Cache the reflected scene while far away. Close approaches update continuously at twelve Hz.
      const reflect=mesh.onBeforeRender;let last=-Infinity;
      mesh.onBeforeRender=function(renderer,scene,camera,...rest){
        if(!camera.isPerspectiveCamera||time.value-last<.08)return;
        last=time.value;reflect.call(this,renderer,scene,camera,...rest);
      };
    }else{
      mesh=new T.Mesh(geom,new T.MeshStandardMaterial({color:'#60766a',metalness:.26,roughness:.26}));
    }
    mesh.rotation.x=-Math.PI/2;mesh.position.y=y;group.add(mesh);
  });
  return {dark,time};
}
export function libraryScene(scene){
  // Rasterize the shared reflection atlas before the first playable frame.
  gardenElevations();
  const root=new T.Group();root.name='North Main Mall and Library Garden';root.position.set(ox,0,oz);root.rotation.y=Math.atan2(s,c);scene.add(root);
  const lit=[],nightLevel={value:0},choose=siteMaterials(nightLevel);loadSiteModel(root,model,lit,choose,true);
  fitNorthPaving(root);
  const koerner=site.buildings.find(b=>b.id==='VBL10154');
  koernerScreen(root,choose('screenGlass','30466e',lit),koerner.base);
  plaque(root,[['THE   WALTER   C.   KOERNER   LIBRARY',131,85]],[-37.264,koerner.base+3.45,-263.1],12.2,.63,{ink:'#293d3e'});
  const fluid=gardenWater(root),beds=gardenBeds(root);
  return (camera,map,night,seconds)=>{
    root.visible=!map&&Math.hypot(camera.x-(ox-90),camera.z-(oz-140))<715;
    if(!root.visible)return;
    beds(camera);
    nightLevel.value=night;fluid.dark.value=night;fluid.time.value=seconds;
    for(const [mat,intensity] of lit)mat.emissiveIntensity=intensity*night;
  };
}

// Positions and photometric estimates of the authored exterior fixtures.
export function architecturalFixtures(){
  const selected=[];
  // Anchor these to the actual soffit strips and lanterns in rings-library,
  // not to the sloping plaza DEM. Offset slightly into the open air so the
  // point sources don't blow out the stone surrounds and canopy lettering.
  for(const sign of [-1,1]){
    for(const [u,v,y,energy] of [[-35.71,-263.1+sign*2.121,91.027+2.56,36],
      [114.91,-263.4+sign*3.288,88.795+3.91,22]]){
      const [x,z]=inWorld(u,v);
      selected.push({x,z,y,height:y-ground(x,z),energy});
    }
  }
  // On the west side of Ladner the point approximates the centroid of
  // reflected light, clear of the cladding. The former metre-high source
  // saturated both the vertical concrete and the adjacent path.
  for(const [u,v,h,dx,dz,energy] of [[75.89,-279.66,1.58,0,0,10.4],[43,-257.7,3.5,0,-1,20],[63,-257.7,3.5,0,-1,20],
    [75.7,-466.4,.88,-.45,.05,81],[89.1,-466.4,.88,.45,.05,81],[80.6,-464.2,3.8,.1,.6,53],[88.2,-385.5,3.1,0,1,72],[88.2,-397,3.1,0,-1,72],[69.5,-442,2.9,.8,.05,45],...east.lights,...east.seatLights,...tower.lights]){
    const [px,pz]=inWorld(u+dx*.65,v+dz*.65);
    // A low wash light represents an area source. Bound irradiance below
    // it, where inverse-square attenuation otherwise produces a white disc.
    const lift=Math.max(h,1.42);
    selected.push({x:px,z:pz,y:ground(px,pz)+lift,height:lift,energy:Math.min(energy,5.85*lift*lift)});
  }
  return selected;
}
