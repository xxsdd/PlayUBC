import * as T from 'three';

// A terminal twig with opposed pairs of palmate leaves. The same cutout is
// sampled by the colour pass, shadow map and garden pond reflection.
export function mapleMaterial(){
 const cv=document.createElement('canvas');cv.width=cv.height=512;
 const ctx=cv.getContext('2d');
 let state=1878;
 const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 function stroke(x,y,u,v,w,tone){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
   ctx.lineWidth=w;ctx.strokeStyle=tone;ctx.stroke();
 }
 function leaf(x,y,angle,r,light){
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);
   const green=Math.round(light*230),red=Math.round(green*(.85+.2*rand()));
   ctx.fillStyle='rgb('+red+','+green+','+Math.round(green*(.66+.29*rand()))+')';
   ctx.beginPath();ctx.moveTo(0,0);
   for(let i=0;i<7;i++){
     const a=-1.94+i*.64,len=r*(1-.060*(i-3)**2)*(.9+.16*rand());
     for(const [bend,f] of [[-.32,.25],[-.20,.61],[-.10,.56],[0,1],[.10,.59],[.22,.63],[.32,.26]]){
       ctx.lineTo(len*f*Math.sin(a+bend),-len*f*Math.cos(a+bend));
     }
   }
   ctx.closePath();ctx.fill();
   stroke(0,0,0,-r*.8,.95,'rgba(255,246,202,.50)');ctx.restore();
 }
 stroke(256,512,248,68,6,'#907965');
 for(let i=0;i<11;i++){
   const side=i%2?1:-1,x0=256-i*.65,y0=495-i*35;
   const x1=x0+side*(136+57*Math.sin(i*.39))*(.87+.17*rand());
   const y1=y0-85-rand()*49;
   stroke(x0,y0,x1,y1,3,'#a69c77');
   for(let k=0;k<10;k++){
     const f=.17+.83*k/9,angle=side*(k%2?.29:1.78)+(rand()-.5)*.57;
     const x=x0+(x1-x0)*f,y=y0+(y1-y0)*f;
     const b=x+12*Math.sin(angle),h=y-12*Math.cos(angle);
     stroke(x,y,b,h,1.36,'#c6bb88');
     leaf(b,h,angle,24+rand()*27,.56+.27*rand()+.24*f);
   }
 }
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const m=new T.MeshLambertMaterial({map:tex,vertexColors:true,alphaTest:.33,side:T.DoubleSide,alphaToCoverage:true});
 m.onBeforeCompile=shader=>{
   const direct=T.ShaderChunk.lights_lambert_pars_fragment.replace(
     'vec3 irradiance = dotNL * directLight.color;',
     `float transmitted=max(-dot(geometryNormal,directLight.direction),0.);
      vec3 irradiance=(vec3(.19+.81*dotNL)+vec3(.63,.56,.23)*transmitted)*directLight.color;`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_lambert_pars_fragment>',direct);
 };
 return m;
}
