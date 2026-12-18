import * as T from 'three';
import {finishQuality} from './lighting-budget.js';

// Tags are constant over each triangle. The rig stays at one draw per moving
// part, even with distinct skin, fabric, polished surfaces and reflective tape.
export const SKIN=1,FABRIC=2,HAIR=3,SHELL=4,GLASS=5,TAPE=6;
export function finish(color){
  switch(color){
    case 0xce8965:case 0xb16a50:case 0xd68e65:case 0xcc8861:case 0x8d473c:case 0xba6b59:return SKIN;
    case 0xca5532:case 0x9c3927:case 0xeb7641:case 0x273b50:case 0x2b4257:
    case 0x206462:case 0x397d75:case 0x123f44:case 0x174f51:case 0x9b422c:
    case 0x18303b:case 0x386761:case 0xed794d:return FABRIC;
    case 0x332422:case 0x482e25:case 0x3b2922:case 0x402920:case 0x56362c:case 0x603924:return HAIR;
    case 0x168887:case 0x105451:case 0x8db2af:case 0xc98b52:return SHELL;
    case 0x362320:case 0x603b27:case 0xffedd9:case 0x221b19:return GLASS;
    case 0xd9e5db:case 0xfff7ec:return TAPE;
    default:return 0;
  }
}
export function studentMaterial(){
  const surface=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78});
  surface.onBeforeCompile=shader=>{
    shader.uniforms.fabricFinish=finishQuality;
    shader.fragmentShader='uniform float fabricFinish;\n'+shader.fragmentShader;
    const header='varying vec3 threadCoord; varying vec2 finishAO;\n';
    shader.vertexShader=header+'attribute vec2 surfaceData;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      threadCoord=position*vec3(1.,length(modelMatrix[1].xyz),1.);
      finishAO=surfaceData;`);
    shader.fragmentShader=header+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      float tag=floor(finishAO.x+.5);
      float weave=float(tag==2.);
      float skinMask=float(tag==1.);
      float gloss=float(tag==4.||tag==5.);
      vec2 threadUV=threadCoord.xy+threadCoord.z*vec2(.67,.39);
      // Camera derivatives fade individual threads before they alias in motion.
      float px=max(length(dFdx(threadCoord)),length(dFdy(threadCoord)));
      vec2 rib=threadUV*vec2(1260.,1410.);
      float grain=sin(dot(rib,vec2(.71,.71)))*sin(dot(rib,vec2(-.70,.70)));
      float yarn=(1.-smoothstep(.00085,.003,px))*weave*grain;
      float fleck=sin(329.*threadUV.x+sin(threadUV.y*295.))*cos(257.*threadUV.y+sin(153.*threadUV.x));
      if(tag==3.){
        float lock=atan(threadCoord.x,threadCoord.z)+threadCoord.y*3.5+.14*sin(threadCoord.y*28.);
        float strand=sin(187.*lock)*.082+sin(63.*lock)*.13+sin(29.*lock-.54)*.07;
        diffuseColor.rgb*=1.+strand*(1.-smoothstep(.001,.006,px));
      }
      diffuseColor.rgb*=1.+yarn*.13+fleck*(weave*.053+skinMask*.015)*(1.-smoothstep(.003,.011,px));
      diffuseColor.rgb*=finishAO.y;`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=tag==5.?.24:tag==4.?.34:tag==3.?.51:tag==1.?.57:tag==2.?.82+.06*yarn:.69;`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      float stitchHeight=.000094*yarn+.00018*weave*fleck*(1.-smoothstep(.002,.009,px));
      vec3 tangentU=cross(dy,normal),tangentV=cross(normal,dx);
      vec3 perturb=dFdx(stitchHeight)*tangentU+dFdy(stitchHeight)*tangentV;
      normal=normalize(normal-sign(dot(dx,tangentU))*perturb/max(1.e-9,abs(dot(dx,tangentU))));`)
      .replace('#include <opaque_fragment>',`
      float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float edge=pow(1.-facing,2.6);
      float upness=clamp(.5+.5*dot(normal,viewMatrix[1].xyz),0.,1.);
      vec3 skyBounce=vec3(.038,.058,.081)*upness*(.14+edge);
      vec3 base=diffuseColor.rgb;
      vec3 bounce=reflectedLight.indirectDiffuse;
      // Retain a warm terminator on cheeks and fingers without lighting the
      // whole body in deep shade. Knit and hair have a broad grazing sheen.
      outgoingLight+=skinMask*(bounce*vec3(.47,.30,.25)+vec3(.079,.024,.014)*edge*finishAO.y);
      outgoingLight+=weave*(base*.028+vec3(.19,.19,.22)*edge*(bounce+.018));
      outgoingLight+=skyBounce*(.24+gloss*1.4+weave*.4+float(tag==3.)*.89);
      outgoingLight+=base*(.011+.155*float(tag==6.));
      float close37=fabricFinish*(1.-smoothstep(5.,18.,length(vViewPosition)));
      float soft37=smoothstep(.08,.95,1.-facing);
      vec3 lit37=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
      // Broad cloth fibres catch skylight along folds. Keep ambient occlusion at seams.
      outgoingLight+=close37*finishAO.y*weave*soft37*
         (vec3(.057,.074,.098)*upness+lit37*.124);
      outgoingLight+=close37*skinMask*mix(vec3(.24,.074,.035),vec3(.079,.037,.019),facing)*
         (bounce+.35*lit37)*finishAO.y;
      outgoingLight+=close37*gloss*edge*upness*vec3(.085,.114,.146);
      #include <opaque_fragment>`);
  };
  return surface;
}
