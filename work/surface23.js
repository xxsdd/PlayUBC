// The pack is injected by gameDocument. Tools constructing geometry only do not
// need a DOM or to load the image payload. No runtime calls to a CDN.
import * as T from 'three';
const data=globalThis.__ubcSurfaces23||{};
const tier=new URLSearchParams(globalThis.location?.search||'').get('quality')==='ultra'&&data.grass?.[2048]?2048:512;
const cache=new Map(),decoded=new Set(),failed=new Set(),uploaded=new Set(),composited=new Set();
let pending=0;
export function trackSurvey(job){
  pending++;
  return Promise.resolve(job).finally(()=>{pending--});
}
export function markSurvey(id){composited.add(id)}
export const surfaceStats=()=>({surfaces:{
  available:Object.keys(data).length,tier,pending,requested:[...cache.keys()],decoded:[...decoded],
  failed:[...failed],uploaded:[...uploaded],composited:[...composited]
}});
function tile(id,channel,mean){
  const t=new T.Texture();
  t.name='UBC/surface23/'+id+'/'+channel;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=tier===2048?8:4;
  if(channel==='color')t.colorSpace=T.SRGBColorSpace;
  // A neutral texel pair keeps the original finish intact while both files decode.
  const c=document.createElement('canvas');c.width=c.height=1;
  const g=c.getContext('2d');
  g.fillStyle=channel==='color'?'rgb('+mean.map(x=>Math.round(x*255)).join(',')+')':'rgb(128,128,183)';
  g.fillRect(0,0,1,1);t.image=c;t.needsUpdate=true;
  t.onUpdate=()=>{if(t.image?.width===tier)uploaded.add(id)};
  return t;
}
export function surveyMaps(id){
  if(cache.has(id))return cache.get(id);
  const info=data[id];
  if(!info||typeof Image==='undefined')return null;
  const mean=info.mean;
  const pair={mean,color:tile(id,'color',mean),relief:tile(id,'relief',mean)};
  cache.set(id,pair);
  pair.ready=trackSurvey(Promise.all(info[tier].map(async uri=>{
    const img=new Image();img.decoding='async';img.src=uri;await img.decode();
    if(img.naturalWidth!==tier||img.naturalHeight!==tier)throw Error(id+' invalid tile');
    return img;
  })).then(([a,b])=>{
    // WebGL2 allocates immutable storage for the placeholder. Explicitly
    // release it before uploading a tile with different dimensions.
    pair.color.dispose();pair.relief.dispose();
    pair.color.image=a;pair.relief.image=b;pair.color.needsUpdate=pair.relief.needsUpdate=true;
    decoded.add(id);return true;
  }).catch(e=>{failed.add(id);console.warn('Surface fallback',id,e);return false}));
  return pair;
}
// Project in local site metres, including the instancing transform. For curved
// stone rims pass the continuous unfolded width and height in metres instead.
export function applySurvey(mat,id,{scale=2,mix=.64,normal=.52,rough=.6,uv=null,grain=1}={}){
  if(!mat?.isMeshStandardMaterial||mat.userData.surface23)return mat;
  const pair=surveyMaps(id);if(!pair)return mat;
  mat.userData.surface23=id;
  const orig=mat.onBeforeCompile,base=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>base+'|site23'+(uv?'curved':'faceted');
  mat.onBeforeCompile=function(sh,renderer){
    orig.call(this,sh,renderer);
    Object.assign(sh.uniforms,{
      siteScan:{value:pair.color},siteMicro:{value:pair.relief},
      siteMean:{value:new T.Color(...pair.mean).convertSRGBToLinear()},
      siteF:{value:new T.Vector4(1/scale,mix,normal,rough)},siteTile:{value:new T.Vector2(...(uv||[1,grain]))}
    });
    sh.vertexShader='varying vec3 siteP;\n'+sh.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      siteP=${uv?'vec3(uv,0.)':'transformed'};
      #ifdef USE_INSTANCING
        siteP=(instanceMatrix*vec4(siteP,1.)).xyz;
      #endif
    `);
    sh.fragmentShader=`
    varying vec3 siteP;
    uniform sampler2D siteScan,siteMicro;
    uniform vec3 siteMean;
    uniform vec4 siteF;
    uniform vec2 siteTile;
    `+sh.fragmentShader.replace('#include <alphamap_fragment>',`
    #include <alphamap_fragment>
    vec3 siteN=abs(cross(dFdx(siteP),dFdy(siteP)));
    vec2 siteUV=${uv?'siteP.xy':'(siteN.y>max(siteN.x,siteN.z)?siteP.xz:(siteN.z>siteN.x?siteP.xy:siteP.zy))'}*siteTile*siteF.x;
    vec3 siteBase=texture2D(siteScan,siteUV).rgb;
    vec3 siteBump=texture2D(siteMicro,siteUV).rgb;
    vec3 siteRatio=clamp((siteBase+.013)/(siteMean+.013),.18,2.4);
    diffuseColor.rgb*=mix(vec3(1.),siteRatio,siteF.y);
    `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    float siteFoot=smoothstep(.015,.11,max(length(dFdx(siteUV)),length(dFdy(siteUV))));
    roughnessFactor=clamp(mix(roughnessFactor,siteBump.b,siteF.w)+.105*siteFoot*siteF.w,.12,.99);
    `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    {
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 tx=cross(dy,normal),ty=cross(normal,dx);
      vec2 du=dFdx(siteUV),dv=dFdy(siteUV);
      vec3 U=tx*du.x+ty*dv.x,V=tx*du.y+ty*dv.y;
      vec2 xy=(siteBump.rg*2.-1.)*siteF.z*mix(1.14,.42,siteFoot);
      float invT=inversesqrt(max(1e-14,max(dot(U,U),dot(V,V))));
      normal=normalize(normal+(xy.x*U+xy.y*V)*invT);
    }
    `);
  };
  return mat;
}
