import {mapAround} from './campus-navigation.js';
import {paintArena} from './arena-map.js';
import {clamp,world,inside} from './simulation.js';

// North-up map tile from the bundled survey. The consumer owns the canvas and its placement.
export function localMapPainter(routePoints){
  const cache=new WeakMap();
  function bake(size,scale,center){
    const tile=document.createElement('canvas');tile.width=tile.height=size;
    const c=tile.getContext('2d'),r=size/(2*scale),data=mapAround(center,r);
    const xy=([x,z])=>[(x-center[0])*scale+size/2,(z-center[1])*scale+size/2];
    const trace=points=>{for(let i=0;i<points.length;i++){const [u,v]=xy(points[i]);if(i)c.lineTo(u,v);else c.moveTo(u,v);}};
    const polygon=(rings,fill,stroke)=>{
      c.beginPath();for(const ring of rings){trace(ring);c.closePath();}c.fillStyle=fill;c.fill('evenodd');
      if(stroke){c.strokeStyle=stroke;c.lineWidth=Math.max(.65,scale*.4);c.stroke();}
    };
    c.fillStyle='#e0e5d1';c.fillRect(0,0,size,size);
    const covers={2:'#cbd9b8',3:'#bdd1ad',5:'#b6c9a0',8:'#ded8bc',9:'#accfd6'};
    for(const s of data.surfaces)polygon(s.rings,covers[s.kind]);
    c.lineCap='round';c.lineJoin='round';
    for(const edge of [true,false]){
      for(const road of data.roads){
        c.beginPath();trace(road.points);c.lineWidth=Math.max(.8,road.width*scale)+(edge?1.6:0);
        c.strokeStyle=edge?'#c0c2b6':road.width>=5?'#fffdf3':'#f1eedc';c.stroke();
      }
    }
    for(const b of data.buildings)polygon(b.rings,'#94a5a6','#788e90');
    c.save();c.translate(...xy([0,0]));c.scale(scale,scale);paintArena(c,1.65/scale);c.restore();
    if(routePoints.length){c.beginPath();trace(routePoints);c.lineWidth=Math.max(2,scale*2.4);c.strokeStyle='#127e91';c.stroke();}
    for(const mark of data.markers){
      const [x,y]=xy(mark.p),s=Math.max(2,scale*2.4);
      c.fillStyle=mark.kind==='bus'?'#37576b':mark.kind==='bike'?'#b46932':'#627d6e';
      c.strokeStyle='#fffdf2';c.lineWidth=Math.max(1,scale*.6);c.beginPath();
      if(mark.kind==='bike')c.rect(x-s,y-s,2*s,2*s);else c.arc(x,y,s,0,Math.PI*2);
      c.fill();c.stroke();
    }
    const shore=world.boundary;
    c.beginPath();c.rect(0,0,size,size);trace(shore);c.closePath();c.fillStyle='#53686a';c.fill('evenodd');
    c.beginPath();trace(shore);c.closePath();c.lineWidth=Math.max(3,scale*1.5);c.strokeStyle='#198354';c.stroke();
    const labels=data.markers.filter(m=>m.kind==='landmark'&&!m.name.includes('×')).map(m=>({name:m.name,p:m.p}));
    const streets=data.roads.filter(v=>v.name).map(road=>{
      const p=road.points[Math.floor(road.points.length/2)];
      return {name:road.name,p,d:Math.hypot(p[0]-center[0],p[1]-center[1])};
    }).sort((a,b)=>a.d-b.d);
    return {tile,labels:[...labels,...streets].filter(item=>inside(item.p,shore))};
  }
  return function draw(canvas,p,heading,{radius=120}={}){
    if(!canvas||!canvas.width||!canvas.height)return null;
    radius=Number.isFinite(radius)?clamp(radius,45,280):120;
    const width=canvas.width,height=canvas.height,span=Math.max(width,height),scale=span/(2*radius),size=Math.ceil(span*1.55);
    let record=cache.get(canvas);
    if(!record||record.scale!==scale||record.size!==size||Math.max(Math.abs(p[0]-record.center[0]),Math.abs(p[1]-record.center[1]))*scale>(size-span)/2-1){
      record={center:p.slice(),size,scale,...bake(size,scale,p)};cache.set(canvas,record);
    }
    const c=canvas.getContext('2d'),x=(p[0]-record.center[0])*scale+(size-width)/2,y=(p[1]-record.center[1])*scale+(size-height)/2;
    c.drawImage(record.tile,x,y,width,height,0,0,width,height);
    const density=canvas.clientWidth>0?width/canvas.clientWidth:1;
    const font=Math.max(10*density,Math.min(22,Math.min(width,height)*.051)),names=new Set();
    const occupied=[{u:width/2,v:height/2,half:font}];
    c.font='600 '+font+'px Arial';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    for(const item of record.labels){
      const name=item.name;if(names.has(name))continue;
      const u=(item.p[0]-p[0])*scale+width/2,v=(item.p[1]-p[1])*scale+height/2,half=c.measureText(name).width/2;
      if(u-half<4||u+half>width-4||v<font||v>height-font||
        occupied.some(a=>Math.abs(u-a.u)<a.half+half+4&&Math.abs(v-a.v)<font*1.35))continue;
      c.lineWidth=font*.29;c.strokeStyle='#fffdf3';c.strokeText(name,u,v);c.fillStyle='#273e43';c.fillText(name,u,v);
      occupied.push({u,v,half});names.add(name);
    }
    c.save();c.translate(width/2,height/2);c.rotate(Math.PI-heading);
    const a=Math.max(5,Math.min(width,height)*.049);
    c.beginPath();c.moveTo(0,-a*1.25);c.lineTo(a*.74,a);c.lineTo(0,a*.64);c.lineTo(-a*.74,a);c.closePath();
    c.lineWidth=a*.30;c.strokeStyle='#fffdf4';c.lineJoin='round';c.stroke();c.fillStyle='#cb4236';c.fill();c.restore();
    return {center:p.slice(),metresPerPixel:1/scale,widthMetres:width/scale,heightMetres:height/scale};
  };
}
