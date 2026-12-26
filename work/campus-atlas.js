import {world} from './simulation.js';
import {paintArena} from './arena-map.js';

// Geometry stays in survey metres. Only rasterize when the viewport changes.
export function campusAtlas(game,labels,route){
  const layer=document.createElement('canvas');
  layer.className='atlas';
  layer.hidden=true;
  game.after(layer);
  const c=layer.getContext('2d',{alpha:false});
  const paths=new Map();
  function path(points,p=new Path2D(),close=false){
    p.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)p.lineTo(...points[i]);
    if(close)p.closePath();
    return p;
  }
  const edge=path(world.boundary,undefined,true);
  const covers={2:'#cbd9b8',3:'#bdd1ad',5:'#b6c9a0',8:'#ded8bc',9:'#accfd6'};
  const plates=[];
  for(const [kind,rings] of world.surfaces)if(covers[kind]){
    const p=new Path2D();
    for(const ring of rings)path(ring,p,true);
    plates.push([p,covers[kind]]);
  }
  for(const [,width,points] of world.roads){
    if(points.length<2)continue;
    const size=Math.max(1,Math.round(width));
    if(!paths.has(size))paths.set(size,new Path2D());
    path(points,paths.get(size));
  }
  const blocks=new Path2D();
  for(const [,,,rings] of world.buildings)for(const ring of rings)path(ring,blocks,true);
  const routes=world.routes.map(r=>path(r.shape));
  const guide=route&&path(route);
  let dirty=true, last='';
  function draw(center,mpp,zoom,player){
    const {clientWidth:w,clientHeight:h}=game,d=Math.min(devicePixelRatio,1.5);
    const x=w/2-center.x/mpp,y=h/2-center.z/mpp;
    const u=x+player.p[0]/mpp,v=y+player.p[1]/mpp;
    const key=[Math.round(u),Math.round(v),player.yaw.toFixed(2)].join();
    if(!dirty&&key===last)return;
    dirty=false;last=key;
    if(layer.width!==Math.round(w*d))layer.width=Math.round(w*d);
    if(layer.height!==Math.round(h*d))layer.height=Math.round(h*d);
    c.setTransform(d,0,0,d,0,0);c.fillStyle='#27454e';c.fillRect(0,0,w,h);
    c.fillStyle='#ffffff1c';
    for(let a=12;a<w;a+=24)for(let b=12;b<h;b+=24)c.fillRect(a,b,1.35,1.35);
    
    c.save();c.translate(x,y);c.scale(1/mpp,1/mpp);
    c.lineJoin=c.lineCap='round';c.clip(edge);
    c.fillStyle='#e3e7d4';c.fill(edge);
    for(const [p,color] of plates){c.fillStyle=color;c.fill(p,'evenodd')}
    function stroke(p,color,width){c.lineWidth=width;c.strokeStyle=color;c.stroke(p)}
    for(const [size,p] of paths)stroke(p,size>=5?'#fffef7':'#f7f5e9',Math.max(.65*mpp,size));
    c.fillStyle='#879fa4';c.fill(blocks,'evenodd');
    paintArena(c,mpp);
    for(const p of routes)stroke(p,'#b86a46',1.35*mpp);
    if(guide)stroke(guide,'#007a9b',3*mpp);
    for(const {p} of world.docks){
      c.fillStyle='#086650';c.beginPath();c.arc(...p,4*mpp,0,2*Math.PI);c.fill();
    }
    c.restore();c.save();c.translate(x,y);c.scale(1/mpp,1/mpp);stroke(edge,'#18ac80',3*mpp);c.restore();
    c.font='600 12px "Segoe UI","Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    const occupied=[[u,v,14]];
    for(const l of labels){
      if(l.minZoom>zoom)continue;
      const a=x+l.p[0]/mpp;
      let b=y+l.p[1]/mpp;
      if(a<0||a>w||b<8||b>h-8)continue;
      const half=(l.width??=c.measureText(l.name).width)/2;
      if(l.ring&&Math.abs(a-u)<half+20&&Math.abs(b-v)<19)b=v+(b>=v?22:-22);
      if(occupied.some(([i,j,k])=>Math.abs(i-a)<half+k+6&&Math.abs(j-b)<19))continue;
      c.strokeStyle='#fffef8';c.lineWidth=3.5;c.strokeText(l.name,a,b);
      c.fillStyle='#213b45';c.fillText(l.name,a,b);occupied.push([a,b,half]);
      if(occupied.length>=80)break;
    }
    c.save();c.translate(u,v);c.rotate(Math.PI-player.yaw);
    const arrow=path([[0,-13],[9,10],[0,6],[-9,10]],undefined,true);
    stroke(arrow,'white',4);c.fillStyle='#df482f';c.fill(arrow);c.restore();
    c.fillStyle='#102733e8';c.beginPath();c.roundRect(14,h-68,138,43,10);c.fill();
    const range=[1,2,5,10,20,50,100,200,500,1000,2000].filter(n=>n/mpp<=80).pop()||1;
    const end=62+range/mpp;
    c.fillStyle='#f5faf7';c.fillText('N ↑',35,h-46);
    c.fillText(range>=1000?range/1000+' km':range+' m',(62+end)/2,h-51);
    stroke(path([[62,h-42],[62,h-37],[end,h-37],[end,h-42]]),'#99dcbe',2);
    
  }
  return {draw,invalidate(open){dirty=true;layer.hidden=!open}};
}
