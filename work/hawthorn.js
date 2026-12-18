// Three Hawthorn Place roofs, local axes aligned with Hawthorn Lane.
// Profile references: ubcproperties.com/project/{sumac,cascara,gardenia}-house/
import {world} from './simulation.js';
import {foundation} from './building-foundations.js';
const c=Math.cos(28*Math.PI/180),s=Math.sin(28*Math.PI/180);
export const point=(u,v)=>[c*(u-550)+s*(v+850),-s*(u-550)+c*(v+850)];
export function hawthorn(g){
  for(const [name,sections] of [
    ['Sumac House',[[-74,-55,-56,2,false]]],
    ['Cascara House',[[-40,-19,-56,-8,false]]],
    ['Gardenia House',[[-3,48,-55,-33,true],[28,50,-46,-2,false]]]
  ]){
    const b=world.buildings.find(row=>row[0]===name);
    const y=foundation(b).base+b[1]+.12;
    for(const [l,r,t,bottom,east] of sections){
      const length=east?r-l:bottom-t,half=(east?bottom-t:r-l)/2+.5;
      const xyz=(a,d,h)=>{
        const [x,z]=east?point(l+a,(t+bottom)/2+d):point((l+r)/2+d,t+a);
        return [x,y+h,z];
      };
      const rise=4.2,slate='#434a53',trim='#e5dec9';
      for(const side of [-1,1]){
        const k=side*half;
        g.quad([xyz(-.48,k,0),xyz(length+.48,k,0),xyz(length+.48,0,rise),xyz(-.48,0,rise)],slate,'matte');
        g.beam(xyz(-.55,k,0),xyz(length+.55,k,0),.24,.3,trim,'wood');
        for(let i=0;i<length;i+=1.16)g.beam(xyz(i,k,.02),xyz(i,0,rise+.02),.038,.043,'#535761','metal');
      }
      for(const a of [0,length]){
        g.tri([xyz(a,-half,0),xyz(a,half,0),xyz(a,0,rise)],trim,'wood');
        for(const k of [-half,half])g.beam(xyz(a,k,0),xyz(a,0,rise),.21,.24,trim,'wood');
        for(let j=0;j<6;j++)g.beam(xyz(a-.04,-1,1+j*.14),xyz(a-.04,1,1+j*.14),.08,.08,slate);
      }
      // Cross gables over the projecting balcony bays.
      for(let a=5;a<length-3;a+=10){
        const side=east?1:-1;
        const q=(x,d,h)=>xyz(a+x,side*(half+.35-d),h);
        g.tri([q(-3.9,0,0),q(3.9,0,0),q(0,0,3.35)],trim,'wood');
        for(const k of [-4,4]){
          g.tri([q(k,0,0),q(0,0,3.4),q(0,8.8,3.4)],slate,'matte');
          g.beam(q(k,0,0),q(0,0,3.4),.2,.2,trim,'wood');
        }
      }
    }
  }
}
