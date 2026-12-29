// Submit on the first eligible display refresh, never a burst of catch-up
// frames. Movement and network clocks still receive elapsed time.
export function framePace(b,phone,option){
  const limit=phone||option==='60'?60:option==='80'?80:120;
  b.pressure=0;
  let tick=0,last=-Infinity,next=0,step=Infinity,count=0,missed=0,work=0;
  let elapsed=0,good=0,mode=b.quality;
  let stable=0,retryUntil=0,cooldown=0;
  let sample=null,frames=0,fps=null,indoors=false;
  const rate=n=>Math.min(limit,n===2?60:n===1?80:120);
  function clear(){count=missed=elapsed=work=0}
  return {
    limit,
    get fps(){return fps},
    // The room renderer has its own sustained-frame fallback. A campus
    // streaming hitch must not cap an entire indoor visit at the lower
    // outdoor target. Keep the user's limit and restore pressure on exit.
    get target(){return indoors?limit:rate(b.pressure)},
    due(now,active,inside=false){
      const entered=!!inside;
      if(indoors!==entered){
        indoors=entered;
        sample=null;frames=0;fps=null;
        clear();good=stable=retryUntil=0;
        next=last+1000/this.target;
      }
      if(indoors)active=false;
      const gap=now-tick;
      tick=now;
      if(gap<=0||gap>300||mode!==b.quality){
        clear();good=next=stable=retryUntil=cooldown=0;last=-Infinity;step=Infinity;mode=b.quality;
      }
      // Count skipped refreshes too. A 144 Hz display capped at 72
      // should not be treated as a GPU missing a 120 Hz deadline.
      if(gap>=2.5&&gap<24)step=Math.min(step,gap+.1);
      const period=1000/this.target;
      const dt=now-last;
      if(now<next-.22)return false;
      // Carry fractional timestamp rounding, never a backlog after a stall.
      next=Math.max(next,now)+period;
      last=now;
      if(!active){clear();good=stable=retryUntil=0}
      else if(dt<300){
        const refresh=Number.isFinite(step)?step:16.67;
        const expected=Math.ceil((period-.22)/refresh)*refresh;
        if(dt>expected+refresh*.55)missed++;
        elapsed+=Math.min(80,dt);count++;
      }
      return true;
    },
    finish(ms,hidden=false){
      // Count submitted frames only, including missed time during a hitch.
      if(hidden||sample===null||last-sample>2500){
        sample=hidden?null:last;frames=0;fps=null;
      }else{
        frames++;
        if(last-sample>=500){
          fps=Math.round(1000*frames/(last-sample));
          frames=0;sample=last;
        }
      }
      if(!count)return;
      work+=Math.min(ms,50);
      if(elapsed<1600)return;
      const n=b.pressure;
      // A busy junction or teleport can depress two successive windows.
      // Only try a quick recovery if this display actually sustained the
      // higher cadence shortly before the dip. A failed retry backs off.
      if(!n){
        stable=limit>60&&last>=cooldown&&missed<=count*.06&&count>=elapsed*limit*.0008&&
          work/count<950/limit?stable+elapsed:0;
        if(stable>=3200)retryUntil=last+14000;
      }
      const retry=n>0&&last<retryUntil;
      const spare=missed<=count*(retry?.06:.025)&&work/count<780/rate(n-1);
      good=spare?good+elapsed:0;
      if((missed>count*.2&&missed>=5||work/count>17)&&n<2){
        if(last<cooldown)retryUntil=0;
        b.pressure++;stable=good=0;
      }else if(n&&good>=(retry?3200:12000)){
        if(retry)cooldown=last+18000;
        b.pressure--;good=0;
        if(!b.pressure)retryUntil=0;
      }
      if(n!==b.pressure)next=last+1000/this.target;
      clear();
    }
  };
}
