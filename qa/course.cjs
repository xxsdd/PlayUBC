const {buildSync}=require('../work/node_modules/esbuild');
const bundle=buildSync({
  stdin:{resolveDir:require('node:path').resolve(__dirname,'../work'),contents:`
    export {terracePlanting} from './terrace-planting.js';export {beds,uv,inlet,crossing} from './boulevard-plan.js';
    export {indexedPlants,clearTrunks,nearest} from './plants29.js';
    export {campusTrees} from './campus-trees.js';export {Scene} from 'three';
    export {rideRoom,canWalk,initPlayer,world,footHeight,onLand} from './simulation.js';
    export {support} from './finish-contact.js';
    export {horseMotion} from './horse-motion.mjs';
    export {advanceBicycle,sweepRide} from './bicycle-motion.js';export {horseRig} from './horse-rig.js';export {student} from './campus-avatar.js';export {installPeople} from './campus-people.js';export {walks} from './boulevard-buildings.js';`},
  bundle:true,platform:'node',format:'cjs',write:false,loader:{'.png':'empty','.jpg':'empty','.bin':'binary'}
});
const pen=new Proxy({getImageData:()=>({data:[255,0,0,255]})},{get:(o,k)=>o[k]??(()=>pen)});
const doc={documentElement:{dataset:{previewDate:'2026-06-15'}},
  createElement:()=>({getContext:()=>pen}),createElementNS:()=>({addEventListener(){}})};
new Function('module','document','location',bundle.outputFiles[0].text)(module,doc,{search:''});

module.exports.installPeople(require('node:fs').readFileSync(require('node:path').resolve(__dirname,'../work/campus-people.bin')));
