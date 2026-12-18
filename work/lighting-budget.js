// Preserve native rendering resolution. Under sustained pressure, spend fewer
// vertices on distant foliage and refresh the nearest shadow less frequently.
export const lightingBudget={economy:false};
// Shared by existing materials so changing a preset never rebuilds the campus.
export const finishQuality={value:0};
export function updateFinishQuality(){
  const selected=lightingBudget.quality;
  finishQuality.value=selected==='ultra'?1:selected==='high'?(lightingBudget.economy?.48:1):0;
}
let slowSeconds=0,fastSeconds=0;
export function observeLightingFrame(seconds){
  if(lightingBudget.forceEco)return;
  if(seconds<=0||seconds>.25){slowSeconds=0;fastSeconds=0;return;}
  slowSeconds=seconds>.035?slowSeconds+seconds:Math.max(0,slowSeconds-2*seconds);
  fastSeconds=seconds<.024?fastSeconds+seconds:0;
  if(!lightingBudget.economy&&slowSeconds>2){lightingBudget.economy=true;fastSeconds=0;}
  else if(lightingBudget.economy&&fastSeconds>12){lightingBudget.economy=false;slowSeconds=0;}
}

