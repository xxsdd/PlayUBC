import * as T from 'three';
import detailURI from './parkade-median-field.png';
import {crowns,groveUniforms} from './parkade-grove.js';
import {stoneWear,asphaltWear} from './pavement-weather.js';

let materialField;
export function studyPavement(shader){
  if(!materialField){
    materialField=new T.TextureLoader().load(detailURI);
    materialField.anisotropy=8;
  }
  Object.assign(shader.uniforms,groveUniforms,{medianField:{value:materialField}});
  const canopy=crowns.map(([u,v,h,r])=>
    'occlusion=max(occlusion,crownShade(localUV,vec2('+u.toFixed(2)+','+v.toFixed(2)+'),'+(h*.91).toFixed(2)+','+r.toFixed(2)+',edgeNoise));').join('\n');
  shader.fragmentShader=`
    ${stoneWear}
    ${asphaltWear}
    uniform sampler2D medianField;
    uniform vec2 groveSun;
    uniform float groveDirect,groveSeason,groveDay,groveDamp;
    float crownShade(vec2 p,vec2 root,float crownY,float radius,float variation){
      vec2 delta=p-root+groveSun*crownY;
      vec2 dir=groveSun/max(.05,length(groveSun));
      delta-=dir*dot(delta,dir)*.35;
      return 1.-smoothstep(.81,1.19,length(delta)/radius+variation);
    }
  `+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    vec2 offsetXZ=turfXZ-vec2(467.468,646.863);
    vec2 localUV=vec2(dot(offsetXZ,vec2(.874,-.486)),dot(offsetXZ,vec2(.486,.874)));
    float along=localUV.y,across=localUV.x;
    float boulevard=(1.-smoothstep(12.,27.,abs(along)))*smoothstep(-76.,-61.,across)*(1.-smoothstep(17.,30.,across));
    float corridor=(1.-smoothstep(14.,25.,abs(across)))*smoothstep(-17.,-6.,along)*(1.-smoothstep(100.,116.,along));
    float extent=max(boulevard,corridor);
    vec4 field=texture2D(medianField,vMapUv);
    float lane=extent*localCover.r, lawn=extent*localCover.b;
    float moisture=groveDamp*lane;
    float longGrain=texture2D(streetTex,vec2(across*.69,along*.075)).g;
    float skyTrack=field.r*(.64+.51*longGrain);
    float rockGrain=texture2D(roadChips,turfXZ*.69).r;
    diffuseColor.rgb*=1.-lane*(.095+.16*skyTrack+.58*field.b);
    diffuseColor.rgb*=1.-extent*max(0.,2.*field.a-1.)*(.32+.16*groveDamp);
    diffuseColor.rgb*=1.-moisture*(.15+.14*field.r);
    roughnessFactor=mix(roughnessFactor,.88-.14*skyTrack-groveDamp*(.27+.28*skyTrack),lane);
    vec2 pitch27=fwidth(localUV);
    float pixel27=max(pitch27.x,pitch27.y);
    float seal27;
    float raw27=localCover.r*(1.-smoothstep(.23,.41,diffuseColor.g));
    float edge27=clamp(2.4*(1.-textureLod(localMask,vMapUv,3.).r),0.,1.);
    vec2 roadWear27=wornTar27(diffuseColor.rgb,localUV,pixel27,chips,raw27*closeRange,
                skyTrack,edge27,seal27);
    roadWear27+=wornStone27(diffuseColor.rgb,localUV,vec2(1.55,1.77),0.,pixel27,
                chips,localCover.g*closeRange);
    roughnessFactor=clamp(roughnessFactor-seal27,.38,.99);
    vec3 dormant=vec3(.080,.078,.037)*(.63+.92*field.g)*(.72+.63*rockGrain);
    float soil=smoothstep(.67,.95,field.g);
    vec3 straw=mix(dormant,vec3(.101,.075,.041)*(.72+.56*rockGrain),soil*.82);
    float strawFibres=dot(texture2D(turfPhoto,mat2(.79,.61,-.61,.79)*turfXZ*.62).rgb,vec3(.31,.55,.14));
    straw*=clamp(.40+5.1*strawFibres,.50,1.54)*clamp(.58+1.07*tufts.g,.65,1.42);
    diffuseColor.rgb=mix(diffuseColor.rgb,straw,lawn*(1.-groveSeason)*.77);
    diffuseColor.rgb*=1.-lawn*groveSeason*(.10+.25*soil);
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec2 turned27=mat2(.874,-.486,.486,.874)*roadWear27;
    normal=normalize(normal+mat3(viewMatrix)*vec3(turned27.x,0.,turned27.y));`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(extent>.001){
      float edgeNoise=.15*sin(localUV.x*1.6+sin(localUV.y*.91))+.09*sin(localUV.y*2.3+localUV.x*.31);
      float occlusion=0.;
      ${canopy}
      float leafGap=texture2D(turfBlades,turfXZ*.59).g;
      float glints=smoothstep(.37,.53,leafGap)*smoothstep(.39,.57,texture2D(roadChips,turfXZ*.14).r);
      float shade=groveDirect*groveSeason*extent*occlusion*(1.-glints*.43);
      outgoingLight*=mix(vec3(1.),vec3(.115,.18,.32),shade);
      float grazing=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
      float reflection=moisture*groveDay*grazing*(.19+.47*skyTrack)*(.74+.48*rockGrain);
      outgoingLight=mix(outgoingLight,vec3(.39,.43,.47),reflection*.43);
    }
    #include <opaque_fragment>`);
}
