import * as T from 'three';
import inventory from './quad-edging.json';
import site from './library-site.json';
import {applySurvey} from './surface23.js';
import {materialScan} from './scan-materials.js';
import {ground} from './simulation.js';

const [ox,oz]=site.origin,[c,s]=site.axis;
const grade=(x,z)=>ground(ox+c*x+s*z,oz-s*x+c*z);
const buffer=()=>({p:[],n:[],uv:[],rgb:[],ix:[]});
function vertex(b,x,z,h,r,g,blue,u,v,nx=0,nz=0){
  const l=Math.hypot(nx,1,nz);
  b.p.push(x,grade(x,z)+h,z);b.n.push(nx/l,1/l,nz/l);
  b.rgb.push(r,g,blue);b.uv.push(u,v);
}
function stones(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
  m.onBeforeCompile=shader=>{
    shader.uniforms.trimStone={value:materialScan('paving')};
    shader.vertexShader='varying vec2 trimUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      trimUV=uv;
    `);
    shader.fragmentShader='uniform sampler2D trimStone;varying vec2 trimUV;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      // Physical distance along a contour in U, across the section in V.
      // Subpixel joint widths use analytic coverage on the long edges.
      float unit=trimUV.x;
      float filterWidth=clamp(fwidth(unit),.001,1.);
      float fade=1.-smoothstep(.10,.65,filterWidth);
      float edge=abs(fract(unit+.5)-.5);
      float joint=(1.-smoothstep(.004,.008+.6*filterWidth,edge))*
        min(1.,.013/filterWidth);
      float block=fract(sin(mod(floor(unit),411.)*18.517)*419.7);
      vec4 stoneData=texture2D(trimStone,trimUV*vec2(.71,.65));
      diffuseColor.rgb*=clamp(1.+1.80*(stoneData.g-.465)+fade*
        ((block-.5)*.21-joint*.68),.18,1.47);
      // The oriented contour has paving on its positive-width side.
      // A weathered outer lip and recessed sealant follow every curve.
      float salt=clamp(.62+2.2*(stoneData.g-.465)+.44*(block-.5),.08,.96);
      float stain=(1.-smoothstep(-.086,-.027+salt*.047,trimUV.y))*salt;
      float wetSeam=(1.-smoothstep(.006,.061+filterWidth*.5,edge))*salt;
      diffuseColor.rgb*=1.-fade*(vec3(.218,.238,.29)*stain+vec3(.31,.29,.32)*wetSeam);
      diffuseColor.rgb*=1.+fade*step(.945,block)*vec3(.066,.111,.168);
    `);
  };
  m.customProgramCacheKey=()=> 'quad-edging-stone-v2';
  // Quarry aggregate across each bevel; the cuts still follow the actual
  // contour distance above, so the scan adds no artificial joints.
  applySurvey(m,'grit',{scale:1.85,mix:.54,normal:.38,rough:.72,uv:[1.08,1.]});
  return m;
}
function finish(root,b,material,name){
  const geometry=new T.BufferGeometry();
  for(const [key,values,n] of [['position',b.p,3],['normal',b.n,3],['uv',b.uv,2],['color',b.rgb,3]]){
    geometry.setAttribute(key,new T.Float32BufferAttribute(values,n));
  }
  geometry.setIndex(b.ix);geometry.computeBoundingSphere();
  const mesh=new T.Mesh(geometry,material);mesh.name=name;
  mesh.receiveShadow=true;mesh.castShadow=false;
  root.add(mesh);
}
// Across, relative height, shading, normal tilt. Tops sit within 21 mm
// of grade. The side skirts terminate below the DEM to prevent light leaks.
const mould=[[-.106,-.041,.25,-4],[-.106,.005,.41,-2],
  [-.091,.019,.97,-.35],[.065,.020,1.02,0],[.083,.009,.80,.47],[.083,-.038,.39,4]];
