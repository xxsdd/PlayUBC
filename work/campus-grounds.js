import {snowLevel} from './campus-weather.js';
import * as T from 'three';
import {fitPhoneTexture} from './phone-textures.js';
import {readNorthMask,readLandMask,northFlags,NO_GRASS,LAWN} from './north-mask.js';
import {finishQuality} from './lighting-budget.js';
import {surveyMaps,trackSurvey,markSurvey} from './surface23.js';
import {materialScan} from './scan-materials.js';
import habitatURI from './campus-habitat.png';
import canopyURI from './campus-canopies.png';
import occlusionURI from './campus-occlusion.png';
import {bindPavingRaster,bindPavingLand} from './course-relief.js';
import {groundLights,fillGroundLights} from './local-street-light.js';
import {world} from './simulation.js';
import {cycleLamp} from './cycle-light.js';
import {roadTile,tileFrame} from './campus-road-detail.js';
import {groveUniforms} from './parkade-grove.js';
import corridorURI from './north-cover.png';
import corridorSite from './library-site.json';
import artsSite from './buchanan-site.json';
import {northStone,northSurface} from './north-paving.js';
import {siteTile} from './site-surfaces.js';
import {districtGround} from './district-ground.js';
import {asphaltWear} from './pavement-weather.js';

const [originX,originZ]=corridorSite.origin,[axisX,axisZ]=corridorSite.axis;
let maps,coverPixels;
// Three metric mineral layers in one RGBA8 array. R/B are tangent XY,
// G carries local aggregate luminance and A is roughness. Allocate only once
// after decoding so the array never changes shape while bound to a program.
// The released 2D unit is used for the broad-leafed grass relief.
function mineralSurvey(){
  const ids=['blacktop','path','paver'];
  const sources=ids.map(surveyMaps);
  if(sources.some(s=>!s))return null;
  const tex={value:null},active={value:0};
  trackSurvey(Promise.all(sources.map(s=>s.ready)).then(results=>{
    if(!results.every(Boolean))return false;
    const size=sources[0].color.image.width;
    const layer=size*size*4;
    const planes=new Uint8Array(layer*ids.length);
    const tile=document.createElement('canvas');
    tile.width=tile.height=size;
    const ctx=tile.getContext('2d',{willReadFrequently:true});
    // Upload bottom row first, like a standard flipped TextureLoader image.
    ctx.setTransform(1,0,0,-1,0,size);
    const read=img=>{
      ctx.drawImage(img,0,0,size,size);
      return ctx.getImageData(0,0,size,size).data;
    };
    const luminance=(r,g,b)=>.25*r+.625*g+.125*b;
    for(let i=0;i<ids.length;i++){
      const {color,relief,mean}=sources[i];
      const rgb=read(color.image),nm=read(relief.image);
      // Normalise the old shader's broad stains independently of the
      // scan's exposure. Fine pitting is transferred without sharpening.
      const centre=luminance(...mean)*255;
      const pivot=i?118.5:130.5;
      const gain=[.52,1.14,1.08][i];
      for(let j=0,k=i*layer;j<layer;j+=4,k+=4){
        const mineral=luminance(rgb[j],rgb[j+1],rgb[j+2]);
        planes[k]=nm[j];
        planes[k+1]=Math.max(0,Math.min(255,pivot+gain*(mineral-centre)));
        planes[k+2]=nm[j+1];
        planes[k+3]=nm[j+2];
      }
    }
    tile.width=tile.height=1;
    const t=new T.DataArrayTexture(planes,size,size,ids.length);
    t.name='Mall aggregate / asphalt · broom finish · running bond';
    t.wrapS=t.wrapT=T.RepeatWrapping;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.anisotropy=6;t.generateMipmaps=true;t.needsUpdate=true;
    tex.value=t;active.value=1;
    ids.forEach(id=>markSurvey(id));
    return true;
  }));
  return {mineralAtlas:tex,mineralActive:active};
}


