import * as T from 'three';

// Irregular bristle paths and blossoms, drawn once in the direction of travel.
export function plumMap(){
  const tile=document.createElement('canvas');
  tile.width=1024;tile.height=384;
  const c=tile.getContext('2d',{willReadFrequently:true}),ink='#0b1016',snow='#fffef6',red='#d30624';
  let seed=97;
  const rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  const jitter=n=>(rnd()-.5)*n;
  function dab(x,y,w,h,a,col,alpha=1){
    c.fillStyle=col;c.globalAlpha=alpha;
    c.beginPath();c.ellipse(x,y,w,h,a,0,7);c.fill();
  }
  function brush(path,width,wash=false){
    const points=[];
    for(let i=2;i<path.length;i+=2){
      const x=path[i-2],y=path[i-1],dx=path[i]-x,dy=path[i+1]-y;
      const len=Math.hypot(dx,dy),n=Math.ceil(len/(wash?12:7)),bend=jitter(len*.21);
      for(let j=0;j<n;j++){
        const s=j/n,f=Math.sin(Math.PI*s),d=f*bend+jitter(2.5);
        const u=(i-2+2*s)/(path.length-2);
        const w=width*(1-u)*(wash?Math.min(u*7,1)*(.9+jitter(.11)):1.32-.54*f+jitter(.46));
        points.push([x+s*dx-d*dy/len,y+s*dy+d*dx/len,-dy/len,dx/len,w]);
      }
    }
    for(let k=0;k<(wash?28:16);k++){
      const ice=!wash&&k>11,offset=ice?-.37+rnd()*.23:jitter(1.3);
      c.fillStyle=ice?snow:rnd()<.87?ink:'#505257';
      c.globalAlpha=wash?.085:ice?.75:.82;
      const reverse=[];
      c.beginPath();
      for(const [x,y,nx,ny,w] of points){
        const d=w*(offset+jitter(.12)),u=x+d*nx,v=y+d*ny;
        const r=w*rnd()*(wash?.21:ice?.11:.24);
        if(!reverse.length) c.moveTo(x-width*(.15+Math.abs(offset)),v);
        reverse.push([u-nx*r,v-ny*r]);
        c.lineTo(u+nx*r,v+ny*r);
      }
      for(let j=reverse.length-1;j>=0;j--)c.lineTo(...reverse[j]);
      c.fill();
    }
  }
  brush([125,242,329,175,490,151,672,190,949,135],115,true);
  brush([227,156,418,178,683,234,946,226],83,true);
  brush([94,251,163,217,220,220,320,158,380,171,466,121,512,111,570,144,591,183,687,231,761,207,859,153,953,135],34);
  brush([317,160,322,197,383,240,398,291,487,310,545,290],13);
  brush([400,291,432,264,483,258],5);
  brush([176,219,214,162,213,129,266,86,304,84],11);
  brush([215,160,275,135,319,139],6);
  brush([462,125,516,77,569,67,626,83,702,48],11);
  brush([591,182,616,129,665,115],6);
  brush([687,230,754,258,780,287,860,279],13);
  brush([756,209,778,133,828,96,875,88],9);
  brush([781,145,749,109,747,74],4);
  // Hairline twig fans and small flecks caught in the wet pigment.
  c.fillStyle=ink;c.globalAlpha=.91;
  for(const [x,y,u,v,d] of [[147,218,206,129,-18],[320,160,369,114,8],[369,226,348,296,20],[483,116,559,159,8],[624,83,696,90,-8],[723,221,735,161,-17],[798,116,865,124,8],[850,155,928,196,21]]){
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+d,v,u,v);c.quadraticCurveTo(x+d+2,v-2,x+3,y);c.fill();
    dab(u,v,3.4,1.5,-.47,red);
  }
  for(let i=0;i<570;i++){
    const x=116+rnd()*756;
    const y=190+Math.sin(x*.01)*44+jitter(140);
    dab(x,y,rnd()*6,rnd()*1.2,-.08,i%3?ink:snow,rnd()*.72);
  }
  for(let i=0;i<680;i++){
    const x=101+rnd()*836,y=190+jitter(255)*rnd();
    const r=.5+3.5*rnd()**4;
    dab(x,y,r*(.9+1.4*rnd()),r*.76,jitter(1.2),[ink,snow,red][i%3],rnd());
  }
  for(const [X,Y,size] of [[243,109,13],[333,186,11],[399,283,16],[514,98,19],[624,122,11],[667,64,12],[711,237,17],[790,131,15],[866,162,10]]){
    for(let j=0;j<7;j++){
      const x=X+(j?jitter(75):0),y=Y+(j?jitter(52):0),r=j?size*(.1+.51*rnd()):size;
      const t=rnd()*6;
      for(let k=0;k<5;k++){
        const a=t+k*1.257+jitter(.22),u=x+.65*r*Math.cos(a),v=y+.65*r*Math.sin(a);
        dab(u,v,r*(.54+.38*rnd()),.51*r,a,rnd()<.35?'#fd3340':red,.88);
        dab(u,v-r*.19,r*.49,r*.21,a,'#ffae97',.39);
      }
      dab(x,y,.38*r,.36*r,t,'#720017');
      if(r>6)for(let k=0;k<8;k++)dab(x+jitter(r),y+jitter(r),.072*r,.056*r,t,'#ffe2a3');
    }
  }
  const texture=new T.CanvasTexture(tile);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
