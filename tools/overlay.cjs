const {execFileSync}=require('node:child_process');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {scope}=require('./publish-policy.cjs');

function overlay(cwd,main,before,revision){
  const run=(env,...args)=>execFileSync('git',args,{cwd,env,encoding:'utf8',timeout:60000}).trimEnd();
  const git=(...args)=>run(process.env,...args);
  const resolve=ref=>{
    if(!ref||ref.startsWith('-'))throw Error('Supply baseline and previewed revisions.');
    return git('rev-parse','--verify','--end-of-options',ref+'^{commit}');
  };
  if(git('status','--porcelain','--untracked-files=no'))throw Error('Use a clean checkout of main.');
  const base=resolve(before),source=resolve(revision);
  git('merge-base','--is-ancestor',base,main);
  const files=git('diff','--no-renames','--diff-filter=AM','--name-only',base,source).split('\n');
  if(scope(files)!=='game')throw Error('Only eligible browser updates can be overlaid.');
  const tree=commit=>new Map(git('ls-tree',commit,'--',...files).split('\n').filter(Boolean)
    .map(line=>line.split('\t').reverse()));
  const old=tree(base),now=tree(main),incoming=tree(source);
  for(const file of files){
    if(!incoming.get(file)?.startsWith('100644 blob '))throw Error('Expected a regular file: '+file);
    if(now.get(file)!==old.get(file)&&now.get(file)!==incoming.get(file))
      throw Error('Main changed since the preview. Reconcile '+file);
  }
  const dir=mkdtempSync(join(tmpdir(),'playubc-overlay-'));
  const index=(...args)=>run({...process.env,GIT_INDEX_FILE:join(dir,'index')},...args);
  try{
    index('read-tree',main);
    index('restore','--staged','--source='+source,'--',...files);
    return index('write-tree');
  }finally{rmSync(dir,{recursive:true,force:true})}
}
module.exports={overlay};
