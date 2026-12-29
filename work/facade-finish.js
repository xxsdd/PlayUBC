import {finishQuality} from './lighting-budget.js';

// Desktop wall batches already bind the photographs and their slope maps.
// Share the quality switch with the existing materials. Oak and walnut reuse
// one compiled program, so the grain direction must follow the material.
export function facadeUV(shader,scans,site){
  shader.uniforms.facadeQuality=finishQuality;
  shader.uniforms.woodStock={value:scans.some(scan=>scan.id==='oak')?1:
    scans.some(scan=>scan.id==='walnut')?-1:0};
  shader.fragmentShader='uniform float facadeQuality,woodStock;\n'+shader.fragmentShader;
  // CHBE has a separate blue-grey running bond. Keep the survey aligned
  // with its relief. This site already uses its own program cache key.
  return `
    bool premium=facadeQuality>.9;
    bool upright=premium&&abs(wn.y)<.25;
    bool rolledMetal=premium&&skin>2.5&&skin<4.5&&wn.y<.79;
    bool boards=upright&&skin>4.5&&woodStock!=0.;
    bool crossGrain=boards&&woodStock>0.;
    bool firedClay=${site==='VBL10062'?'false':'upright&&skin>1.5&&skin<2.5'};
    float footprint=max(abs(du.y),abs(dv.y));
    float resolved=visibility*(1.-smoothstep(.013,.066,footprint));
    if(boards){
      // Start each cut at a different point in the stock. Only the photo
      // shifts, never its derivatives, so mip levels stay stable at joints.
      float plank=floor(stageP.y/.16);
      coordinates.x+=2.28*fract(plank*.381966);
      if(crossGrain){
        coordinates=coordinates.yx; du=du.yx; dv=dv.yx;
      }
    }
    if(firedClay){
      // The 16-course survey wraps 6 texels inside the mortar bed.
      // Offset complete runs there, breaking vertical stain repetition.
      float run=floor(coordinates.y/1.54+.012);
      coordinates.x+=1.54*fract(run*.381966);
    }`;
}

export const facadeRelief=`
  if(crossGrain)slope=slope.yx;
  if(firedClay){
    // Pick out lime and pale inclusions in the original scan. Returning
    // a little neutral light here keeps red brick dye out of mortar.
    float lime=smoothstep(.80,1.03,pigment.g/max(.05,pigment.r))
              *smoothstep(.68,1.36,value)*resolved*weight;
    vec3 base=diffuseColor.rgb;
    float lightness=dot(base,vec3(.41,.49,.1));
    diffuseColor.rgb=mix(base,vec3(1.04,1.,.92)*lightness,lime*.48);
    diffuseColor.rgb*=1.-.18*resolved*min(1.,dot(slope,slope)*4.);
  }`;

export const facadeLustre=`
  if(boards){
    // Slightly round the sawn edges rather than darkening the entire joint.
    float edge=fract(stageP.y/.16+.5)-.5;
    float aa=.008+footprint*2.4;
    float lip=resolved*(1.-smoothstep(.008,.048+aa,abs(edge)));
    normal=normalize(normal-mat3(viewMatrix)*ty*(clamp(edge/aa,-1.,1.)*lip*.34));
  }
  if(rolledMetal){
    // The supplied raised diamond pattern is tread plate. Retain it on
    // upward-facing surfaces. Roll the other faces into brushed stock with
    // long, narrow striations parallel to the longer extrusion dimension.
    vec2 span=edges27.xy+edges27.zw;
    bool post=span.x<span.y;
    vec2 freq=post?vec2(1.75,.036):vec2(.036,1.75);
    float tooth=textureGrad(detailBits,coordinates*freq,du*freq,dv*freq).g-.5;
    float steel=step(3.5,skin);
    vec3 eye=normalize(vViewPosition);
    float grazing=1.-clamp(dot(normal,eye),0.,1.);
    vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
    float sky=smoothstep(-.34,.36,ray.y);
    // A diffuse, cool upper hemisphere and a darker ground return.
    // Modulate incident light so unlit recesses and nights stay dark.
    vec3 bounce=mix(vec3(.89,.865,.80),vec3(1.07,1.14,1.22),sky);
    diffuseColor.rgb*=mix(vec3(1.),bounce*(1.+tooth*.14+.22*grazing*grazing),visibility);
    roughnessFactor=mix(roughnessFactor,.43-.11*steel+.12*tooth,visibility);
    metalnessFactor=mix(metalnessFactor,.33+.12*steel,visibility);
    vec3 toolAxis=post?tx:ty;
    normal=normalize(normal+mat3(viewMatrix)*toolAxis*(tooth*.084*resolved));
  }`;
