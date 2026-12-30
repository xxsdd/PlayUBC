import {cycle} from './phenology28.js'
import {weather} from './campus-weather.js';
import * as T from 'three';

// Local U follows Thunderbird eastwards, V follows Wesbrook southwards.
// Surveyed trunks, with crown dimensions estimated where the tree inventory
// has no spread or height. The same crowns drive geometry and projected shade.
export const crowns = [
  [-43.3,-8.3,17,8.7], [-34,-8,17.5,9.5], [-30.1,-16.1,13,5.0],
  [-34.5,12,18,9.1], [-24.9,21.6,15,6.7], [-11.1,24,18,8.3],
  [14.1,20.4,23,11.1], [20.2,8,22.0,10.0], [18.5,20.1,17,7.9],
  [16.1,-18.4,16,7.3], [14.7,-27.7,16,7], [1.7,-18.7,13,5.0]
];
export function localTree(x,z){
  const dx=x-467.468,dz=z-646.863,u=.874*dx-.486*dz,v=.486*dx+.874*dz;
  return crowns.find(p=>Math.abs(p[0]-u)<.18&&Math.abs(p[1]-v)<.18);
}
export const groveUniforms={
  groveSun:{value:new T.Vector2()}, groveSeason:{value:1}, groveDirect:{value:0},
  groveDamp:{value:0}, groveDay:{value:0}
};
export function updateGrove(solar,date,cover,map){
  
  const y=Math.max(.33,solar.y);
  groveUniforms.groveSun.value.set((.874*solar.x-.486*solar.z)/y,(.486*solar.x+.874*solar.z)/y);
  groveUniforms.groveSeason.value=cycle.leaf;
  groveUniforms.groveDay.value=map?0:T.MathUtils.smoothstep(solar.elevation,-6,12);
  groveUniforms.groveDirect.value=groveUniforms.groveDay.value*(1-cover*.94);
  groveUniforms.groveDamp.value=map?0:weather.wet;
}
