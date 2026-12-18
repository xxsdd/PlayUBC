// Authoring file keeps separate raised pavers for Blender. In WebGL their
// joints, aggregate and borders belong on the actual triangle the wheel rides.
// This also lets lamps, the bicycle beam and tyre contact use one depth surface.
import {installPaving} from './course-relief.js';
import {addWalkEdges} from './quad-edging.js';
import {stoneWear} from './pavement-weather.js';

export function fitNorthPaving(root){
  for(const m of [...root.children]){
    if(!m.name.startsWith('Koerner Plaza paving / ')&&
       m.name!=='Main Mall promenade / coping'&&m.name!=='Library Garden / pave')continue;
    root.remove(m);m.geometry.dispose();
  }
  addWalkEdges(root);
  installPaving(root.parent);
}

// One metric grid in each zone. Projected pixel size is measured *before*
// shifting alternate rows, to avoid derivatives blowing up at the row boundary.
export const northStone=`
${stoneWear}
// Smooth site-locked variation, shared by joint grime and weathered repairs.
float stoneCloud(vec2 p){
  vec2 i=floor(p),f=fract(p);
  vec4 h=fract((i.x+vec4(0.,1.,0.,1.))*.1031+(i.y+vec4(0.,0.,1.,1.))*.3377);
  h*=h+33.33;h=fract((h+h)*h);
  f=f*f*(3.-2.*f);
  vec2 lines=mix(h.xz,h.yw,f.x);
  return mix(lines.x,lines.y,f.y);
}
vec3 mallStone(vec2 p,vec2 period,vec2 dp,float stagger,float width,
               vec2 light,float relief,float wear,float grain,float closeUp,
               out vec2 tilt) {
  // Aggregate deflects a sawn arris by about a millimetre, fading before
  // the joint goes subpixel. Keep both sides of a cut at the same height.
  float irregular=(1.-smoothstep(.006,.042,max(dp.x,dp.y)))*closeUp;
  vec2 tile=(p+vec2(grain*wear*.018,grain*.004)*irregular)/period;
  tile.x+=stagger*mod(floor(tile.y),2.);
  vec2 id=floor(tile);
  vec3 h=fract(vec3(id.xyx)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  vec2 variation=fract((h.xx+h.yz)*h.zy)-.5;
  vec2 centered=fract(tile)-.5;
  vec2 edge=(.5-abs(centered))*period;
  vec2 fade=1.-smoothstep(period*.065,period*.50,dp);
  vec2 aa=max(dp*.59,vec2(.0015));
  vec2 cut=(1.-smoothstep(vec2(width)-aa,vec2(width)+aa,edge))
            *min(vec2(1.),vec2(1.45*width)/aa)*fade;
  float bevel=min(.017,width*2.);
  vec2 lip=(1.-smoothstep(vec2(.001),vec2(width+bevel)+aa,edge))*fade;
  vec2 dirt=(1.-smoothstep(vec2(.002),vec2(3.2*bevel)+aa,edge))*fade;
  float seam=max(cut.x,cut.y);
  vec2 rim=sign(centered)*max(lip-cut,vec2(0.))*min(vec2(1.),vec2(bevel)/aa);
  tilt=rim*(.24*closeUp);
  // Weathering concentrates on coarse seams and chips rather than coating
  // each slab with the same broad smudge. The geometry stays at grade.
  float tint=variation.x*.197+variation.y*.103;
  float cutTone=variation.y+.38*variation.x;
  float mineralMask=closeUp*min(fade.x,fade.y);
  float rimDirt=max(dirt.x,dirt.y);
  float trapped=rimDirt*smoothstep(-.20,.27,wear+.5*grain+.26*variation.y);
  float chip=max(lip.x,lip.y)*smoothstep(.09,.23,abs(grain)+wear*.45);
  // Slightly varied quarry lots. Restrict warm/cool changes to visible
  // individual stones so distant sections merge to a single neutral tone.
  vec3 colour=vec3(.407,.394,.361)+vec3(.061,.024,-.034)*cutTone*mineralMask;
  colour*=1.+closeUp*(grain*.48+wear*.32+tint*min(fade.x,fade.y));
  colour*=1.-closeUp*(.52*seam+.115*rimDirt+.092*chip-.11*dot(rim,light)*relief);
  colour*=1.-closeUp*trapped*vec3(.192,.159,.222);
  // A weathered edge catches a narrow light line inside the chamfer.
  colour*=1.+max(rim.x*rim.x,rim.y*rim.y)*.25*(1.-chip)*mineralMask;
  // Deposits collect against the low edge and wick away from it in
  // irregular patches. Positions and widths are in site metres. A local
  // scalar field breaks up the otherwise perfectly repeating tile border.
  float footprint=max(dp.x,dp.y);
  float retain=(1.-smoothstep(.026,.122,footprint))*mineralMask;
  if(retain>.001){
    float bloom=stoneCloud(p*2.14);
    float fines=clamp(.36+1.27*(bloom-.38)+1.13*wear+.58*grain,.0,1.);
    float broad=step(.51,min(period.x,period.y));
    float wetline=min(edge.x,edge.y);
    float band=mix(.034,.091,broad)*(.40+1.28*fines);
    float deposit=1.-smoothstep(.002,band+aa.x*.62,wetline);
    float outside=1.-smoothstep(.02,.15+band,wetline);
    float gritLine=deposit*(.19+.81*fines)*(.66+.34*broad);
    vec3 soil=mix(vec3(.25,.31,.39),vec3(.34,.28,.43),smoothstep(.52,.88,bloom));
    colour*=1.-retain*(soil*gritLine+outside*fines*.109);
    // Lime dust and pale replacement stones occupy different age bands.
    // Keep the original surveyed bond and stone size at the repair edge.
    float fresh=step(.457,variation.x);
    float slate=step(variation.x,-.471);
    colour*=1.+retain*((bloom-.50)*.179+
        fresh*vec3(.056,.109,.156)-slate*vec3(.217,.203,.164));
    if(broad>.5&&abs(variation.y)<.064&&fresh+slate<.5&&footprint<.045){
      // A short, bifurcated fracture follows aggregate from a free corner.
      // Resolve each taper analytically rather than darkening a whole pixel.
      vec2 q=(.5+centered*sign(variation))*period;
      float excursion=.218+abs(variation.x)*.73;
      float reach=q.y/excursion;
      float cutback=.49+abs(variation.y)*10.;
      float jag=.031*(abs(fract(q.y*7.6+.19)-.5)-.25)
               +.015*(abs(fract(q.y*19.1)-.5)-.25)
               +.010*grain+.006*wear;
      float vein=q.x-excursion+cutback*q.y+jag;
      float pixel=max(.0013,aa.x+cutback*aa.y);
      float spread=(1.-smoothstep(.21,.96,reach))*(1.-smoothstep(.009,.045,footprint));
      float core=1.-smoothstep(.0006,.0058+pixel,abs(vein));
      float roughBreak=1.-smoothstep(.006,.029+pixel,abs(vein));
      float fork=1.-smoothstep(.0,.0032+pixel,abs(vein-(q.y-.29*excursion)*.83+jag));
      fork*=smoothstep(.24,.31,reach)*(1.-smoothstep(.39,.63,reach));
      colour*=1.-spread*(.15*roughBreak+min(1.,.0047/pixel)*max(core*.76,fork*.54));
    }
  }
  tilt+=wornStone27(colour,p,period,stagger,footprint,grain,closeUp);
  return colour;
}`;

