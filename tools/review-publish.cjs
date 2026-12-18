const {readFileSync}=require('node:fs');
const {repo,eligible,sha}=require('./publish-policy.cjs');

async function api(path,body){
  const response=await fetch('https://api.github.com/repos/'+repo+'/'+path,{
    redirect:'error',method:body?'POST':'GET',
    headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,'Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined
  });
  if(!response.ok)throw Error('GitHub returned '+response.status+' for '+path);
  return response.json();
}

async function review(){
  const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
  const run=event.workflow_run;
  if(event.repository.full_name!==repo||run.head_repository?.full_name!==repo||
     !sha(run.head_sha)||!run.head_branch?.startsWith('publish/'))return;
  const matches=await api('pulls?state=open&base=main&head='+encodeURIComponent('xxsdd:'+run.head_branch));
  if(matches.length!==1)return;
  const path='pulls/'+matches[0].number;
  const pr=await api(path);
  if(pr.changed_files>30||pr.head.sha!==run.head_sha)return;
  const [permission,commit,files,ref]=await Promise.all([
    api('collaborators/'+encodeURIComponent(pr.user.login)+'/permission'),
    api('git/commits/'+run.head_sha),api(path+'/files?per_page=100'),api('git/ref/heads/main')
  ]);
  if(!eligible({run,pr,permission,commit,files,main:ref.object.sha})){
    console.log('Human review required.');return;
  }
  const tree=await api('git/trees/'+commit.tree.sha+'?recursive=1');
  const blobs=new Map(tree.tree.filter(f=>f.type==='blob'&&f.mode==='100644').map(f=>[f.path,f.sha]));
  if(tree.truncated||!files.every(f=>blobs.get(f.filename)===f.sha)){
    console.log('Only regular files qualify.');return;
  }
  await api(path+'/reviews',{event:'APPROVE',commit_id:run.head_sha,
    body:'Invited publisher verified for '+run.head_sha+'. Automated file and build checks passed.'});
  console.log('Approved PR',pr.number,run.head_sha);
}
review().catch(error=>{console.error(error.message);process.exitCode=1});
