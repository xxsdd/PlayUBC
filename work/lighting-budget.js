// Under sustained pressure, spend fewer vertices on distant foliage and
// refresh the nearest shadow less frequently. Auto can also trim large buffers.
export const lightingBudget={economy:false};
export function handheldHDR(renderer){
  return renderer.extensions.has('EXT_color_buffer_float')||
    renderer.extensions.has('EXT_color_buffer_half_float');
}
// Shared by existing materials so changing a preset never rebuilds the campus.
export const finishQuality={value:0};
export function updateFinishQuality(){
  const selected=lightingBudget.quality;
  finishQuality.value=lightingBudget.reduced?0:selected==='ultra'?1:
    selected==='high'?(lightingBudget.economy?.48:1):
    selected==='auto'&&!lightingBudget.economy?.76:selected==='eco'?.28:.44;
}
let slowSeconds=0,fastSeconds=0,lastQuality;
export function observeLightingFrame(seconds){
  const b=lightingBudget;
  if(b.quality!==lastQuality){lastQuality=b.quality;slowSeconds=fastSeconds=0}
  if(!(seconds>0&&seconds<1)){slowSeconds=fastSeconds=0;return;}
  // A single hitch shouldn't flip tiers. Repeated 250+ ms frames still
  // count as load instead of permanently resetting the slow-frame timer.
  const slow=b.economy?.039:.030;
  slowSeconds=seconds>slow?slowSeconds+Math.min(seconds,.1):Math.max(0,slowSeconds-2*seconds);
  fastSeconds=seconds<.024?fastSeconds+seconds:Math.max(0,fastSeconds-4*seconds);
  // Step down once more only if balanced or eco still cannot hold 25 fps.
  // Recover one tier at a time to avoid repeatedly reallocating targets.
  if(!b.economy&&slowSeconds>2)b.economy=true;
  else if(b.economy&&!b.reduced&&(b.quality==='auto'||b.forceEco)&&slowSeconds>3)b.reduced=true;
  else if(b.reduced&&fastSeconds>12)b.reduced=false;
  else if(b.economy&&!b.forceEco&&fastSeconds>12)b.economy=false;
  else return;
  slowSeconds=fastSeconds=0;
}

