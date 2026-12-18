// Four boundary distances in 2 mm units. Both the hand-built quad batches
// and the exported site models use isolated faces, with no shared UV atlas.
// Ignore irregular triangles, sloped roofs, very narrow fins and paving.
import * as T from 'three';

const glass=new Set(['glass','glassBlue','paneWarm','foyerGlass','reading','lamplit']);
const concrete=new Set(['chalk','board','concrete','slab']);
const stone=new Set(['fieldstone','ashlar','limestone','sand']);
const metal=new Set(['silver','steel','zinc','bronze','ceramic']);
export function edgeKind(kind){
  if(glass.has(kind))return 'window';
  if(stone.has(kind))return 'stone';
  if(concrete.has(kind))return 'cast';
  if(metal.has(kind))return 'metal';
}

export function measureEdges(geo){
  const p=geo.getAttribute('position'),idx=geo.index.array,skin=geo.getAttribute('finishType');
  const data=new Uint16Array(4*p.count);
  const points=Array.from({length:4},()=>new T.Vector3()),u=new T.Vector3(),v=u.clone(),check=u.clone();
  for(let j=0;j+5<idx.length;j+=3){
    if(idx[j]!==idx[j+3]||idx[j+2]!==idx[j+4])continue;
    const a=idx[j],b=idx[j+1],c=idx[j+2],d=idx[j+5];
    j+=3;
    if(skin && skin.getX(a)>4.5 && skin.getX(a)<9.5)continue;
    points[0].fromBufferAttribute(p,a);points[1].fromBufferAttribute(p,b);
    points[2].fromBufferAttribute(p,c);points[3].fromBufferAttribute(p,d);
    u.subVectors(points[1],points[0]);v.subVectors(points[3],points[0]);
    // Reject trapezoids and bevels, where the opposite edges differ.
    if(check.subVectors(points[2],points[1]).sub(v).lengthSq()>.0004)continue;
    const vertical=Math.abs(u.y)>Math.abs(v.y)?u:v,across=vertical===u?v:u;
    if(Math.abs(across.y)>.012||Math.abs(vertical.y)<.10||Math.hypot(vertical.x,vertical.z)>.018)continue;
    const width=Math.round(500*across.length()),height=Math.round(500*Math.abs(vertical.y));
    if(width<38||width>65535||height>65535)continue;
    for(let i=0;i<4;i++){
      const k=4*(i===0?a:i===1?b:i===2?c:d);
      const alongU=i===1||i===2,alongV=i>1;
      const right=vertical===u?alongV:alongU;
      const high=(vertical===u?alongU:alongV)===(vertical.y>0);
      data[k]=right?width:0;data[k+1]=high?height:0;
      data[k+2]=right?0:width;data[k+3]=high?0:height;
    }
  }
  geo.setAttribute('edgeDistance27',new T.BufferAttribute(data,4));
}

