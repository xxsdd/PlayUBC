// The two existing room atlases store illustrations of the back wall and
// furniture. Use them on the inside of a metric room with a separate near
// layer. All dimensions below are visual estimates, not surveyed interiors.
export const windowDepth=String.raw`
#if defined(CAMPUS_BAYS) || defined(NORTH_WINDOWS)
// p.x counts bays across an elevation, p.y counts storeys in this room.
// slope is the view ray in these same units per metre into the facade.
// Hash integer room coordinates. Adjoining bays in an office share
// occupancy, while their individual shades can be set independently.
vec3 roomKey(vec2 cell,float wing){
  vec3 k=fract(vec3(cell,wing)*vec3(.1031,.11369,.13787)+.41);
  k+=dot(k,k.yzx+19.19);
  return fract((k.xxy+k.yzz)*k.zyx);
}
// A screen sits slightly behind the frame, so an oblique ray sees the
// recess. Keep slats and the hem above a pixel or integrate their coverage.
float screenCloth(inout vec3 room,vec2 pos,vec2 footprint,vec3 key,float deployed,float nightLevel){
  float extent=.18+.68*key.y;
  vec2 aa=max(vec2(.003),footprint*.65);
  float line=pos.y-extent;
  float closed=smoothstep(-aa.y,aa.y,line)*deployed;
  float edge=min(pos.x,1.-pos.x);
  float gap=smoothstep(.017-aa.x,.017+aa.x,edge);
  float hem=(1.-smoothstep(.009,.01+aa.y,abs(line-.011)))*min(1.,.013/aa.y);
  float cable=1.-smoothstep(.002,.003+aa.x,abs(edge-.118));
  float slat=cos(6.283185*(line*32.+.21))*(1.-smoothstep(.006,.021,footprint.y));
  float weave=1.+.165*slat-.68*hem-.30*cable*min(1.,.006/aa.x);
  vec3 fabric=mix(vec3(.48,.528,.556),vec3(.795,.735,.61),key.z)*weave;
  fabric*=mix(.91,1.09,nightLevel)*(.69+.31*smoothstep(.0,.12,edge));
  room=mix(room,fabric,.87*closed*gap);
  return closed*gap;
}
vec4 windowRoom(sampler2D atlas,vec2 p,vec2 slope,float span,float phase,
                float role,float lod,float depth,float frontage){
  // Trace through one, two or three joined bays, allowing the desk of an
  // adjacent pane to move into the opening when seen from the side.
  float part=fract(p.x/span)*span;
  vec2 edge=mix(vec2(part,p.y),vec2(span-part,1.-p.y),step(vec2(0.),slope));
  vec2 exitAt=edge/max(abs(slope),vec2(.00001));
  float travel=min(depth,min(exitAt.x,exitAt.y));
  vec2 hit=p+slope*travel;
  float aa=clamp(exp2(lod)*.004,.004,.052);
  float side=1.-smoothstep(-aa,aa,exitAt.x-min(exitAt.y,depth));
  float horizontal=1.-smoothstep(-aa,aa,exitAt.y-depth);
  // Each side return carries a different shelf or cupboard. Coordinates
  // stay attached to that partition when the cyclist changes direction.
  float run=travel/depth;
  float along=mix(hit.x,floor(p.x/span)*span+.02+.96*run+step(0.,slope.x),side);
  float inset=min(.13,.011+aa);
  vec2 wall=vec2((along+phase)*.125,clamp(hit.y,inset,1.-inset));
  vec2 nearPt=p+slope*.96;
  vec2 deskUV=vec2((nearPt.x+phase)*.125,clamp(nearPt.y,inset,1.-inset));
  #ifdef NORTH_WINDOWS
    wall.y=.5+.5*wall.y;
    deskUV.y*=.5;
  #else
    wall.y=(11.-role+wall.y)/12.;
    deskUV.y=(5.-role+deskUV.y)/12.;
  #endif
  float level=clamp(lod-.51,0.,3.8);
  vec3 rear=textureLod(atlas,wall,level).rgb;
  vec4 desk=textureLod(atlas,deskUV,max(0.,level-.31));
  // Corners and ceiling coves trap light. The lower shelf is shaded by
  // the desktop. Avoid sampling clamp-stretched books on the ceiling.
  float height=min(hit.y,1.-hit.y);
  float corner=abs(fract(hit.x/span+.5)-.5)*span;
  rear*=mix(.55,1.,smoothstep(.0,.145,mix(corner,min(run,1.-run),side)));
  rear*=mix(.70,1.,smoothstep(.0,.16,height));
  rear*=mix(1.,.79+.26*(1.-run),side);
  vec2 plane=vec2(hit.x*frontage,travel);
  float seam=abs(fract(plane.x*.5+.5)-.5);
  vec3 overhead=vec3(.51,.508,.478)*(.96-.17*run);
  overhead*=.83+.17*smoothstep(.007,.023+aa,seam);
  vec3 floorTint=vec3(.351,.308,.267)*(.98-.42*run);
  vec3 slab=mix(floorTint,overhead,step(0.,slope.y));
  slab*=.69+.31*smoothstep(.015,.28,corner);
  rear=mix(rear,slab,horizontal*(1.-side));

  // Recessed structural columns project in front of the desk. Intersect
  // the near and return faces of the column, rather than sliding a dark
  // stripe across the screen. This is continuous across window mullions.
  float atPost=fract((p.x+slope.x*.43)*.5+.5)*2.-1.;
  float lean=slope.x*.125;
  float post=1.-smoothstep(.032-aa,.032+aa,abs(atPost)-abs(lean));
  float face=1.-smoothstep(.028-aa,.028+aa,abs(atPost-lean));
  vec3 concrete=mix(vec3(.203,.223,.23),vec3(.438,.42,.385),face);
  float table=desk.a*smoothstep(.93,1.01,travel);
  vec3 room=mix(rear,desk.rgb,table);
  float support=post*smoothstep(.30,.46,travel);
  // Alpha carries the first obstruction distance for overhead light strips.
  float clearance=mix(travel,min(.96,travel),table);
  return vec4(mix(room,concrete,support*.96),mix(clearance,.32,support));
}
#endif
`;
