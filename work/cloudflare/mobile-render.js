import {streamTrim,streamStats} from '../atlas-stream.js';
import {surfaceStats} from '../surface23.js';
import {lightingBudget} from '../lighting-budget.js';
import {viewScope} from '../shader-warmup.js';
import {piperReflection} from '../south-pool.js';
import {pocketLight} from '../pocket-light.js';

// No shadow cascades or WebGPU copy on the lightweight build.
// Limit compilation to the player's view, including after a long jump.
export async function prepareOutput(canvas){
  lightingBudget.forceEco=lightingBudget.economy=true;
  const stats={requested:'auto',backend:'webgl',scene:'webgl2',mobile:true,frames:0,webgpuFrames:0};
  return {source:canvas,stats,read:()=>({...stats,...streamStats(),...surfaceStats()})};
}
export function campusRenderer(renderer,scene,camera,display){
  const scope=viewScope(renderer,scene,camera,true);
  const draw=active=>{renderer.render(scene,active);display.stats.frames++};
  const finish=pocketLight(renderer);
  return (active,night,seconds,sky,prepare,speed,doorway)=>{
    if(doorway)return scope(finish?.target??null,()=>renderer.render(scene,camera));
    streamTrim(camera.position,active!==camera,seconds);
    if(active!==camera)return draw(active);
    if(!finish)return scope(null,()=>draw(active));
    return scope(finish.target,reflection=>{
      const reduced=!!lightingBudget.reduced;
      piperReflection(renderer,scene,camera,seconds,reduced||display.stats.frames<2?0:.5,reflection);
      finish.render(camera,night,reduced,draw);
    });
  };
}