export const northSurface=`
  vec2 footprint=fwidth(site);
  // Off-site samples use a non-degenerate derivative even outside the
  // measured walks. Avoid sampling a repeating masonry atlas on soil.
  vec2 bondUV=site/vec2(3.59,1.76);
  float bondMix=0.,bondTurn=0.;
  float northZone=smoothstep(-350.,-324.,site.y)*(1.-smoothstep(4.,16.,site.y))
              *(1.-smoothstep(124.,150.,site.x))*smoothstep(-76.,-55.,site.x);
  vec2 pathSlope=vec2(0.);
  float pathWet=0.;
  float oakEdge=0.,benchOcclusion=0.,rimPolish=0.;
  if(northZone>.001){
    // Narrow the filtered survey boundary at ground level. Retain area
    // coverage when a pixel spans more than one survey cell.
    float sharp=(1.-smoothstep(.032,.26,max(footprint.x,footprint.y)))*northZone;
    // Fit the contour to a low-pass version of the plan before sharpening.
    // Otherwise every 20 cm cell leaves a small step on diagonal edges.
    vec3 edgeSample=textureLod(corridorCover,vec2(siteUV.x,1.-siteUV.y),1.46).rgb;
    vec4 bandSample=textureLod(corridorCover,vec2(siteUV.x,1.-siteUV.y),2.65);
    // Restrict edging wear to paving / soil transitions. An inset occlusion
    // line below the 20 mm chamfer, then a softer dry margin in the turf.
    float adjacent=max(bandSample.r,1.-bandSample.a);
    float nearLawn=smoothstep(.04,.26,adjacent)*sharp;
    float verge=1.-smoothstep(.07,.43,abs(.5-bandSample.g));
    oakEdge=verge*nearLawn;
    float lipShade=nearLawn*(1.-smoothstep(.075,.31,abs(edgeSample.g-.5)));
    vec3 masks=smoothstep(vec3(.477),vec3(.523),mix(cover,edgeSample,.94)+(tufts.g-.36)*.145);
    masks/=max(1.,dot(masks,vec3(1.)));
    cover=mix(cover,masks,sharp);
    float plaza=step(-310.,site.y)*step(site.y,-207.)*step(-42.,site.x)*step(site.x,15.);
    float terrace=step(37.45,site.x)*step(site.x,57.25)*step(-259.49,site.y)*step(site.y,-256.01);
    cover=mix(cover,vec3(0.,1.,0.),terrace);
    float wear=clamp((stone-.46)*1.65+(stain-.506)*1.18,-.25,.25);
    float grit=clamp((fineStone-.506)*1.77+(aggregate-.506)*.82,-.26,.26);
    vec2 light=vec2(dot(sunXZ,vec2(axis.x,-axis.y)),dot(sunXZ,axis.yx));
    light/=max(length(light),1.);
    // Main Mall has a running bond along both sides, larger poured panels
    // across the grass, and aligned stone courses on the library plaza.
    float walkWidth=abs(site.x-(-.14+.0018*(site.y+70.)));
    float brick=step(6.42,walkWidth)*step(walkWidth,13.11)*
                step(-174.,site.y)*step(site.y,-18.82);
    float barberCourt=step(98.,site.x)*step(site.x,118.)*step(abs(site.y+263.4),14.71);
    vec2 pitch=mix(vec2(1.42,1.72),vec2(1.12,.94),plaza);
    pitch=mix(pitch,vec2(.359,.176),brick);
    pitch=mix(pitch,vec2(1.10,.58),terrace);
    // The west apron at IKB has short, staggered courses at right angles
    // to the broader plaza. Match the long granite edges to the bottom step.
    pitch=mix(pitch,vec2(.72,.354),barberCourt);
    vec2 localP=site+mix(vec2(1.34,.22),vec2(42.655,307.435),plaza);
    localP=mix(localP,site-vec2(37.45,-259.49),terrace);
    localP=mix(localP,vec2(site.y+263.4,site.x-112.5),barberCourt);
    float stagger=max(brick,barberCourt);
    // The survey is a running bond with every other row displaced by
    // half a stone. The first vertical joint is 0.4 of a cell from U=0.
    bondUV=(localP/pitch+vec2(.90,0.))*.1;
    bondTurn=barberCourt;
    bondMix=stagger*northZone*cover.g*closeRange*mineralActive;

    vec3 stoneBed=mallStone(localP,pitch,mix(footprint,footprint.yx,barberCourt),.5*stagger,
       mix(.0072+.001*plaza+.009*grit,.0034+.0016*barberCourt,stagger),
       mix(light,light.yx,barberCourt),groveDirect,wear,grit,closeRange,pathSlope);
    pathSlope=mix(pathSlope,pathSlope.yx,barberCourt)*(1.-.48*bondMix);
    stoneBed=mix(stoneBed,vec3(.404,.391,.361)+wear*.121+grit*.16,.62*bondMix);
    stoneBed*=mix(vec3(1.),vec3(.785,.805,.838),barberCourt);
    // Open, dusty buff pavers. A shallow burnished band at the centre of
    // each footway follows the actual avenue rather than the camera.
    rimPolish=brick*(1.-smoothstep(.5,2.42,abs(walkWidth-9.81)))*closeRange;
    stoneBed*=mix(vec3(1.),vec3(.97,.941,.873),brick);
    stoneBed*=1.+.061*rimPolish;
    // The entry fans out in front of Koerner. Swept, narrow reveal joints
    // echo the curved approach; keep only those on the paved forecourt.
    if(site.x< -13.&&site.x> -39.&&abs(site.y+263.4)<15.1){
      float w=site.y+263.4;
      float apron=(1.-smoothstep(3.8,4.32,abs(w)+.28*(site.x+37.)))*
        smoothstep(-38.,-35.,site.x)*(1.-smoothstep(-16.,-13.,site.x));
      float radius=length(vec2(site.x+52.,w));
      float coord=radius/3.24;
      float gap=abs(fract(coord+.5)-.5)*3.24;
      float cut=(1.-smoothstep(.031,.044+footprint.x,gap))*sharp;
      stoneBed*=1.+apron*(.047-.45*cut);
    }
    // Red oak promenade. Thin edge courses run parallel to the mall.
    float trim=abs(abs(walkWidth-9.87)-2.52);
    float band=(1.-smoothstep(.079,.092+footprint.x,trim))
      *smoothstep(-181.,-179.,site.y)*(1.-smoothstep(-21.,-19.,site.y))*closeRange;
    stoneBed*=1.+band*(.051-.28*smoothstep(.061,.085,trim));
    // A few of the plaza courses use darker replacement stones.
    vec2 unit=localP/pitch;
    vec3 tileHash=fract(floor(unit.xyx)*vec3(.1931,.1469,.2137));
    tileHash+=dot(tileHash,tileHash.yzx+19.41);
    float replacement=fract((tileHash.x+tileHash.z)*tileHash.y);
    vec2 inlay=abs(fract(unit)-.5);
    float crossCut=1.-smoothstep(.002,.013+footprint.x*.5,min(inlay.x,inlay.y));
    float halfTone=step(.5,fract(unit.x))*step(.5,fract(unit.y));
    stoneBed*=1.-plaza*(.153+.39*crossCut-.21*halfTone)*step(.935,replacement)*
               (1.-smoothstep(.035,.14,max(footprint.x,footprint.y)))*closeRange;
    stoneBed*=1.-.082*smoothstep(.02,.46,1.-cover.g)*sharp;
    float berm=oakEdge*clamp(.53+1.73*wear+1.18*grit,.0,1.);
    stoneBed*=1.-.19*lipShade-.079*oakEdge-vec3(.214,.242,.292)*berm;
    // Measured from the seven removable bollard sockets in campus-mall.
    // Rust stays by the feet. The lightly scuffed paths fan out beyond
    // the gaps. No collision proxy or separate floating decal is used.
    if(abs(site.y+218.22)<2.6&&abs(site.x+.286)<6.21){
      vec2 arm=turfXZ-vec2(-455.8995,97.9035);
      vec2 gate=vec2(dot(arm,vec2(.879,-.477)),dot(arm,vec2(.477,.879)));
      float bay=clamp(floor(gate.x/1.65+.5),-3.,3.);
      float lateral=gate.x-bay*1.65;
      float radius=length(vec2(lateral,gate.y));
      float aa=max(.002,max(footprint.x,footprint.y));
      float rust=1.-smoothstep(.161,.317+wear*.30+aa,radius+.058*grit);
      float gritRing=1.-smoothstep(.018,.034+aa,abs(radius-.225));
      float base=1.-smoothstep(.124,.451+aa,radius);
      float runnel=1.-smoothstep(.055,.24+aa,abs(lateral+.08*gate.y));
      runnel*=smoothstep(.02,.18,gate.y)*(1.-smoothstep(.18,.68,gate.y));
      stoneBed*=1.-sharp*(vec3(.251,.307,.361)*rust+.24*base+.21*gritRing
                        +vec3(.106,.163,.193)*runnel*(.80+wear));
      float stream=1.-smoothstep(.12,.48+abs(gate.y)*.20,abs(abs(lateral)-.825));
      stream*=(1.-smoothstep(.26,2.31,abs(gate.y)))*
              (1.-smoothstep(4.74,5.23,abs(gate.x)));
      rimPolish+=.91*stream*sharp;
      stoneBed*=1.+stream*sharp*(.092+grit*.31);
    }
    // Track the two wooden bench arcs and their steel supports. The
    // indirect shadow remains attached when the sun turns behind the tower.
    float vSeat=abs(site.y+263.4);
    if(plaza>.5&&vSeat<16.&&site.x>7.&&site.x<12.){
      float angle=asin(min(.80,vSeat/22.5));
      float xSeat=5.85+4.8*cos(angle);
      float bound=smoothstep(.52,1.34,vSeat)*(1.-smoothstep(14.12,15.04,vSeat));
      float alongShadow=1.-smoothstep(.06,.93,abs(site.x-xSeat));
      float footGap=abs(fract((angle-.045)/.11+.5)-.5)*2.34;
      float pad=(1.-smoothstep(.06,.28,footGap))*(1.-smoothstep(.24,.46,abs(site.x-xSeat)))
          *(1.-smoothstep(.601,.631,angle));
      benchOcclusion=bound*clamp(.39*alongShadow+.40*pad,0.,.72)*closeRange;
      stoneBed*=1.-.11*pad*bound;
    }
    pathWet=groveDamp*cover.g*northZone;
    footway=mix(footway,stoneBed,northZone);
    pathSlope*=northZone*cover.g;
    // Disturb the measured mulch edge with finer bark and grass texture,
    // leaving the surveyed centre, stone lanes and collisions unchanged.
    float fringe=(tufts.g-.34)*.33+(wear-.02)*.165;
    float planting=(1.-smoothstep(.08,.91,survey.a+fringe*closeRange))*northZone;
    vec3 mulch=mix(vec3(.073,.054,.031),vec3(.081,.114,.044),moss);
    vec2 flake=texture2D(turfPhoto,site*.453).rg;
    float mottled=clamp((flake.x+flake.y)*1.9+.38,.68,1.58);
    mulch*=clamp(1.05+wear*.65+1.9*(tufts.g-.355),.6,1.49)*mix(1.,mottled,closeRange);
    mulch+=vec3(.087,.039,.008)*smoothstep(.44,.58,tufts.g)*closeRange;
    diffuseColor.rgb=mix(diffuseColor.rgb,mulch,planting);
    // Grass and soil are lit by the same canopy as paving. Ground photographs
    // are sampled at two scales already, so no extra terrain sampler is used.
    float blades=clamp(leafContrast*.60+grain*.40,.58,1.45);
    float underTree=mix(.84,1.,moss);
    float cutgrass=(.94+.05*mowing+clamp(1.26*(noiseLarge-.115),-.16,.16))*underTree;
    vec3 sod=mix(vec3(.218,.221,.128),vec3(.153,.263,.062),groveSeason);
    sod*=cutgrass*mix(vec3(1.),blades*leafColour,closeRange*.85);
    float thinSod=oakEdge*clamp(.41+1.87*(tufts.g-.35)+.68*wear,.09,.81);
    vec3 exposed=vec3(.160,.113,.066)*mix(.8,1.4,clamp(.46+wear+grit,0.,1.));
    sod=mix(sod,exposed,thinSod);
    sod*=1.-.13*sharp*(1.-cover.r)-.22*lipShade;
    lawn=mix(lawn,sod,northZone);
  }
`;
