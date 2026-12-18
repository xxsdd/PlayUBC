// Query the raised Piper paving mesh once during setup. DEM + offset
// alone can diverge several centimetres where a slab crosses a slope.
import plaza from './mainmall-model.bin';
import site from './library-site.json';
const [ox,oz]=site.origin,[c,s]=site.axis;
export function streetGrade(){
 const grid=new Map(),key=(x,z)=>Math.floor(x/3)*1024+Math.floor(z/3);
 function collect(raw,owner){
  if(!raw.byteLength)return; // asset-less simulation tests
  const src=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);
  const len=src.getUint32(0,true);
  const groups=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+len)));
  let p=4+len;
  for(const [name,kind,,n,k] of groups){
   const end=p+n*12;
   if(name===owner&&['pale','slab','pave','paving','granite','concrete'].includes(kind)){
    const pos=new Float32Array(raw.buffer,raw.byteOffset+p,n*3);
    const index=new Uint32Array(raw.buffer,raw.byteOffset+end,k);
    for(let i=0;i<k;i+=3){
     const a=index[i]*3,b=index[i+1]*3,d=index[i+2]*3;
     const x=pos[d],z=pos[d+2],h=pos[d+1],ax=pos[a]-x,az=pos[a+2]-z,bx=pos[b]-x,bz=pos[b+2]-z;
     const det=ax*bz-az*bx;
     if(Math.abs(det)<1e-7)continue;
     const tri={x,z,h,ax,az,bx,bz,da:pos[a+1]-h,db:pos[b+1]-h,det};
     // The longest edge is under 2.1 metres. Index by the closest 3 m cell.
     const id=key(x,z);
     if(!grid.has(id))grid.set(id,[]);
     grid.get(id).push(tri);
    }
   }
   p=end+4*k;
  }
 }
 collect(plaza,'Martha Piper Plaza');
 return ([x,z],fallback)=>{
  const u=(x-ox)*c-(z-oz)*s,v=(x-ox)*s+(z-oz)*c;
  // fitNorthPaving removes the Blender slabs at Koerner and renders
  // directly on the terrain. Use its exact triangle there.
  if(v< -20)return fallback;
  let best=.036,level=fallback;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const entries=grid.get(key(u,v)+i*1024+j);if(!entries)continue;
   for(const t of entries){
    const dx=u-t.x,dz=v-t.z;
    const a=(dx*t.bz-dz*t.bx)/t.det,b=(dz*t.ax-dx*t.az)/t.det;
    const gap=Math.max(0,-a,-b,a+b-1);
    if(gap>=best)continue;
    // Extrapolate across a narrow grout joint only if no triangle spans it.
    level=t.h+a*t.da+b*t.db;best=gap;
    if(gap===0)return level;
   }
  }
  return level;
 };
}
