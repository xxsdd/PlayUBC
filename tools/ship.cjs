const {execFileSync}=require('node:child_process');
const {setTimeout:wait}=require('node:timers/promises');
const {randomBytes}=require('node:crypto');
const {scope,repo,sha}=require('./publish-policy.cjs');
const root=require('node:path').resolve(__dirname,'..');
const run=(cmd,args,cwd=root)=>execFileSync(cmd,args,{cwd,encoding:'utf8',timeout:180000,stdio:['ignore','pipe','pipe']}).trim();
const gh=(...args)=>run('gh',args);
const api=(path,...args)=>JSON.parse(gh('api','repos/'+repo+(path?'/'+path:''),...args));
const main=()=>api('git/ref/heads/main').object.sha;

async function poll(check,message){
  for(let n=0;n<90;n++){
    const result=await check();
    if(result)return result;
    await wait(10000);
  }
  throw Error(message);
}

async function production(sha){
  const release=await poll(()=>{
    const runs=api('actions/workflows/check.yml/runs?event=push&branch=main&head_sha='+sha).workflow_runs;
    const run=runs.find(r=>r.head_sha===sha);
    if(!run||run.status!=='completed')return;
    const job=api('actions/runs/'+run.id+'/jobs').jobs.find(j=>j.name==='publish');
    if(run.conclusion!=='success'||job?.conclusion!=='success')
      throw Error('Merged but publication did not succeed. Inspect '+run.html_url);
    return run;
  },'Timed out after merge. Check the main production job for '+sha);
  console.log('Production job succeeded:',release.html_url);
}

async function finish(number,login,expected){
  const path='pulls/'+number;
  const pr=api(path);
  if(!sha(expected)||pr.user.login!==login||pr.head.sha!==expected||pr.base.ref!=='main'||
     pr.head.repo?.full_name!==repo||!pr.head.ref.startsWith('publish/'+login+'/'))
    throw Error('Unexpected author, branch or revision. Stop and review.');
  if(pr.merged)return production(pr.merge_commit_sha);
  const base=pr.base.sha;
  console.log('Waiting for the invited review and verify check:',pr.html_url);
  await poll(()=>{
    const current=api(path);
    if(current.state!=='open'||current.draft||current.head.sha!==expected||current.base.ref!=='main'||current.base.sha!==base)
      throw Error('The proposal or base changed. Inspect the PR before retrying.');
    const checks=api('commits/'+expected+'/check-runs').check_runs;
    const test=checks.find(c=>c.name==='verify'&&c.app.id===15368);
    if(test?.status!=='completed')return;
    if(test.conclusion!=='success')throw Error('Checks failed: '+test.html_url);
    const reviews=api(path+'/reviews?per_page=100');
    if(reviews.some(r=>r.state==='CHANGES_REQUESTED'))throw Error('Resolve reviewer feedback first.');
    return reviews.some(r=>r.user.login==='github-actions[bot]'&&r.state==='APPROVED'&&r.commit_id===expected)
      &&current.mergeable_state==='clean';
  },'No automated approval or blocked merge. Inspect '+pr.html_url);
  if(main()!==base)throw Error('Main changed. Rebuild and preview again.');
  // Merge with the creator's login so GitHub emits a normal push event.
  const result=api(path+'/merge','-X','PUT','-f','merge_method=squash','-f','sha='+expected);
  if(!result.merged||!sha(result.sha))throw Error('Merge failed.');
  console.log('Merged',result.sha,'Waiting for the production run.');
  await production(result.sha);
}

async function ship(cwd=root,title='Update PlayUBC gameplay'){
  if(!process.argv.includes('--confirm'))throw Error('Preview first. Add --confirm only after the creator requests publication.');
  const git=(...args)=>run('git',args,cwd);
  const {login,id}=JSON.parse(gh('api','user'));
  const resume=process.argv.indexOf('--resume');
  if(resume!==-1){
    const [number,head]=process.argv.slice(resume+1);
    if(!/^[1-9][0-9]*$/.test(number)||!sha(head))throw Error('Supply the PR number and full commit SHA.');
    return finish(number,login,head);
  }
  if(!api('').permissions?.push)throw Error('Accept your GitHub invitation or use a fork and regular PR.');
  const base=main();
  if(git('rev-parse','HEAD')!==base)throw Error('Start from current main, reapply your files and preview again.');
  const option=process.argv.indexOf('--overlay');
  const tree=option===-1?git('write-tree'):
    require('./overlay.cjs').overlay(cwd,base,process.argv[option+1],process.argv[option+2]);
  const diff=git('diff','--no-renames','--name-status',base,tree).split('\n').map(row=>row.split('\t'));
  const files=diff.map(row=>row[1]);
  if(!diff.every(([status,file])=>file&&['M','A'].includes(status))||!scope(files))
    throw Error('Stage only browser JS or one scene. Other updates require normal review.');
  const branch='publish/'+login+'/'+randomBytes(8).toString('hex');
  const head=git('-c','user.name='+login,'-c','user.email='+id+'+'+login+'@users.noreply.github.com',
    'commit-tree',tree,'-p',base,'-m',title);
  git('-c','credential.helper=','-c','credential.helper=!gh auth git-credential','push',
    'https://github.com/'+repo+'.git',head+':refs/heads/'+branch);
  console.log('Pushed',branch,head);
  const pr=api('pulls','-f','base=main','-f','head='+branch,'-f','title='+title,
    '-f','body=Invited publication from @'+login+' after local preview.\n\n'+files.map(f=>'- '+f).join('\n'));
  console.log(pr.html_url,'\nTo resume this release: npm run ship -- --confirm --resume',pr.number,head);
  await finish(pr.number,login,head);
  const scene=files[0].startsWith('scenes/')?files[0].split('/')[1]:null;
  console.log('Verify in game: https://playubc.com/'+(scene?'?door='+scene:''));
}
module.exports={ship};
if(require.main===module)ship().catch(err=>{console.error((err.stderr||err.message).slice(0,800));process.exitCode=1});
