// Ink is deposited on the terrain, not on the camera. A cast first makes a
// small eight-fold ice flower, then breaks into snow and a tide of wet ink.
// The attack radius and the ash left behind it have independent envelopes.
export const winterInk=`
  uniform sampler2D noiseTex,branches;
  float n(vec2 p){return texture2D(noiseTex,p).r-.5;}
  float wash(vec2 p){
    return n(p)*.56+n(p*2.37+.6)*.29+n(p*6.1)*.15;
  }
  const vec3 coal=vec3(.003,.004,.01),snow=vec3(.89,.96,1.),carmine=vec3(.97,.012,.032);

  vec4 flower(vec2 p,float t){
    float a=atan(p.y,p.x),d=length(p);
    float fleck=wash(p*.17);
    // Fold each octant into a single cut-crystal petal. Inner facets,
    // separate outer points and the striated tips leave dark channels.
    float wedge=mod(a+.392699, .785398)-.392699;
    vec2 q=d*vec2(cos(wedge),abs(sin(wedge)));
    q.x*=1.+.123*cos(4.*a);
    q.y+=.022*fleck;
    float vein=1.-smoothstep(.0,.018,q.y);
    float w=.122-.258*abs(q.x-.36)-.03*pow(sin(9.*q.x),2.);
    float side=q.y-w;
    float edge=abs(side+.006*fleck);
    float scale=1.-smoothstep(-.01,.015,side);
    float tip=(1.-smoothstep(.57,.97,q.x))*(1.-smoothstep(.001,.021,q.y));
    float glint=1.-smoothstep(.001,.019,edge);
    float ice=max(.22*scale,glint)+.46*tip;
    float seed=1.-smoothstep(.075,.225,d);
    float red=clamp(seed+.67*vein+.33*cos(4.*a),0.,1.);
    vec3 col=mix(coal,mix(snow,carmine,red),clamp(ice+.17*fleck,0.,1.));
    col+=vec3(.96,.12,.14)*seed*.64+vec3(.64,.7,.84)*tip;
    float light=.29*exp(-46.*edge)+.32*exp(-5.*d);
    float alpha=max(max(scale,tip),seed)+light;
    return vec4(col,min(1.,alpha)*(1.-smoothstep(.24,.5,t+.15*fleck)));
  }

  // A real branch imprint appears as the hot ash cools. The fine forked
  // shoots have their own cover and never form a rectangular footprint.
  vec4 trail(vec2 p,float t){
    vec2 uv=p*.5+.5;
    float w=wash(p*vec2(.068,.142)),dry=n(p*vec2(.4,2.2));
    float front=uv.x+.13*w;
    float burn=t-front*.23;
    float edge=abs(p.y+.28*w+.11*dry)+.75*pow(abs(p.x),5.)+.12*w;
    float opacity=1.-smoothstep(.39,.97,edge);
    vec4 b=texture2D(branches,uv);
    float heat=(1.-smoothstep(0.,.51,burn))*smoothstep(.23,.72,edge+w);
    vec3 col=mix(coal,snow,smoothstep(.04,.31,w+.12*dry+.16*edge));
    col+=vec3(1.,.089,.004)*heat;
    float ink=b.a*smoothstep(.02,.26,burn);
    col=mix(col,b.rgb,ink);
    float a=max(.9*opacity,ink)*(1.-smoothstep(.93,1.,abs(p.x)))*smoothstep(-.02,.13,burn);
    a*=1.-smoothstep(.90,1.46,burn+.43*w+.07*dry);
    return vec4(col,a);
  }

  vec4 blizzard(vec2 p,float t){
    float d=length(p),fall=max(0.,t-.165);
    vec2 axis=p/max(.001,d);
    float arc=wash(axis*.24),wet=wash(p*.21+axis*.026);
    float wind=wash(p*.49-.06*fall*axis),salt=n(p*3.3);
    float brush=.19*wet+.24*arc+.09*wind+.054*salt;
    float radius=1.-pow(1.-clamp(fall*1.85,0.,1.),3.);
    float dist=d*(1.07+brush);
    float foam=dist-radius+.056*wind;
    float edge=1.-smoothstep(.02,.14,abs(foam)+.061*salt);
    float flash=1.-smoothstep(.18,.57,t);
    float dry=smoothstep(.77,1.65,t+.58*wet+.19*wind+.14*salt);
    float a=(1.-smoothstep(-.18,.016,foam))*(1.-dry);
    // A broken dry edge, three broad brush masses and a scattering of
    // sparkling snow. Points in the snow stay attached to the same turf.
    float grain=wet+.63*wind+.19*salt+.24*arc;
    float white=smoothstep(.013,.177,grain+.038*flash-.042*dry);
    vec3 hue=mix(coal,vec3(.068,.097,.13),.45+.29*salt+.22*wind);
    hue=mix(hue,snow,white*(.74+.45*wind+.23*salt));
    float red=smoothstep(-.04,.19,wet-wind*.31+.24*salt)*edge;
    float spray=smoothstep(.11,.38,arc+wind*.36+salt*.19)*smoothstep(.49,.81,d);
    red=max(red,spray*.84);
    hue=mix(hue,carmine,red);
    hue+=edge*(.12+.72*flash)*mix(vec3(.79,.88,1.),vec3(1.,.07,.08),red);
    vec2 q=vec2(p.x+.17,p.y+.09);
    vec2 mark=vec2(q.x-.46*q.y,.46*q.x+q.y)*vec2(.55,1.22)+.5;
    vec4 b=texture2D(branches,mark);
    float paint=b.a*smoothstep(.22,.51,t);
    hue=mix(hue,b.rgb,paint);
    a*=clamp(.66+.38*wind+.39*salt+.39*paint+.18*flash,0.,1.);
    a*=.39+.61*smoothstep(.04,.34,d+wet*.26);
    a=max(a,edge*(1.-dry)*smoothstep(.02,.41,wind+.47*salt+.36*arc+.12));
    return vec4(hue,a*smoothstep(.16,.25,t)*(1.-smoothstep(.90,1.,d)));
  }
`;
