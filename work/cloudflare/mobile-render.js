import {streamTrim,streamStats} from '../atlas-stream.js';
import {surfaceStats} from '../surface23.js';
import {lightingBudget} from '../lighting-budget.js';
import {viewScope} from '../shader-warmup.js';

// One drawing buffer, no HDR intermediates, shadow cascades or WebGPU copy.
// Limit compilation to the player's view, including after a long jump.
export async function prepareOutput(canvas){
  lightingBudget.forceEco=lightingBudget.economy=true;
  const stats={requested:'auto',backend:'webgl',scene:'webgl2',mobile:true,frames:0,webgpuFrames:0};
  return {source:canvas,stats,read:()=>({...stats,...streamStats(),...surfaceStats()})};
}
export function campusRenderer(renderer,scene,camera,display){
  const scope=viewScope(renderer,scene,camera,true);
  const draw=active=>{renderer.render(scene,active);display.stats.frames++};
  return active=>{
    streamTrim(camera.position,active!==camera);
    return active===camera?scope(null,()=>draw(active)):draw(active);
  };
}
