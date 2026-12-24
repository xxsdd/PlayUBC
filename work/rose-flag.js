import * as T from 'three';
import {at,angle,mast,paving} from './rose-levels.js';

// The hoist is pinned to the two clips on the mast. Integrating tangents
// along the fly keeps the cloth length constant as the wind changes.
export function installFlag(scene,ground){
  const c=document.createElement('canvas');
  c.width=1024;c.height=512;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#faf9ed';ctx.fillRect(0,0,1024,512);
  ctx.fillStyle='#e30c27';ctx.fillRect(0,0,256,512);ctx.fillRect(768,0,256,512);
  const half=[[0,33],[39,110],[47,114],[87,92],[68,208],[77,211],[130,151],[140,185],[149,188],
    [206,176],[185,241],[188,247],[212,258],[115,337],[112,344],[122,374],[15,361],[9,367],[11,471]];
  ctx.beginPath();
  for(const [x,y] of half.concat(half.slice(1).reverse().map(([x,y])=>[-x,y])))ctx.lineTo(512+x,y);
  ctx.closePath();ctx.fill();
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const nx=32,ny=12,geo=new T.PlaneGeometry(4.8,2.4,nx,ny);
  const cloth=new T.Mesh(geo,new T.MeshStandardMaterial({map,roughness:.94,side:T.DoubleSide}));
  const [x,z]=at(...mast);
  cloth.name='Flag Pole Plaza • Canada';cloth.position.set(x,paving(...mast,ground(x,z))+20.85,z);
  cloth.receiveShadow=true;cloth.castShadow=true;scene.add(cloth);
  const p=geo.attributes.position;p.setUsage(T.DynamicDrawUsage);
  geo.boundingSphere=new T.Sphere(new T.Vector3(),6);
  return (eye,time)=>{
    cloth.visible=(x-eye.x)**2+(z-eye.z)**2<530**2;
    if(!cloth.visible)return;
    cloth.rotation.y=angle+.18*Math.sin(time*.71);
    const breeze=.65+.22*Math.sin(time*1.09)+.12*Math.cos(time*.56);
    for(let j=0;j<=ny;j++){
      let u=.11,v=0;
      for(let i=0;i<=nx;i++){
        const a=i/nx,b=j/ny,f=a*9-time*4+.8*b;
        const theta=(.25+.59*a)*Math.sin(f)+.23*Math.sin(2.3*f+b+time*2);
        if(i){u+=4.8/nx*Math.cos(theta);v+=4.8/nx*Math.sin(theta)}
        p.setXYZ(j*(nx+1)+i,u,-2.4*b-a*a*(1-breeze)+.115*a*Math.sin(f+b*2),v);
      }
    }
    p.needsUpdate=true;geo.computeVertexNormals();
  };
}
