import {foliageState,plantAt,plants} from './plants29.js'
import {cycle as c,clamp,ramp} from './phenology28.js'
const beds=new Set()
export const roseSites=[]
export function bindBed(g,ranges){
 const pos=g.attributes.position,col=g.attributes.color
 const src=pos.array.slice(),rgb=col.array.slice()
 function refresh(){
  for(const {start,end,tag} of ranges){
   const [kind,origin,phase=0]=tag
   let scale=1,red=1,green=1,blue=1
   const t=c.spring+(+phase||0),u=c.autumn+(+phase||0)
   if(typeof kind==='object'){
    const [x,,z]=tag[3]||origin
    ;[scale,red,green,blue]=foliageState(kind,x,z,phase)
   }else if(kind==='rose'){
    const wave=.9+.1*Math.cos((t-174)*.16)
    const open=clamp(c.rose*wave*1.25+phase*.055-.14)*ramp(0,.2,c.rose)
    const bud=.3*ramp(120,143,t)*ramp(172,148,t)
    scale=Math.max(bud,open)*(.86+.14*open)
    red=.55+.45*open;blue=.41+.59*open
   }else if(kind==='leaf'){
    scale=clamp(c.roseLeaf*1.15+phase*.016-.1)
    green=.66+.34*scale-c.dry*.18;red=1+c.dry*.23
   }else if(kind==='marine'){
    const flower=ramp(80,93,t)*ramp(111,95,t)
    scale=Math.max(flower,ramp(97,126,t)*ramp(320,283,u))
    red=.32+flower*.68+.36*ramp(255,292,u);green=.67+.33*flower;blue=.25+.75*flower
   }else if(kind==='grass'){
    scale=.46+.54*c.leaf
    red=1.42-.42*c.leaf;green=.66+.34*c.leaf-.23*c.dry
   }else if(kind==='perennial'){
    scale=.16+.84*c.leaf;green=.46+.54*c.leaf;red=1.36-.36*c.leaf
   }else{
    const start=kind==='spire'?138:kind==='white'?112:150
    scale=ramp(start,start+22,t)*ramp(298,252,u)*(1-c.dry*.46)
   }
   for(let j=start;j<end;j++){
    const i=j*3
    for(let k=0;k<3;k++)pos.array[i+k]=origin[k]+(src[i+k]-origin[k])*scale
    col.array[i]=rgb[i]*red;col.array[i+1]=rgb[i+1]*green;col.array[i+2]=rgb[i+2]*blue
   }
  }
  col.needsUpdate=pos.needsUpdate=true
 }
 refresh();beds.add(refresh);g.addEventListener('dispose',()=>beds.delete(refresh))
}
let old=''
export function updateBeds(){
 const code=[c.day,c.shift,c.dry,c.frost,c.rose,c.roseLeaf,c.leaf].map(x=>Math.round(x*16)).join(',')
 if(code===old)return
 old=code;for(const fn of beds)fn()
}

// Use original transforms every time to avoid accumulating shrinkage when a
// long-running session crosses multiple seasons. All child leaves share a root.
export function bindInstances(mesh,resolve){
 const base=mesh.instanceMatrix.array.slice(),tint=mesh.instanceColor?.array.slice()
 const rows=Array.from({length:mesh.count},(_,i)=>{
  const tag=resolve(i,base[16*i+12],base[16*i+14])
  if(tag&&tag[4]!==false)plantAt(tag[1],tag[2],tag[0])
  return tag
 })
 mesh.computeBoundingSphere()
 function refresh(){
  const dst=mesh.instanceMatrix.array,out=mesh.instanceColor?.array
  rows.forEach((tag,i)=>{
   if(!tag)return
   const [scale,r,g,b]=foliageState(...tag)
   for(let k=0;k<12;k++)dst[i*16+k]=base[i*16+k]*scale
   if(tint){out[3*i]=tint[3*i]*r;out[3*i+1]=tint[3*i+1]*g;out[3*i+2]=tint[3*i+2]*b}
  })
  mesh.instanceMatrix.needsUpdate=true
  if(tint)mesh.instanceColor.needsUpdate=true
 }
 refresh();beds.add(refresh);mesh.addEventListener('dispose',()=>beds.delete(refresh))
}
