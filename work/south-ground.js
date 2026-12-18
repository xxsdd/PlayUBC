// Main Mall south, in metres. Keep survey paths on the same DEM planes as
// pedestrians, and below the existing street-lamp and ground shadow receivers.
import site from './south-ground.json';
import {spot} from './commons-ground.js';
import {cycleLamp} from './cycle-light.js';

export function southGround(g){
  for(const [key,color,mat,y] of [['stone',0xd6cdbb,'pavers',.038],['slabs',0xc3baae,'concrete',.039],
    ['meadow',0x554d31,'turf',.029]]){
    const points=site[key];
    for(let j=0;j<points.length;j+=3)
      g.tri(points.slice(j,j+3).map(([x,z])=>[x,g.ground(x,z)+y,z]),color,mat);
  }
  let seed=522;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const colors=[0xc4ac70,0xb29c57,0x88914d,0x657837,0x777741,0xcaaf63,0x827349];
  for(const [u,v,h] of site.seeds){
    const [x,z]=spot(u,v),y=g.ground(x,z)+.022;
    for(let n=0;n<13;n++){
      const a=rand()*6.283,dx=Math.cos(a),dz=Math.sin(a),lean=.11+.29*rand();
      const H=h*(.42+rand()*.64),xx=x+dx*.15,zz=z+dz*.15;
      const blade=(k,w)=>[xx+dx*lean*k*k+dz*w,y+H*k,zz+dz*lean*k*k-dx*w];
      const tint=colors[Math.floor(rand()*colors.length)];
      g.tri([blade(0,-.033),blade(0,.033),blade(1,0)],tint,'matte');
      if(n===0||n===3){
        const p=blade(.9,0);
        g.tri([p,blade(1.06,.017),blade(1.21,0)],0xe4c389,'matte');
      }
    }
  }
}

// One shared paving material. Broad strokes at distance, individual joints
// near the camera. Project the rider's actual headlamp cone across slabs.
export function pavementShader(shader){
  Object.assign(shader.uniforms,cycleLamp);
  shader.fragmentShader='uniform vec4 beamPose; uniform vec2 beamRange;\n'+shader.fragmentShader;
  return `
    if(abs(skin-8.)<.25||abs(skin-1.)<.25){
      float field=step(7.,skin);
      vec2 size=mix(vec2(1.24,1.56),vec2(.216,.109),field);
      vec2 axis=vec2(.999997*local.x-.0024*local.y,.0024*local.x+.999997*local.y);
      vec2 brick=axis/size;
      brick.x+=field*mod(floor(brick.y),2.)*.5;
      float edge=max(groove(brick.y,.006/size.y*.5),groove(brick.x,.005/size.x*.5));
      vec3 variation=textureLod(detailBits,(floor(brick)+.5)/256.,0.).rgb-.5;
      float vis=1.-smoothstep(.3,.96,max(fwidth(brick.x),fwidth(brick.y)));
      float border=1.-smoothstep(.04,.085,abs(abs(axis.x+448.6)-7.2));
      float streak=texture2D(detailBits,axis*vec2(.13,.019)).g-.5;
      diffuseColor.rgb=mix(vec3(.431,.422,.397),vec3(.51,.465,.397),field);
      diffuseColor.rgb*=(1.+.135*streak+.056*fleck.g+range*(.37*grain+vis*(.24*variation.r-.36*edge))-.09*border);
      diffuseColor.rgb+=variation.b*vec3(.044,.019,-.009)*vis;
      float line=groove(axis.y/5.4,.0016)*field;
      diffuseColor.rgb*=1.-.24*line;
      roughnessFactor=.72+.13*variation.g;
      vec2 shadow=local-vec2(-477.9,22.);
      float lintel=exp(-abs(shadow.x)*.40)*(1.-smoothstep(30.,48.,abs(shadow.y)));
      float edgeL=length((local-vec2(-422.,440.4))*vec2(.83,1.));
      float glow=.63*exp(-.069*edgeL*edgeL)+.65*exp(-.059*dot(local-vec2(-411.,523.),local-vec2(-411.,523.)));
      glow+=.7*exp(-.071*dot(local-vec2(-359.,484.),local-vec2(-359.,484.)));
      glow+=.52*exp(-.066*dot(local-vec2(-418.,274.),local-vec2(-418.,274.)));
      glow+=.37*lintel*(.85+.15*sin(local.y*1.77));
      totalEmissiveRadiance+=diffuseColor.rgb*terminalNight*vec3(1.,.67,.34)*glow;
      if(beamRange.x>.001){
        vec2 b=stageP.xz-beamPose.xy;
        float along=dot(b,beamPose.zw);
        float across=dot(b,vec2(-beamPose.w,beamPose.z));
        float span=.42+.24*max(0.,along);
        float power=exp(-2.*across*across/(span*span))*smoothstep(.25,2.9,along);
        power*=1.-smoothstep(3.,11.,along);
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.18,.21,.244)*power*beamRange.x*(1.-smoothstep(beamRange.y-.75,beamRange.y,along));
      }
    }`;
}
