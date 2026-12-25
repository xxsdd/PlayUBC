// Extend the north plaza stone model to surveyed footpaths, open spaces,
// lawns and road margins. Keep the close-up areas' purpose-built materials.
export const districtGround=`
  vec2 surveyUV=vec2(tileUV.x,1.-tileUV.y);
  vec4 localPlan=texture2D(siteTile,surveyUV);
  vec4 wider=textureLod(siteTile,surveyUV,1.75);
  float nearPlan=(1.-smoothstep(45.,78.,length(turfXZ-cameraPosition.xz)))*
                 smoothstep(.012,.12,tileEdge)*land;
  float special=max(northZone,smoothstep(0.,4.,border)*clamp(amount,0.,1.));
  float district=nearPlan*(1.-special);
  float walkMask=0.;
  float driveMask=0.;
  vec2 sitePx=fwidth(site);
  if(district>.001){
    // RGB records paving, grass and vehicle surfaces. Black ink denotes
    // a planting bed, transparent pixels leave the base land use untouched.
    vec3 plan=localPlan.rgb*localPlan.a;
    float inkBed=localPlan.a*max(0.,1.-dot(localPlan.rgb,vec3(1.)));
    float nearDetail=1.-smoothstep(.035,.20,max(sitePx.x,sitePx.y));
    vec3 filtered=mix(plan,smoothstep(vec3(.22),vec3(.78),plan),nearDetail);
    float mapRoad=filtered.b;
    float mapWalk=filtered.r;
    float mapLawn=filtered.g;
    float mapBed=mix(inkBed,smoothstep(.21,.79,inkBed),nearDetail);
    float unmarked=1.-localPlan.a;
    float fallback=mix(unmarked,1.,step(.5,trail));
    // The transit loop has its own road inventory. Outside it, trust
    // complete survey polygons over the old fixed-width brush strips.
    float exchangeLoop=step(-80.,turfXZ.x)*step(turfXZ.x,120.)*
      step(-120.,turfXZ.y)*step(turfXZ.y,80.);
    driveMask=max(mapRoad,motor*max(exchangeLoop,unmarked));
    walkMask=max(mapWalk,walkway*unmarked)*(1.-driveMask);
    // Compare two scales of the surveyed edge. Let irregular tufts and soil
    // soften the last few centimetres of a walk without bleeding over roads.
    float greenEdge=clamp(wider.a*(1.-wider.r-wider.b),0.,1.);
    float verge=nearDetail*clamp(3.2*greenEdge*wider.r*wider.a,0.,1.)*(1.-driveMask);
    float fringe=clamp(.41+2.3*(tufts.g-.36)+.28*(grain-.85)+.4*localGrain,0.,1.);
    walkMask=mix(walkMask,wider.r*wider.a,verge*(.44+.53*fringe));
    float porous=trail*fallback*(1.-driveMask)*(1.-mapWalk);
    float leafField=clamp(.60*leafContrast+.40*grain,.58,1.42);
    float variation=.96+.035*mowing+clamp(1.42*(noiseLarge-.114),-.14,.14);
    vec3 fresh=mix(vec3(.214,.211,.131),vec3(.149,.248,.061),groveSeason);
    float mowStripe=.5+.5*sin(dot(site,vec2(.59,.07)));
    if(habitat==1.)fresh*=vec3(.73,.89,.83)*(.90+.13*mowStripe);
    fresh*=variation*mix(vec3(1.),leafField*leafColour,closeRange*.92);
    fresh*=1.-.14*canopyCover-.11*mapLawn*(1.-wider.g);
    vec3 barkBed=mix(vec3(.083,.051,.027),vec3(.063,.099,.029),moss);
    barkBed*=clamp(.91+2.1*(tufts.g-.36)+.85*(grain-.93),.56,1.51);
    vec3 substrate=mix(diffuseColor.rgb,fresh,mapLawn);
    substrate=mix(substrate,barkBed,mapBed);
    substrate=mix(substrate,barkBed*(.77+.28*fringe),.62*verge);
    float wear=clamp((stone-.46)*1.3+(stain-.506)*1.02,-.25,.25);
    float grit=clamp((fineStone-.506)*1.63+(aggregate-.506)*.90,-.26,.26);
    vec2 dir=vec2(dot(sunXZ,vec2(axis.x,-axis.y)),dot(sunXZ,axis.yx));
    dir/=max(length(dir),1.);
    // Work in the campus grid, not the screen or tile origin.
    float bond=max(smoothstep(.29,.37,roadData.r)*walkway,step(5.5,habitat)*step(habitat,6.5));
    // One paving bond through the West Mall residences. Avoid switching
    // scale along individual triangles in the old road survey.
    vec2 westGrid=vec2(dot(turfXZ,vec2(.882948,-.469472)),dot(turfXZ,vec2(.469472,.882948)));
    bool westCourt=abs(westGrid.x+680.)<84.&&abs(westGrid.y-100.)<103.;
    bond=westCourt?1.:step(.46,bond);
    vec2 dims=mix(vec2(1.38,1.78),vec2(.38,.187),bond);
    vec2 incline;
    vec3 block=mallStone(site,dims,sitePx,.5*bond,mix(.0073+.008*grit,.0036,bond),
                         dir,groveDirect,wear,grit,closeRange,incline);
    block*=mix(vec3(.985,.989,1.),vec3(.876,.862,.839),bond);
    if(westCourt){
      vec2 unit=westGrid/vec2(.38,.187);
      unit.x+=.5*mod(floor(unit.y),2.);
      float stoneId=fract(sin(dot(mod(floor(unit),171.),vec2(23.15,17.94)))*811.54);
      block*=vec3(.96,.99,1.)*(.94+.11*stoneId+.08*grit);
    }
    float margin=max(0.,mapRoad-wider.b);
    block*=1.-.15*max(mapWalk-wider.r,0.);
    block*=1.-verge*(.18+.34*fringe);
    // The mineral tones, tyre tracks, paint and repairs share the road
    // geometry, even on the wider sections and tapering corners.
    vec3 bitumen=mix(vec3(.086,.095,.102),vec3(.124,.125,.120),
                     smoothstep(.435,.572,stain));
    bitumen*=max(.54,1.+grit*1.05+.53*wear-.22*treads*motor-.48*margin);
    bitumen*=1.-.22*edge*motor;
    float paint=smoothstep(.42,.72,roadData.b)*motor;
    vec3 line=mix(vec3(.54,.47,.27),vec3(.65,.65,.60),step(.47,roadData.g));
    bitumen=mix(bitumen,line*(.87+.77*grit),paint*.93);
    vec3 gravel=vec3(.211,.165,.112)*clamp(.92+1.5*grit+wear,.58,1.38);
    substrate=mix(substrate,gravel,porous);
    substrate=mix(substrate,block,walkMask);
    substrate=mix(substrate,bitumen,driveMask);
    diffuseColor.rgb=mix(diffuseColor.rgb,substrate,district);
    pathSlope=mix(pathSlope,incline*walkMask,district);
    pathWet=max(pathWet,district*groveDamp*max(walkMask,driveMask));
  }
`;
