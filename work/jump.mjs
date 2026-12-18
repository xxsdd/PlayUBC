// The offset follows the same support surface as the existing collision model.
export function jumpMotion(){
  let elapsed=0,duration=0;
  return {
    start(mode){
      if(duration||!['walk','bike'].includes(mode))return false;
      elapsed=0;
      duration=mode==='bike'?.48:.72;
      return true;
    },
    step(dt){
      if(!duration)return 0;
      elapsed+=dt;
      if(elapsed>=duration){duration=0;return 0;}
      return 4.905*elapsed*(duration-elapsed);
    },
    reset(){elapsed=duration=0;}
  };
}
