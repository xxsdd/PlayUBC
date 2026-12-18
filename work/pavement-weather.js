// All distances in metres. Inputs are site coordinates, never the streaming
// tile's UVs. The footprint comes from unwrapped coordinates before floor()
// or the alternating half-brick displacement. No new image samplers.
const materialNoise=`
vec3 age27(vec2 ij){
  vec3 n=fract(ij.xyx*vec3(.1713,.1625,.1473));
  n+=dot(n,n.zyx+24.59);
  return fract((n.xxy+n.yzz)*n.zyx);
}
float flint27(vec2 p){
  vec2 i=floor(p),f=fract(p);
  vec4 h=fract((i.x+vec4(0.,1.,0.,1.))*.1699+(i.y+vec4(0.,0.,1.,1.))*.1171);
  h*=h+32.59;
  h=fract(h*(h+17.17));
  f=f*f*(3.-2.*f);
  vec2 col=mix(h.xz,h.yw,f.x);
  return mix(col.x,col.y,f.y)-.5;
}
`;
export const stoneWear=materialNoise+`
vec2 wornStone27(inout vec3 albedo,vec2 p,vec2 size27,float stagger,
                 float pixel,float localGrit,float nearWeight){
  float detail27=nearWeight*(1.-smoothstep(.014,.062,pixel));
  if(detail27<.001)return vec2(0.);
  vec2 course=p/size27;
  course.x+=stagger*mod(floor(course.y),2.);
  vec3 lotto=age27(floor(course)+vec2(321.,47.));
  vec2 f=fract(course)-.5;
  vec2 distJ=(.5-abs(f))*size27;
  float nearJ=min(distJ.x,distJ.y);
  float slab=smoothstep(.24,.68,min(size27.x,size27.y));
  float width27=mix(.023,.064,slab);
  float grit27=clamp(localGrit,-.31,.31);
  float cloud27=flint27(p*.85);
  float impulse=flint27(p*13.6);
  float wetDust=clamp(.41+cloud27+.74*impulse-.8*grit27+.34*(lotto.g-.5),.0,1.);
  float halo=(1.-smoothstep(.0,width27*2.1+pixel,nearJ))*wetDust;
  // A foot-worn face over a slightly warmer, trapped edge deposit. Small
  // units receive stronger per-batch tone differences than cast panels.
  vec3 tone=vec3(1.)+vec3(.26,.23,.18)*(lotto.z-.5)*mix(.96,.34,slab)
           +vec3(.19,.168,.136)*cloud27-halo*vec3(.28,.316,.356);
  tone+=vec3(.078,.067,.043)*smoothstep(.38,.49,impulse+grit27);
  vec2 tilt27=vec2(0.);
  if(nearJ<width27*1.7){
    // A shallow flake runs in from one exposed edge. Opposing lips
    // catch light from different directions as the sun moves.
    float u=step(distJ.y,distJ.x);
    vec2 towards=sign(f)*vec2(1.-u,u);
    float along=mix(p.y,p.x,u);
    float rag=flint27(p*46.2);
    float rough27=.49*impulse+.39*rag+.31*grit27;
    float nick=width27*max(.0,-.346+flint27(vec2(along*6.24,floor(u+lotto.y*12.)))+
                       rough27+.66*lotto.x);
    float aa=.0022+.69*pixel;
    float erosion=nearJ-nick;
    float spall=(1.-smoothstep(-aa,aa,erosion))*smoothstep(.003,.013,nick);
    float chalk=(1.-smoothstep(0.,.005+aa,abs(erosion-.005)))*smoothstep(.004,.013,nick);
    float fine=1.-smoothstep(.008,.034,pixel);
    tone*=1.+fine*(chalk*.34-spall*(.51-.30*rag));
    tilt27=towards*(chalk*.32+spall*.10)*fine;
  }
  // Side spalls sometimes open into the slab. Measured width fades
  // with the footprint rather than becoming a solid line at distance.
  if(slab>.32&&lotto.x>.71&&pixel<.032){
    vec2 q=(.5+f*sign(lotto.yz-.5))*size27;
    float reach=.22+.56*lotto.g;
    float t=q.x/reach;
    float ridge=q.y-(.103+.77*lotto.b)+(lotto.g-.37)*q.x
              +.096*flint27(q*4.)+.040*impulse+.022*grit27;
    float band=1.-smoothstep(.0,.005+pixel*.69,abs(ridge));
    float lim=(1.-smoothstep(.48,1.,t))*(1.-smoothstep(.009,.032,pixel));
    float cut=band*lim*min(1.,.005/max(.001,pixel));
    tone*=1.-cut*.64;
    tilt27.y+=sign(ridge)*cut*.13;
  }
  albedo*=mix(vec3(1.),tone,detail27);
  return tilt27*detail27;
}
`;

