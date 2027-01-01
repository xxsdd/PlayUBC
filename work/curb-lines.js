import {rampCuts,rampDrop} from './boulevard-clearance.js';
import * as T from 'three';
import packed from './curb-lines.bin';
import {world,ground} from './simulation.js';
import {aggregateTexture} from './thunderbird-pavement.js';

const cellSize=64,cellKey=(i,j)=>i*2048+j;
const {x:ox,z:oz,step}=world.terrain;

function indexRuns(){
  const data=new DataView(packed.buffer,packed.byteOffset,packed.byteLength);
  let cursor=0;
  function word(){const v=data.getUint16(cursor,true);cursor+=2;return v;}
  const cells=new Map();
  function add(a,b){
    const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5;
    const u=.88294759*x-.46947156*z,v=.46947156*x+.88294759*z
    if(u> -399.1&&u< -268.88&&v>76.1&&v<102.15)return
    const key=cellKey(Math.floor(x/cellSize),Math.floor(z/cellSize));
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push({x,z,a,b});
  }
  while(cursor<data.byteLength){
    const count=word(),points=[];
    let length=0;
    const closedPoint=(a,b)=>a.x===b.x&&a.z===b.z;
    for(let n=0;n<count;n++){
      const x=ox+word()*.08,z=oz+word()*.08;
      if(n)length+=Math.hypot(x-points[n-1].x,z-points[n-1].z);
      points.push({x,z,s:length,nx:0,nz:0});
    }
    const closed=closedPoint(points[0],points[count-1]);
    const outward=(p,q)=>{
      const d=q.s-p.s;
      return [(q.z-p.z)/d,(p.x-q.x)/d];
    };
    // Road interior lies to the left. Limit the offset at tight corners.
    for(let i=0;i<count;i++){
      const j=i===0?(closed?count-1:1):i;
      const k=i===count-1?(closed?0:count-2):i;
      const [x,z]=outward(points[j-1],points[j]),[u,v]=outward(points[k],points[k+1]);
      const m=1/Math.max(1.12,1+x*u+z*v);
      points[i].nx=(x+u)*m;points[i].nz=(z+v)*m;
    }
    for(let i=1;i<count;i++){
      const a=points[i-1],b=points[i],ds=b.s-a.s,dx=b.x-a.x,dz=b.z-a.z;
      // Match ground(): split at DEM cell sides and the x+z diagonal.
      const cuts=[0,1];rampCuts(a,b,cuts);
      function split(start,delta){
        const low=Math.min(start,start+delta),high=Math.max(start,start+delta);
        for(let j=Math.floor(low/step)+1;j*step<high;j++)cuts.push((j*step-start)/delta);
      }
      split(a.x-ox,dx);split(a.z-oz,dz);split(a.x-ox+a.z-oz,dx+dz);
      for(let d=4;d<ds;d+=4)cuts.push(d/ds);
      if(!closed)for(const station of [.85,length-.85]){
        if(a.s<station&&station<b.s)cuts.push((station-a.s)/ds);
      }
      cuts.sort((u,v)=>u-v);
      let prev=null;
      for(const t of cuts){
        const s=a.s+ds*t;
        if(prev&&s-prev.s<.006&&t<1)continue;
        const p=t===0?a:t===1?b:{x:a.x+t*dx,z:a.z+t*dz,s,nx:dz/ds,nz:-dx/ds};
        p.drop=closed?0:Math.max(0,1-Math.min(s,length-s)/.85)*.134;
        p.drop=Math.max(p.drop,rampDrop(p.x,p.z));
        if(prev)add(prev,p);
        prev=p;
      }
    }
  }
  return cells;
}

function concrete(){
  const mat=new T.MeshStandardMaterial({color:0xaaa699,roughness:.91});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.curbGrain={value:aggregateTexture()};
    const vary='varying vec3 curbPos; varying vec2 curbRun;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      curbPos=position;curbRun=uv;
      transformed.y-=.17*smoothstep(56.,77.,length(position.xz-cameraPosition.xz));`);
    shader.fragmentShader=vary+'uniform sampler2D curbGrain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 sampleAt=curbPos.xz+curbPos.y*vec2(.27,.46);
      float mineral=texture2D(curbGrain,sampleAt/.61).r;
      float run=curbRun.x/1.83;
      float w=max(fwidth(run),.0001);
      float gap=abs(fract(run+.5)-.5);
      float seam=(1.-smoothstep(.001,.004+w,gap))*min(1.,.006/w);
      float pour=.978+.022*sin(floor(run)*3.41);
      float contact=mix(.46,1.,smoothstep(.0,.10,curbRun.y));
      diffuseColor.rgb*=(.79+.43*mineral)*contact*pour*(1.-.46*seam);`);
  };
  return mat;
}

// Horizontal offset, height and outward/up normal. Both walls extend below
// grade. The two bevels catch daylight without another transparent ground pass.
const profile=[[-.094,-.06,-1,0],[-.094,.082,-1,0],[-.07,.108,0,1],
               [.072,.108,0,1],[.091,.089,1,0],[.091,-.06,1,0]];

function geometry(segments){
  const vertices=segments.length*12;
  const pos=new Float32Array(vertices*3),nor=new Float32Array(vertices*3),uv=new Float32Array(vertices*2);
  const indices=new (vertices>65535?Uint32Array:Uint16Array)(segments.length*30);
  let n=0,j=0;
  function section(p){
    const norm=Math.max(.001,Math.hypot(p.nx,p.nz));
    for(const [offset,h,out,up] of profile){
      const x=p.x+offset*p.nx,z=p.z+offset*p.nz;
      pos[3*n]=x;pos[3*n+1]=ground(x,z)+h-p.drop;pos[3*n+2]=z;
      nor[3*n]=out*p.nx/norm;nor[3*n+1]=up;nor[3*n+2]=out*p.nz/norm;
      uv[n*2]=p.s;uv[n*2+1]=h;n++;
    }
  }
  for(const {a,b} of segments){
    const start=n;
    section(a);section(b);
    for(let i=start;i<start+5;i++){
      indices[j++]=i;indices[j++]=i+6;indices[j++]=i+1;
      indices[j++]=i+6;indices[j++]=i+7;indices[j++]=i+1;
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3));
  g.setAttribute('normal',new T.BufferAttribute(nor,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(new T.BufferAttribute(indices,1));
  return g;
}

export function campusCurbs(scene){
  const spatial=indexRuns(),mesh=new T.Mesh(new T.BufferGeometry(),concrete());
  mesh.userData.noAutoCast=true;mesh.receiveShadow=true;mesh.visible=false;
  scene.add(mesh);
  let lastX=Infinity,lastZ=Infinity;
  return (eye,map)=>{
    if(map){mesh.visible=false;return;}
    const {x,z}=eye;
    if((x-lastX)**2+(z-lastZ)**2>=15**2){
      lastX=x;lastZ=z;
      const local=[],cx=Math.floor(x/cellSize),cz=Math.floor(z/cellSize);
      for(let i=cx-2;i<=cx+2;i++)for(let k=cz-2;k<=cz+2;k++){
        for(const piece of spatial.get(cellKey(i,k))??[]){
          if((x-piece.x)**2+(z-piece.z)**2<96**2)local.push(piece);
        }
      }
      mesh.geometry.dispose();
      mesh.geometry=geometry(local);
    }
    mesh.visible=mesh.geometry.index.count>0;
  };
}
