import site from './south-ground.json';
import {ground,footHeight} from './simulation.js';
import {terminalPaving} from './exchange-terminal.js';

// Use the very triangles submitted by southGround, including their lifted
// draw offsets. Keep longitudinal slope physics on the underlying terrain.
const bins=new Map(),span=10,cell=x=>Math.floor(x/span),key=(x,z)=>x*8192+z;
let ready=false;
function populate(){
  for(const [t,offset] of [[site.stone,.038],[site.slabs,.039],[site.meadow,.029],[terminalPaving,0]]){
    for(let i=0;i<t.length;i+=3){
      const [a,b]=t[i],[c,d]=t[i+1],[e,f]=t[i+2];
      const det=(d-f)*(a-e)+(e-c)*(b-f);
      if(Math.abs(det)<1e-9)continue;
      const poly={e,f,ax:(d-f)/det,az:(e-c)/det,bx:(f-b)/det,bz:(a-e)/det,
        u:height(t,i,offset),v:height(t,i+1,offset),w:height(t,i+2,offset)};
      for(let x=cell(Math.min(a,c,e));x<=cell(Math.max(a,c,e));x++)
        for(let z=cell(Math.min(b,d,f));z<=cell(Math.max(b,d,f));z++){
          const id=key(x,z);
          if(!bins.has(id))bins.set(id,[]);
          bins.get(id).push(poly);
        }
    }
  }
  ready=true;
}
function height(vertices,i,offset){
  const [x,z,y]=vertices[i];
  return vertices===terminalPaving?y:ground(x,z)+offset;
}
export function support(x,z){
  if(!ready)populate();
  const entries=bins.get(key(cell(x),cell(z)));
  let y=footHeight(x,z);
  if(entries)for(const p of entries){
    const dx=x-p.e,dz=z-p.f;
    const a=p.ax*dx+p.az*dz,b=p.bx*dx+p.bz*dz;
    if(a>=-.000001&&b>=-.000001&&a+b<=1.000001)y=Math.max(y,a*p.u+b*p.v+(1-a-b)*p.w);
  }
  return y;
}

