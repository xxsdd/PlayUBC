import * as T from 'three';

// Seamless two-metre leaf tile. Bake shadows, folds and pale new growth
// into one mipmapped canvas so distant shrubs need no per-leaf geometry.
export function boxwoodMaterial(){
  const c=document.createElement('canvas');c.width=c.height=512;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#373d35';ctx.fillRect(0,0,512,512);
  let seed=731;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<6200;i++){
    const x=512*rand(),y=512*rand(),angle=rand()*Math.PI,r=3.2+5*rand();
    const value=Math.round(66+86*i/6200+rand()*99);
    for(const dx of [0,x<11?512:-512])for(const dy of [0,y<11?512:-512]){
      if(x+dx< -11||x+dx>523||y+dy< -11||y+dy>523)continue;
      ctx.setTransform(Math.cos(angle),Math.sin(angle),-Math.sin(angle),Math.cos(angle),x+dx,y+dy);
      ctx.beginPath();ctx.ellipse(0,1,r,.58*r,0,0,Math.PI*2);
      ctx.fillStyle='rgba(14,19,10,.48)';ctx.fill();
      for(const t of [-1,1]){
        const v=Math.min(255,value+t*18);
        ctx.fillStyle='rgb('+v+','+v+','+Math.round(v*.94)+')';
        ctx.beginPath();ctx.moveTo(-r,0);ctx.quadraticCurveTo(0,t*r,r,0);ctx.fill();
      }
    }
  }
  const map=new T.CanvasTexture(c);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  return new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
}
// Project in metres on the dominant plane, including vertical hedge faces.
export function leafUV(points){
  const [a,b,c]=points;
  const n=new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a))
    .cross(new T.Vector3(...c).sub(new T.Vector3(...a)));
  const top=Math.abs(n.y)>Math.max(Math.abs(n.x),Math.abs(n.z));
  return points.flatMap(([x,y,z])=>[.5*(top||Math.abs(n.z)>Math.abs(n.x)?x:z),.5*(top?z:y)]);
}
