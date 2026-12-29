import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {build,combine} from './bundle.mjs';
import {prepare} from './catalog.cjs';
import {streamBytes,streams,sourceLimit} from './limits.mjs';
import {upload} from './upload.mjs';
import {restore} from './compile.mjs';
const host='https://playubc-studio.packaging-team.workers.dev';
const prod=process.argv[2]==='production';
const out=process.env.RUNNER_TEMP+'/studio-bundle';
async function api(path,data){
  const r=await fetch(host+'/api/'+path,{method:data?'POST':'GET',redirect:'error',
    headers:{Origin:host,Authorization:'Bearer '+process.env.STUDIO_RELEASE_KEY},
    body:data instanceof FormData?data:data?JSON.stringify(data):undefined});
  if(!r.ok)throw Error('Studio returned '+r.status+' for '+path.split('/')[0]);
  return path.startsWith('source/')?JSON.parse(gunzipSync(Buffer.from(await r.arrayBuffer()),{maxOutputLength:sourceLimit})):r.json();
}
const {head}=await api('state');
if(prod){
  prepare();
  const {sources,deps}=JSON.parse(fs.readFileSync('cloudflare/studio/dist/base.json'));
  const base=await (await fetch(host+'/base.json')).json();
  if(JSON.stringify(deps)!==JSON.stringify(base.deps))throw Error('Update packaged dependencies before publishing.');
  const previous={...sources};
  const before=process.env.BEFORE_SHA;
  if(!/^[a-f0-9]{40}$/.test(before))throw Error('Missing base commit');
  const git=(args)=>execFileSync('git',args,{encoding:'utf8'});
  const changed=git(['diff','--no-renames','--name-only',before,'HEAD','--','.']).split('\n').filter(v=>/^work\/(?:cloudflare\/(?:mobile-render\.js|social\.mjs)|[^/]+\.[cm]?js)$/.test(v)).map(v=>v.slice(5));
  const active=head.id?await restore(await api('source/'+head.id),base):base.sources;
  // Generated modules have no editable Studio source equivalent. Refresh them
  // only for changes to their inputs, including a scene-only merge.
  const sceneChange=git(['diff','--name-only',before,'HEAD','--','../scenes','../tools/scenes.cjs','../tools/tour-rooms.json']).trim();
  const generated=new Set();
  if(sceneChange||changed.includes('scene-registry.js'))generated.add('scene-registry.js');
  if(changed.includes('scene-loader.js'))generated.add('scene-loader.js');
  let count=generated.size;
  for(const file of changed){
    if(generated.has(file))continue;
    if(!Object.hasOwn(active,file)&&!Object.hasOwn(sources,file))continue;
    count++;
    if(git(['ls-tree',before,'--',file]).trim())previous[file]=git(['show',before+':work/'+file]);
    else delete previous[file];
  }
  if(!count){console.log('No runtime module changes.');process.exit(0)}
  const merged=combine(previous,sources,active);
  for(const file of generated)merged[file]=sources[file];
  await build(merged,deps,out);
  const response=await fetch('https://api.github.com/repos/xxsdd/PlayUBC/commits/main',{headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,Accept:'application/vnd.github.sha'}});
  if(!response.ok||(await response.text()).trim()!==process.env.GITHUB_SHA)throw Error('Superseded main revision.');
}
// A preview artifact is opaque data. Never load its scripts or follow paths from it.
const packed=[];
for(const name of streams){
  const file=out+'/'+name+'.gz';
  const stat=fs.lstatSync(file);
  if(!stat.isFile()||stat.size>streamBytes)throw Error('Invalid build payload');
  packed.push([name,fs.readFileSync(file)]);
}
const {id}=await upload(api,head.version,packed);
if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid release ID');
if(prod){
  const live=await api('publish',{version:head.version,id});
  console.log('Published game revision',live.version);
}else fs.appendFileSync(process.env.GITHUB_OUTPUT,'id='+id+'\n');
