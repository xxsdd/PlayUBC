import {plants as flora,markPlant,plantAt,shrubAt,named} from './plants29.js'
import {bindInstances} from './beds28.js'
import * as T from 'three';
import {ground} from './simulation.js';
import {plantingMask} from './campus-grounds.js';
import {northFlags,BED} from './north-mask.js';
import {lightingBudget} from './lighting-budget.js';
import leaves from './parkade-leaf-spray.png';
import {surveyMaps} from './surface23.js';

// Open arching leaf sprays with a darker leaf base. The same bed mask
// that colours the ground keeps these rooted off hardscape and lawns.
export function shrub(){
  const xyz=[],uv=[],colors=[],ix=[];
  // A low apron, a middle whorl and upright tips. Convex panels fold
  // across the midrib as well as along the growth direction, within
  // the half-metre clearance used by districtPlanting.
  for(let i=0;i<10;i++){
    const a=i*2.39996+.21*Math.sin(i*7),c=Math.cos(a),s=Math.sin(a);
    const r=i<5?.405:i<8?.292:.153;
    const h=(i<5?.31:i<8?.51:.64)+.065*Math.cos(a*2);
    const offset=xyz.length/3;
    const hue=.93+.11*Math.sin(a*3.7);
    for(const t of [0,.60,1])for(const sign of [-1,0,1]){
      const across=.29*sign*(1-.39*t)+t*.04*Math.sin(a);
      const ridge=(1-sign*sign)*t*(1-t)*.23;
      const out=r*(.10+t*t)+ridge;
      xyz.push(out*c-s*across,h*(1.98*t-.98*t*t)+ridge+.04*sign*t*Math.sin(a*2),out*s+c*across);
      uv.push((sign+1)*.5,t);
      const k=.39+t*.85+ridge*1.9;colors.push(k*hue,k*(.98+.26*(hue-1)),k*(1.12-.23*t));
    }
    for(let j=offset;j<offset+6;j+=3)for(const k of [j,j+1])ix.push(k,k+3,k+1,k+1,k+3,k+4);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}

let leafMaterial;
export function shrubMaterial(){
  if(leafMaterial)return leafMaterial;
  const tex=new T.TextureLoader().load(leaves);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const mat=new T.MeshLambertMaterial({map:tex,vertexColors:true,alphaTest:.38,alphaToCoverage:true,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',
      T.ShaderChunk.lights_lambert_pars_fragment.replace(
        'vec3 irradiance = dotNL * directLight.color;',
        'vec3 irradiance = (.14+.86*dotNL + .39*max(-dot(geometryNormal,directLight.direction),.0)) * directLight.color;'));
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal=normalize(normal*.79+mat3(viewMatrix)*vec3(.09,1.18,-.06));');
  };
  return leafMaterial=mat;
}

// Sword ferns occupy clusters in the shaded tree wells. A bent rachis
// carries tapered pairs of pinnae whose lower faces catch reflected light.
// They share one indexed mesh and never require a transparent draw.
function fern(){
  const xyz=[],colour=[],ix=[];
  function blade(a,b,width,shade){
    const i=xyz.length/3;
    const edge=new T.Vector3(b.z-a.z,0,a.x-b.x).normalize();
    for(const [f,w,h,k] of [[0,0,0,.62],[.41,-1,.023,.98],[.43,1,.017,.75],[1,0,-.002,1.23]]){
      const p=a.clone().lerp(b,f).addScaledVector(edge,w*width);
      xyz.push(p.x,p.y+h,p.z);
      const t=shade*k;
      colour.push(t*.116,t*.216,t*.054);
    }
    ix.push(i,i+1,i+2,i+1,i+3,i+2);
  }
  for(let j=0;j<10;j++){
    const a=j*2.39996,c=Math.cos(a),s=Math.sin(a);
    const length=.47-j*.034,reach=.42+j*.047;
    const side=new T.Vector3(s,0,-c);
    const at=t=>new T.Vector3(c*t*length,reach*(2.26*t-1.44*t*t),s*t*length);
    let base=at(0);
    for(let n=1;n<=9;n++){
      const t=n/10,stem=at(t);
      blade(base,stem,.005,.64);
      const size=.087*Math.sin(t*Math.PI)**.63;
      if(n>1)for(const sign of [-1,1]){
        const end=at(t+.12).addScaledVector(side,sign*size);
        end.y+=.025*Math.cos(a+sign*t);
        blade(stem,end,.013+.004*(1-t),(.49+.55*t+.03*j)*(1+.11*sign));
      }
      base=stem;
    }
    blade(base,at(1),.015,1.17);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colour,3));g.setIndex(ix);
  g.computeVertexNormals();return g;
}
// Keep the soil in a separate nearby pass: the terrain program already
// uses the device's sampler budget. Every patch comes from the same 20 cm
// cells as the planting plan. No photo is projected on paving or grass.
function bedSurface(chips,fallen){
  const mat=new T.MeshStandardMaterial({map:chips.color,normalMap:chips.relief,roughness:.84,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  mat.name='Garden · wood chips and fallen leaves';
  mat.userData.surface23='mulch';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.fallenColour={value:fallen.color};
    shader.uniforms.fallenRelief={value:fallen.relief};
    shader.vertexShader='attribute vec4 bedHeight;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 bedLocal=position.xz+.5;
        transformed.y=mix(mix(bedHeight.x,bedHeight.y,bedLocal.x),
                          mix(bedHeight.z,bedHeight.w,bedLocal.x),bedLocal.y);
        vec2 bedXY=(instanceMatrix*vec4(transformed,1.)).xz;
        vMapUv=vec2(bedXY.x,-bedXY.y)*.64;
        vNormalMapUv=vMapUv;`);
    shader.fragmentShader='uniform sampler2D fallenColour,fallenRelief;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        // A rotated, larger leaf layer collects in pockets of bark instead
        // of repeating at the same pitch and bearing as the underlying cut.
        mat2 turn=mat2(.80,.60,-.60,.80);
        vec2 leafUV=turn*vMapUv*.746+vec2(.139,.819);
        vec3 wood=texture2D(map,vMapUv).rgb;
        vec3 fallen=texture2D(fallenColour,leafUV).rgb;
        float patches=.5+.23*sin(dot(vMapUv,vec2(1.84,2.92)))+.17*cos(dot(leafUV,vec2(-3.4,1.57)));
        float scatter=clamp(.06+.86*smoothstep(.42,.78,patches+.51*(fallen.r-wood.r)),.06,.92);
        vec3 soil=mix(wood*vec3(1.01,.95,.85),fallen*vec3(.95,.98,.89),scatter);
        float d=length(vViewPosition);
        diffuseColor.rgb*=mix(soil,vec3(.091,.064,.039),smoothstep(22.,52.,d));`)
      .replace('#include <normal_fragment_maps>',`
        vec3 chipN=texture2D(normalMap,vNormalMapUv).rgb;
        vec3 leafN=texture2D(fallenRelief,leafUV).rgb;
        vec2 slope=mix(chipN.rg*2.-1.,transpose(turn)*(leafN.rg*2.-1.),scatter);
        slope*=.79*(1.-smoothstep(20.,46.,d));
        normal=normalize(tbn*vec3(slope,sqrt(max(.025,1.-dot(slope,slope)))));
        roughnessFactor=clamp(mix(chipN.b,leafN.b,scatter),.55,.99);`);
  };
  return mat;
}
function* dressBeds(root,inBed,cells,material){
  const grid=new Map(),p=new T.Vector3();
  const height=(u,v)=>{
    p.set(u,0,v).applyMatrix4(root.matrixWorld);
    return ground(p.x,p.z);
  };
  // One nibble per 2×2 quadrant, in the same X-major order as the
  // subdivisions below. A partial tile always splits, regardless of slope.
  function quadrant(x,z){
    return +inBed(x,z) | inBed(x,z+1)<<1 | inBed(x+1,z)<<2 | inBed(x+1,z+1)<<3;
  }
  function tile(x,z,n,bits){
    if(!bits)return;
    if(n===4&&bits!==0xffff){
      tile(x,z,2,bits&15);tile(x,z+2,2,bits>>4&15);
      tile(x+2,z,2,bits>>8&15);tile(x+2,z+2,2,bits>>12);
      return;
    }
    if(n===2&&bits!==15){
      if(bits&1)tile(x,z,1,1);
      if(bits&2)tile(x,z+1,1,1);
      if(bits&4)tile(x+1,z,1,1);
      if(bits&8)tile(x+1,z+1,1,1);
      return;
    }
    const u=x/5-86,v=z/5-525,w=n/5;
    const y=height(u+w/2,v+w/2);
    const a=height(u,v),b=height(u+w,v),c=height(u,v+w),d=height(u+w,v+w);
    // Only a full tile needs the five terrain samples before splitting.
    if(n>1&&Math.abs((a+b+c+d)/4-y)>.008){
      const half=n/2,full=n===4?15:1;
      tile(x,z,half,full);tile(x,z+half,half,full);
      tile(x+half,z,half,full);tile(x+half,z+half,half,full);
      return;
    }
    const key=Math.floor(u/24)+','+Math.floor(v/24);
    if(!grid.has(key))grid.set(key,[]);
    grid.get(key).push([u+w/2,v+w/2,w,y,a,b,c,d]);
  }
  for(let y=900;y<1680;y+=4){
    for(let x=170;x<1110;x+=4){
      const bits=quadrant(x,y) | quadrant(x,y+2)<<4 | quadrant(x+2,y)<<8 | quadrant(x+2,y+2)<<12;
      if(bits)tile(x,y,4,bits);
    }
    yield;
  }
  const m=new T.Matrix4();
  for(const rows of grid.values()){
    const geometry=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    const offsets=new T.InstancedBufferAttribute(new Float32Array(rows.length*4),4);
    geometry.setAttribute('bedHeight',offsets);
    const part=new T.InstancedMesh(geometry,material,rows.length);
    rows.forEach(([u,v,w,y,a,b,c,d],i)=>{
      // Store corner heights in the same 20 cm units as the plan.
      m.makeScale(w,.2,w).setPosition(u,y+.009,v);
      part.setMatrixAt(i,m);offsets.setXYZW(i,(a-y)*5,(b-y)*5,(c-y)*5,(d-y)*5);
    });
    part.name='Library garden soil';part.receiveShadow=true;part.userData.noAutoCast=true;
    part.computeBoundingSphere();root.add(part);
    const center=part.boundingSphere.center.clone().applyMatrix4(root.matrixWorld);
    cells.push({part,center,radius:part.boundingSphere.radius,soil:true});
    yield;
  }
}
export function gardenBeds(root){
  const mat=shrubMaterial(),g=shrub(),cells=[];
  const leaves=fern(),green=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  green.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal=normalize(normal+mat3(viewMatrix)*vec3(0.,1.24,0.));');
  };
  const chips=surveyMaps('mulch'),fallen=surveyMaps('litter');
  function* placeShrubs(inBed){
    const obj=new T.Object3D(),point=new T.Vector3(),shade=new T.Color();
    let seed=4707;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const grid=new Map();
    for(let v=-342;v< -191;v++){
      for(let u=-48;u<134;u++){
        const a=u+random(),b=v+random();
        const x=Math.floor((a+86)*5),y=Math.floor((b+525)*5);
        if(!inBed(x,y)||!inBed(x+2,y)||!inBed(x-2,y)||!inBed(x,y+2)||!inBed(x,y-2))continue;
        // Retain the open sight lines at the benches and tree wells. Sparse,
        // ankle-high spreading groundcover breaks up the flat mulch without
        // introducing tall shrubs or encroaching on any paved crossing.
        const low=a<16&&b> -305&&b< -220;
        const cluster=Math.sin(a*.78+b*.33)+Math.sin(b*.81-a*.28);
        const local=Math.cos(a*2.31+b*1.15)+Math.sin(b*2.14-a*1.32);
        const patch=.65*cluster+.35*local;
        if(low?patch<-.12:random()>.57+.23*cluster)continue;
        const key=Math.floor(a/30)+','+Math.floor(b/30);
        if(!grid.has(key))grid.set(key,[]);
        point.set(a,0,b).applyMatrix4(root.matrixWorld);
        const base=ground(point.x,point.z);
        if(low){
          const w=.48+.16*patch;
          const fernKey=key+'f';
          if(!grid.has(fernKey))grid.set(fernKey,[]);
          const fernPatch=Math.sin(.83*a-.54*b)+.3*local<.18;
          grid.get(fernPatch?fernKey:key).push([a,base-.015,b,w,.213+.05*patch,a+b,.53+.17*patch]);
          // Small daughter plants stay clustered at soil level instead
          // of forming an evenly spaced hedge. Check each new centre.
          for(let j=0;j<(patch>.54?4:2);j++){
            const angle=a*7.1+b*3.6+j*2.39996;
            const p=a+w*.49*Math.sin(angle),q=b+w*.49*Math.cos(angle);
            const i=Math.floor((p+86)*5),k=Math.floor((q+525)*5);
            if(!inBed(i,k)||!inBed(i+2,k)||!inBed(i-2,k)||!inBed(i,k+2)||!inBed(i,k-2))continue;
            point.set(p,0,q).applyMatrix4(root.matrixWorld);
            grid.get(fernPatch&&j===0?fernKey:key).push([p,ground(point.x,point.z)-.014,q,w*(.56+.085*j),.148+.03*j,angle,.93-.16*j]);
          }
        }else{
          const w=.76+random()*.47;
          grid.get(key).push([a,base-.035,b,w,w*(.65+.16*cluster+random()*.5),random()*6.28,random()]);
        }
      }
      if((v+342)%4===3)yield;
    }
    for(const [key,rows] of grid){
      if(!rows.length)continue;
      const fernPlot=key.endsWith('f');
      const part=new T.InstancedMesh(fernPlot?leaves:g,fernPlot?green:mat,rows.length);
      rows.forEach(([u,y,v,w,h,angle,tone],i)=>{
        obj.position.set(u,y,v);obj.scale.set(w,h,w);obj.rotation.y=angle;obj.updateMatrix();
        part.setMatrixAt(i,obj.matrix);
        part.setColorAt(i,shade.setRGB(.60+tone*.61,.68+tone*.55,.81+tone*.26));
      });
      part.receiveShadow=true;
      // bindInstances computes the bounding sphere before seasonal scaling.
      bindInstances(part,(i,x,z)=>{
        point.set(x,0,z).applyMatrix4(root.matrixWorld)
        return [fernPlot?flora.fern:shrubAt(point.x,point.z),point.x,point.z]
      })
      root.add(part);
      const center=part.boundingSphere.center.clone().applyMatrix4(root.matrixWorld);
      cells.push({part,center,radius:part.boundingSphere.radius,fernPlot});
      yield;
    }
  }
  let soilReady=false,soilDrawn=false,started=false;
  if(chips&&fallen)Promise.all([chips.ready,fallen.ready]).then(ok=>{soilReady=ok.every(Boolean);});
  // Resume only while this district is active. A yield is a short scanline
  // or one completed mesh, never a partially populated instance buffer.
  const jobs=[];
  return position=>{
    if(!started||(soilReady&&!soilDrawn)){
      const mask=plantingMask();if(!mask)return;
      const inBed=(x,y)=>!!(northFlags(mask,x,y)&BED);
      root.updateWorldMatrix(true,false);
      if(soilReady&&!soilDrawn){
        soilDrawn=true;
        jobs.push(dressBeds(root,inBed,cells,bedSurface(chips,fallen)));
      }
      if(!started){
        started=true;
        jobs.push(placeShrubs(inBed));
      }
    }
    if(jobs.length){
      const deadline=performance.now()+2;
      for(let i=0;i<32&&jobs.length;i++){
        if(jobs[0].next().done)jobs.shift();
        if(performance.now()>=deadline)break;
      }
    }
    for(const {part,center,radius,fernPlot,soil} of cells){
      const range=Math.hypot(position.x-center.x,position.z-center.z)-radius;
      if(soil){part.visible=range<(lightingBudget.economy?21:49);continue;}
      part.visible=range<(fernPlot?(lightingBudget.economy?15:39):lightingBudget.economy?53:90);
      part.castShadow=range<(fernPlot?15:30)&&!lightingBudget.economy;
    }
  };
}
