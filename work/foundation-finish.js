import * as T from 'three';
import {aggregateTexture} from './thunderbird-pavement.js';

// Poured retaining wall panels follow the real DEM sections. The second
// coordinate measures metres down from the level first floor. No doors or
// windows are placed below their existing sill elevations.
export function retainingWall(){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide});
  m.onBeforeCompile=shader=>{
    shader.uniforms.wallGrain={value:aggregateTexture()};
    shader.vertexShader='varying vec2 wallMetric;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwallMetric=uv;');
    shader.fragmentShader='varying vec2 wallMetric;uniform sampler2D wallGrain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 panelUV=wallMetric/vec2(1.83,.92);
      vec2 pixel=fwidth(panelUV);
      vec2 cut=abs(fract(panelUV+.5)-.5);
      vec2 seam=(1.-smoothstep(vec2(.002),vec2(.009)+pixel*.62,cut))*(1.-smoothstep(.009,.05,pixel));
      float tie=length((abs(fract(panelUV)-.5)-vec2(.355,.25))*vec2(1.83,.92));
      float holes=(1.-smoothstep(.009,.023+pixel.x,tie))*(1.-smoothstep(.009,.04,max(pixel.x,pixel.y)));
      float fleck=texture2D(wallGrain,wallMetric*.96).r-.5;
      float rain=texture2D(wallGrain,wallMetric*vec2(.38,.035)).r-.5;
      float shade=fract(dot(mod(floor(panelUV),14.),vec2(.447,.331)));
      diffuseColor.rgb*=.955+.09*shade+.68*fleck+.31*rain;
      diffuseColor.rgb*=1.-.36*max(seam.x,seam.y)-.44*holes;
      diffuseColor.rgb*=.68+.32*smoothstep(.05,.30,wallMetric.y);
    `);
  };
  return m;
}
