import {weather} from './campus-weather.js';
// Angular terrain data derived from AWS Terrain Tiles / Mapzen (see terrain-attribution.md).
// Keep the far shoreline outside the playable terrain and its collision index.
import * as T from 'three';
import raw from './inlet.bin';
import {surfaceNoise} from './campus-rooms.js';
import {world} from './simulation.js';
import {tideTime,tideLevel,tideField,waveGLSL,oceanMesh} from './shore-tide.js';
import {gullFlight} from './shore-birds.js';
export function inlet(scene,sky){
  const values=new Int16Array(raw.buffer,raw.byteOffset,raw.byteLength/2);
  const count=1501,points=[],details=[],indices=[];
  for(let layer=0;layer<3;layer++){
    for(let i=0;i<count;i++){
      const k=layer*count+i,angle=(i/(count-1)*188-94)*Math.PI/180;
      const radius=3150+layer*680;
      const fade=Math.min(1,i/60,(count-1-i)/60);
      const slope=values[3*k]/300000,alt=values[3*k+1];
      // The azimuth samples are only 0.125 degrees apart. Smooth the
      // illumination independently so adjacent facets do not form stripes.
      let face=0;
      for(let j=-8;j<=8;j++){
        const idx=layer*count+Math.max(0,Math.min(count-1,i+j));
        face+=values[3*idx+2]*(9-Math.abs(j))/(81*255);
      }
      for(const t of [0,.48,.83,1]){
        points.push(Math.sin(angle)*radius,radius*((slope+.011)*t*fade-.011),-Math.cos(angle)*radius);
        details.push(t,layer,alt,face);
      }
      if(i)for(let j=0;j<3;j++){const v=k*4+j;indices.push(v-4,v-3,v,v,v-3,v+1);}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('layerInfo',new T.Float32BufferAttribute(details,4));geo.setIndex(indices);
  const params={aerialFog:{value:0},noiseField:{value:surfaceNoise()},horizon:sky.horizon,sunOn:sky.sunOn,cloudCover:sky.cloudCover,sunDir:sky.sunDir,clock:tideTime};
  const ridge=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,uniforms:params,
    vertexShader:`attribute vec4 layerInfo;
      varying vec4 info;varying vec3 dir;
      void main(){
        dir=normalize(position);info=layerInfo;
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);
      }`,
    fragmentShader:`varying vec4 info;varying vec3 dir;
      uniform float aerialFog;uniform vec3 horizon,sunDir;uniform float sunOn,cloudCover;uniform sampler2D noiseField;
      void main(){
        vec2 uv=vec2(atan(dir.x,-dir.z),dir.y);
        vec3 bands=texture2D(noiseField,uv*vec2(.91,.52)+.39*info.y).rgb-.5;
        float grain=texture2D(noiseField,uv*vec2(9.,2.)+bands.g*.12).r;
        float relief=(info.w-.5)*.41+bands.r*.36+bands.b*.26;
        float slant=texture2D(noiseField,vec2(uv.x-uv.y*.69,uv.y)*vec2(.52,.84)).b-.5;
        vec2 gullies=vec2(uv.x+uv.y*.36+.0014*slant,uv.y)*vec2(1.26,.24);
        vec3 rock=texture2D(noiseField,gullies+info.y*.29).rgb-.5;
        float face=clamp(.5+relief*.35+slant*.58+.35*rock.b,.05,1.);
        float facing=.57+.38*info.x+sunDir.x*relief*.54+.34*slant+.20*(grain-.5);
        float snowline=info.z*info.x+140.*bands.r+92.*(grain-.5)+160.*rock.r-100.*(face-.5);
        float snow=smoothstep(978.,1248.,snowline)*smoothstep(.55,.99,info.x);
        vec3 pine=mix(vec3(.018,.047,.083),vec3(.063,.108,.187),info.x);
        vec3 granite=mix(vec3(.062,.093,.144),vec3(.22,.239,.284),face);
        vec3 stone=mix(pine,granite,smoothstep(745.,1100.,snowline)*.75);
        vec3 ice=mix(vec3(.24,.33,.48),vec3(.93,.935,.97),smoothstep(.18,.8,face+.37*sunDir.x*relief));
        vec3 north=mix(stone*max(.19,facing),ice*(.79+.21*facing),snow);
        float mist=.055+.133*info.y+.074*(1.-info.x)+cloudCover*.16;
        float settlement=smoothstep(.13,.68,grain+bands.b*.71)*smoothstep(.105,.23,info.x)*(1.-smoothstep(.30,.53,info.x))*(1.-step(.5,info.y));
        north+=settlement*vec3(.21,.178,.147)*.32;
        vec3 land=mix(north*mix(.05,1.,sunOn),horizon,mist);
        land+=vec3(.69,.37,.14)*settlement*smoothstep(.57,.84,grain)*.69*(1.-sunOn);
        gl_FragColor=vec4(mix(land,horizon,smoothstep(.0002,.0018,aerialFog)),1.);
        #include <colorspace_fragment>
      }`}));
  ridge.frustumCulled=false;ridge.userData.noAutoCast=true;scene.add(ridge);
  const ocean=new T.Mesh(oceanMesh(),new T.ShaderMaterial({
    uniforms:{...params,...tideField(world.terrain)},vertexShader:`varying vec3 wp;
      uniform float clock;
      ${waveGLSL}
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        wp.xz+=floor(cameraPosition.xz*5.)*.2;
        wp.y+=swellLevel(wp.xz,clock)*(1.-smoothstep(11.,26.,length(position.xy)));
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`varying vec3 wp;uniform sampler2D noiseField;uniform float clock,sunOn,cloudCover;uniform float aerialFog;uniform vec3 sunDir,horizon;
      uniform sampler2D tidalMap;uniform vec4 tidalBounds;
      void main(){
        vec3 delta=wp-cameraPosition;
        vec2 a=wp.xz;
        vec2 uv=vec2(dot(a,vec2(.883,-.469)),dot(a,vec2(.469,.883)));
        float dist=length(delta);
        vec2 chart=(a-tidalBounds.xy)/tidalBounds.zw;
        float offshore=(texture2D(tidalMap,chart).r*255.-128.)*(18./127.);
        float shallow=(1.-smoothstep(4.,16.,offshore))*step(0.,min(min(chart.x,chart.y),min(1.-chart.x,1.-chart.y)));
        vec3 swell=texture2D(noiseField,uv*vec2(.0019,.0043)-clock*vec2(.00027,.0024)).rgb-.5;
        vec3 wave=texture2D(noiseField,uv*vec2(.011,.037)-clock*vec2(.0013,.009)+swell.r*.006).rgb-.5;
        vec3 cap=texture2D(noiseField,uv*vec2(.052,.092)+clock*vec2(.014,-.012)).rgb-.5;
        float phase=dot(a,vec2(.42,.92))-1.26*clock+.44*sin(dot(a,vec2(.55,-.13))-.37*clock);
        float crest=sin(phase);
        float vanish=1.-smoothstep(28.,165.,dist);
        float aa=1.-smoothstep(.3,2.8,fwidth(phase));
        vec3 N=normalize(vec3(.102*swell.r+.14*wave.b-.018*cos(phase)*aa,1.,
          .10*swell.b+.23*wave.r+.125*cap.g*vanish-aa*(.039*cos(phase)+.04*cos(dot(a,vec2(.19,2.24))-2.17*clock))));
        vec3 V=normalize(-delta);
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
        float glint=pow(max(0.,dot(V,reflect(-sunDir,N))),242.);
        vec3 tint=mix(vec3(.009,.045,.076),vec3(.04,.122,.19),clamp(.53+.8*swell.b+.5*wave.r,0.,1.));
        tint=mix(tint,vec3(.038,.119,.115)+.059*swell.r,shallow*.77);
        float light=.067+.933*sunOn;
        vec3 col=mix(tint*light,horizon,.013+.15*fresnel+.17*smoothstep(200.,3900.,dist));
        float runup=offshore+.47*wave.b+.33*swell.r;
        float lap=1.-smoothstep(.12,1.28,abs(runup-.25-.49*crest));
        float breaker=smoothstep(.63,.99,sin(1.28*runup+clock*1.42+.7*swell.r));
        float froth=smoothstep(-.42,.4,.85*cap.r+.45*cap.b+.78*wave.r+.3*swell.b+.19);
        float foam=shallow*aa*max(lap,.59*breaker*exp(-.18*max(runup,0.)))*froth;
        col+=aa*(.009*crest+.038*wave.g)*light;
        col=mix(col,vec3(.72,.826,.838)*light,foam);
        gl_FragColor=vec4(mix(col+vec3(1.,.86,.68)*glint*(1.-cloudCover)*sunOn*1.6,horizon,1.-exp(-pow(length(wp-cameraPosition)*aerialFog,2.))),1.);
        #include <colorspace_fragment>
        #ifdef FINISH_REFLECTIONS
          gl_FragColor.a=-0.42;
        #endif
      }`
  }));
  ocean.position.y=tideLevel;ocean.rotation.x=-Math.PI/2;
  ocean.userData.noAutoCast=true;ocean.frustumCulled=false;
  ocean.material.userData.finishWater=true;scene.add(ocean);
  const fly=gullFlight(scene,sky);
  return (map,seconds=0)=>{ocean.visible=ridge.visible=!map;params.aerialFog.value=weather.mist;params.clock.value=seconds;fly(map,seconds);};
}
