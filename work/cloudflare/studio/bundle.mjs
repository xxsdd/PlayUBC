import {compile} from './compile.mjs';
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {prepare} from './catalog.cjs';
import {partBytes,bundleBudget} from './limits.mjs';

const dir=path.dirname(fileURLToPath(import.meta.url));
export async function build(sources,deps,output){
  fs.mkdirSync(output,{recursive:true});
  const parts={src:JSON.stringify(sources)};
  for(const target of ['desktop','mobile'])parts[target]=await compile(esbuild,sources,deps,target==='mobile');
  // Reserve room for the multipart fields under Studio's request cap.
  // Recompress only when needed. The worker still receives plain gzip.
  const packed=Object.entries(parts).map(([name,data])=>[name,gzipSync(data,{level:9})]);
  const total=()=>packed.reduce((sum,[,bytes])=>sum+bytes.length,0);
  for(const part of packed){
    if(total()<=bundleBudget&&part[1].length<=partBytes)continue;
    const {gzipAsync}=await import('@gfx/zopfli');
    const small=await gzipAsync(Buffer.from(parts[part[0]]),{numiterations:5});
    if(small.length<part[1].length)part[1]=small;
  }
  if(total()>bundleBudget)throw Error('Combined Studio upload exceeds the request budget');
  for(const [name,bytes] of packed){
    if(bytes.length>partBytes)throw Error('Release part too large: '+name);
    fs.writeFileSync(path.join(output,name+'.gz'),bytes);
  }
}

export function combine(previous,git,current){
  const merged={...current};
  const same=(a,b)=>a?.replaceAll('\r\n','\n')===b?.replaceAll('\r\n','\n');
  for(const file of new Set([...Object.keys(previous),...Object.keys(git)])){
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
