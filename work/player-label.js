import * as T from 'three';

// One reusable, depth-tested world sprite per visible player. Draw only on changes.
export function playerLabel(local=false){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;
  const material=new T.SpriteMaterial({map:texture,transparent:true,depthTest:true,depthWrite:false,fog:false,toneMapped:false});
  const sprite=new T.Sprite(material);
  sprite.center.set(.5,0);sprite.renderOrder=8;
  sprite.visible=false;
  const font='600 13px "Segoe UI", "Microsoft YaHei", sans-serif';
  let key='',width,height;
  function paint(name,text){
    ctx.font=font;
    const lines=[];
    let row='';
    for(const char of text){
      if(ctx.measureText(row+char).width>216){
        lines.push(row);row='';
        if(lines.length===3){lines[2]=Array.from(lines[2]).slice(0,-1).join('')+'…';break;}
      }
      row+=char;
    }
    if(row)lines.push(row);
    const tag=Math.ceil(ctx.measureText(name).width)+36;
    const bubble=lines.length?Math.ceil(Math.max(...lines.map(s=>ctx.measureText(s).width)))+24:0;
    width=Math.max(tag,bubble)+4;height=lines.length?48+lines.length*18:30;
    // WebGL2 texture storage is immutable. Retire the previous allocation
    // when a new name or a speech bubble changes the canvas dimensions.
    if(canvas.width!==width*2||canvas.height!==height*2)texture.dispose();
    canvas.width=width*2;canvas.height=height*2;
    ctx.scale(2,2);ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';
    function plate(x,y,w,h,r,fill,line){
      ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
      ctx.strokeStyle=line;ctx.lineWidth=1;ctx.stroke();
    }
    const x=(width-tag)/2,y=height-28;
    plate(x,y,tag,25,12,'rgba(8,32,43,.94)',local?'#7ee5c7':'#bad7ea');
    ctx.fillStyle=local?'#7ee5c7':'#ffcb70';
    ctx.beginPath();ctx.arc(x+13,y+12.5,3.4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ffffff';ctx.fillText(name,width/2+5,y+12);
    if(lines.length){
      plate((width-bubble)/2,2,bubble,height-36,10,'#fffdf4','#234551');
      ctx.fillStyle='#102b37';
      lines.forEach((line,i)=>ctx.fillText(line,width/2,17+i*18));
    }
    texture.needsUpdate=true;
  }
  return {sprite,update(name,text,distance,viewHeight,camera,bike){
    sprite.visible=!!name&&distance<48;
    if(!sprite.visible)return;
    const next=name+'\n'+text;
    if(key!==next){key=next;paint(name,text);}
    const unit=2*Math.max(distance,.1)/(camera.projectionMatrix.elements[5]*Math.max(1,viewHeight));
    const size=unit*T.MathUtils.clamp(1.15-distance*.013,.74,1);
    sprite.scale.set(width*size,height*size,1);
    sprite.position.y=bike?1.98:1.94;
    material.opacity=1-T.MathUtils.smoothstep(distance,34,48);
  },dispose(){sprite.removeFromParent();texture.dispose();material.dispose();}};
}
