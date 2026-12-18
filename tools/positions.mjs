import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(new URL('../work/package.json',import.meta.url));
const esbuild=require('esbuild');
let locate;
export function positions(packs){
  if(!locate){
    const out=esbuild.buildSync({entryPoints:[fileURLToPath(new URL('../work/pack-position.js',import.meta.url))],
      bundle:true,write:false,format:'cjs',platform:'node'});
    const mod={exports:{}};
    // This dependency graph comes exclusively from the trusted main checkout.
    new Function('module',out.outputFiles[0].text)(mod);
    locate=mod.exports.position;
  }
  return packs.map(locate);
}
