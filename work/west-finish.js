// West Mall and University Boulevard. Each pane has a stable room assignment,
// independent of the camera, mesh order, and GPU precision at the edge of a bay.
const housing=new Set(['VBL10310','VBL10311','VBL10312','VBL10468','VBL10212','VBL10175','VBL10383','VBL10378',
  'way/328507949','way/328507950','way/328507951','way/328507952','way/1011390976']);
// Keep the retail podium on its own lighting schedule below the apartments.
const mixedUse=new Set(['way/1130828876','way/1130828891']);
export function roomLayout(points,site,finish){
  const a=points[0],b=points[2],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,z=(a[2]+b[2])/2;
  const home=mixedUse.has(site)?y>107.6:housing.has(site)&&y>90;
  const door=finish==='warmglass',hall=site==='VBL10139'||(site==='way/671020877'&&y>104.3&&finish==='glass');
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

// Opaque masonry uses world-space textures. Reuse its spare UVs to interpolate
// terrain grade along a wall, including basement faces buried below the DEM.
export function wallGradeUV(points,ground){
  if(points.length!==4)return;
  const [a,b,,d]=points;
  if(Math.abs(a[1]-b[1])>.02||Math.abs(d[1]-a[1])<1.1||
     (a[0]-b[0])**2+(a[2]-b[2])**2<1.21)return;
  const l=ground(a[0],a[2]),r=ground(b[0],b[2]);
  return [l,0,r,0,r,1,l,1];
}

// Reuse the existing paired furniture and back-wall atlas. Coordinates for
// tall curtain walls repeat only at floor boundaries, never mid-window.
export const roomsGLSL=`
  vec2 ext=edges27.xy+edges27.zw;
  vec2 bays=max(vec2(1.),floor(ext/vec2(3.8,4.15)+.5));
  vec2 panel=faceST*bays;
  vec2 uv=fract(panel);
  // Interpolation can undershoot a whole index by one ULP at oblique angles.
  float roomID=floor(westRoom.x+.5);
  float role=floor(roomID*.125);
  float variant=mod(roomID+floor(panel.x)+3.*floor(panel.y),8.);
  // Fade to the room's average before the furniture is subpixel. Keep the
  // window light, blinds and occupancy on the skyline without atlas reads.
  vec2 pixel=fwidth(panel);
  float detail=1.-smoothstep(66.,115.,length(vViewPosition));
  vec3 interior=role==0.?vec3(.23):vec3(.42,.40,.36);
  if(detail>0.){
    vec3 ray=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
    vec3 N=inverseTransformDirection(normal,viewMatrix);
    vec3 U=normalize(vec3(N.z+.0001,0.,-N.x));
    // Intersect the ray with the room returns before sampling the back wall.
    // At a grazing angle the jamb or ceiling occludes the desk behind it.
    vec2 shift=-vec2(dot(ray,U),ray.y)/max(.43,abs(dot(ray,N)));
    vec2 slope=shift*vec2(.57,.82)/max(ext/bays,vec2(1.6,1.9));
    vec2 hit=mix(uv,1.-uv,step(vec2(0.),slope))/max(abs(slope),vec2(.0001));
    float depth=min(1.,min(hit.x,hit.y));
    vec2 back=uv+slope*depth;
    vec2 front=clamp(uv+.23*slope,.01,.99);
    vec2 origin=vec2(variant,5.-role)+.035;
    // Clamp the mip level so neighbouring atlas cells do not bleed through.
    float lod=clamp(log2(max(1.,max(pixel.x*192.,pixel.y*128.))),0.,3.);
    vec3 wall=textureLod(insideAtlas,(origin+vec2(0.,6.)+.93*back)/vec2(8.,12.),lod).rgb;
    vec4 furniture=textureLod(insideAtlas,(origin+.93*front)/vec2(8.,12.),lod);
    bool readingLamp=role==1.&&mod(variant,3.)>.5;
    vec2 glow=readingLamp?(back-vec2(mix(.74,.26,mod(variant,2.)),.52))*vec2(2.6,2.2)
                         :(back-vec2(.5,.86))*vec2(1.67,2.65);
    float halo=max(0.,1.-dot(glow,glow));
    wall*=.83+.53*halo*halo;
    float plane=hit.y<hit.x?(slope.y>0.?.53:.13):.36;
    wall=mix(vec3(plane*(.47+.64*depth)),wall,smoothstep(.92,1.,depth));
    interior=mix(interior,mix(wall,furniture.rgb,furniture.a*smoothstep(.17,.28,depth)),detail);
  }
  vec2 rim=min(uv,1.-uv);
  float shade=.58+.42*smoothstep(.0,.125,min(rim.x,rim.y));
  float hem=.992-.059*variant;
  float blind=smoothstep(hem-.5*pixel.y,hem+.5*pixel.y+.002,uv.y)*step(.5,role)*step(role,2.);
  float slat=groove(uv.y*31.,.09);
  interior=mix(interior,vec3(.67,.63,.56)*(.76-.18*slat+.24*smoothstep(hem,hem+.024,uv.y)),blind);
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
