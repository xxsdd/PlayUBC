import {foliageSheet} from './botany.js';
let sheet;
import * as T from 'three';
import {finishQuality} from './lighting-budget.js';

// The damped chase view can pass through the lower boughs of a roadside
// tree. Thin only fragments between lens and torso. Neither the measured
// canopy nor its shadow changes when the camera moves through a branch.
// One simulation clock for all instances and both camera and shadow passes.
export const foliageClock={value:0};
const lensToRider={value:new T.Vector3()};
export function trackCanopyView(camera,x,y,z){
  if(!camera){lensToRider.value.set(0,0,0);return;}
  camera.worldToLocal(lensToRider.value.set(x,y,z)).negate();
}

const point=(x,y,z)=>new T.Vector3(x,y,z);
const circle=Math.PI*2;

// Oak scaffolds bend outwards before turning up. Lower limbs carry pendant
// terminal sprays; openings between adjoining limbs show the branches above.
export function broadleafCrown(fine,broad,leafy,rand,limb,bough,frond,kind=0){
  const angle=rand()*circle,lean=point(Math.sin(angle)*.040,0,Math.cos(angle)*.040);
  const small=kind===8,upright=kind===9;
  const fork=point(lean.x*.20,small?.18:broad?.22:.32,lean.z*.20);
  const crotch=point(-lean.x*.19,.49,-lean.z*.19);
  const leader=point(lean.x,.85,lean.z);
  let seed=Math.floor(rand()*4294967296);
  const foliageRand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  limb(point(0,0,0),fork,.020,.016);
  limb(fork,crotch,.016,.011);
  limb(crotch,leader,.011,.0016);
  const limbs=small?(fine?10:7):(fine?12:8),phase=rand()*circle;
  for(let i=0;i<limbs;i++){
    const t=(i+.5)/limbs;
    const az=phase+i*2.39996+(rand()-.5)*.63;
    const direction=point(Math.sin(az),0,Math.cos(az));
    const side=point(direction.z,0,-direction.x);
    const reach=(small?.32:upright?.169:broad?.32:.235)*Math.sqrt(1-((t-.33)/.85)**2)*(.85+.23*rand());
    const attachment=t*.78;
    const origin=attachment<.42?fork.clone().lerp(crotch,attachment/.42):crotch.clone().lerp(leader,(attachment-.42)/.58);
    const endHeight=(small?.375:upright?.53:broad?.425:.48)+(small?.54:broad?.51:.44)*t+(rand()-.5)*.045;
    const joint=origin.clone().addScaledVector(direction,reach*.38).addScaledVector(side,(rand()-.5)*.042);
    joint.y+=(endHeight-origin.y)*(upright?.45:small?.15:.22);
    const end=origin.clone().addScaledVector(direction,reach*.75).addScaledVector(side,(rand()-.5)*.031);
    end.y=endHeight;
    const girth=(1-.56*t)*(broad?.012:.009);
    bough(origin,joint,end,girth,.0016);
    const twigs=fine?4:3;
    for(let k=0;k<twigs;k++){
      const f=(k+.5)/twigs,sign=k%2?1:-1;
      const along=.45+.51*f,from=1-along;
      const branch=origin.clone().multiplyScalar(from*from).addScaledVector(joint,2*along*from).addScaledVector(end,along*along);
      const branchAngle=az+sign*(.35+rand()*.88);
      const outward=point(Math.sin(branchAngle),0,Math.cos(branchAngle));
      const across=point(outward.z,0,-outward.x);
      const tip=branch.clone().addScaledVector(outward,.078+.040*rand());
      tip.y+=.026+.056*rand()+.026*t;
      const tipLift=.052+rand()*.055;
      limb(branch,tip,.0035*(1-.3*f),.0013);
      if(!leafy){
        const bud=tip.clone().addScaledVector(outward,.066);
        bud.y+=tipLift;
        frond(branch.clone().lerp(tip,.57),bud,.045,.012,.85);
        if(fine)limb(tip,bud,.0015,.00043);
        continue;
      }
      const light=.81+t*.18+foliageRand()*.13;
      const inner=branch.clone().lerp(tip,.38);
      const upper=tip.clone().addScaledVector(outward,.055).addScaledVector(across,(foliageRand()-.5)*.14);
      upper.y+=(t-.36)*.085+.018+foliageRand()*.040;
      // Dense leaves at the heart of the branch, loose twigs around its rim.
      frond(inner,upper,broad?.081:.068,.019,light,1);
      for(const hand of [-1,1]){
        const outside=tip.clone().addScaledVector(outward,.030+.069*foliageRand()).addScaledVector(across,hand*(.051+.066*foliageRand()));
        const droop=.032+(1-t)*.046+.032*foliageRand();
        outside.y-=hand===sign?droop:droop*.43-.024;
        frond(tip.clone().lerp(branch,.18),outside,.049+foliageRand()*.036,.017,light-.045,0);
      }
      if(fine||broad){
        const outer=tip.clone().addScaledVector(outward,.011).addScaledVector(across,sign*(.077+.036*foliageRand()));
        outer.y+=.007+.046*foliageRand()-(1-t)*.039;
        frond(inner,outer,.062+.021*foliageRand(),.022,light-.12,1);
      }
    }
  }
  for(let k=0;k<3;k++){
    const az=phase+k*circle/3;
    const direction=point(Math.sin(az),0,Math.cos(az)),side=point(direction.z,0,-direction.x);
    const stem=crotch.clone().lerp(leader,.76+k*.11);
    const tip=leader.clone().addScaledVector(direction,.065+k*.017);tip.y+=.078-k*.021;
    limb(stem,tip,.0029,.0008);
    if(leafy){
      for(const hand of [-1,1]){
        const end=tip.clone().addScaledVector(side,hand*.075).addScaledVector(direction,.031);
        end.y+=hand*.022;
        frond(stem.clone().lerp(tip,.65),end,.070,.019,1.04,hand>0?1:0);
      }
    }else{
      const bud=tip.clone().addScaledVector(direction,.052);bud.y+=.032;
      frond(stem.clone().lerp(tip,.70),bud,.043,.008,.94);
    }
  }
}

