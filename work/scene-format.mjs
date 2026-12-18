// Shared by the offline viewer, the game and the repository checks.
export const slug=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{2,39}$/.test(s);
export const inside=([l,b,r,t],x,z)=>x>l&&x<r&&z>b&&z<t;
export function openFloor(room,x,z){
  return inside(room.bounds,x,z)&&!room.solids.some(rect=>inside(rect,x,z));
}
export function move(room,at,dx,dz){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.09));
  for(let i=0;i<steps;i++){
    if(openFloor(room,at[0]+dx/steps,at[1]))at[0]+=dx/steps;
    if(openFloor(room,at[0],at[1]+dz/steps))at[1]+=dz/steps;
    if(Math.hypot(at[0]-room.exit[0],at[1]-room.exit[1])<room.exit[2])return true;
  }
  return false;
}
const ensure=(ok,why)=>{if(!ok)throw Error(why)};
export function validateRoom(r,sites){
  const vector=(p,n)=>Array.isArray(p)&&p.length===n&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=100);
  const box=p=>vector(p,4)&&p[2]>p[0]&&p[3]>p[1];
  ensure(r&&Object.keys(r).sort().join(',')==='author,bounds,credits,exit,id,site,solids,spawn,title','Unknown scene fields');
  ensure(slug(r.id)&&sites.includes(r.site),'Choose a supported site and a lowercase id');
  ensure(typeof r.title==='string'&&/^[A-Za-z0-9][A-Za-z0-9 .&()’-]{1,62}$/.test(r.title),'Use a short English title');
  ensure(typeof r.author==='string'&&/^[a-z0-9][a-z0-9-]{0,38}$/i.test(r.author),'Expected a GitHub login');
  ensure(typeof r.credits==='string'&&r.credits.trim().length>=8&&r.credits.length<=500,'Credit your model and textures');
  ensure(box(r.bounds)&&Array.isArray(r.solids)&&r.solids.length<=500&&r.solids.every(box),'Invalid room or collision boxes');
  ensure(vector(r.spawn,4)&&Math.abs(r.spawn[3])<=1.4&&vector(r.exit,3)&&r.exit[2]>=.3&&r.exit[2]<=3,'Invalid camera or exit');
  ensure(openFloor(r,...r.spawn)&&openFloor(r,...r.exit)&&Math.hypot(r.spawn[0]-r.exit[0],r.spawn[1]-r.exit[1])>r.exit[2]+.2,'Blocked spawn or exit');
  return r;
}
export const maxBytes=12*1024*1024;
export function inspectGLB(bytes){
  ensure(bytes.length>=32&&bytes.length<=maxBytes,'Expected a GLB up to 12 MiB');
  const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const u=i=>dv.getUint32(i,true);
  ensure(u(0)===0x46546c67&&u(4)===2&&u(8)===bytes.length&&u(16)===0x4e4f534a,'Invalid GLB 2 header');
  const end=20+u(12);
  ensure(end<=2*1024*1024&&end+8<=bytes.length&&u(end+4)===0x004e4942&&end+8+u(end)===bytes.length,'Expected JSON and binary GLB chunks');
  const g=JSON.parse(new TextDecoder().decode(bytes.subarray(20,end)),(k,v)=>{
    ensure(!['uri','__proto__','constructor','prototype'].includes(k),'External or unsafe GLB property');
    return v;
  });
  ensure(g.asset?.version==='2.0'&&g.buffers?.length===1&&g.buffers[0].byteLength<=u(end),'Single embedded buffer required');
  ensure(!g.animations?.length&&!g.skins?.length&&g.nodes?.length<=1200&&g.meshes?.length<=500&&g.scenes?.length===1,'Export one static scene');
  const allowed=['KHR_texture_transform','KHR_materials_unlit','KHR_materials_emissive_strength','KHR_materials_specular','KHR_materials_ior','KHR_materials_clearcoat','EXT_mesh_gpu_instancing','EXT_materials_bump'];
  ensure((g.extensionsUsed||[]).every(k=>allowed.includes(k))&&(g.extensionsRequired||[]).every(k=>allowed.includes(k)),'Disable compression, lights and unsupported extensions');
  for(const view of g.bufferViews){
    ensure(view.buffer===0&&Number.isSafeInteger(view.byteLength)&&view.byteLength>0&&Number.isSafeInteger(view.byteOffset??0)&&(view.byteOffset??0)>=0&&(view.byteOffset??0)+view.byteLength<=u(end),'Invalid buffer view');
  }
  for(const a of g.accessors)ensure(!a.sparse&&Number.isSafeInteger(a.count)&&a.count>0&&a.count<=2000000&&!!g.bufferViews[a.bufferView],'Invalid or sparse accessor');
  let pixels=0;
  for(const image of g.images||[]){
    const v=g.bufferViews[image.bufferView];
    ensure(v&&['image/png','image/jpeg'].includes(image.mimeType),'Embed PNG or JPEG textures');
    const start=end+8+(v.byteOffset??0),d=new DataView(bytes.buffer,bytes.byteOffset+start,v.byteLength);
    let w,h;
    if(image.mimeType==='image/png'&&d.getUint32(0)===0x89504e47&&d.getUint32(12)===0x49484452){
      w=d.getUint32(16);h=d.getUint32(20);
    }else if(image.mimeType==='image/jpeg'&&d.getUint16(0)===0xffd8){
      for(let p=2;p+9<v.byteLength;){
        if([0xffc0,0xffc1,0xffc2].includes(d.getUint16(p))){h=d.getUint16(p+5);w=d.getUint16(p+7);break}
        p+=2+d.getUint16(p+2);
      }
    }
    ensure(w>0&&h>0&&w<=2048&&h<=2048,'Invalid image or texture over 2048px');
    pixels+=w*h;
  }
  ensure(pixels<=24*1024*1024,'Texture budget exceeded');
  let triangles=0,instances=0,draws=0;
  const visited=new Set();
  function visit(i,depth){
    const n=g.nodes[i];
    ensure(n&&!visited.has(i)&&depth<64,'Invalid node graph');visited.add(i);
    if(n.mesh!==undefined){
      const attrs=n.extensions?.EXT_mesh_gpu_instancing?.attributes;
      const copies=attrs?g.accessors[Object.values(attrs)[0]].count:1;
      instances+=copies;
      for(const p of g.meshes[n.mesh].primitives){
        ensure((p.mode??4)===4&&!p.targets,'Static triangles only');
        triangles+=copies*g.accessors[p.indices??p.attributes.POSITION].count/3;
        draws++;
      }
    }
    for(const child of n.children||[])visit(child,depth+1);
  }
  for(const root of g.scenes[0].nodes)visit(root,0);
  ensure(triangles>0&&triangles<=550000&&instances<=8000&&draws<=600,'Geometry budget exceeded');
  return {triangles,instances,draws,pixels};
}