const edgeCode=`
  vec2 ext27=edges27.xy+edges27.zw;
  vec2 pixel27=max(fwidth(edges27.xy),vec2(.001));
  float range27=1.-smoothstep(57.,132.,length(vViewPosition));
  if(!isOrthographic&&ext27.x>.07&&range27>.001){
    vec2 reach27=min(edges27.xy,edges27.zw);
    float aa27=max(pixel27.x,pixel27.y);
    float sharp27=range27*(1.-smoothstep(.035,.155,aa27));
    float top27=1.-smoothstep(.0,.095+pixel27.y,edges27.w);
    float base27=1.-smoothstep(.0,.11+pixel27.y,edges27.y);
    float side27=1.-smoothstep(.0,.055+pixel27.x,reach27.x);
    #ifdef EDGE_GLASS27
      float rebate27=max(top27*.69,max(side27*.61,base27*.24));
      vec2 lip27=1.-smoothstep(vec2(.006),vec2(.022)+pixel27*.61,reach27);
      float gasket27=max(lip27.x,lip27.y);
      shade27=1.-sharp27*max(gasket27*.85,rebate27);
      diffuseColor.rgb*=shade27;
      totalEmissiveRadiance*=shade27;
      roughnessFactor=min(.94,roughnessFactor+sharp27*(.22*gasket27+.09*base27));
    #else
      float finish27=EDGE_SKIN27;
      vec3 face27=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
      vec3 axis27=vec3(face27.z,0.,-face27.x);
      vec2 uv27=edges27.xy;
      // Site measurements are local to an individual panel. Preserve
      // existing photographed brick courses and the cast-in-place grid.
      bool metal27=finish27>2.5;
      float faceScale27=smoothstep(.19,.51,min(ext27.x,ext27.y));
      float strength27=sharp27*faceScale27;
      vec2 local27=(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz).xz;
      vec2 q27=vec2(dot(local27,axis27.xz),uv27.y);
      float vertical27=q27.x+sin(q27.y*2.6+q27.x*.51)*.006;
      float streak27=.5+.5*sin(vertical27*10.4+2.2*sin(vertical27*3.61)+.54*sin(vertical27*28.3));
      float drip27=pow(streak27,4.)*(1.-smoothstep(.005,metal27?.17:.80,edges27.w));
      float dirt27=base27*(.43+.57*streak27)+drip27*.81+.33*top27;
      vec2 bevel27=1.-smoothstep(vec2(.002),pixel27*.6+vec2(metal27?.009:.016),reach27);
      vec2 slope27=sign(edges27.xy-edges27.zw)*bevel27;
      float joint27=0.,patina27=1.;
      if(finish27<.5){
        // Irregular ashlar. Course lengths change between rows, so the
        // joints are not a second uniform grid stamped over the image.
        float row27=floor(uv27.y/.306);
        float span27=.46+.31*fract(17.17*fract(row27*.347));
        vec2 course27=vec2(uv27.x+row27*.231,uv27.y);
        vec2 units27=vec2(span27,.306);
        vec2 block27=fract(course27/units27);
        vec2 jointXY27=min(block27,1.-block27)*units27;
        vec2 jointLine27=1.-smoothstep(vec2(.001),vec2(.011)+pixel27*.58,jointXY27);
        float unit27=fract(47.52*fract(dot(floor(course27/units27),vec2(.713,.4321))));
        joint27=max(jointLine27.x,jointLine27.y);
        patina27+=strength27*((unit27-.5)*.22-.34*joint27);
        slope27+=jointLine27*sign(block27-.5)*.59;
      }
      float soot27=sharp27*(metal27?.11:.18)*dirt27;
      diffuseColor.rgb*=patina27*(vec3(1.)-vec3(.92,.97,1.03)*soot27);
      roughnessFactor=clamp(roughnessFactor+.65*soot27+.071*strength27*joint27,.1,.99);
      // Rotate towards the reveal only in the narrow bevel band.
      normal=normalize(normal+mat3(viewMatrix)*(axis27*slope27.x+vec3(0.,slope27.y,0.))*sharp27*(metal27?.48:.24));
    #endif
  }
`;

export function cladMaterial(mat,kind){
  if(!kind||!mat.isMeshStandardMaterial)return mat;
  const old=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  const pane=kind==='window';
  const type=kind==='mixed'?'skin':kind==='metal'?'3.':kind==='stone'?'0.':'1.';
  if(pane)mat.defines.EDGE_GLASS27=1;
  mat.customProgramCacheKey=()=>key+'-edges27-'+kind;
  mat.onBeforeCompile=function(shader,renderer){
    old.call(this,shader,renderer);
    const vary='varying vec4 edges27;\n';
    shader.vertexShader=vary+'attribute vec4 edgeDistance27;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nedges27=edgeDistance27*.002;');
    shader.fragmentShader=vary+'#define EDGE_SKIN27 '+type+'\n'+shader.fragmentShader.replace('#include <lights_physical_fragment>',
      (pane?'float shade27=1.;\n':'')+edgeCode+'\n#include <lights_physical_fragment>');
  };
  return mat;
}
