// Resolve hemispherical visibility and first-bounce colour from the same
// campus-metre grid as the original sky probes. This is a diffuse approximation;
// signs, sunlight and already bright emissive pixels are not light receivers.
export const exterior=String.raw`
uniform sampler2D outdoor;
uniform vec3 outdoorSun;
uniform vec4 skyState; // foliage, direct sky weight, cloud cover, twilight

vec3 outsideFill(vec3 c,vec3 eye,vec3 n,float occlusion){
  vec3 worldPos=(worldCamera*vec4(eye,1.)).xyz;
  vec3 N=mat3(worldCamera)*n;
  // At a subpixel joint the two shortest depth differences can point
  // into the recess. Never gather floor bounce as if it were an overhang
  // below the eye. Vertical surfaces still receive the low wall wash.
  float below=smoothstep(.1,1.05,-dot(eye,upView));
  float facingFloor=below*smoothstep(.19,.69,-N.y);
  N=mix(N,vec3(0.,1.,0.),facingFloor);
  float vertical=clamp(1.-abs(N.y),0.,1.);
  vec2 fieldUV=(worldPos.xz+N.xz*1.48-grid.xy)/384.;
  // During a streaming handoff both adjacent working sets have a complete
  // 124 m radius. A radial, camera-centred fade avoids moving tile seams.
  float dist=length(eye);
  vec2 edge=min(fieldUV,1.-fieldUV);
  float local=(1.-smoothstep(88.,123.,dist))*smoothstep(.004,.025,min(edge.x,edge.y));
  if(local<.0001)return c;
  vec4 cell=texture2D(probes,fieldUV);
  vec2 uv=clamp(fieldUV,vec2(.003),vec2(.997))*vec2(1.,.5);
  vec4 bent=texture2D(outdoor,uv);
  vec4 land=texture2D(outdoor,uv+vec2(0.,.5));
  float h=max(0.,worldPos.y-(cell.a*160.-16.));
  float low=1.-smoothstep(1.25,11.5,h);
  float sky=mix(cell.g,cell.r,low);
  vec2 opening=(bent.rg-128./255.)*1.36;
  float wallFacing=clamp(dot(opening,N.xz),-.7,.7);
  float blocked=clamp((1.-sky)-wallFacing*.59,0.,.87);
  float foliage=mix(bent.a,bent.b,mix(.16,1.,skyState.x))*low;
  float diffuse=1.-smoothstep(mix(.21,.08,night),mix(.92,.52,night),lum(c));
  float weight=local*(1.-smoothstep(14.,32.,h))*diffuse;
  // Sky obstruction has a cooler penumbra. Skylight from the visible portion
  // of the hemisphere restores detail on exterior faces oriented to the gap.
  vec3 trans=vec3(1.)-blocked*mix(vec3(.945,.841,.681),vec3(.63,.54,.46),night);
  trans-=foliage*mix(vec3(.285,.191,.185),vec3(.23,.175,.145),night);
  trans+=max(wallFacing,0.)*vec3(.06,.145,.218)*(1.-.48*night);
  vec3 shaded=c*max(vec3(.28),trans);
  // A lit wall opposite the receiver is strongest if its outward normal
  // faces the sun. Cloud cover flattens this term, while skylight remains.
  float facingSun=clamp(.5+dot(opening,outdoorSun.xz),0.,1.);
  float clear=skyState.y;
  float dusk=skyState.w;
  vec3 sunTint=mix(vec3(1.,.834,.66),vec3(1.22,.65,.32),dusk);
  vec3 pavement=mix(vec3(.66,.67,.74),vec3(1.0,.91,.75),land.r);
  vec3 grass=mix(pavement,vec3(.48,.74,.345),land.g);
  float roadReturn=land.r*(.30+.70*sky)*(1.-.56*foliage);
  vec3 groundBounce=grass*roadReturn*(.46+.54*max(0.,-N.y)+.52*vertical)*(.44+.56*low);
  float facade=cell.b/3.5*(.57+.64*clear*facingSun+.32*skyState.z);
  float receive=mix(1.,.58,occlusion);
  vec3 reflectance=clamp(sqrt(max(c,vec3(0.)))*1.94,vec3(.042),vec3(1.));
  vec3 dayReturn=(facade*sunTint*(.68*c+.083*reflectance)
      +groundBounce*(.047+.081*clear)*(.7*c+.29*reflectance)
      +vec3(.012,.023,.009)*foliage*reflectance)*(1.-night);
  // Broad spill in otherwise dark corners. The source fields are spatial
  // proxies for first-storey glazing and road fixtures, not illuminated signs.
  float lamp=land.a*low*(.4+.6*vertical);
  float glazing=land.b*(.25+.75*low)*(.80+.20*max(0.,N.y));
  vec3 nightReturn=night*(vec3(.081,.043,.017)*glazing+vec3(.044,.025,.009)*lamp)
      *(.16+1.4*reflectance)*(1.-.33*foliage);
  // The base lookup is 1.48 m towards the receiver normal. Compare the
  // mirrored probe to detect the warmer side of a trunk, hedge or wall.
  // Use only the diffuse skirt, avoiding a second highlight in the beam.
  if(night>.001&&land.a>.012&&vertical>.08&&h<8.){
    vec2 backUV=uv+vec2(0.,.5)-N.xz*vec2(2.96,1.48)/384.;
    float opposite=textureLod(outdoor,backUV,0.).a;
    float facing28=smoothstep(-.13,.32,land.a-opposite);
    float low28=1.-smoothstep(2.3,8.,h);
    float bounce28=land.a*vertical*facing28*low28*(1.-.35*foliage);
    nightReturn+=night*vec3(.136,.065,.021)*bounce28*(.12+1.4*reflectance);
  }
  // Approximate the visible hemisphere of the ground at the foot of
  // facades. The nearby colour comes from actual grass/paving coverage.
  // The second sample looks out along the normal to avoid pulling green
  // from behind the receiver. Both samples are in the active probe tile.
  float near30=(1.-smoothstep(30.,77.,dist))*(1.-smoothstep(5.,15.,h));
  float down30=smoothstep(.0,.94,-N.y);
  if(tier>1.5 && near30>.001 && vertical+down30>.06){
    vec2 groundUV=uv+vec2(0.,.5)+N.xz*vec2(3.45,1.725)/384.;
    vec4 farLand=textureLod(outdoor,groundUV,0.);
    float exposure30=mix(land.r,farLand.r,.41)*(.37+.63*sky)*(1.-.61*foliage);
    float turf30=smoothstep(.08,.86,.53*land.g+.47*farLand.g);
    vec3 bounce30=mix(vec3(1.,.852,.668),vec3(.52,.81,.279),turf30);
    float height30=1./(1.+.235*h);
    float wrap30=.62*vertical+.96*down30;
    float solid30=near30*wrap30*height30*(1.-.94*below);
    vec3 transfer30=solid30*reflectance*(1.-.84*occlusion);
    dayReturn+=transfer30*bounce30*exposure30*(.083+.24*clear)*(1.-night);
    nightReturn+=transfer30*night*vec3(.17,.081,.033)*
      (.49*farLand.a+.27*land.a+.44*farLand.b)*(1.-.43*foliage);
  }
  // Reconstruct a low-frequency bounce from the two sides of the baked field.
  // Probe radius grows with altitude. Keep the wall-side sample in the open
  // hemisphere so light from the far side of a building does not leak through.
  if(tier>2.&&dist<90.){
    vec2 centre=uv+vec2(0.,.5);
    vec2 axis=vec2(.78,.625);
    vec2 extent=vec2(1.,.5)*(2.5+.22*min(h,6.))/384.;
    vec4 nearA=textureLod(outdoor,centre+extent*(axis+N.xz),0.);
    vec4 nearB=textureLod(outdoor,centre+extent*(N.xz-axis),0.);
    vec4 neighbourhood=.5*(nearA+nearB);
    float up=smoothstep(.28,.94,N.y);
    float focus=low*(1.-smoothstep(57.,90.,dist))*(1.-.83*occlusion);
    vec3 diffuseAlbedo=reflectance*focus;
    // Cool ambient fill below crowns with a warm rim towards a sunlit opening.
    float under=foliage*(.32+.68*sky);
    vec3 openingLight=vec3(.025,.043,.068)*under+
      sunTint*(.019+.052*clear)*facingSun*blocked*(.42+neighbourhood.r);
    dayReturn+=diffuseAlbedo*openingLight*(1.-night);
    float spill=(.38*land.b+.62*neighbourhood.b)*(.37+.63*up);
    vec3 glow=vec3(.168,.084,.031)*spill+vec3(.043,.026,.012)*neighbourhood.a;
    nightReturn+=night*glow*diffuseAlbedo*(1.-.48*foliage);
    shaded+=night*vec3(.0022,.0041,.007)*under*diffuseAlbedo;
  }
  return mix(c,shaded+receive*(dayReturn+nightReturn),weight);
}
`;
