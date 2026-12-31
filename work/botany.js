import {treeYear,cycle} from './phenology28.js'
import * as T from 'three'
import {nearest,stage,phaseAt,springFlush,direction,quietSeason} from './plants29.js'
import models from './models27.json'
import {localISO} from './campus-sun.js'
const types=['maple','lace','oak','oval','heart','star','fan','flower','bud','tuft']
const clamp=x=>Math.min(1,Math.max(0,x))
export function day27(date){
 const iso=localISO(date)
 return (Date.parse(iso.slice(0,19)+'Z')-Date.UTC(+iso.slice(0,4),0,0))/86400000
}
export function phenology(m,n,phase){return treeYear(m,n,phase).slice(0,3)}

export function applySurvey(t,r){
 const [index,h,dbh,minor,major,base,top]=r,m=models[index]
 Object.assign(t,{record:r,h,major,minor,liveBase:base,dbh:dbh/100,kind:t.oak?5:+m.kind,profile:m})
 if(t.oak)t.oak={major,minor,dbh:dbh/100}
 else t.angle=Math.atan2(.46908,.88315)+Math.PI/2
}
export function treeCard(){
 const box=document.createElement('details'),label=document.createElement('summary'),desc=document.createElement('div'),next=document.createElement('button')
 box.id='tree27';box.append(label,desc,next)
 box.style.cssText='grid-column:1/-1;pointer-events:auto;font:600 11px/1.46 system-ui;color:#a1ebc9;white-space:normal;max-width:min(234px,51vw);overflow-wrap:anywhere'
 label.style.cursor='pointer';desc.style.cssText='white-space:pre-line;color:white;font-weight:400'
 next.type='button';next.style.cssText='margin-top:5px;border:1px solid #70beaa77;border-radius:6px;color:inherit;background:#14343b;font:inherit;padding:4px 9px;cursor:pointer'
 document.querySelector('.clockbox').append(box);box.hidden=true
 let hits=[],at=-Infinity,sel=0,previous,px=0,pz=0,heading=0
 function paint(){
  box.hidden=!hits.length
  if(!hits.length){box.open=false;return}
  const {t,d}=hits[sel],{profile:m,x,z,source,common,id,record:r}=t
  const sp=m.species.replaceAll(' x ',' × ')
  const title=common||m.common||sp
  label.textContent='♧  '+title+' · '+d.toFixed(1)+' m'
  const txt=[direction(x-px,z-pz,heading)+(title===sp?'':' · '+sp),m.habit+' · '+stage(m,x,z),quietSeason(m,x,z),m.calendar,m.alias?'Syn. '+m.alias:'',source+(id?' #'+id:'')]
  if(m.label&&m.label!==m.species&&m.rank!=='unresolved'&&source!=='Common name · inferred'&&id)txt.push('Recorded as '+m.label)
  if(r)txt.push('Height '+(r[12]?'≈ ':'')+r[1]+' m · DBH '+(r[13]?'≈ ':'')+r[2]+' cm')
  desc.textContent=txt.filter(Boolean).join('\n')
  next.hidden=hits.length<2;next.textContent='Next nearby  '+(sel+1)+' / '+hits.length+'  →'
 }
 next.addEventListener('click',e=>{e.stopPropagation();if(hits.length){sel=(sel+1)%hits.length;paint()}})
 return ([x,z],now,hide,yaw=0)=>{
  if(hide){if(!box.hidden){hits=[];paint()}return}
  if(now-at<400)return
  at=now;px=x;pz=z;heading=yaw
  const keep=box.open&&hits[sel]?.t
  hits=nearest(x,z);sel=keep?Math.max(0,hits.findIndex(h=>h.t.profile===keep.profile&&h.t.source===keep.source)):0
  const active=hits[sel]?.t
  if(!active||active!==previous||box.open||label.textContent.slice(-5)!==hits[sel].d.toFixed(1)+' m')paint()
  previous=active
 }
}
// One shared sheet. Each tile has a single terminal and a compound twig.
export function foliageSheet(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1280
 const c=canvas.getContext('2d')
 types.forEach((type,id)=>{
  c.save();c.translate(id%2*512,Math.floor(id/2)*256)
  c.beginPath();c.rect(0,0,512,256);c.clip()
  function leaf(x,y,a,r,i){
   c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
   c.beginPath()
   if(type==='tuft'){
    for(let k=-4;k<=4;k++){
     c.beginPath();c.moveTo(0,.7);c.lineTo(.17*k,-1+.08*Math.abs(k));c.lineWidth=.085;c.strokeStyle=k%2?'#799d52':'#486733';c.stroke()
    }
    c.restore();return
   }
   if(type==='bud'){
    c.beginPath();c.ellipse(0,.55,.22,.42,0,0,7);c.fillStyle=i%2?'#b3c361':'#bd904f';c.fill()
    c.beginPath();c.ellipse(.025,.44,.10,.29,.13,0,7);c.fillStyle='#e3eb93';c.fill()
    c.restore();return
   }
   if(type==='oval')c.ellipse(0,0,.56,1,0,0,7)
   else if(type==='heart'){c.moveTo(0,1);c.bezierCurveTo(-1.8,0,-.6,-1.35,0,-.68);c.bezierCurveTo(.6,-1.35,1.8,0,0,1)}
   else if(type==='fan'){c.moveTo(0,1);c.arc(0,.67,1.45,-2.43,-.71)}
   else for(let j=0;j<80;j++){
    const b=j*Math.PI/40,l=type==='oak'?.78+.22*Math.cos(11*b):type==='flower'?.86+.14*Math.cos(5*b):1-(type==='lace'?.72:type==='star'?.56:.39)*Math.abs(Math.sin(b*(type==='lace'?7:5)/2))
    c.lineTo(Math.sin(b)*l*(type==='oak'?.52:1),-Math.cos(b)*l)
   }
   c.closePath();c.fillStyle=type==='flower'?['#fff2ed','#ffdbe1','#ffe8e7'][i%3]:['#718e42','#506e35','#90a45a','#647f42'][i%4];c.fill()
   c.beginPath();c.moveTo(0,.88);c.lineTo(0,-.76);c.lineWidth=.042;c.strokeStyle='#ffffc04d';c.stroke();c.restore()
  }
  for(const center of [128,384]){
   // Curve the leader and offset each lateral fork. Keep both ends inside
   // their own half of the atlas, including the widest maple blades.
   const hand=center===128?1:-1
   const mid=y=>center+hand*11*Math.sin((256-y)*.0134)
   c.strokeStyle='#655239';c.lineWidth=4;c.beginPath();c.moveTo(center,256)
   for(let y=248;y>=24;y-=8)c.lineTo(mid(y),y)
   c.stroke()
   for(let j=0;j<9;j++){
    const side=hand*(j%2?1:-1),phase=j*2.39+id*.49+hand
    const y=231-j*22+5*Math.sin(phase),reach=(77-j*3.6)*(1+.14*Math.sin(phase))
    const rise=Math.min(y-25,35+14*Math.cos(phase)),count=j>5?4:6
    let x0=mid(y),y0=y
    for(let i=1;i<=count;i++){
     const t=i/count,x=mid(y)+side*reach*t,h=y-rise*t*(.65+.35*t)
     c.beginPath();c.moveTo(x0,y0);c.lineTo(x,h);c.strokeStyle='#655239';c.lineWidth=3.4-1.2*t;c.stroke()
     const a=side*((i%2?.22:1.42)+.31*Math.sin(i*2.1+phase))
     const r=16+6*Math.cos(phase+i)**2
     leaf(x+Math.sin(a)*r*.37,h-Math.cos(a)*r*.37,a,r,i+j)
     x0=x;y0=h
    }
   }
   leaf(mid(24),24,0,22,2)
   // Folded 3D leaflets also sample this solid patch on the second spray.
   leaf(center+10,128,0,22,3)
  }
  c.restore()
 })
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
const tint=new T.Color(),shade=new T.Color()
export function setBotany(t,batch,day){
 const i=batch.count,m=t.profile,phase=phaseAt(t.x,t.z)
 const [green,fall,flower,,bud,,dry]=treeYear(m,day,phase)
 const density=clamp(+m.density*(1-(t.record?.[7]||0)/100)*green)
 let tile=bud>.32&&green<.26&&flower<.05?8:types.indexOf(m.leaf)
 tint.set('#'+m.summer).multiplyScalar(1.19)
 tint.lerp(shade.setRGB(1.35,1.55,.56),m.bud?bud*.68:.19*springFlush(cycle.spring))
 tint.multiplyScalar(1-.14*cycle.dry*m.water)
 // Vary successive trees of a single species without changing the measured
 // phenology. The same specimen keeps its tint across all distance tiers.
 const variation=t.leafTone??=(Math.sin(t.x*1.71+t.z*.83)*.064+Math.sin(t.z*.12-t.x*.07)*.055)
 tint.r*=1+variation
 tint.g*=1+variation*.46
 tint.b*=1-variation*.67
 if(fall)tint.lerp(shade.set('#'+m.autumn).multiplyScalar(4.2),fall)
 if(dry>0){
  tint.setRGB(2.15,.74,.37)
  // Only the curled tips remain on dormant oak and beech twigs.
  if(green===dry&&!flower)tile=8
 }
 if(flower)tint.lerp(shade.set('#'+m.petal),flower)
 if(density<.0001){tint.setRGB(1,1,1);tile=-1}
 if(batch.stem)batch.meshes[0].setColorAt(i,shade.set('#'+m.bark).multiplyScalar(1.92))
 batch.bio.setXYZW(i,tile,density,flower,t.record?Math.min(1,t.record[6]/t.h):1)
 batch.meshes.at(-1).setColorAt(i,tint)
}
