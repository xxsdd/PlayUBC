// The stamp and the ice flower share the eight axes of the snow front.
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
    float wedge=mod(a+.392699, .785398)-.392699;
    vec2 q=d*vec2(cos(wedge),abs(sin(wedge)));
    q.x*=1.+.123*cos(4.*a);
    q.y+=.022*fleck;
    float vein=1.-smoothstep(.0,.018,q.y);
    float fold=sin(9.*q.x);
    float w=.122-.258*abs(q.x-.36)-.03*fold*fold;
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

  vec4 trail(vec2 p,float t){
    vec2 uv=p*.5+.5;
    float w=wash(p*vec2(.068,.142)),dry=n(p*vec2(.4,2.2));
    float front=uv.x+.13*w;
    float burn=t-front*.28;
    float edge=abs(p.y+.28*w+.11*dry)+.75*pow(abs(p.x),5.)+.12*w;
    float opacity=1.-smoothstep(.39,.97,edge);
    vec4 b=texture2D(branches,uv);
    float heat=(1.-smoothstep(0.,.51,burn))*smoothstep(.23,.72,edge+w);
    vec3 col=mix(coal,snow,.64*smoothstep(.04,.31,w+.12*dry+.16*edge));
    col+=vec3(.8,.066,.004)*heat;
    float ink=b.a*smoothstep(.19,.52,burn);
    col=mix(col,b.rgb,ink);
    float a=max(.9*opacity,ink)*(1.-smoothstep(.93,1.,abs(p.x)))*smoothstep(-.02,.13,burn);
    a*=1.-smoothstep(.90,1.46,burn+.43*w+.07*dry);
    return vec4(col,.74*a);
  }

  vec4 blizzard(vec2 p,float t){
    float d=length(p),fall=max(0.,t-.165);
    vec2 axis=p/max(.001,d);
    float arc=wash(axis*.24),wet=wash(p*.21+axis*.026);
    float wind=n(p*.73-.12*fall*axis),salt=n(p*3.3);
    float brush=.082*wet+.115*arc+.029*wind+.019*salt;
    float radius=1.-pow(1.-clamp(fall*2.12,0.,1.),3.);
    float flash=1.-smoothstep(.24,.69,t);
    float dry=smoothstep(.72,1.62,t+.46*wet+.21*wind+.17*salt);
    float foam=d+.51*brush-.961*radius;
    float crest=1.-smoothstep(.004,.046,abs(foam)+.023*salt);
    float fold=axis.x*axis.x-axis.y*axis.y;
    float lobe=abs(2.*fold*fold-1.);
    float petal=d+brush-radius*(.92-.51*sqrt(max(0.,1.-lobe)));
    float rim=1.-smoothstep(.009,.084,abs(petal)+.02*wind);
    float rib=smoothstep(.947,1.,lobe+.048*wet)*(1.-smoothstep(.49,.88,d));
    float white=smoothstep(-.018,.146,wet+.24*wind+.16*salt+.19*arc-petal*.72-.19);
    vec3 hue=mix(coal,snow,clamp(.72*white+rim+.34*arc+.11*salt,0.,1.));
    hue=mix(hue,carmine,max(.83*rib,rim*smoothstep(.04,.25,arc+.21*salt)));
    hue+=crest*(.29+.82*flash)*mix(snow,carmine,smoothstep(-.08,.1,arc));
    vec2 q=vec2(p.x+.17,p.y+.09);
    vec2 mark=vec2(q.x-.46*q.y,.46*q.x+q.y)*vec2(.55,1.22)+.5;
    vec4 b=texture2D(branches,mark);
    float paint=b.a*smoothstep(.42,.81,t);
    hue=mix(hue,b.rgb,paint);
    float a=(1.-smoothstep(-.13,.012,foam))*(.35+.42*smoothstep(-.22,.06,-petal)+.24*wind+.17*salt);
    a=clamp(a+.62*rim+.59*paint+.95*crest,0.,1.);
    return vec4(hue,a*(1.-dry)*smoothstep(.16,.23,t)*(.63+.37*smoothstep(.1,.44,d))*(1.-smoothstep(.96,1.,d)));
  }
`;
