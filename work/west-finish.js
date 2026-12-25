// West Mall and University Boulevard. Each pane has a stable room assignment,
// independent of the camera, mesh order, and GPU precision at the edge of a bay.
const housing=new Set(['VBL10310','VBL10311','VBL10312','VBL10468']);
export function roomLayout(points,site,finish){
  const a=points[0],b=points[2],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,z=(a[2]+b[2])/2;
  const home=housing.has(site)&&y>90;
  const door=finish==='warmglass',hall=site==='VBL10139';
  const block=home?2.4:4.8;
  // Quantize in the campus frame so adjacent panes in an office share light.
  const u=Math.floor((x*.882948-z*.469472)/block),v=Math.floor((x*.469472+z*.882948)/block);
  let n=Math.imul(u,73856093)^Math.imul(v,19349663)^Math.imul(Math.floor(y/3.1),83492791);
  n=Math.imul(n^(n>>>16),0x45d9f3b);n^=n>>>16;
  const level=(n&255)/255,variant=(n>>>8)&7;
  const role=hall?0:door?3:home?1:site==='VBL10386'?4:2;
  const strength=door?.63:hall?.53:level<(home?.61:.43)?.42+((n>>>11)&15)*.035:.023;
  return [role*8+variant,strength];
}

// Reuse the existing paired furniture and back-wall atlas. Coordinates for
// tall curtain walls repeat only at floor boundaries, never mid-window.
export const roomsGLSL=`
  vec3 ray=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  vec3 N=inverseTransformDirection(normal,viewMatrix);
  vec3 U=normalize(vec3(N.z+.0001,0.,-N.x));
  vec2 ext=edges27.xy+edges27.zw;
  vec2 bays=max(vec2(1.),floor(ext/vec2(3.8,4.15)+.5));
  vec2 panel=faceST*bays;
  vec2 uv=fract(panel);
  // Interpolation can undershoot a whole index by one ULP at oblique angles.
  float roomID=floor(westRoom.x+.5);
  float role=floor(roomID*.125);
  float variant=mod(roomID+floor(panel.x)+3.*floor(panel.y),8.);
  vec2 shift=vec2(dot(ray,U),ray.y)/max(.54,abs(dot(ray,N)));
  vec2 back=clamp(uv-.19*shift,.01,.99);
  vec2 front=clamp(uv-.055*shift,.01,.99);
  vec2 origin=vec2(variant,5.-role)+.035;
  vec3 wall=texture2D(insideAtlas,(origin+vec2(0.,6.)+.93*back)/vec2(8.,12.)).rgb;
  vec4 furniture=texture2D(insideAtlas,(origin+.93*front)/vec2(8.,12.));
  vec3 interior=mix(wall,furniture.rgb,furniture.a);
  vec2 rim=min(uv,1.-uv);
  float shade=.58+.42*smoothstep(.0,.125,min(rim.x,rim.y));
  float blind=smoothstep(.985-.049*variant,1.-.049*variant,uv.y)*step(.5,role)*step(role,2.);
  float slat=groove(uv.y*31.,.09);
  interior=mix(interior,vec3(.7,.67,.57)*(.95-.32*slat),blind);
  float falloff=.69+.39*uv.y+.11*sin(uv.x*3.14159);
  vec3 lamp=role==1.||role==0.?vec3(1.47,.87,.42):mix(vec3(1.3,.98,.64),vec3(1.04,1.08,1.05),variant*.10);
  diffuseColor.rgb*=shade*(skin>10.5&&skin<11.5?.26:.42);
  float facets=1.-.38*smoothstep(2.7,5.,ext.y);
  totalEmissiveRadiance+=shade*interior*falloff*mix(vec3(.09),lamp*westRoom.y*facets,terminalNight);
`;

// Real fixture centres in world metres. A small bounded list per building
// gives the canopy, soffit and approach paving spill without point lights.
export function porchWash(shader,fixtures){
  const lights=new Float32Array(12*4);
  lights.set(fixtures.flat());
  shader.uniforms.westLamps={value:lights};
  shader.uniforms.westLampCount={value:fixtures.length};
  shader.fragmentShader='uniform vec4 westLamps[12];uniform int westLampCount;\n'+shader.fragmentShader;
  return `
    if(westLampCount>0&&length(vViewPosition)<165.){
      float spill=0.;
      float canopy=0.;
      vec3 surfaceN=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
      for(int j=0;j<westLampCount;j++){
        vec4 lamp=westLamps[j];
        vec3 toLamp=lamp.xyz-stageP;
        float d2=dot(toLamp,toLamp);
        float reach=1.-d2*lamp.w;
        if(reach<=0.)continue;
        float incidence=dot(surfaceN,toLamp)*inversesqrt(max(d2,.0001));
        spill+=reach*reach*(.23+.77*max(0.,incidence));
        canopy=max(canopy,max(incidence,0.)*smoothstep(.58,.96,reach)*step(0.,toLamp.y));
      }
      spill*=1.-smoothstep(115.,165.,length(vViewPosition));
      diffuseColor.rgb*=1.-.36*canopy*range;
      totalEmissiveRadiance+=terminalNight*diffuseColor.rgb*vec3(1.45,.9,.44)*min(1.28,spill);
    }`;
}
