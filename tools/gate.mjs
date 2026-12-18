import fs from 'node:fs';
import {addition} from '../work/pack-schema.mjs';
import {positions} from './positions.mjs';
const repo='xxsdd/PlayUBC';
const assert=(ok,why)=>{if(!ok)throw Error(why)};
const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
async function api(path,body){
  const res=await fetch('https://api.github.com/repos/'+repo+'/'+path,{
    redirect:'error',headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,'Content-Type':'application/json'},
    method:body?'PUT':'GET',body:body?JSON.stringify(body):undefined});
  if(!res.ok)throw Error('GitHub '+res.status+' for '+path);
  return res.json();
}
const number=event.number;
assert(Number.isSafeInteger(number)&&event.repository.full_name===repo,'Wrong event');
const path='pulls/'+number;
const pr=await api(path);
const sha=pr.head.sha;
assert(pr.state==='open'&&!pr.draft&&pr.base.ref==='community'&&pr.base.repo.full_name===repo&&
  sha===event.pull_request.head.sha&&pr.commits===1&&pr.changed_files===1,'Expected one current community commit');
const parent=(await api('git/ref/heads/community')).object.sha;
const commit=await api('git/commits/'+sha);
assert(commit.parents.length===1&&commit.parents[0].sha===parent,'Community changed. Refresh and submit again.');
async function catalog(ref){
  const tree=await api('git/trees/'+ref);
  assert(!tree.truncated,'Incomplete tree');
  const file=tree.tree.find(f=>f.path==='catalog.json');
  assert(file?.type==='blob'&&file.mode==='100644'&&file.size<=70000,'Invalid catalog file');
  const raw=await api('git/blobs/'+file.sha);
  const text=Buffer.from(raw.content,'base64').toString('utf8');
  const records=JSON.parse(text);
  assert(text===JSON.stringify(records)+'\n','Use the canonical creator export');
  return {records,rest:tree.tree.filter(f=>f.path!==file.path).map(f=>[f.path,f.mode,f.sha])};
}
const before=await catalog((await api('git/commits/'+parent)).tree.sha),after=await catalog(commit.tree.sha);
assert(JSON.stringify(before.rest)===JSON.stringify(after.rest),'Non-catalog change');
const pack=addition(before.records,after.records,pr.user.login);
positions(after.records);
assert((await api('git/ref/heads/community')).object.sha===parent,'Refresh the catalog first');
const result=await api(path+'/merge',{sha,merge_method:'squash',commit_title:'Add '+pack.id+' (#'+number+')'});
assert(result.merged,'Merge rejected');
fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'[Visit '+pack.id+'](https://playubc.com/?creation='+pack.id+') · [Author](https://playubc.com/contributors/'+pack.author+')\n');
