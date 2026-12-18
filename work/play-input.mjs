// The stick reports local axes. The current player yaw rotates them once.
export function thumbstick(publish){
  let owner=null,x=0,y=0,radius=1;
  function emit(){
    publish?.({active:stick.active,x,y,radius,dx:stick.dx,dy:stick.dy,amount:stick.amount});
  }
  const stick={
    dx:0,dy:0,left:0,forward:0,amount:0,
    get active(){return owner!==null},
    begin(id,cx,cy,reach){
      if(owner!==null||reach<=0)return false;
      owner=id;x=cx;y=cy;radius=reach;
      emit();
      return true;
    },
    move(id,px,py){
      if(id!==owner)return false;
      const vx=(px-x)/radius,vy=(py-y)/radius,d=Math.hypot(vx,vy);
      stick.dx=vx/Math.max(1,d);stick.dy=vy/Math.max(1,d);
      stick.amount=Math.max(0,(Math.min(d,1)-.13)/.87);
      const gain=d?stick.amount/d:0;
      stick.left=-vx*gain;stick.forward=-vy*gain;
      emit();
      return true;
    },
    end(id=owner){
      if(owner===null||id!==owner)return false;
      owner=null;
      stick.left=stick.forward=stick.amount=stick.dx=stick.dy=0;
      emit();
      return true;
    }
  };
  return stick;
}

export function walkAxes(stick){
  // Progress continuously from walking pace to running at full extension.
  const speed=stick.amount*2.6+Math.max(0,stick.amount-.65)*12;
  const gain=stick.amount?speed/stick.amount:0;
  return {forward:stick.forward*gain,left:stick.left*gain};
}
