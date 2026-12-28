import {compile,snapshot} from './compile.mjs';
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepare} from './catalog.cjs';
import {pack} from './pack.mjs';
import {describe} from './upload.mjs';

const dir=path.dirname(fileURLToPath(import.meta.url));
export async function build(sources,deps,output){
  fs.mkdirSync(output,{recursive:true});
  const parts={src:await snapshot(sources,deps)};
  for(const target of ['desktop','mobile'])parts[target]=await compile(esbuild,sources,deps,target==='mobile');
  const packed=pack(parts);
  // Enforce the same block count and length checks before accepting a PR.
  await describe(packed);
  for(const [name,bytes] of packed){
    fs.writeFileSync(path.join(output,name+'.gz'),bytes);
  }
}

export function combine(previous,git,current){
  const merged={...current};
  const same=(a,b)=>a?.replaceAll('\r\n','\n')===b?.replaceAll('\r\n','\n');
  for(const file of new Set([...Object.keys(previous),...Object.keys(git)])){
    // A formerly unreachable module can be reconnected by changing only its
    // importer. It exists in git but was never part of the live snapshot.
    if(!Object.hasOwn(current,file)&&Object.hasOwn(git,file)){
      merged[file]=git[file];
      continue;
    }
    if(same(previous[file],git[file]))continue;
    if(!same(previous[file],current[file])&&!same(git[file],current[file]))
      throw Error('Studio and Git both changed '+file+'. Reconcile before publishing.');
    if(git[file]===undefined)delete merged[file];
    else merged[file]=git[file];
  }
  return merged;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  prepare();
  const {sources,deps}=JSON.parse(fs.readFileSync(path.join(dir,'dist/base.json')));
  const output=process.argv[2]||path.join(dir,'.wrangler/release');
  await build(sources,deps,output);
}
