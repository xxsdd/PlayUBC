// Under sustained pressure, spend fewer vertices on distant foliage and
// refresh the nearest shadow less frequently. Auto can also trim large buffers.
export const lightingBudget={economy:false};
// Shared by existing materials so changing a preset never rebuilds the campus.
export const finishQuality={value:0};
export function updateFinishQuality(){
  const selected=lightingBudget.quality;
  finishQuality.value=selected==='ultra'?1:selected==='high'?(lightingBudget.economy?.48:1):0;
}
let slowSeconds=0,fastSeconds=0;
export function observeLightingFrame(seconds){
  if(lightingBudget.forceEco||!(seconds>0&&seconds<1)){slowSeconds=0;fastSeconds=0;return;}
  // A single hitch shouldn't flip tiers. Repeated 250+ ms frames still
  // count as load instead of permanently resetting the slow-frame timer.
  slowSeconds=seconds>.035?slowSeconds+Math.min(seconds,.1):Math.max(0,slowSeconds-2*seconds);
  fastSeconds=seconds<.024?fastSeconds+seconds:0;
  if(!lightingBudget.economy&&slowSeconds>2){lightingBudget.economy=true;fastSeconds=0;}
  else if(lightingBudget.economy&&fastSeconds>12){lightingBudget.economy=false;slowSeconds=0;}
}