// The south promenade uses a different physical bond than the transit bays.
export function weatherPlaza(south){
  return `
    vec2 surfPx27=fwidth(local);
    if((abs(skin-8.)<.25${south?'||abs(skin-1.)<.25':''})&&inverseTransformDirection(normal,viewMatrix).y>.8){
      vec2 pos27=${south?'mat2(.999997,.0024,-.0024,.999997)*local':'local'};
      vec2 dims27=${south?'mix(vec2(1.24,1.56),vec2(.216,.109),step(7.,skin))':'vec2(.32,.16)'};
      vec2 drift27=wornStone27(diffuseColor.rgb,pos27,dims27,.5*step(7.,skin),
        max(surfPx27.x,surfPx27.y),grain+.26*fleck.r,range);
      vec2 world27=mat2(.882948,-.469472,.469472,.882948)*drift27;
      normal=normalize(normal+mat3(viewMatrix)*vec3(world27.x,0.,world27.y));
      roughnessFactor=clamp(roughnessFactor+.09*fleck.r+.34*length(drift27),.34,.995);
    }
  `;
}

export const asphaltWear=`
vec2 wornTar27(inout vec3 albedo,vec2 p,float footprint27,float grit27,float amount27,
               float track27,float shoulder27,out float polish27){
  polish27=0.;
  float vis27=amount27*(1.-smoothstep(.033,.164,footprint27));
  if(vis27<.001)return vec2(0.);
  float d27=max(.001,footprint27);
  float fine=1.-smoothstep(.012,.064,d27);
  float slow=flint27(p*.50);
  float mid=flint27(p*2.8);
  float scatter=flint27(p*12.1);
  float aggregate27=clamp(grit27*1.4+scatter*.44,-.55,.55);
  float wear27=clamp(.53+mid*.74+slow*.81,.07,1.);
  vec3 tone=vec3(1.+.25*slow+.131*mid+fine*.204*aggregate27);
  // The underlying lane survey already describes the width of each tyre
  // strip. Weathered dry aggregate alternates with darker compressed lanes.
  tone*=1.-track27*vec3(.149,.122,.08)*wear27;
  tone*=1.-shoulder27*vec3(.32,.39,.47)*clamp(.56+.78*slow+mid+.4*scatter,.0,1.);
  polish27=.10*track27*wear27;
  vec2 slope27=vec2(0.);
  vec2 cellSize=vec2(4.23,5.41);
  vec2 tile27=p/cellSize;
  vec3 h=age27(floor(tile27)+317.);
  vec2 q=(fract(tile27)-.5)*cellSize;
  q-=(h.yz-.5)*vec2(1.48,1.65);
  if(h.x>.69){
    // A saw-cut repair with a thin bituminous seal, a worn lip and
    // younger aggregate inside. Keep the entire repair inside its cell.
    vec2 ext=vec2(.38+.65*h.z,.47+.89*h.y);
    vec2 bound=abs(q)-ext;
    float gap=max(bound.x,bound.y)+.032*scatter+.024*aggregate27;
    float cut=1.-smoothstep(-d27,d27,gap);
    float tar=(1.-smoothstep(.005,.023+d27,abs(gap)))*fine;
    float lip=(1.-smoothstep(.0,.035+d27,abs(gap-.035)))*fine;
    tone*=1.-cut*(vec3(.32,.28,.25)-.18*aggregate27)-tar*.42+lip*.13;
    slope27+=mix(vec2(sign(q.x),0.),vec2(0.,sign(q.y)),step(bound.x,bound.y))*(tar-lip)*.17;
    polish27+=.22*tar+.041*cut;
  }else if(h.x<.50&&fine>.001){
    // Long irregular tar snakes and shorter hairline offshoots are clipped
    // to surveyed asphalt. Preserve original paint above the repair.
    q=mix(q,q.yx,step(.52,h.z));
    float along=q.y;
    float limit=1.-smoothstep(.47,1.19,abs(along));
    float fissure=q.x+(.61*h.y-.26)*along+.37*slow+.18*mid+.059*scatter+.03*aggregate27;
    float fork=fissure+.38*along+.071*mid;
    float core=(1.-smoothstep(.002,.014+d27,abs(fissure)))*min(1.,.012/d27);
    float side=(1.-smoothstep(.001,.007+d27,abs(fork)))*min(1.,.005/d27)
                 *smoothstep(-.02,.03,along)*(1.-smoothstep(.15,.68,along));
    float line=max(core,side)*limit*fine;
    float stain27=limit*(1.-smoothstep(.0,.061+d27,abs(fissure)));
    tone*=1.-line*.64-stain27*.17;
    slope27+=mix(vec2(1.,0.),vec2(0.,1.),step(.52,h.z))*line*sign(fissure)*.22;
    polish27+=line*.19;
  }
  albedo*=mix(vec3(1.),max(tone,vec3(.21)),vis27);
  polish27*=vis27;
  return slope27*vis27;
}
`;