// A crown base can move independently of its trunk foot and tree top. Apply
// the same piecewise-linear transform in the colour and shadow passes.
export function crownMaterial(material,translucent=false,measuredStem=false){
  const scanned=measuredStem&&material.isMeshStandardMaterial;
  material.onBeforeCompile=shader=>{
    shader.uniforms.foliageSeconds=foliageClock;
    shader.uniforms.canopyFinish=finishQuality;
    shader.vertexShader='uniform float canopyFinish;\n'+shader.vertexShader;
    shader.fragmentShader='uniform float canopyFinish;\n'+shader.fragmentShader;
    const stemAttributes=measuredStem?'attribute vec3 stemRadial; attribute vec3 stemScale;\n':'';
    shader.vertexShader=stemAttributes+'uniform float foliageSeconds; attribute vec4 crownShift; attribute vec4 botany;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ${measuredStem?'transformed+=stemRadial*(stemScale-1.0);':''}
      float baseWeight=min(max(0.0,position.y)/crownShift.x,max(0.0,1.0-position.y)/(1.0-crownShift.x));
      transformed.y+=baseWeight*crownShift.y;
      // Tree-to-tree phase follows the prevailing breeze across the campus.
      // The rigid lower trunk and roots stay pinned even on a hillside.
      vec2 treeOrigin=instanceMatrix[3].xz;
      float canopyPhase=dot(treeOrigin,vec2(.117,.063));
      float gust=sin(foliageSeconds*1.19-canopyPhase);
      float tips=smoothstep(.22,1.,transformed.y);
      // A stable bias in the leader and a shallow twist above the fork
      // break the avenue's repeating outlines. Deform the centreline, not
      // the measured trunk, in both the visible and shadow passes.
      float habit=dot(treeOrigin,vec2(.723,-1.147));
      float lean=smoothstep(.18,.94,position.y);
      float twist=.26*sin(habit*1.72)*lean;
      vec2 limbAxis=position.xz${measuredStem?'-stemRadial.xz':''};
      transformed.xz+=(mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*limbAxis-limbAxis)
                     +vec2(sin(habit),cos(habit*.87))*(lean*.047);
      // Each side of the crown grows at a different rate. Keep both the
      // branch and leaf warp in the depth pass and pin the leader and roots.
      float branchWeight=smoothstep(.018,.22,length(limbAxis))*smoothstep(.18,.52,position.y);
      float branchBias=sin(habit*2.86+dot(limbAxis,vec2(11.,5.7))+position.y*8.);
      transformed.xz+=limbAxis*(.092*branchBias*branchWeight);
      transformed.y+=branchBias*branchWeight*.032*(1.-smoothstep(.75,.98,position.y));
      transformed.xz+=limbAxis*crownShift.z*(.58-position.y)*branchWeight;
      ${measuredStem?'':'transformed.y-=max(0.,transformed.y-crownShift.x-crownShift.y)*(1.-botany.w)/max(.1,1.-crownShift.x-crownShift.y);'}
      float sway=(gust+.34*sin(foliageSeconds*2.35-canopyPhase*1.64))*tips*.0045;
      float front=smoothstep(-.24,.89,sin(canopyPhase*.59-foliageSeconds*.73));
      sway+=canopyFinish*tips*front*(.0038+.0026*branchBias);
      ${measuredStem?'':`
      float flick=sin(foliageSeconds*3.06-canopyPhase*2.17+dot(position,vec3(21.,8.,32.)));
      sway+=flick*.0019*(.33+.67*tips);
      transformed.y+=flick*.00135;
      `}
      // Undo instance yaw so neighbouring branches deflect in one direction.
      vec2 east=normalize(instanceMatrix[0].xz);
      transformed.xz+=sway*vec2(dot(east,vec2(.9,.4)),dot(east,vec2(.4,-.9)));
      ${translucent?`
      // Stable tree-specific palette. Lighter highlights at the outside
      // of the crown, where sprays can see more sky, darker under the limbs.
      float variation=.5+.5*sin(dot(treeOrigin,vec2(2.671,4.317)));
      float sideAccess=smoothstep(.09,.41,length(position.xz));
      // Individual sprays can lie beneath an open sky gap even at the
      // centre. A little sidelight remains under long horizontal limbs.
      canopySky=mix(crownAccess,sideAccess,.19);
      // Soft occlusion from neighbouring leaf fans, separate from the
      // directional shadow cast by branches. Keep a cool fill in deep shade.
      vec3 pockets=mix(vec3(.55,.63,.78),vec3(1.2,1.16,1.06),smoothstep(.04,.76,crownOpen.w));
      vec3 tipColour=mix(vec3(.96,1.,1.06),vec3(1.21,1.055,.83),smoothstep(.57,.95,crownOpen.w));
      // Differentiate last year's shaded sprays and new outer flush.
      // Evaluate in branch local space so moving the camera or wind does
      // not slide the groups of leaves relative to each other.
      float patch30=sin(dot(position,vec3(21.7,32.6,-12.3))+habit*3.1)
                   +.54*sin(dot(position,vec3(-37.6,13.4,26.3))+habit);
      float young30=smoothstep(.05,1.14,patch30+.65*canopySky);
      vec3 leafTone=mix(vec3(.76,.891,1.118),vec3(1.47,1.238,.764),young30);
      vColor.rgb*=pockets*tipColour*leafTone;
      // Local new growth follows the exposed side of a shoot. Old foliage
      // beneath it is cooler; no extra light is emitted in the night pass.
      float flush=smoothstep(.20,.86,canopySky+.17*branchBias);
      vColor.rgb*=mix(vec3(.86,.94,1.13),vec3(1.18,1.15,.91),flush);
      vColor.rgb*=mix(vec3(.83,.90,1.24),vec3(1.10,1.04,.94),variation)
                 *mix(vec3(.82,.89,1.09),vec3(1.32,1.19,1.08),canopySky);
      `:''}`);
    if(material.isMeshLambertMaterial||scanned){
      shader.uniforms.lensToRider=lensToRider;
      shader.fragmentShader='uniform vec3 lensToRider;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        if(lensToRider.z>0.1 && vViewPosition.z<lensToRider.z+.45){
          float t=clamp(vViewPosition.z/lensToRider.z,0.,1.);
          vec2 delta=vViewPosition.xy-t*lensToRider.xy;
          float r=length(delta*vec2(1.,.77));
          float cover=(1.-smoothstep(.85,1.49,r))*(1.-smoothstep(lensToRider.z-.08,lensToRider.z+.45,vViewPosition.z));
          float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(cover>threshold)discard;
        }`);
    }
    if(measuredStem&&(material.isMeshLambertMaterial||scanned)){
      // The trunk darkens below the living moss band. Measure the height
      // after survey scaling, so saplings do not get miniature moss bands.
      const collar='varying vec2 barkSite;\n';
      shader.vertexShader=collar+shader.vertexShader.replace('#include <project_vertex>',`
        barkSite=vec2(transformed.y*instanceMatrix[1].y,canopyPhase);
        #include <project_vertex>`);
      shader.fragmentShader=collar+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        // Shorter ridges use physical trunk height rather than stretching
        // down the full length of a long scaffold. Preserve their UV seam.
        vec2 fineUV=vec2(${scanned?'vMapUv.x*2.+barkSite.y,vMapUv.y*2.37+.16':'vMapUv.x*3.+barkSite.y,barkSite.x*.94+vMapUv.y*.28'});
        vec3 grain=texture2D(map,fineUV).rgb;
        float relief=clamp(.68+2.4*dot(grain,vec3(.28,.54,.18)),.64,1.69);
        diffuseColor.rgb*=mix(relief,1.,smoothstep(13.,37.,vViewPosition.z));
        float stemLight=clamp(dot(diffuseColor.rgb,vec3(2.2,3.1,1.4)),0.,1.);
        float mossTop=.42+.19*sin(18.85*vMapUv.x+barkSite.y)+.44*stemLight;
        float mossBand=(1.-smoothstep(.0,.42,barkSite.x-mossTop+.22))*(1.-smoothstep(10.,32.,vViewPosition.z));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.67,.78,.66),1.-smoothstep(.08,.5,barkSite.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.087,.109,.043)*(.47+stemLight),
                             mossBand*(.22+.34*stemLight));`);
      if(scanned){
        // Wrap the scan an integral number of times around the measured
        // trunk, then run grain along its own axis even on a bent limb.
        shader.uniforms.barkPeriod={value:material.userData.barkPeriod};
        shader.vertexShader='attribute vec4 barkPath; uniform float barkPeriod;\n'+shader.vertexShader.replace('#include <project_vertex>',`
          vec3 trunkScale=vec3(length(instanceMatrix[0].xyz),instanceMatrix[1].y,length(instanceMatrix[2].xyz));
          float circumference=barkPath.w*trunkScale.x*stemScale.x;
          float loops=max(1.,floor(.5+circumference/barkPeriod));
          float climb=length(barkPath.xyz*trunkScale);
          float yRatio=1.+crownShift.y*baseWeight/max(.04,position.y);
          float offset=fract(sin(canopyPhase*4.34)*655.41);
          float rise=climb*clamp(yRatio,.75,1.3)/barkPeriod;
          vMapUv=vec2(uv.x*loops+offset+.035*sin(3.4*rise+canopyPhase),rise+offset*.77);
          vNormalMapUv=vMapUv;
          #include <project_vertex>`);
        shader.fragmentShader=shader.fragmentShader
          .replace('#include <normal_fragment_maps>',`
            vec3 reliefSample=texture2D(normalMap,vNormalMapUv).rgb;
            vec2 fissure=(reliefSample.rg*2.-1.)*normalScale*(1.-.66*smoothstep(12.,51.,vViewPosition.z));
            normal=normalize(tbn*vec3(fissure,sqrt(max(.025,1.-dot(fissure,fissure)))));
            roughnessFactor=clamp(.22+.76*reliefSample.b,.54,1.);`);
      }
    }
    if(translucent){
      // Weight bent leaf normals by the direction out of the crown. This
      // suppresses sudden light/dark changes across a folded spray while
      // retaining small highlights from the relief in the leaf scan.
      const outward='varying vec3 canopyOutward; varying vec4 canopyEscape; varying float canopySky;\n';
      shader.vertexShader='attribute float crownAccess; attribute vec4 crownOpen;\n'+outward+shader.vertexShader.replace('#include <project_vertex>',`
        vec3 crownRay=vec3(position.x,.055+.54*(position.y-.48)+.18*crownAccess,position.z);
        vec3 ambientRay=mat3(instanceMatrix)*crownOpen.xyz;
        // Rotate the local visibility gradient once per vertex. Normalise
        // scale separately to preserve the amount of anisotropy in the data.
        canopyEscape=vec4(mat3(viewMatrix)*ambientRay/max(.01,length(ambientRay))*min(1.,length(crownOpen.xyz)),crownOpen.w);
        canopyOutward=mat3(viewMatrix)*normalize(mat3(instanceMatrix)*crownRay+vec3(0.,.035,0.));
        #include <project_vertex>`);
      shader.fragmentShader=outward+shader.fragmentShader;
      // The Three lighting pass has already attenuated the source for shadows
      // and distance. Transmitted light therefore vanishes with the source.
      const direct=T.ShaderChunk.lights_lambert_pars_fragment.replace(
        'vec3 irradiance = dotNL * directLight.color;',
        `float back=max(-dot(geometryNormal,directLight.direction),0.0);
         float forward=max(-dot(geometryViewDir,directLight.direction),0.0);
         // Bright, thinner portions of the scan transmit the most light.
         // Keep lit edges in the shadowed-light loop, never emissive at night.
         float thin=smoothstep(.011,.215,material.diffuseColor.g);
         float lobe=forward*forward;
         float wrap=.17+.83*dotNL;
         float rim=1.-saturate(abs(dot(geometryViewDir,geometryNormal)));
         float trans=(.25+.75*back)*(.39+.61*thin);
         // A narrow forward lobe catches the sun on a leaf seen against
         // the sky. Dense clusters scatter less than exposed terminal tips.
         vec3 through=vec3(1.36,1.09,.55)*trans*(.49+.53*lobe+1.54*lobe*lobe)*(.60+.51*canopySky);
         vec3 edge=vec3(1.,.95,.68)*rim*rim*thin*(.08+.65*lobe);
         float towardGap=dot(canopyEscape.xyz,directLight.direction);
         float openSide=smoothstep(.04,.82,canopyEscape.w+.45*towardGap);
         // Narrow-angle yellow-green transmission for leaf clusters seen
         // against the sun. Attenuate it when adjacent leaves block the sun.
         float glint=(.16+.84*lobe*lobe)*thin*(.22+rim);
         vec3 scatter=vec3(1.22,1.01,.43)*glint*(.35+.65*back);
         vec3 irradiance=(vec3(wrap)*mix(.65,1.09,openSide)+through*mix(.55,1.40,openSide)
                          +edge+scatter*openSide)*directLight.color;
         float against=back*(.31+.69*lobe)*(.43+.57*canopySky);
         irradiance+=canopyFinish*directLight.color*vec3(.81,.60,.216)*against*thin;
         // A waxy highlight on exposed tips, with a wide lobe so a change
         // in camera heading does not produce flickering pinpoints.
         vec3 midway=directLight.direction+geometryViewDir;
         float sheen=max(0.,dot(geometryNormal,midway)*inversesqrt(max(.001,dot(midway,midway))));
         float sheen4=sheen*sheen*sheen*sheen;
         irradiance+=directLight.color*vec3(.66,.72,.52)*sheen4*sheen4*sheen4*thin*openSide;`)
        .replace('reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
         // Occlude only the diffuse hemisphere, leaving shadowed direct
         // light to the shadow map. At dusk the cool sky catches thin rims
         // on the underside as well. The effect goes to zero in darkness.
         float lowLight=1.-smoothstep(.11,.71,irradiance.g);
         float fringe=1.-saturate(abs(dot(geometryNormal,geometryViewDir)));
         vec3 leafFill=mix(vec3(.63,.824,1.12),vec3(1.32,1.36,1.21),canopySky);
         float return30=smoothstep(.07,.82,canopyEscape.w)*(.54+.46*canopySky);
         leafFill+=vec3(.16,.21,.084)*return30;
         leafFill+=vec3(.21,.26,.43)*lowLight;
         float inner=1.-smoothstep(.16,.84,canopySky);
         leafFill+=canopyFinish*inner*mix(vec3(.26,.31,.29),vec3(.37,.50,.67),lowLight);
         float transmission=(.044+fringe*.16)*(.34+.66*canopySky);
         vec3 cooler=vec3(.69,.87,1.)*transmission*sqrt(max(0.,material.diffuseColor.g));
         reflectedLight.indirectDiffuse+=irradiance*BRDF_Lambert(leafFill*material.diffuseColor+cooler);`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',direct);
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        // Scatter the normal lobes across the scanned spray, including its
        // underside, at a frequency set by the scan rather than screen pixels.
        // Use differences inside the leaf scan to break up the flat card's
        // highlight. Fade the effect as individual leaflets become subpixel.
        float facet=clamp(2.7*diffuseColor.g-.36,-.28,.29);
        float leafNear=1.-smoothstep(9.,29.,length(vViewPosition));
        vec2 blade=vec2(dFdx(diffuseColor.g),dFdy(diffuseColor.g));
        blade=clamp(blade*2.7,vec2(-.29),vec2(.29));
        normal=normalize(normal+vec3(blade,0.)*leafNear);
        normal=normalize(normal*.54+canopyOutward*.45+canopyEscape.xyz*.72
                        +mat3(viewMatrix)*vec3(facet,.16+facet,-.63*facet));`);
    }
    if(!measuredStem){
      sheet??=foliageSheet()
      shader.uniforms.leafSheet={value:sheet}
      // A single decision per shoot keeps each blade attached to its stem.
      // Share it between colour and depth, independent of wind and lens.
      shader.vertexShader='attribute float sprayCode; varying float shootTile;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        float part=floor(sprayCode/64.);
        float rank=fract((mod(sprayCode,64.)+.5)/64.+fract(habit*.733));
        bool retained=rank<botany.y;
        shootTile=retained?(rank<botany.z*.84?7.:botany.x):-1.;
        if(shootTile<0.){
          // The bare twig occupies one full texture, while each species
          // tile contains two half-width sprays. Never crop a twig in half.
          if(part<1.5)vMapUv.x=clamp(2.*vMapUv.x-part,0.,1.);
          else if(part<2.5||(!retained&&botany.y>0.))gl_Position=vec4(2.,2.,2.,1.);
        }else{
          vec2 tile=vec2(mod(shootTile,2.),4.-floor(shootTile*.5));
          vMapUv=(tile+clamp(vMapUv,.004,.996))*vec2(.5,.20);
        }`)
      shader.fragmentShader='uniform sampler2D leafSheet; varying float shootTile;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        if(shootTile<0.){
          #include <map_fragment>
        }else{
          diffuseColor*=texture2D(leafSheet,vMapUv);
        }`)
    }
  };
  material.customProgramCacheKey=()=>scanned?'canopy-scan-v6':measuredStem?'canopy-oak-stem-v5':translucent?'canopy-leaf-v9':'canopy-height-v4';
  return material;
}

// Leaf clusters used by the individually modelled courtyards and verges.
// Their instance transforms were authored for unit cards. Keep the root at
// z=0, bend the midrib and droop one side to break coplanar outlines.
export function leafSprayGeometry(){
  const g=new T.PlaneGeometry(1,1,4,3),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),t=p.getY(i)+.5;
    p.setZ(i,Math.sin(t*2.71)*(.13-.75*x*x)+.25*x*t);
    p.setY(i,t-.5-.29*x*x*t);
  }
  g.computeVertexNormals();
  return g;
}