function placeRun(cells,data,index){
  const run=data.map(([x,z])=>[x*.01,z*.01]);
  const n=run.length,closed=run[0][0]===run[n-1][0]&&run[0][1]===run[n-1][1];
  const lengths=[0],left=[];
  for(let i=1;i<n;i++){
    const dx=run[i][0]-run[i-1][0],dz=run[i][1]-run[i-1][1],len=Math.hypot(dx,dz);
    lengths.push(lengths.at(-1)+len);left.push([-dz/len,dx/len]);
  }
  const normals=run.map((_,i)=>{
    const [a,b]=left[i-1]??left[closed?n-2:0],[x,z]=left[i]??left[closed?0:n-2];
    const k=1/Math.max(.72,1+a*x+b*z);
    return [(a+x)*k,(b+z)*k];
  });
  const total=lengths.at(-1),pitch=total/Math.round(total/1.08);
  const width=run[0][1]<-209?1.08:.89;
  const tone=.92+.11*((index*73%47)/47);
  const lerp=(a,b,t)=>a+(b-a)*t;
  let last;
  for(let i=1;i<n;i++){
    const p=run[i-1],q=run[i],a=normals[i-1],b=normals[i];
    const length=lengths[i]-lengths[i-1];
    const steps=Math.ceil(length/.78);
    for(let j=0;j<=steps;j++){
      if(i!==1&&!j)continue;
      const t=j/steps,u=lerp(p[0],q[0],t),v=lerp(p[1],q[1],t);
      const nx=lerp(a[0],b[0],t),nz=lerp(a[1],b[1],t),dist=lengths[i-1]+t*length;
      const taper=closed?1:Math.min(1,Math.min(dist,total-dist)/.38);
      const profile={u,v,nx,nz,station:dist/pitch+index*5,drop:.032*(1-taper)};
      const add=(buf,o)=>{
        for(const [off,height,scale,tilt] of mould){
          const d=off*width,k=tone*scale;
          vertex(buf,o.u+o.nx*d,o.v+o.nz*d,height-o.drop,
            .321*k,.311*k,.279*k,o.station,d,o.nx*tilt,o.nz*tilt);
        }
      };
      if(last){
        const id=Math.floor((v+14)/64)*10+Math.floor((u+48)/88);
        if(!cells.has(id))cells.set(id,buffer());
        const buf=cells.get(id);
        if(last.buffer!==buf)add(buf,last);
        const start=buf.p.length/3-mould.length;add(buf,profile);
        for(let k=0;k<mould.length-1;k++){
          const x=start+k,y=x+mould.length;
          buf.ix.push(x,x+1,y,y,x+1,y+1);
        }
        profile.buffer=buf;
      }
      last=profile;
    }
  }
}
function inlet(metal,[x,z,a]){
  const dx=Math.cos(a),dz=Math.sin(a);
  function patch(u,v,w,d,h,tint){
    const st=metal.p.length/3;
    for(const [du,dv] of [[0,0],[0,d],[w,0],[w,d]]){
      const along=u+du,across=v+dv;
      vertex(metal,x+dx*along-dz*across,z+dz*along+dx*across,h,
        tint*.88,tint*.96,tint,along,across);
    }
    metal.ix.push(st,st+1,st+2,st+2,st+1,st+3);
  }
  patch(-.238,-.096,.476,.192,.008,.026);
  for(const sign of [-1,1]){
    patch(-.226,.078*sign-.008,.452,.016,.013,.19);
    patch(.218*sign-.008,-.07,.016,.14,.013,.136);
  }
  patch(-.210,-.005,.42,.01,.013,.112);
  for(let i=0;i<14;i++)patch(-.201+i*.03,-.070,.013,.140,.015,.158);
}
export function addWalkEdges(root){
  const cells=new Map(),metal=buffer();
  inventory.cm.forEach((run,i)=>placeRun(cells,run,i));
  inventory.slots.forEach(p=>inlet(metal,p));
  const mat=stones();
  for(const [id,b] of cells)finish(root,b,mat,'Mall headers / '+id);
  finish(root,metal,new T.MeshStandardMaterial({roughness:.52,metalness:.37,vertexColors:true}),'Mall slot drains');
}