export function plantingMask(){return coverPixels;}
// The same 20 cm survey mask clips near-field grass blades and colours the terrain.
export function corridorGrassAt(x,z){
  const dx=x-originX,dz=z-originZ,u=axisX*dx-axisZ*dz,v=axisZ*dx+axisX*dz;
  const [west,north,east,south]=artsSite.apron;
  if(u>west&&u<east&&v>north&&v<south)return false;
  if(!coverPixels)return undefined;
  if(u<=-85||u>=181||v<=-524||v>=16)return undefined;
  const flags=northFlags(coverPixels,Math.floor((u+86)*5),Math.floor((v+525)*5));
  if(flags&NO_GRASS)return false;
  return flags&LAWN?true:undefined;
}
export function campusGroundShader(shader){
  shader.uniforms.groundQuality=finishQuality;
  if(!maps){
    const loader=new T.TextureLoader(),images=new T.ImageLoader();
    // The shader only uses the red channel. Keep PNG row order and the
    // same flip as TextureLoader, including on non-aligned mobile widths.
    const land=new T.DataTexture(null,1,1,T.RedFormat);
    land.flipY=true;
    images.loadAsync(habitatURI).then(async image=>{
      const source={image};
      fitPhoneTexture(source,1024,true);
      const raster=await readLandMask(source.image);
      if(!raster)return;
      bindPavingLand(raster);
      land.image=raster;land.needsUpdate=true;
    }).catch(e=>console.warn('Land survey unavailable',e));
    const corridor=new T.Texture();
    images.loadAsync(corridorURI).then(async image=>{
      const source={image};
      const survey=await readNorthMask(source);
      if(survey){coverPixels=survey;bindPavingRaster(survey)}
      corridor.image=source.image;corridor.needsUpdate=true;
    }).catch(e=>console.warn('Corridor survey unavailable',e));
    corridor.anisotropy=globalThis.__ubcMobile?2:8;
    const contact=loader.load(occlusionURI,t=>fillGroundLights(t,world.terrain,world.trees));
    contact.colorSpace=T.NoColorSpace;contact.anisotropy=2;
    const mineral=mineralSurvey()||{streetTex:{value:materialScan('road')},pavingTex:{value:materialScan('paving')}};
    maps={...mineral,
      landUse:{value:land},canopyLayers:{value:loader.load(canopyURI)},corridorCover:{value:corridor},
      wallOcclusion:{value:contact},walkGlow:groundLights.strength,walkPacked:groundLights.packed,...cycleLamp,
      corridorFrame:{value:new T.Vector4(originX,originZ,axisX,axisZ)}};
  }
  Object.assign(shader.uniforms,maps,groveUniforms,{snowLevel,roadTile,siteTile,tileFrame,buchananBasin:{value:new T.Vector4(...artsSite.basinBounds)}});
  shader.fragmentShader=`
    uniform sampler2D landUse,canopyLayers,roadTile,corridorCover;uniform vec3 tileFrame;uniform vec4 turfBounds,corridorFrame,buchananBasin;
    uniform float snowLevel;uniform vec2 groveSun;uniform float groveSeason,groveDirect,groveDay,groveDamp;
    uniform float walkGlow,walkPacked,groundQuality;
    uniform sampler2D wallOcclusion,siteTile;uniform vec4 beamPose;uniform vec2 beamRange;
    ${maps.mineralAtlas?`
      uniform highp sampler2DArray mineralAtlas;
      uniform float mineralActive;
      vec4 rock23(vec2 uv,float layer){
        vec4 neutral=vec4(.502,layer<.5?.511:.465,.502,.92);
        return mix(neutral,texture(mineralAtlas,vec3(uv,layer)),mineralActive);
      }
      vec4 tar23(vec2 uv){return rock23(uv,0.);}
      vec4 slab23(vec2 uv){return rock23(uv,1.);}
    `:'const float mineralActive=0.;'}
    vec2 campusUV(vec2 xy){vec2 uv=(xy-turfBounds.xy)/turfBounds.zw;return vec2(uv.x,1.-uv.y);}
    ${northStone}
    ${asphaltWear}
  `+shader.fragmentShader.replace('uniform vec4 turfBounds;','')
    .replace('dot(texture2D(pavingTex,pavedUV*.32).rgb,vec3(.26,.54,.20))','texture2D(pavingTex,pavedUV*.32).g');
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
    float habitat=floor(texture2D(landUse,campusUV(turfXZ)).r*255.+.5);
    float land=step(.5,habitat)*(1.-step(8.5,habitat));
    vec2 sunXZ=vec2(dot(groveSun,vec2(.874,.486)),dot(groveSun,vec2(-.486,.874)));
    vec4 low=texture2D(canopyLayers,campusUV(turfXZ+sunXZ*7.6));
    vec4 high=texture2D(canopyLayers,campusUV(turfXZ+sunXZ*15.8));
    float summer=max(low.r,high.g);
    float winter=max(low.b,max(0.,2.*high.a-1.));
    float crown=mix(max(winter,.20*summer),summer,groveSeason);
    vec2 tileUV=(turfXZ-tileFrame.xy)/tileFrame.z;
    float tileEdge=min(min(tileUV.x,tileUV.y),min(1.-tileUV.x,1.-tileUV.y));
    float local=smoothstep(.005,.085,tileEdge)*land;
    vec4 roadData=texture2D(roadTile,vec2(tileUV.x,1.-tileUV.y));
    float ink=roadData.a*local;
    float motor=smoothstep(.66,.76,roadData.r)*ink;
    float walkway=(1.-smoothstep(.47,.55,roadData.r))*ink;
    float trail=smoothstep(.47,.56,roadData.r)*(1.-smoothstep(.60,.68,roadData.r))*ink;
    float noiseLarge=texture2D(turfPhoto,turfXZ*.074).g;
    // Independent world scales keep coarse stains stationary as origin tiles move.
    vec4 roadMineral=texture2D(streetTex,turfXZ*.274);
    vec4 pavingMineral=texture2D(pavingTex,pavedUV*.57);
    float fineStone=texture2D(streetTex,turfXZ*.85).g;
    float gDetail=clamp(.70+2.8*photo.g,.66,1.38);
    float turf=turfWeight*(1.-ink)*land;
    vec3 vegetation=diffuseColor.rgb;
    if(habitat==1.){ // Sports turf has broad alternating cuts, short close-up blades.
      float row=smoothstep(-.15,.15,sin(dot(turfXZ,vec2(.875,-.484))*.49));
      vegetation*=vec3(.76,.87,.73)*(.83+.13*row);
    }else if(habitat==4.){ // Cultivated ground with soil visible through the rows.
      float furrow=smoothstep(-.6,.8,sin(dot(turfXZ,vec2(.87,-.50))*5.4+noiseLarge));
      vegetation=mix(vec3(.095,.066,.037),vegetation*.83,.35+.57*furrow);
    }else if(habitat==5.||habitat==3.){
      vegetation=mix(vegetation,vec3(.074,.073,.038)*gDetail,habitat==5.?.62:.32);
      vegetation*=.75+1.58*noiseLarge;
    }else{vegetation*=vec3(.88,.92,.76)*(.78+1.8*noiseLarge);}
    vegetation=mix(vegetation,vegetation*vec3(1.10,.83,.69),.63*(1.-groveSeason));
    vec4 overhead=texture2D(canopyLayers,campusUV(turfXZ));
    float canopyCover=mix(max(overhead.b,2.*overhead.a-1.),max(overhead.r,overhead.g),groveSeason);
    float moss=smoothstep(.26,.58,texture2D(turfBlades,turfXZ*.038+vec2(.41,.15)).g);
    vegetation*=mix(vec3(.80,.79,.63),vec3(1.12,1.11,.93),moss);
    float litter=smoothstep(.35,.66,tufts.g)*(.1+.9*canopyCover)*(1.-groveSeason);
    vegetation=mix(vegetation,vec3(.19,.117,.056)*gDetail,litter*.48);
    diffuseColor.rgb=mix(diffuseColor.rgb,vegetation,turf);
    float stain=texture2D(streetTex,turfXZ*.089).g;
    float edge=roadData.g,treads=smoothstep(.11,.42,roadData.b);
    vec3 asphalt=vec3(.116,.121,.119)*(.44+.88*fineStone+.39*stain)*(1.-.095*treads-.28*edge);
    float stripe=smoothstep(.67,.91,roadData.b);
    asphalt=mix(asphalt,vec3(.56,.49,.31),stripe*.71);
    vec3 slab=mix(vec3(.32,.294,.244),vec3(.365,.367,.344),smoothstep(.31,.39,roadData.r));
    vec2 paving=vec2(dot(turfXZ,vec2(.879,-.477)),dot(turfXZ,vec2(.477,.879)))/vec2(.92,.66);
    paving.x+=.5*mod(floor(paving.y),2.);
    vec2 edgeDist=min(fract(paving),1.-fract(paving));
    vec2 joints=1.-smoothstep(vec2(.010),vec2(.026)+fwidth(paving)*.65,edgeDist);
    float paver=smoothstep(.30,.39,roadData.r)*walkway;
    float patio=(1.-step(.5,abs(habitat-6.)))*(1.-ink)*land*closeRange;
    float tileVariation=fract(sin(dot(mod(floor(paving),223.),vec2(21.13,9.17)))*746.54);
    slab*=.63+.54*fineStone+.31*stain;slab*=1.-.35*edge;
    float mortar=max(joints.x,joints.y);
    float tileDetail=(paver+patio)*closeRange*(1.-smoothstep(.06,.28,max(fwidth(paving).x,fwidth(paving).y)));
    // Small warm and cool variations in the aggregate, with directional
    // highlights on the two opposing bevels of every paving joint.
    vec2 sideOfTile=sign(fract(paving)-.5);
    float bevel=dot(joints*sideOfTile,sunXZ)*groveDirect;
    slab*=1.-tileDetail*(.28*mortar-.090*bevel+.122*tileVariation);
    slab*=1.+tileDetail*((stone-.40)*.30+vec3(.061,.013,-.038)*(tileVariation-.5));
    diffuseColor.rgb=mix(diffuseColor.rgb,slab,max(walkway*.92,patio*.84));
    float parking=(1.-step(.5,abs(habitat-7.)))*closeRange*land*(1.-ink);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.137,.137,.129)*(.54+.71*fineStone+.25*stain),parking*.84);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.171,.126,.076)*gDetail,trail*.86);
    diffuseColor.rgb=mix(diffuseColor.rgb,asphalt,motor*.95);
    vec2 delta=turfXZ-corridorFrame.xy,axis=corridorFrame.zw;
    vec2 site=vec2(dot(delta,vec2(axis.x,-axis.y)),dot(delta,axis.yx));
    if(all(greaterThan(site,buchananBasin.xy))&&all(lessThan(site,buchananBasin.zw)))discard;
    // Surface replacement, including the two open wells beside the west steps.
    vec2 porch=vec2(site.y+263.4,118.27-site.x);
    if(abs(porch.x)<15.057 && porch.y>2.70 && porch.y<17.277)discard;
    vec2 siteUV=(site+vec2(86.,525.))/vec2(268.,542.);
    float border=min(min(site.x+86.,182.-site.x),min(site.y+525.,17.-site.y));
    vec4 survey=texture2D(corridorCover,vec2(siteUV.x,1.-siteUV.y));
    vec3 cover=survey.rgb*smoothstep(0.,3.,border);
    // Large quiet colour fields still read at rooftop height. Fine grain and slab
    // joints fade with viewing distance, before the pattern becomes sub-pixel.
    float localGrain=clamp(photo.g*5.-.64,-.45,.45);
    float mowing=sin(site.x*1.22+sin(site.y*.023)*.28);
    float meadow=1.+.046*mowing+.13*(noiseLarge-.21)+.24*localGrain*closeRange;
    vec3 lawn=mix(vec3(.194,.238,.125),vec3(.206,.216,.141),1.-groveSeason)*meadow;
    if(site.x>131.&&site.x<162.&&site.y> -473.&&site.y< -430.){
      float blades=texture2D(turfBlades,site*.91).g;
      float sward=texture2D(turfPhoto,site*.34).g;
      float grassTexture=clamp(.57+1.36*blades+.79*sward,.66,1.40);
      lawn=mix(lawn,vec3(.099,.193,.063)*meadow,.85*groveSeason)*mix(1.,grassTexture,closeRange*.88);
    }
    vec2 panel=site/vec2(1.45,1.72),lineDist=abs(fract(panel+.5)-.5);
    vec2 seam=1.-smoothstep(vec2(.004),vec2(.014)+fwidth(panel),lineDist);
    float fineFade=(1.-smoothstep(.055,.24,max(fwidth(panel).x,fwidth(panel).y)))*closeRange;
    float sand=clamp(fineStone-.42,-.32,.32);
    vec3 footway=vec3(.445,.439,.400)*(1.+sand*.19*closeRange-.105*max(seam.x,seam.y)*fineFade);
    ${northSurface}
    ${maps.mineralAtlas?`
    // A real 10 x 10 scan of staggered pavers. Align its grout to the
    // same physical tile pitch as the geometric joints near Barber and
    // Main Mall. Avoid a second set of seams in the broad plaza panels.
    vec4 bond23=rock23(bondUV,2.);
    bond23.rb=mix(bond23.rb,bond23.br,bondTurn);
    pavingMineral=mix(pavingMineral,bond23,bondMix);
    `:''}
    vec3 roadway=vec3(.108,.116,.119)*(1.+sand*.34*closeRange);
    roadway=mix(roadway,asphalt,clamp(stripe*motor,0.,1.));
    float amount=dot(cover,vec3(1.));
    diffuseColor.rgb=diffuseColor.rgb*(1.-min(1.,amount))+cover.r*lawn+cover.g*footway+cover.b*roadway;
    ${districtGround}
    // More pronounced dark and pale blades in the long lawns on Main Mall.
    vec2 south=vec2(dot(turfXZ,vec2(.882948,-.469472)),dot(turfXZ,vec2(.469472,.882948)));
    // Cut the plaza itself away, including the top of the B1 vestibule.
    if(south.x> -286.57&&south.x< -276.595&&south.y> -121.64&&south.y< -111.33)discard;
    float lawnStrip=(1.-smoothstep(17.,25.,abs(south.x+448.)))*smoothstep(-35.,-18.,south.y)*(1.-smoothstep(542.,562.,south.y));
    if(lawnStrip>.001){
      float bladeTone=texture2D(turfBlades,turfXZ*.91).g;
      float sward=texture2D(turfPhoto,turfXZ*.305).g;
      float mowingBand=sin(south.x*1.58+.19*sin(south.y*.059));
      float speckle=clamp(.47+2.03*bladeTone+1.08*sward,.47,1.64);
      float fade=mix(1.,speckle,.93*closeRange);
      vec3 rich=mix(vec3(.19,.18,.097),vec3(.137,.283,.048),groveSeason);
      float soil=texture2D(turfPhoto,turfXZ*.108+vec2(.6,.1)).g;
      rich*=fade*(1.+.049*mowingBand+.69*(noiseLarge-.23)+.32*localGrain);
      rich*=clamp(.87+.93*soil,.75,1.21);
      diffuseColor.rgb=mix(diffuseColor.rgb,rich,min(1.,max(cover.r,localPlan.g*localPlan.a*nearPlan))*lawnStrip*.91);
    }
    // Follow the very same district overrides as the visible albedo.
    // The survey takes priority over approximate centreline widths.
    float mapWeight=min(1.,amount);
    float bitumenArea=clamp(mix(max(motor,parking)*(1.-mapWeight)+cover.b,driveMask,district),0.,1.);
    float footArea=clamp(mix(max(walkway,patio)*(1.-mapWeight)+cover.g,walkMask,district),0.,1.-bitumenArea);
    bool along20=south.x> -399.04&&south.x< -268.99&&south.y>75.37&&south.y<102.05;
    bool garden20=along20&&south.y>85.57&&south.y<94.25&&abs(south.x+386.-1.16*(south.y-90.))>2.08;
    bool turf20=south.x> -398.98&&south.x< -323.68&&south.y>=102.05&&south.y<115.72;
    if(along20||turf20){bitumenArea=0.;footArea=(garden20||turf20)?0.:1.;}
    float mineralArea=bitumenArea+footArea;
    float darkWet=clamp(mineralArea*groveDamp,0.,1.);
    float darkMargin=clamp(edge*ink*(1.-mapWeight) + district*max(0.,localPlan.r+localPlan.b-wider.r-wider.b)
      + northZone*cover.g*max(0.,1.-survey.g),0.,1.);
    float paintCover=stripe*bitumenArea;
    float contactZone=closeRange*(1.-.7*paintCover);
    // Irregular deposits, aggregate and grass moisture follow site coordinates.
    // Avoid adding another tile lattice or another texture fetch per layer.
    float footprint38=max(sitePx.x,sitePx.y);
    float finish38=groundQuality*(1.-smoothstep(.035,.24,footprint38));
    if(finish38>.001){
      float coarse=stoneCloud(turfXZ*.32+vec2(.4,9.2));
      float moss=stoneCloud(turfXZ*1.73+vec2(coarse*.72));
      float lawnArea=clamp(max(cover.r,localPlan.g*localPlan.a*nearPlan),0.,1.)*(1.-mineralArea);
      float lush=smoothstep(.21,.83,coarse*.66+moss*.34);
      vec3 turfHue=mix(vec3(1.16,1.02,.79),vec3(.83,1.11,1.07),lush);
      float tracks=sin(south.x*1.41+coarse*.34);
      diffuseColor.rgb*=mix(vec3(1.),turfHue*(.88+.23*moss+.043*tracks),lawnArea*finish38);
      // Soil and stray blades at the grass / concrete seam. Use the existing
      // metre-scale noise and filtered coverage, keeping paint and curbs clear.
      float verge=4.*lawnArea*(1.-lawnArea)*finish38*(1.-paintCover)*smoothstep(.04,.42,mineralArea);
      vec3 margin=mix(vec3(.69,.55,.39),vec3(.54,.79,.43),smoothstep(.27,.68,moss+.13*(coarse-.5)));
      diffuseColor.rgb*=mix(vec3(1.),margin,verge*(.34+.56*coarse));
      float patina=smoothstep(.28,.87,.54*coarse+.46*moss)*(.19+.81*darkMargin);
      vec3 tarnish=vec3(.36,.31,.238)*patina;
      diffuseColor.rgb*=1.+finish38*(1.-paintCover)*mineralArea*
        (vec3(.135,.12,.112)*(coarse-.5)-tarnish);
    }
    vec2 stoneGrains=vec2(roadMineral.g-.511,pavingMineral.g-.465);
    vec2 wearWeight=vec2(bitumenArea,footArea)*contactZone;
    float diffuseSpecks=clamp(dot(stoneGrains*vec2(1.56,1.87),wearWeight),-.34,.37);
    float grime=smoothstep(.39,.60,stain+.34*stoneGrains.x)*darkMargin*contactZone*min(1.,mineralArea*1.5);
    float polish=bitumenArea*treads*motor*(1.-stripe);
    diffuseColor.rgb*=vec3(1.+diffuseSpecks-.052*footArea*closeRange)-grime*vec3(.138,.124,.108);
    // Recover wheel polish and repair edges only where the road inventory
    // and the final survey agree. Fade before the 7 px/m detail grid ends.
    float tyreGlaze=0.;
    if(bitumenArea>.015&&motor>.015&&closeRange>.01){
      float lane=bitumenArea*motor*(1.-stripe)*closeRange;
      float sweep=stoneCloud(turfXZ*.339);
      float streak=clamp(.52+.65*sweep+.79*stoneGrains.x+.57*(stain-.5),.13,1.);
      float shoulder=smoothstep(.086,.216,roadData.b);
      float rubber=smoothstep(.226,.398,roadData.b);
      tyreGlaze=lane*(.37*shoulder+.63*rubber)*streak;
      float seamFill=lane*smoothstep(.27,.545,edge)*(1.-smoothstep(.09,.27,roadData.b));
      diffuseColor.rgb*=1.-vec3(.157,.146,.112)*tyreGlaze-
                           vec3(.168,.142,.125)*seamFill*(.54+.55*sweep);
      // Expose dark aggregate on paint lost from the asphalt. Restrict
      // surface lift to the actual marking, never the entire vehicle lane.
      float flake=smoothstep(.057,.19,-stoneGrains.x-(stain-.51)*.65);
      diffuseColor.rgb*=1.-paintCover*motor*closeRange*flake*(.16+.40*sweep);
    }
    diffuseColor.rgb*=1.-darkWet*(.18+.10*treads);
    float seal27;
    vec2 healed27=wornTar27(diffuseColor.rgb,site,max(sitePx.x,sitePx.y),
       stoneGrains.x+.44*sand,bitumenArea*(1.-stripe)*closeRange,
       tyreGlaze,clamp(1.9*darkMargin,0.,1.),seal27);
    pathSlope+=healed27;
    vec2 roadXY=(roadMineral.rb*2.-1.)*(.72-.24*tyreGlaze);
    vec2 pavingXY=(pavingMineral.rb*2.-1.)*.64;
    vec2 pathWorld=mat2(.88,-.475,.475,.88)*pavingXY;
    vec2 oriented=mat2(axis.x,-axis.y,axis.y,axis.x)*pavingXY;
    vec2 scanSlope=roadXY*wearWeight.x+mix(pathWorld,oriented,bondMix)*wearWeight.y;
    // The original paver scan carries its own shallow relief. Let it
    // break the perfect edge and take down bright, machine-cut lips.
    diffuseColor.rgb*=1.+bondMix*clamp(.98*stoneGrains.y,-.22,.19);
    diffuseColor.rgb*=1.+bitumenArea*contactZone*clamp(.87*stoneGrains.x,-.16,.15);
    #include <color_fragment>`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec2 tiltXZ=vec2(dot(pathSlope,axis),dot(pathSlope,vec2(-axis.y,axis.x)));
    // Integrate the bevel normal as the joint becomes narrower than one pixel.
    float micro38=1.-groundQuality*smoothstep(.004,.038,footprint38);
    vec2 slope38=tiltXZ*micro38+scanSlope*(.55+.45*micro38);
    normal=normalize(normal+mat3(viewMatrix)*vec3(slope38.x,0.,slope38.y));`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float gaps=smoothstep(.34,.53,tufts.g)*smoothstep(.38,.59,stain);
    float shade=land*groveDirect*crown*(1.-gaps*.41);
    // The local solar depth map resolves actual gaps in the branches. Beyond its
    // footprint the canopy atlas continues the projected shadow into the distance.
    float farShade=smoothstep(27.,50.,length(turfXZ-cameraPosition.xz));
    vec3 indirect=reflectedLight.indirectDiffuse;
    outgoingLight-=indirect*vec3(.23,.16,.094)*shade*(1.-farShade);
    outgoingLight-=indirect*vec3(.195,.15,.108)*canopyCover;
    outgoingLight-=indirect*(benchOcclusion*vec3(.79,.77,.74)+.077*oakEdge);
    outgoingLight=max(outgoingLight,vec3(0.));
    vec3 lightField=texture2D(wallOcclusion,campusUV(turfXZ)).rgb;
    float contact=lightField.r;
    float rootShade=lightField.b*walkPacked*land*(1.-.76*mineralArea);
    // The broad bed brightens under the canopy. Only the trunk base
    // occludes the low sky, never the full crown or the entire path.
    outgoingLight-=indirect*vec3(.31,.27,.24)*rootShade;
    outgoingLight=max(vec3(0.),outgoingLight)*(1.-.095*rootShade*rootShade);
    // Block indirect sky at walls while leaving artificial light intact.
    outgoingLight-=indirect*vec3(.39,.35,.29)*contact;
    outgoingLight*=1.-(.14+.12*groundQuality)*contact*contact;
    float oakUnder=canopyCover*lawnStrip;
    outgoingLight*=1.-groveDay*oakUnder*.14;
    if(walkGlow>.001&&lightField.g>.002){
      // Resolve the long-throw lamp pools on the actual surface so they
      // follow sloped terrain, seams, grass verges and wear. Preserve
      // near shadows and avoid boosting an already lit piece of paving.
      float viewRadius=length(turfXZ-cameraPosition.xz);
      float remote=smoothstep(6.,24.,viewRadius);
      float incident=dot(reflectedLight.directDiffuse,vec3(1.))/
                      (.012+dot(diffuseColor.rgb,vec3(1.)));
      // The atlas stands in for the local slots beyond the shadow cone.
      // Fade it out quickly where a live lamp already delivers irradiance.
      float directFill=1.-.95*smoothstep(.021,.37,incident);
      float spread=mix(.074,.91,remote)*directFill;
      vec3 response=diffuseColor.rgb*(1.+.43*bitumenArea);
      response*=1.-.23*rootShade-.58*benchOcclusion;
      outgoingLight+=response*vec3(1.,.691,.392)*lightField.g*walkPacked*
          walkGlow*spread*(1.-smoothstep(128.,210.,viewRadius))*land;
    }
    // Keep the seat feet attached even outside the glow, so there is no
    // dark line where the lamp field drops below one 8-bit step.
    outgoingLight*=1.-.30*benchOcclusion*walkGlow;
    if(beamRange.x>.001){
      vec2 relative=turfXZ-beamPose.xy;
      float along=dot(relative,beamPose.zw);
      float lateral=dot(relative,vec2(-beamPose.w,beamPose.z));
      float spread=.42+.24*max(0.,along);
      float profile=exp(-2.*lateral*lateral/(spread*spread));
      float depth=smoothstep(.25,2.9,along)*(1.-smoothstep(3.,11.,along));
      float cutoff=1.-smoothstep(beamRange.y-.75,beamRange.y,along);
      outgoingLight+=diffuseColor.rgb*vec3(.18,.21,.244)*profile*depth*cutoff*beamRange.x;
    }
    // Only fill with the estimated crown mask beyond the outer depth map.
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS == 2 && defined(SHADOWMAP_TYPE_PCF)
      if(directionalLightShadows[1].shadowRadius<0.&&directionalLights[0].color.r>0.){
        vec2 farUV=vDirectionalShadowCoord[1].xy;
        vec2 inside=min(farUV,1.-farUV);
        farShade*=1.-smoothstep(.008,.16,min(inside.x,inside.y));
      }
    #endif
    outgoingLight*=mix(vec3(1.),vec3(.38,.44,.52),shade*farShade);
    float grazing=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
    // Analytical GGX microfacet highlight for the survey asphalt and paving.
    // No extra terrain samplers: pavement normals and aggregate come from
    // the same world-space layers as the diffuse colour.
    float pavingWeight=bitumenArea+.69*footArea;
    float wetRock=clamp(darkWet,0.,1.);
    if(pavingWeight>.02&&!isOrthographic){
      float grainMix=clamp(.55+sand*1.76,0.,1.);
      float opticalRough=mix(pavingMineral.a,roadMineral.a,bitumenArea/max(.001,mineralArea));
      float dryRough=clamp(opticalRough-.060-.11*rimPolish-.105*polish-.108*tyreGlaze-.13*paintCover+.086*grime-seal27,.38,.99);
      float rough=mix(dryRough,.24+.21*grainMix,wetRock);
      rough=mix(rough,max(rough,.68),groundQuality*(1.-wetRock)*smoothstep(.006,.042,footprint38));
      vec3 V=normalize(vViewPosition);
      float NoV=clamp(dot(normal,V),.02,1.);
      float frost=mix(.034,.052,wetRock);
      #if NUM_DIR_LIGHTS > 0
      vec3 L=directionalLights[0].direction;
      vec3 H=normalize(V+L);
      float NoL=max(.0,dot(normal,L)),NoH=max(.0,dot(normal,H));
      float VoH=clamp(dot(V,H),.0,1.);
      float a2=rough*rough*rough*rough;
      float g=(rough+1.)*(rough+1.)*.125;
      float q=NoH*NoH*(a2-1.)+1.;
      float F=frost+(1.-frost)*pow(1.-VoH,5.);
      float S=a2*F/(12.56637*q*q*mix(NoV,1.,g)*mix(NoL,1.,g));
      float sunlit=clamp(dot(reflectedLight.directDiffuse,vec3(1.4))/(.001+dot(diffuseColor.rgb,vec3(1.))),0.,1.);
      outgoingLight+=directionalLights[0].color*(min(.42,S)*NoL*sunlit*pavingWeight);
      #endif
      #if NUM_SPOT_LIGHTS > 0
      // The nearest shadow caster is sorted first by Three. Reuse the
      // pavement scan, GGX and the shadowed diffuse response. A roughness
      // floor approximates the finite emitter and limits sparkles in motion.
      if(walkGlow>.001 && closeRange>.001){
        IncidentLight lamp28;
        getSpotLightInfo(spotLights[0],-vViewPosition,lamp28);
        if(lamp28.visible){
          float nl28=max(0.,dot(normal,lamp28.direction));
          vec3 half28=normalize(V+lamp28.direction);
          float nh28=clamp(dot(normal,half28),0.,1.);
          float vh28=clamp(dot(V,half28),0.,1.);
          float alpha28=max(.445,rough);
          float a28=alpha28*alpha28*alpha28*alpha28;
          float g28=(alpha28+1.)*(alpha28+1.)*.125;
          float q28=nh28*nh28*(a28-1.)+1.;
          float f28=frost+(1.-frost)*pow(1.-vh28,5.);
          float spec28=a28*f28/(12.56637*q28*q28*mix(NoV,1.,g28)*mix(nl28,1.,g28));
          float shadow28=clamp(dot(reflectedLight.directDiffuse,vec3(3.14159))/
            (.001+dot(diffuseColor.rgb,lamp28.color)*nl28),0.,1.);
          outgoingLight+=lamp28.color*nl28*min(.12,spec28)*shadow28*pavingWeight*closeRange;
        }
      }
      #endif
      outgoingLight*=1.+(grainMix-.57)*pavingWeight*closeRange*.135;
    }
    outgoingLight=mix(outgoingLight,vec3(.36,.40,.45),clamp(wetRock*groveDay*grazing*(.14+.17*treads),0.,.32));
    if(snowLevel>.001){
      float blanket=smoothstep(.02,.68,snowLevel+.27*(stain-.5))*min(1.,snowLevel*3.);
      blanket*=mix(.96,.42,clamp(mineralArea,0.,1.))*(1.-.48*canopyCover);
      vec3 snowLight=vec3(.72,.81,.91)*(.09+.68*groveDay)*(.78+.3*stain);
      outgoingLight=mix(outgoingLight,snowLight+.26*outgoingLight,blanket);
    }
    #include <opaque_fragment>
    if(wetRock>.05&&pavingWeight>.03)gl_FragColor.a=-min(.41,wetRock*pavingWeight*(.13+.39*grazing));`);
  if(maps.mineralAtlas){
    shader.fragmentShader=shader.fragmentShader
      .replaceAll('texture2D(streetTex,','tar23(')
      .replaceAll('texture2D(pavingTex,','slab23(');
    delete shader.uniforms.streetTex;
    delete shader.uniforms.pavingTex;
  }
}
