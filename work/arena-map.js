import {edgePoint} from './arena-rules.js';

// One path in survey metres, independent of map zoom, tile origin or player heading.
let rim;
export function paintArena(c,pixel){
  if(!rim){
    rim=new Path2D();
    for(let i=0;i<144;i++){
      const point=edgePoint(i*Math.PI/72);
      if(i)rim.lineTo(...point);else rim.moveTo(...point);
    }
    rim.closePath();
  }
  c.save();
  c.fillStyle='#ffba1c36';c.fill(rim);
  for(const [weight,color] of [[5,'#744003dd'],[3.3,'#ffbc13'],[1.1,'#fff4a9']]){
    c.strokeStyle=color;c.lineWidth=pixel*weight;c.stroke(rim);
  }
  c.restore();
}
